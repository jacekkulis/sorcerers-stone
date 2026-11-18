# GLOSSARY.md format

## Structure

```md
# {Context name}

{One or two sentences: what this context is and why it exists.}

## Language

**Order**:
{One or two sentences defining the term.}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment sent to a customer after delivery.
_Avoid_: Bill, payment request
```

## Rules

- **Be opinionated.** When several words exist for one concept, pick the best and list the rest under
  `_Avoid_`. A glossary that permits synonyms has not done its job.
- **Keep definitions tight.** One or two sentences. Define what the thing *is*, not what it does.
- **Only terms specific to this context.** General programming concepts — timeouts, retries, result
  types — do not belong, however heavily the project uses them. Ask: is this concept unique to this
  domain, or generic? Only the former goes in.
- **Group under subheadings** once natural clusters emerge. A flat list is fine while the set is small.

## Multiple bounded contexts

Most repos have one `GLOSSARY.md` at the root. When a repo has several, a `GLOSSARY-MAP.md` at the root
lists them and how they relate:

```md
# Context map

## Contexts

- [Ordering](./src/Ordering/GLOSSARY.md) — receives and tracks customer orders
- [Billing](./src/Billing/GLOSSARY.md) — generates invoices and processes payments

## Relationships

- **Ordering → Billing**: Ordering emits `OrderPlaced`; Billing consumes it to raise an invoice
- **Ordering ↔ Billing**: shared `CustomerId` and `Money` types
```

Resolution order: `GLOSSARY-MAP.md` exists → read it to find the contexts. Only a root `GLOSSARY.md` →
single context. Neither → a legacy root `CONTEXT.md` is read as the glossary until the next edit migrates
it; nothing at all → single context, created lazily when the first term is resolved.
