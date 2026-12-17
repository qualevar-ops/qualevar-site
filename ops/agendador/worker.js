// Agendador externo do Qual Levar (Cloudflare Workers, plano gratuito: Cron Triggers).
// Dispara workflows do GitHub nos horários certos, porque o agendamento nativo do GitHub atrasa ou descarta
// execuções na virada da hora. O agendamento do GitHub continua ativo como redundância.
//
// Duplicidade: (1) o workflow "kits" tem concurrency (uma execução por vez, sem cancelar a em curso);
// (2) antes de publicar, o kit.mjs consulta o perfil e não reenvia peça cuja legenda já está no ar;
// (3) este Worker não dispara se já houver execução do mesmo workflow criada há menos de JANELA_MIN minutos.
//
// Credencial: segredo GH_TOKEN (fine-grained, só no repositório qualevar-ops/qualevar, permissão
// "Actions: Read and write"). Nada mais. O token nunca é registrado em log.
// Alertas: falhas e vencimento próximo do token disparam o workflow "agendador-alerta", que abre um issue.

const REPO = 'qualevar-ops/qualevar';
const JANELA_MIN = 12;
// cron (UTC) -> workflows. Brasília = UTC-3.
const AGENDA = {
  '5 15,17,19,22 * * *': [{ wf: 'kits.yml', inputs: { simular: false } }],          // 12h05, 14h05, 16h05, 19h05
  '35 15,17,19,22 * * *': [{ wf: 'kits.yml', inputs: { simular: false } }],         // segunda chance da janela
  '49 14,21 * * *': [{ wf: 'kits.yml', inputs: { simular: false } }],               // 11h49 e 18h49 (peças sem hora fixa)
  '11 11,17,23 * * *': [{ wf: 'site-monitor.yml', inputs: { modo: 'publicar' } }],  // lote do site
  '23 9,15,21 * * *': [{ wf: 'ofertas.yml' }],                                      // coleta comercial
};

const gh = (env, caminho, init = {}) => fetch(`https://api.github.com/repos/${REPO}${caminho}`, {
  ...init,
  headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'qualevar-agendador', 'x-github-api-version': '2022-11-28', ...(init.headers || {}) },
});

async function recente(env, wf) {
  const r = await gh(env, `/actions/workflows/${wf}/runs?per_page=5`);
  if (!r.ok) return false;
  const j = await r.json();
  const lim = Date.now() - JANELA_MIN * 60000;
  return (j.workflow_runs || []).some((x) => new Date(x.created_at).getTime() >= lim && x.status !== 'completed');
}

async function disparar(env, wf, inputs) {
  let ultimo = '';
  for (let t = 1; t <= 3; t++) {
    const r = await gh(env, `/actions/workflows/${wf}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: 'main', ...(inputs ? { inputs } : {}) }) });
    if (r.status === 204) return { ok: true, tentativas: t, expira: r.headers.get('github-authentication-token-expiration') };
    ultimo = `HTTP ${r.status}`;
    if (r.status === 401 || r.status === 403 || r.status === 404 || r.status === 422) break; // erro definitivo: não insistir
    await new Promise((s) => setTimeout(s, 4000 * t));
  }
  return { ok: false, erro: ultimo };
}

async function alertar(env, mensagem) {
  await gh(env, '/actions/workflows/agendador-alerta.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { mensagem: mensagem.slice(0, 900) } }) }).catch(() => {});
}

export default {
  async scheduled(evento, env, ctx) {
    const tarefas = AGENDA[evento.cron] || [];
    for (const { wf, inputs } of tarefas) {
      if (await recente(env, wf)) { console.log(`${wf}: já há execução recente; não disparado`); continue; }
      const r = await disparar(env, wf, inputs);
      console.log(`${wf}: ${r.ok ? `disparado (tentativa ${r.tentativas})` : `falhou: ${r.erro}`}`);
      if (!r.ok) ctx.waitUntil(alertar(env, `Agendador externo não conseguiu disparar ${wf} (${evento.cron}): ${r.erro}. O agendamento do GitHub segue como redundância.`));
      if (r.ok && r.expira) {
        const dias = Math.floor((new Date(r.expira.replace(' UTC', 'Z').replace(' ', 'T')) - Date.now()) / 86400000);
        if (dias <= 14 && new Date().getUTCHours() === 15) ctx.waitUntil(alertar(env, `O token do agendador externo vence em ${dias} dia(s) (${r.expira}). Gere um novo (Actions: Read and write, só no repositório qualevar) e atualize o segredo GH_TOKEN do Worker.`));
      }
    }
  },
  // Página de saúde (sem dados sensíveis): GET /saude
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/saude') return new Response('ok', { status: 200 });
    const r = await gh(env, '/actions/workflows/kits.yml/runs?per_page=1');
    return new Response(JSON.stringify({ github: r.status, agenda: Object.keys(AGENDA) }), { headers: { 'content-type': 'application/json' } });
  },
};
