import { useCallback, useEffect, useRef, useState } from "react";
import { getRange, type RangeDay } from "./api";
import { addDays, addMonths, capitalize, dayNumber, longDate, money, monthBounds, monthName, mondayOf, shortDate, todayLabel } from "./format";

type Mode = "week" | "month";

const WEEKDAY_INITIALS = ["L", "M", "M", "J", "V", "S", "D"];

function periodOf(mode: Mode, anchor: string) {
  if (mode === "week") {
    const from = mondayOf(anchor);
    return { from, to: addDays(from, 6) };
  }
  return monthBounds(anchor);
}

function compact(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)} M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(amount >= 10_000 ? 0 : 1).replace(".", ",")} mil`;
  return String(Math.round(amount));
}

export function ChartScreen({ onPickDay }: { onPickDay: (date: string) => void }) {
  const today = todayLabel();
  const [mode, setMode] = useState<Mode>("week");
  const [anchor, setAnchor] = useState(today);
  const [days, setDays] = useState<RangeDay[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const { from, to } = periodOf(mode, anchor);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    getRange(from, to)
      .then((result) => {
        if (id === requestId.current) setDays(result.days);
      })
      .catch(() => {
        if (id === requestId.current) setError("No se pudo cargar. Probá con el botón Actualizar.");
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [from, to]);

  useEffect(() => {
    setSelected(null);
    load();
  }, [load]);

  function move(direction: -1 | 1) {
    setAnchor(mode === "week" ? addDays(from, 7 * direction) : addMonths(from, direction));
  }

  const hasNext = to < today;
  const visible = days ?? [];
  const total = visible.reduce((sum, day) => sum + day.total, 0);
  const count = visible.reduce((sum, day) => sum + day.count, 0);
  const credit = visible.reduce((sum, day) => sum + day.creditCount, 0);
  const max = Math.max(1, ...visible.map((day) => day.total));
  const best = visible.reduce<RangeDay | null>((top, day) => (day.total > (top?.total ?? 0) ? day : top), null);
  const selectedDay = visible.find((day) => day.date === selected) ?? null;

  const title = mode === "week" ? `Del ${dayNumber(from)} al ${shortDate(to)}` : capitalize(monthName(from));

  return (
    <section className="screen">
      <h1 className="screen__title">Resumen</h1>

      <div className="toggle" role="group" aria-label="Ver por">
        <button type="button" className={mode === "week" ? "toggle__item is-active" : "toggle__item"} onClick={() => { setMode("week"); setAnchor(today); }}>
          Semana
        </button>
        <button type="button" className={mode === "month" ? "toggle__item is-active" : "toggle__item"} onClick={() => { setMode("month"); setAnchor(today); }}>
          Mes
        </button>
      </div>

      <header className="datebar">
        <button type="button" className="datebar__arrow" aria-label="Anterior" onClick={() => move(-1)}>
          ‹
        </button>
        <div className="datebar__title">
          <span className="datebar__tag">{mode === "week" ? "Semana" : "Mes"}</span>
          <strong>{title}</strong>
        </div>
        <button type="button" className="datebar__arrow" aria-label="Siguiente" onClick={() => move(1)} disabled={!hasNext}>
          ›
        </button>
      </header>

      {error ? <p className="notice notice--error">{error}</p> : null}

      {days ? (
        <>
          <div className="total-card">
            <span>Vendido {mode === "week" ? "en la semana" : "en el mes"}</span>
            <strong>{money(total)}</strong>
            <small>
              {count} ventas · {credit} fiado
            </small>
          </div>

          <div className={mode === "month" ? "chart chart--month" : "chart"} role="img" aria-label="Ventas por día">
            {visible.map((day, index) => {
              const isFuture = day.date > today;
              const height = day.total > 0 ? Math.max(4, (day.total / max) * 100) : 0;
              const dayNo = dayNumber(day.date);
              const showLabel = mode === "week" || dayNo === 1 || dayNo % 5 === 0;
              return (
                <button
                  key={day.date}
                  type="button"
                  className={`chart__col${day.date === selected ? " is-selected" : ""}${day.date === today ? " is-today" : ""}${isFuture ? " is-future" : ""}`}
                  onClick={() => setSelected(day.date === selected ? null : day.date)}
                  aria-label={`${longDate(day.date)}: ${money(day.total)}`}
                  disabled={isFuture}
                >
                  {mode === "week" ? <span className="chart__value">{day.total > 0 ? compact(day.total) : ""}</span> : null}
                  <span className="chart__bar-area">
                    <span className="chart__bar" style={{ height: `${height}%` }} />
                  </span>
                  <span className="chart__label">
                    {mode === "week" ? (
                      <>
                        {WEEKDAY_INITIALS[index]}
                        <small>{dayNo}</small>
                      </>
                    ) : showLabel ? (
                      dayNo
                    ) : (
                      ""
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedDay ? (
            <div className="picked">
              <strong>{capitalize(longDate(selectedDay.date))}</strong>
              <span>
                {money(selectedDay.total)} · {selectedDay.count} ventas
                {selectedDay.creditCount > 0 ? ` (${selectedDay.creditCount} fiado)` : ""}
              </span>
              <button type="button" className="picked__button" onClick={() => onPickDay(selectedDay.date)}>
                Ver ese día
              </button>
            </div>
          ) : (
            <p className="hint">Tocá una barra para ver ese día.</p>
          )}

          {best && best.total > 0 ? (
            <p className="payments-line">
              Mejor día: <strong>{capitalize(longDate(best.date))}</strong> ({money(best.total)})
            </p>
          ) : null}
        </>
      ) : loading ? (
        <p className="empty">Cargando...</p>
      ) : null}

      <button type="button" className="refresh" onClick={load} disabled={loading}>
        {loading ? "Actualizando..." : "Actualizar"}
      </button>
    </section>
  );
}
