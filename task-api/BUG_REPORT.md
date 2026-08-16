# Bug Report

## Bug 1: `getByStatus` uses substring matching instead of exact match

**Location:** `src/services/taskService.js`, line 11

**Expected behavior:**
`GET /tasks?status=todo` should return only tasks whose status is exactly `"todo"`.

**Actual behavior:**
The code uses `t.status.includes(status)`, which performs a substring check. For example, querying `?status=in` would incorrectly match tasks with status `"in_progress"` because `"in_progress".includes("in")` is `true`.

**How I discovered it:**
While writing unit tests for `getByStatus`, I wrote a test case for partial string matching and noticed it returned results when it shouldn't.

**Fix:**
Replace `t.status.includes(status)` with `t.status === status` for exact equality matching.

---

## Bug 2: `getPaginated` has an off-by-one error in offset calculation

**Location:** `src/services/taskService.js`, line 14

**Expected behavior:**
`GET /tasks?page=1&limit=5` should return the first 5 tasks (indices 0–4).

**Actual behavior:**
The offset is calculated as `page * limit`, so page 1 starts at index 5, skipping the first 5 tasks entirely. Page 2 starts at index 10, etc.

**How I discovered it:**
My integration test for pagination asserted that page 1 should contain "Task 1" through "Task 5", but the response started with "Task 6" instead. I also confirmed this manually with curl.

**Fix:**
Change `const offset = page * limit;` to `const offset = (page - 1) * limit;`.

**Note:** This is the bug I chose to fix in the codebase.

---

## Bug 3: `completeTask` overwrites the task's priority to `'medium'`

**Location:** `src/services/taskService.js`, line 72

**Expected behavior:**
When a task is marked as complete, its original priority (low, medium, or high) should be preserved.

**Actual behavior:**
The `completeTask` function hardcodes `priority: 'medium'` in the update object, so any task that was originally `low` or `high` priority gets silently changed to `medium` upon completion.

**How I discovered it:**
I wrote a test that creates a high-priority task, completes it, and asserts the priority remains `high`. The test failed because the priority changed to `medium`.

**Fix:**
Remove `priority: 'medium'` from the `completeTask` update object. The spread `...task` already includes the original priority.

---

## Bug 4: Cannot combine status filter with pagination

**Location:** `src/routes/tasks.js`, lines 14–28

**Expected behavior:**
`GET /tasks?status=todo&page=1&limit=5` should return the first 5 tasks that have status `"todo"`.

**Actual behavior:**
The route uses early `return` statements, so if `status` is provided, the function returns immediately and never reaches the pagination logic. Pagination is silently ignored when filtering by status.

**How I discovered it:**
I wrote an integration test that creates 10 tasks (5 todo, 5 done) and requests `?status=todo&page=1&limit=2`. I expected 2 todo tasks, but got all 5 because pagination was skipped.

**Fix:**
Restructure the route to first optionally filter by status, then optionally paginate the resulting list.

---

## Bug 5: `update` allows overwriting protected fields (`id`, `createdAt`, `completedAt`)

**Location:** `src/services/taskService.js`, line 56

**Expected behavior:**
`PUT /tasks/:id` should only allow updating user-editable fields (title, description, status, priority, dueDate). Fields like `id`, `createdAt`, and `completedAt` should be protected.

**Actual behavior:**
The update function spreads all provided fields onto the task without filtering, so a malicious or accidental request can overwrite `id`, `createdAt`, or `completedAt`.

**How I discovered it:**
I wrote a test that sends `{ title: "Updated", id: "hacked-id" }` in a PUT request and verified the task's `id` changed, which should never happen.

**Fix:**
In the `update` function, destructure and drop `id`, `createdAt`, and `completedAt` from the incoming fields before spreading them onto the existing task.

---

## Bug 6: `validateUpdateTask` allows empty request body

**Location:** `src/utils/validators.js`, line 23

**Expected behavior:**
`PUT /tasks/:id` with an empty body `{}` should be rejected since it results in a no-op update.

**Actual behavior:**
The validator returns `null` (valid) for an empty body, allowing a pointless update request to go through.

**How I discovered it:**
While writing edge-case tests for the PUT endpoint, I sent an empty body and got a 200 response with the unchanged task instead of a 400 error.

**Fix:**
Add a check at the start of `validateUpdateTask` to reject empty objects: `if (Object.keys(body).length === 0) return 'request body cannot be empty';`.