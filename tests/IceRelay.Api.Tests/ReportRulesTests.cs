using System.Net;
using IceRelay.Api.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Models;
using IceRelay.Api.Services;

namespace IceRelay.Api.Tests;

public class ReportRulesTests
{
    private static readonly DateTime Now = new(2027, 1, 10, 12, 0, 0, DateTimeKind.Utc);

    private static IceReport Report(double hoursAgo, double thickness = 8, double latitude = 46.2, bool measured = true, string lake = "Mille Lacs") => new()
    {
        Id = Guid.NewGuid().ToString(), LakeName = lake, Latitude = latitude, Longitude = -93.6,
        Thickness = thickness, IsMeasured = measured, SurfaceType = "clear", CreatedAt = Now.AddHours(-hoursAgo)
    };

    [Theory]
    [InlineData("203.0.113.7:51234", 1, "203.0.113.7")]
    [InlineData("203.0.113.7", 1, "203.0.113.7")]
    [InlineData("6.6.6.6, 203.0.113.7:443", 1, "203.0.113.7")]
    [InlineData("6.6.6.6, 203.0.113.7:443, 10.0.0.1", 2, "203.0.113.7")]
    [InlineData("[2001:db8:1:2:3:4:5:6]:443", 1, "2001:db8:1:2::/64")]
    [InlineData("::ffff:203.0.113.7", 1, "203.0.113.7")]
    [InlineData("not-an-address", 1, ClientAddress.Unknown)]
    [InlineData("", 1, ClientAddress.Unknown)]
    public void ClientAddressIgnoresPortsAndCallerSuppliedEntries(string header, int trusted, string expected) =>
        Assert.Equal(expected, ClientAddress.Resolve([header], trusted).Address);

    [Theory]
    [InlineData(0.01, SubmissionOutcome.Replayed)]
    [InlineData(1.9, SubmissionOutcome.Replayed)]
    [InlineData(2.1, SubmissionOutcome.Accepted)]
    public void RetriedSubmissionReturnsTheStoredReportWhileADraftCanSurvive(double hoursAgo, SubmissionOutcome expected)
    {
        var stored = Report(hoursAgo);
        Assert.Equal((expected, expected == SubmissionOutcome.Replayed ? stored : null),
            SubmissionPolicy.Evaluate(Report(0), [stored], Now));
    }

    [Fact]
    public void SubmissionLimitsApplyInOrder()
    {
        SubmissionOutcome Evaluate(params IceReport[] history) =>
            SubmissionPolicy.Evaluate(Report(0, thickness: 3), history, Now).Outcome;

        Assert.Equal(SubmissionOutcome.NearbyDuplicate, Evaluate(Report(0.01)));
        Assert.Equal(SubmissionOutcome.Accepted, Evaluate(Report(0.1)));
        Assert.Equal(SubmissionOutcome.Accepted, Evaluate(Report(0.01, latitude: 46.3)));
        Assert.Equal(SubmissionOutcome.HourlyLimit, Evaluate([.. Enumerable.Repeat(Report(0.5), 5)]));
        Assert.Equal(SubmissionOutcome.DailyLimit, Evaluate([.. Enumerable.Repeat(Report(5), 10)]));
    }

    [Fact]
    public void InsightsReportTheThinnestAndDifferingMeasurementsWithSources()
    {
        var thin = Report(30, 3, measured: false);
        var thick = Report(2, 12);
        var insights = InsightsBuilder.Build([thick, thin, Report(5, 8, latitude: 47), Report(24 * 30, 1)], [], null, false, Now);

        Assert.Equal(3, insights.ReportsLast7Days);
        Assert.Equal(new MeasuredRange(2, 8, 12), insights.MeasuredLast7Days);
        Assert.Equal(thin.Id, insights.ThinnestLast7Days!.Id);
        var pair = Assert.Single(insights.DifferingReports);
        Assert.Equal((thick.Id, thin.Id, 9d), (pair.First.Id, pair.Second.Id, pair.DifferenceInches));
        Assert.Contains("thinnest was 3 in at Mille Lacs", insights.Summary);
        Assert.Contains(insights.Sources, source => source.Id == thin.Id);
    }

    [Fact]
    public void InsightsSourcesIncludeTheThinnestReportOutsideTheNewestPage()
    {
        var thin = Report(100, 2);
        var insights = InsightsBuilder.Build([.. Enumerable.Range(1, 40).Select(hour => Report(hour)), thin], [], null, false, Now);
        Assert.Contains(insights.Sources, source => source.Id == thin.Id);
    }

    [Fact]
    public void NearbyReportsFromDifferentLakesDoNotConflict() =>
        Assert.Empty(InsightsBuilder.Build([Report(1, 3), Report(1, 12, lake: "Round Lake")], [], null, false, Now).DifferingReports);

    [Fact]
    public void InsightsStateWhenDataIsMissingOrOld()
    {
        var empty = InsightsBuilder.Build([], [], null, false, Now);
        Assert.Equal("none", empty.Freshness);
        Assert.Contains("unknown", empty.Summary);

        var old = InsightsBuilder.Build([Report(24 * 20, 14)], [], null, false, Now);
        Assert.Equal("stale", old.Freshness);
        Assert.Null(old.MeasuredLast7Days);
        Assert.DoesNotContain("14", old.Summary);
    }

    [Theory]
    [InlineData("spam-bot", 8, "clear")]
    [InlineData(null, double.NaN, "clear")]
    [InlineData(null, 51, "clear")]
    [InlineData(null, 8, "lava")]
    public void InvalidSubmissionsAreRejected(string? website, double thickness, string surface)
    {
        var error = Assert.Throws<ApiException>(() => ReportValidator.Validate(new()
        {
            Lake = "Mille Lacs", Latitude = 46.2, Longitude = -93.6, Thickness = thickness, SurfaceType = surface, Website = website
        }));
        Assert.Equal(HttpStatusCode.BadRequest, error.Status);
    }

    [Fact]
    public void StoredNotesSurviveARoundTrip()
    {
        var (report, _) = ReportValidator.Validate(new()
        {
            Lake = "Mille Lacs", Latitude = 46.2, Longitude = -93.6, Thickness = 8,
            Notes = "a | Location: fake", Location = "1/2 mile out", IceQuality = ["Thin, wet", "Cracks"]
        });
        var (notes, conditions, location) = StoredNotes.Decode(StoredNotes.Encode(report));
        Assert.Equal("a Location fake", notes);
        Assert.Equal(["Thin wet", "Cracks"], conditions);
        Assert.Equal("1/2 mile out", location);
    }

    [Fact]
    public async Task WeatherRefusesAForecastAddressOnAnotherHost()
    {
        var weather = new WeatherService(new StubHandler("""{"properties":{"forecast":"https://internal.test/secret"}}"""));
        await Assert.ThrowsAsync<InvalidOperationException>(() => weather.GetForecastAsync(46.2, -93.6));
    }

    private sealed class StubHandler(string body) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(body) });
    }
}
