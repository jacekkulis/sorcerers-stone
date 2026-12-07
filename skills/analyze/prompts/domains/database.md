# Domain Analysis: Database & Data Layer

Analyze data persistence patterns and database architecture.

## Analysis Areas

### 1. Database Technology

- Database type (SQL Server, PostgreSQL, MongoDB, etc.)
- ORM/Data access (EF Core, Dapper, raw ADO.NET)
- Connection management

### 2. Schema Design

- Entity relationships
- Naming conventions
- Indexing strategy
- Data types usage

### 3. Data Access Patterns

- Repository pattern usage
- Unit of Work
- Query patterns (LINQ, raw SQL, specifications)
- Command/Query separation

### 4. Migrations

- Migration strategy
- Version control
- Seed data management

### 5. Performance

- Query optimization
- Caching layer
- Connection pooling
- Read replicas (if any)

## Output Format

Save to `doc/domains/database.md`:

```markdown
# Database & Data Layer Analysis

## Technology Stack

| Component | Technology | Notes |
|-----------|------------|-------|
| Database | PostgreSQL 15 | Primary data store |
| ORM | EF Core 8.0 | Code-first approach |
| Migrations | EF Core Migrations | Auto-applied on startup |
| Caching | Redis | Query results cache |

## Connection Configuration

**Location:** `appsettings.json` / Environment variables

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "[pattern used]"
  }
}
```

## Entity Model

### Core Entities

```mermaid
erDiagram
    User ||--o{ Order : places
    Order ||--|{ OrderItem : contains
    OrderItem }|--|| Product : references

    User {
        Guid Id PK
        string Email UK
        string Name
        DateTime CreatedAt
    }

    Order {
        Guid Id PK
        Guid UserId FK
        decimal Total
        string Status
    }
```

### Entity Conventions

| Convention | Pattern | Example |
|------------|---------|---------|
| Primary Key | `Id` (Guid) | `public Guid Id { get; set; }` |
| Foreign Key | `{Entity}Id` | `public Guid UserId { get; set; }` |
| Audit fields | CreatedAt, UpdatedAt | Automatic timestamps |
| Soft delete | IsDeleted flag | `public bool IsDeleted { get; set; }` |

## Data Access Patterns

### Repository Pattern

**Used:** Yes/No
**Location:** `src/Infrastructure/Repositories/`

```csharp
public interface IRepository<T> where T : Entity
{
    Task<T?> GetByIdAsync(Guid id);
    Task<IReadOnlyList<T>> GetAllAsync();
    Task AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(T entity);
}
```

### Query Patterns

**For simple queries:**
```csharp
[Example from codebase]
```

**For complex queries:**
```csharp
[Example from codebase - specifications or raw SQL]
```

## Migrations

### Commands

```bash
# Add migration
dotnet ef migrations add [Name] --project [Project]

# Apply migrations
dotnet ef database update --project [Project]

# Generate SQL script
dotnet ef migrations script --project [Project]
```

### Migration Location

`src/Infrastructure/Migrations/`

### Seed Data

**Location:** `src/Infrastructure/Data/Seeds/`
**Applied:** [On migration / On startup / Manual]

## Performance Considerations

### Indexing Strategy

| Table | Index | Columns | Purpose |
|-------|-------|---------|---------|
| Users | IX_Users_Email | Email | Lookup by email |

### Query Optimization

**Patterns used:**
- AsNoTracking for read queries
- Projection to DTOs
- Includes for eager loading
- Split queries for large joins

### Caching

**What's cached:**
- [Frequently accessed data]

**Cache invalidation:**
- [Strategy used]

## Database Diagram

[If schema is complex, include full ERD]

## Recommendations

### Performance
1. [Optimization suggestion]

### Maintainability
1. [Code organization suggestion]

### Security
1. [Data protection suggestion]
```
