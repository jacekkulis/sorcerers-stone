# Command

Converts requests into objects. Enables deferred execution, undo, and command history.

```csharp
public interface ICommand
{
    void Execute();
}

class SimpleCommand : ICommand
{
    private string _payload;

    public SimpleCommand(string payload) => _payload = payload;

    public void Execute() => Console.WriteLine($"SimpleCommand: ({_payload})");
}

class ComplexCommand : ICommand
{
    private Receiver _receiver;
    private string _a, _b;

    public ComplexCommand(Receiver receiver, string a, string b)
    {
        _receiver = receiver;
        _a = a;
        _b = b;
    }

    public void Execute()
    {
        _receiver.DoSomething(_a);
        _receiver.DoSomethingElse(_b);
    }
}

class Receiver
{
    public void DoSomething(string a) => Console.WriteLine($"Receiver: Working on ({a})");
    public void DoSomethingElse(string b) => Console.WriteLine($"Receiver: Also working on ({b})");
}

class Invoker
{
    private ICommand _onStart, _onFinish;

    public void SetOnStart(ICommand command) => _onStart = command;
    public void SetOnFinish(ICommand command) => _onFinish = command;

    public void DoSomethingImportant()
    {
        _onStart?.Execute();
        Console.WriteLine("Invoker: ...doing something important...");
        _onFinish?.Execute();
    }
}
```
