# Step 4: Data Flow Diagram

Create visual diagrams showing how data flows through the system.

## Prerequisites

Review:
- `doc/onboarding.md` - Project overview
- `doc/modules-overview.md` - Module structure
- `doc/key-files.md` - Key files analysis

## Diagram Types to Create

### 1. High-Level Architecture Diagram

```mermaid
graph TB
    subgraph External
        User[User/Client]
        ExtAPI[External APIs]
    end

    subgraph Application
        UI[UI Layer]
        API[API Layer]
        BL[Business Logic]
        DAL[Data Access]
    end

    subgraph Data
        DB[(Database)]
        Cache[(Cache)]
    end

    User --> UI
    UI --> API
    API --> BL
    BL --> DAL
    DAL --> DB
    BL --> Cache
    ExtAPI --> BL
```

### 2. Main User Flow Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant UI as User Interface
    participant API as API Layer
    participant Service as Business Service
    participant Repo as Repository
    participant DB as Database

    User->>UI: Action
    UI->>API: HTTP Request
    API->>Service: Process
    Service->>Repo: Query/Command
    Repo->>DB: SQL
    DB-->>Repo: Result
    Repo-->>Service: Entity
    Service-->>API: DTO
    API-->>UI: Response
    UI-->>User: Display

    Note over Service: Validation here

    alt Error Case
        Service-->>API: Error
        API-->>UI: Error Response
        UI-->>User: Error Message
    end
```

### 3. Module Interaction Diagram

Show how core modules communicate:

```mermaid
graph LR
    subgraph Core
        A[Module A]
        B[Module B]
    end

    subgraph Shared
        S[Shared Services]
        E[Events/Messages]
    end

    A --> S
    B --> S
    A --> E
    E --> B
```

### 4. Data Model Diagram (if applicable)

```mermaid
erDiagram
    ENTITY1 ||--o{ ENTITY2 : has
    ENTITY1 {
        int id PK
        string name
    }
    ENTITY2 {
        int id PK
        int entity1_id FK
    }
```

## Analysis Tasks

1. **Identify main use cases** from code exploration
2. **Trace request flow** from entry point to database
3. **Map error handling paths**
4. **Document async/background processes**
5. **Note external integrations**

## Output Format

Save to `doc/data-flow.md`:

```markdown
# Data Flow Documentation

## System Overview

[Brief description of overall architecture pattern]

## Architecture Diagram

```mermaid
[High-level architecture diagram]
```

## Main User Flows

### Flow 1: [Primary Use Case]

**Description:** [What this flow does]

**Participants:**
- [Component]: [Role in flow]

```mermaid
sequenceDiagram
[Sequence diagram for this flow]
```

**Key Files:**
- `path/to/file:lineN` - [role]

---

### Flow 2: [Secondary Use Case]

[Same structure]

---

## Module Interactions

```mermaid
[Module interaction diagram]
```

## Data Model

```mermaid
[ER diagram if applicable]
```

## External Integrations

| Service | Type | Purpose | Files |
|---------|------|---------|-------|
| [Name] | REST/Queue/etc | [Purpose] | path/to/client |

## Background Processes

| Process | Trigger | Purpose |
|---------|---------|---------|
| [Name] | Schedule/Event | [What it does] |

## Error Handling Paths

[Diagram or description of error flows]
```
