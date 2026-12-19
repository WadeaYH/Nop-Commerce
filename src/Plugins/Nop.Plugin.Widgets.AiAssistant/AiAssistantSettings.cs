using Nop.Core.Configuration;

namespace Nop.Plugin.Widgets.AiAssistant;

/// <summary>
/// Settings of the AI assistant plugin
/// </summary>
public class AiAssistantSettings : ISettings
{
    /// <summary>
    /// Gets or sets a value indicating whether the chat widget is shown in the store
    /// </summary>
    public bool Enabled { get; set; }

    /// <summary>
    /// Gets or sets the OpenAI API key (when empty, the OPENAI_API_KEY environment variable is used)
    /// </summary>
    public string ApiKey { get; set; }

    /// <summary>
    /// Gets or sets the model name, e.g. gpt-4.1-mini
    /// </summary>
    public string Model { get; set; }

    /// <summary>
    /// Gets or sets the base URL of an OpenAI-compatible API
    /// </summary>
    public string ApiBaseUrl { get; set; }

    /// <summary>
    /// Gets or sets how many products a search returns to the model
    /// </summary>
    public int MaxProductsPerSearch { get; set; }

    /// <summary>
    /// Gets or sets extra instructions or FAQ text added to the assistant's prompt
    /// </summary>
    public string ExtraInstructions { get; set; }
}
