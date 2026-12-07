import { C, Chip, Frame, Tape, type SlideProps } from "../parts";
import { FitText } from "../FitText";
import { fmtDec, fmtInt, fmtMonth, fmtName, plural } from "../../format";

const stack = (pad = "88px 24px 34px") =>
  ({ position: "absolute", inset: 0, padding: pad, display: "flex", flexDirection: "column", zIndex: 4 }) as const;

/* 01 · Intro -------------------------------------------------------------- */
export function Slide01({ d, mode, height }: SlideProps) {
  const name = fmtName(d.firstName);
  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Intro">
      <Tape text="STABILITY WRAPPED 2026 ✕" top="64%" rotate={-11} size={22} />
      <Tape text="EL PROGRESO NO SE IMPROVISA ·" top="74%" rotate={7} bg="#fff" color={C.ink} size={18} reverse />
      <div style={stack("110px 24px 34px")}>
        <div className="w-rise"><Chip>TU AÑO, EN DATOS</Chip></div>
        <div className="w-rise d1" style={{ marginTop: 18 }}>
          <div className="wr-anton" style={{ fontSize: 96, lineHeight: 0.9, letterSpacing: "-.02em" }}>HOLA,</div>
          <FitText className="wr-anton" max={96} min={30} lines={3} lh={0.9} maxH={86} style={{ letterSpacing: "-.02em" }}>
            {name ? `${name}.` : "CAMPEÓN."}
          </FitText>
        </div>
        <div className="w-rise d3 wr-anton" style={{ fontSize: 34, lineHeight: 1, marginTop: 14, color: C.soft }}>
          ESTO ES LO QUE
          <br />
          HICISTE EN <span style={{ color: C.red }}>2026</span>.
        </div>
        <div style={{ flex: 1 }} />
        {mode === "play" && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="w-pulse" style={{ background: "#fff", color: C.ink, padding: "12px 16px", borderRadius: 4, fontSize: 12, fontWeight: 800, letterSpacing: ".14em" }}>
              TOCÁ PARA EMPEZAR →
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.slate, letterSpacing: ".1em" }}>~2 MIN</div>
          </div>
        )}
      </div>
    </Frame>
  );
}

/* 02 · Entrenamientos ----------------------------------------------------- */
export function Slide02({ d, mode, height }: SlideProps) {
  const s = d.sessions;
  const perWeek = fmtDec(s.perWeek);
  const weeks = fmtInt(s.activeWeeks);
  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Entrenamientos" className="w-shake">
      <div className="w-flash" style={{ position: "absolute", inset: 0, background: "#fff", zIndex: 6 }} />
      <Tape text="ENTRENAMIENTOS COMPLETADOS ✕" top="35%" rotate={-12} />
      <div style={stack()}>
        <Chip>ENTRENAMIENTOS</Chip>
        <div className="wr-anton" style={{ fontSize: 34, lineHeight: 1, marginTop: 14 }}>
          {d.lowActivity ? (
            <>ESTE AÑO<br />ARRANCASTE</>
          ) : (
            <>ESTE AÑO<br />VINISTE A ROMPERLA</>
          )}
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", minHeight: 0 }}>
          <div className="w-slam" style={{ width: "100%" }}>
            <FitText
              className="wr-anton"
              max={228}
              min={110}
              lh={1}
              style={{ textAlign: "center", letterSpacing: "-.05em", textShadow: `8px 8px 0 ${C.red},16px 16px 0 rgba(214,47,47,.35)`, paddingRight: 16, paddingBottom: 16 }}
            >
              {fmtInt(s.total)}
            </FitText>
          </div>
        </div>
        <div className="w-rise d6 wr-anton" style={{ fontSize: 64, lineHeight: 0.9, color: C.red }}>
          {plural(s.total, "VEZ.", "VECES.")}
        </div>
        {(perWeek || weeks) && (
          <div className="w-rise d7" style={{ display: "flex", gap: 8, marginTop: 16 }}>
            {perWeek && (
              <StatBox value={perWeek} label="POR SEMANA" />
            )}
            {weeks && s.activeWeeks > 0 && (
              <StatBox value={weeks} label={plural(s.activeWeeks, "SEMANA ACTIVA", "SEMANAS ACTIVAS")} accent />
            )}
          </div>
        )}
      </div>
    </Frame>
  );
}

function StatBox({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div style={{ flex: 1, minWidth: 0, border: "1px solid rgba(255,255,255,.18)", borderRadius: 4, padding: "10px 12px" }}>
      <FitText className="wr-anton" max={26} min={16} lh={1.15} style={{ color: accent ? C.red : undefined }}>
        {value}
      </FitText>
      <div className="wr-clamp1" style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".12em", color: C.slate }}>{label}</div>
    </div>
  );
}

/* 03 · Tiempo y volumen --------------------------------------------------- */
export function Slide03({ d, mode, height }: SlideProps) {
  const v = d.volume!;
  const films = Math.floor(v.hours / 2);
  type Band = { label: string; value: string | null; bg: string; fg: string; num: string; anim: string };
  const candidates: (Band | false)[] = [
    v.sets > 0 && { label: "SERIES HECHAS", value: fmtInt(v.sets), bg: C.red, fg: "#fff", num: "#fff", anim: "w-inL d5 w-shine" },
    v.kgLifted > 0 && { label: "KILOS LEVANTADOS", value: fmtInt(v.kgLifted), bg: "#fff", fg: C.ink, num: C.ink, anim: "w-inR d6" },
    v.minutesPerSession > 0 && { label: "MINUTOS POR SESIÓN", value: fmtInt(v.minutesPerSession), bg: C.ink, fg: "#fff", num: C.blue, anim: "w-inL d7" },
  ];
  const bands = candidates.filter((b): b is Band => b !== false && b.value !== null);

  return (
    <Frame bg={C.navy} mode={mode} height={height} label="Tiempo y volumen">
      <div style={stack("88px 0 34px")}>
        <div style={{ padding: "0 24px" }}>
          <Chip bg={C.blue}>TIEMPO EN EL GIMNASIO</Chip>
          <div className="w-slam" style={{ transformOrigin: "left", marginTop: 16 }}>
            <FitText className="wr-anton" max={150} min={80} lh={0.9} style={{ letterSpacing: "-.04em", textShadow: `6px 6px 0 ${C.red}`, paddingRight: 8, paddingBottom: 8 }}>
              {fmtInt(v.hours)}
            </FitText>
          </div>
          <div className="w-rise d4 wr-anton" style={{ fontSize: 52, lineHeight: 0.9, marginTop: 4 }}>
            {plural(v.hours, "HORA.", "HORAS.")}
          </div>
          <p className="w-rise d5" style={{ margin: "12px 0 0", fontSize: 15, lineHeight: 1.45, color: C.soft }}>
            {films >= 2 ? (
              <>Es como mirar <b style={{ color: "#fff" }}>{fmtInt(films)} películas</b> seguidas. Pero transpirando.</>
            ) : (
              <>Cada minuto cuenta. <b style={{ color: "#fff" }}>Y vos los sumaste.</b></>
            )}
          </p>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {bands.map((b) => (
            <div key={b.label} className={b.anim} style={{ display: "flex", alignItems: "center", gap: 12, height: 68, padding: "0 24px", background: b.bg, color: b.fg }}>
              <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".16em", whiteSpace: "nowrap" }}>{b.label}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <FitText className="wr-anton" max={40} min={22} lh={1.2} style={{ textAlign: "right", color: b.num }}>
                  {b.value}
                </FitText>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* 04 · Tu mes más fuerte -------------------------------------------------- */
export function Slide04({ d, mode, height }: SlideProps) {
  const m = d.bestMonth!;
  // 2026: día de la semana del 1° de cada mes (lunes = 0).
  const firstDow = (new Date(Date.UTC(2026, m.month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(2026, m.month, 0)).getUTCDate();
  const trained = new Set(m.trainedDays);
  const cells: { n: number; on: boolean; delay: string }[] = [];
  let k = 0;
  const rows = Math.ceil((firstDow + daysInMonth) / 7);
  for (let i = 0; i < rows * 7; i++) {
    const n = i - firstDow + 1;
    const valid = n >= 1 && n <= daysInMonth;
    const on = valid && trained.has(n);
    cells.push({ n: valid ? n : 0, on, delay: on ? `${(0.5 + 0.09 * k++).toFixed(2)}s` : "0s" });
  }

  return (
    <Frame bg={C.cream} dark dots="dark" mode={mode} height={height} label="Tu mes más fuerte">
      <div style={stack("88px 0 30px")}>
        <div style={{ padding: "0 24px" }}>
          <Chip bg={C.ink}>TU MES MÁS FUERTE</Chip>
        </div>
        <div style={{ position: "relative", marginTop: 16, height: 120 }}>
          <div style={{ position: "absolute", left: -40, right: -40, top: 22, height: 78, transform: "rotate(-4deg)" }}>
            <div className="w-growX" style={{ height: "100%", background: C.red }} />
          </div>
          <div className="w-slam" style={{ position: "absolute", left: 24, right: 24, top: 0, transformOrigin: "left" }}>
            <FitText className="wr-anton" max={100} min={56} lh={1.1} style={{ letterSpacing: "-.02em", color: "#fff", textShadow: `6px 6px 0 ${C.ink}`, paddingRight: 8 }}>
              {fmtMonth(m.month)}
            </FitText>
          </div>
        </div>
        <div className="w-rise d5" style={{ padding: "14px 24px 0", display: "flex", alignItems: "baseline", gap: 10 }}>
          <span className="wr-anton w-beat" style={{ display: "inline-block", fontSize: 54, lineHeight: 1, color: C.red, transformOrigin: "left bottom" }}>
            {fmtInt(m.days)}
          </span>
          <span className="wr-anton" style={{ fontSize: 24, lineHeight: 1 }}>
            {plural(m.days, "DÍA ENTRENADO.", "DÍAS ENTRENADOS.")}
            <br />
            <span style={{ color: C.muted }}>TU RÉCORD DEL AÑO.</span>
          </span>
        </div>
        <div style={{ flex: 1, minHeight: 12 }} />
        <div style={{ padding: "0 24px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, marginBottom: 6, fontSize: 10, fontWeight: 800, textAlign: "center", color: C.muted }}>
            {["LU", "MA", "MI", "JU", "VI", "SA", "DO"].map((x) => <span key={x}>{x}</span>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: rows > 5 ? 5 : 6 }}>
            {cells.map((c, i) => (
              <div
                key={i}
                className={c.on ? "w-pop" : undefined}
                style={{
                  aspectRatio: "1",
                  borderRadius: 4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 800,
                  background: c.on ? C.red : "transparent",
                  color: c.n === 0 ? "transparent" : c.on ? "#fff" : C.muted,
                  border: c.n === 0 || c.on ? 0 : "1.5px solid rgba(10,14,26,.15)",
                  animationDelay: c.delay,
                }}
              >
                {c.n || ""}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}
