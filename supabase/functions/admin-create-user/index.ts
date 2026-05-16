import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type CreateUserPayload = {
  email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  phone?: string | null;
  role?: "admin" | "caretaker" | "customer";
};

function badRequest(message: string) {
  return new Response(JSON.stringify({ success: false, message }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 400,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ success: false, message: "Missing server env vars." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ success: false, message: "Missing Authorization header." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 401,
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const userClient = createClient(supabaseUrl, serviceRoleKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const {
    data: { user: callerUser },
    error: callerError,
  } = await userClient.auth.getUser();

  if (callerError || !callerUser) {
    return new Response(JSON.stringify({ success: false, message: "Invalid caller session." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 401,
    });
  }

  const { data: callerProfile, error: roleError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", callerUser.id)
    .maybeSingle();

  if (roleError || callerProfile?.role !== "admin") {
    return new Response(JSON.stringify({ success: false, message: "Only admin can create users." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 403,
    });
  }

  let payload: CreateUserPayload;
  try {
    payload = (await req.json()) as CreateUserPayload;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  const email = (payload.email || "").trim().toLowerCase();
  const password = payload.password || "";
  const firstName = (payload.first_name || "").trim();
  const lastName = (payload.last_name || "").trim();
  const username = (payload.username || "").trim();
  const phone = payload.phone ? payload.phone.trim() : null;
  const role = payload.role || "customer";

  if (!email.includes("@")) return badRequest("Invalid email.");
  if (password.length < 6) return badRequest("Password must be at least 6 characters.");
  if (!firstName || !lastName) return badRequest("First name and last name are required.");
  if (!username) return badRequest("Username is required.");
  if (role !== "admin" && role !== "caretaker" && role !== "customer") return badRequest("Invalid role.");

  const { data: createdAuthUser, error: createAuthError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      first_name: firstName,
      last_name: lastName,
      username,
      phone,
      role,
    },
  });

  if (createAuthError || !createdAuthUser.user) {
    return new Response(JSON.stringify({ success: false, message: createAuthError?.message || "Auth create failed." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }

  const userId = createdAuthUser.user.id;
  const { error: profileUpsertError } = await adminClient.from("profiles").upsert(
    {
      id: userId,
      email,
      first_name: firstName,
      last_name: lastName,
      username,
      phone,
      role,
    },
    { onConflict: "id" }
  );

  if (profileUpsertError) {
    await adminClient.auth.admin.deleteUser(userId);
    return new Response(JSON.stringify({ success: false, message: profileUpsertError.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }

  return new Response(JSON.stringify({ success: true, message: "User created.", user_id: userId }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 200,
  });
});
