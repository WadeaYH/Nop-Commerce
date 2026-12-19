using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Nop.Plugin.Widgets.AiAssistant.Models;
using Nop.Plugin.Widgets.AiAssistant.Services;
using Nop.Web.Framework.Controllers;

namespace Nop.Plugin.Widgets.AiAssistant.Controllers;

/// <summary>
/// Storefront chat endpoint used by the widget
/// </summary>
public class AiAssistantPublicController : BasePluginController
{
    private readonly AiAssistantService _assistantService;
    private readonly ArcadeService _arcadeService;
    private readonly AiAssistantSettings _settings;

    public AiAssistantPublicController(AiAssistantService assistantService, ArcadeService arcadeService, AiAssistantSettings settings)
    {
        _assistantService = assistantService;
        _arcadeService = arcadeService;
        _settings = settings;
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Chat([FromBody] ChatRequestModel model)
    {
        if (!_settings.Enabled)
            return NotFound();

        var response = await _assistantService.ChatAsync(model?.Messages);
        return Content(JsonSerializer.Serialize(response, _jsonOptions), "application/json");
    }

    /// <summary>
    /// Coin Maze: a new game begins
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ArcadeStart()
    {
        var runId = await _arcadeService.StartRunAsync();
        return Content(JsonSerializer.Serialize(new { runId }, _jsonOptions), "application/json");
    }

    /// <summary>
    /// Coin Maze: the target score was reached
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ArcadeClaim([FromBody] ArcadeClaimRequest model)
    {
        var response = await _arcadeService.ClaimAsync(model);
        return Content(JsonSerializer.Serialize(response, _jsonOptions), "application/json");
    }

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);
}
