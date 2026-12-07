# Domain Analysis: [Module Name]

Template for analyzing specific business modules (Identity, Payments, Notifications, etc.)

## Module Overview

### Purpose
[What business problem does this module solve?]

### Boundaries
[What's in scope vs out of scope for this module?]

### Key Stakeholders
[Who uses or depends on this module?]

## Analysis Areas

### 1. Domain Model

- Core entities
- Value objects
- Aggregates
- Domain events

### 2. Business Rules

- Validation rules
- Invariants
- Business constraints

### 3. Integration Points

- APIs exposed
- APIs consumed
- Events published
- Events subscribed

### 4. Data Storage

- Entities persisted
- Storage mechanism
- Data ownership

### 5. Security

- Authentication requirements
- Authorization rules
- Data protection

## Output Format

Save to `doc/domains/[module-name].md`:

```markdown
# Module: [Module Name]

## Overview

**Purpose:** [What this module does]
**Owner:** [Team/person responsible]
**Status:** [Active development / Maintenance / Legacy]

## Domain Model

### Entities

```mermaid
classDiagram
    class Entity1 {
        +Guid Id
        +string Property1
        +Method1()
    }
    class Entity2 {
        +Guid Id
        +Guid Entity1Id
    }
    Entity1 "1" --> "*" Entity2
```

### Aggregate Roots
- `[AggregateName]`: [Responsibility]

### Value Objects
- `[ValueObject]`: [What it represents]

### Domain Events
- `[EventName]`: [When it's raised]

## Business Rules

### Invariants

1. **[Rule Name]**
   - Description: [What must always be true]
   - Enforced in: `path/to/file:line`

2. **[Rule Name]**
   - Description: [What must always be true]
   - Enforced in: `path/to/file:line`

### Validation Rules

| Field | Rule | Location |
|-------|------|----------|
| [Field] | [Rule] | [File:Line] |

## API Surface

### Endpoints (if HTTP)

| Method | Route | Purpose |
|--------|-------|---------|
| GET | /api/[module]/[resource] | List all |
| POST | /api/[module]/[resource] | Create new |

### Commands/Queries (if CQRS)

| Type | Name | Purpose |
|------|------|---------|
| Command | Create[Entity]Command | Creates new entity |
| Query | Get[Entity]Query | Retrieves entity |

## Integration

### Events Published

| Event | When | Payload |
|-------|------|---------|
| [EventName] | [Trigger] | [Key fields] |

### Events Consumed

| Event | From | Handler |
|-------|------|---------|
| [EventName] | [Source module] | [Handler class] |

### External Dependencies

| Service | Type | Purpose |
|---------|------|---------|
| [Service] | [API/Queue/etc] | [Why needed] |

## Data Layer

### Tables/Collections

| Name | Purpose | Key Columns |
|------|---------|-------------|
| [Table] | [Purpose] | Id, [others] |

### Queries

**Read-heavy queries:**
- [Description]: `path/to/query`

**Write operations:**
- [Description]: `path/to/command`

## Security

### Authentication
- [Requirements and implementation]

### Authorization
| Action | Required Permission |
|--------|---------------------|
| [Action] | [Permission/Role] |

### Sensitive Data
| Data | Protection | Location |
|------|------------|----------|
| [Data type] | [How protected] | [Where stored] |

## Testing

### Test Coverage

| Type | Location | Coverage |
|------|----------|----------|
| Unit | tests/[Module].Tests/ | X% |
| Integration | tests/[Module].Integration/ | X% |

### Key Test Scenarios
1. [Critical scenario that's tested]
2. [Another important scenario]

## Known Issues & Tech Debt

1. **[Issue]**: [Description and impact]
2. **[Tech Debt]**: [What should be improved]

## Recommendations

### Short-term
1. [Quick improvement]

### Long-term
1. [Architectural improvement]
```
