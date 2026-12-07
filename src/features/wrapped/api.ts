import { supabase } from "@/lib/supabase";
import { parseWrapped, type ParsedWrapped } from "./schema";

/** El Wrapped completo (una sola llamada, R20). `studentId` solo para el coach. */
export async function fetchWrapped(studentId?: string): Promise<ParsedWrapped | null> {
  const { data, error } = await supabase.rpc(
    "get_wrapped_2026",
    studentId ? { p_student_id: studentId } : {},
  );
  if (error) throw error;
  return parseWrapped(data);
}

export async function markWrappedSeen(completed: boolean): Promise<void> {
  const { error } = await supabase.rpc("mark_wrapped_2026_seen", { p_completed: completed });
  if (error) console.warn("[wrapped] no se pudo marcar como visto", error);
}
