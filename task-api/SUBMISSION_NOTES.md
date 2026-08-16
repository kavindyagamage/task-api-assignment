# Submission Notes

## What I'd test next if I had more time

1. **Rate limiting & authentication:** The API has no auth layer. I'd add middleware tests for JWT validation, role-based access, and rate-limiting behavior.
2. **Concurrent modifications:** Since the store is in-memory and shared, I'd test race conditions (e.g., two simultaneous updates to the same task).
3. **Performance/load testing:** With a large number of tasks, I'd benchmark pagination and filtering performance.
4. **Schema evolution:** If we migrate to a real database, I'd add migration tests and ensure backward compatibility.
5. **Property-based testing:** Using a library like fast-check to generate random inputs and catch edge cases I didn't think of.

## What surprised me in the codebase

1. **The `includes()` bug in `getByStatus`:** It was subtle — at first glance it looks like it works, but substring matching is a classic foot-gun. It only becomes obvious when you write a test for partial matches.
2. **The off-by-one pagination bug:** Page 1 skipping the first `limit` items is a very user-visible bug. It's surprising it wasn't caught earlier, which reinforces why automated tests matter.
3. **`completeTask` silently changing priority:** This was the most surprising bug because it has no obvious connection to "completing" a task. A developer likely copy-pasted from `create` and forgot to remove the `priority: 'medium'` line.

## Questions I'd ask before shipping to production

1. **Persistence:** The in-memory store resets on every restart. What's the plan for a persistent database (PostgreSQL, MongoDB)?
2. **Authentication & Authorization:** Who can create, update, or delete tasks? Should users only see their own tasks?
3. **Audit logging:** Should we track who changed what and when, especially for compliance?
4. **Due date notifications:** How will overdue tasks be surfaced to users? Do we need a background job?
5. **API versioning:** If we add more fields later (e.g., tags, subtasks), how will we handle backward compatibility?
6. **Input sanitization:** Should we sanitize `title` and `description` for XSS if this data is ever rendered in a frontend?
7. **Assignee validation:** Should `assignee` be validated against a user directory, or is any free-form string acceptable for now?