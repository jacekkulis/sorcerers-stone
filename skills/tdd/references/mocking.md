# When to mock

Mock at **system boundaries** only:

- External APIs (payment, email, third-party services)
- Databases - sometimes; prefer a real test database or container
- Time and randomness (`TimeProvider`, a seeded source)
- The file system - sometimes

Do not mock your own classes, internal collaborators, or anything you control.

## Designing for mockability

At a boundary, shape the interface so a test double is trivial.

**1. Inject the dependency** instead of creating it inside:

```csharp
// Easy to substitute
public Task<Receipt> Pay(Order order, IPaymentClient client) => client.Charge(order.Total);

// Hard to substitute
public Task<Receipt> Pay(Order order) => new StripeClient(config["Stripe:Key"]).Charge(order.Total);
```

**2. Prefer SDK-style interfaces over a generic fetcher** - one method per external operation:

```csharp
// GOOD: each member is substituted independently
public interface IShopApi
{
    Task<User> GetUser(UserId id);
    Task<IReadOnlyList<Order>> GetOrders(UserId id);
    Task<OrderId> CreateOrder(NewOrder order);
}

// BAD: the double needs conditional logic on the endpoint
public interface IShopApi
{
    Task<HttpResponseMessage> Send(string endpoint, HttpContent? body);
}
```

With the SDK shape each substitute returns one specific type, the test setup has no branching, and
the test shows which operations it exercises.
