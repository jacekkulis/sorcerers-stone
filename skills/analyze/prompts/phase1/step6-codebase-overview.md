# Step 6: Codebase Overview

Create a technical overview of the codebase.

## Analysis Areas

### 1. Technology Stack

Identify and document:
- **Runtime/Framework**: .NET version, Node.js, Python, etc.
- **Web Framework**: ASP.NET Core, Express, FastAPI, etc.
- **Database**: SQL Server, PostgreSQL, MongoDB, etc.
- **ORM**: Entity Framework, Dapper, Prisma, etc.
- **Messaging**: RabbitMQ, Azure Service Bus, Kafka, etc.
- **Caching**: Redis, MemoryCache, etc.
- **Testing**: xUnit, Jest, pytest, etc.
- **CI/CD**: GitHub Actions, Azure DevOps, etc.

### 2. Application Architecture

Identify pattern used:
- Clean Architecture / Onion Architecture
- Vertical Slice Architecture
- Traditional N-Tier
- Microservices
- Modular Monolith
- CQRS/Event Sourcing

### 3. Main Entry Points

Find and document:
- Application startup (Program.cs, main.py, index.ts)
- API endpoints (Controllers, Routes)
- Background services
- CLI entry points
- Event handlers

### 4. Core Business Domains

Identify bounded contexts:
- Domain models
- Business rules location
- Domain events
- Aggregates/Entities

### 5. External Dependencies

Catalog:
- NuGet/npm/pip packages
- External APIs consumed
- Third-party services
- Infrastructure dependencies

## Output Format

Save to `doc/codebase-overview.md`:

```markdown
# Codebase Technical Overview

## Technology Stack

| Category | Technology | Version | Notes |
|----------|------------|---------|-------|
| Runtime | .NET | 8.0 | LTS |
| Framework | ASP.NET Core | 8.0 | Minimal APIs |
| Database | PostgreSQL | 15 | Primary store |
| ORM | EF Core | 8.0 | Code-first |
| Testing | xUnit | 2.x | With Shouldly |

## Architecture Pattern

**Pattern:** [Name of pattern]

**Characteristics:**
- [Key characteristic 1]
- [Key characteristic 2]

**Layer Structure:**
```
[ProjectName]/
├── Domain/           - Entities, Value Objects, Domain Events
├── Application/      - Use Cases, DTOs, Interfaces
├── Infrastructure/   - DB, External Services, Implementations
└── API/              - Controllers, Middleware, Startup
```

## Entry Points

### Application Startup
- `Program.cs:1` - Main entry, DI configuration

### API Endpoints
| Route | Method | Handler | Purpose |
|-------|--------|---------|---------|
| /api/users | GET | UserController:GetAll | List users |

### Background Services
| Service | Schedule/Trigger | Purpose |
|---------|------------------|---------|
| [Name] | [Cron/Event] | [What it does] |

## Business Domains

### Domain: [Name]
- **Entities:** [List]
- **Value Objects:** [List]
- **Services:** [List]
- **Location:** `src/Domain/[Name]/`

## External Dependencies

### NuGet Packages (Key)
| Package | Version | Purpose |
|---------|---------|---------|
| [Name] | [Version] | [Why it's used] |

### External APIs
| Service | Type | Purpose |
|---------|------|---------|
| [Name] | REST/gRPC | [Integration purpose] |

## Configuration

Key configuration areas:
- `appsettings.json` - Application settings
- `appsettings.{Environment}.json` - Environment overrides
- Environment variables - Secrets, connection strings

## Build & Deploy

```bash
# Build
[actual build command]

# Test
[actual test command]

# Run locally
[actual run command]

# Deploy
[deployment process or "See CI/CD pipeline"]
```

## Code Quality Tools

- **Linting:** [Tool and config file]
- **Formatting:** [Tool and config file]
- **Static Analysis:** [Tool if any]
- **Code Coverage:** [Tool and threshold]
```
