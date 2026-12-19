namespace Nop.Plugin.Widgets.AiAssistant.Models;

/// <summary>
/// One message of the conversation, as kept by the browser
/// </summary>
public class ChatMessageModel
{
    /// <summary>
    /// "user" or "assistant"
    /// </summary>
    public string Role { get; set; }

    public string Content { get; set; }
}

public class ChatRequestModel
{
    public List<ChatMessageModel> Messages { get; set; } = new();
}

public class ProductCardModel
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Price { get; set; }
    public string OldPrice { get; set; }
    public string Url { get; set; }
    public string ImageUrl { get; set; }
    public string AddToCartUrl { get; set; }
}

public class ChatActionModel
{
    /// <summary>
    /// "add_to_cart"
    /// </summary>
    public string Type { get; set; }

    public string Url { get; set; }
}

public class ChatResponseModel
{
    public string Reply { get; set; }

    /// <summary>
    /// Products the reply can reference with [[product:ID]] tokens
    /// </summary>
    public List<ProductCardModel> Products { get; set; } = new();

    /// <summary>
    /// Actions for the browser to run, such as adding a product to the cart
    /// </summary>
    public List<ChatActionModel> Actions { get; set; } = new();

    /// <summary>
    /// True when the answer came from the AI model; false in basic (offline) mode
    /// </summary>
    public bool AiMode { get; set; }

    public bool Error { get; set; }
}
