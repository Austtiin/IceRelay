using System.Net;
using System.Reflection;
using System.Text.Json;
using IceRelay.Api.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Services;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;

namespace IceRelay.Api.Functions;

public class PlatformFunction(ReportRepository repository, WeatherService weather, ILogger<PlatformFunction> logger)
{
    private static readonly string Version =
        typeof(PlatformFunction).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "unknown";

    /// <summary>Only ?deep=true touches the database, so routine pings do not keep a serverless database awake.</summary>
    [Function("Health")]
    public Task<HttpResponseData> Health(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "health")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "Health check failed", async () =>
        {
            var database = "not checked";
            if (req.Query["deep"] == "true")
            {
                try
                {
                    await repository.PingAsync();
                    database = "ok";
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Health check could not read the database");
                    database = "unavailable";
                }
            }
            var healthy = database != "unavailable";
            return await ApiHttp.JsonAsync(req, new
            {
                Status = healthy ? "ok" : "unavailable",
                Database = database,
                Version,
                ApiHttp.ClientOf(req).ForwardedEntries,
                ClientAddress.TrustedProxyCount
            }, healthy ? HttpStatusCode.OK : HttpStatusCode.ServiceUnavailable);
        });

    [Function("GetWeather")]
    public Task<HttpResponseData> GetWeather(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "weather")] HttpRequestData req) =>
        ApiHttp.RunAsync(req, logger, "Could not load the forecast. Please try again later.", async () =>
        {
            var (latitude, longitude) = (ApiHttp.Number(req, "latitude"), ApiHttp.Number(req, "longitude"));
            if (!Geo.IsValid(latitude, longitude))
                throw new ApiException(HttpStatusCode.BadRequest, "Provide valid latitude and longitude");
            try
            {
                var forecast = await weather.GetForecastAsync(latitude, longitude)
                    ?? throw new ApiException(HttpStatusCode.NotFound, "No National Weather Service forecast covers this location");
                return await ApiHttp.JsonAsync(req, forecast, cacheSeconds: 900);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException
                or KeyNotFoundException or InvalidOperationException or FormatException or ArgumentException)
            {
                logger.LogWarning(ex, "The National Weather Service request failed");
                throw new ApiException(HttpStatusCode.BadGateway, "The weather service is not responding. Please try again later.");
            }
        });
}
