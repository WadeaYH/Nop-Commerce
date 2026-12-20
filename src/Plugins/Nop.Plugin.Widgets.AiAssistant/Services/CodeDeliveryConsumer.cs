using System.Net;
using System.Security.Cryptography;
using System.Text;
using Nop.Core.Domain.Orders;
using Nop.Core.Domain.Payments;
using Nop.Services.Catalog;
using Nop.Services.Events;
using Nop.Services.Localization;
using Nop.Services.Messages;
using Nop.Services.Orders;

namespace Nop.Plugin.Widgets.AiAssistant.Services;

/// <summary>
/// Delivers the digital codes. There is nothing to ship, so a paid order goes straight to Complete,
/// and its codes are created right then: one demo code per unit bought, saved as an order note the customer can see.
/// - the order page shows these notes as "Your codes" cards with a Copy button (theme script)
/// - the "Order completed" email gets them through the %Order.Codes% token
/// - the PDF invoice lists them in its own "Your codes" section
/// Note format: "Code | {product name} | PIX-XXXX-XXXX-XXXX"
/// </summary>
public class CodeDeliveryConsumer :
    IConsumer<OrderPaidEvent>,
    IConsumer<OrderStatusChangedEvent>,
    IConsumer<EntityTokensAddedEvent<Order>>
{
    public const string NotePrefix = "Code |";
    private const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I, easy to read and type

    private readonly ILanguageService _languageService;
    private readonly IOrderService _orderService;
    private readonly IProductService _productService;

    public CodeDeliveryConsumer(ILanguageService languageService, IOrderService orderService, IProductService productService)
    {
        _languageService = languageService;
        _orderService = orderService;
        _productService = productService;
    }

    /// <summary>
    /// The order became Complete. nopCommerce raises this before it builds the "Order completed" email and its PDF,
    /// so creating the codes here puts them in both.
    /// </summary>
    public async Task HandleEventAsync(OrderStatusChangedEvent eventMessage)
    {
        var order = eventMessage.Order;
        if (order?.OrderStatus == OrderStatus.Complete && order.PaymentStatus == PaymentStatus.Paid)
            await DeliverAsync(order);
    }

    /// <summary>
    /// Paid without becoming Complete (for example an admin marks it paid by hand): deliver anyway
    /// </summary>
    public async Task HandleEventAsync(OrderPaidEvent eventMessage)
    {
        if (eventMessage.Order != null)
            await DeliverAsync(eventMessage.Order);
    }

    /// <summary>
    /// Adds %Order.Codes% to every email that has order tokens (empty until the order is paid)
    /// </summary>
    public async Task HandleEventAsync(EntityTokensAddedEvent<Order> eventMessage)
    {
        var order = eventMessage.Entity;
        if (order == null || eventMessage.Tokens.Any(t => t.Key == "Order.Codes"))
            return;

        var codes = await GetCodesAsync(order.Id);
        var html = string.Empty;
        if (codes.Any())
        {
            var language = await _languageService.GetLanguageByIdAsync(order.CustomerLanguageId);
            html = CodesHtml(codes, language?.Rtl == true);
        }
        eventMessage.Tokens.Add(new Token("Order.Codes", html, true));
    }

    private async Task DeliverAsync(Order order)
    {
        // never deliver twice (both events can fire for the same order)
        if ((await GetCodesAsync(order.Id)).Any())
            return;

        foreach (var item in await _orderService.GetOrderItemsAsync(order.Id))
        {
            var product = await _productService.GetProductByIdAsync(item.ProductId);
            var name = product?.Name ?? "Product";
            for (var i = 0; i < Math.Max(1, item.Quantity); i++)
            {
                await _orderService.InsertOrderNoteAsync(new OrderNote
                {
                    OrderId = order.Id,
                    Note = $"{NotePrefix} {name} | {NewCode()}",
                    DisplayToCustomer = true,
                    CreatedOnUtc = DateTime.UtcNow
                });
            }
        }
    }

    private async Task<List<(string Name, string Code)>> GetCodesAsync(int orderId)
    {
        var notes = await _orderService.GetOrderNotesByOrderIdAsync(orderId, displayToCustomer: true);
        return notes
            .Where(n => n.Note?.StartsWith(NotePrefix, StringComparison.Ordinal) == true)
            .OrderBy(n => n.Id)
            .Select(n => n.Note.Split('|'))
            .Where(p => p.Length >= 3)
            .Select(p => (p[1].Trim(), p[^1].Trim()))
            .ToList();
    }

    /// <summary>
    /// The codes as email-safe HTML: one dark card per code, in the store's lime and ink colours
    /// </summary>
    private static string CodesHtml(List<(string Name, string Code)> codes, bool rtl)
    {
        var start = rtl ? "right" : "left";
        var dir = rtl ? "rtl" : "ltr";
        var font = "'Segoe UI', Tahoma, Arial, sans-serif";
        var title = rtl ? "رموزك" : "Your codes";
        var hint = rtl
            ? "انسخ الرمز وفعّله في المنصة (Steam أو Xbox أو التطبيق). الرموز محفوظة أيضاً في صفحة طلبك."
            : "Copy a code and redeem it on its platform (Steam, Xbox or the app). They're also saved on your order page.";

        var sb = new StringBuilder();
        sb.Append($"<div dir=\"{dir}\" style=\"margin-top:24px;font-family:{font};text-align:{start};\">");
        sb.Append($"<div style=\"font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8a93a3;margin-bottom:8px;\">{title}</div>");
        foreach (var (name, code) in codes)
        {
            sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin-bottom:10px;background:#0c0e13;border-radius:14px;\">");
            sb.Append($"<tr><td dir=\"{dir}\" style=\"padding:14px 18px;text-align:{start};\">");
            sb.Append($"<div style=\"font-size:13px;color:#b3bacb;margin-bottom:8px;\">{WebUtility.HtmlEncode(name)}</div>");
            sb.Append($"<div dir=\"ltr\" style=\"display:inline-block;padding:8px 14px;border-radius:10px;background:#b8f04a;color:#0c0e13;font-family:Consolas,'Courier New',monospace;font-size:18px;font-weight:700;letter-spacing:2px;\">{WebUtility.HtmlEncode(code)}</div>");
            sb.Append("</td></tr></table>");
        }
        sb.Append($"<div style=\"font-size:13px;line-height:1.6;color:#8a93a3;\">{hint}</div></div>");
        return sb.ToString();
    }

    private static string NewCode()
    {
        var chars = new char[12];
        for (var i = 0; i < chars.Length; i++)
            chars[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
        var s = new string(chars);
        return $"PIX-{s[..4]}-{s.Substring(4, 4)}-{s.Substring(8, 4)}";
    }
}
