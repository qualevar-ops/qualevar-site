// Ferramentas do Qual Levar no navegador: busca, assistente de compra, ordenação de listas,
// comparação, calculadora de tela e custo de energia. Sem cookies; preferências ficam no próprio navegador.
import { kwhAno, economia, fmt } from './motor.js?v=mxffb498';
import { slugify } from './lib.js?v=mxffb498';
import { ASSISTENTES, recomendar } from './assistente.js?v=mxffb498';
import { telaParaDistancia } from './metodologia.js?v=mxffb498';
import { cartao, ico } from './vitrine.js?v=mxffb498';
import { catalogoPerfil, grade, painelCatalogo, ligarPainel, codificar, jornadaPagina, perfilProduto, comparacaoPratica, soDiferencas, adqDe, resumoDe, marcasPagina, alternarMarca } from './escolha.js?v=mxffb498';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem('ql_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('ql_' + k, JSON.stringify(v)); } catch { } } };
const cache = {};
const carregar = url => cache[url] ||= fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const dados = id => carregar(`/assets/dados/${id}.json`);
const falha = el => { el.innerHTML = '<p class="notice">Não foi possível carregar os dados agora. Tente recarregar a página.</p>'; };

// ---------- Busca ----------
const norm = s => slugify(s || '').replace(/-/g, ' ');
const SINON = { tv: 'televisores', televisao: 'televisores', televisor: 'televisores', geladeira: 'geladeiras', refrigerador: 'geladeiras', frigobar: 'frigobar', lavadora: 'lavadoras', maquina: 'lavadoras', tanquinho: 'tanquinho', microondas: 'micro-ondas', micro: 'micro-ondas', ar: 'ar-condicionado', split: 'ar-condicionado', btu: 'btu' };
function pontuar(item, termos, cats) {
  const [id, nome, cat, tit, met, rec, vari] = item;
  const hay = norm(`${nome} ${tit} ${cats[cat] || ''} ${cat} ${vari}`), cod = (nome + ' ' + vari).toUpperCase().replace(/[^A-Z0-9]/g, '');
  let s = 0;
  for (const t of termos) {
    const tc = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (tc.length >= 4 && cod.includes(tc)) s += 6;
    else if (hay.split(' ').includes(t) || (SINON[t] && hay.includes(SINON[t]))) s += 2;
    else if (t.length >= 3 && hay.includes(t)) s += 1;
    else return 0;
  }
  return s + (rec ? 1 : 0);
}
// Busca por necessidade: frases do dia a dia levam direto à seleção certa.
const NECESSIDADES = [
  [/futebol|esporte|jogo de futebol|campeonato/, '/televisores/selecao/esportes-120hz/', 'TVs para esportes', '120 Hz nativos: bola e câmera mais nítidas'],
  [/ps5|playstation|xbox|videogame|video game|jogar|gamer|games?\b/, '/televisores/selecao/para-videogame/', 'TVs prontas para videogame', '120 Hz nativos, HDMI 2.1 e VRR'],
  [/filme|cinema|netflix|serie|sala escura/, '/televisores/selecao/oled/', 'TVs OLED para filmes', 'Preto perfeito na sala escura'],
  [/sala clara|muita luz|claridade/, '/televisores/selecao/mini-led/', 'TVs Mini LED para sala clara', 'Brilho alto e bom contraste'],
  [/(geladeira|refrigerador).*(familia|4 pessoas|quatro pessoas|casal com filhos)|(familia|4 pessoas|quatro pessoas).*(geladeira|refrigerador)/, '/geladeiras/selecao/familia-4-pessoas/', 'Geladeiras para família de 4', 'Capacidade certa para o dia a dia'],
  [/falta de (luz|energia)|queda de (luz|energia)|acaba a luz/, '/geladeiras/selecao/quedas-de-energia/', 'Geladeiras que seguram o frio', 'Mais horas sem energia'],
  [/(lavadora|maquina de lavar|lavar roupa).*(familia|grande|5 pessoas|cinco pessoas)|familia grande.*lav/, '/lavadoras/selecao/familia-4-pessoas/', 'Lavadoras para família', 'Capacidade de 11 kg ou mais'],
  [/lava e seca|secar roupa|sem varal|nao tenho varal/, '/lavadoras/selecao/lava-e-seca/', 'Lava e seca', 'Para quem não tem onde estender'],
  [/economizar agua|economia de agua|gasta menos agua/, '/lavadoras/selecao/economia-de-agua/', 'Lavadoras que gastam menos água', 'Litros por quilo medidos pelo Inmetro'],
  [/\b(ar|split)\b.*\bquarto|\bquarto\b.*\b(ar|split)\b/, '/ar-condicionado/selecao/quarto-ate-12m2/', 'Ar-condicionado para quarto', 'Para ambientes de até 12 m²'],
  [/quente e frio|aquecer|inverno/, '/ar-condicionado/selecao/quente-e-frio/', 'Ar quente e frio', 'Resfria no verão e aquece no inverno'],
  [/micro.?ondas.*(pequeno|compacto|kitnet|apartamento pequeno)/, '/micro-ondas/selecao/compactos/', 'Micro-ondas compactos', 'Para pouco espaço'],
];
function intencoes(q) {
  const t = norm(q); const out = NECESSIDADES.filter(([r]) => r.test(t)).map(([, href, titulo, desc]) => ({ href, titulo, desc }));
  if (/ate r?\$? ?\d|ate \d+ reais|orcamento|barat/.test(t)) out.push({ href: '/ofertas/', titulo: 'Busca por orçamento', desc: 'Os preços verificados das lojas estão chegando; por enquanto, compare pelos recursos' });
  return out.slice(0, 3);
}
// Tolerância a erros de digitação: troca termos desconhecidos pelo mais próximo (até 1 letra de diferença).
function lev(a, b) { if (Math.abs(a.length - b.length) > 1) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
let VOCAB = null;
function corrigir(termos, idx) {
  VOCAB ||= new Set(idx.itens.flatMap(it => norm(`${it[1]} ${it[3]}`).split(' ')).filter(w => w.length >= 4 && !/\d/.test(w)));
  let mudou = false;
  const novos = termos.map(t => { if (t.length < 4 || VOCAB.has(t) || /\d/.test(t)) return t; for (const v of VOCAB) if (lev(t, v) === 1) { mudou = true; return v; } return t; });
  return mudou ? novos : null;
}
async function procurar(q) {
  const idx = await carregar('/assets/busca.json');
  const cats = Object.fromEntries(idx.categorias.map(c => [c.id, norm(c.nome)]));
  const termos = norm(q).split(' ').filter(t => t && !['de', 'da', 'do', 'para', 'com', 'e', 'a', 'o'].includes(t));
  if (!termos.length) return { idx, res: [] };
  let res = idx.itens.map(it => ({ it, s: pontuar(it, termos, cats) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s), corrigido = null;
  if (!res.length) { const c = corrigir(termos, idx); if (c) { corrigido = c.join(' '); res = idx.itens.map(it => ({ it, s: pontuar(it, c, cats) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s); } }
  return { idx, res, corrigido };
}
function sugestoes() {
  for (const inp of $$('input[data-sugg]')) {
    const box = inp.parentElement.querySelector('.sugg'); let t;
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => {
      if (inp.value.trim().length < 2) { box.style.display = 'none'; return; }
      try {
        const { idx, res } = await procurar(inp.value);
        const nomes = Object.fromEntries(idx.categorias.map(c => [c.id, c.nome]));
        const ints = intencoes(inp.value);
        box.innerHTML = ints.map(i => `<a href="${i.href}" class="sugg-int"><span><b>${esc(i.titulo)}</b><br><small style="color:var(--mute)">${esc(i.desc)}</small></span></a>`).join('') + res.slice(0, ints.length ? 4 : 6).map(({ it }) => `<a href="/${it[2]}/${it[0]}/"><span><b>${esc(it[3] || it[1])}</b><br><small style="color:var(--mute)">${esc(it[1])} · ${esc(nomes[it[2]])}</small></span></a>`).join('') + (res.length ? `<a href="/buscar/?q=${encodeURIComponent(inp.value)}"><span>Ver todos os ${res.length} resultados</span></a>` : '<a><span class="fine">Nada encontrado. Tente a marca, o tamanho ou o código do modelo.</span></a>');
        if (ints.length && !res.length) box.innerHTML = box.innerHTML.replace(/<a><span class="fine">Nada encontrado[\s\S]*$/, '');
        box.style.display = 'block';
      } catch { box.style.display = 'none'; }
    }, 150); });
    inp.addEventListener('blur', () => setTimeout(() => box.style.display = 'none', 200));
  }
}
async function paginaBusca() {
  const out = $('#resultados'); if (!out) return;
  const q = new URLSearchParams(location.search).get('q') || '';
  $$('input[name=q]').forEach(i => i.value = q);
  if (!q.trim()) { out.innerHTML = '<p class="muted">Digite o que procura: tipo de produto, marca, tamanho ou código do modelo.</p>'; return; }
  try {
    const { idx, res, corrigido } = await procurar(q);
    const nomes = Object.fromEntries(idx.categorias.map(c => [c.id, c.nome]));
    const ints = intencoes(q);
    const topo = (ints.length ? `<div class="ints">${ints.map(i => `<a class="int" href="${i.href}"><b>${esc(i.titulo)}</b><span>${esc(i.desc)}</span><em>Ver os modelos indicados →</em></a>`).join('')}</div>` : '') + (corrigido ? `<p class="fine">Mostrando resultados para <b>${esc(corrigido)}</b>.</p>` : '');
    if (!res.length && ints.length) { out.innerHTML = topo; return; }
    if (!res.length) { out.innerHTML = `<p>Nenhum resultado para <b>${esc(q)}</b>.</p><p class="muted">Dicas: busque só a marca (“Brastemp”), o tamanho (“55 polegadas”, “12000 btu”) ou parte do código do modelo. Categorias: ${idx.categorias.map(c => `<a href="/${c.id}/">${esc(c.nome)}</a>`).join(' · ')}.</p>`; return; }
    const porCat = {}; for (const r of res) (porCat[r.it[2]] ||= []).push(r.it);
    out.innerHTML = topo + `<p class="fine">${res.length} resultado${res.length > 1 ? 's' : ''} para <b>${esc(q)}</b>${res.length > 60 ? ' (mostrando os 60 mais relevantes por categoria)' : ''}.</p>` + Object.entries(porCat).map(([c, its]) => `<h2 style="margin-top:28px">${esc(nomes[c])} <small style="color:var(--mute)">(${its.length})</small> <a class="pill" href="/${c}/#assistente">Usar o assistente</a></h2><div class="alt" style="margin-top:10px">${its.slice(0, 60).map(it => `<a href="/${c}/${it[0]}/"><b>${esc(it[3] || it[1])}</b><span>${esc(it[1])}${it[5] ? '' : ' · fora das recomendações (dados incompletos)'}</span></a>`).join('')}</div>`).join('');
  } catch { falha(out); }
}

// ---------- Comparação ----------
const lista = () => store.get('cmp', []);
function bandeja() {
  const tray = $('#tray'); if (!tray) return;
  const l = lista();
  $$('[data-cmp]').forEach(b => { const on = l.includes(b.dataset.cmp); if (b.type === 'checkbox') b.checked = on; else { b.textContent = on ? '✓ Na comparação' : '+ Comparar'; b.setAttribute('aria-pressed', on); } });
  tray.hidden = !l.length || location.pathname.startsWith('/comparar');
  if (l.length) {
    const c = l[0].split(':')[0];
    $('#trayTxt').textContent = `${l.length} ${l.length > 1 ? 'produtos' : 'produto'} para comparar`;
    $('#trayGo').href = `/comparar/?c=${c}&ids=${l.map(x => x.split(':')[1]).join(',')}`;
  }
}
function botoesComparar() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cmp]'); if (!b) return;
    let l = lista(); const v = b.dataset.cmp, c = v.split(':')[0];
    if (l.includes(v)) l = l.filter(x => x !== v);
    else { if (l.length && l[0].split(':')[0] !== c) l = []; l.push(v); if (l.length > 4) l.shift(); }
    store.set('cmp', l); bandeja();
  });
  $('#trayClear')?.addEventListener('click', () => { store.set('cmp', []); bandeja(); });
  bandeja();
}
async function paginaComparar() {
  const out = $('#comparacao'); if (!out) return;
  const sp = new URLSearchParams(location.search);
  let c = sp.get('c'), ids = (sp.get('ids') || '').split(',').filter(Boolean);
  if (!c && lista().length) { c = lista()[0].split(':')[0]; ids = lista().map(x => x.split(':')[1]); }
  if (!c || ids.length < 2) { if (ids.length === 1) out.insertAdjacentHTML('afterbegin', '<p class="callout">Adicione pelo menos mais um produto da mesma categoria.</p>'); return; }
  try {
    const d = await dados(c), pf = d.perfil, tarifa = store.get('tarifa', 1);
    const ps = ids.map(id => d.produtos.find(p => p.id === id)).filter(Boolean);
    if (ps.length < 2) { out.innerHTML = '<p class="notice">Algum desses modelos não está mais no catálogo.</p>'; return; }
    const misto = pf.separar_por && new Set(ps.map(p => p[pf.separar_por])).size > 1;
    const linhas = d.atributos.filter(a => !['marca', 'modelo_ui'].includes(a.id) && ps.some(p => p[a.id] != null)).map(a => {
      const vals = ps.map(p => p[a.id]); let best = null;
      if (a.melhor && vals.every(v => typeof v === 'number')) best = a.melhor === 'menor' ? Math.min(...vals) : Math.max(...vals);
      return `<tr><th>${esc(a.label)}${a.origem === 'declarado' ? ' <span class="tag o-declarado">declarado</span>' : ''}</th>${ps.map(p => { const v = p[a.id]; const txt = v == null ? '—' : (typeof v === 'number' ? fmt(v, Number.isInteger(v) ? 0 : (Math.abs(v) < 1 ? 2 : 1)) : v) + (a.unidade && v != null ? ' ' + a.unidade : ''); return `<td${best != null && v === best && new Set(vals).size > 1 ? ' class="best"' : ''}>${esc(txt)}</td>`; }).join('')}</tr>`;
    }).join('');
    const comKwh = ps.filter(p => kwhAno(p, pf)).sort((a, b) => kwhAno(a, pf) - kwhAno(b, pf));
    const e = !misto && comKwh.length >= 2 ? comKwh.slice(1).map(p => ({ p, e: economia(comKwh[0], p, pf, tarifa, 5) })).filter(x => x.e) : [];
    out.innerHTML = `<p class="lead" style="margin-top:0">Destacamos em verde o melhor valor de cada linha. Não elegemos um vencedor geral: o melhor depende do que pesa mais para você.</p>` +
      (misto ? `<div class="callout warn">${ico('alerta')}<p>Estes modelos têm etiquetas de metodologias diferentes (${esc([...new Set(ps.map(p => p[pf.separar_por]))].join(' e '))}): os consumos não são comparáveis entre si.</p></div>` : '') +
      e.map(({ p, e }) => `<div class="callout ok">${ico('info')}<p><b>${esc(comKwh[0].nome)}</b> gasta ${fmt(Math.round(e.kwh_ano))} kWh por ano a menos que o ${esc(p.nome)}: cerca de R$ ${fmt(Math.round(e.rs_ano))} por ano, ou R$ ${fmt(Math.round(e.rs_periodo))} em ${e.anos} anos com energia a R$ ${fmt(tarifa, 2)}/kWh.</p></div>`).join('') +
      `<div class="scroll" style="margin-top:16px"><table class="cmp"><thead><tr><th></th>${ps.map(p => `<th><a href="/${c}/${p.id}/">${esc(p.titulo || p.nome)}</a><br><small style="font-weight:400;color:var(--mute)">${esc(p.nome)}</small></th>`).join('')}</tr></thead><tbody>${linhas}</tbody></table></div>
      <p class="fine" style="margin-top:8px">Fonte: ${esc(d.fonte.nome)}, coleta de ${esc(d.fonte.coletado_em)}. “Declarado” é texto do fabricante no registro, não medição.</p>`;
    const pr = comparacaoPratica(c, ps); if (pr) { out.insertAdjacentHTML('afterbegin', pr); soDiferencas(out); }
  } catch { falha(out); }
}

// ---------- Assistente de compra ----------
const NV = { essencial: 'Essencial', importante: 'Importante', 'bom ter': 'Bom ter' };
async function assistentes() {
  for (const box of $$('[data-assistente]')) {
    const c = box.dataset.assistente, A = ASSISTENTES[c]; if (!A) continue;
    let d; try { d = await dados(c); } catch { falha(box); continue; }
    const base = d.produtos.filter(p => p.rec), qs = A.perguntas;
    let st = store.get('as_' + c, {}), passo = 0, mostrarTodos = false;
    const resp = () => Object.fromEntries(qs.map(q => [q.id, st[q.id]]));
    const completo = () => qs.every(q => st[q.id] != null);
    const pergunta = () => {
      const q = qs[passo];
      box.innerHTML = `<div class="as-prog"><span>Pergunta ${passo + 1} de ${qs.length}</span><div class="as-bar"><span style="width:${(passo / qs.length * 100).toFixed(0)}%"></span></div></div>
        <div class="as-q"><h2 tabindex="-1">${esc(q.texto)}</h2>${q.ajuda ? `<p class="fine">${esc(q.ajuda)}</p>` : ''}
        <div class="as-ops">${q.opcoes.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="${st[q.id] === o.v}">${esc(o.t)}</button>`).join('')}</div></div>
        <div class="as-nav">${passo ? '<button class="lnk" type="button" data-volta>← Voltar</button>' : '<span></span>'}${completo() ? '<button class="lnk" type="button" data-fim>Ver resultado →</button>' : ''}</div>`;
    };
    const resultado = () => {
      const r = recomendar(c, resp(), { produtos: base, regra: d.regra_capacidade, tarifa: store.get('tarifa', 1) });
      const n = mostrarTodos ? 30 : 6;
      box.innerHTML = `<div class="as-res"><div class="as-prog"><span>Seu resultado</span><div class="as-bar"><span style="width:100%"></span></div><button class="lnk" type="button" data-refaz>Refazer</button></div>
        <div class="as-sum"><span class="k">Para o seu caso</span><h3 tabindex="-1">${esc(r.titulo)}</h3></div>
        <div class="as-cols"><div><h3>O que priorizar e por quê</h3><ul class="prio">${r.prioridades.map(p => `<li><span class="nv nv-${p.nivel.split(' ')[0]}">${NV[p.nivel]}</span><b>${esc(p.titulo)}</b><p>${esc(p.texto)}</p></li>`).join('')}</ul></div>
        <div><h3>O que não vale pagar a mais</h3><ul class="nao">${r.naoPagar.map(x => `<li>${ico('x')}<div><b>${esc(x.titulo)}</b><p>${esc(x.texto)}</p></div></li>`).join('')}</ul></div></div>
        ${r.opcoes?.length ? `<h3 class="as-h">Nossa sugestão</h3><div class="ops3">${r.opcoes.map(o => `<div class="op op-${o.tipo}"><span class="op-l">${esc(o.rotulo)}</span>${cartao(o.p, { id: c }, {})}${o.motivos?.length ? `<ul class="op-m">${o.motivos.slice(0, 2).map(t => `<li>${ico('check')}${esc(t)}</li>`).join('')}${(o.alertas || []).slice(0, 1).map(t => `<li class="a">${ico('alerta')}${esc(t)}</li>`).join('')}</ul>` : ''}${o.nota ? `<p class="fine">${esc(o.nota)}</p>` : ''}</div>`).join('')}</div>` : ''}
        <h3 class="as-h">Todos os modelos compatíveis ${r.produtos.length ? `<small style="color:var(--mute);font-weight:500">(${r.produtos.length})</small>` : ''}</h3>
        ${r.alerta ? `<div class="callout${/^Nenhum/.test(r.alerta) ? ' warn' : ''}">${ico(/^Nenhum/.test(r.alerta) ? 'alerta' : 'info')}<p>${esc(r.alerta)}</p></div>` : ''}${r.produtos.length ? `<p class="fine">${esc(r.ordem)}</p><div class="grid-p" style="margin-top:12px">${r.produtos.slice(0, n).map(p => cartao(p, { id: c }, {})).join('')}</div>
          ${r.produtos.length > n ? `<p style="margin-top:12px"><button class="btn ghost" type="button" data-mais>Ver mais ${Math.min(r.produtos.length, 30) - n} modelos</button></p>` : ''}` : '<p class="callout">Nenhum modelo com dados completos atende a todas as respostas. Tente mudar uma delas.</p>'}
        ${r.aviso ? `<div class="callout warn">${ico('alerta')}<p>${esc(r.aviso)}</p></div>` : ''}</div>`;
      bandeja();
    };
    const ir = () => { (completo() && passo >= qs.length) ? resultado() : pergunta(); const h = $('h2,h3[tabindex]', box); if (h && st.__iniciado) h.focus({ preventScroll: true }); };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.matches('[data-cmp]') || e.target.closest('[data-cmp]')) return;
      st.__iniciado = true;
      if (b.dataset.i != null) { st[qs[passo].id] = qs[passo].opcoes[Number(b.dataset.i)].v; store.set('as_' + c, st); passo++; }
      else if (b.matches('[data-volta]')) passo = Math.max(0, passo - 1);
      else if (b.matches('[data-fim]')) passo = qs.length;
      else if (b.matches('[data-refaz]')) { st = {}; store.set('as_' + c, st); passo = 0; mostrarTodos = false; }
      else if (b.matches('[data-mais]')) mostrarTodos = true;
      ir();
      if (!b.matches('[data-mais]')) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    if (completo()) passo = qs.length;
    ir();
  }
}

// ---------- Ordenação das listas de grupo ----------
function ordenacao() {
  const lista = $('[data-sortable]'); if (!lista) return;
  const exp = $('[data-sort-exp]');
  const cam = id => id.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join('');
  const aplicar = id => {
    const b = $(`[data-sort="${id}"]`); if (!b) return;
    $$('[data-sort]').forEach(x => x.setAttribute('aria-pressed', x === b));
    const cards = $$('.pc', lista).sort((a, z) => Number(a.dataset['r' + cam(id)]) - Number(z.dataset['r' + cam(id)]));
    cards.forEach((card, i) => {
      lista.appendChild(card);
      const [v, rot] = (card.dataset['v' + cam(id)] || '|').split('|');
      const k = $('.pc-k', card); if (k) k.innerHTML = `<b>${esc(v)}</b><span>${esc(rot)}</span>`;
      const pos = $('.pos', card); if (pos) pos.textContent = Number(card.dataset['r' + cam(id)]) < 9999 ? `${i + 1}º` : '–';
    });
    const t = $(`template[data-exp="${id}"]`); if (t && exp) exp.textContent = t.innerHTML.replace(/&amp;/g, '&');
  };
  $$('[data-sort]').forEach(b => b.addEventListener('click', () => { aplicar(b.dataset.sort); history.replaceState(null, '', '?ordem=' + b.dataset.sort); }));
  const o = new URLSearchParams(location.search).get('ordem'); if (o) aplicar(o);
}


// ---------- Catálogo com filtros ----------
async function catalogo() {
  const box = $('[data-catalogo]'); if (!box) return;
  const c = box.dataset.catalogo, F = JSON.parse($('#filtros').textContent), O = JSON.parse($('#ordens').textContent);
  let d; try { d = await dados(c); } catch { falha(box); return; }
  const base = d.produtos.filter(p => p.rec), sel = {};
  // Filtros: o endereço manda; sem filtros no endereço, volta a última pesquisa desta categoria neste navegador.
  let sp = new URLSearchParams(location.search), lembrou = false;
  if (![...sp.keys()].length) { const g = store.get('filtros_' + c, ''); if (g) { sp = new URLSearchParams(g); lembrou = true; } }
  for (const f of F) { const v = sp.getAll(f.id); if (v.length) sel[f.id] = new Set(v); }
  let ordem = sp.get('ordem') && O[sp.get('ordem')] ? sp.get('ordem') : Object.keys(O)[0], n = 24;
  if (lembrou && (Object.keys(sel).length || sp.get('ordem'))) box.insertAdjacentHTML('afterbegin', '<p class="lembrete">Aplicamos os filtros da sua última pesquisa. <button class="lnk" type="button" data-esquecer>Começar do zero</button></p>');
  box.addEventListener('click', e => { if (e.target.matches('[data-esquecer]')) { for (const k in sel) delete sel[k]; ordem = Object.keys(O)[0]; e.target.closest('.lembrete').remove(); desenhar(); } });
  const casa = (f, p, v) => { const x = p[f.campo]; if (x == null || x === '') return false; if (f.faixas) { const [a, b] = f.faixas[Number(v)]; return x >= a && x <= b; } if (f.campo === 'tela') return x === v || String(x).startsWith(v + ' '); return String(x) === String(v); };
  const valores = f => f.opcoes ? f.opcoes.map(String) : f.faixas ? f.faixas.map((_, i) => String(i)) : [...new Set(base.map(p => p[f.campo]).filter(Boolean))].sort((a, b) => base.filter(p => p[f.campo] === b).length - base.filter(p => p[f.campo] === a).length);
  const rot = (f, v) => f.campo === 'linha' ? ({ entrada: 'Entrada', intermediaria: 'Intermediária', topo: 'Topo de linha' }[v] || v) : f.faixas ? f.faixas[Number(v)][2] : f.campo === 'tensao' && /^\d+$/.test(v) ? v + ' V' : f.campo === 'btu' ? fmt(Number(v)) + ' BTU/h' : v;
  const filtrar = (excepto) => base.filter(p => F.every(f => f.id === excepto || !sel[f.id]?.size || [...sel[f.id]].some(v => casa(f, p, v))));
  // Perfil de compra (critérios vindos de "Me ajude a escolher", de um guia ou do link compartilhado)
  const crits = catalogoPerfil(c, box, base); let jn = 24;
  const jpc = crits ? (() => { const s = document.createElement('div'); s.dataset.jpc = ''; $('.cat-top', box).before(s); ligarPainel(s, crits, () => { jn = 24; desenhar(); }); return s; })() : null;
  if (crits) { const o = $('[data-ordem]', box).closest('label'); if (o) o.hidden = true; }
  const aside = $('.filtros', box);
  aside.insertAdjacentHTML('beforebegin', '<button class="btn ghost sm f-tog" type="button" aria-expanded="false">Filtros</button>');
  $('.f-tog', box).addEventListener('click', e => { aside.classList.toggle('on'); e.target.setAttribute('aria-expanded', aside.classList.contains('on')); });
  const desenhar = () => {
    aside.innerHTML = F.map((f, i) => { const vs = valores(f); const cont = filtrar(f.id); const g = f.campo === 'marca' ? '<p class="f-g">Preferências comerciais</p>' : i === 0 ? '<p class="f-g">Filtros técnicos</p>' : ''; return `${g}<fieldset><legend>${esc(f.rotulo)}</legend>${(f.campo === 'marca' ? vs.slice(0, 12) : vs).map(v => { const k = cont.filter(p => casa(f, p, v)).length; return k || sel[f.id]?.has(v) ? `<label><input type="checkbox" data-f="${f.id}" value="${esc(v)}"${sel[f.id]?.has(v) ? ' checked' : ''}> ${esc(rot(f, v))} <small style="color:var(--mute)">${k}</small></label>` : ''; }).join('')}</fieldset>`; }).join('') + (Object.values(sel).some(s => s.size) ? '<button class="lnk" type="button" data-limpa>Limpar filtros</button>' : '');
    if (crits) {
      const g = grade(c, crits, filtrar(), adqDe(c), jn);
      const aberto = $('[data-jpc-d]', jpc) ? $('[data-jpc-d]', jpc).open : innerWidth > 900;
      jpc.innerHTML = painelCatalogo(c, crits, g.res, resumoDe(c)); $('[data-jpc-d]', jpc).open = aberto;
      $('.cat-n', box).textContent = `${g.res.compat.length} ${g.res.compat.length === 1 ? 'modelo atende' : 'modelos atendem'} ao seu perfil`;
      $('[data-grade]', box).innerHTML = g.html; $('[data-grade]', box).classList.add('jg');
      $('[data-mais]', box).style.display = 'none';
      const u = new URLSearchParams(); for (const k of codificar(crits)) u.append('k', k); for (const [k, s2] of Object.entries(sel)) for (const v of s2) u.append(k, v);
      history.replaceState(null, '', location.pathname + '?' + u);
      bandeja(); favoritos(); return;
    }
    const crit = O[ordem];
    const lista = filtrar().sort((a, b) => { for (const [k, o] of crit) { const x = a[k], y = b[k], xn = x == null || x === '', yn = y == null || y === ''; if (xn !== yn) return xn ? 1 : -1; if (!xn && x !== y) return o === 'asc' ? x - y : y - x; } return 0; });
    $('.cat-n', box).textContent = `${lista.length} ${lista.length === 1 ? 'modelo' : 'modelos'}`;
    $('[data-grade]', box).innerHTML = lista.length ? lista.slice(0, n).map(p => cartao(p, { id: c })).join('') : '<p class="callout">Nenhum modelo com esses filtros. Tire algum filtro.</p>';
    const m = $('[data-mais]', box); m.style.display = ''; m.hidden = lista.length <= n; m.textContent = `Mostrar mais (${lista.length - n})`;
    $('[data-ordem]', box).value = ordem;
    const u = new URLSearchParams(); for (const [k, s] of Object.entries(sel)) for (const v of s) u.append(k, v); if (ordem !== Object.keys(O)[0]) u.set('ordem', ordem);
    history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
    store.set('filtros_' + c, u.toString());
    bandeja(); favoritos();
  };
  aside.addEventListener('change', e => { const i = e.target.closest('[data-f]'); if (!i) return; (sel[i.dataset.f] ||= new Set())[i.checked ? 'add' : 'delete'](i.value); n = 24; desenhar(); });
  aside.addEventListener('click', e => { if (e.target.matches('[data-limpa]')) { for (const k in sel) delete sel[k]; desenhar(); } });
  $('[data-ordem]', box).addEventListener('change', e => { ordem = e.target.value; desenhar(); });
  $('[data-mais]', box).addEventListener('click', () => { n += 24; desenhar(); });
  $('[data-grade]', box).addEventListener('click', e => { if (e.target.matches('[data-jmais]')) { jn += 24; desenhar(); } const mk = e.target.closest('[data-mk]'); if (mk && crits) { alternarMarca(crits, mk.dataset.mk); desenhar(); return; } const f = e.target.closest('[data-flexi]'); if (f && crits) { const k = crits.find(x => x.id === f.dataset.flexi); if (k) { k.imp = 'd'; k.imp0 = 'd'; desenhar(); } } });
  desenhar();
}

// ---------- Calculadora de tamanho de TV ----------
function calcTV() {
  for (const box of $$('[data-calc-tv]')) {
    const inp = $('input', box), out = $('output', box), o = $('[data-o]', box);
    const upd = () => { const d = Number(inp.value), t = telaParaDistancia(d); out.textContent = fmt(d, 1) + ' m'; o.textContent = `de ${t.min} a ${t.max} polegadas`; };
    inp.addEventListener('input', upd); upd();
  }
}

// ---------- Custo de energia na página do produto ----------
function custos() {
  for (const box of $$('[data-custo]')) {
    const kwh = Number(box.dataset.custo), inp = $('[data-tarifa]', box), out = $('[data-custo-out]', box);
    const upd = () => { const t = Number(inp.value); if (t > 0) { out.textContent = 'R$ ' + fmt(Math.round(kwh * t)); store.set('tarifa', t); } };
    inp.value = Number(store.get('tarifa', 1)).toFixed(2); upd(); inp.addEventListener('input', upd);
  }
}

// ---------- Favoritos (sem cadastro: guardados neste navegador) ----------
const favs = () => store.get('fav', []);
function favoritos() {
  const l = favs();
  $$('[data-fav]').forEach(b => { const on = l.includes(b.dataset.fav); b.setAttribute('aria-pressed', on); b.textContent = b.classList.contains('pd-fav') ? (on ? '♥ Salvo' : '♡ Salvar') : (on ? '♥' : '♡'); b.title = on ? 'Remover dos favoritos' : 'Salvar nos favoritos'; });
  $$('[data-fav-n]').forEach(e => { e.textContent = l.length ? String(l.length) : ''; e.hidden = !l.length; });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]'); if (!b) return; e.preventDefault();
  let l = favs(); const v = b.dataset.fav; l = l.includes(v) ? l.filter(x => x !== v) : [v, ...l].slice(0, 60); store.set('fav', l); favoritos();
});
async function paginaFavoritos() {
  const box = $('[data-favoritos]'); if (!box) return;
  const l = favs();
  if (!l.length) { box.innerHTML = '<p class="callout">Você ainda não salvou nenhum produto. Toque no ♡ de um modelo para guardá-lo aqui, neste navegador, sem cadastro.</p>'; return; }
  const porCat = {}; for (const v of l) { const [c, id] = v.split(':'); (porCat[c] ||= []).push(id); }
  let html = '';
  for (const [c, ids] of Object.entries(porCat)) {
    try { const d = await dados(c); const ps = ids.map(id => d.produtos.find(p => p.id === id)).filter(Boolean); if (ps.length) html += `<h2 style="margin-top:24px">${esc(d.nome || c)}</h2><div class="grid-p" style="margin-top:12px">${ps.map(p => cartao(p, { id: c })).join('')}</div>${ps.length > 1 ? `<p><a class="btn sm" href="/comparar/?c=${c}&ids=${ps.slice(0, 4).map(p => p.id).join(',')}">Comparar estes ${Math.min(ps.length, 4)}</a></p>` : ''}`; } catch { }
  }
  box.innerHTML = html || '<p class="callout">Os produtos salvos não estão mais no catálogo.</p>';
  favoritos(); bandeja();
}
// Origem da visita (só o domínio de referência ou utm_source, guardado na sessão do navegador) para medir de onde vêm os cliques nas lojas.
(() => { try { if (!sessionStorage.getItem('ql_origem')) { const q = new URLSearchParams(location.search), u = q.get('utm_source') ? q.get('utm_source') + (q.get('utm_campaign') ? ':' + q.get('utm_campaign') : '') : ''; let r = ''; try { r = document.referrer ? new URL(document.referrer).hostname : ''; } catch { } sessionStorage.setItem('ql_origem', u || (r && !r.endsWith(location.hostname) ? r : 'direto')); } } catch { } })();
document.addEventListener('click', e => { const a = e.target.closest('a[href^="/ir?"]'); if (!a || a.href.includes('&o=')) return; try { a.href += '&o=' + encodeURIComponent(sessionStorage.getItem('ql_origem') || 'direto'); } catch { } }, true);
jornadaPagina(); perfilProduto(); marcasPagina(); sugestoes(); botoesComparar(); paginaBusca(); paginaComparar(); assistentes(); ordenacao(); catalogo(); calcTV(); custos(); paginaFavoritos(); favoritos();
if (location.hash === '#assistente' || location.hash === '#recomendar') setTimeout(() => $('#assistente')?.scrollIntoView(), 300);
