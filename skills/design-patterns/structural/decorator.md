# Decorator

Adds behaviors dynamically by wrapping objects. Wrappers follow the same interface.

```csharp
public abstract class Component
{
    public abstract string Operation();
}

class ConcreteComponent : Component
{
    public override string Operation() => "ConcreteComponent";
}

abstract class Decorator : Component
{
    protected Component _component;

    public Decorator(Component component) => _component = component;

    public override string Operation() => _component?.Operation() ?? string.Empty;
}

class ConcreteDecoratorA : Decorator
{
    public ConcreteDecoratorA(Component comp) : base(comp) { }

    public override string Operation() => $"ConcreteDecoratorA({base.Operation()})";
}

class ConcreteDecoratorB : Decorator
{
    public ConcreteDecoratorB(Component comp) : base(comp) { }

    public override string Operation() => $"ConcreteDecoratorB({base.Operation()})";
}

// Usage
var simple = new ConcreteComponent();
var decorator1 = new ConcreteDecoratorA(simple);
var decorator2 = new ConcreteDecoratorB(decorator1);
// Result: "ConcreteDecoratorB(ConcreteDecoratorA(ConcreteComponent))"
```
