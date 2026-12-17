import * as L from './lib.js';
import CAT from './catalog.js';
import CONFIG from './config.js';

{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v).toLocaleString('pt-BR');
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ql:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ql:' + k, JSON.stringify(v)); } catch {} } };

const AC = CAT.categorias.find(c => c.id === 'ar-condicionado');
const cfg = AC.config;
const PS = CAT.produtos.filter(p => p.categoria === 'ar-condicionado');
const byId = new Map(PS.map(p => [p.id, p]));
for (const p of PS) for (const v of p.variantes || []) byId.set(v.id, p);

const state = {
  q: { area: 12, sol: false, pessoas: 2, aparelhos: 1, funcao: '', tensao: '', ...store.get('quiz', {}) },
  tarifa: store.get('tarifa', 1.0),
  cmp: store.get('cmp', []),
  f: { btu: [], funcao: [], tensao: [], marca: [], soCompletos: true },
};

// Eventos de clique para lojas: em produção vão para o endpoint de medição; aqui ficam na sessão.
const track = (tipo, dados) => {
  const ev = { tipo, ...dados, em: new Date().toISOString(), origem: location.hash || '#inicio' };
  (window.__qlEventos ||= []).push(ev);
  if (CONFIG.endpointEventos && navigator.sendBeacon) navigator.sendBeacon(CONFIG.endpointEventos, JSON.stringify(ev));
};

const statusPill = p => p.recomendavel ? '<span class="pill ok">Dados completos</span>'
  : p.problemas.some(x => x.regra === 'consumo_coerente') ? '<span class="pill warn">Em verificação</span>'
  : '<span class="pill warn">Dados incompletos</span>';
const label = p => `${p.btu.toLocaleString('pt-BR')} BTU/h${p.funcao ? ' · ' + (p.funcao === 'Frio' ? 'só frio' : 'quente e frio') : ''}${p.tensao ? ' · ' + p.tensao + ' V' : ''}`;

function regua(ps, pick, unidade = 'kWh/ano') {
  if (!ps.length) return '';
  const lo = Math.min(...ps.map(p => p.kwh_ano)), hi = Math.max(...ps.map(p => p.kwh_ano)), span = hi - lo || 1;
  const x = v => ((v - lo) / span * 100).toFixed(2);
  const dots = ps.filter(p => p !== pick).map(p => `<a class="dot" href="#p-${p.id}" style="left:${x(p.kwh_ano)}%" title="${esc(p.nome)}: ${n(p.kwh_ano)} ${unidade}" aria-label="${esc(p.nome)}, ${n(p.kwh_ano)} ${unidade}"></a>`).join('');
  const pk = pick ? `<span class="dot pick" style="left:${x(pick.kwh_ano)}%"></span><span class="flag" style="left:clamp(48px,${x(pick.kwh_ano)}%,calc(100% - 48px))">${n(pick.kwh_ano)} ${unidade}</span>` : '';
  return `<div class="rule" role="img" aria-label="${ps.length} modelos entre ${n(lo)} e ${n(hi)} ${unidade}"><div class="track"></div>${dots}${pk}<span class="lab l">Gasta menos · ${n(lo)}</span><span class="lab r">${n(hi)} · Gasta mais</span></div>`;
}

function seg(id, opts, val) {
  return `<div class="seg" role="group" id="${id}">${opts.map(o => `<button type="button" data-v="${esc(o.v)}" aria-pressed="${String(o.v) === String(val)}">${esc(o.t)}</button>`).join('')}</div>`;
}

// ---------- Início: o recomendador aberto, em uso ----------
function viewHome() {
  const q = state.q, P = cfg.perguntas;
  const opt = id => P.find(p => p.id === id).opcoes;
  return `
  <section class="hero band"><div class="wrap grid">
    <div class="h-t">
      <h1>Compare melhor. Escolha certo.</h1>
      <p class="lead">Descubra qual produto realmente vale a pena para você: o que atende ao seu uso, as diferenças que importam e onde comprar.</p>
      <p class="small" style="margin-top:18px"><b>Comece pelo ar-condicionado.</b> Diga como é o ambiente: indicamos a capacidade certa e os modelos que gastam menos energia.</p>
    </div>
      <form class="form card h-f" id="quiz" onsubmit="return false">
        <label>Área (m²)<input type="number" id="area" min="4" max="80" step="1" value="${q.area}"></label>
        <label>Pessoas no ambiente<input type="number" id="pessoas" min="1" max="20" value="${q.pessoas}"></label>
        <label>Aparelhos que esquentam<input type="number" id="aparelhos" min="0" max="20" value="${q.aparelhos}"></label>
        <label>Sol direto?${seg('sol', [{ v: 'false', t: 'Não' }, { v: 'true', t: 'Sim' }], String(q.sol))}</label>
        <label class="full">Precisa aquecer no inverno?${seg('funcao', opt('funcao'), q.funcao)}</label>
        <label class="full">Tensão da tomada${seg('tensao', opt('tensao'), q.tensao)}</label>
        <label class="full">Sua tarifa de energia (R$/kWh)<input type="number" id="tarifa" min="0.3" max="3" step="0.01" value="${state.tarifa}"><span class="tiny muted">Valor de exemplo. O seu está na conta de luz: total da conta ÷ kWh consumidos.</span></label>
      </form>
    <div class="card result h-r" id="result" aria-live="polite"></div>
  </div></section>
  <section class="band"><div class="wrap">
    <div class="sec-h"><h2>Quatro jeitos de decidir</h2></div>
    <div class="cols3">
      <a class="jour" href="#inicio" data-focus="area"><b>Não sei o que comprar</b><span class="muted small">Responda seis perguntas e receba os modelos certos, com os motivos.</span></a>
      <a class="jour" href="#ar-condicionado"><b>Estou comparando</b><span class="muted small">Marque até quatro modelos e veja a diferença de consumo e de custo em 10 anos.</span></a>
      <a class="jour" href="#ar-condicionado" data-focus="q"><b>Já sei o modelo</b><span class="muted small">Busque pelo código e veja os dados oficiais e onde comprar.</span></a>
      <a class="jour" href="#ranking"><b>Quero o melhor da faixa</b><span class="muted small">Os mais econômicos de cada capacidade, ordenados por consumo.</span></a>
    </div>
  </div></section>
  ${viewCategoriasResumo()}`;
}

function renderResult() {
  const el = $('#result'); if (!el) return;
  const r = L.recomendar(PS, cfg, { ...state.q, tarifa: state.tarifa });
  if (!r.alvo) { el.innerHTML = `<p class="muted small">Capacidade estimada</p><div class="big">${n(r.necessario)} <span style="font-size:.4em">BTU/h</span></div><p class="notice">${esc(r.aviso)}</p>`; return; }
  const peers = PS.filter(p => p.recomendavel && p.btu === r.alvo && (!state.q.funcao || p.funcao === state.q.funcao) && (!state.q.tensao || p.tensao === state.q.tensao));
  const top = r.itens[0]?.produto;
  const worst = peers.reduce((m, p) => p.kwh_ano > m.kwh_ano ? p : m, peers[0] || top);
  const econ = top && worst ? (worst.kwh_ano - top.kwh_ano) * state.tarifa * 10 : 0;
  el.innerHTML = `
    <div class="need"><div><p class="muted small" style="margin:0">Você precisa de cerca de ${n(r.necessario)} BTU/h. Indicamos</p><div class="big">${n(r.alvo)} <span style="font-size:.4em">BTU/h</span></div></div>
    ${econ > 0 ? `<p class="small" style="max-width:17em;margin:0">Entre os ${peers.length} modelos compatíveis, o mais econômico gasta <b style="color:var(--save)">${brl(econ)} a menos em 10 anos</b> que o que mais consome.</p>` : ''}</div>
    ${regua(peers, top)}
    <div class="picks">${r.itens.slice(0, 3).map(it => `<a class="pick" href="#p-${it.produto.id}"><span class="n">${it.posicao}</span><span><b>${esc(it.produto.nome)}</b><br><span class="small muted">${esc(label(it.produto))}</span></span><span class="v"><b>${brl(L.custoAnual(it.produto, state.tarifa))}</b><br><span class="tiny muted">por ano</span></span></a>`).join('')}</div>
    ${r.itens[0] ? `<ul class="why">${r.itens[0].motivos.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : '<p class="notice">Nenhum modelo da base atende a essa combinação. Tente "Tanto faz" na função ou na tensão.</p>'}
    <p class="tiny muted" style="margin-top:12px">Ordem por consumo oficial de energia. O preço de compra entra na conta quando a consulta de preços estiver ativa. ${esc(cfg.regra_capacidade.aviso)}</p>`;
}

function bindHome() {
  const save = () => { store.set('quiz', state.q); store.set('tarifa', state.tarifa); renderResult(); };
  for (const id of ['area', 'pessoas', 'aparelhos']) $('#' + id).addEventListener('input', e => { const v = Number(e.target.value); if (v >= 0) { state.q[id] = v; save(); } });
  $('#tarifa').addEventListener('input', e => { const v = Number(e.target.value); if (v > 0) { state.tarifa = v; save(); } });
  for (const id of ['sol', 'funcao', 'tensao']) $('#' + id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    for (const x of $('#' + id).children) x.setAttribute('aria-pressed', String(x === b));
    state.q[id] = id === 'sol' ? b.dataset.v === 'true' : b.dataset.v; save();
  });
  renderResult();
}

// ---------- Catálogo com filtros ----------
function viewCatalogo() {
  const f = state.f, opts = k => [...new Set(PS.map(p => p[k]).filter(v => v != null))].sort((a, b) => typeof a === 'number' ? a - b : String(a).localeCompare(b));
  const box = (k, v, t) => `<label class="chk"><input type="checkbox" data-f="${k}" value="${esc(v)}" ${f[k].map(String).includes(String(v)) ? 'checked' : ''}>${esc(t)}</label>`;
  return `<section class="band"><div class="wrap">
    <div class="sec-h"><div><h1>Ar-condicionado split inverter</h1><p class="muted">${AC.n_produtos} modelos de ${AC.marcas.length} marcas, ordenados do que gasta menos para o que gasta mais.</p></div>
    <a class="btn" href="#inicio">Descobrir a capacidade certa</a></div>
    ${AC.status !== 'publicado' ? `<p class="notice"><b>Prévia.</b> Esta categoria ainda não passou em todos os critérios de qualidade para ir ao ar. <a href="#metodologia">Ver o que falta</a>.</p>` : ''}
    <div class="layout" style="margin-top:20px">
      <aside class="filters" aria-label="Filtros">
        <fieldset><legend>Capacidade (BTU/h)</legend>${opts('btu').map(v => box('btu', v, n(v))).join('')}</fieldset>
        <fieldset><legend>Função</legend>${box('funcao', 'Frio', 'Só frio')}${box('funcao', 'Quente/Frio', 'Quente e frio')}</fieldset>
        <fieldset><legend>Tensão</legend>${box('tensao', '127', '127 V')}${box('tensao', '220', '220 V')}</fieldset>
        <fieldset><legend>Marca</legend>${opts('marca').map(v => box('marca', v, v)).join('')}</fieldset>
        <label class="chk"><input type="checkbox" id="soCompletos" ${f.soCompletos ? 'checked' : ''}>Só modelos com dados completos</label>
      </aside>
      <div><p class="small muted" id="count"></p><div class="list" id="list"></div></div>
    </div></div></section>`;
}
function renderList() {
  const f = state.f;
  const ok = (k, v) => !f[k].length || f[k].map(String).includes(String(v));
  const ps = PS.filter(p => ok('btu', p.btu) && ok('funcao', p.funcao) && ok('tensao', p.tensao) && ok('marca', p.marca) && (!f.soCompletos || p.recomendavel)).sort((a, b) => a.btu - b.btu || a.kwh_ano - b.kwh_ano);
  $('#count').textContent = `${ps.length} ${ps.length === 1 ? 'modelo' : 'modelos'}`;
  $('#list').innerHTML = ps.map(p => `<div class="prod"><div><a class="t" href="#p-${p.id}">${esc(p.nome)}</a><div class="small muted">${esc(label(p))}${p.variantes?.length ? ` · +${p.variantes.length} ${p.variantes.length > 1 ? 'variantes' : 'variante'}` : ''}</div><div style="margin-top:6px">${statusPill(p)}</div></div>
    <div class="k"><b class="num" style="font-size:20px">${n(p.kwh_ano)}</b><div class="tiny muted">kWh/ano</div></div>
    <label class="cmpbox"><input type="checkbox" data-cmp="${p.id}" ${state.cmp.includes(p.id) ? 'checked' : ''}> Comparar</label></div>`).join('') || '<p class="notice">Nenhum modelo com esses filtros.</p>';
}
function bindCatalogo() {
  $('.filters').addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'soCompletos') state.f.soCompletos = t.checked;
    else if (t.dataset.f) { const k = t.dataset.f, v = k === 'btu' ? Number(t.value) : t.value; state.f[k] = t.checked ? [...state.f[k], v] : state.f[k].filter(x => x !== v); }
    renderList();
  });
  renderList();
}

// ---------- Produto ----------
function viewProduto(p) {
  const peers = PS.filter(x => x.btu === p.btu && x.recomendavel);
  const pos = [...peers].sort((a, b) => a.kwh_ano - b.kwh_ano).findIndex(x => x.id === p.id) + 1;
  const q = `${p.marca} ${p.modelo_ui}`;
  const lojas = (CONFIG.lojas || ['amazon', 'mercadolivre', 'magalu']).map(k => {
    const L2 = L.LOJAS[k], arg = k === 'amazon' ? CONFIG.amazonTag : k === 'magalu' ? CONFIG.magaluLoja : null;
    return `<a class="store" rel="sponsored nofollow noopener" target="_blank" href="${esc(L2.url(q, arg))}" data-loja="${k}" data-prod="${p.id}"><span>Procurar ${k === 'mercadolivre' ? 'no' : 'na'} ${esc(L2.nome)}</span><span aria-hidden="true">↗</span></a>`;
  }).join('');
  const rows = cfg.atributos.filter(a => p[a.id] != null).map(a => `<tr><th>${esc(a.label)}</th><td>${esc(a.tipo === 'numero' ? n(p[a.id]) : p[a.id])}${a.unidade ? ' ' + esc(a.unidade) : ''}</td></tr>`).join('');
  const faltam = cfg.atributos.filter(a => p[a.id] == null && (a.obrigatorio || a.obrigatorio_para_recomendar)).map(a => a.label);
  return `<section class="band"><div class="wrap">
    <p class="small"><a href="#ar-condicionado">Ar-condicionado</a> · ${esc(n(p.btu))} BTU/h</p>
    <div class="two">
      <div>
        <h1>${esc(p.nome)}</h1>
        <p class="muted" style="margin-top:8px">${esc(label(p))} · Unidade externa ${esc(p.modelo_ue)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">${statusPill(p)}${p.classe ? `<span class="pill tag">Classe ${esc(p.classe)} no Inmetro</span>` : ''}</div>
        ${p.problemas.length ? `<p class="notice">${p.problemas.map(x => esc(x.msg)).join('. ')}. ${p.recomendavel ? '' : 'Por isso este modelo aparece no catálogo, mas não entra nas recomendações.'}</p>` : ''}
        <div class="card" style="margin:18px 0">
          <h3>Quanto custa para usar</h3>
          <div style="display:flex;gap:20px;align-items:end;flex-wrap:wrap;margin-top:10px">
            <div><div class="big" id="custo">${brl(L.custoAnual(p, state.tarifa))}</div><span class="small muted">por ano, nas condições padronizadas do Inmetro</span></div>
            <label class="small" style="display:grid;gap:4px;width:180px">Sua tarifa (R$/kWh)<input type="number" id="tarifaP" step="0.01" min="0.3" max="3" value="${state.tarifa}"></label>
          </div>
          ${peers.length > 1 ? `<p class="small" style="margin-top:14px">${pos ? `É o ${pos}º que menos gasta entre ${peers.length} modelos de ${n(p.btu)} BTU/h com dados completos.` : `Comparado aos ${peers.length} modelos de ${n(p.btu)} BTU/h com dados completos:`}</p>${regua(peers, p)}` : ''}
        </div>
        <h3 style="margin:22px 0 8px">Ficha técnica</h3>
        <div class="scroll"><table class="specs"><tbody>${rows}${faltam.length ? `<tr><th>Não informado na fonte extraída</th><td>${esc(faltam.join(', '))}</td></tr>` : ''}</tbody></table></div>
        ${p.variantes?.length ? `<p class="small" style="margin-top:12px"><b>Variantes com os mesmos dados oficiais:</b> ${p.variantes.map(v => esc(v.modelo_ui)).join(', ')}.</p>` : ''}
        <p class="tiny muted" style="margin-top:12px">Fonte: <a href="${esc(p.fonte.url)}" target="_blank" rel="noopener">${esc(p.fonte.nome)}</a>, versão ${esc(p.fonte.versao)}. Coletado em ${esc(p.fonte.coletado_em.split('-').reverse().join('/'))} por ${esc(p.fonte.metodo)}.</p>
      </div>
      <aside style="position:sticky;top:84px;display:grid;gap:14px">
        <div class="card"><h3>Onde comprar</h3><p class="small muted">Buscamos o modelo exato nas lojas. Preços aparecem aqui quando a consulta automática estiver ativa.</p><div class="stores">${lojas}</div>
        <p class="tiny muted" style="margin-top:10px">Links de parceiros: podemos receber comissão, sem custo extra para você.</p></div>
        <button class="btn ghost" id="addCmp" data-id="${p.id}">${state.cmp.includes(p.id) ? 'Remover da comparação' : 'Adicionar à comparação'}</button>
      </aside>
    </div></div></section>`;
}
function bindProduto(p) {
  $('#tarifaP').addEventListener('input', e => { const v = Number(e.target.value); if (v > 0) { state.tarifa = v; store.set('tarifa', v); $('#custo').textContent = brl(L.custoAnual(p, v)); } });
  $('#addCmp').addEventListener('click', () => { toggleCmp(p.id); $('#addCmp').textContent = state.cmp.includes(p.id) ? 'Remover da comparação' : 'Adicionar à comparação'; });
}

// ---------- Comparar ----------
function viewComparar() {
  const ps = state.cmp.map(id => byId.get(id)).filter(Boolean);
  if (ps.length < 2) return `<section class="band"><div class="wrap"><h1>Comparar modelos</h1><p class="lead" style="margin:12px 0 20px">Marque de dois a quatro modelos no <a href="#ar-condicionado">catálogo</a> ou na página de cada produto.</p>${ps.length ? `<p class="small">Selecionado: ${esc(ps[0].nome)}.</p>` : ''}</div></section>`;
  const c = L.comparar(ps, state.tarifa), best = Math.min(...ps.map(p => p.kwh_ano)), bestI = Math.max(...ps.map(p => p.idrs));
  const capDif = new Set(ps.map(p => p.btu)).size > 1;
  const row = (t, f, isBest) => `<tr><th>${t}</th>${ps.map((p, i) => `<td class="${isBest && isBest(p) ? 'best' : ''}">${f(p, c[i])}</td>`).join('')}</tr>`;
  const melhores = ps.filter(p => p.kwh_ano === best);
  const titulo = melhores.length === ps.length ? 'Os modelos empatam no consumo' : melhores.length > 1 ? `${melhores.map(p => p.nome).join(' e ')} empatam no menor consumo` : `${melhores[0].nome} gasta menos`;
  const difs = [];
  const aquece = ps.filter(p => p.funcao === 'Quente/Frio'), soFrio = ps.filter(p => p.funcao === 'Frio');
  if (aquece.length && soFrio.length) difs.push(`${aquece.map(p => p.nome).join(', ')} também ${aquece.length > 1 ? 'aquecem' : 'aquece'}; ${soFrio.map(p => p.nome).join(', ')} só ${soFrio.length > 1 ? 'resfriam' : 'resfria'}.`);
  if (new Set(ps.map(p => p.tensao).filter(Boolean)).size > 1) difs.push('As tensões são diferentes: confira a da sua tomada antes de comprar.');
  const pior = ps.reduce((m, p) => p.kwh_ano > m.kwh_ano ? p : m, ps[0]);
  if (pior.kwh_ano > best) difs.push(`${pior.nome} gasta ${((pior.kwh_ano / best - 1) * 100).toFixed(0)}% mais energia que o mais econômico: ${brl((pior.kwh_ano - best) * state.tarifa * 10)} a mais em 10 anos com a sua tarifa.`);
  return `<section class="band"><div class="wrap">
    <div class="sec-h"><div><h1>${esc(titulo)}</h1><p class="muted">Comparação de ${ps.length} modelos pelo consumo oficial, com sua tarifa de R$ ${state.tarifa.toFixed(2).replace('.', ',')}/kWh.</p></div></div>
    ${difs.length ? `<ul style="margin:14px 0 0;padding-left:20px">${difs.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
    ${capDif ? '<p class="notice">Os modelos têm capacidades diferentes. Compare consumo só entre aparelhos da mesma capacidade: um aparelho maior gasta mais, mas também resfria mais.</p>' : ''}
    <div class="scroll" style="margin-top:16px"><table class="cmp"><thead><tr><th></th>${ps.map(p => `<th><a href="#p-${p.id}">${esc(p.nome)}</a></th>`).join('')}</tr></thead><tbody>
      ${row('Capacidade', p => n(p.btu) + ' BTU/h')}
      ${row('Função', p => esc(p.funcao || 'não informado'))}
      ${row('Tensão', p => p.tensao ? p.tensao + ' V' : 'não informado')}
      ${row('Consumo anual', p => n(p.kwh_ano) + ' kWh', p => p.kwh_ano === best)}
      ${row('Eficiência (IDRS)', p => esc(String(p.idrs).replace('.', ',')), p => p.idrs === bestI)}
      ${row('Custo de energia por ano', (p, x) => brl(x.custo_ano), p => p.kwh_ano === best)}
      ${row('A mais em 10 anos, contra o que gasta menos', (p, x) => x.extra_vs_melhor_rs_10anos ? brl(x.extra_vs_melhor_rs_10anos) : '—', p => p.kwh_ano === best)}
      ${row('Fluido refrigerante', p => esc(p.fluido || 'não informado'))}
      ${row('Situação dos dados', p => statusPill(p))}
    </tbody></table></div>
    <p class="tiny muted" style="margin-top:10px">Custos calculados com o consumo anual declarado ao Inmetro em condições padronizadas. O uso real varia com horas ligadas, temperatura e instalação.</p>
    <button class="btn ghost" id="cmpClear" style="margin-top:12px">Limpar comparação</button>
  </div></section>`;
}

// ---------- Rankings ----------
function viewRanking() {
  const caps = [...new Set(PS.filter(p => p.recomendavel).map(p => p.btu))].sort((a, b) => a - b);
  return `<section class="band"><div class="wrap">
    <h1>Os que menos gastam, por capacidade</h1>
    <p class="muted" style="margin:10px 0 24px">Ordem pelo consumo anual oficial. Só entram modelos com dados completos e coerentes.</p>
    <div class="catgrid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${caps.map(cap => {
      const ps = PS.filter(p => p.recomendavel && p.btu === cap).sort((a, b) => a.kwh_ano - b.kwh_ano);
      return `<div class="card"><h3>${n(cap)} BTU/h</h3><p class="tiny muted">${ps.length} ${ps.length > 1 ? 'modelos' : 'modelo'} na base</p><ol style="padding-left:20px;margin:10px 0 0">${ps.slice(0, 3).map(p => `<li style="margin:6px 0"><a href="#p-${p.id}">${esc(p.nome)}</a><br><span class="small muted">${n(p.kwh_ano)} kWh/ano · ${esc(p.funcao === 'Frio' ? 'só frio' : 'quente e frio')} · ${esc(p.tensao)} V</span></li>`).join('')}</ol></div>`;
    }).join('')}</div></div></section>`;
}

// ---------- Ofertas (sem inventar preço) ----------
function viewOfertas() {
  return `<section class="band"><div class="wrap" style="max-width:820px">
    <h1>Ofertas</h1>
    <p class="lead" style="margin:12px 0 18px">Aqui vão aparecer quedas reais de preço dos modelos que mais economizam energia, com a data e a loja de cada preço.</p>
    <p class="notice">Ainda não exibimos preços. Eles dependem da consulta automática às lojas parceiras, que é ativada depois do cadastro nos programas de afiliados. Não mostramos preço estimado nem desconto que não possamos comprovar.</p>
    <h3 style="margin:24px 0 8px">Enquanto isso</h3>
    <p><a href="#ranking">Veja os mais econômicos de cada capacidade</a> ou <a href="#inicio">descubra qual capacidade você precisa</a>.</p>
  </div></section>`;
}

// ---------- Categorias e método ----------
function viewCategoriasResumo() {
  const on = CAT.categorias.filter(c => c.status === 'publicado'), breve = CAT.categorias.filter(c => c.status === 'em_preparacao' || c.status === 'previa');
  return `<section class="band" style="background:var(--paper)"><div class="wrap">
    <div class="sec-h"><div><h2>Categorias</h2><p class="muted small">Cada categoria tem critérios próprios e só abre quando passa nos requisitos de qualidade.</p></div><a href="#categorias">Ver todas</a></div>
    <div class="catgrid">${on.map(c => `<a class="cat" style="text-decoration:none;color:inherit" href="${esc(c.id)}/"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(c.nome)}</b><span class="pill ok">Disponível</span></div><span class="small">${esc(c.criterio_principal)}</span><span class="tiny muted">${c.n_recomendaveis || ''} modelos comparados</span></a>`).join('')}</div>
    ${breve.length ? `<p class="small muted" style="margin-top:14px">Em preparação: ${breve.map(c => esc(c.nome)).join(', ')}.</p>` : ''}
  </div></section>`;
}
function viewCategorias() {
  const on = CAT.categorias.filter(c => c.status === 'publicado'), breve = CAT.categorias.filter(c => c.status === 'em_preparacao' || c.status === 'previa');
  return `<section class="band"><div class="wrap" style="max-width:860px">
    <h1>Categorias</h1>
    <p class="muted" style="margin:10px 0 20px">Uma categoria só entra no ar quando tem dados oficiais ou técnicos suficientes, de várias marcas, e passa nas verificações automáticas de qualidade.</p>
    <div class="list">${on.map(c => `<div class="prod rk2"><div><a class="t" href="${esc(c.id)}/">${esc(c.nome)}</a><div class="small muted">${esc(c.criterio_principal)} · Fonte: ${esc(c.fonte_dados)}</div></div><div class="k"><b class="num">${c.n_recomendaveis || ''}</b><div class="tiny muted">modelos</div></div></div>`).join('')}</div>
    ${breve.length ? `<h2 style="margin-top:28px">Em preparação</h2><p class="muted">${breve.map(c => esc(c.nome)).join(' · ')}</p>` : ''}
  </div></section>`;
}
function viewMetodo() {
  const g = AC.gate, f = cfg.fontes[0];
  return `<section class="band"><div class="wrap" style="max-width:860px">
    <h1>Como recomendamos</h1>
    <p class="lead" style="margin:12px 0">Cada categoria tem critérios próprios, definidos antes de olhar qualquer loja: no ar-condicionado, capacidade certa e consumo de energia. Uma categoria só vai ao ar quando passa nos critérios de qualidade descritos abaixo. As regras são iguais para todos os modelos e a comissão das lojas nunca entra na ordem.</p>
    <h2 style="margin-top:28px">Ar-condicionado: de onde vêm os dados</h2>
    <p><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nome)}</a>, versão ${esc(f.versao)}. Cobertura atual: ${esc(f.cobertura_conhecida)}.</p>
    <p>Não testamos os aparelhos fisicamente. Consumo e eficiência são os declarados ao Programa Brasileiro de Etiquetagem, medidos em condições padronizadas. O Qual Levar não tem vínculo com o Inmetro.</p>
    <h2 style="margin-top:28px">Como calculamos a capacidade</h2>
    <p>${n(cfg.regra_capacidade.btu_por_m2)} BTU/h por m² (${n(cfg.regra_capacidade.btu_por_m2_sol)} com sol direto), mais ${n(cfg.regra_capacidade.btu_por_pessoa_ou_aparelho)} BTU/h por pessoa ou aparelho que esquenta, segundo <a href="${esc(cfg.regra_capacidade.fonte.url)}" target="_blank" rel="noopener">${esc(cfg.regra_capacidade.fonte.nome)}</a>. Indicamos a menor capacidade disponível que cobre o resultado. ${esc(cfg.regra_capacidade.aviso)}</p>
    <h2 style="margin-top:28px">Como verificamos</h2>
    <ul><li>Só entram registros ativos e dentro da validade no Inmetro.</li><li>Campos obrigatórios, faixas válidas e opções permitidas.</li><li>Capacidade declarada conferida com a capacidade medida a 35 °C: se a medida ficar abaixo de 90% da declarada, o modelo sai das recomendações.</li><li>Consumo anual conferido com a eficiência (IDRS) e a capacidade: desvios acima de 10% indicam erro de digitação na fonte, e o modelo sai das recomendações.</li><li>O mesmo modelo registrado mais de uma vez vira um só, valendo o registro mais recente; variantes com os mesmos dados também viram um produto só.</li><li>Modelos com dados incompletos ou incoerentes aparecem no catálogo com o motivo, mas não são recomendados.</li></ul>
    <h2 style="margin-top:28px">Situação desta categoria</h2>
    <p>${AC.n_registros} registros da fonte, ${AC.n_produtos} produtos depois de agrupar variantes, ${AC.n_recomendaveis} recomendáveis.</p>
    <ul class="gate">${g.checks.map(c => `<li><span class="${c.ok ? 'ok-t' : 'no-t'}">${c.ok ? 'Atende' : 'Pendente'}</span> · ${esc(c.txt)}</li>`).join('')}</ul>
    <h2 style="margin-top:28px">Publicidade e afiliados</h2>
    <p>Links para lojas podem ser de afiliado: se você comprar, a loja pode nos pagar uma comissão, sem custo extra. Também podemos exibir anúncios identificados como tal.</p>
  </div></section>`;
}

// ---------- Busca, comparação, rotas ----------
function toggleCmp(id) {
  state.cmp = state.cmp.includes(id) ? state.cmp.filter(x => x !== id) : [...state.cmp, id].slice(-4);
  store.set('cmp', state.cmp); renderTray();
}
function renderTray() {
  const t = $('#tray'); t.style.display = state.cmp.length && location.hash !== '#comparar' ? 'flex' : 'none';
  $('#trayTxt').textContent = `${state.cmp.length} de 4 para comparar`;
}
$('#trayClear').addEventListener('click', () => { state.cmp = []; store.set('cmp', []); renderTray(); route(); });
document.addEventListener('change', e => { if (e.target.dataset.cmp) toggleCmp(e.target.dataset.cmp); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-loja]'); if (a) track('clique_loja', { loja: a.dataset.loja, produto: a.dataset.prod });
  if (e.target.id === 'cmpClear') { state.cmp = []; store.set('cmp', []); route(); }
  const j = e.target.closest('[data-focus]'); if (j) setTimeout(() => $('#' + j.dataset.focus)?.focus(), 50);
});

const qi = $('#q'), sg = $('#sugg');
qi.addEventListener('input', () => {
  const r = L.buscar(PS, qi.value).slice(0, 7);
  sg.innerHTML = r.map(p => `<a href="#p-${p.id}" role="option"><span><b>${esc(p.nome)}</b><br><span class="tiny muted">${esc(label(p))}</span></span><span class="small muted" style="white-space:nowrap">${n(p.kwh_ano)} kWh/ano</span></a>`).join('') || (qi.value.trim() ? '<a role="option" aria-disabled="true"><span class="small muted">Nenhum modelo encontrado. Tente o código da unidade interna.</span></a>' : '');
  sg.style.display = qi.value.trim() ? 'block' : 'none';
});
qi.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = sg.querySelector('a[href]'); if (a) location.hash = a.getAttribute('href'); } if (e.key === 'Escape') sg.style.display = 'none'; });
document.addEventListener('click', e => { if (!e.target.closest('.search')) sg.style.display = 'none'; });
window.addEventListener('hashchange', () => { sg.style.display = 'none'; qi.value = ''; route(); });

function route() {
  const h = location.hash.slice(1) || 'inicio', app = $('#app');
  for (const a of document.querySelectorAll('.nav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + h);
  if (h.startsWith('p-') && byId.has(h.slice(2))) { const p = byId.get(h.slice(2)); app.innerHTML = viewProduto(p); bindProduto(p); document.title = `${p.nome} · Qual Levar`; }
  else if (h === 'ar-condicionado') { app.innerHTML = viewCatalogo(); bindCatalogo(); document.title = 'Ar-condicionado · Qual Levar'; }
  else if (h === 'comparar') { app.innerHTML = viewComparar(); document.title = 'Comparar · Qual Levar'; }
  else if (h === 'ranking') { app.innerHTML = viewRanking(); document.title = 'Rankings · Qual Levar'; }
  else if (h === 'ofertas') { app.innerHTML = viewOfertas(); document.title = 'Ofertas · Qual Levar'; }
  else if (h === 'categorias') { app.innerHTML = viewCategorias(); document.title = 'Categorias · Qual Levar'; }
  else if (h === 'metodologia') { app.innerHTML = viewMetodo(); document.title = 'Como funciona · Qual Levar'; }
  else { app.innerHTML = viewHome(); bindHome(); document.title = 'Qual Levar'; }
  renderTray(); window.scrollTo(0, 0);
}
route();
}
