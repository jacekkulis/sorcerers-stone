# State

Changes behavior when internal state changes. Extracts state-specific behavior into separate classes.

```csharp
class Context
{
    private State _state;

    public Context(State state) => TransitionTo(state);

    public void TransitionTo(State state)
    {
        _state = state;
        _state.SetContext(this);
    }

    public void Request1() => _state.Handle1();
    public void Request2() => _state.Handle2();
}

abstract class State
{
    protected Context _context;
    public void SetContext(Context context) => _context = context;
    public abstract void Handle1();
    public abstract void Handle2();
}

class ConcreteStateA : State
{
    public override void Handle1()
    {
        Console.WriteLine("ConcreteStateA handles request1.");
        _context.TransitionTo(new ConcreteStateB());
    }
    public override void Handle2() => Console.WriteLine("ConcreteStateA handles request2.");
}

class ConcreteStateB : State
{
    public override void Handle1() => Console.WriteLine("ConcreteStateB handles request1.");
    public override void Handle2()
    {
        Console.WriteLine("ConcreteStateB handles request2.");
        _context.TransitionTo(new ConcreteStateA());
    }
}

// Usage
var context = new Context(new ConcreteStateA());
context.Request1(); // Transitions to StateB
context.Request2(); // Transitions back to StateA
```
