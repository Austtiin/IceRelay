using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace IceRelay.Api.Helpers;

public static class ContentValidator
{
    private static readonly HashSet<string> ProfanityList = new(StringComparer.OrdinalIgnoreCase)
    {
        "fuck", "shit", "damn", "ass", "bitch", "crap", "hell", "bastard",
        "asshole", "dick", "cock", "pussy", "cunt", "whore", "slut", "fag",
        "nigger", "nigga", "retard", "rape", "kys"
    };

    private static readonly char[] WordSeparators = " ,.!?\"/()&+:\r\n\t".ToCharArray();

    // Single everyday words such as "deal" or "visit" are deliberately absent: they appear in real ice notes.
    private static readonly Regex[] SpamPatterns =
    [
        new(@"https?://", RegexOptions.IgnoreCase),
        new(@"www\.", RegexOptions.IgnoreCase),
        new(@"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
        new(@"(\b\w+\b)(\s*\1){3,}", RegexOptions.IgnoreCase),
        new(@"(.)\1{10,}"),
        new(@"\$\s*\d+|\d+\s*(?:dollars|USD)\b", RegexOptions.IgnoreCase),
        new(@"\b(?:buy\s+(?:now|cheap)|click\s+here|subscribe|discount|for\s+sale|limited\s+offer|kill\s+yourself|visit\s+(?:my|our)\s+(?:site|website|page|shop|store))\b", RegexOptions.IgnoreCase)
    ];

    public static ValidationResult ValidateText(string? text, string fieldName, int maxLength = 500)
    {
        if (string.IsNullOrWhiteSpace(text)) return Valid(string.Empty);
        if (text.Length > maxLength) return TooLong(fieldName, maxLength);

        var normalized = NormalizeMeasurements(text);
        if (SpamPatterns.Any(pattern => pattern.IsMatch(normalized)))
            return Invalid($"{fieldName} contains spam or inappropriate content");

        var unmasked = normalized.Replace('@', 'a').Replace('3', 'e').Replace('1', 'i').Replace('0', 'o').Replace('$', 's');
        if (ContainsProfanity(normalized) || ContainsProfanity(unmasked))
            return Invalid($"{fieldName} contains inappropriate language. Please keep content professional and family-friendly.");

        // Replace with a space, never with nothing: deleting a character between digits changes a measurement.
        var cleaned = Regex.Replace(normalized, @"[^\p{L}\p{M}\p{Nd} .,!?'""/+()&%#~°:-]", " ");
        // "Location:" and "Conditions:" are storage labels, so a colon is only kept inside a time such as 7:30.
        cleaned = Regex.Replace(cleaned, @"(?<!\d):|:(?!\d)", " ");
        cleaned = Regex.Replace(cleaned, @"[.,!?'""/-]{4,}", "...");
        cleaned = Regex.Replace(cleaned, @"\s{2,}", " ").Trim();

        return cleaned.Length > maxLength ? TooLong(fieldName, maxLength) : Valid(cleaned);
    }

    public static ValidationResult ValidateLakeName(string? lakeName)
    {
        if (string.IsNullOrWhiteSpace(lakeName)) return Invalid("Lake name is required");

        var result = ValidateText(lakeName, "Lake name", 100);
        if (!result.IsValid) return result;
        if (result.CleanedText!.Length < 3) return Invalid("Lake name must be at least 3 characters");

        var invariant = CultureInfo.InvariantCulture;
        return Valid(invariant.TextInfo.ToTitleCase(result.CleanedText.ToLower(invariant)));
    }

    private static string NormalizeMeasurements(string text)
    {
        // Phones insert typographic quotes, dashes, and single-character fractions.
        text = Regex.Replace(text, @"[\u2018\u2019\u2032]", "'");
        text = Regex.Replace(text, @"[\u201C\u201D\u2033]", "\"");
        text = Regex.Replace(text, @"[\u2010-\u2015\u2212]", "-");
        text = Regex.Replace(text, @"(?<=\d)(?=[\u00B2\u00B3\u00B9\u00BC-\u00BE\u2070-\u2079\u2150-\u215E])", " ");
        text = text.Normalize(NormalizationForm.FormKC).Replace('\u2044', '/');
        // Comparisons become words wherever they appear: "< one inch" must not be published as "one inch".
        text = Regex.Replace(text, @"<(/?[A-Za-z]+\s*/?)>", " $1 ");
        text = text.Replace("\u00B1", "+/-").Replace('\u2248', '~');
        text = Regex.Replace(text, @"-+>|\u2192", " to ");
        text = Regex.Replace(text, @"\u2264|<=|=<", " at most ");
        text = Regex.Replace(text, @"\u2265|>=|=>", " at least ");
        text = Regex.Replace(text, @"<+", " less than ");
        return Regex.Replace(text, @">+", " more than ");
    }
    private static bool ContainsProfanity(string text) =>
        text.Split(WordSeparators, StringSplitOptions.RemoveEmptyEntries).Any(ProfanityList.Contains);

    private static ValidationResult Valid(string text) => new() { IsValid = true, CleanedText = text };
    private static ValidationResult Invalid(string message) => new() { IsValid = false, ErrorMessage = message };
    private static ValidationResult TooLong(string fieldName, int maxLength) =>
        Invalid($"{fieldName} exceeds maximum length of {maxLength} characters");
}

public class ValidationResult
{
    public bool IsValid { get; set; }
    public string? CleanedText { get; set; }
    public string? ErrorMessage { get; set; }
}