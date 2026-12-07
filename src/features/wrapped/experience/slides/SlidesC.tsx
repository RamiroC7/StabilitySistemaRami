import { C, Chip, Frame, type SlideProps } from "../parts";
import { FitText } from "../FitText";
import { comebackLine } from "../../copy";
import { fmtDec, fmtGain, fmtInt, fmtLabel, fmtShortDate, monthNameOf } from "../../format";

const stack = (pad = "88px 24px 34px") =>
  ({ position: "absolute", inset: 0, padding: pad, display: "flex", flexDirection: "column", zIndex: 4 }) as const;

/* 08 · Antes / después ---------------------------------------------------- */
export function Slide08({ d, mode, height }: SlideProps) {
  const b = d.beforeAfter!;
  const m1 = monthNameOf(b.firstDate);
  const m2 = monthNameOf(b.lastDate);
  const sameMonth = !m1 || !m2 || m1 === m2;
  const label1 = sameMonth ? "PRIMER REGISTRO" : m1!.toUpperCase();
  const label2 = sameMonth ? "ÚLTIMO REGISTRO" : m2!.toUpperCase();
  const gain = fmtGain(b.lastKg - b.firstKg);
  const name = fmtLabel(b.name);

  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Antes y después">
      <div className="w-rise" style={{ position: "absolute", left: 24, right: 24, top: 94 }}>
        <Chip outline={C.slate}>{label1}</Chip>
        <FitText className="wr-anton" max={110} min={60} lh={0.95} style={{ marginTop: 12, color: C.slate }}>
          {fmtDec(b.firstKg)}
          <span style={{ fontSize: "0.4em" }}> KG</span>
        </FitText>
      </div>
      <div className="w-wipe" style={{ position: "absolute", inset: 0, background: C.red, zIndex: 3 }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg,transparent 40%,rgba(10,14,26,.5))" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: "42%", bottom: 0, background: C.ink, clipPath: "polygon(0 18%,100% 0,100% 100%,0 100%)" }} />
        <div className="w-dots" style={{ position: "absolute", left: 0, right: 0, top: "42%", bottom: 0, clipPath: "polygon(0 18%,100% 0,100% 100%,0 100%)" }} />
        <div style={{ position: "absolute", left: 24, right: 24, top: 94 }}>
          <Chip bg={C.ink}>{label2}</Chip>
          <FitText className="wr-anton" max={126} min={64} lh={0.95} style={{ marginTop: 12 }}>
            {fmtDec(b.lastKg)}
            <span style={{ fontSize: "0.38em" }}> KG</span>
          </FitText>
        </div>
        <div style={{ position: "absolute", left: 24, right: 24, top: "57%" }}>
          <div className="wr-clamp2" style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".18em", color: C.red, lineHeight: 1.35 }}>
            TU MAYOR SALTO · {name}
          </div>
          {gain && (
            <div className="w-slam" style={{ animationDelay: "1.35s", transformOrigin: "left center" }}>
              <div className="w-beat" style={{ transformOrigin: "left center", marginTop: 6 }}>
                <FitText className="wr-anton" max={140} min={70} lh={0.9} style={{ letterSpacing: "-.03em", textShadow: `6px 6px 0 ${C.red}`, paddingRight: 8, paddingBottom: 8 }}>
                  {gain}
                </FitText>
              </div>
            </div>
          )}
          <div className="w-rise" style={{ animationDelay: "1.7s", fontSize: 15, lineHeight: 1.45, color: C.soft, marginTop: 10 }}>
            {sameMonth ? "Kilos que antes no existían." : `Kilos que en ${m1} no existían.`} <b style={{ color: "#fff" }}>Ahora son tuyos.</b>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 09 · Récords ------------------------------------------------------------ */
export function Slide09({ d, mode, height }: SlideProps) {
  const recs = d.records;
  const anyDelta = recs.some((r) => fmtGain(r.deltaKg) !== null);
  const compact = height < 700 && recs.length >= 4;
  return (
    <Frame bg={C.cream} dark dots="dark" mode={mode} height={height} label="Récords personales">
      <div style={stack("88px 16px 30px")}>
        <div style={{ padding: "0 8px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <Chip>{recs.length === 1 ? "RÉCORD PERSONAL" : "RÉCORDS PERSONALES"}</Chip>
            <div className="w-rise d1 wr-anton" style={{ fontSize: 40, lineHeight: 0.92, marginTop: 14, whiteSpace: "nowrap" }}>
              TU MEJOR
              <br />
              VERSIÓN, <span style={{ color: C.red }}>EN KG</span>
            </div>
          </div>
          <div className="w-pop d2" style={{ width: 64, height: 64, borderRadius: "50%", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 30 }}>
            <svg className="w-float" width="34" height="34" viewBox="0 0 64 64" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6h24l-6 18H26z" />
              <circle cx="32" cy="40" r="16" />
              <path d="M32 32l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" fill={C.red} stroke={C.red} strokeWidth="1.5" />
            </svg>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 8 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: compact ? 6 : 8 }}>
          {recs.map((r, i) => {
            const first = i === 0;
            const delta = fmtGain(r.deltaKg);
            return (
              <div
                key={i}
                className={`w-inR d${i + 2}${first ? " w-shine" : ""}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: first ? (compact ? "12px 18px" : "16px 18px") : compact ? "8px 18px" : "12px 18px",
                  background: first ? C.ink : "#fff",
                  color: first ? "#fff" : C.ink,
                  borderRadius: 6,
                  border: first ? 0 : `1.5px solid ${C.ink}`,
                  boxShadow: first ? `5px 5px 0 ${C.red}` : undefined,
                  marginRight: first ? 5 : 0,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="wr-clamp1" style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".16em", color: first ? C.slate : C.muted }}>
                    {fmtLabel(r.name)}
                    {first ? " · RM ESTIMADO" : ""}
                  </div>
                  <FitText className="wr-anton" max={first ? 54 : compact ? 32 : 38} min={24} lh={1}>
                    {fmtDec(r.rmKg)}
                    <span style={{ fontSize: "0.45em" }}> KG</span>
                  </FitText>
                </div>
                {delta && (
                  <div className="wr-anton" style={{ fontSize: first ? 26 : 22, color: C.red, whiteSpace: "nowrap" }}>
                    ▲ {delta.slice(1)}
                  </div>
                )}
              </div>
            );
          })}
          {anyDelta && (
            <div style={{ fontSize: 11, color: C.muted, textAlign: "center", marginTop: 4 }}>
              ▲ kilos ganados desde tu primer registro del año
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* 10 · Esfuerzo ------------------------------------------------------------ */
export function Slide10({ d, mode, height }: SlideProps) {
  const e = d.effort!;
  const h = e.hardest;
  const [l1, l2] = comebackLine(h.daysUntilNext);
  const date = fmtShortDate(h.date);
  const dayName = h.dayName ? fmtLabel(h.dayName, 28) : null;
  const avg = fmtDec(e.avgRpe);
  const ecgH = height < 700 ? 96 : 120;
  const chip = { border: "1.5px solid rgba(255,255,255,.3)", padding: "5px 9px", borderRadius: 3, fontSize: 11, fontWeight: 800, letterSpacing: ".12em", whiteSpace: "nowrap" } as const;

  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Tu sesión más dura">
      <div style={stack("88px 0 30px")}>
        <div style={{ padding: "0 24px" }}>
          <Chip>TU SESIÓN MÁS DURA</Chip>
          <div className="w-rise d1 wr-anton" style={{ fontSize: 46, lineHeight: 0.92, marginTop: 14 }}>
            EL DÍA QUE
            <br />
            LO DISTE <span style={{ color: C.red }}>TODO</span>
          </div>
          <div className="w-rise d2" style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap" }}>
            {date && <span style={chip}>{date}</span>}
            {dayName && <span className="wr-clamp1" style={{ ...chip, maxWidth: 170 }}>{dayName}</span>}
            {h.durationMin > 0 && <span style={chip}>{fmtInt(h.durationMin)} MIN</span>}
          </div>
        </div>
        <div
          style={{
            position: "relative",
            marginTop: 20,
            height: ecgH,
            flexShrink: 0,
            backgroundImage: "linear-gradient(rgba(214,47,47,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(214,47,47,.12) 1px,transparent 1px)",
            backgroundSize: "20px 20px",
            borderTop: "1px solid rgba(214,47,47,.35)",
            borderBottom: "1px solid rgba(214,47,47,.35)",
          }}
        >
          <svg viewBox="0 0 360 120" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden="true">
            <polyline className="w-draw" points="0,70 40,70 52,62 62,70 92,70 102,18 114,110 126,52 136,70 176,70 188,60 198,70 226,70 236,8 250,116 262,44 272,70 312,70 322,62 332,70 360,70" fill="none" stroke={C.red} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="w-blink" style={{ position: "absolute", right: 14, top: 10, fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: C.red }}>● AL LÍMITE</div>
        </div>
        <div style={{ padding: "18px 24px 0", display: "flex", alignItems: "flex-end", gap: 12 }}>
          <div className="w-slam wr-anton" style={{ fontSize: 150, lineHeight: 0.85, letterSpacing: "-.04em", textShadow: `6px 6px 0 ${C.red}`, transformOrigin: "left bottom" }}>
            <span className="w-beat" style={{ display: "inline-block", transformOrigin: "center bottom" }}>{fmtInt(h.rpe)}</span>
          </div>
          <div style={{ paddingBottom: 12 }}>
            <div className="wr-anton" style={{ fontSize: 34, lineHeight: 1, color: C.slate }}>/10</div>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: C.slate, marginTop: 4 }}>
              ESFUERZO
              <br />
              PERCIBIDO
            </div>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 10 }} />
        <div style={{ margin: "0 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,.14)", paddingTop: 14 }}>
          <span style={{ fontSize: 13, lineHeight: 1.4, color: C.soft }}>
            {l1}
            <br />
            <b style={{ color: "#fff" }}>{l2}</b>
          </span>
          {avg && (
            <div style={{ textAlign: "right" }}>
              <div className="wr-anton" style={{ fontSize: 26, lineHeight: 1 }}>{avg}</div>
              <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".12em", color: C.slate }}>RPE PROMEDIO</div>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}
