// Monitor do site e lote de publicação no Cloudflare Pages.
// - Commits automáticos levam [CF-Pages-Skip] (não geram build); este script publica em lote quando há mudanças pendentes.
// - Confere a versão publicada (site/versao.json) contra o último commit que deveria estar no ar.
// - Controla o consumo do limite gratuito de builds (500/mês) e o vencimento do MIDIA_TOKEN.
// Sem credenciais em logs: só lê variáveis de ambiente e nunca as imprime.
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const SITE = process.env.SITE_URL || 'https://qualevar.com.br';
const MODO = process.argv[2] || 'verificar'; // verificar | publicar
const LIMITE_BUILDS = Number(process.env.LIMITE_BUILDS || 500);
const ALERTA_BUILDS = Math.floor(LIMITE_BUILDS * 0.8);
const TOLERANCIA_MIN = 90;      // build + propagação
const MAX_RETENTATIVAS_DIA = 2; // publicações extras automáticas quando o site não atualiza
const SKIP = /\[(CF-Pages-Skip|CI Skip|CI-Skip|Skip CI|Skip-CI)\]/i;
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim();

const alertas = [];
const linhas = [];
const agora = new Date();

// Commits do mês corrente: os que não têm a marca de pular geram build no Cloudflare.
const ini = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1)).toISOString();
const log = sh(`git log --since="${ini}" --format=%H%x09%cI%x09%s`).split('\n').filter(Boolean)
  .map((l) => { const [h, d, ...s] = l.split('\t'); return { h, d, s: s.join('\t') }; });
const builds = log.filter((c) => !SKIP.test(c.s));
const ultimoPublicavel = builds[0] || null;            // último commit que gera build
const pendentes = log.findIndex((c) => !SKIP.test(c.s)); // commits automáticos após o último build
// Só conta como pendência o que muda o site (dados, código, páginas). Relatórios de ops/, métricas e
// acompanhamento das redes não justificam um build — preserva o limite gratuito do Cloudflare.
const IRRELEVANTE = /^(ops\/|content\/social\/(acompanhamento|kits\/[^/]+\/(kit\.json|VALIDACAO\.md|midia\.json))|\.github\/|tests\/|README|.*\.md$)/;
let arquivosPendentes = [];
if (pendentes !== 0 && log.length > 0) {
  const base = ultimoPublicavel ? ultimoPublicavel.h : `${log[log.length - 1].h}~1`;
  try { arquivosPendentes = sh(`git diff --name-only ${base} HEAD`).split('\n').filter(Boolean).filter((f) => !IRRELEVANTE.test(f)); } catch { arquivosPendentes = ['(histórico indisponível)']; }
}
const temPendencia = arquivosPendentes.length > 0;
linhas.push(`- Mudanças que afetam o site desde o último build: ${arquivosPendentes.length}${arquivosPendentes.length ? ` (ex.: ${arquivosPendentes.slice(0, 3).join(', ')})` : ''}`);
linhas.push(`- Builds no mês (estimativa por commits sem marca): ${builds.length} de ${LIMITE_BUILDS}`);
if (builds.length >= ALERTA_BUILDS) alertas.push(`Consumo de builds do Cloudflare Pages em ${builds.length}/${LIMITE_BUILDS} no mês.`);

// Versão publicada
let publicado = null;
try {
  const r = await fetch(`${SITE}/versao.json?t=${Date.now()}`, { headers: { 'cache-control': 'no-cache' } });
  if (r.ok) publicado = await r.json();
  linhas.push(`- versao.json: HTTP ${r.status}${publicado ? `, commit ${String(publicado.commit).slice(0, 7)}, gerado em ${publicado.gerado_em}` : ''}`);
} catch (e) { linhas.push(`- versao.json: erro de rede (${e.message})`); }

let desatualizado = false;
if (ultimoPublicavel) {
  const idadeMin = (agora - new Date(ultimoPublicavel.d)) / 60000;
  let noAr = false;
  if (publicado?.commit) {
    noAr = publicado.commit === ultimoPublicavel.h;
    if (!noAr) { try { sh(`git merge-base --is-ancestor ${ultimoPublicavel.h} ${publicado.commit}`); noAr = true; } catch { /* mais antigo */ } }
  }
  linhas.push(`- Último commit publicável: ${ultimoPublicavel.h.slice(0, 7)} (${ultimoPublicavel.d}) — ${noAr ? 'no ar' : `ainda não no ar (${Math.round(idadeMin)} min)`}`);
  if (!noAr && idadeMin > TOLERANCIA_MIN) {
    desatualizado = true;
    alertas.push(`Site desatualizado: ${ultimoPublicavel.h.slice(0, 7)} está há ${Math.round(idadeMin)} min sem aparecer em ${SITE}/versao.json. Verifique o painel do Cloudflare Pages (build falhou, limite atingido ou integração desconectada).`);
  }
}

// Vencimento do MIDIA_TOKEN (cabeçalho oficial do GitHub para tokens com validade)
if (process.env.MIDIA_TOKEN) {
  try {
    const r = await fetch('https://api.github.com/repos/qualevar-ops/qualevar-midia', { headers: { authorization: `Bearer ${process.env.MIDIA_TOKEN}`, 'user-agent': 'qualevar-monitor' } });
    const exp = r.headers.get('github-authentication-token-expiration');
    if (r.status === 401) alertas.push('MIDIA_TOKEN inválido ou vencido: a sincronização de mídia do Instagram parou. Gere um novo token (Contents: leitura e escrita, só em qualevar-midia) e atualize o segredo.');
    else if (exp) {
      const dias = Math.floor((new Date(exp.replace(' UTC', 'Z').replace(' ', 'T')) - agora) / 86400000);
      linhas.push(`- MIDIA_TOKEN: vence em ${dias} dia(s)`);
      if (dias <= 14) alertas.push(`MIDIA_TOKEN vence em ${dias} dia(s) (${exp}). Renove antes para não interromper a mídia do Instagram.`);
    } else linhas.push('- MIDIA_TOKEN: sem data de validade informada');
  } catch (e) { linhas.push(`- MIDIA_TOKEN: não foi possível conferir (${e.message})`); }
} else linhas.push('- MIDIA_TOKEN: não configurado (a mídia segue pelo envio manual registrado em MIDIA-PENDENTE.md)');

// Janelas de publicação do Instagram: cada uma precisa ter tido execução do workflow "kits" (Worker externo ou
// agendamento do GitHub). Janela sem execução 40 min depois do início vira alerta.
if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY) {
  try {
    const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/kits.yml/runs?per_page=40&created=${encodeURIComponent(">=" + agora.toISOString().slice(0, 10))}`, { headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } });
    const runs = r.ok ? (await r.json()).workflow_runs || [] : null;
    if (runs) {
      const janelas = [15, 17, 19, 22].map((h) => new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate(), h, 0)));
      const vencidas = janelas.filter((j) => agora - j > 40 * 60000);
      const sem = vencidas.filter((j) => !runs.some((x) => { const t = new Date(x.created_at); return t >= j && t - j < 60 * 60000; }));
      linhas.push(`- Janelas de publicação hoje: ${vencidas.length} vencidas, ${sem.length} sem execução do kits${sem.length ? ` (${sem.map((j) => `${String(j.getUTCHours() - 3).padStart(2, '0')}h`).join(', ')} BRT)` : ''}`);
      for (const j of sem) alertas.push(`Janela de publicação das ${String(j.getUTCHours() - 3).padStart(2, '0')}h (Brasília) sem execução do workflow kits: agendador externo e agendamento do GitHub falharam.`);
    }
  } catch (e) { linhas.push(`- Janelas de publicação: não foi possível conferir (${e.message})`); }
}

// Publicação em lote e retentativa segura
const hoje = agora.toISOString().slice(0, 10);
const extrasHoje = log.filter((c) => c.d.startsWith(hoje) && /^Publicar site/.test(c.s)).length;
let publicar = false;
if (MODO === 'publicar' && temPendencia) publicar = true;
if (desatualizado && extrasHoje < MAX_RETENTATIVAS_DIA && builds.length < LIMITE_BUILDS - 10) publicar = true;
if (builds.length >= LIMITE_BUILDS - 10) { publicar = false; linhas.push('- Publicação automática suspensa: perto do limite mensal de builds'); }
if (publicar) {
  sh('git config user.name "qualevar-bot" && git config user.email "qualevar-bot@users.noreply.github.com"');
  sh(`git commit --allow-empty -m "Publicar site (${desatualizado ? 'retentativa' : 'lote'})"`);
  sh('git pull --rebase -X theirs && git push');
  linhas.push(`- Publicação disparada (${desatualizado ? 'retentativa' : 'lote'})`);
}

const rel = `# Saúde do site\n\nAtualizado em ${agora.toISOString()}\n\n${linhas.join('\n')}\n\n## Alertas\n\n${alertas.length ? alertas.map((a) => `- ${a}`).join('\n') : '- nenhum'}\n`;
fs.mkdirSync('ops', { recursive: true });
fs.writeFileSync('ops/saude-site.md', rel);
fs.writeFileSync('/tmp/alertas-site.txt', alertas.join('\n'));
console.log(rel);
