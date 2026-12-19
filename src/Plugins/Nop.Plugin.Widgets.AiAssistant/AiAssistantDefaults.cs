namespace Nop.Plugin.Widgets.AiAssistant;

/// <summary>
/// Constants of the AI assistant plugin
/// </summary>
public static class AiAssistantDefaults
{
    public static string SystemName => "Widgets.AiAssistant";

    public static string ConfigurationRouteName => "Plugin.Widgets.AiAssistant.Configure";

    public static string ChatRouteName => "Plugin.Widgets.AiAssistant.Chat";
    public static string ArcadeStartRouteName => "Plugin.Widgets.AiAssistant.ArcadeStart";
    public static string ArcadeClaimRouteName => "Plugin.Widgets.AiAssistant.ArcadeClaim";

    public static string HttpClientName => "AiAssistant";

    /// <summary>
    /// Environment variable read when no API key is saved in the settings
    /// </summary>
    public static string ApiKeyEnvironmentVariable => "OPENAI_API_KEY";

    public static string DefaultModel => "gpt-4.1-mini";

    public static string DefaultApiBaseUrl => "https://api.openai.com/v1";

    /// <summary>
    /// Max number of previous chat messages sent to the model
    /// </summary>
    public static int MaxHistoryMessages => 40;

    public static int MaxMessageLength => 600;

    /// <summary>
    /// Assistant replies are kept longer so the product tokens at their end survive
    /// </summary>
    public static int MaxAssistantMessageLength => 2500;

    /// <summary>
    /// Max model round trips (tool calls) per customer message
    /// </summary>
    public static int MaxToolRounds => 5;
}
