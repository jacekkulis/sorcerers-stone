# Factory Method

Creates objects without specifying concrete classes. Subclasses override to change object type.

```csharp
public interface IProduct
{
    string Operation();
}

abstract class Creator
{
    public abstract IProduct FactoryMethod();

    public string SomeOperation()
    {
        var product = FactoryMethod();
        return "Creator worked with " + product.Operation();
    }
}

class ConcreteCreator1 : Creator
{
    public override IProduct FactoryMethod() => new ConcreteProduct1();
}

class ConcreteCreator2 : Creator
{
    public override IProduct FactoryMethod() => new ConcreteProduct2();
}

class ConcreteProduct1 : IProduct
{
    public string Operation() => "{Result of ConcreteProduct1}";
}

class ConcreteProduct2 : IProduct
{
    public string Operation() => "{Result of ConcreteProduct2}";
}

// Usage
Creator creator = new ConcreteCreator1();
creator.SomeOperation();
```
