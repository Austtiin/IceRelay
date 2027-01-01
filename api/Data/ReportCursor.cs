using System.Globalization;
using IceRelay.Api.Models;

namespace IceRelay.Api.Data;

/// <summary>Opaque position after the last report of a page.</summary>
public sealed record ReportCursor(DateTime CreatedAt, Guid Id)
{
    public static ReportCursor After(IceReport report) => new(report.CreatedAt, Guid.Parse(report.Id!));

    public static bool TryParse(string value, out ReportCursor? cursor)
    {
        cursor = null;
        var parts = value.Split('_');
        if (parts.Length != 2 ||
            !long.TryParse(parts[0], NumberStyles.None, CultureInfo.InvariantCulture, out var ticks) ||
            ticks > DateTime.MaxValue.Ticks || !Guid.TryParseExact(parts[1], "N", out var id))
            return false;
        cursor = new(new DateTime(ticks, DateTimeKind.Utc), id);
        return true;
    }

    public override string ToString() => $"{CreatedAt.Ticks.ToString(CultureInfo.InvariantCulture)}_{Id:N}";
}
