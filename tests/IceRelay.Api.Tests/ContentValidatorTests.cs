using IceRelay.Api.Helpers;

namespace IceRelay.Api.Tests;

public class ContentValidatorTests
{
    [Theory]
    [InlineData("1/2 inch of skim ice", "1/2 inch of skim ice")]
    [InlineData("3/4\" near shore", "3/4\" near shore")]
    [InlineData("<4 inches at the inlet", "less than 4 inches at the inlet")]
    [InlineData("> 10 inches mid-lake", "more than 10 inches mid-lake")]
    [InlineData("< one inch at the inlet", "less than one inch at the inlet")]
    [InlineData("<half an inch", "less than half an inch")]
    [InlineData("<~2 inches", "less than ~2 inches")]
    [InlineData("ice<4 inches", "ice less than 4 inches")]
    [InlineData("=>4 inches", "at least 4 inches")]
    [InlineData("4 -> 6 inches", "4 to 6 inches")]
    [InlineData("4\u00B11 inches", "4+/-1 inches")]
    [InlineData("4½ inches", "4 1/2 inches")]
    [InlineData("4–6 inches", "4-6 inches")]
    [InlineData("5″ then 3″", "5\" then 3\"")]
    [InlineData("6\n4", "6 4")]
    [InlineData("6|4", "6 4")]
    [InlineData("Don’t cross", "Don't cross")]
    [InlineData("Checked at 7:30", "Checked at 7:30")]
    public void MeasurementsKeepTheirMeaning(string input, string expected)
    {
        var result = ContentValidator.ValidateText(input, "Notes");
        Assert.True(result.IsValid, result.ErrorMessage);
        Assert.Equal(expected, result.CleanedText);
    }

    [Theory]
    [InlineData("A good deal of slush by the access")]
    [InlineData("Would not visit the north bay, open water")]
    public void OrdinarySafetyNotesAreNotSpam(string input) =>
        Assert.True(ContentValidator.ValidateText(input, "Notes").IsValid);

    [Theory]
    [InlineData("see https://example.test")]
    [InlineData("mail me@example.test")]
    [InlineData("click here to win")]
    [InlineData("buy now")]
    [InlineData("ｗｗｗ.example.test")]
    [InlineData("sh1t ice")]
    public void SpamAndProfanityAreRejected(string input) =>
        Assert.False(ContentValidator.ValidateText(input, "Notes").IsValid);

    [Fact]
    public void MarkupAndStorageDelimitersCannotSurvive()
    {
        var result = ContentValidator.ValidateText("<b>hi</b> | Location: fake | Conditions: fake", "Notes");
        Assert.True(result.IsValid);
        Assert.DoesNotContain('<', result.CleanedText!);
        Assert.DoesNotContain('|', result.CleanedText!);
        Assert.DoesNotContain("Location:", result.CleanedText!);
    }

    [Fact]
    public void LakeNamesKeepNonEnglishLetters() =>
        Assert.Equal("Lac La Ronge É", ContentValidator.ValidateLakeName("lac la ronge é").CleanedText);
}
