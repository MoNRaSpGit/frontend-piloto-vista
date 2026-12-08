import { useState } from "react";
import { AccessError, enter, hasKey } from "./api";
import { ChartScreen } from "./ChartScreen";
import { DayScreen } from "./DayScreen";

type Tab = "hoy" | "resumen";

export function App() {
  const [entered, setEntered] = useState(false);
  const [entering, setEntering] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<Tab>("hoy");
  // Desde el grafico se puede saltar a un dia puntual.
  const [jumpDate, setJumpDate] = useState<string | null>(null);

  async function handleEnter() {
    if (entering) return;
    setMessage("");
    if (!hasKey()) {
      setMessage("Este link no está completo. Pedí que te manden el link de nuevo.");
      return;
    }
    setEntering(true);
    try {
      await enter();
      setEntered(true);
    } catch (error) {
      setMessage(
        error instanceof AccessError
          ? "Este link ya no sirve. Pedí que te manden un link nuevo."
          : "No se pudo conectar. Probá de nuevo en un momento."
      );
    } finally {
      setEntering(false);
    }
  }

  if (!entered) {
    return (
      <main className="gate">
        <div className="gate__card">
          <img className="gate__logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" />
          <h1>Mis ventas</h1>
          <p>Las ventas de tu negocio, para mirar tranquila.</p>
          <button type="button" className="gate__button" onClick={() => void handleEnter()} disabled={entering}>
            {entering ? "Entrando..." : "Entrar"}
          </button>
          {entering ? <p className="gate__hint">Puede tardar unos segundos la primera vez.</p> : null}
          {message ? <p className="gate__error">{message}</p> : null}
        </div>
      </main>
    );
  }

  return (
    <div className="shell">
      <main className="shell__content">
        {tab === "hoy" ? (
          <DayScreen initialDate={jumpDate} />
        ) : (
          <ChartScreen
            onPickDay={(date) => {
              setJumpDate(date);
              setTab("hoy");
            }}
          />
        )}
      </main>
      <nav className="tabs" aria-label="Secciones">
        <button type="button" className={tab === "hoy" ? "tabs__item is-active" : "tabs__item"} onClick={() => { setJumpDate(null); setTab("hoy"); }}>
          <span aria-hidden="true">🧾</span>
          Hoy
        </button>
        <button type="button" className={tab === "resumen" ? "tabs__item is-active" : "tabs__item"} onClick={() => setTab("resumen")}>
          <span aria-hidden="true">📊</span>
          Resumen
        </button>
      </nav>
    </div>
  );
}
