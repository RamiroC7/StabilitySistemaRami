// Avisa por Web Push a los alumnos a los que un coach acaba de asignar un plan.
// Secreto requerido: VAPID_PRIVATE_KEY (la pública va también en el frontend).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";
import { ForbiddenError, notifyAssignments, type Deps } from "./logic.ts";

const VAPID_PUBLIC_KEY = "BP662koZsMhyt_eESLsERlsLulp33gOdNiLWs4SzvPyIWcTktBRqWaqGZun_wU3gJVID2sXFZ5LXqR5-JLi_fCE";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

/** Los filtros van en la URL: nunca más de 50 ids por consulta. */
const chunks = (ids: string[]) =>
  Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return json({ error: "sin sesión" }, 401);

  const body = await req.json().catch(() => null);
  const ids: unknown = body?.assignmentIds;
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every((id) => typeof id === "string")) {
    return json({ error: "assignmentIds inválido" }, 400);
  }

  webpush.setVapidDetails(
    "https://stabilityar.com",
    VAPID_PUBLIC_KEY,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );

  const deps: Deps = {
    async loadAssignments(list) {
      const rows = await Promise.all(
        chunks(list).map(async (part) => {
          const { data, error } = await db
            .from("training_plan_assignments")
            .select("id, student_id, coach_id, start_date, status")
            .in("id", part);
          if (error) throw error;
          return data;
        }),
      );
      return rows.flat().map((r) => ({
        id: r.id,
        studentId: r.student_id,
        coachId: r.coach_id,
        startDate: r.start_date,
        status: r.status,
      }));
    },
    async claim(list) {
      const rows = await Promise.all(
        chunks(list).map(async (part) => {
          const { data, error } = await db
            .from("training_plan_assignments")
            .update({ notified_at: new Date().toISOString() })
            .in("id", part)
            .is("notified_at", null)
            .select("id");
          if (error) throw error;
          return data;
        }),
      );
      return rows.flat().map((r) => r.id);
    },
    async loadSubscriptions(userIds) {
      const rows = await Promise.all(
        chunks([...new Set(userIds)]).map(async (part) => {
          const { data, error } = await db
            .from("push_subscriptions")
            .select("id, user_id, endpoint, p256dh, auth")
            .in("user_id", part)
            .limit(1000);
          if (error) throw error;
          return data;
        }),
      );
      return rows.flat().map((r) => ({
        id: r.id,
        userId: r.user_id,
        endpoint: r.endpoint,
        p256dh: r.p256dh,
        auth: r.auth,
      }));
    },
    send: (s, payload) =>
      webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
      ),
    async deleteSubscription(id) {
      await db.from("push_subscriptions").delete().eq("id", id);
    },
    now: () => new Date(),
  };

  try {
    return json(await notifyAssignments(deps, auth.user.id, ids));
  } catch (error) {
    if (error instanceof ForbiddenError) return json({ error: "sin permiso" }, 403);
    console.error(error);
    return json({ error: "no se pudo avisar" }, 500);
  }
});
