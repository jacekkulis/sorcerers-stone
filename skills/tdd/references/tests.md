# Good and bad tests

## Good tests

**Integration-style**: test through real interfaces, not mocks of internal parts.

```csharp
// GOOD: observable behaviour
[Fact]
public async Task User_can_check_out_with_a_valid_cart()
{
    var cart = Cart.Create();
    cart.Add(product);

    var result = await checkout.Run(cart, paymentMethod);

    result.Status.ShouldBe(OrderStatus.Confirmed);
}
```

Characteristics:

- Tests behaviour callers care about, through the public API only
- Survives internal refactors
- The name says WHAT, not HOW
- One logical assertion

## Bad tests

**Implementation-detail tests**: coupled to internal structure.

```csharp
// BAD: asserts on an internal collaborator
[Fact]
public async Task Checkout_calls_payment_service()
{
    var payments = Substitute.For<IPaymentService>();
    await new Checkout(payments).Run(cart, payment);
    await payments.Received(1).Process(cart.Total);
}
```

Red flags:

- Mocking internal collaborators, or testing private members
- Asserting on call counts or order
- Breaks on a refactor without a behaviour change
- Verifying through a side channel instead of the interface

```csharp
// BAD: bypasses the interface to verify
[Fact]
public async Task CreateUser_saves_to_database()
{
    await users.Create(new NewUser("Alice"));
    var row = await db.Users.SingleOrDefaultAsync(u => u.Name == "Alice");
    row.ShouldNotBeNull();
}

// GOOD: verifies through the interface
[Fact]
public async Task Created_user_is_retrievable()
{
    var id = await users.Create(new NewUser("Alice"));
    (await users.Get(id)).Name.ShouldBe("Alice");
}
```

**Tautological tests**: the expected value restates the implementation.

```csharp
// BAD: expected value recomputed the way the code computes it
[Fact]
public void Total_sums_line_items()
{
    var items = new[] { new Line(10m), new Line(5m) };
    var expected = items.Sum(i => i.Price);
    Order.Total(items).ShouldBe(expected);
}

// GOOD: an independent, known literal
[Fact]
public void Total_sums_line_items()
{
    Order.Total([new Line(10m), new Line(5m)]).ShouldBe(15m);
}
```
