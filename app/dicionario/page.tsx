import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { oficinaAberta } from "@/nucleo/oficina";
import Oficina from "./Oficina";

// Ferramenta do dono, sem login: por isso só abre no computador. No site público, 404.
export const dynamic = "force-dynamic";
export const metadata = { title: "Oficina do dicionário", robots: { index: false } };

export default async function Pagina() {
  if (!oficinaAberta(process.env)) notFound();
  return <Oficina bruto={await readFile(join(process.cwd(), "config/dicionario/termos.json"), "utf8")} />;
}
