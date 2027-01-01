using System.Globalization;
using System.Net;
using IceRelay.Api.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Models;
using IceRelay.Api.Services;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;

namespace IceRelay.Api.Functions;

public class ReportsFunction(ReportRepository repository, ILogger<ReportsFunction> logger)
{
    private static readonly string[] FlagReasons =
        ["offensive", "other", "outdated", "spam", "wrong-location", "wrong-thickness"];

    [Function("GetReports")]
    public Task<HttpResponseData> GetReports(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports")] HttpRequestData req) =>
        ListAsync(req, defaultLimit: 6, _ => null);

    [Function("GetReportsInBounds")]
    public Task<HttpResponseData> GetReportsInBounds(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports/bounds")] HttpRequestData req) =>
        ListAsync(req, defaultLimit: 100, request => ApiHttp.ReadBounds(request));

    [Function("GetReport")]
    public Task<HttpResponseData> GetReport(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports/{id:guid}")] HttpRequestData req, Guid id) =>
        ApiHttp.RunAsync(req, logger, "An error occurred while retrieving the report", async () =>
            await ApiHttp.JsonAsync(req, await repository.GetByIdAsync(id)
                ?? throw new ApiException(HttpStatusCode.NotFound, "Report not found")));

    private Task<HttpResponseData> ListAsync(HttpRequestData req, int defaultLimit, Func<HttpRequestData, GeoBounds?> readBounds) =>
        ApiHttp.RunAsync(req, logger, "An error occurred while retrieving reports", async () =>
        {
            var bounds = readBounds(req);
            var limit = defaultLimit;
            if (req.Query["limit"] is { } limitText &&
                (!int.TryParse(limitText, NumberStyles.None, CultureInfo.InvariantCulture, out limit) || limit is < 1 or > 100))
                throw Bad("Limit must be between 1 and 100");
            ReportCursor? before = null;
            if (req.Query["before"] is { } cursorText && !ReportCursor.TryParse(cursorText, out before))
                throw Bad("The before cursor is not valid");
            DateTime? since = null;
            if (req.Query["since"] is { } sinceText)
                since = DateTimeOffset.TryParse(sinceText, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var parsed)
                    ? parsed.UtcDateTime : throw Bad("Since must be a date and time such as 2027-01-10T12:00:00Z");
            var surface = req.Query["surface"] is { } surfaceText ? ReportValidator.StoredSurface(surfaceText) : null;

            // One extra row shows whether another page exists.
            var reports = await repository.GetLatestAsync(limit + 1, before, bounds, since, surface);
            var page = reports.Take(limit).ToList();
            var response = await ApiHttp.JsonAsync(req, page);
            if (reports.Count > limit) response.Headers.Add("X-Next-Cursor", ReportCursor.After(page[^1]).ToString());
            return response;
        });

    [Function("GetReportInsights")]
    public Task<HttpResponseData> GetReportInsights(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports/insights")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "Could not summarize reports. Please try again later.", async () =>
        {
            var bounds = ApiHttp.ReadBounds(req);
            var lake = string.IsNullOrWhiteSpace(req.Query["lake"]) ? null : req.Query["lake"]!.Trim();
            if (lake is { Length: > 100 }) throw Bad("Provide a lake name of at most 100 characters");
            var (reports, seasons) = await repository.GetInsightDataAsync(bounds, lake);
            var insights = InsightsBuilder.Build(reports, seasons, lake,
                reports.Count == ReportRepository.MaxInsightReports, DateTime.UtcNow);
            return await ApiHttp.JsonAsync(req, insights, cacheSeconds: 60);
        });

    [Function("CreateReport")]
    public Task<HttpResponseData> CreateReport(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "Could not save the report. Please try again later.", async () =>
        {
            var (report, surfaceType) = ReportValidator.Validate(await ApiHttp.ReadJsonAsync<CreateReportRequest>(req));
            var client = ApiHttp.ClientOf(req).Address;
            if (client == ClientAddress.Unknown)
                logger.LogWarning("No client address was available, so this report shares one submission limit with other such reports");

            var result = await repository.SubmitAsync(new(report, surfaceType, RateLimiter.HashClientIdentifier(client)));
            logger.LogInformation("Report submission {Outcome} {ReportId}", result.Outcome, result.Report?.Id);
            return result.Outcome switch
            {
                SubmissionOutcome.Accepted => await ApiHttp.JsonAsync(req, result.Report, HttpStatusCode.Created),
                SubmissionOutcome.Replayed => await ApiHttp.JsonAsync(req, result.Report),
                SubmissionOutcome.NearbyDuplicate => throw new ApiException(HttpStatusCode.Conflict,
                    "You recently submitted a report at this location. Please wait at least 5 minutes before submitting another report from the same spot."),
                SubmissionOutcome.HourlyLimit => throw new ApiException(HttpStatusCode.TooManyRequests,
                    $"You can only submit {SubmissionPolicy.MaxReportsPerHour} reports per hour. Please try again later.", 3600),
                _ => throw new ApiException(HttpStatusCode.TooManyRequests,
                    $"You can only submit {SubmissionPolicy.MaxReportsPerDay} reports per day. Please try again tomorrow.", 86400)
            };
        });

    [Function("FlagReport")]
    public Task<HttpResponseData> FlagReport(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports/{id:guid}/flags")] HttpRequestData req, Guid id) =>
        ApiHttp.RunAsync(req, logger, "Could not send the flag. Please try again later.", async () =>
        {
            var request = await ApiHttp.ReadJsonAsync<FlagReportRequest>(req);
            if (!FlagReasons.Contains(request.Reason)) throw Bad($"Reason must be one of: {string.Join(", ", FlagReasons)}");
            try
            {
                var reporter = RateLimiter.HashClientIdentifier(ApiHttp.ClientOf(req).Address);
                return await repository.FlagAsync(id, request.Reason!, reporter) switch
                {
                    FlagOutcome.Queued => await ApiHttp.TextAsync(req, HttpStatusCode.Accepted, "Thanks. Your flag was added to the review queue."),
                    FlagOutcome.ReportNotFound => throw new ApiException(HttpStatusCode.NotFound, "Report not found"),
                    _ => throw new ApiException(HttpStatusCode.TooManyRequests, "Daily flag limit reached. Please try again tomorrow.", 86400)
                };
            }
            catch (SqlException ex) when (ex.Number is 207 or 208 or 229)
            {
                logger.LogError(ex, "Flagging needs api/sql/002-moderation.sql and SELECT, INSERT permission on dbo.ReportFlags");
                throw new ApiException(HttpStatusCode.ServiceUnavailable, "Flagging is not available right now");
            }
        });

    [Function("GetNearbyReports")]
    public Task<HttpResponseData> GetNearbyReports(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports/nearby")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "Could not load nearby reports. Please try again later.", async () =>
        {
            var request = await ApiHttp.ReadJsonAsync<NearbyReportsRequest>(req);
            if (!Geo.IsValid(request.Latitude, request.Longitude) || !(request.RadiusKm is > 0 and <= 500))
                throw Bad("Provide valid coordinates and a radius greater than 0 and at most 500 km");
            return await ApiHttp.JsonAsync(req, await repository.GetNearbyAsync(request.Latitude, request.Longitude, request.RadiusKm));
        });

    [Function("GetLakeReports")]
    public Task<HttpResponseData> GetLakeReports(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports/lake/{lakeName}")] HttpRequestData req, string lakeName) =>
        ApiHttp.RunAsync(req, logger, "Could not load lake reports. Please try again later.", async () =>
        {
            if (string.IsNullOrWhiteSpace(lakeName) || lakeName.Trim().Length > 100)
                throw Bad("Provide a lake name of at most 100 characters");
            return await ApiHttp.JsonAsync(req, await repository.GetByLakeAsync(lakeName.Trim()));
        });

    [Function("DetectLakeByLocation")]
    public Task<HttpResponseData> DetectLakeByLocation(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "reports/detect-lake")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "An error occurred while detecting lake", async () =>
        {
            var request = await ApiHttp.ReadJsonAsync<DetectLakeRequest>(req);
            if (!Geo.IsValid(request.Latitude, request.Longitude)) throw Bad("Provide valid latitude and longitude");
            var lake = await repository.DetectLakeAsync(request.Latitude, request.Longitude)
                ?? throw new ApiException(HttpStatusCode.NotFound, "No lake found at this location. You can be the first to report!");
            return await ApiHttp.JsonAsync(req, lake);
        });

    [Function("SearchLakeNames")]
    public Task<HttpResponseData> SearchLakeNames(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "reports/search-lakes")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "An error occurred while searching", async () =>
        {
            var query = req.Query["q"]?.Trim() ?? "";
            if (query.Length is < 2 or > 100) throw Bad("Query must be between 2 and 100 characters");
            return await ApiHttp.JsonAsync(req, await repository.SearchLakesAsync(query), cacheSeconds: 60);
        });

    private static ApiException Bad(string message) => new(HttpStatusCode.BadRequest, message);
}
