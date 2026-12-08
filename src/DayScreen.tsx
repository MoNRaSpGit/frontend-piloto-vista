import { useCallback, useEffect, useRef, useState } from "react";
import { getDay, type DayData, type Movement } from "./api";
import { addDays, capitalize, longDate, money, todayLabel } from "./format";

const STALE_MS = 60_000;

export function DayScreen({ initialDate }: { initialDate: string | null }) {
  const today = todayLabel();
  const [date, setDate] = useState(initialDate || today);
  const [data, setData] = useState<DayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const lastLoad = useRef(0);
  const requestId = useRef(0);

  const load = useCallback((day: string) => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    getDay(day)
      .then((result) => {
        if (id !== requestId.current) return;
        setData(result);
        lastLoad.current = Date.now();
      })
      .catch(() => {
        if (id === requestId.current) setError("No se pudo cargar. Probá con el botón Actualizar.");
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    setOpen(new Set());
    load(date);
  }, [date, load]);

  // Sin consultas a cada rato: solo al volver a abrir la pantalla si pasó más de un minuto.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible" && Date.now() - lastLoad.current > STALE_MS) load(date);
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [date, load]);

  const isToday = date === today;
  const toggle = (key: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section className="screen">
      <header className="datebar">
        <button type="button" className="datebar__arrow" aria-label="Día anterior" onClick={() => setDate(addDays(date, -1))}>
          ‹
        </button>
        <div className="datebar__title">
          <span className="datebar__tag">{isToday ? "Hoy" : date < today ? "Día anterior" : ""}</span>
          <strong>{capitalize(longDate(date))}</strong>
        </div>
        <button type="button" className="datebar__arrow" aria-label="Día siguiente" onClick={() => setDate(addDays(date, 1))} disabled={isToday}>
          ›
        </button>
      </header>

      {!isToday ? (
        <button type="button" className="link-button" onClick={() => setDate(today)}>
          Volver a hoy
        </button>
      ) : null}

      {error ? <p className="notice notice--error">{error}</p> : null}

      {data ? (
        <>
          <div className="total-card">
            <span>Vendido {isToday ? "hoy" : "ese día"}</span>
            <strong>{money(data.totalAmount)}</strong>
          </div>

          <div className="tiles">
            <div className="tile">
              <span className="tile__label">Ventas</span>
              <strong className="tile__count">{data.salesCount}</strong>
            </div>
            <div className="tile tile--credit">
              <span className="tile__label">Fiado</span>
              <strong className="tile__count">{data.creditCount}</strong>
              <span className="tile__money">{money(data.creditAmount)}</span>
            </div>
            <div className="tile tile--cash">
              <span className="tile__label">Efectivo</span>
              <strong className="tile__count">{data.cashCount}</strong>
              <span className="tile__money">{money(data.cashAmount)}</span>
            </div>
          </div>

          {data.paymentsAmount > 0 ? (
            <p className="payments-line">
              Cobros de cuentas: <strong>{money(data.paymentsAmount)}</strong>
            </p>
          ) : null}

          <h2 className="section-title">Movimientos</h2>
          {data.movements.length === 0 ? (
            <p className="empty">{isToday ? "Todavía no hay ventas hoy." : "No hubo ventas ese día."}</p>
          ) : (
            <ul className="moves">
              {data.movements.map((movement) => (
                <MovementRow key={`${movement.type}${movement.id}`} movement={movement} opened={open.has(`${movement.type}${movement.id}`)} onToggle={toggle} />
              ))}
            </ul>
          )}
        </>
      ) : loading ? (
        <p className="empty">Cargando...</p>
      ) : null}

      <button type="button" className="refresh" onClick={() => load(date)} disabled={loading}>
        {loading ? "Actualizando..." : "Actualizar"}
      </button>
    </section>
  );
}

function MovementRow({ movement, opened, onToggle }: { movement: Movement; opened: boolean; onToggle: (key: string) => void }) {
  const key = `${movement.type}${movement.id}`;

  if (movement.type === "payment") {
    return (
      <li className="move move--payment">
        <div className="move__head move__head--static">
          <span className="move__time">{movement.time}</span>
          <span className="move__what">
            <strong>{movement.clientName} pagó su cuenta</strong>
            <small>Cobro de cuenta</small>
          </span>
          <strong className="move__amount">{money(movement.amount)}</strong>
        </div>
      </li>
    );
  }

  const isCredit = movement.method === "credito";
  return (
    <li className={`move ${isCredit ? "move--credit" : "move--cash"}${opened ? " is-open" : ""}`}>
      <button type="button" className="move__head" aria-expanded={opened} onClick={() => onToggle(key)}>
        <span className="move__time">{movement.time}</span>
        <span className="move__what">
          <strong>Venta {movement.number}</strong>
          <small>{isCredit ? `Fiado${movement.clientName ? ` a ${movement.clientName}` : ""}` : "Efectivo"}</small>
        </span>
        <strong className="move__amount">{money(movement.total)}</strong>
        <span className="move__chevron" aria-hidden="true">
          ›
        </span>
      </button>
      {opened ? (
        <div className="move__body">
          <ul>
            {movement.items.map((item, index) => (
              <li key={index}>
                <span>
                  {item.quantity > 1 ? `${item.quantity} x ` : ""}
                  {item.name}
                  {item.quantity > 1 ? <small> ({money(item.unitPrice)} c/u)</small> : null}
                </span>
                <span>{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="move__total">
            <span>Total</span>
            <strong>{money(movement.total)}</strong>
          </div>
        </div>
      ) : null}
    </li>
  );
}
