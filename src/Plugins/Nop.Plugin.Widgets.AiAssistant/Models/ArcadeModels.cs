namespace Nop.Plugin.Widgets.AiAssistant.Models;

/// <summary>
/// What the Coin Maze game reports when the target score is reached
/// </summary>
public record ArcadeClaimRequest
{
    public Guid? RunId { get; init; }
    public int Score { get; init; }
    public int Coins { get; init; }
    public int Cores { get; init; }
    public int Zaps { get; init; }
    public int Levels { get; init; }
}

public record ArcadeClaimResponse
{
    public bool Success { get; init; }
    public string Code { get; init; }
    public bool AlreadyClaimed { get; init; }
    public decimal Percent { get; init; }
    public decimal MaxAmount { get; init; }
    public int ValidDays { get; init; }
}
