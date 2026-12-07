# Domain Analysis: API Conventions

Analyze API design patterns and conventions.

## Analysis Areas

### 1. API Style

Identify:
- REST / RESTful
- GraphQL
- gRPC
- Minimal APIs
- Traditional MVC Controllers

### 2. URL Conventions

- Naming pattern (kebab-case, camelCase, snake_case)
- Resource naming (singular vs plural)
- Versioning strategy (path, header, query)
- Hierarchy patterns

### 3. Request/Response Patterns

- DTOs structure
- Validation approach
- Error response format
- Pagination pattern
- Filtering/sorting conventions

### 4. Authentication & Authorization

- Auth mechanism (JWT, OAuth, API keys)
- Authorization patterns (roles, policies, claims)
- Security headers

### 5. Documentation

- OpenAPI/Swagger usage
- XML comments
- Example requests/responses

## Output Format

Save to `doc/domains/api-conventions.md`:

```markdown
# API Conventions

## API Style: [Style Name]

**Framework:** [ASP.NET Core MVC / Minimal APIs / etc.]

## URL Conventions

| Pattern | Example | Usage |
|---------|---------|-------|
| Resource collection | `/api/users` | List all |
| Single resource | `/api/users/{id}` | Get one |
| Nested resource | `/api/users/{id}/orders` | Related items |
| Action | `/api/users/{id}/activate` | Non-CRUD action |

**Versioning:** [Strategy used]
- Example: `/api/v1/users` or `Accept-Version: 1`

## Request Patterns

### Create Request Example

```json
{
  "propertyName": "value",
  "nestedObject": {
    "property": "value"
  }
}
```

### Query Parameters

| Parameter | Purpose | Example |
|-----------|---------|---------|
| `page` | Pagination | `?page=1` |
| `pageSize` | Items per page | `?pageSize=20` |
| `sort` | Sorting | `?sort=name:asc` |
| `filter` | Filtering | `?filter=status:active` |

## Response Patterns

### Success Response

```json
{
  "data": { },
  "meta": {
    "page": 1,
    "totalPages": 10
  }
}
```

### Error Response

```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.1",
  "title": "Bad Request",
  "status": 400,
  "errors": {
    "fieldName": ["Error message"]
  }
}
```

## HTTP Status Codes Used

| Code | When Used |
|------|-----------|
| 200 | Successful GET/PUT |
| 201 | Successful POST (created) |
| 204 | Successful DELETE |
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Not authorized |
| 404 | Resource not found |
| 500 | Server error |

## Validation

**Approach:** [FluentValidation / DataAnnotations / Custom]
**Location:** [Where validators are defined]

Example:
```csharp
[Code example from codebase]
```

## Authentication

**Mechanism:** [JWT / OAuth / API Key]
**Implementation:** [Brief description]

Key files:
- `path/to/auth/config`
- `path/to/auth/handler`

## Authorization

**Pattern:** [Policy-based / Role-based / Custom]

Example:
```csharp
[Code example from codebase]
```

## API Documentation

**Tool:** [Swagger/OpenAPI / etc.]
**Access:** `/swagger` or [other URL]

Documentation annotations used:
- `[ProducesResponseType]`
- `[SwaggerOperation]`
- XML comments

## Conventions Summary

### DO
- [Convention 1]
- [Convention 2]

### DON'T
- [Anti-pattern 1]
- [Anti-pattern 2]
```
