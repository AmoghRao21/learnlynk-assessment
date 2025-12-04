// LearnLynk Tech Test - Task 3: Edge Function create-task
// Requirements:
// 1. POST /create-task with { application_id, task_type, due_at }
// 2. Validate task_type ∈ {call,email,review} and due_at in the future
// 3. Insert into tasks table
// 4. Emit Supabase Realtime broadcast event "task.created"
// 5. Return { success: true, task_id: "..." } with proper status codes

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Service role client for privileged operations
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

type CreateTaskPayload = {
  application_id: string;
  task_type: "call" | "email" | "review";
  due_at: string;
};

const VALID_TYPES = ["call", "email", "review"] as const;

serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return json({ error: "Method Not Allowed" }, 405);
  }

  try {
    const body = (await req.json()) as Partial<CreateTaskPayload>;
    const { application_id, task_type, due_at } = body;

    if (!application_id || !task_type || !due_at) {
      return json({ error: "Missing required fields" }, 400);
    }

    if (!VALID_TYPES.includes(task_type as any)) {
      return json(
        { error: "task_type must be one of: call, email, review" },
        400,
      );
    }

    const dueDate = new Date(due_at);
    if (isNaN(dueDate.getTime())) {
      return json({ error: "due_at must be a valid ISO timestamp" }, 400);
    }

    if (dueDate <= new Date()) {
      return json({ error: "due_at must be in the future" }, 400);
    }

    // Ensure application exists, get tenant_id
    const { data: application, error: appError } = await supabase
      .from("applications")
      .select("id, tenant_id")
      .eq("id", application_id)
      .single();

    if (appError || !application) {
      return json({ error: "Application not found" }, 400);
    }

    // Insert new task
    const { data: inserted, error: insertError } = await supabase
      .from("tasks")
      .insert({
        tenant_id: application.tenant_id,
        application_id: application.id,
        type: task_type,
        status: "open",
        due_at: dueDate.toISOString(),
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      console.error("Insert error:", insertError);
      return json({ error: "Failed to create task" }, 500);
    }

    const channel = supabase.channel("tasks");
    const { error: broadcastError } = await channel.send({
      type: "broadcast",
      event: "task.created",
      payload: {
        task_id: inserted.id,
        application_id,
        task_type,
        due_at,
      },
    });

    if (broadcastError) {
      console.error("Broadcast error:", broadcastError);
      // We don't fail the whole request if broadcast fails:
      // the task is still created successfully.
    }

    // Success response
    return json({ success: true, task_id: inserted.id }, 200);
  } catch (err) {
    console.error("Unexpected error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
