/**
 * Adminrol controleren in een edge function: het token van de ingelogde
 * gebruiker wordt bij Supabase geverifieerd en de rol komt uit `user_roles`.
 * Geeft het user-id terug, of een Response (401/403) om direct te retourneren.
 */
// deno-lint-ignore no-explicit-any
export async function vereisAdmin(req: Request, supabase: any): Promise<{ userId: string } | { fout: string; status: 401 | 403 }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return { fout: "Niet ingelogd", status: 401 };
  const token = authHeader.slice("Bearer ".length).trim();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return { fout: "Niet ingelogd", status: 401 };
  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) return { fout: "Alleen voor beheerders", status: 403 };
  return { userId: user.id as string };
}
