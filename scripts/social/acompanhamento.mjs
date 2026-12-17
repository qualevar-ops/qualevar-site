// Acompanhamento do Instagram: coleta diária pela API oficial (somente leitura), histórico por publicação,
// identificação automática dos melhores conteúdos e relatório semanal para o CMO.
//   META_TOKEN=… IG_USER_ID=… node scripts/social/acompanhamento.mjs [--relatorio] [--sem-coleta]
// Grava em content/social/acompanhamento/:
//   conta.csv            uma linha por dia: seguidores, alcance (seguidores × não seguidores), interações, toques em links…
//   publicacoes.json     cada publicação com fotos do desempenho em 24 h, 48 h, 7 d e 30 d e a leitura mais recente
//   DESTAQUES.md         ranking automático das publicações (melhores e piores), com o critério explicado
// e, às segundas-feiras (ou com --relatorio), content/social/relatorios/marketing-AAAA-MM-DD.md.
// Métrica que a API não entregar fica registrada como indisponível, com o motivo; nada é estimado.
import fs from 'node:fs';
import path from 'node:path';

const E = process.env, T = E.META_TOKEN, U = E.IG_USER_ID;
const arg = k => process.argv.includes('--' + k);
const DIR = 'content/social/acompanhamento', REL = 'content/social/relatorios';
const AGORA = new Date(E.AGORA || Date.now()), brt = d => new Date(d.getTime() - 3 * 36e5);
const HOJE = brt(AGORA).toISOString().slice(0, 10), SEGUNDA = brt(AGORA).getUTCDay() === 1;
const G = String(T || '').startsWith('IG') ? 'https://graph.instagram.com/v21.0' : 'https://graph.facebook.com/v21.0';
fs.mkdirSync(DIR, { recursive: true }); fs.mkdirSync(REL, { recursive: true });

const lerJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const erros = new Set();
async function get(p) {
  try {
    const r = await fetch(`${G}/${p}${p.includes('?') ? '&' : '?'}access_token=${T}`), j = await r.json();
    if (j.error) { erros.add(j.error.message.slice(0, 120)); return { erro: j.error.message }; }
    return j;
  } catch (e) { erros.add(String(e.message).slice(0, 120)); return { erro: String(e.message) }; }
}
const valor = j => j?.data?.[0]?.total_value?.value ?? j?.data?.[0]?.values?.[0]?.value ?? null;
const quebra = (j, chave) => Object.fromEntries((j?.data?.[0]?.total_value?.breakdowns?.[0]?.results || []).map(r => [r.dimension_values?.[0] ?? chave, r.value]));

// ---------- coleta ----------
const METRICAS = {
  FEED: ['reach', 'views', 'saved', 'shares', 'likes', 'comments', 'total_interactions', 'follows', 'profile_visits', 'profile_activity'],
  REELS: ['reach', 'views', 'saved', 'shares', 'likes', 'comments', 'total_interactions', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time'],
  STORY: ['reach', 'views', 'shares', 'replies', 'total_interactions', 'follows', 'profile_visits', 'navigation']
};
async function insightsMidia(m) {
  const tipo = m.media_product_type === 'REELS' ? 'REELS' : m.media_product_type === 'STORY' ? 'STORY' : 'FEED', r = {};
  for (const k of METRICAS[tipo]) { const j = await get(`${m.id}/insights?metric=${k}`); r[k] = j.erro ? `indisponível: ${j.erro.slice(0, 70)}` : valor(j); }
  r.alcance_nao_seguidores = 'indisponível: a API não separa seguidores × não seguidores por publicação (só na conta)';
  return { tipo, r };
}

async function coletar() {
  const pub = lerJSON(path.join(DIR, 'publicacoes.json'), {});
  const perfil = await get(`${U}?fields=username,name,biography,website,followers_count,follows_count,media_count`);
  const ontem = Math.floor(AGORA / 1000) - 86400, ate = Math.floor(AGORA / 1000);
  const conta = async (metric, extra = '') => get(`${U}/insights?metric=${metric}&period=day&metric_type=total_value&since=${ontem}&until=${ate}${extra}`);
  const alc = await conta('reach', '&breakdown=follow_type'), vis = await conta('views', '&breakdown=follow_type');
  const linha = {
    data: HOJE, seguidores: perfil.followers_count ?? '', seguindo: perfil.follows_count ?? '', publicacoes: perfil.media_count ?? '',
    alcance: valor(alc) ?? '', alcance_seguidores: quebra(alc).FOLLOWER ?? '', alcance_nao_seguidores: quebra(alc).NON_FOLLOWER ?? '',
    visualizacoes: valor(vis) ?? '', visualizacoes_nao_seguidores: quebra(vis).NON_FOLLOWER ?? '',
    contas_engajadas: valor(await conta('accounts_engaged')) ?? '', interacoes: valor(await conta('total_interactions')) ?? '',
    toques_links: valor(await conta('profile_links_taps')) ?? '', seguir_deixar: JSON.stringify(quebra(await conta('follows_and_unfollows', '&breakdown=follow_type'))).replace(/,/g, ';')
  };
  const csv = path.join(DIR, 'conta.csv'), cab = Object.keys(linha).join(',');
  const antigas = fs.existsSync(csv) ? fs.readFileSync(csv, 'utf8').trim().split('\n').slice(1).filter(l => !l.startsWith(HOJE + ',')) : [];
  fs.writeFileSync(csv, [cab, ...antigas, Object.values(linha).join(',')].join('\n') + '\n');

  // Publicações: todas as da conta (com paginação), com a origem (kit do CMO) quando houver.
  const kits = {};
  for (const k of fs.existsSync('content/social/kits') ? fs.readdirSync('content/social/kits') : []) {
    const kj = lerJSON(`content/social/kits/${k}/kit.json`, null);
    for (const p of kj?.pecas || []) if (p.ig?.id) kits[p.ig.id] = `${k}#${p.n}`;
  }
  let url = `${U}/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count&limit=50`, midias = [];
  for (let i = 0; i < 10 && url; i++) { const j = await get(url); midias.push(...(j.data || [])); url = j.paging?.next ? j.paging.next.replace(/^https:\/\/graph\.[a-z]+\.com\/v[\d.]+\//, '').replace(/&?access_token=[^&]+/, '') : null; }
  for (const m of midias) {
    const h = (AGORA - new Date(m.timestamp)) / 36e5, { tipo, r } = await insightsMidia(m);
    const p = pub[m.id] ||= { link: m.permalink, tipo, publicado_em: m.timestamp, legenda: (m.caption || '').split('\n')[0].slice(0, 100), fotos: {} };
    p.origem = kits[m.id] || p.origem || 'anterior ao novo padrão';
    p.ultima = { coletado_em: AGORA.toISOString(), horas: Math.round(h), curtidas: m.like_count ?? null, comentarios: m.comments_count ?? null, ...r };
    for (const [nome, lim] of [['24h', 24], ['48h', 48], ['7d', 168], ['30d', 720]]) if (h >= lim && !p.fotos[nome]) p.fotos[nome] = { ...p.ultima, atraso_h: Math.round(h - lim) };
  }
  fs.writeFileSync(path.join(DIR, 'publicacoes.json'), JSON.stringify(pub, null, 1));
  console.log(`acompanhamento: ${linha.seguidores} seguidores, ${midias.length} publicações; erros da API: ${[...erros].join(' | ') || 'nenhum'}`);
  return pub;
}

// ---------- ranking automático ----------
// Pontuação = (compartilhamentos×4 + salvamentos×3 + seguidores ganhos×5 + visitas ao perfil×2 + comentários×2 + curtidas)
// ÷ alcance × 100, ou seja, ações de valor por 100 contas alcançadas; empate decidido pelo alcance.
// Usa a foto de 7 dias quando existe (comparação justa entre peças), senão a leitura mais recente.
const num = v => (typeof v === 'number' ? v : 0);
export function pontuar(p) {
  const f = p.fotos?.['7d'] || p.ultima || {};
  const acoes = num(f.shares) * 4 + num(f.saved) * 3 + num(f.follows) * 5 + num(f.profile_visits) * 2 + num(f.comments ?? f.comentarios) * 2 + num(f.likes ?? f.curtidas);
  const alcance = num(f.reach);
  return { base: p.fotos?.['7d'] ? '7 dias' : `${f.horas ?? '?'} h`, alcance, acoes, nota: alcance ? Math.round(acoes / alcance * 1000) / 10 : null };
}
function destaques(pub) {
  const lista = Object.entries(pub).map(([id, p]) => ({ id, ...p, ...pontuar(p) })).filter(p => p.tipo !== 'STORY');
  const com = lista.filter(p => p.nota != null).sort((a, b) => b.nota - a.nota || b.alcance - a.alcance);
  const l = ['# Destaques automáticos do Instagram', '', `Atualizado em ${HOJE}. Nota = ações de valor por 100 contas alcançadas (compartilhamento ×4, salvamento ×3, seguidor ganho ×5, visita ao perfil ×2, comentário ×2, curtida ×1). Comparação em 7 dias quando disponível.`, ''];
  if (!com.length) l.push('Sem alcance por publicação disponível na API ainda (ver "Indisponível" em publicacoes.json).');
  else {
    l.push('| Posição | Publicação | Tipo | Origem | Base | Alcance | Ações | Nota |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
    com.forEach((p, i) => l.push(`| ${i + 1} | [${p.legenda.replace(/\|/g, '/').slice(0, 50)}](${p.link}) | ${p.tipo} | ${p.origem} | ${p.base} | ${p.alcance} | ${p.acoes} | ${p.nota} |`));
  }
  fs.writeFileSync(path.join(DIR, 'DESTAQUES.md'), l.join('\n') + '\n');
  return com;
}

// ---------- relatório semanal para o CMO ----------
function relatorio(pub, ranking) {
  const linhas = fs.existsSync(path.join(DIR, 'conta.csv')) ? fs.readFileSync(path.join(DIR, 'conta.csv'), 'utf8').trim().split('\n') : [];
  const cab = (linhas[0] || '').split(','), dias = linhas.slice(1).map(x => Object.fromEntries(x.split(',').map((v, i) => [cab[i], v])));
  const semana = dias.slice(-7), anterior = dias.slice(-14, -7);
  const soma = (arr, k) => arr.reduce((s, d) => s + (Number(d[k]) || 0), 0), ultimo = k => dias.at(-1)?.[k] ?? '—';
  const var_ = k => { const a = soma(semana, k), b = soma(anterior, k); return `${a}${anterior.length ? ` (semana anterior: ${b})` : ''}`; };
  const pctNS = soma(semana, 'alcance') ? Math.round(soma(semana, 'alcance_nao_seguidores') / soma(semana, 'alcance') * 100) + '%' : 'indisponível';
  const base = lerJSON(path.join(DIR, 'linha-de-base-2026-12-14.json'), null);
  const seteDias = AGORA - 7 * 864e5;
  const daSemana = Object.values(pub).filter(p => new Date(p.publicado_em) >= seteDias);
  const v = (p, k) => { const x = (p.fotos?.['48h'] || p.ultima || {})[k]; return typeof x === 'number' ? x : (x == null ? '—' : 'indisp.'); };
  const l = [`# Relatório semanal de marketing: Instagram (${HOJE})`, '', 'Para o CMO. Fonte: API oficial do Instagram (somente leitura). "indisp." = a API não fornece; "—" = ainda não coletado.', '',
    '## 1. Conta', '',
    `- Seguidores: ${ultimo('seguidores')}${base ? ` (linha de base 14/12: ${base.conta.seguidores})` : ''}; seguindo: ${ultimo('seguindo')}; publicações: ${ultimo('publicacoes')}.`,
    `- Alcance na semana (soma diária): ${var_('alcance')}. Parte de não seguidores: ${pctNS}.`,
    `- Visualizações: ${var_('visualizacoes')}. Interações: ${var_('interacoes')}. Contas engajadas: ${var_('contas_engajadas')}.`,
    `- Toques nos links do perfil (tráfego para o site): ${var_('toques_links')}.`, '',
    '## 2. Publicações da semana (48 h após publicar)', ''];
  if (!daSemana.length) l.push('Nenhuma publicação nova na semana (publicação automática suspensa até o próximo kit completo).');
  else {
    l.push('| Publicação | Tipo | Origem | Alcance | Visualizações | Compart. | Salvos | Seguidores ganhos | Visitas ao perfil | Retenção média (Reels) |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const p of daSemana) l.push(`| [${p.legenda.replace(/\|/g, '/').slice(0, 45)}](${p.link}) | ${p.tipo} | ${p.origem} | ${v(p, 'reach')} | ${v(p, 'views')} | ${v(p, 'shares')} | ${v(p, 'saved')} | ${v(p, 'follows')} | ${v(p, 'profile_visits')} | ${p.tipo === 'REELS' ? (typeof v(p, 'ig_reels_avg_watch_time') === 'number' ? `${(v(p, 'ig_reels_avg_watch_time') / 1000).toFixed(1)} s` : v(p, 'ig_reels_avg_watch_time')) : '—'} |`);
  }
  l.push('', '## 3. Melhor desempenho (automático)', '');
  if (!ranking.length) l.push('Ainda sem alcance por publicação na API.');
  else {
    ranking.slice(0, 3).forEach((p, i) => l.push(`${i + 1}. [${p.legenda.slice(0, 60)}](${p.link}): nota ${p.nota} (${p.acoes} ações em ${p.alcance} contas, base ${p.base}).`));
    if (ranking.length > 3) l.push('', `Menor nota: [${ranking.at(-1).legenda.slice(0, 60)}](${ranking.at(-1).link}) (${ranking.at(-1).nota}).`);
  }
  l.push('', '## 4. Limitações de medição', '',
    '- Alcance de não seguidores só existe no total da conta; por publicação a API não separa.',
    '- Seguidores por conteúdo: métrica "follows" (posts do feed e Stories); para Reels a API não informa.',
    '- Tráfego para o site: toques nos links do perfil (API) e visitas com `utm_source=instagram` no site (quando o link da bio tiver UTM).',
    ...(erros.size ? [`- Erros da API nesta coleta: ${[...erros].join(' | ')}`] : []));
  const f = path.join(REL, `marketing-${HOJE}.md`);
  fs.writeFileSync(f, l.join('\n') + '\n');
  console.log(`relatório: ${f}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let pub = lerJSON(path.join(DIR, 'publicacoes.json'), {});
  if (!arg('sem-coleta')) { if (!T || !U) { console.log('acompanhamento: sem credenciais'); process.exit(0); } pub = await coletar(); }
  const ranking = destaques(pub);
  if (SEGUNDA || arg('relatorio')) relatorio(pub, ranking);
}
