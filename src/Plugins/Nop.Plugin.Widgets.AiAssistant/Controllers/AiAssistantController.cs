using Microsoft.AspNetCore.Mvc;
using Nop.Plugin.Widgets.AiAssistant.Models;
using Nop.Plugin.Widgets.AiAssistant.Services;
using Nop.Services.Configuration;
using Nop.Services.Localization;
using Nop.Services.Messages;
using Nop.Services.Security;
using Nop.Web.Framework;
using Nop.Web.Framework.Controllers;
using Nop.Web.Framework.Mvc.Filters;

namespace Nop.Plugin.Widgets.AiAssistant.Controllers;

/// <summary>
/// Admin configuration page
/// </summary>
[Area(AreaNames.ADMIN)]
[AuthorizeAdmin]
[AutoValidateAntiforgeryToken]
public class AiAssistantController : BasePluginController
{
    private readonly AiAssistantSettings _settings;
    private readonly ILocalizationService _localizationService;
    private readonly INotificationService _notificationService;
    private readonly ISettingService _settingService;

    public AiAssistantController(AiAssistantSettings settings,
        ILocalizationService localizationService,
        INotificationService notificationService,
        ISettingService settingService)
    {
        _settings = settings;
        _localizationService = localizationService;
        _notificationService = notificationService;
        _settingService = settingService;
    }

    [CheckPermission(StandardPermission.Configuration.MANAGE_WIDGETS)]
    public IActionResult Configure()
    {
        var model = new ConfigurationModel
        {
            Enabled = _settings.Enabled,
            ModelName = _settings.Model,
            ApiBaseUrl = _settings.ApiBaseUrl,
            MaxProductsPerSearch = _settings.MaxProductsPerSearch,
            ExtraInstructions = _settings.ExtraInstructions,
            KeyStatus = !string.IsNullOrWhiteSpace(_settings.ApiKey) ? "Saved"
                : !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(AiAssistantDefaults.ApiKeyEnvironmentVariable)) ? "Environment"
                : "Missing"
        };

        return View("~/Plugins/Widgets.AiAssistant/Views/Configure.cshtml", model);
    }

    [HttpPost]
    [CheckPermission(StandardPermission.Configuration.MANAGE_WIDGETS)]
    public async Task<IActionResult> Configure(ConfigurationModel model)
    {
        if (!ModelState.IsValid)
            return Configure();

        _settings.Enabled = model.Enabled;
        _settings.Model = string.IsNullOrWhiteSpace(model.ModelName) ? AiAssistantDefaults.DefaultModel : model.ModelName.Trim();
        _settings.ApiBaseUrl = string.IsNullOrWhiteSpace(model.ApiBaseUrl) ? AiAssistantDefaults.DefaultApiBaseUrl : model.ApiBaseUrl.Trim();
        _settings.MaxProductsPerSearch = Math.Clamp(model.MaxProductsPerSearch, 1, 12);
        _settings.ExtraInstructions = model.ExtraInstructions?.Trim() ?? string.Empty;

        //an empty key field keeps the saved key; the checkbox removes it
        if (model.ClearApiKey)
            _settings.ApiKey = string.Empty;
        else if (!string.IsNullOrWhiteSpace(model.ApiKey))
            _settings.ApiKey = model.ApiKey.Trim();

        await _settingService.SaveSettingAsync(_settings);
        _notificationService.SuccessNotification(await _localizationService.GetResourceAsync("Admin.Plugins.Saved"));

        return RedirectToAction(nameof(Configure));
    }
}
