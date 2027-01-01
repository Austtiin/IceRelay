using System.Net;
using IceRelay.Api.Models;

namespace IceRelay.Api.Helpers;

public static class ReportValidator
{
    /// <summary>Returns a cleaned report and its stored surface type, or throws an ApiException naming the problem.</summary>
    public static (IceReport Report, string SurfaceType) Validate(CreateReportRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.Website)) throw Bad("This report could not be accepted");
        if (!Geo.IsValid(request.Latitude, request.Longitude) || request.Latitude == 0 || request.Longitude == 0)
            throw Bad("Latitude and Longitude are required");
        if (!double.IsFinite(request.Thickness) || request.Thickness is < 0 or > 50)
            throw Bad("Thickness must be between 0 and 50 inches");

        var surfaceType = StoredSurface(request.SurfaceType);

        if (request.IceQuality is { Count: > 10 }) throw Bad("At most 10 ice conditions may be included");
        var conditions = new List<string>();
        foreach (var condition in request.IceQuality ?? [])
        {
            // Conditions are stored as a comma-separated list.
            var cleaned = Clean(ContentValidator.ValidateText(condition?.Replace(',', ' '), "Ice condition", 50));
            conditions.Add(cleaned ?? throw Bad("Ice conditions must not be empty"));
        }

        var report = new IceReport
        {
            LakeName = Clean(ContentValidator.ValidateLakeName(request.Lake)),
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Thickness = request.Thickness,
            SurfaceType = surfaceType.ToLowerInvariant(),
            IsMeasured = request.IsMeasured,
            Method = request.Method,
            IceQuality = conditions,
            Location = Clean(ContentValidator.ValidateText(request.Location, "Location", 200)),
            Notes = Clean(ContentValidator.ValidateText(request.Notes, "Notes", 500))
        };
        return (report, surfaceType);
    }

    /// <summary>Returns the stored form of a surface type, or throws an ApiException when it is not one.</summary>
    public static string StoredSurface(string? surface) => surface?.ToLowerInvariant() switch
    {
        "clear" => "Clear",
        "snow" or "snow-covered" => "Snow",
        "slush" => "Slush",
        "refrozen" => "Refrozen",
        _ => throw Bad("Surface type must be clear, snow, slush, or refrozen")
    };

    private static string? Clean(ValidationResult result) => !result.IsValid
        ? throw Bad(result.ErrorMessage!)
        : string.IsNullOrWhiteSpace(result.CleanedText) ? null : result.CleanedText;

    private static ApiException Bad(string message) => new(HttpStatusCode.BadRequest, message);
}
