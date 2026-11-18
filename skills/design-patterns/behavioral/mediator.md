# Mediator

Reduces coupling by making components communicate through a central mediator.

```csharp
public interface IMediator
{
    void Notify(object sender, string ev);
}

class ConcreteMediator : IMediator
{
    private Component1 _component1;
    private Component2 _component2;

    public ConcreteMediator(Component1 c1, Component2 c2)
    {
        _component1 = c1;
        _component1.SetMediator(this);
        _component2 = c2;
        _component2.SetMediator(this);
    }

    public void Notify(object sender, string ev)
    {
        if (ev == "A") _component2.DoC();
        if (ev == "D")
        {
            _component1.DoB();
            _component2.DoC();
        }
    }
}

class BaseComponent
{
    protected IMediator _mediator;
    public void SetMediator(IMediator mediator) => _mediator = mediator;
}

class Component1 : BaseComponent
{
    public void DoA()
    {
        Console.WriteLine("Component 1 does A.");
        _mediator.Notify(this, "A");
    }
    public void DoB() => Console.WriteLine("Component 1 does B.");
}

class Component2 : BaseComponent
{
    public void DoC() => Console.WriteLine("Component 2 does C.");
    public void DoD()
    {
        Console.WriteLine("Component 2 does D.");
        _mediator.Notify(this, "D");
    }
}
```
