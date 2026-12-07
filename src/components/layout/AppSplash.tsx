/**
 * Splash de Stability (logo + barra fina), igual al splash estático de la PWA.
 * Lo usan RequireAuth mientras rehidrata la sesión y el Wrapped mientras
 * decide si abrirse, para que la carga se vea como una sola pantalla.
 */
export function AppSplash({ overlay = false }: { overlay?: boolean }) {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full"
      style={{ background: "#ffffff", ...(overlay ? { position: "fixed", inset: 0, zIndex: 200 } : null) }}
    >
      {/* Logo — mismo asset que genera el splash estático de iOS */}
      <img
        src="/logo-nuevo-sinfondo.svg"
        width={209}
        height={213}
        alt="Stability"
        style={{ width: "55vw", maxWidth: 280, height: "auto" }}
      />

      {/* Indicador de carga sutil — barra fina en la parte inferior */}
      <div
        style={{
          position: "fixed",
          bottom: 48,
          left: "50%",
          transform: "translateX(-50%)",
          width: 80,
          height: 2,
          background: "rgba(0,0,0,0.08)",
          borderRadius: 99,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: "40%",
            background: "rgba(0,0,0,0.2)",
            borderRadius: 99,
            animation: "splashBar 1.6s ease-in-out infinite",
          }}
        />
      </div>

      <style>{`
        @keyframes splashBar {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(250%); }
        }
      `}</style>
    </div>
  );
}
