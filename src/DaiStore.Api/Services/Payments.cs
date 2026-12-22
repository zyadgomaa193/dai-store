// واجهة الدفع الموحدة. المفعّل الآن: الدفع عند الاستلام فقط.
// لإضافة بوابة (Paymob / PayTabs / Tap): أنشئ صنفاً يطبّق IPaymentGateway وسجّله في Program.cs،
// ثم أضف اسمه لـ Store:Markets:<السوق>:PaymentMethods. مفاتيح البوابة تأتي من متغيرات البيئة فقط.
namespace DaiStore.Api.Services;

public sealed record PaymentInit(string PaymentStatus, string? RedirectUrl = null);

public interface IPaymentGateway
{
    string Method { get; }
    /// يبدأ الدفع بعد إنشاء الطلب. للبوابات الإلكترونية يرجع رابط الدفع، ولا يُعتبر الطلب مدفوعاً إلا بعد Webhook موقّع.
    Task<PaymentInit> StartAsync(Order order, CancellationToken ct);
}

public sealed class CashOnDeliveryGateway : IPaymentGateway
{
    public string Method => "cod";
    public Task<PaymentInit> StartAsync(Order order, CancellationToken ct) => Task.FromResult(new PaymentInit("pending"));
}
