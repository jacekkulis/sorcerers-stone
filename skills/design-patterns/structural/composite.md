# Composite

Composes objects into tree structures. Treats individual objects and compositions uniformly.

```csharp
abstract class Component
{
    public abstract string Operation();
    public virtual void Add(Component component) => throw new NotImplementedException();
    public virtual void Remove(Component component) => throw new NotImplementedException();
    public virtual bool IsComposite() => true;
}

class Leaf : Component
{
    public override string Operation() => "Leaf";
    public override bool IsComposite() => false;
}

class Composite : Component
{
    protected List<Component> _children = new List<Component>();

    public override void Add(Component component) => _children.Add(component);
    public override void Remove(Component component) => _children.Remove(component);

    public override string Operation()
    {
        string result = "Branch(";
        for (int i = 0; i < _children.Count; i++)
        {
            result += _children[i].Operation();
            if (i != _children.Count - 1) result += "+";
        }
        return result + ")";
    }
}

// Usage
var tree = new Composite();
var branch1 = new Composite();
branch1.Add(new Leaf());
branch1.Add(new Leaf());
tree.Add(branch1);
tree.Add(new Leaf());
// Result: "Branch(Branch(Leaf+Leaf)+Leaf)"
```
