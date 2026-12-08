// "Mis ventas": solo lee. No hay usuario ni clave: el link trae una llave larga
// (#k=...). La primera vez se guarda en el celular y se saca de la barra de
// direcciones. Nada de esto va al repo: la llave vive en el link que se le manda.
const RENDER_API = "https://saasproback.onrender.com/api/v1";
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || RENDER_API;
const KEY_STORAGE = "pv.k";

export type SaleItem = { name: string; quantity: number; unitPrice: number; lineTotal: number };
export type Movement =
  | { type: "sale"; id: number; number: number; time: string; method: "credito" | "contado"; total: number; clientName: string | null; items: SaleItem[] }
  | { type: "payment"; id: number; time: string; amount: number; clientName: string };
export type DayData = {
  date: string;
  salesCount: number;
  creditCount: number;
  cashCount: number;
  totalAmount: number;
  creditAmount: number;
  cashAmount: number;
  paymentsAmount: number;
  movements: Movement[];
};
export type RangeDay = { date: string; total: number; count: number; creditCount: number; cashCount: number };

export class AccessError extends Error {}

// Se llama una vez al arrancar: si el link trae la llave, la guarda y limpia la direccion.
export function captureKeyFromUrl() {
  const match = /(?:^#|&)k=([a-f0-9]{64})/.exec(window.location.hash);
  if (!match) return;
  try {
    window.localStorage.setItem(KEY_STORAGE, match[1]);
  } catch {
    // Sin storage: sigue funcionando mientras no cierre la pagina.
    memoryKey = match[1];
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

let memoryKey = "";

function readKey() {
  try {
    return window.localStorage.getItem(KEY_STORAGE) || memoryKey;
  } catch {
    return memoryKey;
  }
}

export function hasKey() {
  return Boolean(readKey());
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const key = readKey();
  if (!key) throw new AccessError("Falta la llave del link.");
  const response = await fetch(`${API_BASE}/piloto-vista${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, ...(init?.headers ?? {}) }
  });
  if (response.status === 401) throw new AccessError("Link no valido.");
  if (!response.ok) throw new Error("No se pudo cargar.");
  return (await response.json()) as T;
}

export const enter = () => request<{ ok: true }>("/enter", { method: "POST" });
export const getDay = (date: string) => request<DayData>(`/day?date=${date}`);
export const getRange = (from: string, to: string) => request<{ days: RangeDay[] }>(`/range?from=${from}&to=${to}`);
