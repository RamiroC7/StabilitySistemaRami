export interface FolderStats {
  /** Subcarpetas directas: las que se ven al abrir la carpeta. */
  subfolderCount: number;
  /** Planes de la carpeta más los de todas sus subcarpetas, a cualquier nivel. */
  planCount: number;
}

// Vive acá y no en RoutineList porque check:icons toma cualquier literal de los
// archivos con iconos como nombre de icono.
export function subfolderLabel(count: number): string {
  return `${count} ${count === 1 ? "carpeta" : "carpetas"}`;
}

export function getFolderStats(
  folders: { id: string; parent_id: string | null }[],
  plans: { folder_id: string | null }[],
): Map<string, FolderStats> {
  const parentOf = new Map(folders.map((f) => [f.id, f.parent_id]));
  const stats = new Map<string, FolderStats>(
    folders.map((f) => [f.id, { subfolderCount: 0, planCount: 0 }]),
  );

  for (const { parent_id } of folders) {
    const parent = parent_id ? stats.get(parent_id) : undefined;
    if (parent) parent.subfolderCount++;
  }

  for (const { folder_id } of plans) {
    // Suma el plan a su carpeta y a todas las que la contienen. `visited` evita
    // un bucle infinito si los datos llegaran a tener un ciclo.
    const visited = new Set<string>();
    let id = folder_id;
    while (id && !visited.has(id)) {
      visited.add(id);
      const folder = stats.get(id);
      if (folder) folder.planCount++;
      id = parentOf.get(id) ?? null;
    }
  }

  return stats;
}
