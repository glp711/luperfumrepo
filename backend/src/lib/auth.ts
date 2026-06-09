import type { FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";

import { getEnv } from "./env.js";
import { getSupabaseAdmin } from "./supabase.js";

export type AdminUser = {
  id: string;
  email: string | null;
  role: string;
};

export async function requireAdmin(request: FastifyRequest): Promise<AdminUser> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw Object.assign(new Error("Missing bearer token"), { statusCode: 401 });
  }

  const token = header.slice("Bearer ".length);
  const env = getEnv();

  if (env.SUPABASE_JWT_SECRET) {
    jwt.verify(token, env.SUPABASE_JWT_SECRET);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw Object.assign(new Error("Invalid session"), { statusCode: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profileError) {
    throw Object.assign(new Error("Profile not found"), { statusCode: 403 });
  }

  const allowedRoles = env.ADMIN_ALLOWED_ROLES.split(",").map((role) => role.trim());
  if (!allowedRoles.includes(profile.role)) {
    throw Object.assign(new Error("Forbidden"), { statusCode: 403 });
  }

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    role: profile.role,
  };
}
