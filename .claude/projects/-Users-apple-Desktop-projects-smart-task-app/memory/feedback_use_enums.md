---
name: Use enums over union types
description: User prefers TypeScript enums over string union types for status-like values
type: feedback
---

Use TypeScript `enum` instead of string union types for status/category values (e.g., `SubscriptionStatus`).

**Why:** User explicitly corrected a union type to an enum during billing store creation.

**How to apply:** When defining sets of known string values (statuses, priorities, categories), default to `enum` rather than `type X = "a" | "b" | "c"`.
