# Domain Analysis: Architecture

Deep dive into system architecture for complex projects.

## Analysis Areas

### 1. Architectural Pattern

Identify the primary pattern:
- Clean Architecture / Hexagonal / Ports & Adapters
- Vertical Slice Architecture
- Traditional N-Tier / Layered
- Microservices
- Modular Monolith
- Event-Driven Architecture
- CQRS with Event Sourcing

Evidence to look for:
- Project/folder structure
- Dependency direction
- Interface locations
- How business logic is organized

### 2. Layer Structure

For each layer/component:
- Purpose and responsibility
- Dependencies (what it uses)
- Dependents (what uses it)
- Key abstractions/interfaces

### 3. Cross-Cutting Concerns

How are these handled:
- Logging
- Error handling
- Validation
- Caching
- Authentication/Authorization
- Transaction management

### 4. Communication Patterns

- Synchronous (HTTP, gRPC)
- Asynchronous (queues, events)
- In-process (method calls, mediator)

### 5. Data Flow

- Request/Response flow
- Event propagation
- Data transformation points

## Output Format

Save to `doc/domains/architecture.md`:

```markdown
# Architecture Analysis

## Pattern: [Pattern Name]

**Confidence:** High/Medium/Low
**Evidence:**
- [Evidence 1]
- [Evidence 2]

## Layer Diagram

```mermaid
graph TB
    subgraph Presentation
        API[API Layer]
        UI[UI if exists]
    end

    subgraph Application
        Handlers[Command/Query Handlers]
        Services[Application Services]
    end

    subgraph Domain
        Entities[Domain Entities]
        DomainServices[Domain Services]
    end

    subgraph Infrastructure
        Repos[Repositories]
        External[External Services]
    end

    API --> Handlers
    Handlers --> Services
    Services --> Entities
    Services --> Repos
    Repos --> DB[(Database)]
```

## Layers Detail

### [Layer Name]

**Location:** `path/to/layer/`
**Purpose:** [Description]
**Key Components:**
- `Component`: [Purpose]

**Depends On:** [List of dependencies]
**Used By:** [List of dependents]

## Cross-Cutting Concerns

| Concern | Implementation | Location |
|---------|----------------|----------|
| Logging | [Library/Pattern] | [path] |
| Validation | [Library/Pattern] | [path] |
| Caching | [Library/Pattern] | [path] |

## Communication Flow

### Internal Communication
[Description with diagram if helpful]

### External Communication
[Description of external integrations]

## Architectural Decisions

### ADR-1: [Decision Title]

**Context:** [Why this decision was needed]
**Decision:** [What was decided]
**Consequences:** [Results of the decision]

## Improvement Recommendations

1. [Recommendation with rationale]
2. [Recommendation with rationale]
```
