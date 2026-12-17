"use client";
import { useEffect } from "react";

// Registra o service worker (public/sw.js) só no app montado: no `next dev` ele atrapalharia
// a recarga das páginas enquanto se programa.
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => { /* sem service worker: o app funciona igual, só não abre offline */ });
  }, []);
  return null;
}
