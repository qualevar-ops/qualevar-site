// Vigia das automações: roda na nuvem (GitHub Actions), sem depender de nenhum computador.
// Confere se cada rotina agendada executou dentro do prazo, se os dados comerciais estão frescos,
// se o Instagram publicou e se o site responde. Gera ops/saude.md e falha (com alerta) se algo parou.
//   GITHUB_TOKEN e GITHUB_REPOSITORY vêm do próprio Actions.
import fs from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY || 'qualevar-ops/qualevar', TOKEN = process.env.GITHUB_TOKEN;
const H = 36e5, agora = Date.now();
const ROTINAS = [ // [workflow, prazo máximo sem executar em horas, exige sucesso?]
  ['conteudo', 14, true], ['ofertas', 9, false], ['fontes', 8 * 24, true], ['inteligencia', 8 * 24, true], ['visual', 26, false],
];
const problemas = [], avisos = [], linhas = [];
const horas = t => Math.round((agora - new Date(t).getTime()) / H);

async function gh(p) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${p}`, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`${r.status} ${p}`);
  return r.json();
}

for (const [w, prazo, sucesso] of ROTINAS) {
  try {
    const runs = (await gh(`/actions/workflows/${w}.yml/runs?per_page=10&event=schedule`)).workflow_runs || [];
    const ult = runs[0];
    if (!ult) { problemas.push(`${w}: nenhuma execução agendada encontrada`); continue; }
    const h = horas(ult.created_at), falhas = runs.slice(0, 3).filter(r => r.conclusion === 'failure').length;
    linhas.push(`| ${w} | ${ult.created_at.slice(0, 16).replace('T', ' ')} UTC (${h} h) | ${ult.conclusion || ult.status} | ${prazo} h |`);
    if (h > prazo) problemas.push(`${w}: parada há ${h} h (prazo ${prazo} h)`);
    if (sucesso && falhas >= 2) problemas.push(`${w}: ${falhas} das 3 últimas execuções falharam`);
    else if (!sucesso && falhas === 3) avisos.push(`${w}: as 3 últimas execuções terminaram com alerta ou falha`);
  } catch (e) { problemas.push(`${w}: não consegui consultar (${e.message})`); }
}

// Dados comerciais: idade da última confirmação de preço (não da nossa coleta).
try {
  const l = JSON.parse(fs.readFileSync('data/ofertas/lomadee.json', 'utf8')).ofertas || [];
  const datas = l.map(o => new Date(o.atualizado_loja).getTime()).filter(Boolean);
  if (!datas.length) avisos.push('Lomadee: nenhuma oferta com preço confirmado no prazo');
  else {
    const h = horas(Math.max(...datas));
    if (h > 48) avisos.push(`Lomadee: última confirmação de preço há ${h} h; as ofertas expiram com 72 h`);
  }
  const d = JSON.parse(fs.readFileSync('data/ofertas/lomadee-descartes.json', 'utf8'));
  if (d.alerta) avisos.push(`Lomadee: ${d.alerta}`);
} catch { avisos.push('Lomadee: arquivos de coleta ausentes'); }

// Instagram: última publicação registrada. Em pausa editorial (ops/pausa-instagram.md), a falta de publicação não é alerta.
const PAUSA_IG = fs.existsSync('ops/pausa-instagram.md');
if (PAUSA_IG) avisos.push('Instagram em pausa editorial (ops/pausa-instagram.md): publicações automáticas suspensas por decisão do responsável');
try {
  const ls = fs.readFileSync('content/social/publicacoes.csv', 'utf8').trim().split('\n').filter(l => /^\d{4}-/.test(l) && l.includes(',instagram,'));
  const h = horas(ls.at(-1).split(',')[0]);
  linhas.push(`| publicação no Instagram | ${ls.at(-1).split(',')[0].slice(0, 16).replace('T', ' ')} UTC (${h} h) | — | 48 h |`);
  if (h > 48 && !PAUSA_IG) problemas.push(`Instagram: sem publicação há ${h} h`);
} catch { avisos.push('Instagram: registro de publicações ausente'); }
if (fs.existsSync('content/social/bloqueios.log')) {
  const b = fs.readFileSync('content/social/bloqueios.log', 'utf8').trim().split('\n').filter(l => horas(l.split(' ')[0]) < 48);
  for (const l of b) avisos.push(`peça bloqueada antes de publicar: ${l.split(' ').slice(1).join(' ')}`);
}

// Site no ar.
// Kits do CMO: peça com erro de publicação, presa em "publicando" ou com erro de validação vira alerta.
try {
  const R = 'content/social/kits';
  if (fs.existsSync(R)) for (const id of fs.readdirSync(R)) {
    const f = `${R}/${id}/kit.json`; if (!fs.existsSync(f)) continue;
    const k = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const p of k.pecas || []) {
      if (p.status === 'erro') problemas.push(`Kit ${id}, peça ${p.n} (${p.formato}): erro ao publicar (${p.erro || 'sem detalhe'})`);
      if (p.status === 'publicando') problemas.push(`Kit ${id}, peça ${p.n}: ficou em "publicando"; conferir no Instagram antes de repetir`);
      if (p.validacao?.erros?.length) avisos.push(`Kit ${id}, peça ${p.n}: ${p.validacao.erros.join('; ')}`);
    }
    const pub = (k.pecas || []).filter(p => p.status === 'publicado').length;
    linhas.push(`| kit ${id} | ${pub} de ${(k.pecas || []).length} publicadas | ${k.aprovacao ? 'aprovado ' + k.aprovacao.aprovado_em : 'aguardando aprovação'} | — |`);
  }
} catch (e) { avisos.push(`Kits: não consegui conferir (${e.message})`); }

// Armazenamento de artefatos (capturas de tela): a cota gratuita do GitHub é de 500 MB em repositório privado.
// A limpeza diária (limpeza-artefatos.yml) mantém o consumo baixo; o vigia avisa antes de a cota encher.
try {
  let total = 0, n = 0;
  for (let pg = 1; pg <= 10; pg++) {
    const l = (await gh(`/actions/artifacts?per_page=100&page=${pg}`)).artifacts || [];
    for (const a of l) if (!a.expired) { total += a.size_in_bytes; n++; }
    if (l.length < 100) break;
  }
  const mb = Math.round(total / 1048576);
  linhas.push(`| armazenamento de artefatos | ${n} itens, ${mb} MB | — | 400 MB |`);
  if (mb > 400) problemas.push(`Armazenamento de artefatos em ${mb} MB (cota de 500 MB): rodar a limpeza`);
  else if (mb > 250) avisos.push(`Armazenamento de artefatos em ${mb} MB`);
} catch (e) { avisos.push(`Armazenamento de artefatos: não consegui consultar (${e.message})`); }

// Controle visual: toda peça agendada para as próximas 48 h precisa ter qc.json sem erros (fora da pausa editorial).
if (!PAUSA_IG) try {
  const spec = JSON.parse(fs.readFileSync('src/marketing/instagram.json', 'utf8'));
  const base = 'content/social/instagram';
  for (const a of spec.agenda || []) {
    const h = -horas(`${a.data}T${a.hora}:00-03:00`);
    if (h < 0 || h > 48) continue;
    const dir = [`${base}/posts/${a.id}`, `${base}/reels/${a.id}`].find(d => fs.existsSync(d));
    if (!dir) { problemas.push(`Instagram: ${a.id} (agendado ${a.data} ${a.hora}) ainda não foi gerado`); continue; }
    const arq = `${dir}/qc.json`;
    if (!fs.existsSync(arq)) { problemas.push(`Instagram: ${a.id} sem controle visual (qc.json ausente)`); continue; }
    const erros = Object.entries(JSON.parse(fs.readFileSync(arq, 'utf8')).slides || {}).flatMap(([k, s]) => (s.erros || []).map(e => `${k}: ${e}`));
    if (erros.length) problemas.push(`Instagram: ${a.id} reprovado no controle visual (${erros.slice(0, 3).join('; ')}${erros.length > 3 ? '…' : ''})`);
  }
} catch (e) { avisos.push(`Instagram: não consegui conferir o controle visual (${e.message})`); }

try { const r = await fetch('https://qualevar.com.br/', { redirect: 'follow' }); if (!r.ok) problemas.push(`site respondeu ${r.status}`); }
catch (e) { problemas.push(`site fora do ar (${e.message})`); }

const md = [`# Saúde das automações`, '', `Conferido em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC pelo workflow vigia (na nuvem).`, '',
  problemas.length ? '## ❌ Problemas\n\n' + problemas.map(p => `- ${p}`).join('\n') : '## ✅ Nenhuma rotina parada', '',
  avisos.length ? '## ⚠ Avisos\n\n' + avisos.map(p => `- ${p}`).join('\n') + '\n' : '',
  '## Rotinas', '', '| Rotina | Última execução | Resultado | Prazo |', '| --- | --- | --- | --- |', ...linhas, ''].join('\n');
fs.writeFileSync('ops/saude.md', md);
console.log(md);
for (const a of avisos) console.log(`::warning::${a}`);
for (const p of problemas) console.log(`::error::${p}`);
fs.writeFileSync('ops/saude-alerta.txt', problemas.join('\n'));
