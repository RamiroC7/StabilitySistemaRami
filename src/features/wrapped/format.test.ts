import { describe, expect, it } from "vitest";
import { fmtDec, fmtGain, fmtInt, fmtLabel, fmtMonth, fmtName, fmtShortDate, fmtTime } from "./format";

describe("wrapped/format es-AR", () => {
  it("agrupa miles con punto, también con 4 cifras", () => {
    expect(fmtInt(0)).toBe("0");
    expect(fmtInt(7)).toBe("7");
    expect(fmtInt(2940)).toBe("2.940");
    expect(fmtInt(186400)).toBe("186.400");
    expect(fmtInt(1234567)).toBe("1.234.567");
    expect(fmtInt(49.6)).toBe("50");
  });

  it("decimales con coma, máximo 1, sin ceros de más", () => {
    expect(fmtDec(62.5)).toBe("62,5");
    expect(fmtDec(62.5)).not.toBe("62,50");
    expect(fmtDec(60)).toBe("60");
    expect(fmtDec(60.04)).toBe("60");
    expect(fmtDec(2.74)).toBe("2,7");
    expect(fmtDec(1234.5)).toBe("1.234,5");
    expect(fmtDec(0.96)).toBe("1");
  });

  it("nunca devuelve NaN/undefined/Infinity: devuelve null", () => {
    for (const bad of [NaN, Infinity, -Infinity, -1, undefined, null, "12", {}, []]) {
      expect(fmtInt(bad)).toBeNull();
      expect(fmtDec(bad)).toBeNull();
      expect(fmtGain(bad)).toBeNull();
    }
  });

  it("subidas con signo y nunca +0", () => {
    expect(fmtGain(22.5)).toBe("+22,5");
    expect(fmtGain(18)).toBe("+18");
    expect(fmtGain(0)).toBeNull();
    expect(fmtGain(0.01)).toBeNull();
  });

  it("horas en formato AM/PM", () => {
    expect(fmtTime("07:40")).toBe("7:40 AM");
    expect(fmtTime("12:05")).toBe("12:05 PM");
    expect(fmtTime("19:30")).toBe("7:30 PM");
    expect(fmtTime("00:10")).toBe("12:10 AM");
    expect(fmtTime("25:00")).toBeNull();
    expect(fmtTime("abc")).toBeNull();
  });

  it("meses y fechas cortas", () => {
    expect(fmtMonth(8)).toBe("AGOSTO");
    expect(fmtMonth(0)).toBeNull();
    expect(fmtMonth(13)).toBeNull();
    expect(fmtShortDate("2026-05-14")).toBe("JUE 14 MAY");
    expect(fmtShortDate("no")).toBeNull();
  });

  it("textos de la base: espacios, largo y mayúsculas", () => {
    expect(fmtName("  juli   ")).toBe("JULI");
    expect(fmtName("Fernando  Federico Darío")).toBe("FERNANDO");
    expect(fmtName("   ")).toBe("");
    expect(fmtLabel("Remo   unilateral con mancuerna")).toBe("REMO UNILATERAL CON MANCUERNA");
    expect(fmtLabel("x".repeat(100), 20)).toHaveLength(20);
    expect(fmtLabel(undefined)).toBe("");
  });
});
