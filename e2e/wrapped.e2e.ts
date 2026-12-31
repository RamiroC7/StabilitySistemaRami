import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession, trackJsRequests } from "./helpers";
import { WRAPPED_FIXTURES } from "../src/features/wrapped/fixtures";

// Stability Wrapped 2026 (specs/stability-wrapped): apertura automática,
// navegación, "visto" y robustez de las slides con datos extremos (US-1, US-4,
// US-6, US-7). Supabase mockeado; la fecha se fija dentro de la ventana.

const IN_WINDOW = new Date("2026-12-08T15:00:00-03:00");
const BEFORE_WINDOW = new Date("2026-12-01T15:00:00-03:00");
const AFTER_WINDOW = new Date("2027-01-10T15:00:00-03:00");

async function mockWrapped(page: Page, wrapped: unknown, seen = false, status: { eligible?: boolean; featured?: boolean } = {}) {
  const calls = { status: 0, wrapped: 0, seen: [] as string[] };
  await page.route(/\/rest\/v1\/rpc\/(get_wrapped_2026_status|get_wrapped_2026|mark_wrapped_2026_seen)(\?|$)/, async (route) => {
    const url = route.request().url();
    if (url.includes("get_wrapped_2026_status")) {
      calls.status++;
      return route.fulfill({ status: 200, json: { eligible: true, available: true, featured: true, ...status, seen, sessions: 42 } });
    }
    if (url.includes("mark_wrapped_2026_seen")) {
      calls.seen.push(route.request().postData() ?? "");
      return route.fulfill({ status: 204, body: "" });
    }
    calls.wrapped++;
    return route.fulfill({ status: 200, json: wrapped });
  });
  return calls;
}

/** Textos que desbordan su caja o se salen de la slide (excluye recortes con "…"). */
async function overflowIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const slide = document.querySelector<HTMLElement>("[data-wr-slide]");
    if (!slide) return ["no hay slide"];
    const label = slide.getAttribute("aria-label") ?? "?";
    const box = slide.getBoundingClientRect();
    slide.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
      if (el.dataset.clamped !== "1" && el.scrollWidth > el.clientWidth + 1) out.push(`${label}: desborda "${el.textContent}"`);
    });
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode as Text;
      const parent = t.parentElement;
      if (!t.textContent?.trim() || !parent) continue;
      if (parent.closest('[aria-hidden="true"], .wr-clamp1, .wr-clamp2, [data-clamped="1"]')) continue;
      const r = document.createRange();
      r.selectNodeContents(t);
      const rect = r.getBoundingClientRect();
      if (rect.width === 0) continue;
      if (rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1) {
        out.push(`${label}: fuera de la slide "${t.textContent.trim().slice(0, 40)}"`);
      }
    }
    for (const bad of ["NaN", "undefined", "null", "Infinity", "[object Object]"]) {
      if (new RegExp(`\\b${bad.replace(/[[\]]/g, "\\$&")}\\b`).test(slide.innerText)) out.push(`${label}: muestra "${bad}"`);
    }
    return out;
  });
}

test.describe("Stability Wrapped 2026", () => {
  test("se abre solo, se navega y al cerrar queda marcado como visto", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await seedSession(page, "student", IN_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico);

    await page.goto("/entrenamiento");
    const player = page.locator("[data-wr-player]");
    await expect(player).toBeVisible({ timeout: 15_000 });
    await expect(player).toHaveAttribute("data-wr-slide-n", "1");
    await expect(page.locator(".wr-seg")).toHaveCount(13);

    await page.keyboard.press("ArrowRight");
    await expect(player).toHaveAttribute("data-wr-slide-n", "2");
    await page.keyboard.press("ArrowLeft");
    await expect(player).toHaveAttribute("data-wr-slide-n", "1");

    await page.getByRole("button", { name: "Cerrar" }).first().click();
    await expect(player).toBeHidden();
    await expect.poll(() => calls.seen.length).toBe(1);
    expect(calls.status).toBe(1);

    // Sin tarjeta en el Inicio: avisa con un puntito rojo que quedó en el Perfil.
    await expect(page.locator("[data-wr-home-card]")).toHaveCount(0);
    const dot = page.locator("[data-wr-profile-dot]");
    await expect(dot).toBeVisible();

    // Al entrar al Perfil el puntito se apaga para siempre.
    await page.getByRole("tab", { name: "Perfil" }).click();
    await expect(page.locator("[data-wr-profile-card]")).toBeVisible();
    await expect(dot).toHaveCount(0);
    await page.reload();
    await expect(page.locator("[data-wr-profile-card]")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("[data-wr-player]")).toHaveCount(0);
    await expect(dot).toHaveCount(0);
  });

  test("pantalla de carga completa, datos en paralelo y fundido a la primera slide", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await seedSession(page, "student", IN_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico);
    // Los datos se piden apenas se decide abrirlo, sin esperar al código del Wrapped:
    // el chunk queda retenido hasta que salga ese pedido. Si la app los pidiera
    // después de bajar el código, el reproductor no aparecería nunca. (Comparar
    // las horas de los dos pedidos no sirve: en localhost salen casi juntos.)
    let chunkHeld = 0;
    const wrappedAsked = page.waitForRequest(/\/rpc\/get_wrapped_2026(\?|$)/);
    wrappedAsked.catch(() => {}); // el fallo lo informa la espera del reproductor
    await page.route(/WrappedExperience-[^/]*\.js$/, async (route) => {
      chunkHeld++;
      await wrappedAsked;
      await route.continue();
    });

    // Tiempos medidos dentro de la página (el sondeo de Playwright llega tarde).
    await page.addInitScript(() => {
      const w = window as unknown as { __wrT: Record<string, number> };
      w.__wrT = {};
      new MutationObserver(() => {
        const t = performance.now();
        if (!w.__wrT.loading && document.querySelector("[data-wr-loading]")) w.__wrT.loading = t;
        if (!w.__wrT.player && document.querySelector("[data-wr-player]")) w.__wrT.player = t;
        if (!w.__wrT.leaving && document.querySelector('[data-wr-loading="leaving"]')) w.__wrT.leaving = t;
        if (w.__wrT.leaving && !w.__wrT.gone && !document.querySelector("[data-wr-loading]")) w.__wrT.gone = t;
      }).observe(document, { childList: true, subtree: true, attributes: true });
    });

    await page.goto("/entrenamiento");
    const loading = page.locator("[data-wr-loading]");
    const player = page.locator("[data-wr-player]");
    await expect(player).toBeVisible({ timeout: 15_000 });
    await expect(loading).toHaveCount(0);
    const t = await page.evaluate(() => (window as unknown as { __wrT: Record<string, number> }).__wrT);
    // La carga se ve completa (≥ 3,5 s) y el reproductor recién aparece debajo al final...
    expect(t.player - t.loading).toBeGreaterThanOrEqual(3_400);
    // ...y la carga se funde encima de la primera slide (no un corte seco).
    expect(t.leaving).toBeGreaterThanOrEqual(t.player);
    expect(t.gone - t.leaving).toBeGreaterThanOrEqual(350);
    await expect(player).toHaveAttribute("data-wr-slide-n", "1");
    expect(calls.wrapped).toBe(1);
    expect(chunkHeld).toBe(1);
  });

  test("música: arranca al pasar de slide, se pausa al mantener y se silencia", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await seedSession(page, "student", IN_WINDOW);
    await mockSupabase(page);
    await mockWrapped(page, WRAPPED_FIXTURES.tipico);
    await page.addInitScript(() => {
      const w = window as unknown as { __ac: AudioContext[]; AudioContext: typeof AudioContext };
      w.__ac = [];
      const Orig = w.AudioContext;
      w.AudioContext = class extends Orig {
        constructor(o?: AudioContextOptions) {
          super(o);
          w.__ac.push(this);
        }
      } as typeof AudioContext;
    });
    const acState = () => page.evaluate(() => (window as unknown as { __ac: AudioContext[] }).__ac.map((c) => c.state));

    await page.goto("/entrenamiento");
    const player = page.locator("[data-wr-player]");
    await expect(player).toBeVisible({ timeout: 15_000 });
    // En la slide 1 todavía no suena nada.
    expect(await acState()).toEqual([]);

    await page.keyboard.press("ArrowRight");
    await expect(player).toHaveAttribute("data-wr-slide-n", "2");
    await expect.poll(acState).toEqual(["running"]);

    // Mantener apretado pausa la música; al soltar sigue.
    const box = (await player.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(acState).toEqual(["suspended"]);
    await page.mouse.up();
    await expect.poll(acState).toEqual(["running"]);

    // Silenciar se recuerda en el dispositivo.
    const mute = page.locator('[data-wr-action="mute"]');
    await expect(mute).toHaveAttribute("aria-pressed", "false");
    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("stability-wrapped-muted"))).toBe("1");

    // Al cerrar se libera el audio.
    await page.getByRole("button", { name: "Cerrar" }).first().click();
    await expect.poll(acState).toEqual(["closed"]);
  });

  test("ya visto: no se abre solo", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await seedSession(page, "student", IN_WINDOW);
    await mockSupabase(page);
    await mockWrapped(page, WRAPPED_FIXTURES.tipico, true);
    await page.goto("/entrenamiento");
    // Ya lo vio y todavía no entró al Perfil: puntito prendido, sin reproductor.
    await expect(page.locator("[data-wr-profile-dot]")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("[data-wr-player]")).toHaveCount(0);
  });

  test("fuera de la ventana: ni una request ni el chunk del Wrapped", async ({ page }) => {
    await page.clock.setFixedTime(BEFORE_WINDOW);
    await seedSession(page, "student", BEFORE_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico);
    const js = trackJsRequests(page);
    await page.goto("/entrenamiento");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    expect(calls.status).toBe(0);
    expect(js.urls().filter((u) => /WrappedExperience-|vendor-html-to-image/.test(u))).toEqual([]);
  });

  test("después de la ventana: no se abre solo, pero queda en el perfil y vuelve al perfil", async ({ page }) => {
    await page.clock.setFixedTime(AFTER_WINDOW);
    await seedSession(page, "student", AFTER_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico, true, { featured: false });

    await page.goto("/entrenamiento");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1000);
    expect(calls.status).toBe(0); // el Inicio ya no consulta nada
    await expect(page.locator("[data-wr-player]")).toHaveCount(0);

    await page.goto("/entrenamiento/perfil");
    const card = page.locator("[data-wr-profile-card]");
    await expect(card).toBeVisible({ timeout: 15_000 });
    await expect(card).toContainText("42 sesiones");
    await card.click();
    const player = page.locator("[data-wr-player]");
    await expect(player).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("ArrowRight");
    await expect(player).toHaveAttribute("data-wr-slide-n", "2");
    await page.getByRole("button", { name: "Cerrar" }).first().click();
    await expect(player).toBeHidden();
    await expect(page).toHaveURL(/\/entrenamiento\/perfil$/);
    await expect(card).toBeVisible();
    expect(calls.status).toBe(1);
  });

  test("no elegible: el perfil no muestra la tarjeta", async ({ page }) => {
    await page.clock.setFixedTime(AFTER_WINDOW);
    await seedSession(page, "student", AFTER_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico, false, { eligible: false, featured: false });
    await page.goto("/entrenamiento/perfil");
    await expect.poll(() => calls.status).toBe(1);
    await page.waitForTimeout(500);
    await expect(page.locator("[data-wr-profile-card]")).toHaveCount(0);
  });

  test("en la ventana: también aparece en el perfil", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await seedSession(page, "student", IN_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico, true);
    await page.goto("/entrenamiento/perfil");
    await expect(page.locator("[data-wr-profile-card]")).toBeVisible({ timeout: 15_000 });
    expect(calls.status).toBe(1);
  });

  test("antes del lanzamiento: el perfil no consulta nada", async ({ page }) => {
    await page.clock.setFixedTime(BEFORE_WINDOW);
    await seedSession(page, "student", BEFORE_WINDOW);
    await mockSupabase(page);
    const calls = await mockWrapped(page, WRAPPED_FIXTURES.tipico);
    await page.goto("/entrenamiento/perfil");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1000);
    expect(calls.status).toBe(0);
    await expect(page.locator("[data-wr-profile-card]")).toHaveCount(0);
  });

  for (const [name, fixture] of Object.entries(WRAPPED_FIXTURES)) {
    for (const vp of [
      { width: 360, height: 704 },
      { width: 375, height: 667 },
      { width: 430, height: 932 },
    ]) {
      test(`ninguna slide se rompe: ${name} @ ${vp.width}x${vp.height}`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.emulateMedia({ reducedMotion: "reduce" }); // estados finales, avance manual
        await page.clock.setFixedTime(IN_WINDOW);
        await seedSession(page, "student", IN_WINDOW);
        await mockSupabase(page);
        await mockWrapped(page, fixture);

        await page.goto("/entrenamiento");
        const player = page.locator("[data-wr-player]");
        await expect(player).toBeVisible({ timeout: 15_000 });
        await page.evaluate(() => document.fonts.ready);

        const total = await page.locator(".wr-seg").count();
        const issues: string[] = [];
        for (let i = 0; i < total; i++) {
          // Lo que ve el usuario: se da hasta 2,5 s para que FitText termine de ajustar.
          let settled: string[] = [];
          await expect
            .poll(async () => (settled = await overflowIssues(page)), { timeout: 2500, intervals: [100, 250, 500] })
            .toEqual([])
            .catch(() => {});
          issues.push(...settled);
          if (i < total - 1) {
            const before = await player.getAttribute("data-wr-slide-n");
            await page.keyboard.press("ArrowRight");
            await expect(player).not.toHaveAttribute("data-wr-slide-n", before ?? "");
          }
        }
        await expect(player).toHaveAttribute("data-wr-slide-n", "13");
        expect(issues).toEqual([]);
      });
    }
  }
});

test("con varios nombres de pila se muestra solo el primero", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 704 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(IN_WINDOW);
  await seedSession(page, "student", IN_WINDOW);
  await mockSupabase(page);
  await mockWrapped(page, WRAPPED_FIXTURES.nombreLargo);
  await page.goto("/entrenamiento");
  await expect(page.locator("[data-wr-player]")).toHaveAttribute("data-wr-slide-n", "1", { timeout: 15_000 });
  const name = page.locator("[data-wr-slide] [data-fit]", { hasText: "MAXIMILIANO" });
  await expect(name).toHaveText("MAXIMILIANO.");
  await expect(name).toHaveAttribute("data-clamped", "0");
});
