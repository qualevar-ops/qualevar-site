// qualevar-coleta — ponte de leitura para os dados abertos do PBE/Inmetro.
// O servidor do Inmetro só responde a conexões do Brasil. Este Worker roda com "placement" em São Paulo
// e repassa, sem guardar nem alterar, apenas os arquivos públicos da lista abaixo.
// Quem chama: a rotina semanal do GitHub Actions (fontes.yml), que grava os arquivos no repositório.
import { DurableObject } from "cloudflare:workers";

const BASE = "https://dados.inmetro.gov.br/programa_brasileiro_de_etiquetagem/";
const PERMITIDOS = new Set([
  "condicionadores_de_ar.csv",
  "refrigeradores_e_seus_assemelhados_de_uso_domestico.csv",
  "MAQUINAS_DE_LAVAR_ROUPAS_DE_USO_DOMESTICO.csv",
  "televisores.csv",
  "fornos_de_micro-ondas.csv",
  "fogoes_e_fornos_a_gas_de_uso_domestico.csv",
  "ventiladores_de_mesa_parede_pedestal_e_circuladores_de_ar.csv",
]);
const UA = "QualLevar-dados/1.0 (+https://qualevar.com.br; dados abertos CC-BY)";

async function onde() {
  const t = await fetch("https://www.cloudflare.com/cdn-cgi/trace").then(r => r.text()).catch(() => "");
  const kv = Object.fromEntries(t.split("\n").filter(Boolean).map(l => l.split("=")));
  return { colo: kv.colo, loc: kv.loc };
}

// Mantido só para compatibilidade com a migração v1 (não é usado).
export class Coletor extends DurableObject {}

export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("método não permitido", { status: 405 });
    if (u.pathname === "/onde") return Response.json(await onde());
    if (u.pathname === "/arquivos") return Response.json([...PERMITIDOS]);
    const m = u.pathname.match(/^\/pbe\/([^/]+)$/);
    if (!m) return new Response("Qual Levar · ponte de dados abertos do PBE. Use /pbe/<arquivo>.", { status: 404 });
    const nome = decodeURIComponent(m[1]);
    if (!PERMITIDOS.has(nome)) return new Response("arquivo fora da lista", { status: 403 });
    const r = await fetch(BASE + nome, { method: req.method, headers: { "User-Agent": UA } });
    const h = new Headers();
    for (const k of ["content-type", "content-length", "last-modified", "etag"]) { const v = r.headers.get(k); if (v) h.set(k, v); }
    const w = await onde();
    h.set("x-qualevar-colo", w.colo || "");
    h.set("x-qualevar-loc", w.loc || "");
    h.set("cache-control", "no-store");
    return new Response(r.body, { status: r.status, headers: h });
  },
};
