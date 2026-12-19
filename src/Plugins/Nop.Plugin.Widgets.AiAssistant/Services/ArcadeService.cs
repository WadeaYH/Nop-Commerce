using System.Collections.Concurrent;
using System.Security.Cryptography;
using Nop.Core;
using Nop.Core.Domain.Customers;
using Nop.Core.Domain.Discounts;
using Nop.Plugin.Widgets.AiAssistant.Models;
using Nop.Services.Common;
using Nop.Services.Discounts;
using Nop.Services.Logging;

namespace Nop.Plugin.Widgets.AiAssistant.Services;

/// <summary>
/// Coin Maze mini game: tracks game runs and turns a verified winning score into a personal one-time coupon
/// </summary>
public class ArcadeService
{
    // the game rules, mirrored from Content/arcade.js
    public const int TargetScore = 1200;
    private const int CoinPoints = 10, CorePoints = 50, ZapPoints = 100, LevelPoints = 200;
    private const int CoinsPerMaze = 146, CoresPerMaze = 4, BugsPerCore = 4;
    // the robot moves 7.2 tiles a second and every coin sits on its own tile
    private const double MaxCoinsPerSecond = 7.2;

    public const string CouponPrefix = "MAZE-";
    private const decimal RewardPercent = 10m, RewardMaxAmount = 10m;
    private const int RewardValidDays = 30;
    private const string RewardAttribute = "CoinMaze.RewardCode";

    private static readonly ConcurrentDictionary<Guid, GameRun> _runs = new();

    private readonly IDiscountService _discountService;
    private readonly IGenericAttributeService _genericAttributeService;
    private readonly ILogger _logger;
    private readonly IWorkContext _workContext;

    public ArcadeService(IDiscountService discountService,
        IGenericAttributeService genericAttributeService,
        ILogger logger,
        IWorkContext workContext)
    {
        _discountService = discountService;
        _genericAttributeService = genericAttributeService;
        _logger = logger;
        _workContext = workContext;
    }

    /// <summary>
    /// Start a new game for the current customer
    /// </summary>
    public async Task<Guid> StartRunAsync()
    {
        var customer = await _workContext.GetCurrentCustomerAsync();

        var stale = DateTime.UtcNow.AddHours(-3);
        foreach (var pair in _runs.Where(p => p.Value.StartedUtc < stale).ToList())
            _runs.TryRemove(pair.Key, out _);

        var id = Guid.NewGuid();
        _runs[id] = new GameRun { CustomerId = customer.Id, StartedUtc = DateTime.UtcNow };
        return id;
    }

    /// <summary>
    /// Check a winning score and hand out the customer's reward code
    /// </summary>
    public async Task<ArcadeClaimResponse> ClaimAsync(ArcadeClaimRequest request)
    {
        var customer = await _workContext.GetCurrentCustomerAsync();

        // one reward per customer: show the code again instead of creating another
        var existing = await _genericAttributeService.GetAttributeAsync<string>(customer, RewardAttribute);
        if (!string.IsNullOrEmpty(existing))
            return Success(existing, alreadyClaimed: true);

        var problem = await CheckAsync(request, customer);
        if (problem != null)
        {
            await _logger.WarningAsync($"Coin Maze: score rejected ({problem}). Score {request?.Score}, coins {request?.Coins}, cores {request?.Cores}, zaps {request?.Zaps}, levels {request?.Levels}", customer: customer);
            return new ArcadeClaimResponse { Success = false };
        }

        var code = await NewCodeAsync();
        await _discountService.InsertDiscountAsync(new Discount
        {
            Name = $"Coin Maze reward {code}",
            AdminComment = $"Won in the Coin Maze game by customer #{customer.Id} with {request.Score} points.",
            DiscountType = DiscountType.AssignedToOrderTotal,
            UsePercentage = true,
            DiscountPercentage = RewardPercent,
            MaximumDiscountAmount = RewardMaxAmount,
            RequiresCouponCode = true,
            CouponCode = code,
            IsCumulative = false,
            DiscountLimitation = DiscountLimitationType.NTimesOnly,
            LimitationTimes = 1,
            StartDateUtc = DateTime.UtcNow.AddMinutes(-1),
            EndDateUtc = DateTime.UtcNow.AddDays(RewardValidDays),
            IsActive = true
        });

        await _genericAttributeService.SaveAttributeAsync(customer, RewardAttribute, code);
        if (_runs.TryGetValue(request.RunId!.Value, out var run))
            run.Claimed = true;

        return Success(code, alreadyClaimed: false);
    }

    private static Task<string> CheckAsync(ArcadeClaimRequest r, Customer customer)
    {
        string fail(string why) => why;

        if (r?.RunId is not Guid runId || !_runs.TryGetValue(runId, out var run))
            return Task.FromResult(fail("unknown game"));
        if (run.CustomerId != customer.Id)
            return Task.FromResult(fail("game belongs to another customer"));
        if (run.Claimed)
            return Task.FromResult(fail("game already claimed"));
        if (r.Score < TargetScore)
            return Task.FromResult(fail("below target"));
        if (r.Coins < 0 || r.Cores < 0 || r.Zaps < 0 || r.Levels < 0 || r.Levels > 20)
            return Task.FromResult(fail("negative counts"));

        // the score has to add up from what was collected
        var expected = r.Coins * CoinPoints + r.Cores * CorePoints + r.Zaps * ZapPoints + r.Levels * LevelPoints;
        if (expected != r.Score)
            return Task.FromResult(fail("score does not add up"));

        // and what was collected has to fit in the mazes played
        var mazes = r.Levels + 1;
        if (r.Coins > mazes * CoinsPerMaze || r.Cores > mazes * CoresPerMaze || r.Zaps > r.Cores * BugsPerCore)
            return Task.FromResult(fail("more than the mazes hold"));
        if (r.Levels > 0 && r.Coins < r.Levels * CoinsPerMaze)
            return Task.FromResult(fail("levels without clearing them"));

        // and it has to have taken at least as long as the robot needs to walk to every coin
        var seconds = (DateTime.UtcNow - run.StartedUtc).TotalSeconds;
        var fastest = (r.Coins + r.Cores) / MaxCoinsPerSecond + r.Levels * 1.4 + 1.4;
        if (seconds < fastest)
            return Task.FromResult(fail($"too fast ({seconds:0.0}s, needs {fastest:0.0}s)"));

        return Task.FromResult<string>(null);
    }

    private async Task<string> NewCodeAsync()
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var code = CouponPrefix + new string(Enumerable.Range(0, 6).Select(_ => alphabet[RandomNumberGenerator.GetInt32(alphabet.Length)]).ToArray());
            if (!(await _discountService.GetAllDiscountsAsync(couponCode: code, showHidden: true, isActive: null)).Any())
                return code;
        }

        throw new NopException("Could not create a unique Coin Maze code");
    }

    private static ArcadeClaimResponse Success(string code, bool alreadyClaimed) => new()
    {
        Success = true,
        Code = code,
        AlreadyClaimed = alreadyClaimed,
        Percent = RewardPercent,
        MaxAmount = RewardMaxAmount,
        ValidDays = RewardValidDays
    };

    private class GameRun
    {
        public int CustomerId { get; init; }
        public DateTime StartedUtc { get; init; }
        public bool Claimed { get; set; }
    }
}
