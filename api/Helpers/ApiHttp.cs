using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;

namespace IceRelay.Api.Helpers;

/// <summary>Ends a request with a status and a message that is safe to show to the caller.</summary>
public sealed class ApiException(HttpStatusCode status, string message, int? retryAfterSeconds = null) : Exception(message)
{
    public HttpStatusCode Status { get; } = status;
    public int? RetryAfterSeconds { get; } = retryAfterSeconds;
}

public static class ApiHttp
{
    private const int MaxBodyBytes = 16384;
    private static readonly JsonSerializerOptions ReadOptions = new() { PropertyNameCaseInsensitive = true };

    /// <summary>Applies the request limit, then turns failures into plain-text responses without internal detail.</summary>
    public static async Task<HttpResponseData> RunAsync(
        HttpRequestData req, ILogger logger, string failureMessage, Func<Task<HttpResponseData>> action)
    {
        var function = req.FunctionContext.FunctionDefinition.Name;
        try
        {
            if (RateLimiter.IsRateLimited(ClientOf(req).Address))
                throw new ApiException(HttpStatusCode.TooManyRequests, "Too many requests. Please try again shortly.", 60);
            return await action();
        }
        catch (ApiException ex)
        {
            logger.LogInformation("{Function} rejected with {Status}", function, (int)ex.Status);
            var response = await TextAsync(req, ex.Status, ex.Message);
            if (ex.RetryAfterSeconds is { } seconds)
                response.Headers.Add("Retry-After", seconds.ToString(CultureInfo.InvariantCulture));
            return response;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "{Function} failed", function);
            return await TextAsync(req, HttpStatusCode.InternalServerError, failureMessage);
        }
    }

    public static ClientAddress ClientOf(HttpRequestData req) => ClientAddress.Resolve(
        req.Headers.TryGetValues("X-Forwarded-For", out var values) ? values : null, ClientAddress.TrustedProxyCount);

    public static async Task<HttpResponseData> JsonAsync<T>(
        HttpRequestData req, T body, HttpStatusCode status = HttpStatusCode.OK, int cacheSeconds = 0)
    {
        var response = req.CreateResponse();
        if (cacheSeconds > 0) response.Headers.Add("Cache-Control", $"public, max-age={cacheSeconds}");
        await response.WriteAsJsonAsync(body);
        response.StatusCode = status;
        return response;
    }

    public static async Task<HttpResponseData> TextAsync(HttpRequestData req, HttpStatusCode status, string message)
    {
        var response = req.CreateResponse(status);
        response.Headers.Add("Content-Type", "text/plain; charset=utf-8");
        await response.WriteStringAsync(message);
        return response;
    }

    public static async Task<T> ReadJsonAsync<T>(HttpRequestData req) where T : class
    {
        // A cross-site form cannot send this content type without a CORS preflight.
        var contentType = req.Headers.TryGetValues("Content-Type", out var values) ? values.FirstOrDefault() : null;
        if (!MediaTypeHeaderValue.TryParse(contentType, out var mediaType) ||
            !string.Equals(mediaType.MediaType, "application/json", StringComparison.OrdinalIgnoreCase))
            throw new ApiException(HttpStatusCode.UnsupportedMediaType, "Send the request as application/json");

        var buffer = new byte[MaxBodyBytes + 1];
        var length = await req.Body.ReadAtLeastAsync(buffer, buffer.Length, throwOnEndOfStream: false);
        if (length > MaxBodyBytes)
            throw new ApiException(HttpStatusCode.RequestEntityTooLarge, "Request body must not exceed 16 KiB");
        try
        {
            if (JsonSerializer.Deserialize<T>(buffer.AsSpan(0, length), ReadOptions) is { } value) return value;
        }
        catch (JsonException) { }
        throw new ApiException(HttpStatusCode.BadRequest, "Provide a valid JSON request body");
    }

    public static GeoBounds ReadBounds(HttpRequestData req)
    {
        var bounds = new GeoBounds(Number(req, "north"), Number(req, "south"), Number(req, "east"), Number(req, "west"));
        return bounds.IsValid ? bounds : throw new ApiException(HttpStatusCode.BadRequest, "Invalid bounds parameters");
    }

    /// <summary>Returns NaN for a missing or malformed number; coordinate validation rejects it.</summary>
    public static double Number(HttpRequestData req, string name) =>
        double.TryParse(req.Query[name], NumberStyles.Float, CultureInfo.InvariantCulture, out var value) ? value : double.NaN;
}
