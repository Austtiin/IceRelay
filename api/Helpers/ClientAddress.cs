using System.Net;

namespace IceRelay.Api.Helpers;

/// <summary>
/// Resolves the caller from X-Forwarded-For. Each trusted proxy appends the address it saw, so the
/// caller is the entry TRUSTED_PROXY_COUNT places from the right; anything further left is caller-supplied.
/// </summary>
public readonly record struct ClientAddress(string Address, int ForwardedEntries)
{
    public const string Unknown = "unknown";

    // Static Web Apps and the Functions front end each add one entry in production.
    private const int DefaultTrustedProxyCount = 2;

    public static int TrustedProxyCount =>
        int.TryParse(Environment.GetEnvironmentVariable("TRUSTED_PROXY_COUNT"), out var count) && count > 0 ? count : DefaultTrustedProxyCount;

    public static ClientAddress Resolve(IEnumerable<string>? headerValues, int trustedProxyCount)
    {
        var entries = string.Join(',', headerValues ?? [])
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (entries.Length == 0) return new(Unknown, 0);

        var entry = entries[Math.Max(0, entries.Length - trustedProxyCount)];
        // App Service appends "address:port", which IPAddress.TryParse rejects.
        return IPEndPoint.TryParse(entry, out var endpoint)
            ? new(Canonical(endpoint.Address), entries.Length)
            : new(Unknown, entries.Length);
    }

    // One subscriber normally controls a whole IPv6 /64, so limit by prefix rather than by address.
    private static string Canonical(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();
        if (address.AddressFamily != System.Net.Sockets.AddressFamily.InterNetworkV6) return address.ToString();
        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, 8, 8);
        return $"{new IPAddress(bytes)}/64";
    }
}