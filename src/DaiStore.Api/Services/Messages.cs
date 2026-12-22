// رسائل الأخطاء بالعربية والإنجليزية، تُختار حسب لغة الطلب
namespace DaiStore.Api.Services;

public static class Msg
{
    static readonly Dictionary<string, (string Ar, string En)> M = new()
    {
        ["name_required"] = ("الاسم الكامل مطلوب", "Full name is required"),
        ["phone_invalid"] = ("رقم جوال صحيح مطلوب", "A valid mobile number is required"),
        ["email_invalid"] = ("البريد الإلكتروني غير صحيح", "The email address is not valid"),
        ["city_required"] = ("المدينة مطلوبة", "City is required"),
        ["address_required"] = ("العنوان بالتفصيل مطلوب", "Full address is required"),
        ["notes_too_long"] = ("الملاحظات طويلة جداً", "Notes are too long"),
        ["cart_empty"] = ("السلة فارغة", "Your cart is empty"),
        ["too_many_lines"] = ("عدد المنتجات في السلة أكبر من المسموح", "Too many different items in the cart"),
        ["product_unknown"] = ("منتج غير متاح", "Product is not available"),
        ["product_unavailable_market"] = ("المنتج غير متاح في هذا السوق", "Product is not available in this market"),
        ["quantity_invalid"] = ("كمية غير صالحة", "Invalid quantity"),
        ["out_of_stock"] = ("الكمية المطلوبة غير متوفرة", "Requested quantity is not in stock"),
        ["market_unsupported"] = ("السوق غير مدعوم", "Unsupported market"),
        ["payment_method_unavailable"] = ("وسيلة الدفع غير متاحة", "Payment method is not available"),
        ["invalid_cart"] = ("سلة غير صالحة", "Invalid cart"),
        ["invalid_order"] = ("بيانات الطلب غير مكتملة", "The order details are incomplete"),
        ["not_found"] = ("غير موجود", "Not found"),
        ["order_not_found"] = ("الطلب غير موجود", "Order not found"),
        ["product_not_found"] = ("المنتج غير موجود", "Product not found"),
        ["unauthorized"] = ("غير مصرح", "Unauthorized"),
        ["bad_request"] = ("طلب غير صالح", "Bad request"),
        ["server_error"] = ("حدث خطأ غير متوقع، حاول لاحقاً", "Something went wrong, please try again"),
        ["too_many_requests"] = ("محاولات كثيرة، انتظر قليلاً", "Too many requests, please wait a moment"),
        ["invalid_transition"] = ("لا يمكن نقل الطلب إلى هذه الحالة", "This status change is not allowed"),
    };

    public static string Get(string code, string? locale) =>
        M.TryGetValue(code, out var m) ? (IsEn(locale) ? m.En : m.Ar) : code;

    public static bool IsEn(string? locale) => locale?.StartsWith("en", StringComparison.OrdinalIgnoreCase) == true;
    public static ApiIssue Issue(string code, string? locale, string? field = null, string? extra = null) =>
        new(code, field, extra is null ? Get(code, locale) : $"{Get(code, locale)}: {extra}");
}
