---
name: design-patterns
description: Gang-of-Four design pattern reference with C# implementations (creational, structural, behavioral). Load when clarifying what a named pattern means, choosing between patterns, or implementing one in a canonical way.
---

# Design Patterns (GoF, C#)

On-demand reference — do not preload into context. Reach for it when a pattern name comes up or a pattern has to be chosen/implemented.

## Creational
| Pattern | Use when | File |
|---------|----------|------|
| Singleton | single instance, global access | `creational/singleton.md` |
| Factory Method | creating objects without naming the concrete class | `creational/factory-method.md` |
| Abstract Factory | families of related objects | `creational/abstract-factory.md` |
| Builder | complex object built step by step | `creational/builder.md` |

## Structural
| Pattern | Use when | File |
|---------|----------|------|
| Decorator | dynamic behavior through wrapping | `structural/decorator.md` |
| Facade | simplified interface to a subsystem | `structural/facade.md` |
| Composite | tree structures, uniform interface | `structural/composite.md` |

## Behavioral
| Pattern | Use when | File |
|---------|----------|------|
| Command | operations as objects (undo/queue) | `behavioral/command.md` |
| Observer | notification of state changes | `behavioral/observer.md` |
| Mediator | reducing coupling through a central coordinator | `behavioral/mediator.md` |
| State | behavior dependent on internal state | `behavioral/state.md` |
| Strategy | interchangeable algorithms | `behavioral/strategy.md` |
| Template Method | algorithm skeleton with overridable steps | `behavioral/template-method.md` |
| Chain of Responsibility | passing a request along a chain of handlers | `behavioral/chain-of-responsibility.md` |
