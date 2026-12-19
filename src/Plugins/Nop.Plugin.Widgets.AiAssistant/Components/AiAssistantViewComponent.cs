using Microsoft.AspNetCore.Mvc;
using Nop.Plugin.Widgets.AiAssistant.Services;
using Nop.Web.Framework.Components;

namespace Nop.Plugin.Widgets.AiAssistant.Components;

/// <summary>
/// Renders the floating chat window
/// </summary>
public class AiAssistantViewComponent : NopViewComponent
{
    private readonly AiAssistantService _assistantService;
    private readonly AiAssistantSettings _settings;

    public AiAssistantViewComponent(AiAssistantService assistantService, AiAssistantSettings settings)
    {
        _assistantService = assistantService;
        _settings = settings;
    }

    public IViewComponentResult Invoke(string widgetZone, object additionalData)
    {
        if (!_settings.Enabled)
            return Content(string.Empty);

        var aiMode = !string.IsNullOrEmpty(_assistantService.GetApiKey());
        return View("~/Plugins/Widgets.AiAssistant/Views/PublicInfo.cshtml", aiMode);
    }
}
