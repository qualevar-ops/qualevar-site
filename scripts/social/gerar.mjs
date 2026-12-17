// Gera as peças das redes sociais a partir do calendário editorial e dos dados publicados no site.
//   node scripts/social/gerar.mjs                 → peças dos próximos 7 dias do calendário
//   node scripts/social/gerar.mjs --slug X        → uma peça
//   node scripts/social/gerar.mjs --todas         → o calendário inteiro
// Opções: --dados <URL ou pasta> (padrão https://qualevar.com.br/assets/dados), --saida content/social,
//         --sem-video, --amostra (aceita dados de teste e carimba AMOSTRA em todas as artes).
// Saída por peça: slide-NN.png (feed 1080×1350), story.png (1080×1920), reel.mp4 (1080×1920), pin.png (1000×1500),
//                 meta.json (legendas por rede, link com UTM, fontes) e legenda.txt.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { COR, LOGO, FONTES, icone } from './marca.mjs';
import { SELECOES } from '../../src/metodologia.mjs';
import { nomeComercial } from '../../src/nomes.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const DADOS = arg('dados', 'https://qualevar.com.br/assets/dados'), SAIDA = arg('saida', 'content/social'), AMOSTRA = !!arg('amostra'), VIDEO = !arg('sem-video');
const SITE = 'https://qualevar.com.br', HANDLE = '@qualevar';
const cal = JSON.parse(fs.readFileSync('src/marketing/calendario.json', 'utf8'));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const realce = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const limpo = t => String(t).replace(/\*/g, '');
const fmt = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const dataDe = dia => { const d = new Date(cal.inicio + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + dia - 1); return d.toISOString().slice(0, 10); };
const hoje = new Date().toISOString().slice(0, 10);

// ---------- dados ----------
const cache = {};
async function dados(cat) {
  if (cache[cat]) return cache[cat];
  const fonte = `${DADOS}/${cat}.json`;
  const txt = /^https?:/.test(DADOS) ? await (await fetch(fonte)).text() : fs.readFileSync(fonte, 'utf8');
  const d = JSON.parse(txt);
  if (!AMOSTRA && (d.fonte?.id === 'fake' || /falso|teste/i.test(d.fonte?.nome || ''))) throw new Error(`${cat}: dados de teste recusados (use os dados publicados no site)`);
  return (cache[cat] = d);
}
const filtra = (d, s) => d.produtos.filter(p => p.rec && p[s.campo] != null && (!s.filtro || Object.entries(s.filtro).every(([k, v]) => p[k] === v)) && (!s.grupo_contem || String(p.grupo).includes(s.grupo_contem)));
const mediana = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const fonteTxt = d => `Fonte: ${d.fonte?.nome?.split(' — ')[0] || 'Inmetro'}${d.fonte?.data_referencia ? ' · dados de ' + d.fonte.data_referencia.split('-').reverse().join('/') : ''}`;

// Resolve slides calculados. Devolve null quando não há dados suficientes (a peça inteira é pulada).
async function resolver(s) {
  if (!['ranking', 'estatistica', 'medianas', 'selecao'].includes(s.tipo)) return s;
  if (s.tipo === 'selecao') {
    const d = await dados(s.cat), sel = SELECOES[s.cat].find(x => x.id === s.selecao), ord = sel.ordem;
    const cmp = (a, b) => { for (let i = 0; i < ord.length; i += 2) { const k = ord[i], dir = ord[i + 1] === 'desc' ? -1 : 1, x = a[k] ?? null, y = b[k] ?? null; if (x === y) continue; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : -1) * dir; } return 0; };
    const vistos = new Set(), ps = d.produtos.filter(p => p.rec && sel.filtro(p) && (!s.filtro || Object.entries(s.filtro).every(([k, v]) => p[k] === v))).sort(cmp).filter(p => { const k = nomeComercial(p, s.cat); if (vistos.has(k)) return false; vistos.add(k); return true; });
    if (ps.length < (s.n || 3)) return null;
    const det = p => (s.detalhes || []).map(k => k === 'tela' ? p.tela : k === 'taxa_nativa_hz' ? (p[k] ? p[k] + ' Hz' : '') : k === 'volume_l' ? (p[k] ? p[k] + ' L' : '') : k === 'capacidade_kg' ? (p[k] ? p[k] + ' kg' : '') : k === 'btu' ? (p[k] ? fmt(p[k]) + ' BTU' : '') : p[k]).filter(Boolean).join(' · ');
    return { ...s, itens: ps.slice(0, s.n || 3).map(p => ({ nome: nomeComercial(p, s.cat), sub: [p.modelo_ui, det(p)].filter(Boolean).join(' · ') })), total: ps.length, fonte: `Seleção "${sel.titulo}" do site · ${fonteTxt(d)}` };
  }
  const d = await dados(s.cat), casas = s.casas ?? (s.campo === 'kwh_ano' ? 0 : 1);
  if (s.tipo === 'medianas') {
    const barras = s.valores.map(v => { const ps = d.produtos.filter(p => p.rec && p[s.agrupar] === v && p[s.campo] != null); return ps.length >= 3 ? { rot: s.agrupar === 'polegadas' ? `${v}"` : `${fmt(v)} BTU`, v: mediana(ps.map(p => p[s.campo])), n: ps.length } : null; }).filter(Boolean);
    return barras.length >= 3 ? { ...s, barras, casas, fonte: fonteTxt(d) } : null;
  }
  const ps = filtra(d, s).sort((a, b) => s.ordem === 'desc' ? b[s.campo] - a[s.campo] : a[s.campo] - b[s.campo]);
  if (s.tipo === 'ranking') {
    if (ps.length < Math.max(s.n, 8)) return null; // ranking só com grupo minimamente comparável
    const ext = s.ordem === 'desc' ? ps.at(-1)[s.campo] : ps.at(-1)[s.campo];
    return { ...s, itens: ps.slice(0, s.n).map(p => ({ nome: p.nome, sub: p.grupo_rotulo, v: p[s.campo] })), ref: ext, total: ps.length, casas, fonte: fonteTxt(d) };
  }
  if (ps.length < 8) return null;
  const vals = ps.map(p => p[s.campo]), min = Math.min(...vals), max = Math.max(...vals);
  return { ...s, min, max, med: mediana(vals), total: ps.length, razao: min > 0 ? max / min : null, casas, fonte: fonteTxt(d) };
}

// ---------- artes ----------
const CSS = (v) => `${FONTES()}
*{box-sizing:border-box;margin:0}body{width:1080px;height:${v ? 1920 : 1350}px;overflow:hidden;font-family:I;color:${COR.tinta};-webkit-font-smoothing:antialiased}
.s{position:absolute;inset:0;display:flex;flex-direction:column;padding:${v ? '230px 84px 360px' : '84px 84px 72px'};background:${COR.papel}}
h1,h2,.num{font-family:A;font-stretch:110%;letter-spacing:-.025em;line-height:1.02;text-wrap:balance}
h1{font-size:${v ? 116 : 104}px;font-weight:820}h2{font-size:${v ? 74 : 66}px;font-weight:780;margin-bottom:34px}
em{font-style:normal;color:${COR.amarelo};background:linear-gradient(transparent 82%,#FFC83D40 82%)}
p{font-size:${v ? 42 : 38}px;line-height:1.38;color:#2A3446}
.tag{align-self:flex-start;display:inline-flex;align-items:center;gap:14px;background:${COR.amarelo};color:${COR.tinta};font:800 26px/1 A;font-stretch:112%;letter-spacing:.08em;text-transform:uppercase;padding:16px 26px 16px 20px;border-radius:12px 40px 40px 12px;margin-bottom:46px}
.tag:before{content:"";width:14px;height:14px;border-radius:50%;background:${COR.tinta};opacity:.85}
.rod{margin-top:auto;display:flex;align-items:center;gap:18px;font-size:26px;color:${COR.mudo}}.rod b{font:800 34px A;font-stretch:112%;color:${COR.tinta};letter-spacing:-.01em}
.rod .pg{margin-left:auto;font:700 26px A;letter-spacing:.06em}.fonte{font-size:22px;color:${COR.mudo};margin-top:22px}
.escuro{background:${COR.tinta};color:#fff}.escuro p{color:#B9C2D3}.escuro .rod,.escuro .rod b{color:#fff}
.azul{background:${COR.azul};color:#fff}.azul p{color:#DCE4FF}.azul .rod,.azul .rod b{color:#fff}
.s:not(.escuro):not(.azul)>:first-child{margin-top:auto}.txt h2{font-size:${v ? 88 : 80}px}.txt p{font-size:${v ? 50 : 46}px}.kick{font:800 28px A;font-stretch:112%;letter-spacing:.08em;text-transform:uppercase;color:${COR.azul};margin-bottom:14px}.deco{position:absolute;right:-70px;bottom:${v ? 300 : 120}px;opacity:.13}
.idx{font:800 ${v ? 190 : 170}px/0.8 A;font-stretch:115%;color:transparent;-webkit-text-stroke:3px ${COR.azul};margin-bottom:40px}
.it{display:flex;gap:28px;align-items:flex-start;padding:30px 0;border-top:2px solid ${COR.linha};font-size:${v ? 44 : 40}px;line-height:1.28;font-weight:560}
.it:last-child{border-bottom:2px solid ${COR.linha}}.ic{flex:none;width:60px;height:60px;border-radius:18px;display:grid;place-items:center;font:800 34px A;margin-top:-4px}
.ic.ok{background:${COR.okCl};color:${COR.ok}}.ic.no{background:${COR.alertaCl};color:${COR.alerta}}.ic.nb{background:${COR.azulCl};color:${COR.azul}}
.big{font:820 ${v ? 168 : 150}px/0.95 A;font-stretch:108%;letter-spacing:-.04em;color:${COR.azul};margin:10px 0 18px}.rot{font:700 40px A;margin-bottom:40px}
table{width:100%;border-collapse:separate;border-spacing:0 14px;font-size:${v ? 36 : 33}px}th{font:800 34px A;font-stretch:110%;padding:18px 22px;border-radius:16px;text-align:left}
th.a{background:${COR.azul};color:#fff}th.b{background:${COR.tinta};color:#fff}td{background:${COR.suave};padding:22px;vertical-align:top;line-height:1.25}
td.l{background:none;padding:22px 10px 22px 0;font:700 24px I;text-transform:uppercase;letter-spacing:.06em;color:${COR.mudo};width:22%}
.rk{display:grid;grid-template-columns:76px 1fr auto;gap:8px 26px;align-items:center;padding:24px 0;border-top:2px solid ${COR.linha}}
.rk .n{grid-row:span 2;width:76px;height:76px;border-radius:22px;background:${COR.tinta};color:${COR.amarelo};display:grid;place-items:center;font:820 40px A}
.rk:first-of-type .n{background:${COR.amarelo};color:${COR.tinta}}
.rk .m{font:760 36px/1.1 A;font-stretch:104%}.rk .v{font:820 44px A;text-align:right;white-space:nowrap}.rk .v small{font:600 22px I;color:${COR.mudo};margin-left:6px}
.rk .bar{grid-column:2/4;height:12px;background:${COR.suave};border-radius:6px}.rk .bar i{display:block;height:100%;border-radius:6px;background:${COR.ok}}
.faixa{position:relative;height:34px;margin:150px 0 130px;border-radius:17px;background:linear-gradient(90deg,${COR.ok},${COR.amarelo},${COR.alerta})}
.mk{position:absolute;top:-104px;transform:translateX(-50%);text-align:center;font:800 40px A;white-space:nowrap}.mk small{display:block;font:600 22px I;color:${COR.mudo}}
.mk.b{top:56px}.mk:after{content:"";position:absolute;left:50%;top:84px;width:4px;height:30px;background:${COR.tinta};transform:translateX(-50%)}.mk.b:after{top:-40px}.mk.e:after{left:2px}.mk.d:after{left:auto;right:0}
.bars{display:flex;flex-direction:column;gap:22px}.br{display:grid;grid-template-columns:170px 1fr;gap:20px;align-items:center;font:760 36px A}
.br .t{height:66px;background:${COR.azul};border-radius:0 16px 16px 0;display:flex;align-items:center;justify-content:flex-end;padding-right:22px;color:#fff;font-size:32px}
.btn{align-self:flex-start;margin-top:56px;display:flex;align-items:center;gap:20px;background:#fff;color:${COR.tinta};border-radius:999px;padding:26px 44px;font:800 40px A;font-stretch:108%}
.amostra{position:absolute;top:30px;right:30px;background:#E5484D;color:#fff;font:800 24px A;padding:10px 18px;border-radius:10px;letter-spacing:.1em;z-index:9}
.prog{position:absolute;z-index:5;top:120px;left:84px;right:84px;display:flex;gap:10px}.prog i{flex:1;height:8px;border-radius:4px;background:#0E172622}.prog i.on{background:${COR.azul}}
.escuro .prog i,.azul .prog i{background:#ffffff40}.escuro .prog i.on,.azul .prog i.on{background:#fff}
@keyframes up{from{opacity:0;transform:translateY(60px)}to{opacity:1;transform:none}}@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
.anim .a{animation:up .7s cubic-bezier(.2,.8,.2,1) both}.anim .g{transform-origin:left;animation:grow 1s .5s cubic-bezier(.2,.8,.2,1) both}.anim .p{animation:pop .7s both}`;

const rod = (i, n, fonte) => `${fonte ? `<div class="fonte a" style="animation-delay:.9s">${esc(fonte)}</div>` : ''}<div class="rod">${LOGO(48)}<b>Qual Levar</b><span>${HANDLE}</span>${n ? `<span class="pg">${i}/${n}</span>` : ''}</div>`;
const d = (k) => `style="animation-delay:${k}s"`;

function slideHTML(s, peca, i, n, v) {
  const cat = peca.cat || 'geral';
  switch (s.tipo) {
    case 'capa': return `<div class="s escuro"><div class="deco">${icone(cat, '#fff', v ? 560 : 480)}</div><span class="tag a">${esc(s.kicker)}</span><h1 class="a" ${d(.15)}>${realce(s.titulo)}</h1>${s.sub ? `<p class="a" style="animation-delay:.35s;margin-top:36px;font-size:${v ? 46 : 42}px">${esc(s.sub)}</p>` : ''}${rod(i, n)}</div>`;
    case 'texto': return `<div class="s txt">${s.n ? `<div class="idx a">${String(s.n).padStart(2, '0')}</div>` : ''}<h2 class="a" ${d(.12)}>${realce(s.titulo)}</h2><p class="a" ${d(.3)}>${esc(s.corpo)}</p>${rod(i, n)}</div>`;
    case 'lista': return `<div class="s"><h2 class="a">${realce(s.titulo)}</h2>${s.itens.map((it, k) => `<div class="it a" ${d(.2 + k * .18)}><span class="ic ${it.ok === true ? 'ok' : it.ok === false ? 'no' : 'nb'}">${it.ok === true ? '✓' : it.ok === false ? '✕' : k + 1}</span><span>${esc(it.t)}</span></div>`).join('')}${rod(i, n)}</div>`;
    case 'dado': return `<div class="s"><div class="big p">${esc(s.numero)}</div><div class="rot a" ${d(.3)}>${esc(s.rotulo)}</div><p class="a" ${d(.5)}>${esc(s.corpo)}</p>${rod(i, n)}</div>`;
    case 'vs': return `<div class="s"><h2 class="a">${realce(s.titulo)}</h2><table><tr class="a" ${d(.15)}><td class="l"></td><th class="a">${esc(s.colunas[0])}</th><th class="b">${esc(s.colunas[1])}</th></tr>${s.linhas.map((r, k) => `<tr class="a" ${d(.3 + k * .15)}><td class="l">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>${rod(i, n)}</div>`;
    case 'ranking': { const ref = Math.max(s.ref, ...s.itens.map(x => x.v));
      const [t1, t2] = s.titulo.split(' · ');
      return `<div class="s">${t2 ? `<div class="kick a">${esc(t2)}</div>` : ''}<h2 class="a" style="font-size:${v ? 70 : 64}px;margin-bottom:20px">${esc(t1)}</h2>${s.itens.map((it, k) => `<div class="rk a" ${d(.15 + k * .15)}><div class="n">${k + 1}</div><div class="m">${esc(it.nome)}</div><div class="v">${fmt(it.v, s.casas)}<small>${esc(s.unidade)}</small></div><div class="bar"><i class="g" style="width:${Math.max(6, it.v / ref * 100).toFixed(1)}%;animation-delay:${.4 + k * .15}s"></i></div></div>`).join('')}<p class="a" style="animation-delay:1.1s;font-size:26px;margin-top:22px">${s.ordem === 'desc' ? 'Maior é melhor' : 'Menor é melhor'}. Barra em relação ao modelo de ${s.ordem === 'desc' ? 'menor' : 'maior'} valor entre ${fmt(s.total)} do grupo.</p>${rod(i, n, s.fonte)}</div>`; }
    case 'estatistica': { const pos = x => ((x - s.min) / (s.max - s.min || 1) * 100).toFixed(1);
      return `<div class="s"><h2 class="a">${esc(s.titulo)}</h2><p class="a" ${d(.15)}>Entre <b>${fmt(s.total)} modelos</b> comparáveis, o que mais consome registra <b>${fmt(s.max, s.casas)} ${esc(s.unidade)}</b>${s.razao && s.razao >= 1.15 ? ` — <b>${fmt(s.razao, 1)} vezes</b> o que menos consome` : ''}.</p>
        <div class="faixa g"><div class="mk e p" style="left:0%;transform:none;text-align:left;animation-delay:.8s">${fmt(s.min, s.casas)}<small>menor</small></div><div class="mk b p" style="left:${pos(s.med)}%;animation-delay:1s">${fmt(s.med, s.casas)}<small>mediana</small></div><div class="mk d p" style="left:100%;transform:translateX(-100%);text-align:right;animation-delay:1.2s">${fmt(s.max, s.casas)}<small>maior</small></div></div>
        <p class="a" ${d(1.3)}>Mesma categoria, mesmo tamanho: escolher bem aparece na conta todo mês.</p>${rod(i, n, s.fonte)}</div>`; }
    case 'medianas': { const mx = Math.max(...s.barras.map(b => b.v));
      return `<div class="s"><h2 class="a">${esc(s.titulo)}</h2><div class="bars">${s.barras.map((b, k) => `<div class="br a" ${d(.15 + k * .12)}><span>${esc(b.rot)}</span><div class="t g" style="width:${Math.max(28, b.v / mx * 100).toFixed(1)}%;animation-delay:${.3 + k * .12}s">${fmt(b.v, s.casas)}</div></div>`).join('')}</div><p class="a" style="animation-delay:1s;font-size:26px;margin-top:30px">Mediana do consumo em ${esc(s.unidade)} entre os modelos de cada grupo.</p>${rod(i, n, s.fonte)}</div>`; }
    case 'selecao': { const [t1, t2] = s.titulo.split(' · ');
      return `<div class="s">${t2 ? `<div class="kick a">${esc(t2)}</div>` : ''}<h2 class="a" style="font-size:${v ? 70 : 64}px;margin-bottom:20px">${esc(t1)}</h2>${s.itens.map((it, k) => `<div class="rk a" ${d(.15 + k * .15)}><div class="n">${k + 1}</div><div class="m">${esc(it.nome)}</div><div></div><div class="mini" style="grid-column:2/4;font-size:24px;color:${COR.mudo}">${esc(it.sub)}</div></div>`).join('')}<p class="a" style="animation-delay:1s;font-size:26px;margin-top:22px">Ordem pelos critérios do Qual Levar, entre ${fmt(s.total)} modelos da seleção. Sem patrocínio.</p>${rod(i, n, s.fonte)}</div>`; }
    case 'cta': return `<div class="s azul"><div class="deco">${icone(cat, '#fff', v ? 560 : 480)}</div><span class="tag a">Qual Levar</span><h1 class="a" style="animation-delay:.15s;font-size:${v ? 100 : 88}px">${realce(s.titulo)}</h1><p class="a" style="animation-delay:.35s;margin-top:30px">${esc(s.corpo)}</p><div class="btn p" style="animation-delay:.6s">${LOGO(52)} qualevar.com.br</div><p class="a" style="animation-delay:.8s;font-size:28px;margin-top:30px">Link na bio · sem patrocínio no ranking</p>${rod(i, n)}</div>`;
  }
  throw new Error('tipo de slide desconhecido: ' + s.tipo);
}
const pagina = (corpo, v, anim) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS(v)}</style></head><body class="${anim ? 'anim' : ''}">${corpo}${AMOSTRA ? '<div class="amostra">AMOSTRA · DADOS DE TESTE</div>' : ''}</body></html>`;

// ---------- legendas ----------
const REDES = ['instagram', 'facebook', 'tiktok', 'youtube', 'pinterest'];
function legendas(peca) {
  const tags = [...new Set([...(peca.hashtags || []), 'qualevar'])].map(h => '#' + h);
  const link = r => `${SITE}${peca.link}?utm_source=${r}&utm_medium=social&utm_campaign=${peca.slug}`;
  const titulo = limpo(peca.slides[0].titulo);
  return {
    instagram: `${titulo}\n\n${peca.legenda}\n\n👉 Compare os modelos no Qual Levar: link na bio.\n\n${tags.join(' ')}`,
    facebook: `${titulo}\n\n${peca.legenda}\n\nCompare os modelos: ${link('facebook')}`,
    tiktok: `${titulo} ${tags.slice(0, 5).join(' ')}`,
    youtube: { titulo: `${titulo} #shorts`.slice(0, 100), descricao: `${peca.legenda}\n\nCompare os modelos: ${link('youtube')}\n\n${tags.join(' ')}` },
    pinterest: { titulo: titulo.slice(0, 100), descricao: `${peca.legenda} ${tags.slice(0, 4).join(' ')}`.slice(0, 500), link: link('pinterest') },
    links: Object.fromEntries(REDES.map(r => [r, link(r)]))
  };
}

// ---------- vídeo: quadros determinísticos (animações pausadas e posicionadas quadro a quadro) ----------
async function video(pg, slides, peca, dir) {
  const DUR = slides.map(s => s.tipo === 'capa' ? 3.2 : s.tipo === 'cta' ? 3.4 : s.tipo === 'ranking' ? 5.2 : 4.4), FPS = 30;
  const cenas = slides.map((s, k) => `<div class="cena" style="display:none">${slideHTML(s, peca, 0, 0, true).replace('<div class="s', `<div class="prog">${slides.map((_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</div><div class="s`)}</div>`).join('');
  await pg.setViewportSize({ width: 1080, height: 1920 });
  await pg.setContent(pagina(cenas, true, true)); await pg.evaluate(() => document.fonts.ready);
  const fdir = path.join(dir, '.quadros'); fs.mkdirSync(fdir, { recursive: true });
  let q = 0;
  for (let k = 0; k < slides.length; k++) {
    const n = Math.round(DUR[k] * FPS);
    await pg.evaluate(k => document.querySelectorAll('.cena').forEach((c, j) => c.style.display = j === k ? 'block' : 'none'), k);
    for (let f = 0; f < n; f++) {
      await pg.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), f / FPS * 1000);
      await pg.screenshot({ path: path.join(fdir, `${String(q++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(fdir, '%05d.jpg'), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
    '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', path.join(dir, 'reel.mp4')]);
  fs.rmSync(fdir, { recursive: true });
  return DUR.reduce((a, b) => a + b, 0);
}

// ---------- execução ----------
let pecas = cal.pecas.map(p => ({ ...p, data: dataDe(p.dia) }));
if (arg('slug')) pecas = pecas.filter(p => p.slug === arg('slug'));
else if (!arg('todas')) { const fim = new Date(Date.now() + (Number(arg('dias', 7)) - 1) * 864e5).toISOString().slice(0, 10); pecas = pecas.filter(p => p.data >= hoje && p.data <= fim); }
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1350 } });
const relatorio = [];
for (const peca of pecas) {
  const dir = path.join(SAIDA, `${peca.data}-${peca.slug}`);
  const slides = []; let falta = false;
  for (const s of peca.slides) { const r = await resolver(s); if (!r) { falta = true; break; } slides.push(r); }
  if (falta) { relatorio.push({ slug: peca.slug, status: 'pulada', motivo: 'dados insuficientes para um grupo comparável' }); console.log(`- ${peca.slug}: pulada (dados insuficientes)`); continue; }
  fs.mkdirSync(dir, { recursive: true });
  const arquivos = [];
  await pg.setViewportSize({ width: 1080, height: 1350 });
  for (let k = 0; k < slides.length; k++) {
    await pg.setContent(pagina(slideHTML(slides[k], peca, k + 1, slides.length, false), false, false)); await pg.evaluate(() => document.fonts.ready);
    const f = `slide-${String(k + 1).padStart(2, '0')}.png`; await pg.screenshot({ path: path.join(dir, f) }); arquivos.push(f);
  }
  await pg.setViewportSize({ width: 1080, height: 1920 });
  const capa = slides[0], cta = slides.at(-1);
  await pg.setContent(pagina(slideHTML({ ...capa, sub: capa.sub }, peca, 0, 0, true), true, false)); await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(dir, 'story.png') }); arquivos.push('story.png');
  await pg.setContent(pagina(slideHTML(cta, peca, 0, 0, true), true, false)); await pg.screenshot({ path: path.join(dir, 'story-cta.png') }); arquivos.push('story-cta.png');
  // Pinterest: 1000×1500 (2:3) a partir da capa vertical, recortada sem distorcer
  await pg.setViewportSize({ width: 1080, height: 1620 });
  await pg.setContent(pagina(slideHTML(capa, peca, 0, 0, false).replace('padding:', 'padding:'), false, false).replace('height:1350px', 'height:1620px')); await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(dir, 'pin.png') }); arquivos.push('pin.png');
  let duracao = null;
  if (VIDEO && peca.video) { duracao = await video(pg, slides, peca, dir); arquivos.push('reel.mp4'); }
  const leg = legendas(peca);
  const anterior = fs.existsSync(path.join(dir, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) : {}; // regerar não apaga status de publicação/agendamento
const meta = { slug: peca.slug, data: peca.data, cat: peca.cat, titulo: limpo(capa.titulo), arquivos, duracao_video_s: duracao, legendas: leg,
    fontes: [...new Set(slides.map(s => s.fonte).filter(Boolean))], gerado_em: new Date().toISOString(), amostra: AMOSTRA,
    status: Object.fromEntries(REDES.map(r => [r, anterior.status?.[r] || 'pendente'])), ...(anterior.publicacoes && { publicacoes: anterior.publicacoes }), ...(anterior.agendamentos && { agendamentos: anterior.agendamentos }) };
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  fs.writeFileSync(path.join(dir, 'legenda.txt'), leg.instagram + '\n');
  relatorio.push({ slug: peca.slug, data: peca.data, status: 'gerada', arquivos: arquivos.length, video: !!duracao });
  console.log(`✓ ${peca.data} ${peca.slug}: ${arquivos.length} arquivos${duracao ? `, vídeo de ${duracao.toFixed(1)} s` : ''}`);
}
await b.close();
fs.mkdirSync(SAIDA, { recursive: true });
fs.writeFileSync(path.join(SAIDA, 'ultima-geracao.json'), JSON.stringify({ em: new Date().toISOString(), dados: DADOS, amostra: AMOSTRA, pecas: relatorio }, null, 1));
