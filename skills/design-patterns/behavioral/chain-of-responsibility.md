# Chain of Responsibility

Passes request along chain of handlers until one handles it.

```csharp
public interface IHandler
{
    IHandler SetNext(IHandler handler);
    object Handle(object request);
}

abstract class AbstractHandler : IHandler
{
    private IHandler _nextHandler;

    public IHandler SetNext(IHandler handler)
    {
        _nextHandler = handler;
        return handler;
    }

    public virtual object Handle(object request)
    {
        return _nextHandler?.Handle(request);
    }
}

class MonkeyHandler : AbstractHandler
{
    public override object Handle(object request)
    {
        if ((request as string) == "Banana")
            return $"Monkey: I'll eat the {request}.\n";
        return base.Handle(request);
    }
}

class SquirrelHandler : AbstractHandler
{
    public override object Handle(object request)
    {
        if (request.ToString() == "Nut")
            return $"Squirrel: I'll eat the {request}.\n";
        return base.Handle(request);
    }
}

class DogHandler : AbstractHandler
{
    public override object Handle(object request)
    {
        if (request.ToString() == "MeatBall")
            return $"Dog: I'll eat the {request}.\n";
        return base.Handle(request);
    }
}

// Usage
var monkey = new MonkeyHandler();
var squirrel = new SquirrelHandler();
var dog = new DogHandler();

monkey.SetNext(squirrel).SetNext(dog);

foreach (var food in new[] { "Nut", "Banana", "Cup of coffee" })
{
    var result = monkey.Handle(food);
    Console.WriteLine(result ?? $"{food} was left untouched.");
}
```
