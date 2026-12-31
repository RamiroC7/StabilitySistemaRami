/**
 * Evita que se apague la pantalla hasta llamar a la función que devuelve. El
 * teléfono suelta el permiso al salir de la app, así que se vuelve a pedir al
 * volver. Si no lo soporta o lo niega, no pasa nada: el reloj va por la hora real.
 */
export function keepScreenOn(): () => void {
  let lock: { release: () => Promise<void> } | null = null;
  let isActive = true;

  async function acquire(): Promise<void> {
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
    try {
      const acquired = await navigator.wakeLock.request("screen");
      if (isActive) lock = acquired;
      else await acquired.release();
    } catch {
      // Batería baja o permiso negado.
    }
  }
  const onVisibilityChange = (): void => void acquire();

  void acquire();
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    isActive = false;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    void lock?.release().catch(() => {});
  };
}
