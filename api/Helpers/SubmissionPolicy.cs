using IceRelay.Api.Models;

namespace IceRelay.Api.Helpers;

public enum SubmissionOutcome { Accepted, Replayed, NearbyDuplicate, HourlyLimit, DailyLimit }

/// <summary>Decides whether a submission is stored, given the same client's reports from the last 24 hours.</summary>
public static class SubmissionPolicy
{
    public const int MaxReportsPerHour = 5;
    public const int MaxReportsPerDay = 10;

    public static (SubmissionOutcome Outcome, IceReport? Existing) Evaluate(
        IceReport candidate, IReadOnlyCollection<IceReport> clientReports, DateTime now)
    {
        // A client that lost the response retries the same body; return the stored report instead of storing it twice.
        // The report form keeps an unsent draft for 2 hours, so a retry can arrive that late.
        var replay = clientReports.FirstOrDefault(report =>
            report.CreatedAt > now.AddHours(-2) && IsSameReport(report, candidate));
        if (replay is not null) return (SubmissionOutcome.Replayed, replay);

        if (clientReports.Any(report => report.CreatedAt > now.AddMinutes(-5) && DistanceKm(report, candidate) < 0.1))
            return (SubmissionOutcome.NearbyDuplicate, null);
        if (clientReports.Count(report => report.CreatedAt > now.AddHours(-1)) >= MaxReportsPerHour)
            return (SubmissionOutcome.HourlyLimit, null);
        if (clientReports.Count(report => report.CreatedAt > now.AddHours(-24)) >= MaxReportsPerDay)
            return (SubmissionOutcome.DailyLimit, null);
        return (SubmissionOutcome.Accepted, null);
    }

    private static bool IsSameReport(IceReport a, IceReport b) =>
        string.Equals(a.LakeName, b.LakeName, StringComparison.OrdinalIgnoreCase) &&
        a.Thickness.Equals(b.Thickness) && a.IsMeasured == b.IsMeasured && a.SurfaceType == b.SurfaceType &&
        (a.Notes ?? "") == (b.Notes ?? "") && (a.Location ?? "") == (b.Location ?? "") &&
        (a.IceQuality ?? []).SequenceEqual(b.IceQuality ?? []) &&
        DistanceKm(a, b) < 0.001;

    private static double DistanceKm(IceReport a, IceReport b) =>
        Geo.DistanceKm(a.Latitude ?? 0, a.Longitude ?? 0, b.Latitude ?? 0, b.Longitude ?? 0);
}