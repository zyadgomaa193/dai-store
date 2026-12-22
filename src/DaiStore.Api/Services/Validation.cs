// التحقق من بيانات العميل: الاسم والجوال (سعودي أو مصري) والمدينة والعنوان
using System.Text.RegularExpressions;

namespace DaiStore.Api.Services;

public static class Validation
{
    static readonly Regex Email = new(@"^[^@\s]{1,64}@[^@\s]{1,255}\.[^@\s]{2,}$", RegexOptions.Compiled);

    /// يحوّل الأرقام العربية الهندية إلى لاتينية ويحذف كل ما ليس رقماً
    public static string Digits(string? s)
    {
        if (string.IsNullOrEmpty(s)) return "";
        var sb = new System.Text.StringBuilder();
        foreach (var ch in s)
        {
            if (ch is >= '0' and <= '9') sb.Append(ch);
            else if (ch is >= '\u0660' and <= '\u0669') sb.Append((char)('0' + (ch - '\u0660')));
            else if (ch is >= '\u06F0' and <= '\u06F9') sb.Append((char)('0' + (ch - '\u06F0')));
        }
        return sb.ToString();
    }

    /// يرجع الرقم بصيغة E.164 أو null إن لم يكن جوالاً صالحاً في السوق
    public static string? NormalizePhone(string? raw, string marketCode, string countryCode)
    {
        var d = Digits(raw);
        if (d.StartsWith("00")) d = d[2..];
        if (d.StartsWith(countryCode)) d = d[countryCode.Length..];
        if (d.StartsWith("0")) d = d[1..];
        var ok = marketCode.ToUpperInvariant() switch
        {
            "SA" => Regex.IsMatch(d, @"^5\d{8}$"),          // 05XXXXXXXX
            "EG" => Regex.IsMatch(d, @"^1[0125]\d{8}$"),    // 01XXXXXXXXX
            _ => Regex.IsMatch(d, @"^\d{8,12}$")
        };
        return ok ? $"+{countryCode}{d}" : null;
    }

    public static List<ApiIssue> ValidateCustomer(OrderRequest r, string marketCode, MarketOptions market, string? locale, out string? phoneE164)
    {
        var issues = new List<ApiIssue>();
        var name = r.CustomerName?.Trim() ?? "";
        if (name.Length < 3 || name.Length > 80) issues.Add(Msg.Issue("name_required", locale, "customerName"));
        phoneE164 = NormalizePhone(r.Phone, marketCode, market.PhoneCountryCode);
        if (phoneE164 is null) issues.Add(Msg.Issue("phone_invalid", locale, "phone"));
        if (!string.IsNullOrWhiteSpace(r.Email) && !Email.IsMatch(r.Email.Trim())) issues.Add(Msg.Issue("email_invalid", locale, "email"));
        var city = r.City?.Trim() ?? "";
        if (city.Length < 2 || city.Length > 60) issues.Add(Msg.Issue("city_required", locale, "city"));
        var addr = r.Address?.Trim() ?? "";
        if (addr.Length < 8 || addr.Length > 300) issues.Add(Msg.Issue("address_required", locale, "address"));
        if ((r.Notes?.Length ?? 0) > 300) issues.Add(Msg.Issue("notes_too_long", locale, "notes"));
        return issues;
    }
}
