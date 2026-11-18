# Builder

Constructs complex objects step by step. Different builders can produce different representations.

```csharp
public interface IBuilder
{
    void BuildPartA();
    void BuildPartB();
    void BuildPartC();
}

public class ConcreteBuilder : IBuilder
{
    private Product _product = new Product();

    public void Reset() => _product = new Product();

    public void BuildPartA() => _product.Add("PartA1");
    public void BuildPartB() => _product.Add("PartB1");
    public void BuildPartC() => _product.Add("PartC1");

    public Product GetProduct()
    {
        Product result = _product;
        Reset();
        return result;
    }
}

public class Product
{
    private List<object> _parts = new List<object>();
    public void Add(string part) => _parts.Add(part);
}

public class Director
{
    private IBuilder _builder;
    public IBuilder Builder { set => _builder = value; }

    public void BuildMinimalViableProduct() => _builder.BuildPartA();

    public void BuildFullFeaturedProduct()
    {
        _builder.BuildPartA();
        _builder.BuildPartB();
        _builder.BuildPartC();
    }
}

// Usage
var director = new Director();
var builder = new ConcreteBuilder();
director.Builder = builder;
director.BuildFullFeaturedProduct();
var product = builder.GetProduct();
```
