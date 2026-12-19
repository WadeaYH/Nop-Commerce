using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Routing;
using Nop.Web.Framework;
using Nop.Web.Framework.Mvc.Routing;
using Nop.Web.Infrastructure;

namespace Nop.Plugin.Widgets.AiAssistant.Infrastructure;

public class RouteProvider : BaseRouteProvider, IRouteProvider
{
    public void RegisterRoutes(IEndpointRouteBuilder endpointRouteBuilder)
    {
        endpointRouteBuilder.MapControllerRoute(name: AiAssistantDefaults.ConfigurationRouteName,
            pattern: "Admin/AiAssistant/Configure",
            defaults: new { controller = "AiAssistant", action = "Configure", area = AreaNames.ADMIN });

        var lang = GetLanguageRoutePattern();
        endpointRouteBuilder.MapControllerRoute(name: AiAssistantDefaults.ChatRouteName,
            pattern: $"{lang}/ai-assistant/chat",
            defaults: new { controller = "AiAssistantPublic", action = "Chat" });

        endpointRouteBuilder.MapControllerRoute(name: AiAssistantDefaults.ArcadeStartRouteName,
            pattern: $"{lang}/arcade/start",
            defaults: new { controller = "AiAssistantPublic", action = "ArcadeStart" });

        endpointRouteBuilder.MapControllerRoute(name: AiAssistantDefaults.ArcadeClaimRouteName,
            pattern: $"{lang}/arcade/claim",
            defaults: new { controller = "AiAssistantPublic", action = "ArcadeClaim" });
    }

    public int Priority => 0;
}
