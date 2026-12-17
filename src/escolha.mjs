// Jornada de decisão no navegador: perguntas → explicação → critérios editáveis → catálogo filtrado.
// O perfil fica guardado neste navegador (sem cadastro) e acompanha catálogo, produto e comparador.
import { JORNADAS, CRITERIOS, EXPLICA, IMP, avaliar, codificar, decodificar, descrever, testar, perguntasVisiveis, marcasDe, curadoria, diferenciais, focoDe, motivoNoGrupo, pagarMais, praticaTela } from './jornada.mjs';
import { cartao, ico, lojasCard } from './vitrine.mjs';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const store = { get(k, d) { try { const v = localStorage.getItem('ql_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('ql_' + k, JSON.stringify(v)); } catch { } } };
const cache = {};
const dados = id => cache[id] ||= fetch(`/assets/dados/${id}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
export const temJornada = c => !!JORNADAS[c];

// Ícones das opções (traço simples, mesma linguagem dos demais ícones do site)
const I = {
  bola: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l3.6 2.6-1.4 4.2H9.8L8.4 10.1z"/>',
  filme: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M3.5 9.5h17M7.5 5.5l2 4M12.5 5.5l2 4M17.5 5.5l2 4"/>',
  controle: '<path d="M7 8h10a4 4 0 0 1 4 4.5l-.6 3.2a2 2 0 0 1-3.5.9L15 14H9l-1.9 2.6a2 2 0 0 1-3.5-.9L3 12.5A4 4 0 0 1 7 8z"/><path d="M8 10.5v3M6.5 12h3M15.5 11.5h.01M17.5 13h.01"/>',
  antena: '<rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M8 4l4 5 4-5"/>',
  familia: '<circle cx="8" cy="8" r="2.6"/><circle cx="16" cy="8" r="2.6"/><path d="M3.5 19c.5-3.5 2.3-5.5 4.5-5.5s4 2 4.5 5.5M11.5 19c.5-3.5 2.3-5.5 4.5-5.5s4 2 4.5 5.5"/>',
  mix: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  meia: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  lua: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  cama: '<path d="M3 18V7M3 14h18v4M21 14v-2.5a3 3 0 0 0-3-3h-7v5.5"/><circle cx="7" cy="11" r="1.8"/>',
  sofa: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM5 17v2M19 17v2"/>',
  mesa: '<rect x="6" y="4" width="12" height="8" rx="1.2"/><path d="M3 15h18M6 15v5M18 15v5M10 12v3M14 12v3"/>',
  loja: '<path d="M4 9l1.5-4.5h13L20 9"/><path d="M4 9h16v2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0zM5.5 13v7h13v-7M10 20v-4h4v4"/>',
};
const icone = k => I[k] ? `<svg class="jq-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>` : '';

// ---------------- Peças compartilhadas ----------------
const SIM = { true: ['ok', 'check', 'Atende'], false: ['nao', 'x', 'Não atende'], null: ['sem', 'info', 'Não confirmado'] };
export function explicacao(cat, id, porque) {
  const e = EXPLICA[cat]?.[id]; if (!e) return '';
  return `<article class="jx" id="exp-${id}"><h3>${esc(e.t)}</h3>${porque ? `<p class="jx-pq"><b>Por que para você:</b> ${esc(porque)}</p>` : ''}<p>${esc(e.n1)}</p>
  <details><summary>Entenda a tecnologia</summary><div class="jx-b">${e.n2}</div></details>
  <details><summary>Aprofundamento, limitações e fontes</summary><div class="jx-b">${e.n3}</div></details></article>`;
}
// Painel de critérios (grupo 3): ativar, mudar a importância, ver quantos modelos atendem
export function painel(cat, crits, res) {
  return `<ul class="jp">${crits.map((c, i) => { const d = descrever(cat, c); if (!d) return ''; const k = res?.contagem[c.id];
    return `<li class="jp-i${c.imp === 'x' ? ' off' : ''}${d.semDado ? ' sd' : ''}" data-i="${i}">
    <label class="jp-on"><input type="checkbox" data-on${c.imp !== 'x' ? ' checked' : ''} aria-label="Usar ${esc(d.nome)}"></label>
    <div class="jp-t"><b>${esc(d.nome)}</b><small>${esc(d.tec)}</small>${c.porque ? `<span class="jp-pq">${esc(c.porque)}</span>` : ''}
    ${d.semDado || res?.semDado?.includes(c.id) ? `<span class="jp-sd">${c.id === 'orc' ? 'Ainda sem preços verificados: guardamos o valor e ele passa a filtrar quando os preços chegarem.' : 'Ainda sem dado verificado no catálogo: aparece como não confirmado e não elimina modelos.'}</span>` : k ? `<span class="jp-n">${fmt(k.sim)} modelos atendem${k.sem ? ` · ${fmt(k.sem)} sem confirmação` : ''}</span>` : ''}</div>
    <select data-imp aria-label="Importância de ${esc(d.nome)}">${['i', 'd', 'o'].map(v => `<option value="${v}"${(c.imp === 'x' ? c.imp0 || 'd' : c.imp) === v ? ' selected' : ''}>${IMP[v]}</option>`).join('')}</select>
    <a class="jp-x" href="/${cat}/entenda/#${d.exp}" title="Entenda">?</a></li>`; }).join('')}</ul>`;
}
// Liga o painel a uma lista de critérios; chama mudou() a cada alteração
function ligarPainel(box, crits, mudou) {
  box.addEventListener('change', e => {
    const li = e.target.closest('[data-i]'); if (!li) return; const c = crits[Number(li.dataset.i)];
    if (e.target.matches('[data-on]')) { if (e.target.checked) { c.imp = c.imp0 || 'd'; } else { c.imp0 = c.imp; c.imp = 'x'; } }
    if (e.target.matches('[data-imp]')) { c.imp = e.target.value; c.imp0 = c.imp; }
    mudou();
  });
}
// Cartão no contexto do perfil: o que todos atendem vira resumo; destaque para diferenciais, limitações e o que não está confirmado.
const anot = (cat, crits, l, sd = [], grupo = [], vis, motivo) => {
  const it = crits.filter(c => c.imp !== 'x' && !sd.includes(c.id)).map(c => ({ c, d: descrever(cat, c), v: l.r[c.id] })).filter(x => x.d && !x.d.semDado);
  const ok = it.filter(x => x.v === true), no = it.filter(x => x.v === false), nc = it.filter(x => x.v == null);
  const { dif, lim } = diferenciais(cat, l.p, grupo.length ? grupo : [l.p], vis || (grupo.length ? grupo : [l.p]), focoDe(cat, crits));
  const at = [...no.map(x => [x.c.imp === 'i' ? 'x' : 'alerta', x.c.id === 'faixa' ? 'Nível de recursos acima do que você indicou' : `${x.d.nome}: ${x.c.imp === 'i' ? 'fora do critério' : 'não atende'}`]), ...lim.map(t => ['alerta', t]), ...nc.map(x => ['info', `${x.d.nome}: não confirmado`])].slice(0, 3);
  return `<div class="jd">${motivo ? `<p class="jd-m"><b>Por que considerar:</b> ${esc(motivo)}</p>` : ''}${dif.length ? `<ul class="jd-l dif">${dif.map(t => `<li>${ico('check')}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
  ${at.length ? `<ul class="jd-l at">${at.map(([i, t]) => `<li class="${i}">${ico(i)}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
  ${it.length ? `<details class="jd-r"><summary>Atende a ${ok.length} de ${it.length} critérios do seu perfil</summary><ul class="jc">${it.map(x => `<li class="${SIM[x.v][0]}">${ico(SIM[x.v][1])}<span>${esc(x.d.nome)} <small>${IMP[x.c.imp].toLowerCase()}</small></span></li>`).join('')}</ul></details>` : ''}</div>`;
};
export const cartaoPerfil = (cat, crits, l, sd, grupo, vis, motivo) => cartao(l.p, { id: cat }).replace(/<ul class="pc-pts">[\s\S]*?<\/ul>/, '').replace(/<p class="pc-ind">[\s\S]*?<\/p>/, '') /* o "indicado para" genérico sai: no perfil, valem os diferenciais do seu uso */.replace('<div class="pc-f">', anot(cat, crits, l, sd, grupo, vis, motivo) + '<div class="pc-f">');
// Curadoria: poucos grupos, cada um com o porquê
export function curadoriaHTML(cat, crits, res) {
  const G = curadoria(cat, res, crits), grupo = res.compat.map(l => l.p);
  if (!G.length) return '';
  return `<section class="cur"><div class="cur-h"><h3>Selecionamos para você</h3><p>${fmt(res.compat.length)} modelos atendem ao que você pediu. Estes grupos ajudam a chegar a poucas opções; o catálogo completo continua logo abaixo.</p></div>
  ${G.map(g => `<div class="cur-g"><div class="cur-gh"><b>${esc(g.titulo)}</b><span>${esc(g.explica)}</span><a class="cur-cmp" href="/comparar/?c=${cat}&ids=${g.itens.map(l => encodeURIComponent(l.p.id)).join(',')}">Comparar estes ${g.itens.length}</a></div>${g.nota ? `<details class="cur-n"><summary>Como escolher entre eles</summary>${g.nota.tecnologias.map(t => `<p><b>${esc(t.nome)}:</b> ${esc(t.texto)}</p>`).join('')}<p class="cur-lim">${ico('info')} ${esc(g.nota.limite)}</p></details>` : ''}<div class="grid-p cur-p">${g.itens.map(l => cartaoPerfil(cat, crits, l, res.semDado, grupo, g.itens.map(x => x.p), motivoNoGrupo(cat, l, g.itens, focoDe(cat, crits)))).join('')}</div></div>`).join('')}
  ${res.compat.some(l => l.p.preco_min) ? '' : '<p class="fine cur-f">Sem preços verificados ainda, não mostramos grupos de "mais barato" ou "melhor custo-benefício". Eles aparecem quando as lojas parceiras informarem os preços.</p>'}</section>`;
}
// Barra de marcas: total na categoria, quantos atendem ao perfil; toque para incluir, de novo para excluir
export function marcasBarra(cat, crits, lista) {
  const semMarca = crits.filter(c => !/marca$/.test(c.id));
  const r0 = avaliar(cat, lista, semMarca), comp = {}; for (const l of r0.compat) comp[l.p.marca] = (comp[l.p.marca] || 0) + 1;
  const inc = crits.find(c => c.id === 'marca')?.args || [], exc = crits.find(c => c.id === 'semmarca')?.args || [];
  const ms = marcasDe(lista, 40).filter(m => comp[m.marca] || inc.includes(m.marca) || exc.includes(m.marca)).sort((a, b) => (comp[b.marca] || 0) - (comp[a.marca] || 0)).slice(0, 14);
  return `<div class="mkb"><div class="mkb-h"><b>Marcas</b><span>Toque para escolher; toque de novo para excluir.</span><a href="/${cat}/marcas/">Conhecer marcas e linhas</a></div><div class="mkb-g">${ms.map(m => { const st = inc.includes(m.marca) ? 'inc' : exc.includes(m.marca) ? 'exc' : ''; return `<button type="button" class="mk ${st}" data-mk="${esc(m.marca)}" aria-pressed="${!!st}">${st === 'inc' ? ico('check') : st === 'exc' ? ico('x') : ''}<b>${esc(m.marca)}</b><small>${fmt(comp[m.marca] || 0)} de ${fmt(m.n)}</small></button>`; }).join('')}</div></div>`;
}
export function alternarMarca(crits, marca) {
  const get = id => crits.find(c => c.id === id), tira = (id, m) => { const c = get(id); if (c) { c.args = c.args.filter(x => x !== m); if (!c.args.length) crits.splice(crits.indexOf(c), 1); } };
  const inc = get('marca')?.args.includes(marca), exc = get('semmarca')?.args.includes(marca);
  if (!inc && !exc) { const c = get('marca'); if (c) c.args.push(marca); else crits.push({ id: 'marca', args: [marca], imp: 'i', porque: 'Você escolheu esta marca.' }); }
  else if (inc) { tira('marca', marca); const c = get('semmarca'); if (c) c.args.push(marca); else crits.push({ id: 'semmarca', args: [marca], imp: 'i', porque: 'Você excluiu esta marca.' }); }
  else tira('semmarca', marca);
}
export const perfilSalvo = cat => store.get('perfil_' + cat, null);
const salvarPerfil = (cat, r, crits, resumo) => store.set('perfil_' + cat, { r, k: codificar(crits), resumo, em: Date.now() });
export const urlModelos = (cat, crits) => `/${cat}/modelos/?` + codificar(crits).map(k => 'k=' + encodeURIComponent(k)).join('&');

// ---------------- Página "Me ajude a escolher" ----------------
export async function jornadaPagina() {
  const box = $('[data-jornada]'); if (!box) return;
  const cat = box.dataset.jornada, J = JORNADAS[cat]; if (!J) return;
  let d; try { d = await dados(cat); } catch { box.innerHTML = '<p class="notice">Não foi possível carregar os dados agora. Tente recarregar a página.</p>'; return; }
  const base = d.produtos.filter(p => p.rec), marcas = marcasDe(base, 14);
  const nCap = {}; for (const p of base) if (p.btu >= 9000) nCap[p.btu] = (nCap[p.btu] || 0) + 1;
  const caps = Object.keys(nCap).map(Number).filter(c => nCap[c] >= 15); // capacidades comerciais comuns (ignora capacidades raras)
  const sp = new URLSearchParams(location.search), salvo = perfilSalvo(cat);
  let r = {}, passo = 0, crits = null;
  for (const q of J.perguntas) { const v = sp.getAll(q.id); if (v.length) r[q.id] = q.multi ? v : v[0]; }
  if (Object.keys(r).length) passo = perguntasVisiveis(cat, r).findIndex(q => r[q.id] == null); else if (sp.has('editar') && salvo?.r) { r = { ...salvo.r }; passo = 0; }
  if (passo < 0) passo = perguntasVisiveis(cat, r).length;
  const top = () => box.scrollIntoView({ block: 'start', behavior: 'smooth' });

  const pergunta = () => {
    const qs = perguntasVisiveis(cat, r), q = qs[passo];
    if (!q) return resultado();
    $$('.jz-p li').forEach((li, i) => li.classList.toggle('on', i === 0));
    let ops = q.opcoes;
    if (q.opcoes === 'marcas') { // quantos modelos de cada marca atendem às respostas dadas até aqui
      const cs = J.criterios(r, { regra: d.regra_capacidade, caps, base }).filter(c => !/marca$/.test(c.id)), comp = {};
      for (const l of avaliar(cat, base, cs).compat) comp[l.p.marca] = (comp[l.p.marca] || 0) + 1;
      ops = [...marcas.map(m => ({ v: m.marca, t: m.marca, d: `${fmt(comp[m.marca] || 0)} de ${fmt(m.n)} modelos combinam com suas respostas` })), { v: 'sp', t: 'Não tenho preferência' }];
    }
    const sel = [].concat(r[q.id] || []);
    box.innerHTML = `<div class="jq"><div class="jq-top"><span class="jq-pr">Pergunta ${passo + 1} de ${qs.length}</span><span class="jq-bar"><i style="width:${Math.round(passo / qs.length * 100)}%"></i></span><a class="jq-pular" href="/${cat}/modelos/">Ir direto aos modelos →</a></div>
      <h2>${esc(q.titulo)}</h2>${q.ajuda ? `<p class="jq-aj">${esc(q.ajuda)}</p>` : ''}
      <div class="jq-g${q.multi ? ' multi' : ''}${ops.some(o => o.i) ? ' ic' : ''}">${ops.map(o => q.multi ? `<label class="jq-o${sel.includes(o.v) ? ' on' : ''}"><input type="checkbox" value="${esc(o.v)}"${sel.includes(o.v) ? ' checked' : ''}><b>${esc(o.t)}</b>${o.d ? `<small>${esc(o.d)}</small>` : ''}</label>` : `<button class="jq-o${sel.includes(o.v) ? ' on' : ''}" type="button" data-v="${esc(o.v)}">${icone(o.i)}<b>${esc(o.t)}</b>${o.d ? `<small>${esc(o.d)}</small>` : ''}</button>`).join('')}</div>
      <div class="jq-nav">${passo ? '<button class="lnk" type="button" data-volta>← Voltar</button>' : '<span></span>'}${q.multi ? '<button class="btn" type="button" data-segue>Continuar</button>' : `<button class="lnk" type="button" data-pula>${q.opcoes.some?.(o => o.v === 'ns') ? 'Não sei, pular' : 'Pular'}</button>`}</div></div>`;
    box.onclick = e => {
      const b = e.target.closest('[data-v]');
      if (b) { r[q.id] = b.dataset.v; limpar(); passo++; pergunta(); top(); return; }
      if (e.target.matches('[data-volta]')) { passo = Math.max(0, passo - 1); pergunta(); top(); }
      if (e.target.matches('[data-pula]')) { delete r[q.id]; passo++; pergunta(); top(); }
      if (e.target.matches('[data-segue]')) { const v = $$('input:checked', box).map(i => i.value); if (v.includes('sp') || !v.length) r[q.id] = ['sp']; else r[q.id] = v; limpar(); passo++; pergunta(); top(); }
    };
    box.onchange = e => { const l = e.target.closest('.jq-o'); if (!l) return; if (e.target.value === 'sp' && e.target.checked) $$('input', box).forEach(i => { if (i !== e.target) { i.checked = false; i.closest('.jq-o').classList.remove('on'); } }); else if (e.target.checked) { const s = $('input[value="sp"]', box); if (s) { s.checked = false; s.closest('.jq-o').classList.remove('on'); } } l.classList.toggle('on', e.target.checked); };
  };
  // Respostas que deixaram de fazer sentido (pergunta condicional que sumiu) saem do perfil
  const limpar = () => { const vis = new Set(perguntasVisiveis(cat, r).map(q => q.id)); for (const k of Object.keys(r)) if (!vis.has(k)) delete r[k]; };

  const resultado = () => {
    crits = crits || J.criterios(r, { regra: d.regra_capacidade, caps, base });
    const calc = J.calculo ? J.calculo(r, d.regra_capacidade || { btu_por_m2: 600, btu_por_m2_sol: 800, btu_por_pessoa_ou_aparelho: 600 }) : null;
    const resumo = J.resumo(r), adq = J.adq(r);
    const exps = [...new Set([...crits.map(c => CRITERIOS[cat][c.id]?.exp), ...(J.aprender?.(r) || [])].filter(Boolean))];
    const porque = Object.fromEntries(crits.map(c => [CRITERIOS[cat][c.id].exp, c.porque]));
    const desenha = () => {
      const res = avaliar(cat, base, crits, { adq });
      salvarPerfil(cat, r, crits, resumo);
      $('[data-painel]', box).innerHTML = painel(cat, crits, res);
      const n = res.compat.length;
      $('[data-n]', box).innerHTML = n ? `<b>${fmt(n)}</b> ${n === 1 ? 'modelo atende' : 'modelos atendem'} aos critérios indispensáveis${res.confirmar.length ? `, e ${fmt(res.confirmar.length)} ${res.confirmar.length === 1 ? 'pode atender' : 'podem atender'}, mas falta confirmar algum dado` : ''}.` : `<b>Nenhum modelo</b> atende a todos os critérios indispensáveis.${res.flex.length ? ' Veja o que flexibilizar abaixo.' : ''}`;
      $('[data-flex]', box).innerHTML = flexHTML(cat, res);
      $('[data-ir]', box).href = urlModelos(cat, crits);
      $('[data-ir]', box).textContent = `Encontrar produtos com essas características${n ? ` (${fmt(n)})` : ''}`;
      $('[data-previa]', box).innerHTML = marcasBarra(cat, crits, base) + curadoriaHTML(cat, crits, res) + (n ? `<p class="cur-mais"><a class="btn ghost" href="${urlModelos(cat, crits)}">Ver todos os ${fmt(n)} compatíveis, com filtros</a></p>` : '');
    };
    box.innerHTML = `<div class="jr">
      <div class="jr-h"><span class="eyebrow">Seu perfil</span><h2>${esc(resumo)}</h2><button class="lnk" type="button" data-refaz>Mudar respostas</button></div>
      ${calc ? (() => { const alvo = Number(crits.find(c => c.id === 'cap')?.args[0]), prox = caps.filter(c => c > alvo).sort((a, b) => a - b)[0];
        return `<div class="jr-calc"><b>Capacidade estimada: cerca de ${fmt(calc.btu)} BTU/h → ${fmt(alvo)} BTU/h</b>
        <details><summary>Ver a conta</summary><p>Regra A (LG): ${fmt(calc.a)} BTU/h · Regra B (Samsung): ${fmt(calc.b)} BTU/h. Usamos a média e a capacidade comercial logo acima.</p><p class="fine">${esc(d.regra_capacidade.aviso || '')}</p></details>
        ${calc.avisos.map(a => `<p class="jr-av">${ico('alerta')}${esc(a)}</p>`).join('')}
        ${calc.max > alvo && prox ? `<p class="jr-av">${ico('info')}Pela regra mais conservadora, o cômodo pede ${fmt(calc.max)} BTU/h, acima de ${fmt(alvo)}. Se ele tiver muito vidro, for no último andar ou receber sol forte o dia todo, considere ${fmt(prox)} BTU/h. Sem esses fatores, a capacidade maior tende a custar mais e a controlar pior a umidade. <a href="${urlModelos(cat, crits.map(c => c.id === 'cap' ? { ...c, args: [prox, prox] } : c))}">Ver modelos de ${fmt(prox)} BTU/h</a></p>` : ''}</div>`; })() : ''}
      <div class="jr-g"><div class="jr-l"><h2 class="jr-st">1. Entenda o que importa para você</h2><p class="jr-d">Comece pelo resumo de cada característica. Abra os detalhes para aprofundar.</p>${exps.map(x => explicacao(cat, x, porque[x])).join('')}</div>
      <div class="jr-r"><div class="jr-sticky"><h2 class="jr-st">2. Características recomendadas para o seu perfil</h2><p class="jr-d">Ligue, desligue ou mude a importância. <b>Indispensável</b> elimina quem não atende; <b>desejável</b> coloca à frente quem atende; <b>opcional</b> desempata.</p>
        <div data-painel></div><p class="jr-n" data-n aria-live="polite"></p><div data-flex></div>
        <a class="btn lg jr-ir" data-ir href="#">Encontrar produtos com essas características</a>
        <p class="fine">A ordem dos resultados usa só esses critérios e a adequação ao seu uso. Comissão de loja não entra na conta.</p></div></div></div>
      <div><h2 class="jr-st" style="margin-top:28px">3. Compare poucas opções</h2><div data-previa></div></div></div>`;
    $$('.jz-p li').forEach((li, i) => li.classList.toggle('on', i < 3));
    ligarPainel($('[data-painel]', box), crits, desenha);
    box.onclick = e => { const mk = e.target.closest('[data-mk]'); if (mk) { alternarMarca(crits, mk.dataset.mk); desenha(); return; } if (e.target.matches('[data-refaz]')) { crits = null; passo = 0; pergunta(); top(); } const f = e.target.closest('[data-flexi]'); if (f) { const c = crits.find(c => c.id === f.dataset.flexi); if (c) { c.imp = 'd'; c.imp0 = 'd'; desenha(); } } };
    box.onchange = null;
    desenha();
    const u = new URLSearchParams(); for (const [k, v] of Object.entries(r)) [].concat(v).forEach(x => u.append(k, x)); history.replaceState(null, '', location.pathname + '?' + u);
  };
  pergunta();
}
const flexHTML = (cat, res) => res.flex.length ? `<div class="jf"><b>O que flexibilizar</b>${res.flex.slice(0, 3).map(f => { const d = descrever(cat, f.c); return `<p>Se <b>${esc(d.nome.toLowerCase())}</b> deixar de ser indispensável, entram <b>${fmt(f.ganho)}</b> ${f.ganho === 1 ? 'modelo' : 'modelos'}.${f.perda ? ` O que você perde: ${esc(f.perda)}.` : ''} <button class="lnk" type="button" data-flexi="${esc(f.c.id)}">Tornar desejável</button></p>`; }).join('')}</div>` : '';

// ---------------- Catálogo com perfil (grupos 1 a 4 combinados) ----------------
// Recebe a lista já filtrada pelos filtros técnicos e de marca; devolve o HTML da grade e o painel.
export function catalogoPerfil(cat, box, lista, onChange) {
  if (!JORNADAS[cat]) return null;
  const sp = new URLSearchParams(location.search);
  let crits = decodificar(sp.getAll('k')).filter(c => CRITERIOS[cat][c.id]); // ignora critérios desconhecidos (links antigos)
  const salvo = perfilSalvo(cat);
  if (!crits.length) {
    if (salvo?.k?.length && !$('.jp-salvo', box)) { const p = document.createElement('p'); p.className = 'lembrete jp-salvo'; p.innerHTML = `Você tem um perfil salvo: <b>${esc(salvo.resumo)}</b>. <a href="${urlModelos(cat, decodificar(salvo.k))}">Aplicar aos modelos</a> · <a href="/${cat}/escolher/?editar=1">Editar</a>`; box.prepend(p); }
    return null;
  }
  return crits;
}
export function grade(cat, crits, lista, adq, lim = 24) {
  const res = avaliar(cat, lista, crits, { adq });
  const outrasMarcas = crits.some(c => c.id === 'marca' && c.imp === 'i') ? res.proximos.filter(l => l.falhaInd[0].id === 'marca').slice(0, 4) : [];
  const prox = res.compat.length < 6 ? res.proximos.filter(l => !outrasMarcas.includes(l)).slice(0, 6) : [];
  const grupo = res.compat.map(l => l.p);
  let h = marcasBarra(cat, crits, lista) + (lim <= 24 ? curadoriaHTML(cat, crits, res) : '');
  if (res.compat.length) h += `<h3 class="jg-h" id="todos">Todos os compatíveis <small>${fmt(res.compat.length)}</small></h3><p class="jg-d">Primeiro os que atendem a mais características desejáveis; depois, a adequação ao seu uso.</p><div class="grid-p" data-jg="compat">${res.compat.slice(0, lim).map(l => cartaoPerfil(cat, crits, l, res.semDado, grupo)).join('')}</div>${res.compat.length > lim ? `<p class="mais"><button class="btn ghost" type="button" data-jmais>Mostrar mais (${fmt(res.compat.length - lim)})</button></p>` : ''}`;
  else h += `<div class="callout warn">${ico('alerta')}<div><p><b>Nenhum modelo atende a todos os critérios indispensáveis.</b> Não removemos nenhum critério por conta própria.</p>${flexHTML(cat, res)}</div></div>`;
  if (res.compat.length && res.flex.length) h += flexHTML(cat, res);
  if (outrasMarcas.length) h += `<h3 class="jg-h">Alternativas de outras marcas <small>atendem ao resto</small></h3><div class="grid-p">${outrasMarcas.map(l => cartaoPerfil(cat, crits, l, res.semDado)).join('')}</div>`;
  if (prox.length) h += `<h3 class="jg-h">Próximos do seu perfil, com ressalva</h3><p class="jg-d">Cada um deixa de atender a um critério indispensável, indicado no cartão.</p><div class="grid-p">${prox.map(l => cartaoPerfil(cat, crits, l, res.semDado)).join('')}</div>`;
  if (res.confirmar.length) h += `<details class="jg-conf"><summary>Podem atender, mas falta confirmar algum dado <small>${fmt(res.confirmar.length)}</small></summary><p class="jg-d">A ficha oficial desses modelos não informa algum critério indispensável. Não presumimos que tenham ou não tenham.</p><div class="grid-p">${res.confirmar.slice(0, 12).map(l => cartaoPerfil(cat, crits, l, res.semDado)).join('')}</div></details>`;
  return { html: h, res };
}
export function painelCatalogo(cat, crits, res, resumo) {
  return `<section class="jpc"><div class="jpc-h"><div><span class="eyebrow">Características recomendadas para você</span><b>${esc(resumo || 'Sua pesquisa')}</b></div><a class="lnk" href="/${cat}/escolher/?editar=1">Editar respostas</a></div>
  <details class="jpc-d" data-jpc-d><summary>${res.ativos.length} características ativas · ajustar</summary>${painel(cat, crits, res)}</details><p class="fine">Indispensável elimina; desejável ordena; opcional desempata. Os filtros técnicos ao lado continuam valendo junto com estes. <a href="/${cat}/modelos/">Limpar perfil</a></p></section>`;
}
export { ligarPainel, codificar };
export const adqDe = cat => { const s = perfilSalvo(cat); try { return s?.r ? JORNADAS[cat].adq(s.r) : 'adequacao'; } catch { return 'adequacao'; } };
export const resumoDe = cat => perfilSalvo(cat)?.resumo || '';

// ---------------- Produto: como ele atende ao seu perfil ----------------
const NIVEL = { entrada: 'Entrada', intermediaria: 'Intermediária', topo: 'Topo de linha' };
export async function perfilProduto() {
  const box = $('[data-pd-perfil]'); if (!box) return;
  const [cat, id] = box.dataset.pdPerfil.split(':'), salvo = perfilSalvo(cat);
  if (!JORNADAS[cat]) return;
  let d; try { d = await dados(cat); } catch { return; }
  const p = d.produtos.find(x => x.id === id); if (!p) return;
  const base = d.produtos.filter(x => x.rec && x.id !== p.id);
  // Equivalentes: mesmas características centrais, outras marcas (e da mesma marca, se houver)
  const eq = cat === 'televisores'
    ? q => q.polegadas && p.polegadas && Math.abs(q.polegadas - p.polegadas) <= 5 && (q.linha || '') === (p.linha || '') && String(q.tela || '').split(' ')[0] === String(p.tela || '').split(' ')[0]
    : q => q.btu === p.btu && q.funcao === p.funcao;
  const ordem = cat === 'televisores' ? (a, b) => (b.adequacao || 0) - (a.adequacao || 0) : (a, b) => (a.kwh_ano || 9e9) - (b.kwh_ano || 9e9);
  const outras = base.filter(q => q.marca !== p.marca && eq(q)).sort(ordem), mesma = base.filter(q => q.marca === p.marca && eq(q)).sort(ordem);
  const linha = `<div class="jpl"><span class="eyebrow">Marca e linha</span><p><b>${esc(p.marca)}</b>${p.fab?.serie ? ` · linha ${esc(p.fab.serie)}` : ''}${p.linha ? ` · nível de recursos: ${NIVEL[p.linha]}` : ''}${p.preco_min ? ` · a partir de R$ ${fmt(p.preco_min, 2)}` : ''}</p><a class="lnk" href="/${cat}/marcas/#${esc(String(p.marca).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">Ver as linhas da ${esc(p.marca)}</a></div>`;
  const alt = (t, l) => l.length ? `<div class="jpa"><h3>${t}</h3><div class="grid-p cur-p">${l.slice(0, 3).map(q => cartao(q, { id: cat }).replace(/<ul class="pc-pts">[\s\S]*?<\/ul>/, '')).join('')}</div></div>` : '';
  let perfil = '';
  if (!salvo?.k?.length) perfil = `<div class="jpp vazio"><p><b>${cat === 'televisores' ? 'Esta TV' : 'Este modelo'} serve para você?</b> Responda algumas perguntas e veja aqui o que ${cat === 'televisores' ? 'ela' : 'ele'} atende.</p><a class="btn sm" href="/${cat}/escolher/">Me ajude a escolher</a></div>`;
  else {
    const crits = decodificar(salvo.k).filter(c => c.imp !== 'x' && CRITERIOS[cat][c.id]);
    const L = crits.map(c => ({ c, d: descrever(cat, c), v: testar(cat, c, p) })).filter(x => x.d && !x.d.semDado);
    const falha = L.filter(x => x.c.imp === 'i' && x.v === false);
    perfil = `<div class="jpp"><div class="jpp-h"><span class="eyebrow">Para o seu perfil</span><b>${esc(salvo.resumo)}</b></div>
    <p class="jpp-v ${falha.length ? 'nao' : 'ok'}">${falha.length ? `Não atende a ${falha.length === 1 ? 'um critério indispensável' : falha.length + ' critérios indispensáveis'}: ${esc(falha.map(x => x.d.nome.toLowerCase()).join(', '))}.` : 'Atende aos critérios indispensáveis que puderam ser verificados.'}</p>
    <details><summary>Ver os ${L.length} critérios</summary><ul class="jc">${L.map(x => `<li class="${SIM[x.v][0]}">${ico(SIM[x.v][1])}<span>${esc(x.d.nome)} <small>${IMP[x.c.imp].toLowerCase()}${x.v == null ? ' · não confirmado' : ''}</small></span></li>`).join('')}</ul></details>
    <p><a class="btn sm" href="${urlModelos(cat, decodificar(salvo.k))}">Ver modelos compatíveis</a> <a class="lnk" href="/${cat}/escolher/?editar=1">Editar perfil</a></p></div>`;
  }
  box.innerHTML = perfil + linha;
  const fim = document.createElement('section'); fim.className = 'jalt';
  fim.innerHTML = alt(`Equivalentes de outras marcas`, outras) + alt(`Outras opções da ${esc(p.marca)}`, mesma);
  if (fim.innerHTML) (box.closest('.pd-main') || box.parentElement).appendChild(fim);
}

// ---------------- Comparador: comparação prática pelo perfil ----------------
export function comparacaoPratica(cat, ps) {
  const salvo = perfilSalvo(cat); if (!JORNADAS[cat]) return '';
  const crits = salvo?.k?.length ? decodificar(salvo.k).filter(c => c.imp !== 'x' && CRITERIOS[cat][c.id]) : [];
  const lin = crits.map(c => { const d = descrever(cat, c); return d ? `<tr><th>${esc(d.nome)}<br><small>${IMP[c.imp]}</small></th>${ps.map(p => { const v = testar(cat, c, p); return `<td class="jt-${SIM[v][0]}">${ico(SIM[v][1])} ${SIM[v][2]}</td>`; }).join('')}</tr>` : ''; }).join('');
  const usos = `<tr><th>Para quem faz sentido</th>${ps.map(p => `<td>${(p.adq_motivos || []).slice(0, 3).map(m => `<span class="jt-m">${ico('check')}${esc(m)}</span>`).join('') || '<small>Sem ficha do fabricante para avaliar</small>'}</td>`).join('')}</tr>
  <tr><th>Limitações</th>${ps.map(p => `<td>${(p.adq_alertas || []).slice(0, 2).map(m => `<span class="jt-a">${ico('alerta')}${esc(m)}</span>`).join('') || '<small>Nenhuma apontada pelos dados</small>'}</td>`).join('')}</tr>
  ${crits.length ? `<tr><th>Ainda não confirmado</th>${ps.map(p => { const nc = crits.map(c => ({ c, d: descrever(cat, c) })).filter(x => x.d && testar(cat, x.c, p) == null); return `<td>${nc.length ? nc.map(x => `<span class="jt-a">${ico('info')}${esc(x.d.nome)}</span>`).join('') : '<small>Tudo confirmado para o seu perfil</small>'}</td>`; }).join('')}</tr>` : ''}
  ${cat === 'televisores' ? `<tr><th>Tela na prática<br><small>para o seu perfil</small></th>${ps.map(p => `<td><small>${esc(praticaTela(p.tela || p.tecnologia_fab, focoDe(cat, crits)) || 'Tecnologia não informada')}</small></td>`).join('')}</tr>` : ''}
  <tr><th>Marca e linha</th>${ps.map(p => `<td><b>${esc(p.marca)}</b>${p.fab?.serie ? `<br><small>linha ${esc(p.fab.serie)}</small>` : ''}</td>`).join('')}</tr>
  <tr><th>Nível de recursos<br><small>não é preço</small></th>${ps.map(p => `<td>${esc(NIVEL[p.linha] || '—')}</td>`).join('')}</tr>
  <tr><th>Preço</th>${ps.map(p => `<td>${p.preco_min ? `R$ ${fmt(p.preco_min, 2)}` : '<small>Ainda sem preço verificado</small>'}</td>`).join('')}</tr>
  <tr class="jt-lojas"><th>Onde comprar</th>${ps.map(p => `<td class="pv-cell">${lojasCard(p, cat, `/${cat}/${encodeURIComponent(p.id)}/`)}</td>`).join('')}</tr>
  ${(() => { const cp = ps.filter(p => p.preco_min).sort((a, b) => a.preco_min - b.preco_min); if (cp.length < 2) return ''; const b = cp[0];
    return `<tr><th>O que muda pagando mais<br><small>em relação a ${esc(b.marca)} ${esc(b.modelo_ui)}</small></th>${ps.map(p => { if (p === b || !p.preco_min) return `<td>${p === b ? '<small>Opção mais barata entre estas</small>' : '—'}</td>`; const g = pagarMais(cat, b, p, crits);
      return `<td>${g ? `<b>+R$ ${fmt(g.dif, 2)} (${g.pct}%)</b>${g.ganhos.length ? g.ganhos.map(x => `<span class="${x.relevante ? 'jt-m' : 'jt-a'}">${ico(x.relevante ? 'check' : 'info')}${esc(x.t)}${x.relevante ? '' : ' <small>pouco relevante para o seu perfil</small>'}</span>`).join('') : '<small>Sem característica a mais nos dados: atende aos mesmos requisitos por menos na opção mais barata</small>'}` : '—'}</td>`; }).join('')}</tr>`; })()}`;
  return `<section class="jcmp"><h2>Comparação prática</h2><p class="jr-d">${crits.length ? `Pelo seu perfil: <b>${esc(salvo.resumo)}</b>. <a href="/${cat}/escolher/?editar=1">Editar</a>` : `Responda algumas perguntas para ver aqui o que cada modelo atende. <a href="/${cat}/escolher/">Me ajude a escolher</a>`}</p>
  <div class="scroll"><table class="cmp jt"><thead><tr><th></th>${ps.map(p => `<th>${esc(p.marca)} ${esc(p.modelo_ui)}</th>`).join('')}</tr></thead><tbody>${lin}${usos}</tbody></table></div>
  <h2 style="margin-top:26px">Comparação técnica detalhada</h2><p><label class="jt-dif"><input type="checkbox" data-so-dif> Mostrar só as diferenças</label></p></section>`;
}
export function soDiferencas(root) {
  root.addEventListener('change', e => { if (!e.target.matches('[data-so-dif]')) return; for (const tr of $$('table.cmp:not(.jt) tbody tr', root)) { const v = $$('td', tr).map(td => td.textContent.trim()); tr.hidden = e.target.checked && new Set(v).size <= 1; } });
}

// ---------------- Página de marcas: incluir ou excluir marcas da pesquisa ----------------
export function marcasPagina() {
  const f = $('[data-marcas-form]'); if (!f) return;
  const cat = f.getAttribute('action').split('/')[1];
  f.addEventListener('submit', e => {
    e.preventDefault();
    const inc = $$('[data-marca]', f).filter(s => s.value === 'i').map(s => s.dataset.marca), exc = $$('[data-marca]', f).filter(s => s.value === 'x').map(s => s.dataset.marca);
    const salvo = perfilSalvo(cat), crits = salvo?.k?.length ? decodificar(salvo.k).filter(c => !/marca$/.test(c.id)) : [];
    if (inc.length) crits.push({ id: 'marca', args: inc, imp: 'i' }); if (exc.length) crits.push({ id: 'semmarca', args: exc, imp: 'i' });
    location.href = crits.length ? urlModelos(cat, crits) : `/${cat}/modelos/`;
  });
}
