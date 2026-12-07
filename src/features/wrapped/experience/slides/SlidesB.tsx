import { BandIconSvg, C, Chip, Frame, Tape, type SlideProps } from "../parts";
import { FitText } from "../FitText";
import { BAND_COPY } from "../../copy";
import { fmtInt, fmtLabel, fmtTime, monthNameOf, plural, WEEKDAYS_INITIALS, WEEKDAYS_PLURAL } from "../../format";

const stack = (pad = "88px 24px 34px") =>
  ({ position: "absolute", inset: 0, padding: pad, display: "flex", flexDirection: "column", zIndex: 4 }) as const;

/* 05 · Racha -------------------------------------------------------------- */
export function Slide05({ d, mode, height }: SlideProps) {
  const s = d.streak!;
  const from = monthNameOf(s.fromWeek);
  // toWeek es el lunes de la última semana: el mes se toma del domingo.
  const toSunday = new Date(`${s.toWeek}T12:00:00Z`);
  toSunday.setUTCDate(toSunday.getUTCDate() + 6);
  const to = monthNameOf(toSunday.toISOString().slice(0, 10));
  const span = from && to ? (from === to ? `Todo ${from}` : `De ${from} a ${to}`) : "Semana tras semana";

  // Celdas en racha: semanas entre fromWeek y toWeek dentro de la grilla.
  const gridStart = new Date(Date.UTC(2026, 1, 23)); // lunes de la semana del 1/3/2026
  const idx = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - gridStart.getTime()) / (7 * 86400000));
  const a = idx(s.fromWeek);
  const b = idx(s.toWeek);
  const cols = 11;

  return (
    <Frame bg={C.ink} mode={mode} height={height} label="Racha">
      <Tape text="CONSTANCIA > MOTIVACIÓN ·" top="64%" rotate={-6} bg="#fff" color={C.ink} size={18} />
      <div style={stack()}>
        <Chip>TU RACHA MÁS LARGA</Chip>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 10 }}>
          <div className="w-slam" style={{ transformOrigin: "left bottom", flex: "0 1 auto", minWidth: 0, maxWidth: 200 }}>
            <FitText className="wr-anton" max={190} min={100} lh={0.95} style={{ letterSpacing: "-.05em", textShadow: `8px 8px 0 ${C.red}`, paddingRight: 10, paddingBottom: 8 }}>
              {fmtInt(s.weeks)}
            </FitText>
          </div>
          <div className="w-rise d5 wr-anton" style={{ fontSize: 34, lineHeight: 0.92, paddingBottom: 20, flexShrink: 0 }}>
            SEMANAS
            <br />
            SEGUIDAS
          </div>
        </div>
        <p className="w-rise d6" style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.45, color: C.soft }}>
          {span}, <b style={{ color: "#fff" }}>ni una semana sin entrenar</b>. Ni con lluvia, ni con feriados.
        </p>
        <div style={{ flex: 1 }} />
        <div style={{ position: "relative", zIndex: 5 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: C.slate, marginBottom: 8 }}>
            <span>TUS SEMANAS DESDE MARZO</span>
            <span style={{ color: C.red }}>■ RACHA</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gap: 4 }}>
            {s.weekGrid.map((on, i) => {
              const inStreak = i >= a && i <= b;
              return (
                <div
                  key={i}
                  className={i === b ? "w-blink" : undefined}
                  style={{
                    aspectRatio: "1",
                    borderRadius: 2,
                    background: inStreak ? C.red : on ? "rgba(255,255,255,.42)" : "rgba(255,255,255,.08)",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 06 · Horario (4 versiones) ---------------------------------------------- */
export function Slide06({ d, mode, height }: SlideProps) {
  const s = d.schedule!;
  const copy = BAND_COPY[s.band];
  const time = fmtTime(s.typicalTime);
  const day = WEEKDAYS_PLURAL[s.favDay - 1];
  const maxDay = Math.max(1, ...s.byWeekday);
  const [pre, pct, post] = copy.sentence(String(s.bandPct));

  return (
    <Frame bg={C.cream} dark dots="dark" mode={mode} height={height} label="Horario">
      <div style={stack()}>
        <div>
          <Chip bg={C.ink} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <BandIconSvg icon={copy.icon} />
            {copy.chip}
          </Chip>
        </div>
        <div className="w-rise d1 wr-anton" style={{ fontSize: 54, lineHeight: 0.92, marginTop: 18 }}>
          {copy.lead[0]}
          <br />
          {copy.lead[1]}
        </div>
        {time && (
          <div>
            <div className="w-slam w-shine" style={{ display: "inline-block", maxWidth: "calc(100% - 6px)", background: C.red, color: "#fff", padding: "0 12px", margin: "8px 0 6px", transformOrigin: "left", boxShadow: `6px 6px 0 ${C.ink}` }}>
              <FitText className="wr-anton" max={84} min={48} lh={1} style={{ letterSpacing: "-.02em" }}>
                {time}
              </FitText>
            </div>
          </div>
        )}
        <div className="w-rise d5">
          <FitText className="wr-anton" max={54} min={34} lh={0.92}>{day}.</FitText>
        </div>
        {s.bandPct > 0 && (
          <p className="w-rise d6" style={{ margin: "12px 0 0", fontSize: 15, lineHeight: 1.45, color: "#3b4252" }}>
            {pre}
            <b style={{ color: C.ink }}>{pct}</b>
            {post}
          </p>
        )}
        <div style={{ flex: 1, minHeight: 12 }} />
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 96 }}>
          {s.byWeekday.map((n, i) => (
            <div
              key={i}
              className={`w-growY d${Math.min(8, 2 + Math.floor(i / 2))}`}
              style={{ flex: 1, height: `${Math.max(4, Math.round((n / maxDay) * 100))}%`, background: i === s.favDay - 1 ? C.red : C.ink }}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8, fontSize: 11, fontWeight: 800, textAlign: "center" }}>
          {WEEKDAYS_INITIALS.map((x, i) => (
            <span key={x} style={{ flex: 1, color: i === s.favDay - 1 ? C.red : undefined }}>{x}</span>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* 07 · Top ejercicios ------------------------------------------------------ */
const ROW_STYLES = [
  { bg: "#fff", fg: C.ink, num: C.red, count: C.ink, anim: "w-inR d3" },
  { bg: C.ink, fg: "#fff", num: C.blue, count: C.soft, anim: "w-inL d4" },
  { bg: C.blue, fg: "#fff", num: "#fff", count: "#fff", anim: "w-inR d5" },
  { bg: C.ink, fg: "#fff", num: C.blue, count: C.soft, anim: "w-inL d6" },
];

export function Slide07({ d, mode, height }: SlideProps) {
  const [top, ...rest] = d.topExercises;
  const n = d.topExercises.length;
  // En pantallas bajas se compacta la banda roja y las filas para que entren.
  const redH = height < 700 ? 168 : 196;
  const rowH = Math.max(44, Math.min(60, Math.floor((height - 252 - redH - 8) / Math.max(1, rest.length))));
  return (
    <Frame bg={C.navy} mode={mode} height={height} label="Top ejercicios">
      <div style={stack("88px 0 0")}>
        <div style={{ padding: "0 24px 20px" }}>
          <Chip bg={C.blue}>{n === 1 ? "TU FAVORITO" : `TU TOP ${n}`}</Chip>
          <div className="w-rise d1 wr-anton" style={{ fontSize: 46, lineHeight: 0.92, marginTop: 14 }}>
            {n === 1 ? "EL QUE MÁS" : "LOS QUE MÁS"}
            <br />
            <span style={{ color: C.red }}>LEVANTASTE</span>
          </div>
        </div>
        <div className="w-inL d2 w-shine" style={{ position: "relative", height: redH, background: C.red, overflow: "hidden", flexShrink: 0 }}>
          <div className="wr-anton w-float" aria-hidden="true" style={{ position: "absolute", right: -10, top: -46, fontSize: 270, lineHeight: 1, color: "rgba(10,14,26,.22)" }}>1</div>
          <div style={{ position: "absolute", left: 24, right: 24, top: 20, fontSize: 11, fontWeight: 800, letterSpacing: ".18em" }} className="wr-clamp1">
            #1 · {fmtInt(top.logs)} {plural(top.logs, "VEZ", "VECES")} REGISTRADO
          </div>
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 20, height: 104, display: "flex", alignItems: "flex-end" }}>
            <FitText className="wr-anton" max={56} min={30} lines={2} lh={0.92} style={{ width: "100%" }}>
              {fmtLabel(top.name)}
            </FitText>
          </div>
        </div>
        {rest.map((e, i) => {
          const st = ROW_STYLES[i];
          return (
            <div key={i} className={st.anim} style={{ display: "flex", alignItems: "center", gap: 14, height: rowH, padding: "0 24px", background: st.bg, color: st.fg, flexShrink: 0 }}>
              <span className="wr-anton" style={{ fontSize: 32, color: st.num, width: 18 }}>{i + 2}</span>
              <span className="wr-anton wr-clamp1" style={{ fontSize: 25, flex: 1 }}>{fmtLabel(e.name)}</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: st.count, whiteSpace: "nowrap" }}>{fmtInt(e.logs)}×</span>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}
