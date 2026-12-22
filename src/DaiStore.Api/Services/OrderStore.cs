// تخزين الطلبات: ملف JSON دائم بكتابة ذرية ونسخة احتياطية، خلف واجهة يسهل استبدالها بـ PostgreSQL
using System.Text.Json;

namespace DaiStore.Api.Services;

public interface IOrderStore
{
    IReadOnlyList<Order> All();
    Order? Find(string orderNumber);
    Order? FindByIdempotencyKey(string key);
    /// إجمالي الكمية المباعة (غير الملغاة) من منتج، لحساب المخزون المتاح
    int Sold(int productId);
    Task AddAsync(Order order);
    Task UpdateAsync(Order order);
}

public sealed class FileOrderStore : IOrderStore
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    readonly string _path;
    readonly object _lock = new();
    readonly SemaphoreSlim _io = new(1, 1);
    readonly List<Order> _orders;
    readonly ILogger<FileOrderStore> _log;

    public FileOrderStore(StoreOptions options, IHostEnvironment env, ILogger<FileOrderStore> log)
    {
        _log = log;
        var dir = options.DataDir ?? Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(dir);
        _path = Path.Combine(dir, "orders.json");
        if (File.Exists(_path))
        {
            try { _orders = JsonSerializer.Deserialize<List<Order>>(File.ReadAllText(_path), Json) ?? new(); }
            catch (Exception ex)
            {
                // لا نكتب فوق ملف تالف أبداً: نوقف الإقلاع ليتدخل المشرف ويستعيد النسخة .bak
                throw new InvalidOperationException($"ملف الطلبات تالف: {_path}. استعد النسخة {_path}.bak ثم أعد التشغيل.", ex);
            }
        }
        else _orders = new();
        _log.LogInformation("تم تحميل {Count} طلب من {Path}", _orders.Count, _path);
    }

    public IReadOnlyList<Order> All() { lock (_lock) return _orders.ToList(); }
    public Order? Find(string n) { lock (_lock) return _orders.FirstOrDefault(o => o.OrderNumber == n); }
    public Order? FindByIdempotencyKey(string key) { lock (_lock) return _orders.FirstOrDefault(o => o.IdempotencyKey == key); }
    public int Sold(int productId)
    {
        lock (_lock)
            return _orders.Where(o => o.Status != OrderStatus.Cancelled)
                          .SelectMany(o => o.Lines).Where(l => l.ProductId == productId).Sum(l => l.Quantity);
    }

    public async Task AddAsync(Order order)
    {
        lock (_lock) _orders.Add(order);
        await PersistAsync();
    }

    public async Task UpdateAsync(Order order)
    {
        lock (_lock)
        {
            var i = _orders.FindIndex(o => o.OrderNumber == order.OrderNumber);
            if (i >= 0) _orders[i] = order;
        }
        await PersistAsync();
    }

    // كتابة إلى ملف مؤقت ثم استبدال ذري، مع الاحتفاظ بنسخة .bak من الحالة السابقة
    async Task PersistAsync()
    {
        await _io.WaitAsync();
        try
        {
            string snapshot;
            lock (_lock) snapshot = JsonSerializer.Serialize(_orders, Json);
            var tmp = _path + ".tmp";
            await File.WriteAllTextAsync(tmp, snapshot);
            if (File.Exists(_path)) File.Replace(tmp, _path, _path + ".bak");
            else File.Move(tmp, _path);
        }
        finally { _io.Release(); }
    }
}
