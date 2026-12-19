using Nop.Core.Domain.Cms;
using Nop.Plugin.Widgets.AiAssistant.Components;
using Nop.Services.Cms;
using Nop.Services.Configuration;
using Nop.Services.Localization;
using Nop.Services.Plugins;
using Nop.Web.Framework.Infrastructure;
using Nop.Web.Framework.Mvc.Routing;

namespace Nop.Plugin.Widgets.AiAssistant;

/// <summary>
/// AI shopping assistant widget
/// </summary>
public class AiAssistantPlugin : BasePlugin, IWidgetPlugin
{
    private readonly ILanguageService _languageService;
    private readonly ILocalizationService _localizationService;
    private readonly INopUrlHelper _nopUrlHelper;
    private readonly ISettingService _settingService;
    private readonly WidgetSettings _widgetSettings;

    public AiAssistantPlugin(ILanguageService languageService,
        ILocalizationService localizationService,
        INopUrlHelper nopUrlHelper,
        ISettingService settingService,
        WidgetSettings widgetSettings)
    {
        _languageService = languageService;
        _localizationService = localizationService;
        _nopUrlHelper = nopUrlHelper;
        _settingService = settingService;
        _widgetSettings = widgetSettings;
    }

    public bool HideInWidgetList => false;

    public Task<IList<string>> GetWidgetZonesAsync()
    {
        return Task.FromResult<IList<string>>(new List<string> { PublicWidgetZones.BodyEndHtmlTagBefore });
    }

    public Type GetWidgetViewComponent(string widgetZone)
    {
        return typeof(AiAssistantViewComponent);
    }

    public override string GetConfigurationPageUrl()
    {
        return _nopUrlHelper.RouteUrl(AiAssistantDefaults.ConfigurationRouteName);
    }

    public override async Task InstallAsync()
    {
        await _settingService.SaveSettingAsync(new AiAssistantSettings
        {
            Enabled = true,
            ApiKey = string.Empty,
            Model = AiAssistantDefaults.DefaultModel,
            ApiBaseUrl = AiAssistantDefaults.DefaultApiBaseUrl,
            MaxProductsPerSearch = 6,
            ExtraInstructions = string.Empty
        });

        if (!_widgetSettings.ActiveWidgetSystemNames.Contains(AiAssistantDefaults.SystemName))
        {
            _widgetSettings.ActiveWidgetSystemNames.Add(AiAssistantDefaults.SystemName);
            await _settingService.SaveSettingAsync(_widgetSettings);
        }

        await AddResourcesAsync();
        await base.InstallAsync();
    }

    public override async Task UpdateAsync(string currentVersion, string targetVersion)
    {
        await AddResourcesAsync();
        await base.UpdateAsync(currentVersion, targetVersion);
    }

    public override async Task UninstallAsync()
    {
        await _settingService.DeleteSettingAsync<AiAssistantSettings>();

        if (_widgetSettings.ActiveWidgetSystemNames.Contains(AiAssistantDefaults.SystemName))
        {
            _widgetSettings.ActiveWidgetSystemNames.Remove(AiAssistantDefaults.SystemName);
            await _settingService.SaveSettingAsync(_widgetSettings);
        }

        await _localizationService.DeleteLocaleResourcesAsync("Plugins.Widgets.AiAssistant");
        await base.UninstallAsync();
    }

    /// <summary>
    /// Adds English resources for every language, then Arabic ones for Arabic languages
    /// </summary>
    private async Task AddResourcesAsync()
    {
        await _localizationService.AddOrUpdateLocaleResourceAsync(Resources.ToDictionary(r => r.Key, r => r.En));

        foreach (var language in await _languageService.GetAllLanguagesAsync(showHidden: true))
        {
            if (language.LanguageCulture?.StartsWith("ar", StringComparison.OrdinalIgnoreCase) == true)
                await _localizationService.AddOrUpdateLocaleResourceAsync(Resources.ToDictionary(r => r.Key, r => r.Ar), language.Id);
        }
    }

    private static readonly (string Key, string En, string Ar)[] Resources =
    [
        // admin
        ("Plugins.Widgets.AiAssistant.Enabled", "Show chat widget", "إظهار نافذة المحادثة"),
        ("Plugins.Widgets.AiAssistant.Enabled.Hint", "Show the AI shopping assistant on every page of the store.", "إظهار المساعد الذكي في كل صفحات المتجر."),
        ("Plugins.Widgets.AiAssistant.ApiKey", "OpenAI API key", "مفتاح OpenAI API"),
        ("Plugins.Widgets.AiAssistant.ApiKey.Hint", "Secret key from platform.openai.com. Leave empty to use the OPENAI_API_KEY environment variable of the server.", "المفتاح السري من platform.openai.com. اتركه فارغاً لاستخدام متغير البيئة OPENAI_API_KEY على الخادم."),
        ("Plugins.Widgets.AiAssistant.Model", "Model", "النموذج"),
        ("Plugins.Widgets.AiAssistant.Model.Hint", "OpenAI model name, for example gpt-4.1-mini or gpt-4o-mini.", "اسم نموذج OpenAI، مثل gpt-4.1-mini أو gpt-4o-mini."),
        ("Plugins.Widgets.AiAssistant.ApiBaseUrl", "API base URL", "عنوان API"),
        ("Plugins.Widgets.AiAssistant.ApiBaseUrl.Hint", "Base URL of the OpenAI API or any OpenAI-compatible API.", "عنوان OpenAI API أو أي واجهة متوافقة معها."),
        ("Plugins.Widgets.AiAssistant.MaxProductsPerSearch", "Products per search", "عدد المنتجات في كل بحث"),
        ("Plugins.Widgets.AiAssistant.MaxProductsPerSearch.Hint", "How many matching products the assistant sees when it searches the catalog.", "عدد المنتجات التي يراها المساعد عند البحث في الكتالوج."),
        ("Plugins.Widgets.AiAssistant.ExtraInstructions", "Extra instructions / FAQ", "تعليمات إضافية / أسئلة شائعة"),
        ("Plugins.Widgets.AiAssistant.ExtraInstructions.Hint", "Any extra facts or rules for the assistant, such as FAQ answers or current promotions.", "أي معلومات أو قواعد إضافية للمساعد، مثل إجابات الأسئلة الشائعة أو العروض الحالية."),
        ("Plugins.Widgets.AiAssistant.KeyStatus.Saved", "An API key is saved. Leave the field empty to keep it.", "تم حفظ مفتاح API. اترك الحقل فارغاً للإبقاء عليه."),
        ("Plugins.Widgets.AiAssistant.KeyStatus.Environment", "No key saved; the OPENAI_API_KEY environment variable is set and will be used.", "لا يوجد مفتاح محفوظ؛ سيتم استخدام متغير البيئة OPENAI_API_KEY."),
        ("Plugins.Widgets.AiAssistant.KeyStatus.Missing", "No API key yet. Until you add one, the assistant runs in basic mode: it searches the catalog but cannot hold a conversation.", "لا يوجد مفتاح API بعد. حتى تضيفه يعمل المساعد في الوضع الأساسي: يبحث في الكتالوج دون محادثة ذكية."),
        ("Plugins.Widgets.AiAssistant.ClearKey", "Remove saved key", "حذف المفتاح المحفوظ"),
        ("Plugins.Widgets.AiAssistant.Description", "<p>The AI shopping assistant is a chat window on every store page. It uses OpenAI with tool calling to search this store's real catalog, show product cards with live prices in the customer's currency, add products to the cart, list the signed-in customer's own orders, and answer questions about delivery, refunds and coupons, in English or Arabic.</p>", "<p>المساعد الذكي نافذة محادثة في كل صفحات المتجر. يستخدم OpenAI مع استدعاء الأدوات للبحث في كتالوج المتجر الفعلي، وعرض بطاقات المنتجات بالأسعار بعملة العميل، وإضافة المنتجات إلى السلة، وعرض طلبات العميل المسجل، والإجابة عن أسئلة التسليم والاسترداد والكوبونات بالعربية أو الإنجليزية.</p>"),

        // storefront
        ("Plugins.Widgets.AiAssistant.Title", "Shopping assistant", "مساعد التسوق"),
        ("Plugins.Widgets.AiAssistant.Status.Online", "Online · replies instantly", "متصل · يرد فوراً"),
        ("Plugins.Widgets.AiAssistant.Status.Basic", "Basic mode", "الوضع الأساسي"),
        ("Plugins.Widgets.AiAssistant.Open", "Chat with our shopping assistant", "تحدث مع مساعد التسوق"),
        ("Plugins.Widgets.AiAssistant.Close", "Close chat", "إغلاق المحادثة"),
        ("Plugins.Widgets.AiAssistant.Reset", "New conversation", "محادثة جديدة"),
        ("Plugins.Widgets.AiAssistant.Placeholder", "Ask about games, gift cards, orders…", "اسأل عن الألعاب أو البطاقات أو طلباتك…"),
        ("Plugins.Widgets.AiAssistant.Send", "Send", "إرسال"),
        ("Plugins.Widgets.AiAssistant.Welcome", "Hi! I'm the store's shopping assistant. I can find the right game key, gift card or subscription for your budget, check your orders, and tell you about current discount codes. What are you looking for?", "أهلاً! أنا مساعد التسوق في المتجر. أستطيع أن أجد لك مفتاح اللعبة أو بطاقة الهدايا أو الاشتراك المناسب لميزانيتك، وأتابع طلباتك، وأخبرك بأكواد الخصم الحالية. عمّ تبحث؟"),
        ("Plugins.Widgets.AiAssistant.Suggestion1", "Recommend a game under $30", "اقترح لعبة بأقل من 30$"),
        ("Plugins.Widgets.AiAssistant.Suggestion2", "Which streaming subscriptions do you have?", "ما اشتراكات البث المتوفرة؟"),
        ("Plugins.Widgets.AiAssistant.Suggestion3", "Where is my order?", "أين طلبي؟"),
        ("Plugins.Widgets.AiAssistant.Suggestion4", "Any discount codes?", "هل توجد أكواد خصم؟"),
        ("Plugins.Widgets.AiAssistant.Options", "All options", "كل الخيارات"),
        ("Plugins.Widgets.AiAssistant.Group.Shop", "Shop", "تسوق"),
        ("Plugins.Widgets.AiAssistant.Group.Orders", "Orders", "الطلبات"),
        ("Plugins.Widgets.AiAssistant.Group.Help", "Help", "مساعدة"),
        ("Plugins.Widgets.AiAssistant.Option.Deals", "Show me the best deals right now", "اعرض لي أفضل العروض الآن"),
        ("Plugins.Widgets.AiAssistant.Option.Accounts", "Do you have ready-to-play game accounts?", "هل لديكم حسابات ألعاب جاهزة للعب؟"),
        ("Plugins.Widgets.AiAssistant.Option.TopUp", "I want to top up V-Bucks, Robux or UC", "أريد شحن V-Bucks أو Robux أو UC"),
        ("Plugins.Widgets.AiAssistant.Option.GiftCards", "Show gift cards for Steam, PlayStation and Xbox", "اعرض بطاقات هدايا ستيم وبلايستيشن وإكس بوكس"),
        ("Plugins.Widgets.AiAssistant.Option.Gift", "Help me pick a gift for a gamer", "ساعدني في اختيار هدية لمحب الألعاب"),
        ("Plugins.Widgets.AiAssistant.Option.AddToCart", "Add GTA V to my cart", "أضف GTA V إلى سلتي"),
        ("Plugins.Widgets.AiAssistant.Option.MyOrders", "Show my recent orders", "اعرض طلباتي الأخيرة"),
        ("Plugins.Widgets.AiAssistant.Option.Code", "Where do I find my game code after buying?", "أين أجد كود اللعبة بعد الشراء؟"),
        ("Plugins.Widgets.AiAssistant.Option.Delivery", "How fast is delivery?", "ما مدة التسليم؟"),
        ("Plugins.Widgets.AiAssistant.Option.Refund", "Can I get a refund?", "هل يمكنني استرجاع المبلغ؟"),
        ("Plugins.Widgets.AiAssistant.Option.Currency", "Which currencies can I pay in?", "ما العملات التي يمكنني الدفع بها؟"),
        ("Plugins.Widgets.AiAssistant.Option.Language", "Talk to me in Arabic", "تحدث معي بالإنجليزية"),
        ("Plugins.Widgets.AiAssistant.Option.Contact", "I need to talk to your team", "أريد التواصل مع فريق الدعم"),
        ("Plugins.Widgets.AiAssistant.View", "View", "عرض"),
        ("Plugins.Widgets.AiAssistant.AddToCart", "Add to cart", "أضف للسلة"),
        ("Plugins.Widgets.AiAssistant.Typing", "Thinking…", "يفكر…"),
        ("Plugins.Widgets.AiAssistant.Error", "Sorry, I couldn't reply just now. Please try again in a moment.", "عذراً، لم أتمكن من الرد الآن. حاول مرة أخرى بعد قليل."),
        ("Plugins.Widgets.AiAssistant.BasicMode.Found", "Live chat is offline right now, but here are products that match your message:", "المحادثة غير متاحة حالياً، لكن هذه منتجات تطابق رسالتك:"),
        ("Plugins.Widgets.AiAssistant.BasicMode.NotFound", "Live chat is offline right now and I couldn't find a product matching your message. Try a name like \"Netflix\", \"Steam\" or \"V-Bucks\".", "المحادثة غير متاحة حالياً ولم أجد منتجاً يطابق رسالتك. جرّب اسماً مثل \"Netflix\" أو \"Steam\" أو \"V-Bucks\"."),
        ("Plugins.Widgets.AiAssistant.Disclaimer", "Replies can be wrong. Check the product page before buying.", "قد تخطئ الردود. راجع صفحة المنتج قبل الشراء.")
    ];
}
