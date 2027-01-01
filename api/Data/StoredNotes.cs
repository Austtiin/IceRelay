using IceRelay.Api.Models;

namespace IceRelay.Api.Data;

/// <summary>The Notes column holds "notes | Conditions: a, b | Location: x". ContentValidator keeps "|" out of user text.</summary>
public static class StoredNotes
{
    private const string Separator = " | ";
    private const string ConditionsLabel = "Conditions:";
    private const string LocationLabel = "Location:";

    public static string? Encode(IceReport report)
    {
        var parts = new List<string>();
        if (!string.IsNullOrWhiteSpace(report.Notes)) parts.Add(report.Notes);
        if (report.IceQuality is { Count: > 0 }) parts.Add($"{ConditionsLabel} {string.Join(", ", report.IceQuality)}");
        if (!string.IsNullOrWhiteSpace(report.Location)) parts.Add($"{LocationLabel} {report.Location}");
        return parts.Count == 0 ? null : string.Join(Separator, parts);
    }

    public static (string? Notes, List<string>? Conditions, string? Location) Decode(string? stored)
    {
        string? location = null;
        List<string>? conditions = null;
        var notes = new List<string>();
        foreach (var part in (stored ?? "").Split(Separator, StringSplitOptions.RemoveEmptyEntries))
        {
            if (part.StartsWith(LocationLabel, StringComparison.Ordinal))
                location = part[LocationLabel.Length..].Trim();
            else if (part.StartsWith(ConditionsLabel, StringComparison.Ordinal))
                conditions = [.. part[ConditionsLabel.Length..].Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)];
            else
                notes.Add(part);
        }
        return (notes.Count > 0 ? string.Join(Separator, notes) : null, conditions, location);
    }
}
