import { describe, expect, it } from "vitest";
import { getFolderStats } from "./planFolderStats";

const folders = [
  { id: "juan", parent_id: null },
  { id: "alumno", parent_id: "juan" },
  { id: "otro", parent_id: "juan" },
  { id: "2026", parent_id: "alumno" },
  { id: "vacia", parent_id: null },
];

describe("getFolderStats", () => {
  it("suma los planes de todos los niveles y cuenta solo las subcarpetas directas", () => {
    const stats = getFolderStats(folders, [
      { folder_id: "juan" },
      { folder_id: "alumno" },
      { folder_id: "2026" },
      { folder_id: "2026" },
      { folder_id: null },
    ]);
    expect(stats.get("juan")).toEqual({ subfolderCount: 2, planCount: 4 });
    expect(stats.get("alumno")).toEqual({ subfolderCount: 1, planCount: 3 });
    expect(stats.get("2026")).toEqual({ subfolderCount: 0, planCount: 2 });
    expect(stats.get("vacia")).toEqual({ subfolderCount: 0, planCount: 0 });
  });

  it("ignora planes de carpetas que no existen", () => {
    const stats = getFolderStats(folders, [{ folder_id: "borrada" }]);
    expect([...stats.values()].every((s) => s.planCount === 0)).toBe(true);
  });

  it("no se cuelga si hay un ciclo entre carpetas", () => {
    const stats = getFolderStats(
      [{ id: "a", parent_id: "b" }, { id: "b", parent_id: "a" }],
      [{ folder_id: "a" }],
    );
    expect(stats.get("a")?.planCount).toBe(1);
    expect(stats.get("b")?.planCount).toBe(1);
  });
});
