---
name: backend-patterns
description: Backend architecture patterns, API design, database optimization, and server-side best practices for ASP.NET Core, Minimal APIs, and Entity Framework Core.
---

# Backend Development Patterns

Backend architecture patterns and best practices for scalable .NET server-side applications.

## API Design Patterns

### RESTful API Structure

```csharp
// Resource-based URLs in ASP.NET Core
// GET    /api/markets                 - List resources
// GET    /api/markets/{id}            - Get single resource
// POST   /api/markets                 - Create resource
// PUT    /api/markets/{id}            - Replace resource
// PATCH  /api/markets/{id}            - Update resource
// DELETE /api/markets/{id}            - Delete resource

// Query parameters for filtering, sorting, pagination
// GET /api/markets?status=active&sort=volume&limit=20&offset=0
```

### Repository Pattern

```csharp
// Abstract data access logic
public interface IMarketRepository
{
    Task<IEnumerable<Market>> GetAllAsync(MarketFilters? filters = null);
    Task<Market?> GetByIdAsync(Guid id);
    Task<Market> CreateAsync(CreateMarketDto data);
    Task<Market> UpdateAsync(Guid id, UpdateMarketDto data);
    Task DeleteAsync(Guid id);
}

public class MarketRepository : IMarketRepository
{
    private readonly AppDbContext _context;

    public MarketRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Market>> GetAllAsync(MarketFilters? filters = null)
    {
        var query = _context.Markets.AsQueryable();

        if (filters?.Status is not null)
        {
            query = query.Where(m => m.Status == filters.Status);
        }

        if (filters?.Limit is not null)
        {
            query = query.Take(filters.Limit.Value);
        }

        return await query.AsNoTracking().ToListAsync();
    }

    public async Task<Market?> GetByIdAsync(Guid id)
    {
        return await _context.Markets
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.Id == id);
    }

    // Other methods...
}
```

### Service Layer Pattern

```csharp
// Business logic separated from data access
public interface IMarketService
{
    Task<IEnumerable<Market>> SearchMarketsAsync(string query, int limit = 10);
}

public class MarketService : IMarketService
{
    private readonly IMarketRepository _marketRepository;
    private readonly IEmbeddingService _embeddingService;

    public MarketService(
        IMarketRepository marketRepository,
        IEmbeddingService embeddingService)
    {
        _marketRepository = marketRepository;
        _embeddingService = embeddingService;
    }

    public async Task<IEnumerable<Market>> SearchMarketsAsync(string query, int limit = 10)
    {
        // Business logic
        var embedding = await _embeddingService.GenerateEmbeddingAsync(query);
        var results = await VectorSearchAsync(embedding, limit);

        // Fetch full data
        var marketIds = results.Select(r => r.Id);
        var markets = await _marketRepository.GetByIdsAsync(marketIds);

        // Sort by similarity
        return markets.OrderBy(m =>
            results.First(r => r.Id == m.Id).Score);
    }
}

// Register in Program.cs
builder.Services.AddScoped<IMarketRepository, MarketRepository>();
builder.Services.AddScoped<IMarketService, MarketService>();
```

### Middleware Pattern

```csharp
// Request/response processing pipeline
public class AuthenticationMiddleware
{
    private readonly RequestDelegate _next;

    public AuthenticationMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, ITokenService tokenService)
    {
        var token = context.Request.Headers.Authorization
            .FirstOrDefault()?.Replace("Bearer ", "");

        if (string.IsNullOrEmpty(token))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Unauthorized" });
            return;
        }

        try
        {
            var user = await tokenService.ValidateTokenAsync(token);
            context.Items["User"] = user;
            await _next(context);
        }
        catch
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Invalid token" });
        }
    }
}

// Usage in Program.cs
app.UseMiddleware<AuthenticationMiddleware>();
```

## Database Patterns

### Query Optimization (EF Core)

```csharp
// GOOD: Select only needed columns with projection
var markets = await _context.Markets
    .Where(m => m.Status == MarketStatus.Active)
    .OrderByDescending(m => m.Volume)
    .Take(10)
    .Select(m => new MarketDto
    {
        Id = m.Id,
        Name = m.Name,
        Status = m.Status,
        Volume = m.Volume
    })
    .AsNoTracking()
    .ToListAsync();

// BAD: Select everything
var markets = await _context.Markets.ToListAsync();
```

### N+1 Query Prevention

```csharp
// BAD: N+1 query problem
var markets = await _context.Markets.ToListAsync();
foreach (var market in markets)
{
    market.Creator = await _context.Users.FindAsync(market.CreatorId); // N queries
}

// GOOD: Eager loading
var markets = await _context.Markets
    .Include(m => m.Creator)
    .AsNoTracking()
    .ToListAsync();

// GOOD: Explicit loading with batch
var markets = await _context.Markets.ToListAsync();
var creatorIds = markets.Select(m => m.CreatorId).Distinct();
var creators = await _context.Users
    .Where(u => creatorIds.Contains(u.Id))
    .ToDictionaryAsync(u => u.Id);

foreach (var market in markets)
{
    market.Creator = creators.GetValueOrDefault(market.CreatorId);
}
```

### Transaction Pattern

```csharp
public async Task<Market> CreateMarketWithPositionAsync(
    CreateMarketDto marketData,
    CreatePositionDto positionData)
{
    await using var transaction = await _context.Database.BeginTransactionAsync();

    try
    {
        var market = new Market
        {
            Name = marketData.Name,
            Description = marketData.Description
        };
        _context.Markets.Add(market);
        await _context.SaveChangesAsync();

        var position = new Position
        {
            MarketId = market.Id,
            UserId = positionData.UserId,
            Amount = positionData.Amount
        };
        _context.Positions.Add(position);
        await _context.SaveChangesAsync();

        await transaction.CommitAsync();
        return market;
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
}
```

## Caching Strategies

### Distributed Cache (IDistributedCache)

```csharp
public class CachedMarketRepository : IMarketRepository
{
    private readonly IMarketRepository _innerRepository;
    private readonly IDistributedCache _cache;
    private readonly DistributedCacheEntryOptions _cacheOptions;

    public CachedMarketRepository(
        IMarketRepository innerRepository,
        IDistributedCache cache)
    {
        _innerRepository = innerRepository;
        _cache = cache;
        _cacheOptions = new DistributedCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)
        };
    }

    public async Task<Market?> GetByIdAsync(Guid id)
    {
        var cacheKey = $"market:{id}";
        var cached = await _cache.GetStringAsync(cacheKey);

        if (cached is not null)
        {
            return JsonSerializer.Deserialize<Market>(cached);
        }

        var market = await _innerRepository.GetByIdAsync(id);

        if (market is not null)
        {
            await _cache.SetStringAsync(
                cacheKey,
                JsonSerializer.Serialize(market),
                _cacheOptions);
        }

        return market;
    }

    public async Task InvalidateCacheAsync(Guid id)
    {
        await _cache.RemoveAsync($"market:{id}");
    }
}

// Register with decorator pattern
builder.Services.AddScoped<MarketRepository>();
builder.Services.AddScoped<IMarketRepository>(sp =>
    new CachedMarketRepository(
        sp.GetRequiredService<MarketRepository>(),
        sp.GetRequiredService<IDistributedCache>()));
```

## Error Handling Patterns

### Global Exception Handler

```csharp
public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext context,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problemDetails = exception switch
        {
            NotFoundException e => new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Not Found",
                Detail = e.Message
            },
            ValidationException e => new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Validation Error",
                Detail = e.Message,
                Extensions = { ["errors"] = e.Errors }
            },
            _ => new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Internal Server Error",
                Detail = "An unexpected error occurred"
            }
        };

        _logger.LogError(exception, "Exception: {Message}", exception.Message);

        context.Response.StatusCode = problemDetails.Status ?? 500;
        await context.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

        return true;
    }
}

// Register in Program.cs
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
app.UseExceptionHandler();
```

### Retry with Polly

```csharp
// Register HttpClient with Polly policies
builder.Services.AddHttpClient<IExternalApiClient, ExternalApiClient>()
    .AddPolicyHandler(GetRetryPolicy())
    .AddPolicyHandler(GetCircuitBreakerPolicy());

static IAsyncPolicy<HttpResponseMessage> GetRetryPolicy()
{
    return HttpPolicyExtensions
        .HandleTransientHttpError()
        .WaitAndRetryAsync(3, retryAttempt =>
            TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)));
}

static IAsyncPolicy<HttpResponseMessage> GetCircuitBreakerPolicy()
{
    return HttpPolicyExtensions
        .HandleTransientHttpError()
        .CircuitBreakerAsync(5, TimeSpan.FromSeconds(30));
}
```

## Authentication & Authorization

### JWT Bearer Authentication

```csharp
// Program.cs configuration
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
        };
    });

builder.Services.AddAuthorization();

// Usage in controller
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MarketsController : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetMarkets()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        // ...
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteMarket(Guid id)
    {
        // Only admins can delete
    }
}
```

## Rate Limiting

```csharp
// Program.cs
builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.User.Identity?.Name ?? context.Request.Headers.Host.ToString(),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1)
            }));

    options.AddPolicy("search", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.User.Identity?.Name ?? context.Connection.RemoteIpAddress?.ToString() ?? "anonymous",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1)
            }));

    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { error = "Too many requests" }, token);
    };
});

app.UseRateLimiter();

// Usage
[HttpGet("search")]
[EnableRateLimiting("search")]
public async Task<IActionResult> Search([FromQuery] string query)
{
    // Rate limited endpoint
}
```

## Background Jobs (IHostedService)

```csharp
public class MarketIndexingService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<MarketIndexingService> _logger;
    private readonly Channel<IndexJob> _jobChannel;

    public MarketIndexingService(
        IServiceScopeFactory scopeFactory,
        ILogger<MarketIndexingService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _jobChannel = Channel.CreateUnbounded<IndexJob>();
    }

    public async Task EnqueueJobAsync(IndexJob job)
    {
        await _jobChannel.Writer.WriteAsync(job);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in _jobChannel.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var indexer = scope.ServiceProvider.GetRequiredService<IMarketIndexer>();
                await indexer.IndexMarketAsync(job.MarketId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to index market {MarketId}", job.MarketId);
            }
        }
    }
}

public record IndexJob(Guid MarketId);
```

## Logging (ILogger)

```csharp
public class MarketService : IMarketService
{
    private readonly ILogger<MarketService> _logger;

    public MarketService(ILogger<MarketService> logger)
    {
        _logger = logger;
    }

    public async Task<Market> GetMarketAsync(Guid id)
    {
        _logger.LogInformation("Fetching market {MarketId}", id);

        try
        {
            var market = await _repository.GetByIdAsync(id);

            if (market is null)
            {
                _logger.LogWarning("Market {MarketId} not found", id);
                throw new NotFoundException($"Market {id} not found");
            }

            return market;
        }
        catch (Exception ex) when (ex is not NotFoundException)
        {
            _logger.LogError(ex, "Failed to fetch market {MarketId}", id);
            throw;
        }
    }
}
```

### Reading Application Insights from the CLI

- `az monitor app-insights query` reads only the last hour unless `--offset` (or `--start-time`) is passed;
  a quiet result over a longer window is not evidence until the window is set.
- KQL column aliases must avoid reserved words (`first`, `last`, `to`, `ok`); the query fails with
  BadArgumentError, so never send its stderr to /dev/null.

**Remember**: Backend patterns enable scalable, maintainable server-side applications. Choose patterns that fit your complexity level.
