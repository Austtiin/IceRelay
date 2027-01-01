using System.Globalization;
using IceRelay.Api.Helpers;
using IceRelay.Api.Models;

namespace IceRelay.Api.Services;

/// <summary>
/// Summarizes stored reports with fixed rules, so every number traces to stored reports. It never
/// estimates thickness where nobody reported and never describes ice as safe.
/// </summary>
public static class InsightsBuilder
{
    public const int MaxSources = 25;
    private const int MaxDifferingPairs = 10;

    private static readonly string[] Limitations =
    [
        "Reports are submitted by community members and are not verified.",
        "Ice thickness can change within hours and vary widely across one lake. Areas without reports are unknown, not safe.",
        "Times show when a report was submitted, which may be later than when the ice was checked.",
        "This summary does not say whether ice is safe. Check thickness yourself before every trip and as you go."
    ];

    public static ReportInsights Build(
        IReadOnlyList<IceReport> reports, IReadOnlyList<SeasonHistory> seasons, string? lakeName, bool isPartial, DateTime now)
    {
        var newestFirst = reports.OrderByDescending(report => report.CreatedAt).ToList();
        var lastWeek = newestFirst.Where(report => report.CreatedAt > now.AddDays(-7)).ToList();
        var thicknesses = lastWeek.Where(report => report.IsMeasured).Select(report => report.Thickness).Order().ToList();
        var measured = thicknesses.Count == 0 ? null
            : new MeasuredRange(thicknesses.Count, thicknesses[0], Median(thicknesses), thicknesses[^1]);
        var thinnest = lastWeek.MinBy(report => report.Thickness);
        var differing = FindDifferingReports(lastWeek);
        var latest = newestFirst.FirstOrDefault()?.CreatedAt;

        // List the reports behind named values even when they are older than the newest 25.
        var sources = newestFirst.Take(MaxSources).Select(ToSource)
            .Concat(thinnest is null ? [] : [ToSource(thinnest)])
            .Concat(differing.SelectMany(pair => new[] { pair.First, pair.Second }))
            .DistinctBy(source => source.Id).ToList();

        return new ReportInsights
        {
            GeneratedAt = now,
            LakeName = lakeName,
            Summary = Describe(lastWeek, newestFirst.Count, measured, thinnest, differing.Count, latest, isPartial, now),
            Freshness = latest is null ? "none" : (now - latest.Value).TotalHours switch { < 24 => "recent", < 96 => "aging", _ => "stale" },
            LatestReportAt = latest,
            ReportsLast24Hours = newestFirst.Count(report => report.CreatedAt > now.AddHours(-24)),
            ReportsLast7Days = lastWeek.Count,
            ReportsLast180Days = newestFirst.Count,
            MeasuredLast7Days = measured,
            ThinnestLast7Days = thinnest is null ? null : ToSource(thinnest),
            DifferingReports = differing,
            Seasons = seasons,
            Sources = sources,
            IsPartial = isPartial,
            Limitations = Limitations
        };
    }

    /// <summary>Same lake, within 1 km and 72 hours, at least 3 inches and 1.5 times apart.</summary>
    private static List<DifferingReports> FindDifferingReports(List<IceReport> recent)
    {
        var pairs = new List<DifferingReports>();
        for (var i = 0; i < recent.Count; i++)
        for (var j = i + 1; j < recent.Count; j++)
        {
            var (a, b) = (recent[i], recent[j]);
            var difference = Math.Abs(a.Thickness - b.Thickness);
            if (difference < 3 || Math.Max(a.Thickness, b.Thickness) < 1.5 * Math.Min(a.Thickness, b.Thickness)) continue;
            if (!string.Equals(a.LakeName, b.LakeName, StringComparison.OrdinalIgnoreCase)) continue;
            if ((a.CreatedAt - b.CreatedAt).Duration() > TimeSpan.FromHours(72)) continue;
            var distance = Geo.DistanceKm(a.Latitude ?? 0, a.Longitude ?? 0, b.Latitude ?? 0, b.Longitude ?? 0);
            if (distance > 1) continue;
            pairs.Add(new(ToSource(a), ToSource(b), Math.Round(difference, 1), Math.Round(distance, 2)));
        }
        return pairs.OrderByDescending(pair => pair.DifferenceInches).Take(MaxDifferingPairs).ToList();
    }

    private static string Describe(List<IceReport> lastWeek, int total, MeasuredRange? measured, IceReport? thinnest,
        int differingPairs, DateTime? latest, bool isPartial, DateTime now)
    {
        if (latest is null)
            return "No community reports in this area in the last 180 days. Conditions here are unknown.";

        if (lastWeek.Count == 0)
            return $"No community reports in this area in the last 7 days. The newest report is {Age(now - latest.Value)} old " +
                   $"and may not reflect current conditions ({(isPartial ? "at least " : "")}{Count(total, "report")} in the last 180 days).";

        var sentences = new List<string>
        {
            $"{(isPartial ? "At least " : "")}{Count(lastWeek.Count, "community report")} in this area in the last 7 days; " +
            $"the newest is {Age(now - latest.Value)} old."
        };
        if (measured is { Reports: 1 })
            sentences.Add($"One was reported as measured, at {Inches(measured.MinThickness)}.");
        else if (measured is not null)
            sentences.Add($"{measured.Reports} were reported as measured, from {Inches(measured.MinThickness)} to " +
                          $"{Inches(measured.MaxThickness)} (median {Inches(measured.MedianThickness)}).");
        else
            sentences.Add("None were reported as measured.");
        if (thinnest is not null && lastWeek.Count > 1)
            sentences.Add($"The thinnest was {Inches(thinnest.Thickness)}{(string.IsNullOrWhiteSpace(thinnest.LakeName) ? "" : $" at {thinnest.LakeName}")}, " +
                          $"submitted {thinnest.CreatedAt.ToString("MMM d, yyyy", CultureInfo.InvariantCulture)} (UTC).");
        if (differingPairs > 0)
            sentences.Add("Some reports close together in place and time differ substantially.");
        return string.Join(' ', sentences);
    }

    private static SourceReport ToSource(IceReport report) =>
        new(report.Id ?? "", report.LakeName, report.Thickness, report.IsMeasured, report.CreatedAt);

    private static double Median(List<double> sorted) => sorted.Count % 2 == 1
        ? sorted[sorted.Count / 2]
        : Math.Round((sorted[sorted.Count / 2 - 1] + sorted[sorted.Count / 2]) / 2, 2);

    private static string Inches(double value) => $"{value.ToString("0.##", CultureInfo.InvariantCulture)} in";
    private static string Count(int value, string noun) => $"{value} {noun}{(value == 1 ? "" : "s")}";
    private static string Age(TimeSpan age) => age.TotalHours < 1 ? "less than an hour"
        : age.TotalHours < 48 ? Count((int)age.TotalHours, "hour") : Count((int)age.TotalDays, "day");
}
