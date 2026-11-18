# Template Method

Defines algorithm skeleton in base class. Subclasses override specific steps.

```csharp
abstract class AbstractClass
{
    public void TemplateMethod()
    {
        BaseOperation1();
        RequiredOperations1();
        BaseOperation2();
        Hook1();
        RequiredOperation2();
        BaseOperation3();
        Hook2();
    }

    protected void BaseOperation1() => Console.WriteLine("AbstractClass: BaseOperation1");
    protected void BaseOperation2() => Console.WriteLine("AbstractClass: BaseOperation2");
    protected void BaseOperation3() => Console.WriteLine("AbstractClass: BaseOperation3");

    protected abstract void RequiredOperations1();
    protected abstract void RequiredOperation2();

    protected virtual void Hook1() { }
    protected virtual void Hook2() { }
}

class ConcreteClass1 : AbstractClass
{
    protected override void RequiredOperations1() => Console.WriteLine("ConcreteClass1: Operation1");
    protected override void RequiredOperation2() => Console.WriteLine("ConcreteClass1: Operation2");
}

class ConcreteClass2 : AbstractClass
{
    protected override void RequiredOperations1() => Console.WriteLine("ConcreteClass2: Operation1");
    protected override void RequiredOperation2() => Console.WriteLine("ConcreteClass2: Operation2");
    protected override void Hook1() => Console.WriteLine("ConcreteClass2: Overridden Hook1");
}

// Usage
AbstractClass.ClientCode(new ConcreteClass1());
AbstractClass.ClientCode(new ConcreteClass2());
```
