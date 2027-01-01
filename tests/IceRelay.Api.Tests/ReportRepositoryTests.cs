using System.Text.RegularExpressions;
using IceRelay.Api.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Models;
using Microsoft.Data.SqlClient;

namespace IceRelay.Api.Tests;

/// <summary>
/// Runs the real schema scripts and queries in a temporary database. Set ICERELAY_TEST_SQL to a server
/// connection string whose login may create databases; without it these tests are skipped.
/// </summary>
public sealed class SqlDatabase : IAsyncLifetime
{
    public static readonly string? Server = Environment.GetEnvironmentVariable("ICERELAY_TEST_SQL");
    private readonly string _name = $"IceRelayTest_{Guid.NewGuid():N}";

    public string ConnectionString => new SqlConnectionStringBuilder(Server) { InitialCatalog = _name }.ConnectionString;

    public async Task InitializeAsync()
    {
        if (Server is null) return;
        await ExecuteAsync(Server, $"CREATE DATABASE [{_name}];");
        // Each script must also be safe to repeat.
        foreach (var script in new[] { "001-initialize.sql", "001-initialize.sql", "002-moderation.sql", "002-moderation.sql" })
            await ExecuteAsync(ConnectionString, await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "sql", script)));
    }

    public async Task DisposeAsync()
    {
        if (Server is null) return;
        SqlConnection.ClearAllPools();
        await ExecuteAsync(Server, $"ALTER DATABASE [{_name}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{_name}];");
    }

    public static async Task ExecuteAsync(string connectionString, string sql)
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }
}

public sealed class SqlFactAttribute : FactAttribute
{
    public SqlFactAttribute()
    {
        if (SqlDatabase.Server is null) Skip = "ICERELAY_TEST_SQL is not set";
    }
}

public class ReportRepositoryTests(SqlDatabase database) : IClassFixture<SqlDatabase>, IAsyncLifetime
{
    private readonly ReportRepository _repository = new(SqlDatabase.Server is null ? null : database.ConnectionString);

    public Task InitializeAsync() => SqlDatabase.Server is null
        ? Task.CompletedTask
        : SqlDatabase.ExecuteAsync(database.ConnectionString, "DELETE FROM dbo.IceReports;");

    public Task DisposeAsync() => Task.CompletedTask;

    private static NewReport Submission(string client = "a", double latitude = 46.2, double longitude = -93.6, string lake = "Mille Lacs", double thickness = 8) =>
        new(new IceReport
        {
            LakeName = lake, Latitude = latitude, Longitude = longitude, Thickness = thickness,
            IsMeasured = true, SurfaceType = "clear", Notes = "1/2 mile out", IceQuality = ["Cracks"], Location = "North"
        }, "Clear", client);

    private Task InsertAsync(string createdAt, double thickness = 8, bool flagged = false, string lake = "Mille Lacs") =>
        SqlDatabase.ExecuteAsync(database.ConnectionString, FormattableString.Invariant($"""
            INSERT INTO dbo.IceReports (Latitude, Longitude, LakeName, IceThicknessIn, MeasurementType, SurfaceType, CreatedAt, ExpiresAt, IsFlagged)
            SELECT 46.2, -93.6, N'{lake}', {thickness}, N'Measured', N'Clear', c, DATEADD(DAY, 180, c), {(flagged ? 1 : 0)}
            FROM (SELECT {createdAt} AS c) AS t;
            """));

    [SqlFact]
    public async Task RetryReturnsTheOriginalReportAndStoresItOnce()
    {
        var first = await _repository.SubmitAsync(Submission());
        var retry = await _repository.SubmitAsync(Submission());

        Assert.Equal(SubmissionOutcome.Accepted, first.Outcome);
        Assert.Equal(SubmissionOutcome.Replayed, retry.Outcome);
        Assert.Equal(first.Report!.Id, retry.Report!.Id);
        var stored = Assert.Single(await _repository.GetLatestAsync(10, null));
        Assert.Equal(("1/2 mile out", "North", "Cracks"), (stored.Notes, stored.Location, Assert.Single(stored.IceQuality!)));
    }

    [SqlFact]
    public async Task ParallelSubmissionsCannotExceedTheHourlyLimit()
    {
        var results = await Task.WhenAll(Enumerable.Range(0, 12).Select(i => _repository.SubmitAsync(Submission(latitude: 45 + i))));

        Assert.Equal(SubmissionPolicy.MaxReportsPerHour, results.Count(result => result.Outcome == SubmissionOutcome.Accepted));
        Assert.Equal(SubmissionPolicy.MaxReportsPerHour, (await _repository.GetLatestAsync(50, null)).Count);
    }

    [SqlFact]
    public async Task PagingVisitsEveryReportOnceWhenTimestampsTie()
    {
        for (var i = 0; i < 5; i++) await InsertAsync("DATEADD(HOUR, DATEDIFF(HOUR, 0, SYSUTCDATETIME()) - 1, 0)");
        await _repository.SubmitAsync(Submission(latitude: 52));
        var seen = new List<string?>();
        ReportCursor? cursor = null;
        do
        {
            var page = await _repository.GetLatestAsync(2, cursor, new(47, 46, -93, -94));
            seen.AddRange(page.Select(report => report.Id));
            cursor = page.Count == 2 ? ReportCursor.After(page[^1]) : null;
        } while (cursor is not null);

        Assert.Equal(5, seen.Count);
        Assert.Equal(5, seen.Distinct().Count());
    }

    [SqlFact]
    public async Task ListFiltersByTimeAndSurface()
    {
        await InsertAsync("DATEADD(DAY, -3, SYSUTCDATETIME())");
        await InsertAsync("DATEADD(HOUR, -1, SYSUTCDATETIME())", 5);
        var bounds = new GeoBounds(47, 46, -93, -94);

        Assert.Equal(5, Assert.Single(await _repository.GetLatestAsync(10, null, bounds, DateTime.UtcNow.AddDays(-1), "clear")).Thickness);
        Assert.Equal(2, (await _repository.GetLatestAsync(10, null, bounds, surface: "clear")).Count);
        Assert.Empty(await _repository.GetLatestAsync(10, null, bounds, surface: "slush"));
    }

    [SqlFact]
    public async Task PublicQueriesHideFlaggedAndExpiredReports()
    {
        await InsertAsync("SYSUTCDATETIME()", flagged: true);
        await InsertAsync("DATEADD(DAY, -200, SYSUTCDATETIME())");
        var bounds = new GeoBounds(47, 46, -93, -94);

        Assert.Empty(await _repository.GetLatestAsync(10, null));
        Assert.Empty(await _repository.GetLatestAsync(10, null, bounds));
        Assert.Empty(await _repository.GetNearbyAsync(46.2, -93.6, 5));
        Assert.Empty(await _repository.GetByLakeAsync("Mille Lacs"));
        Assert.Empty(await _repository.SearchLakesAsync("Mille"));
        Assert.Null(await _repository.DetectLakeAsync(46.2, -93.6));
        Assert.Empty((await _repository.GetInsightDataAsync(bounds, null)).Reports);
    }

    [SqlFact]
    public async Task LookupByIdFindsOnlyVisibleReports()
    {
        var id = (await _repository.SubmitAsync(Submission())).Report!.Id!;
        Assert.Equal(id, (await _repository.GetByIdAsync(Guid.Parse(id)))?.Id);

        await SqlDatabase.ExecuteAsync(database.ConnectionString, "UPDATE dbo.IceReports SET IsFlagged = 1;");
        Assert.Null(await _repository.GetByIdAsync(Guid.Parse(id)));
        Assert.Null(await _repository.GetByIdAsync(Guid.NewGuid()));
    }

    [SqlFact]
    public async Task GeographicQueriesSelectTheRightReports()
    {
        await _repository.SubmitAsync(Submission("a"));
        await _repository.SubmitAsync(Submission("b", 46.25, lake: "Round Lake"));
        await _repository.SubmitAsync(Submission("c", 52, 179.9, "Date Line"));

        Assert.Equal(["Mille Lacs", "Round Lake"], (await _repository.GetNearbyAsync(46.2, -93.6, 10)).Select(report => report.LakeName));
        Assert.Equal("Mille Lacs", Assert.Single(await _repository.GetNearbyAsync(46.2, -93.6, 2)).LakeName);
        Assert.Equal("Date Line", Assert.Single(await _repository.GetLatestAsync(10, null, new(53, 51, -179, 179))).LakeName);
        Assert.Equal("Mille Lacs", (await _repository.DetectLakeAsync(46.201, -93.601))!.LakeName);
    }

    [SqlFact]
    public async Task SearchTreatsWildcardsLiterally()
    {
        await _repository.SubmitAsync(Submission());
        Assert.Single(await _repository.SearchLakesAsync("lacs"));
        Assert.Empty(await _repository.SearchLakesAsync("%%"));
        Assert.Empty(await _repository.SearchLakesAsync("M_lle"));
    }

    [SqlFact]
    public async Task SeasonsGroupAWholeWinterAndSkipFlaggedReports()
    {
        await InsertAsync("CAST('2023-12-15' AS DATETIME2)", 6);
        await InsertAsync("CAST('2024-02-15' AS DATETIME2)", 20);
        await InsertAsync("CAST('2024-02-16' AS DATETIME2)", 50, flagged: true);
        await InsertAsync("CAST('2024-12-15' AS DATETIME2)", 4);

        var (_, seasons) = await _repository.GetInsightDataAsync(new(47, 46, -93, -94), "Mille Lacs");
        Assert.Equal([new("2024-2025", 1, 4, 4), new SeasonHistory("2023-2024", 2, 6, 20)], seasons);
    }

    [SqlFact]
    public async Task FlagsQueueOncePerReporterWithoutHidingTheReport()
    {
        var id = Guid.Parse((await _repository.SubmitAsync(Submission())).Report!.Id!);

        Assert.Equal(FlagOutcome.Queued, await _repository.FlagAsync(id, "spam", "reporter"));
        Assert.Equal(FlagOutcome.Queued, await _repository.FlagAsync(id, "spam", "reporter"));
        Assert.Equal(FlagOutcome.ReportNotFound, await _repository.FlagAsync(Guid.NewGuid(), "spam", "reporter"));
        Assert.Single(await _repository.GetLatestAsync(10, null));

        await using var connection = new SqlConnection(database.ConnectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand("SELECT COUNT(*) FROM dbo.ReportFlags;", connection);
        Assert.Equal(1, await command.ExecuteScalarAsync());
    }

    [SqlFact]
    public async Task ModeratorQueriesRun()
    {
        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "sql", "moderation.sql"));
        Assert.Equal(3, Regex.Count(script, @"(?m)^SELECT "));
        await SqlDatabase.ExecuteAsync(database.ConnectionString, script);
    }
}
