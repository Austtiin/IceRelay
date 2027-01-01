using System.Globalization;
using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;

namespace IceRelay.Api.Services;

public sealed record WeatherPeriod(string Name, DateTimeOffset StartTime, DateTimeOffset EndTime, double Temperature,
    string TemperatureUnit, string WindSpeed, string WindDirection, string ShortForecast);

public sealed record WeatherForecast(string Source, string SourceUrl, DateTimeOffset UpdatedAt, DateTimeOffset RetrievedAt,
    IReadOnlyList<WeatherPeriod> Periods, string Limitation);

/// <summary>Forecasts from the US National Weather Service, which is free and needs no key.</summary>
public sealed class WeatherService
{
    private const string ApiHost = "api.weather.gov";
    private readonly HttpClient _http;
    private readonly MemoryCache _cache = new(new MemoryCacheOptions { SizeLimit = 500 });

    public WeatherService() : this(new SocketsHttpHandler
    {
        AllowAutoRedirect = false,
        PooledConnectionLifetime = TimeSpan.FromMinutes(15)
    }) { }

    public WeatherService(HttpMessageHandler handler)
    {
        _http = new HttpClient(handler)
        {
            BaseAddress = new Uri($"https://{ApiHost}"),
            Timeout = TimeSpan.FromSeconds(5),
            MaxResponseContentBufferSize = 1_000_000
        };
        _http.DefaultRequestHeaders.UserAgent.ParseAdd("IceRelay/1.0 (+https://www.icerelay.net/contact/)");
        _http.DefaultRequestHeaders.Accept.ParseAdd("application/geo+json");
    }

    /// <summary>Returns null where the National Weather Service has no forecast.</summary>
    public async Task<WeatherForecast?> GetForecastAsync(double latitude, double longitude)
    {
        // Two decimals is about 1 km: enough for a forecast, without passing on an exact position.
        var point = string.Create(CultureInfo.InvariantCulture, $"{latitude:0.##},{longitude:0.##}");
        if (_cache.TryGetValue(point, out WeatherForecast? cached)) return cached;

        var forecast = await FetchAsync(point);
        _cache.Set(point, forecast, new MemoryCacheEntryOptions
        {
            Size = 1,
            AbsoluteExpirationRelativeToNow = forecast is null ? TimeSpan.FromHours(6) : TimeSpan.FromMinutes(30)
        });
        return forecast;
    }

    private async Task<WeatherForecast?> FetchAsync(string point)
    {
        using var pointResponse = await _http.GetAsync($"/points/{point}");
        if (pointResponse.StatusCode == HttpStatusCode.NotFound) return null;
        using var pointDocument = await ReadJsonAsync(pointResponse);
        var forecastUrl = new Uri(pointDocument.RootElement.GetProperty("properties").GetProperty("forecast").GetString()!);
        if (forecastUrl.Scheme != Uri.UriSchemeHttps || forecastUrl.Host != ApiHost)
            throw new InvalidOperationException("The weather service returned an unexpected forecast address.");

        using var forecastResponse = await _http.GetAsync(forecastUrl);
        using var forecastDocument = await ReadJsonAsync(forecastResponse);
        var properties = forecastDocument.RootElement.GetProperty("properties");
        var periods = properties.GetProperty("periods").EnumerateArray().Take(6).Select(period => new WeatherPeriod(
            Text(period, "name"),
            period.GetProperty("startTime").GetDateTimeOffset(),
            period.GetProperty("endTime").GetDateTimeOffset(),
            period.GetProperty("temperature").GetDouble(),
            Text(period, "temperatureUnit"),
            Text(period, "windSpeed"),
            Text(period, "windDirection"),
            Text(period, "shortForecast"))).ToList();

        var coordinates = point.Split(',');
        return new("US National Weather Service",
            $"https://forecast.weather.gov/MapClick.php?lat={coordinates[0]}&lon={coordinates[1]}",
            properties.GetProperty("updateTime").GetDateTimeOffset(), DateTimeOffset.UtcNow, periods,
            "This is an air forecast. It does not measure or predict ice thickness.");
    }

    private static async Task<JsonDocument> ReadJsonAsync(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
    }

    private static string Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString()! : "";
}
