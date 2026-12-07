# Domain Analysis: Testing

Analyze testing strategies and patterns.

## Analysis Areas

### 1. Test Framework

Identify:
- Unit test framework (xUnit, NUnit, MSTest)
- Assertion library (Shouldly, FluentAssertions, built-in)
- Mocking framework (NSubstitute, Moq, FakeItEasy)
- Integration test tools (WebApplicationFactory, TestContainers)
- E2E test tools (Playwright, Selenium)

### 2. Test Organization

- Test project structure
- Naming conventions
- Test categorization (unit, integration, e2e)

### 3. Test Patterns

- Arrange-Act-Assert (AAA)
- Given-When-Then (BDD)
- Test fixtures and factories
- Shared context/setup

### 4. Coverage

- What's well tested
- What's undertested
- Critical paths coverage

### 5. Test Data

- Test data management
- Fixtures/factories
- Database seeding

## Output Format

Save to `doc/domains/testing.md`:

```markdown
# Testing Analysis

## Test Stack

| Category | Tool | Version |
|----------|------|---------|
| Unit Testing | xUnit | 2.x |
| Assertions | Shouldly | x.x |
| Mocking | NSubstitute | x.x |
| Integration | WebApplicationFactory | - |
| E2E | Playwright | x.x |

## Test Project Structure

```
tests/
├── [Project].Tests.Unit/
│   ├── [Module]/
│   │   └── [Class]Tests.cs
├── [Project].Tests.Integration/
│   ├── Api/
│   │   └── [Endpoint]Tests.cs
└── [Project].Tests.E2E/
    └── Journeys/
        └── [Journey]Tests.cs
```

## Naming Conventions

**Test Class:** `{ClassUnderTest}Tests`
**Test Method:** `{Method}_Should{Expected}_When{Condition}`

Examples from codebase:
- `UserService_ShouldReturnUser_WhenUserExists`
- `CreateOrder_ShouldFail_WhenCartIsEmpty`

## Test Patterns Used

### Unit Test Pattern

```csharp
[Fact]
public void Method_ShouldDoSomething_WhenCondition()
{
    // Arrange
    var sut = new SystemUnderTest();

    // Act
    var result = sut.Method();

    // Assert
    result.ShouldBe(expected);
}
```

### Integration Test Pattern

```csharp
public class EndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Endpoint_ShouldReturn200()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/endpoint");

        // Assert
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
    }
}
```

## Test Data Management

**Approach:** [Factories / Builders / Fixtures]

Example:
```csharp
[Code from codebase]
```

## Mocking Conventions

**What to mock:**
- External services
- Database (for unit tests)
- Time/DateTime providers
- Random generators

**What NOT to mock:**
- Domain logic
- Value objects
- In-memory implementations

## Coverage Analysis

### Well Tested Areas
| Area | Coverage | Notes |
|------|----------|-------|
| [Module] | High | Core business logic |

### Under-tested Areas
| Area | Coverage | Risk |
|------|----------|------|
| [Module] | Low | High - critical flow |

## Test Commands

```bash
# Run all tests
[actual command]

# Run unit tests only
[actual command]

# Run with coverage
[actual command]

# Run specific test
[actual command]
```

## CI/CD Integration

- Tests run on: [PR / Push / Schedule]
- Coverage threshold: [X% or "None enforced"]
- Test reports: [Location/tool]

## Recommendations

### Quick Wins
1. [Easy improvement]

### Important Gaps
1. [Critical area needing tests]

### Best Practices to Adopt
1. [Pattern from codebase to spread]
```
