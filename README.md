# LearnLynk – Technical Assessment

This repository contains my completed solution for the LearnLynk Technical Test.  
It includes schema design, row-level security policies, an edge function, a frontend dashboard page, and a written explanation of implementing a Stripe Checkout flow.

---

## 📁 Project Structure

```
backend/
  ├── schema.sql
  ├── rls_policies.sql
  └── edge-functions/
        └── create-task/
             └── index.ts

frontend/
  ├── lib/supabaseClient.ts
  └── pages/dashboard/today.tsx

README.md
```

---

## ✅ Task 1 — Database Schema  
**File:** `backend/schema.sql`

Implemented:

- Tables: **leads**, **applications**, **tasks**
- Required fields:
  - `id`, `tenant_id`, `created_at`, `updated_at`
- Relationships:
  - `applications.lead_id` → `leads.id`
  - `tasks.application_id` → `applications.id`
- Constraints:
  - `tasks.type ∈ ('call','email','review')`
  - `tasks.due_at >= tasks.created_at`
- Useful Indexes:
  - leads: tenant_id, owner_id, stage, created_at  
  - applications: tenant_id, lead_id, stage  
  - tasks: tenant_id, due_at, status  

---

## ✅ Task 2 — Row-Level Security (RLS)  
**File:** `backend/rls_policies.sql`

RLS Policies include:

### **SELECT Policy**
- Admins can view **all leads** under their tenant.
- Counselors can view:
  - Leads they own, OR  
  - Leads owned by users who share a team with them.

### **INSERT Policy**
- Admins and counselors can insert leads.
- Enforces tenant isolation (`tenant_id` must match JWT).

JWT Claims used:
```
tenant_id
user_id
role
```

RLS is fully implemented using `auth.jwt()`.

---

## ✅ Task 3 — Edge Function: `create-task`
**File:** `backend/edge-functions/create-task/index.ts`

Function Features:

- Accepts POST JSON:
  ```json
  {
    "application_id": "...",
    "task_type": "call",
    "due_at": "2025-01-01T12:00:00Z"
  }
  ```
- Validates:
  - `task_type ∈ ('call','email','review')`
  - `due_at` is a valid future timestamp
- Inserts task using the **service role key**
- Emits a realtime event `"task.created"`
- Returns:
  ```json
  { "success": true, "task_id": "..." }
  ```
- Proper error responses:
  - 400 → validation errors
  - 500 → server errors

---

## ✅ Task 4 — Frontend Page: `/dashboard/today`
**File:** `frontend/pages/dashboard/today.tsx`

Implemented features:

- Fetches tasks due **today** from Supabase
- Displays tasks in a **modern card-based UI** (inline CSS only)
- Shows:
  - Task title
  - Related application ID
  - Due date
  - Status
- Includes **“Mark Complete”** button
  - Uses `supabase.from("tasks").update()`
- Fully integrated with **React Query**
  - Automatic re-fetch after completion
- Includes:
  - Loading state
  - Error state
  - Empty state
- Lightweight animations using **Framer Motion**

---

## ✅ Task 5 — Stripe Checkout (Written Explanation)

### **Stripe Answer**

Here is how I would implement a Stripe Checkout flow for handling application fees:

1. When a user initiates a payment, the backend first inserts a row into a `payment_requests` table with:
   - `user_id`
   - `application_id`
   - `amount`
   - `status = 'pending'`
   - `created_at`

2. The backend calls `stripe.checkout.sessions.create()` with:
   - Success URL
   - Cancel URL
   - Payment amount
   - Metadata (`payment_request_id`, `application_id`)

3. The session ID and URL are returned to the frontend, which redirects the user to the Stripe Checkout page.

4. Metadata ensures we can link Stripe's event to our own application records.

5. A webhook handler listens for:
   - `checkout.session.completed`
   - `payment_intent.succeeded`

6. When payment is successful:
   - Update `payment_requests.status = 'paid'`
   - Update the application (e.g., `stage = 'paid'` or `payment_verified = true`)
   - Optionally send notifications or realtime updates.

7. Using webhooks ensures the application is updated **even if the user closes the browser** after payment.

---

##  Final Notes

- All required tasks have been implemented fully.
- The project was cleaned for submission:
  - No test files
  - No temporary migrations
  - No environment keys committed
- Code is formatted, readable, and follows best practices.

Thank you for reviewing my submission!