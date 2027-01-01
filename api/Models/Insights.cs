namespace IceRelay.Api.Models;

public sealed record SeasonHistory(string Season, int MeasuredReports, double MinThickness, double AverageThickness, double MaxThickness);

public sealed record SourceReport(string Id, string? LakeName, double Thickness, bool IsMeasured, DateTime CreatedAt);

public sealed record MeasuredRange(int Reports, double MinThickness, double MedianThickness, double MaxThickness);

public sealed record DifferingReports(SourceReport First, SourceReport Second, double DifferenceInches, double DistanceKm);

public sealed class ReportInsights
{
    public required DateTime GeneratedAt { get; init; }
    public string? LakeName { get; init; }
    public required string Summary { get; init; }
    /// <summary>"recent" under 24 hours, "aging" under 4 days, otherwise "stale"; "none" without reports.</summary>
    public required string Freshness { get; init; }
    public DateTime? LatestReportAt { get; init; }
    public required int ReportsLast24Hours { get; init; }
    public required int ReportsLast7Days { get; init; }
    public required int ReportsLast180Days { get; init; }
    public MeasuredRange? MeasuredLast7Days { get; init; }
    public SourceReport? ThinnestLast7Days { get; init; }
    public required IReadOnlyList<DifferingReports> DifferingReports { get; init; }
    public required IReadOnlyList<SeasonHistory> Seasons { get; init; }
    public required IReadOnlyList<SourceReport> Sources { get; init; }
    /// <summary>True when the area held more reports than one request reads, so counts are minimums.</summary>
    public required bool IsPartial { get; init; }
    public required IReadOnlyList<string> Limitations { get; init; }
}
