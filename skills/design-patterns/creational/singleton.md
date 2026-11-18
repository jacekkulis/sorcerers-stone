# Singleton

Ensures only one object of its kind exists with a single point of access.

**Pros:** Global access, lazy initialization
**Cons:** Breaks modularity, hard to unit test

```csharp
public sealed class Singleton
{
    private Singleton() { }

    private static Singleton _instance;

    public static Singleton GetInstance()
    {
        if (_instance == null)
        {
            _instance = new Singleton();
        }
        return _instance;
    }

    public void SomeBusinessLogic()
    {
        // ...
    }
}

// Usage
Singleton s1 = Singleton.GetInstance();
Singleton s2 = Singleton.GetInstance();
// s1 == s2 -> true
```
