import { C, Chip, Frame, ShareIcon, Tape, type SlideProps } from "../parts";
import { FitText } from "../FitText";
import { ARCHETYPE_COPY, BAND_COPY, challenge2027, TRAIT_LABEL } from "../../copy";
import { fmtDec, fmtGain, fmtInt, fmtLabel, fmtName, fmtTime, plural } from "../../format";

/* 11 · Ánimo (2 versiones) ------------------------------------------------- */
export function Slide11({ d, mode, height }: SlideProps) {
  const m = d.mood!;
  const bajon = m.variant === "bajon";
  const topLabel = bajon ? "LLEGASTE BAJÓN" : "VINISTE A ENTRENAR";
  const topNum = bajon ? m.sadArrivals : d.sessions.total;
  const topLine = bajon ? `${plural(m.sadArrivals, "VEZ", "VECES")} CON CARA DE LUNES` : plural(d.sessions.total, "VEZ EN EL AÑO", "VECES EN EL AÑO");
  const botLabel = bajon ? "TE FUISTE ENCENDIDO" : "TE FUISTE EXCELENTE";
  const botNum = bajon ? m.leftHighAfterSad : m.excellentFinishes;
  const of = bajon ? m.sadArrivals : d.sessions.total;
  const perfect = botNum >= of;

  return (
    <Frame bg={C.navy} dots="none" mode={mode} height={height} label="Tu ánimo">
      <div style={{ position: "absolute", left: 24, right: 24, top: 84, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <Chip outline={C.slate}>{topLabel}</Chip>
          <div className="w-rise d1" style={{ marginTop: 10 }}>
            <FitText className="wr-anton" max={120} min={64} lh={0.9} style={{ color: C.slate }}>{fmtInt(topNum)}</FitText>
          </div>
          <div className="w-rise d2 wr-anton wr-clamp1" style={{ fontSize: 26, lineHeight: 1.05, color: C.slate, marginTop: 4 }}>{topLine}</div>
        </div>
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={C.slate} strokeWidth="3" strokeLinecap="round" style={{ marginTop: 34, flexShrink: 0 }} aria-hidden="true">
          {bajon ? (
            <>
              <circle cx="32" cy="32" r="24" />
              <path d="M22 44c3-4 6-5 10-5s7 1 10 5" />
              <path d="M23 27h6M35 27h6" />
            </>
          ) : (
            <>
              <circle cx="32" cy="32" r="24" />
              <path d="M22 40c3 3 6 4 10 4s7-1 10-4" />
              <path d="M24 27h4M36 27h4" />
            </>
          )}
        </svg>
      </div>
      <Tape text="Y TE FUISTE ASÍ ↓" top="44%" rotate={-5} bg="#fff" color={C.ink} z={5} />
      <div className="w-wipe" style={{ position: "absolute", left: 0, right: 0, top: "47%", bottom: 0, background: C.red, zIndex: 4 }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(170deg,rgba(0,0,0,0) 40%,rgba(10,14,26,.5) 100%)" }} />
        <div style={{ position: "relative", padding: "52px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Chip bg={C.ink}>{botLabel}</Chip>
            <div className="w-slam d6" style={{ transformOrigin: "left", marginTop: 10 }}>
              <FitText className="wr-anton" max={150} min={72} lh={0.9} style={{ letterSpacing: "-.03em", textShadow: `6px 6px 0 ${C.ink}`, paddingRight: 8, paddingBottom: 8 }}>
                {fmtInt(botNum)}
              </FitText>
            </div>
            <div className="wr-anton wr-clamp1" style={{ fontSize: 30, lineHeight: 1.05 }}>
              DE {fmtInt(of)}.{perfect && <span style={{ color: C.ink }}> INVICTO.</span>}
            </div>
          </div>
          <div className="w-pulse" style={{ width: 76, height: 76, borderRadius: "50%", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 40, flexShrink: 0 }}>
            <svg width="42" height="42" viewBox="0 0 64 64" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M32 6c4 10 15 16 15 30a15 15 0 0 1-30 0c0-8 4-12 7-16 1 6 4 9 7 9-2-8 0-16 1-23z" />
              <path d="M32 46a5 5 0 0 1-5-5c0-3 3-5 5-8 2 3 5 5 5 8a5 5 0 0 1-5 5z" fill={C.red} />
            </svg>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 12 · Personalidad -------------------------------------------------------- */
const BAR_COLORS = [C.red, "#fff", C.blue];

export function Slide12({ d, mode, height }: SlideProps) {
  const p = d.personality!;
  const copy = ARCHETYPE_COPY[p.archetype];
  const band = d.schedule?.band;
  const traits = [...p.traits]
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((t) => ({
      label: t.key === "horario" ? (band ? BAND_COPY[band].trait : "HORARIO") : TRAIT_LABEL[t.key],
      score: t.score,
    }));
  const bg = `${copy.line2} `.repeat(4);

  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Tu personalidad" className="w-shake">
      <div className="w-flash" style={{ position: "absolute", inset: 0, background: C.red, zIndex: 6 }} />
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: "18%", display: "flex", flexDirection: "column", whiteSpace: "nowrap", overflow: "hidden", fontSize: 96, lineHeight: 0.95, color: "transparent", WebkitTextStroke: "1.5px rgba(255,255,255,.1)" }} className="wr-anton">
        <div><div className="w-tape">{bg}{bg}</div></div>
        <div><div className="w-tape-rev">{bg}{bg}</div></div>
        <div><div className="w-tape">{bg}{bg}</div></div>
      </div>
      <div style={{ position: "absolute", left: 24, right: 24, top: 88, zIndex: 4 }}>
        <Chip>TU PERSONALIDAD STABILITY</Chip>
        <div className="w-rise d3 wr-anton" style={{ fontSize: 30, lineHeight: 1, marginTop: 26, color: C.slate }}>SOS…</div>
        <div className="w-slam d4" style={{ marginTop: 4, transformOrigin: "left" }}>
          <FitText className="wr-anton" max={64} min={36} lh={0.95}>{copy.line1}</FitText>
        </div>
        <div className="w-slam d5" style={{ transformOrigin: "left" }}>
          <FitText className="wr-anton" max={72} min={40} lh={0.95} style={{ color: C.red, textShadow: "5px 5px 0 #fff", paddingRight: 6, paddingBottom: 6 }}>
            {copy.line2}
          </FitText>
        </div>
        <p className="w-rise d7" style={{ margin: "14px 0 0", fontSize: 15, lineHeight: 1.45, color: C.soft }}>
          {copy.sentence} <b style={{ color: "#fff" }}>{copy.punch}</b>
        </p>
      </div>
      {traits.length > 0 && (
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 92, zIndex: 4, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".16em", color: C.slate }}>LO QUE TE DEFINE</div>
          {traits.map((t, i) => (
            <div key={t.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, letterSpacing: ".12em" }}>
                <span>{t.label}</span>
                <span className="wr-anton" style={{ fontSize: 16 }}>{fmtInt(t.score)}</span>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,.12)", borderRadius: 3, marginTop: 6, overflow: "hidden" }}>
                <div className={`w-growX d${6 + i}`} style={{ width: `${t.score}%`, height: "100%", background: BAR_COLORS[i] }} />
              </div>
            </div>
          ))}
        </div>
      )}
      <div style={{ position: "absolute", left: -70, right: -70, bottom: 28, transform: "rotate(-4deg)", background: C.red, padding: "9px 0", overflow: "hidden", whiteSpace: "nowrap", zIndex: 4 }} aria-hidden="true">
        <div className="w-tape wr-anton" style={{ fontSize: 20, letterSpacing: ".06em" }}>
          {`${copy.punch.toUpperCase()} ✕ `.repeat(8)}
          {`${copy.punch.toUpperCase()} ✕ `.repeat(8)}
        </div>
      </div>
    </Frame>
  );
}

/* 13 · Resumen para compartir --------------------------------------------- */
type Cell = { label: string; value: string; accent?: boolean; small?: boolean };

function summaryCells(d: SlideProps["d"]): Cell[] {
  const cells: (Cell | null)[] = [];
  const hours = d.volume && d.volume.hours > 0 ? fmtInt(d.volume.hours) : null;
  cells.push(hours ? { label: "HORAS", value: hours } : null);
  cells.push(
    d.streak
      ? { label: "RACHA", value: `${fmtInt(d.streak.weeks)} SEM.` }
      : d.sessions.activeWeeks > 0
        ? { label: "SEMANAS ACTIVAS", value: fmtInt(d.sessions.activeWeeks)! }
        : null,
  );
  cells.push(d.topExercises[0] ? { label: "EJERCICIO #1", value: fmtLabel(d.topExercises[0].name, 40), small: true } : null);
  const gain = d.beforeAfter ? fmtGain(d.beforeAfter.lastKg - d.beforeAfter.firstKg) : null;
  cells.push(
    gain
      ? { label: "MAYOR SALTO", value: `${gain} KG`, accent: true }
      : d.records[0]
        ? { label: "MEJOR RM", value: `${fmtDec(d.records[0].rmKg)} KG`, accent: true }
        : null,
  );
  // Relleno si falta alguno.
  const extras: (Cell | null)[] = [
    d.sessions.perWeek > 0 ? { label: "POR SEMANA", value: fmtDec(d.sessions.perWeek)! } : null,
    d.volume && d.volume.minutesPerSession > 0 ? { label: "MIN. POR SESIÓN", value: fmtInt(d.volume.minutesPerSession)! } : null,
    d.effort?.avgRpe ? { label: "RPE PROMEDIO", value: fmtDec(d.effort.avgRpe)! } : null,
  ];
  const out = cells.filter((c): c is Cell => c !== null);
  for (const e of extras) {
    if (out.length >= 4) break;
    if (e) out.push(e);
  }
  return out.slice(0, out.length >= 4 ? 4 : 2);
}

export function Slide13({ d, mode, height, onShare, onReplay }: SlideProps) {
  const name = fmtName(d.firstName);
  const cells = summaryCells(d);
  const arch = d.personality ? ARCHETYPE_COPY[d.personality.archetype].label : null;
  const time = d.schedule ? fmtTime(d.schedule.typicalTime) : null;
  const goal = challenge2027(d.sessions.total);
  const line = "1px solid rgba(255,255,255,.12)";

  return (
    <Frame bg={C.navy} mode={mode} height={height} label="Tu resumen">
      <div style={{ position: "absolute", inset: 0, padding: mode === "share" ? "70px 0 40px" : "70px 0 28px", display: "flex", flexDirection: "column", zIndex: 4 }}>
        {mode === "share" && <div style={{ flex: 1 }} />}
        <div className="w-pop d1" style={{ margin: "0 20px", background: C.ink, borderRadius: 10, overflow: "hidden", boxShadow: `8px 8px 0 ${C.red}`, transform: "rotate(-1.5deg)" }}>
          <div className="w-shine" style={{ background: C.red, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <FitText className="wr-anton" max={26} min={16} lines={2} lh={1.05}>{name ? `${name} · 2026` : "MI 2026"}</FitText>
            </div>
            <img src="/logo-nuevo-sinfondo.svg" alt="" width={34} height={34} decoding="async" style={{ width: 34, height: 34, borderRadius: "50%", background: "#fff", padding: 3, flexShrink: 0 }} />
          </div>
          <div style={{ padding: "14px 16px 4px" }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".16em", color: C.slate }}>ENTRENAMIENTOS</div>
            <FitText className="wr-anton" max={96} min={56} lh={0.95} style={{ letterSpacing: "-.03em", textShadow: `5px 5px 0 ${C.red}`, paddingRight: 6, paddingBottom: 6 }}>
              {fmtInt(d.sessions.total)}
            </FitText>
          </div>
          {cells.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", borderTop: line }}>
              {cells.map((c, i) => (
                <div key={c.label} style={{ padding: "10px 16px", minWidth: 0, borderRight: i % 2 === 0 ? line : undefined, borderBottom: i < cells.length - 2 ? line : undefined }}>
                  <div className="wr-clamp1" style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".14em", color: C.slate }}>{c.label}</div>
                  {c.small ? (
                    <div className="wr-anton wr-clamp2" style={{ fontSize: 17, lineHeight: 1.12, minHeight: 38 }}>{c.value}</div>
                  ) : (
                    <FitText className="wr-anton" max={26} min={16} lh={1.45} style={{ color: c.accent ? C.red : undefined }}>{c.value}</FitText>
                  )}
                </div>
              ))}
            </div>
          )}
          {(arch || time) && (
            <div style={{ background: "#fff", color: C.ink, padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {arch && <FitText className="wr-anton" max={20} min={13} lh={1.2}>{arch}</FitText>}
              </div>
              {time && <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".12em", color: C.red, whiteSpace: "nowrap" }}>{time}</span>}
            </div>
          )}
        </div>
        <div style={{ flex: mode === "share" ? "0 0 36px" : 1, minHeight: 12 }} />
        <div style={{ margin: "0 20px", display: "flex", flexDirection: "column", gap: 10 }}>
          {d.lowActivity ? (
            <div className="w-rise d5 wr-anton" style={{ fontSize: 26, lineHeight: 1.05, textAlign: "center" }}>
              TU RETO <span style={{ color: C.red }}>2027</span>:
              <br />
              {fmtInt(goal)} ENTRENAMIENTOS.
            </div>
          ) : (
            <div className="w-rise d5 wr-anton" style={{ fontSize: 30, lineHeight: 1, textAlign: "center" }}>
              NOS VEMOS EN <span style={{ color: C.red }}>2027</span>.
            </div>
          )}
          {mode === "play" && (
            <>
              <button type="button" data-wr-action="share" onClick={onShare} className="wr-btn w-rise d6 w-shine" style={{ height: 52, borderRadius: 4, background: C.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontSize: 13, fontWeight: 800, letterSpacing: ".14em" }}>
                <ShareIcon />
                COMPARTIR EN HISTORIAS
              </button>
              <button type="button" data-wr-action="replay" onClick={onReplay} className="wr-btn w-rise d7" style={{ height: 44, borderRadius: 4, border: "1.5px solid rgba(255,255,255,.35)", background: "transparent", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".14em" }}>
                VOLVER A VER
              </button>
            </>
          )}
        </div>
        {mode === "share" && <div style={{ flex: 1 }} />}
      </div>
    </Frame>
  );
}
