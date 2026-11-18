---
name: coding-standards
description: Universal coding standards, best practices, and patterns for C#, .NET, ASP.NET Core, and Entity Framework Core development.
---

# Coding Standards & Best Practices

Universal coding standards applicable across all .NET projects.

## Code Quality Principles

### 1. Readability First
- Code is read more than written
- Clear variable and method names
- Self-documenting code preferred over comments
- Consistent formatting

### 2. KISS (Keep It Simple, Stupid)
- Simplest solution that works
- Avoid over-engineering
- No premature optimization
- Easy to understand > clever code

### 3. DRY (Don't Repeat Yourself)
- Extract common logic into methods
- Create reusable services
- Share utilities across projects
- Avoid copy-paste programming

### 4. YAGNI (You Aren't Gonna Need It)
- Don't build features before they're needed
- Avoid speculative generality
- Add complexity only when required
- Start simple, refactor when needed

## C# Standards

### Naming Conventions

```csharp
// GOOD: Follow .NET naming conventions
public class MarketService  // PascalCase for classes
{
    private readonly ILogger<MarketService> _logger;  // _camelCase for private fields
    private const int MaxRetries = 3;  // PascalCase for constants

    public decimal TotalVolume { get; set; }  // PascalCase for properties

    public async Task<Market> GetMarketAsync(Guid marketId)  // PascalCase for methods
    {
        var searchQuery = "election";  // camelCase for local variables
        var isAuthenticated = true;
        var totalRevenue = 1000m;
        // ...
    }
}

// BAD: Unclear or wrong casing
public class marketService
{
    private ILogger<MarketService> logger;  // Missing underscore prefix
    public decimal totalVolume { get; set; }  // Wrong casing

    public async Task<Market> getMarket(Guid id)  // Wrong casing
    {
        var Q = "election";  // Single letter, unclear
        var flag = true;  // Unclear purpose
        var x = 1000m;  // Single letter
    }
}
```

### Method Naming

```csharp
// GOOD: Verb-noun pattern, async suffix
public async Task<Market> GetMarketByIdAsync(Guid id) { }
public decimal CalculateSimilarityScore(float[] a, float[] b) { }
public bool IsValidEmail(string email) { }
public async Task<bool> TryProcessOrderAsync(Order order) { }

// BAD: Unclear or noun-only
public async Task<Market> Market(Guid id) { }  // Just noun
public decimal Similarity(float[] a, float[] b) { }  // Missing verb
public bool Email(string e) { }  // Missing verb, bad param name
```

### Immutability Pattern (CRITICAL)

```csharp
// GOOD: Use records for immutable data
public record MarketDto(
    Guid Id,
    string Name,
    MarketStatus Status,
    decimal Volume);

// GOOD: Use with-expressions for modifications
var updatedMarket = existingMarket with { Name = "New Name" };

// GOOD: Use immutable collections
var newList = existingList.Add(newItem);
var filteredList = existingList.Where(x => x.IsActive).ToImmutableList();

// BAD: Mutate objects directly
market.Name = "New Name";  // Direct mutation
items.Add(newItem);  // Mutating collection
```

### Error Handling

```csharp
// GOOD: Comprehensive error handling with specific exceptions
public async Task<Market> GetMarketAsync(Guid id)
{
    try
    {
        var market = await _repository.GetByIdAsync(id);

        if (market is null)
        {
            throw new NotFoundException($"Market with ID {id} not found");
        }

        return market;
    }
    catch (DbException ex)
    {
        _logger.LogError(ex, "Database error fetching market {MarketId}", id);
        throw new ServiceException("Failed to fetch market", ex);
    }
}

// BAD: No error handling or swallowing exceptions
public async Task<Market> GetMarketAsync(Guid id)
{
    try
    {
        return await _repository.GetByIdAsync(id);
    }
    catch (Exception)
    {
        return null;  // Swallowing exception, returning null
    }
}
```

### Async/Await Best Practices

```csharp
// GOOD: Parallel execution when possible
var (users, markets, stats) = await (
    FetchUsersAsync(),
    FetchMarketsAsync(),
    FetchStatsAsync());

// Or with Task.WhenAll
var tasks = new[]
{
    FetchUsersAsync(),
    FetchMarketsAsync(),
    FetchStatsAsync()
};
await Task.WhenAll(tasks);

// GOOD: ConfigureAwait(false) in library code
public async Task<Data> GetDataAsync()
{
    var result = await _httpClient.GetAsync(url).ConfigureAwait(false);
    return await result.Content.ReadFromJsonAsync<Data>().ConfigureAwait(false);
}

// BAD: Sequential when unnecessary
var users = await FetchUsersAsync();
var markets = await FetchMarketsAsync();  // Waits for users first
var stats = await FetchStatsAsync();  // Waits for markets first

// BAD: Blocking async code (sync over async) - two threads for one call,
// thread-pool starvation under load; deadlocks only where a SynchronizationContext
// exists (classic ASP.NET, WPF, WinForms - not ASP.NET Core)
var data = GetDataAsync().Result;
var data = GetDataAsync().GetAwaiter().GetResult();  // Same problem

// BAD: async void - an unhandled exception crashes the process
public async void StartWork() { /* ... */ }

// GOOD: flow the CancellationToken to every API that takes one,
// and dispose sources created for timeouts (their timers stay queued otherwise)
using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
await stream.ReadAsync(buffer, cts.Token);
```

Async is all or nothing: one blocking wait anywhere in the call chain cancels the benefit and,
under load, can take the service down. Source: davidfowl/AspNetCoreDiagnosticScenarios, AsyncGuidance.md.

**A DI singleton that is only `IAsyncDisposable` forces asynchronous container disposal.** Several
Azure SDK clients (`ServiceBusClient`, `ServiceBusSender` among them) implement `IAsyncDisposable`
and nothing else, so a wrapper around them cannot offer a correct synchronous `Dispose` without
blocking. Register it anyway and dispose the container with `DisposeAsync` / `CreateAsyncScope`;
a synchronous `Dispose` throws `InvalidOperationException: type only implements IAsyncDisposable`.

That exception usually surfaces in a test rather than in production, because a generic host started
with `Build().Run()` never disposes its provider at all. When it does surface, the test is what needs
fixing - adding a blocking `Dispose` to satisfy it makes the code worse.

### Type Safety

```csharp
// GOOD: Strong typing with records and value objects
public record MarketId(Guid Value);

public record Market
{
    public required MarketId Id { get; init; }
    public required string Name { get; init; }
    public required MarketStatus Status { get; init; }
    public required DateTime CreatedAt { get; init; }
}

public async Task<Market?> GetMarketAsync(MarketId id)
{
    return await _context.Markets
        .FirstOrDefaultAsync(m => m.Id == id);
}

// BAD: Using object or dynamic
public async Task<object> GetMarketAsync(object id)
{
    dynamic market = await _repository.GetByIdAsync(id);
    return market;
}
```

## ASP.NET Core Best Practices

### Controller Structure

```csharp
// GOOD: Clean controller with minimal logic
[ApiController]
[Route("api/[controller]")]
public class MarketsController : ControllerBase
{
    private readonly IMarketService _marketService;

    public MarketsController(IMarketService marketService)
    {
        _marketService = marketService;
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(MarketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MarketDto>> GetMarket(Guid id)
    {
        var market = await _marketService.GetByIdAsync(id);
        return market is null ? NotFound() : Ok(market);
    }

    [HttpPost]
    [ProducesResponseType(typeof(MarketDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<MarketDto>> CreateMarket(
        [FromBody] CreateMarketRequest request)
    {
        var market = await _marketService.CreateAsync(request);
        return CreatedAtAction(nameof(GetMarket), new { id = market.Id }, market);
    }
}
```

### Input Validation with FluentValidation

```csharp
// Define validation rules
public class CreateMarketRequestValidator : AbstractValidator<CreateMarketRequest>
{
    public CreateMarketRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(x => x.Description)
            .NotEmpty()
            .MaximumLength(2000);

        RuleFor(x => x.EndDate)
            .GreaterThan(DateTime.UtcNow)
            .WithMessage("End date must be in the future");

        RuleFor(x => x.Categories)
            .NotEmpty()
            .Must(c => c.Count <= 5)
            .WithMessage("Maximum 5 categories allowed");
    }
}

// Register in Program.cs
builder.Services.AddValidatorsFromAssemblyContaining<CreateMarketRequestValidator>();
builder.Services.AddFluentValidationAutoValidation();
```

### Response Format

```csharp
// GOOD: Consistent response structure using ProblemDetails
public class ApiResponse<T>
{
    public bool Success { get; init; }
    public T? Data { get; init; }
    public string? Error { get; init; }
    public PaginationMeta? Meta { get; init; }

    public static ApiResponse<T> Ok(T data, PaginationMeta? meta = null)
        => new() { Success = true, Data = data, Meta = meta };

    public static ApiResponse<T> Fail(string error)
        => new() { Success = false, Error = error };
}

public record PaginationMeta(int Total, int Page, int Limit);

// Usage in controller
[HttpGet]
public async Task<ActionResult<ApiResponse<IEnumerable<MarketDto>>>> GetMarkets(
    [FromQuery] int page = 1,
    [FromQuery] int limit = 10)
{
    var (markets, total) = await _marketService.GetPagedAsync(page, limit);

    return Ok(ApiResponse<IEnumerable<MarketDto>>.Ok(
        markets,
        new PaginationMeta(total, page, limit)));
}
```

## File Organization

### Project Structure

```
src/
├── MyApp.Api/                 # ASP.NET Core Web API
│   ├── Controllers/           # API controllers
│   ├── Filters/               # Action filters
│   ├── Middleware/            # Custom middleware
│   └── Program.cs             # Entry point
├── MyApp.Application/         # Application layer
│   ├── Services/              # Business logic services
│   ├── DTOs/                  # Data transfer objects
│   ├── Validators/            # FluentValidation validators
│   └── Interfaces/            # Service interfaces
├── MyApp.Domain/              # Domain layer
│   ├── Entities/              # Domain entities
│   ├── ValueObjects/          # Value objects
│   ├── Events/                # Domain events
│   └── Exceptions/            # Domain exceptions
├── MyApp.Infrastructure/      # Infrastructure layer
│   ├── Data/                  # EF Core DbContext
│   ├── Repositories/          # Repository implementations
│   └── ExternalServices/      # External API clients
└── tests/
    ├── MyApp.UnitTests/
    ├── MyApp.IntegrationTests/
    └── MyApp.E2ETests/
```

### File Naming

```
Controllers/MarketsController.cs      # PascalCase with suffix
Services/MarketService.cs             # PascalCase with suffix
Interfaces/IMarketService.cs          # I prefix for interfaces
DTOs/MarketDto.cs                     # PascalCase with suffix
Validators/CreateMarketValidator.cs   # PascalCase with suffix
```

## Comments & Documentation

### When to Comment

```csharp
// GOOD: Explain WHY, not WHAT
// Use exponential backoff to avoid overwhelming the API during outages
var delay = TimeSpan.FromSeconds(Math.Pow(2, retryCount));
await Task.Delay(delay);

// Performance optimization: pre-allocate to avoid resizing
var results = new List<Market>(capacity: expectedCount);

// BAD: Stating the obvious
// Increment counter by 1
count++;

// Get the user's name
name = user.Name;
```

### XML Documentation for Public APIs

```csharp
/// <summary>
/// Searches markets using semantic similarity.
/// </summary>
/// <param name="query">Natural language search query.</param>
/// <param name="limit">Maximum number of results (default: 10).</param>
/// <param name="cancellationToken">Cancellation token.</param>
/// <returns>Array of markets sorted by similarity score.</returns>
/// <exception cref="ArgumentException">Thrown when query is empty.</exception>
/// <example>
/// <code>
/// var results = await searchService.SearchMarketsAsync("election", 5);
/// Console.WriteLine(results[0].Name); // "Trump vs Biden"
/// </code>
/// </example>
public async Task<IReadOnlyList<Market>> SearchMarketsAsync(
    string query,
    int limit = 10,
    CancellationToken cancellationToken = default)
{
    // Implementation
}
```

## Performance Best Practices

### Caching

```csharp
// GOOD: Use IMemoryCache for in-process caching
public class MarketService
{
    private readonly IMemoryCache _cache;
    private readonly IMarketRepository _repository;

    public async Task<Market?> GetMarketAsync(Guid id)
    {
        var cacheKey = $"market:{id}";

        if (_cache.TryGetValue(cacheKey, out Market? cached))
        {
            return cached;
        }

        var market = await _repository.GetByIdAsync(id);

        if (market is not null)
        {
            _cache.Set(cacheKey, market, TimeSpan.FromMinutes(5));
        }

        return market;
    }
}
```

### Database Queries

```csharp
// GOOD: Select only needed columns, use AsNoTracking for read-only
var markets = await _context.Markets
    .AsNoTracking()
    .Where(m => m.Status == MarketStatus.Active)
    .Select(m => new MarketDto(m.Id, m.Name, m.Status, m.Volume))
    .Take(10)
    .ToListAsync();

// BAD: Select everything
var markets = await _context.Markets.ToListAsync();
```

## Testing Standards

### Test Structure (AAA Pattern)

```csharp
[Fact]
public async Task GetMarket_ShouldReturnMarket_WhenMarketExists()
{
    // Arrange
    var marketId = Guid.NewGuid();
    var expectedMarket = new Market { Id = marketId, Name = "Test" };
    _repository.GetByIdAsync(marketId).Returns(expectedMarket);

    // Act
    var result = await _sut.GetMarketAsync(marketId);

    // Assert
    result.ShouldNotBeNull();
    result.Id.ShouldBe(marketId);
}
```

### Test Naming

```csharp
// GOOD: Descriptive test names following pattern: Method_Should_When
[Fact]
public async Task SearchMarkets_ShouldReturnEmptyList_WhenNoMarketsMatchQuery() { }

[Fact]
public async Task CreateMarket_ShouldThrowValidationException_WhenNameIsEmpty() { }

[Fact]
public async Task GetBalance_ShouldFallbackToDatabase_WhenCacheIsUnavailable() { }

// BAD: Vague test names
[Fact]
public void Works() { }

[Fact]
public void TestSearch() { }
```

## Code Smell Detection

Watch for these anti-patterns:

### 1. Long Methods
```csharp
// BAD: Method > 50 lines
public async Task ProcessMarketData()
{
    // 100 lines of code
}

// GOOD: Split into smaller methods
public async Task ProcessMarketData()
{
    var validated = await ValidateDataAsync();
    var transformed = TransformData(validated);
    await SaveDataAsync(transformed);
}
```

### 2. Deep Nesting
```csharp
// BAD: 5+ levels of nesting
if (user != null)
{
    if (user.IsAdmin)
    {
        if (market != null)
        {
            if (market.IsActive)
            {
                if (hasPermission)
                {
                    // Do something
                }
            }
        }
    }
}

// GOOD: Early returns (guard clauses)
if (user is null) return;
if (!user.IsAdmin) return;
if (market is null) return;
if (!market.IsActive) return;
if (!hasPermission) return;

// Do something
```

### 3. Magic Numbers
```csharp
// BAD: Unexplained numbers
if (retryCount > 3) { }
await Task.Delay(500);

// GOOD: Named constants
private const int MaxRetries = 3;
private static readonly TimeSpan DebounceDelay = TimeSpan.FromMilliseconds(500);

if (retryCount > MaxRetries) { }
await Task.Delay(DebounceDelay);
```

**Remember**: Code quality is not negotiable. Clear, maintainable code enables rapid development and confident refactoring.
