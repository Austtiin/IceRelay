using System.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Models;
using Microsoft.Data.SqlClient;

namespace IceRelay.Api.Data;

public sealed record NewReport(IceReport Report, string SurfaceType, string SessionHash);
public sealed record SubmissionResult(SubmissionOutcome Outcome, IceReport? Report);
public enum FlagOutcome { Queued, ReportNotFound, DailyLimit }

public sealed class ReportRepository
{
    public const int MaxFlagsPerDay = 20;
    public const int MaxInsightReports = 1000;

    private const string Columns =
        "ReportId, LakeName, Latitude, Longitude, IceThicknessIn, MeasurementType, SurfaceType, Notes, CreatedAt";

    private const string PubliclyVisible =
        "CreatedAt > DATEADD(DAY, -180, SYSUTCDATETIME()) AND ExpiresAt > SYSUTCDATETIME() AND IsFlagged = 0";

    private const string InBounds = """
        Latitude BETWEEN @South AND @North
        AND ((@West <= @East AND Longitude BETWEEN @West AND @East)
          OR (@West > @East AND (Longitude >= @West OR Longitude <= @East)))
        """;

    // A paused serverless database rejects the first connection with a transient error while it resumes.
    private static readonly SqlRetryLogicBaseProvider OpenRetry =
        SqlConfigurableRetryFactory.CreateExponentialRetryProvider(new SqlRetryLogicOption
        {
            NumberOfTries = 4,
            DeltaTime = TimeSpan.FromSeconds(1),
            MaxTimeInterval = TimeSpan.FromSeconds(8)
        });

    private readonly string? _connectionString;

    public ReportRepository() : this(ConfiguredConnectionString()) { }

    public ReportRepository(string? connectionString) => _connectionString = connectionString;

    public async Task PingAsync()
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand("SELECT TOP 1 ReportId FROM dbo.IceReports;", connection);
        await command.ExecuteScalarAsync();
    }

    public async Task<List<IceReport>> GetLatestAsync(
        int limit, ReportCursor? before, GeoBounds? bounds = null, DateTime? since = null, string? surface = null)
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand($"""
            SELECT TOP (@Limit) {Columns} FROM dbo.IceReports
            WHERE {PubliclyVisible} {(bounds is null ? "" : $"AND {InBounds}")}
              {(since is null ? "" : "AND CreatedAt >= @Since")} {(surface is null ? "" : "AND SurfaceType = @Surface")}
              {(before is null ? "" : "AND CreatedAt <= @Before AND (CreatedAt < @Before OR ReportId < @BeforeId)")}
            ORDER BY CreatedAt DESC, ReportId DESC;
            """, connection);
        command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
        if (before is not null)
        {
            command.Parameters.Add("@Before", SqlDbType.DateTime2).Value = before.CreatedAt;
            command.Parameters.Add("@BeforeId", SqlDbType.UniqueIdentifier).Value = before.Id;
        }
        if (bounds is { } area) AddBounds(command, area);
        if (since is not null) command.Parameters.Add("@Since", SqlDbType.DateTime2).Value = since.Value;
        if (surface is not null) command.Parameters.Add("@Surface", SqlDbType.NVarChar, 20).Value = surface;
        return await ReadReportsAsync(command);
    }

    public async Task<IceReport?> GetByIdAsync(Guid id)
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand(
            $"SELECT {Columns} FROM dbo.IceReports WHERE ReportId = @Id AND {PubliclyVisible};", connection);
        command.Parameters.Add("@Id", SqlDbType.UniqueIdentifier).Value = id;
        return (await ReadReportsAsync(command)).SingleOrDefault();
    }

    public async Task<List<IceReport>> GetNearbyAsync(double latitude, double longitude, double radiusKm)
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand($"""
            SELECT TOP 100 {Columns} FROM dbo.IceReports
            CROSS APPLY (SELECT
                SIN(RADIANS(CONVERT(FLOAT, Latitude))) * SIN(RADIANS(@Latitude))
                + COS(RADIANS(CONVERT(FLOAT, Latitude))) * COS(RADIANS(@Latitude))
                * COS(RADIANS(CONVERT(FLOAT, Longitude) - @Longitude)) AS CosineDistance
            ) AS angular
            CROSS APPLY (SELECT 6371.0 * ACOS(CASE
                WHEN CosineDistance > 1 THEN 1
                WHEN CosineDistance < -1 THEN -1
                ELSE CosineDistance END) AS DistanceKm
            ) AS distance
            WHERE {PubliclyVisible}
              AND Latitude BETWEEN @South AND @North
              AND DistanceKm <= @RadiusKm
            ORDER BY DistanceKm, CreatedAt DESC;
            """, connection);
        command.Parameters.Add("@Latitude", SqlDbType.Float).Value = latitude;
        command.Parameters.Add("@Longitude", SqlDbType.Float).Value = longitude;
        command.Parameters.Add("@RadiusKm", SqlDbType.Float).Value = radiusKm;
        var latitudeDelta = radiusKm / 110.0;
        AddCoordinate(command, "@South", Math.Max(-90, latitude - latitudeDelta));
        AddCoordinate(command, "@North", Math.Min(90, latitude + latitudeDelta));
        return await ReadReportsAsync(command);
    }

    public async Task<List<IceReport>> GetByLakeAsync(string lakeName)
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand($"""
            SELECT TOP 100 {Columns} FROM dbo.IceReports
            WHERE LakeName = @LakeName AND {PubliclyVisible}
            ORDER BY CreatedAt DESC;
            """, connection);
        command.Parameters.Add("@LakeName", SqlDbType.NVarChar, 100).Value = lakeName;
        return await ReadReportsAsync(command);
    }

    public async Task<LakeSuggestion?> DetectLakeAsync(double latitude, double longitude)
    {
        const double searchDegrees = 0.005;
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand($"""
            SELECT LakeName, AVG(Latitude) AS AvgLatitude, AVG(Longitude) AS AvgLongitude,
                COUNT(*) AS ReportCount, MAX(CreatedAt) AS LastReportDate
            FROM dbo.IceReports
            WHERE LakeName <> '' AND {PubliclyVisible}
              AND Latitude BETWEEN @South AND @North AND Longitude BETWEEN @West AND @East
            GROUP BY LakeName;
            """, connection);
        AddCoordinate(command, "@South", latitude - searchDegrees);
        AddCoordinate(command, "@North", latitude + searchDegrees);
        AddCoordinate(command, "@West", longitude - searchDegrees);
        AddCoordinate(command, "@East", longitude + searchDegrees);
        var lakes = await ReadLakesAsync(command);
        foreach (var lake in lakes)
            lake.DistanceKm = Geo.DistanceKm(latitude, longitude, lake.Latitude, lake.Longitude);
        return lakes.OrderBy(lake => lake.DistanceKm).ThenByDescending(lake => lake.ReportCount).FirstOrDefault();
    }

    public async Task<List<LakeSuggestion>> SearchLakesAsync(string query)
    {
        await using var connection = await OpenAsync();
        await using var command = new SqlCommand($"""
            SELECT TOP 10 LakeName, AVG(Latitude) AS AvgLatitude, AVG(Longitude) AS AvgLongitude,
                COUNT(*) AS ReportCount, MAX(CreatedAt) AS LastReportDate
            FROM dbo.IceReports
            WHERE LakeName LIKE @Query ESCAPE '\' AND {PubliclyVisible}
            GROUP BY LakeName
            ORDER BY ReportCount DESC, MAX(CreatedAt) DESC;
            """, connection);
        command.Parameters.Add("@Query", SqlDbType.NVarChar, 210).Value = $"%{EscapeLike(query)}%";
        return await ReadLakesAsync(command);
    }

    public async Task<(List<IceReport> Reports, List<SeasonHistory> Seasons)> GetInsightDataAsync(GeoBounds bounds, string? lakeName)
    {
        var scope = lakeName is null ? InBounds : $"LakeName = @LakeName AND {InBounds}";
        await using var connection = await OpenAsync();

        await using var reportsCommand = new SqlCommand($"""
            SELECT TOP (@Limit) {Columns} FROM dbo.IceReports
            WHERE {PubliclyVisible} AND {scope}
            ORDER BY CreatedAt DESC;
            """, connection);
        reportsCommand.Parameters.Add("@Limit", SqlDbType.Int).Value = MaxInsightReports;
        AddScope(reportsCommand);
        var reports = await ReadReportsAsync(reportsCommand);

        // Seasons run August to July, so a whole winter shares one key. Expired reports appear only in these totals.
        await using var seasonsCommand = new SqlCommand($"""
            SELECT YEAR(DATEADD(MONTH, -7, CreatedAt)) AS StartYear, COUNT(*) AS Reports,
                MIN(IceThicknessIn) AS MinThickness, MAX(IceThicknessIn) AS MaxThickness
            FROM dbo.IceReports
            WHERE IsFlagged = 0 AND MeasurementType = N'Measured' AND {scope}
            GROUP BY YEAR(DATEADD(MONTH, -7, CreatedAt))
            ORDER BY StartYear DESC;
            """, connection);
        AddScope(seasonsCommand);
        var seasons = new List<SeasonHistory>();
        await using var reader = await seasonsCommand.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            var year = reader.GetInt32(0);
            seasons.Add(new($"{year}-{year + 1}", reader.GetInt32(1), reader.GetDouble(2), reader.GetDouble(3)));
        }
        return (reports, seasons);

        void AddScope(SqlCommand command)
        {
            AddBounds(command, bounds);
            if (lakeName is not null) command.Parameters.Add("@LakeName", SqlDbType.NVarChar, 100).Value = lakeName;
        }
    }

    public async Task<SubmissionResult> SubmitAsync(NewReport submission)
    {
        await using var connection = await OpenAsync();
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();
        await LockClientAsync(connection, transaction, submission.SessionHash);

        await using var historyCommand = new SqlCommand($"""
            SELECT {Columns} FROM dbo.IceReports
            WHERE AnonymousSessionHash = @SessionHash AND CreatedAt > DATEADD(DAY, -1, SYSUTCDATETIME())
            ORDER BY CreatedAt DESC;
            SELECT SYSUTCDATETIME();
            """, connection, transaction);
        historyCommand.Parameters.Add("@SessionHash", SqlDbType.NVarChar, 64).Value = submission.SessionHash;
        List<IceReport> clientReports;
        DateTime databaseNow;
        await using (var reader = await historyCommand.ExecuteReaderAsync())
        {
            clientReports = await ReadReportsAsync(reader);
            await reader.NextResultAsync();
            await reader.ReadAsync();
            databaseNow = reader.GetDateTime(0);
        }

        var (outcome, existing) = SubmissionPolicy.Evaluate(submission.Report, clientReports, databaseNow);
        if (outcome != SubmissionOutcome.Accepted) return new(outcome, existing);

        var report = submission.Report;
        await using var insertCommand = new SqlCommand("""
            INSERT INTO dbo.IceReports (Latitude, Longitude, LakeName, IceThicknessIn, MeasurementType,
                SurfaceType, Notes, ExpiresAt, AnonymousSessionHash)
            OUTPUT INSERTED.ReportId, INSERTED.CreatedAt
            VALUES (@Latitude, @Longitude, @LakeName, @Thickness, @MeasurementType,
                @SurfaceType, @Notes, DATEADD(DAY, 180, SYSUTCDATETIME()), @SessionHash);
            """, connection, transaction);
        AddCoordinate(insertCommand, "@Latitude", report.Latitude!.Value);
        AddCoordinate(insertCommand, "@Longitude", report.Longitude!.Value);
        insertCommand.Parameters.Add("@LakeName", SqlDbType.NVarChar, 100).Value = report.LakeName;
        insertCommand.Parameters.Add("@Thickness", SqlDbType.Float).Value = report.Thickness;
        insertCommand.Parameters.Add("@MeasurementType", SqlDbType.NVarChar, 20).Value = report.IsMeasured ? "Measured" : "Observed";
        insertCommand.Parameters.Add("@SurfaceType", SqlDbType.NVarChar, 20).Value = submission.SurfaceType;
        insertCommand.Parameters.Add("@Notes", SqlDbType.NVarChar, 2000).Value = (object?)StoredNotes.Encode(report) ?? DBNull.Value;
        insertCommand.Parameters.Add("@SessionHash", SqlDbType.NVarChar, 64).Value = submission.SessionHash;
        await using (var reader = await insertCommand.ExecuteReaderAsync())
        {
            if (!await reader.ReadAsync()) throw new InvalidOperationException("The report insert returned no identifier.");
            report.Id = reader.GetGuid(0).ToString();
            report.CreatedAt = DateTime.SpecifyKind(reader.GetDateTime(1), DateTimeKind.Utc);
        }
        await transaction.CommitAsync();
        return new(SubmissionOutcome.Accepted, report);
    }

    public async Task<FlagOutcome> FlagAsync(Guid reportId, string reason, string reporterHash)
    {
        await using var connection = await OpenAsync();
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();
        await LockClientAsync(connection, transaction, reporterHash);
        await using var command = new SqlCommand($"""
            IF NOT EXISTS (SELECT 1 FROM dbo.IceReports WHERE ReportId = @ReportId AND {PubliclyVisible})
                SELECT 1;
            ELSE IF EXISTS (SELECT 1 FROM dbo.ReportFlags WHERE ReportId = @ReportId AND ReporterHash = @ReporterHash)
                SELECT 0;
            ELSE IF (SELECT COUNT(*) FROM dbo.ReportFlags
                     WHERE ReporterHash = @ReporterHash AND CreatedAt > DATEADD(DAY, -1, SYSUTCDATETIME())) >= @Limit
                SELECT 2;
            ELSE
            BEGIN
                INSERT INTO dbo.ReportFlags (ReportId, Reason, ReporterHash) VALUES (@ReportId, @Reason, @ReporterHash);
                SELECT 0;
            END;
            """, connection, transaction);
        command.Parameters.Add("@ReportId", SqlDbType.UniqueIdentifier).Value = reportId;
        command.Parameters.Add("@Reason", SqlDbType.NVarChar, 100).Value = reason;
        command.Parameters.Add("@ReporterHash", SqlDbType.NVarChar, 64).Value = reporterHash;
        command.Parameters.Add("@Limit", SqlDbType.Int).Value = MaxFlagsPerDay;
        var outcome = (FlagOutcome)(int)(await command.ExecuteScalarAsync())!;
        await transaction.CommitAsync();
        return outcome;
    }

    private async Task<SqlConnection> OpenAsync()
    {
        if (string.IsNullOrWhiteSpace(_connectionString))
            throw new InvalidOperationException("No SQL connection string is configured.");
        var connection = new SqlConnection(_connectionString) { RetryLogicProvider = OpenRetry };
        try
        {
            await connection.OpenAsync();
            return connection;
        }
        catch
        {
            await connection.DisposeAsync();
            throw;
        }
    }

    // Serializes one client's writes across every worker, so parallel requests cannot slip past a limit.
    private static async Task LockClientAsync(SqlConnection connection, SqlTransaction transaction, string clientHash)
    {
        await using var command = new SqlCommand("sp_getapplock", connection, transaction) { CommandType = CommandType.StoredProcedure };
        command.Parameters.AddWithValue("@Resource", $"client:{clientHash}");
        command.Parameters.AddWithValue("@LockMode", "Exclusive");
        command.Parameters.AddWithValue("@LockOwner", "Transaction");
        command.Parameters.AddWithValue("@LockTimeout", 5000);
        var result = command.Parameters.Add("@Result", SqlDbType.Int);
        result.Direction = ParameterDirection.ReturnValue;
        await command.ExecuteNonQueryAsync();
        if ((int)result.Value! < 0) throw new TimeoutException("Could not lock the client for writing.");
    }

    private static void AddBounds(SqlCommand command, GeoBounds bounds)
    {
        AddCoordinate(command, "@North", bounds.North);
        AddCoordinate(command, "@South", bounds.South);
        AddCoordinate(command, "@East", bounds.East);
        AddCoordinate(command, "@West", bounds.West);
    }

    // Matching the DECIMAL(9,6) column type keeps the location index usable; FLOAT would convert every row.
    private static void AddCoordinate(SqlCommand command, string name, double value)
    {
        var parameter = command.Parameters.Add(name, SqlDbType.Decimal);
        parameter.Precision = 9;
        parameter.Scale = 6;
        parameter.Value = Math.Round((decimal)value, 6);
    }

    private static string EscapeLike(string value) =>
        value.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_").Replace("[", @"\[");

    private static async Task<List<IceReport>> ReadReportsAsync(SqlCommand command)
    {
        await using var reader = await command.ExecuteReaderAsync();
        return await ReadReportsAsync(reader);
    }

    private static async Task<List<IceReport>> ReadReportsAsync(SqlDataReader reader)
    {
        var reports = new List<IceReport>();
        while (await reader.ReadAsync())
        {
            var (notes, conditions, location) = StoredNotes.Decode(reader["Notes"] as string);
            reports.Add(new IceReport
            {
                Id = reader["ReportId"].ToString(),
                LakeName = reader["LakeName"] as string,
                Latitude = Convert.ToDouble(reader["Latitude"]),
                Longitude = Convert.ToDouble(reader["Longitude"]),
                Thickness = Convert.ToDouble(reader["IceThicknessIn"]),
                SurfaceType = (reader["SurfaceType"] as string)?.ToLowerInvariant(),
                IsMeasured = reader["MeasurementType"] as string == "Measured",
                CreatedAt = DateTime.SpecifyKind((DateTime)reader["CreatedAt"], DateTimeKind.Utc),
                Location = location,
                IceQuality = conditions,
                Notes = notes
            });
        }
        return reports;
    }

    private static async Task<List<LakeSuggestion>> ReadLakesAsync(SqlCommand command)
    {
        await using var reader = await command.ExecuteReaderAsync();
        var lakes = new List<LakeSuggestion>();
        while (await reader.ReadAsync())
            lakes.Add(new LakeSuggestion
            {
                LakeName = reader["LakeName"].ToString(),
                Latitude = Convert.ToDouble(reader["AvgLatitude"]),
                Longitude = Convert.ToDouble(reader["AvgLongitude"]),
                ReportCount = Convert.ToInt32(reader["ReportCount"]),
                LastReportDate = DateTime.SpecifyKind((DateTime)reader["LastReportDate"], DateTimeKind.Utc)
            });
        return lakes;
    }

    private static string? ConfiguredConnectionString()
    {
        var azureConnection = Environment.GetEnvironmentVariable("SQLAZURECONNSTR_DefaultConnection");
        return !string.IsNullOrWhiteSpace(azureConnection)
            ? azureConnection
            : Environment.GetEnvironmentVariable("SqlConnectionString");
    }
}
