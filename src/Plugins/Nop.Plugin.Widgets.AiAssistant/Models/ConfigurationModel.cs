using System.ComponentModel.DataAnnotations;
using Nop.Web.Framework.Models;
using Nop.Web.Framework.Mvc.ModelBinding;

namespace Nop.Plugin.Widgets.AiAssistant.Models;

public record ConfigurationModel : BaseNopModel
{
    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.Enabled")]
    public bool Enabled { get; set; }

    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.ApiKey")]
    [DataType(DataType.Password)]
    public string ApiKey { get; set; }

    public bool ClearApiKey { get; set; }

    /// <summary>
    /// Saved, Environment or Missing
    /// </summary>
    public string KeyStatus { get; set; }

    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.Model")]
    public string ModelName { get; set; }

    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.ApiBaseUrl")]
    public string ApiBaseUrl { get; set; }

    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.MaxProductsPerSearch")]
    public int MaxProductsPerSearch { get; set; }

    [NopResourceDisplayName("Plugins.Widgets.AiAssistant.ExtraInstructions")]
    public string ExtraInstructions { get; set; }
}
