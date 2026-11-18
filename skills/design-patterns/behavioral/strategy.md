# Strategy

Makes algorithms interchangeable. Context delegates work to strategy object.

```csharp
class Context
{
    private IStrategy _strategy;

    public Context(IStrategy strategy = null) => _strategy = strategy;

    public void SetStrategy(IStrategy strategy) => _strategy = strategy;

    public void DoSomeBusinessLogic()
    {
        var result = _strategy.DoAlgorithm(new List<string> { "a", "b", "c", "d", "e" });
        Console.WriteLine(string.Join(",", result as List<string>));
    }
}

public interface IStrategy
{
    object DoAlgorithm(object data);
}

class ConcreteStrategyA : IStrategy
{
    public object DoAlgorithm(object data)
    {
        var list = data as List<string>;
        list.Sort();
        return list;
    }
}

class ConcreteStrategyB : IStrategy
{
    public object DoAlgorithm(object data)
    {
        var list = data as List<string>;
        list.Sort();
        list.Reverse();
        return list;
    }
}

// Usage
var context = new Context();
context.SetStrategy(new ConcreteStrategyA());
context.DoSomeBusinessLogic(); // a,b,c,d,e

context.SetStrategy(new ConcreteStrategyB());
context.DoSomeBusinessLogic(); // e,d,c,b,a
```
