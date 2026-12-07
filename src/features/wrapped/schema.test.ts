import { describe, expect, it } from "vitest";
import { parseStatus, parseWrapped } from "./schema";
import { FIXTURE_EXTREMO, FIXTURE_MINIMO, FIXTURE_TIPICO } from "./fixtures";
import { challenge2027, comebackLine } from "./copy";

const ok = (raw: unknown) => {
  const r = parseWrapped(raw);
  if (!r || r.kind !== "ok") throw new Error("se esperaba un Wrapped válido");
  return r.data;
};

describe("wrapped/schema", () => {
  it("acepta el caso típico con las 13 slides", () => {
    expect(ok(FIXTURE_TIPICO).visibleSlides).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  it("el mínimo oculta las slides sin datos", () => {
    const d = ok(FIXTURE_MINIMO);
    expect(d.visibleSlides).toEqual([1, 2, 3, 6, 10, 11, 12, 13]);
    expect(d.lowActivity).toBe(true);
  });

  it("recorta nombres larguísimos a 80 caracteres", () => {
    const d = ok({
      ...FIXTURE_EXTREMO,
      topExercises: [{ name: "a".repeat(200), logs: 3, maxKg: 10 }],
    });
    expect(d.topExercises[0].name.length).toBeLessThanOrEqual(80);
  });

  it("un bloque roto oculta solo su slide", () => {
    const d = ok({ ...FIXTURE_TIPICO, bestMonth: { month: "agosto" }, records: "nada" });
    expect(d.visibleSlides).not.toContain(4);
    expect(d.visibleSlides).not.toContain(9);
    expect(d.visibleSlides).toContain(5);
  });

  it("descarta ítems inválidos de las listas y NaN/negativos", () => {
    const d = ok({
      ...FIXTURE_TIPICO,
      topExercises: [
        { name: "", logs: 3, maxKg: 1 },
        { name: "Press", logs: -1, maxKg: 1 },
        { name: "Remo", logs: 2, maxKg: null },
      ],
      volume: { hours: Number.NaN, minutesPerSession: 50, sets: 1, kgLifted: 1 },
    });
    expect(d.topExercises.map((e) => e.name)).toEqual(["Remo"]);
    expect(d.volume).toBeNull();
    expect(d.visibleSlides).not.toContain(3);
  });

  it("un antes/después sin subida no se muestra", () => {
    const d = ok({ ...FIXTURE_TIPICO, beforeAfter: { ...FIXTURE_TIPICO.beforeAfter, lastKg: 40 } });
    expect(d.visibleSlides).not.toContain(8);
  });

  it("no rompe con texto malicioso: queda como texto plano", () => {
    const d = ok({ ...FIXTURE_TIPICO, student: { firstName: "<img src=x onerror=alert(1)>" } });
    expect(d.firstName).toBe("<img src=x onerror=alert(1)>".slice(0, 40));
  });

  it("arquetipo desconocido cae en todo terreno", () => {
    const d = ok({ ...FIXTURE_TIPICO, personality: { archetype: "hacker", traits: [] } });
    expect(d.personality?.archetype).toBe("todo_terreno");
  });

  it("respuestas inválidas → null; no elegible → motivo", () => {
    expect(parseWrapped(null)).toBeNull();
    expect(parseWrapped("hola")).toBeNull();
    expect(parseWrapped({ ...FIXTURE_TIPICO, sessions: null })).toBeNull();
    expect(parseWrapped({ eligible: false, sessions: 5, archived: false })).toEqual({
      kind: "ineligible",
      sessions: 5,
      archived: false,
    });
  });

  it("status tolerante", () => {
    expect(parseStatus(null)).toEqual({ eligible: false, available: false, featured: false, seen: false, sessions: 0 });
    expect(parseStatus({ eligible: true, available: true, seen: false, sessions: 12 }).eligible).toBe(true);
  });
});

describe("wrapped/copy", () => {
  it("frase de vuelta según días", () => {
    expect(comebackLine(2)[0]).toBe("Y a los 2 días");
    expect(comebackLine(1)[0]).toBe("Y al otro día");
    expect(comebackLine(null)[1]).toBe("como un campeón.");
  });

  it("desafío 2027: el doble redondeado a 5, mínimo 10", () => {
    expect(challenge2027(8)).toBe(20);
    expect(challenge2027(9)).toBe(20);
    expect(challenge2027(3)).toBe(10);
  });
});
