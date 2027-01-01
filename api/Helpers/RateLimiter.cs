using System.Security.Cryptography;
using System.Text;

namespace IceRelay.Api.Helpers;

/// <summary>Per-worker request limit. Durable submission limits live in SQL; see ReportRepository.</summary>
public static class RateLimiter
{
    public const int MaxRequestsPerMinute = 60;

    private static readonly object SyncRoot = new();
    private static readonly Dictionary<string, Queue<DateTime>> RequestLog = new();
    private static DateTime _lastCleanup = DateTime.UtcNow;

    public static bool IsRateLimited(string clientAddress)
    {
        var clientKey = HashClientIdentifier(clientAddress);
        lock (SyncRoot)
        {
            var now = DateTime.UtcNow;
            var cutoff = now.AddMinutes(-1);
            if (now - _lastCleanup > TimeSpan.FromMinutes(5))
            {
                foreach (var key in RequestLog.Where(item => item.Value.All(time => time <= cutoff)).Select(item => item.Key).ToArray())
                    RequestLog.Remove(key);
                _lastCleanup = now;
            }

            if (!RequestLog.TryGetValue(clientKey, out var requests))
                RequestLog[clientKey] = requests = new Queue<DateTime>();
            while (requests.TryPeek(out var oldest) && oldest <= cutoff) requests.Dequeue();
            if (requests.Count >= MaxRequestsPerMinute) return true;
            requests.Enqueue(now);
            return false;
        }
    }

    public static string HashClientIdentifier(string clientIdentifier)
    {
        var secret = Environment.GetEnvironmentVariable("RATE_LIMIT_HASH_SECRET");
        if (string.IsNullOrWhiteSpace(secret))
            throw new InvalidOperationException("RATE_LIMIT_HASH_SECRET is not configured.");
        return Convert.ToBase64String(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(clientIdentifier)));
    }
}