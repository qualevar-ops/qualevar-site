// Prévia da nova homepage multivertical (versão de avaliação).
// Roda depois do build completo: lê o catálogo e as páginas já geradas e grava /previa/ com noindex,
// fora do sitemap e sem tocar na homepage publicada. Nada aqui altera ranking ou recomendação.
import fs from 'node:fs';
import { custoEfetivo } from '../src/wellness.mjs';

const LIMITE_H = 36; // preço só aparece se confirmado nas últimas 36 h
const agora = Date.now();
const ler = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('pt-BR');
const brl = (v) => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const horas = (iso) => (agora - Date.parse(iso)) / 36e5;
const FOTO = (f) => `/assets/categorias/fotos/${f}.webp`;
const ICO = {
  lupa: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  seta: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  menu: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

if (!fs.existsSync('site/index.html') || !fs.existsSync('build/catalog.json')) { console.log('previa: build ausente, nada a fazer'); process.exit(0); }
const shell = fs.readFileSync('site/index.html', 'utf8');
const cat = ler('build/catalog.json', { categorias: [], produtos: [] });
const pubIds = new Set(cat.categorias.filter((c) => c.status === 'publicado').map((c) => c.id));
const rec = (id) => cat.produtos.filter((p) => p.categoria === id && p.recomendavel && !p.bloqueado);

// ---------- Segmentos e categorias (atuais e futuras) ----------
const SEG = [
  { id: 'casa', curto: 'Casa', nome: 'Casa e eletrodomésticos', desc: 'Capacidade certa e consumo de energia medido pelo Inmetro.', itens: [
    { f: 'geladeira', nome: 'Geladeiras', cat: 'geladeiras', ben: 'Litros certos para a família' },
    { f: 'lavadora', nome: 'Lavadoras', cat: 'lavadoras', ben: 'Capacidade e consumo de água' },
    { f: 'lavaseca', nome: 'Lava e seca', cat: 'lavadoras', url: '/lava-e-seca/', tipo: 'Lava e seca', ben: 'Lave e seque sem varal' },
    { f: 'ar', nome: 'Ar-condicionado', cat: 'ar-condicionado', ben: 'BTUs certos para o cômodo' },
    { f: 'microondas', nome: 'Micro-ondas', cat: 'micro-ondas', ben: 'Tamanho e potência certos' },
    { f: 'airfryer', nome: 'Air fryers', cat: 'air-fryers', ben: 'Capacidade para a família' },
    { f: 'cafeteira', nome: 'Cafeteiras', cat: 'cafeteiras', ben: 'Espresso, cápsula ou filtro' },
    { f: 'robo', nome: 'Robôs aspiradores', cat: 'robos-aspiradores', ben: 'Mapeamento e autonomia' },
  ] },
  { id: 'tec', curto: 'Tecnologia', nome: 'Tecnologia', desc: 'Fichas oficiais dos fabricantes, sem jargão.', itens: [
    { f: 'tv', nome: 'Smart TVs', cat: 'televisores', ben: 'A tecnologia de tela ideal' },
    { f: 'celular', nome: 'Celulares', cat: 'smartphones', ben: 'Os recursos que importam' },
    { f: 'notebook', nome: 'Notebooks', cat: 'notebooks', ben: 'Desempenho para o seu uso' },
    { f: 'fone', nome: 'Fones de ouvido', cat: 'fones-de-ouvido', ben: 'Cancelamento de ruído e conforto' },
    { f: 'tablet', nome: 'Tablets', cat: 'tablets', ben: 'Estudo, trabalho ou lazer' },
    { f: 'monitor', nome: 'Monitores', cat: 'monitores', ben: 'A tela certa para a mesa' },
  ] },
  { id: 'wp', curto: 'Wellness', nome: 'Wellness e Performance', desc: 'Composição real, custo efetivo e ficha técnica conferida.', itens: [
    { f: 'tenis', nome: 'Tênis de corrida', wl: 'tenis-corrida', ben: 'O modelo certo para o seu treino' },
    { f: 'relogio-esportivo', nome: 'Relógios esportivos', wl: 'relogios-esportivos', ben: 'GPS, bateria e métricas' },
    { f: 'creatina', nome: 'Creatina', wl: 'creatina', ben: 'Custo por grama de creatina' },
    { f: 'whey', nome: 'Whey protein', wl: 'whey-protein', ben: 'Custo por 25 g de proteína' },
  ] },
];

// Wellness: só contagens e estágio. Nenhuma recomendação sai daqui.
const WL = {};
for (const it of SEG[2].itens) {
  const d = ler(`build/wellness/${it.wl}.json`, { produtos: [] });
  const ps = d.produtos || [];
  WL[it.wl] = { n: ps.length, preco: ps.filter((p) => p.venda === 'confirmada').length, pagina: fs.existsSync(`site/bem-estar/${it.wl}/index.html`) };
}

for (const s of SEG) for (const it of s.itens) {
  if (it.wl) { const w = WL[it.wl]; it.estado = 'pre'; it.url = w.pagina ? `/bem-estar/${it.wl}/` : null; it.n = w.n; it.preco = w.preco; continue; }
  if (pubIds.has(it.cat)) {
    const ps = rec(it.cat).filter((p) => !it.tipo || p.tipo === it.tipo);
    it.estado = 'pub'; it.url = it.url || `/${it.cat}/`; it.n = ps.length;
  } else { it.estado = 'breve'; it.url = null; }
}
const total = SEG.flatMap((s) => s.itens).filter((i) => i.estado === 'pub' && !i.tipo).reduce((a, i) => a + i.n, 0);

// ---------- Preços confirmados: só modelos recomendáveis, preço de até 36 h, link para a nossa página do modelo ----------
const NOME_CAT = Object.fromEntries(SEG.flatMap((s) => s.itens).filter((i) => i.cat && !i.tipo).map((i) => [i.cat, i]));
const comPreco = cat.produtos.filter((p) => pubIds.has(p.categoria) && p.recomendavel && !p.bloqueado && p.preco_min && (p.ofertas || []).some((o) => o.coletado_em && horas(o.coletado_em) <= LIMITE_H));
const porCat = {};
for (const p of comPreco.sort((a, b) => (b.adequacao || 0) - (a.adequacao || 0))) (porCat[p.categoria] ||= []).push(p);
const vitrine = [];
for (let r = 0; vitrine.length < 8 && r < 8; r++) for (const c of Object.keys(porCat)) if (porCat[c][r] && vitrine.length < 8) vitrine.push(porCat[c][r]);
const multiLoja = comPreco.filter((p) => new Set((p.ofertas || []).map((o) => o.loja)).size >= 2).length;
const cardPreco = (p) => {
  const ofs = (p.ofertas || []).filter((o) => o.coletado_em && horas(o.coletado_em) <= LIMITE_H).sort((a, b) => a.preco - b.preco);
  const lojas = new Set(ofs.map((o) => o.loja)).size, h = Math.max(1, Math.round(horas(ofs[0].coletado_em)));
  const c = NOME_CAT[p.categoria] || { f: 'tv', nome: p.categoria };
  const img = p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='${FOTO(c.f)}';this.className='gen'">` : `<img class="gen" src="${FOTO(c.f)}" alt="" loading="lazy">`;
  return `<a class="pv-of" href="/${esc(p.categoria)}/${esc(p.id)}/"><span class="pv-of-img">${img}</span><span class="pv-of-cat">${esc(c.nome)}</span><b>${esc(p.titulo || p.nome)}</b><small>${esc(p.recursos_txt || p.modelo_ui || '')}</small><span class="pv-of-p"><em>a partir de</em><strong>${brl(ofs[0].preco)}</strong></span><span class="pv-of-l">${esc(ofs[0].loja)}${lojas > 1 ? ` e mais ${lojas - 1} loja${lojas > 2 ? 's' : ''}` : ''} · há ${h} h</span></a>`;
};

// Exemplo de apresentação de preços com dados reais da vertical em pré-lançamento (sem recomendação).
const exWl = [];
for (const c of ['whey-protein', 'creatina']) {
  const ps = (ler(`build/wellness/${c}.json`, { produtos: [] }).produtos || []).map((p) => ({ p, k: custoEfetivo(p, agora) })).filter((x) => x.k);
  ps.sort((a, b) => (c === 'whey-protein' ? a.k.por_25g - b.k.por_25g : a.k.valor - b.k.valor));
  exWl.push(...ps.slice(0, 4).map((x) => ({ ...x, c })));
}
const nCusto = exWl.length;
exWl.length = Math.min(8, exWl.length - (exWl.length % 4)); // linhas completas
const cardWl = ({ p, k, c }) => {
  const f = c === 'creatina' ? 'creatina' : 'whey', h = Math.max(1, Math.round(horas(k.em)));
  const metrica = c === 'creatina' ? `${brl(k.valor)} por grama de creatina` : `${brl(k.por_25g)} por 25 g de proteína`;
  const preco = (p.ofertas || []).filter((o) => o.loja === k.loja).sort((a, b) => a.preco - b.preco)[0]?.preco;
  return `<a class="pv-of" href="/bem-estar/${c}/"><span class="pv-of-img">${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='${FOTO(f)}';this.className='gen'">` : `<img class="gen" src="${FOTO(f)}" alt="" loading="lazy">`}</span><span class="pv-of-cat">${c === 'creatina' ? 'Creatina' : 'Whey protein'} · ${esc(p.marca || '')}</span><b>${esc(p.nome)}</b><small>${p.embalagem_g ? `${fmt(p.embalagem_g)} g` : ''}${p.sabor_nome ? ` · ${esc(p.sabor_nome)}` : ''}</small><span class="pv-of-p">${preco ? `<strong>${brl(preco)}</strong>` : ''}<em class="pv-of-m">${metrica}</em></span><span class="pv-of-l">${esc(k.loja)} · há ${h} h</span></a>`;
};

// ---------- Guias e comparativos existentes ----------
const titulo = (f) => { try { const m = fs.readFileSync(f, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/); return m ? m[1].replace(/<[^>]+>/g, '').trim() : null; } catch { return null; } };
const FOTO_TEMA = [[/tv|oled|led|4k|hz|samsung/i, 'tv'], [/geladeira|frost/i, 'geladeira'], [/lava e seca/i, 'lavaseca'], [/lavadora/i, 'lavadora'], [/ar-condicionado|btu|inverter/i, 'ar'], [/micro/i, 'microondas'], [/inmetro|pagar mais/i, 'notebook']];
const editoriais = [];
for (const [dir, tipo] of [['comparativos', 'Comparação'], ['guias', 'Guia']]) {
  if (!fs.existsSync(`site/${dir}`)) continue;
  for (const id of fs.readdirSync(`site/${dir}`)) {
    const t = titulo(`site/${dir}/${id}/index.html`); if (!t) continue;
    editoriais.push({ u: `/${dir}/${id}/`, t, tipo, f: (FOTO_TEMA.find(([r]) => r.test(id + ' ' + t)) || [, 'tv'])[1] });
  }
}
const DESTAQUE = ['oled-ou-mini-led', 'ar-condicionado-9000-ou-12000-btus', 'tamanho-de-geladeira', 'lavadora-frontal-ou-abertura-superior', 'quando-vale-pagar-mais', 'como-ler-a-etiqueta-do-inmetro'];
const eds = DESTAQUE.map((id) => editoriais.find((e) => e.u.includes(`/${id}/`))).filter(Boolean).slice(0, 6);

let PROD = false; // false: prévia; true: site publicado (Wellness sem link até a liberação)
const U = (i) => (PROD && i.wl ? null : i.url);
// ---------- Cabeçalho novo: segmentos no desktop (mega menu) e no celular (painel) ----------
const itensVis = (s) => (PROD ? s.itens.filter((i) => i.estado === 'pub') : s.itens);
const segsVis = () => SEG.filter((s) => itensVis(s).length);
const tileMenu = (i) => U(i)
  ? `<a href="${U(i)}"><img src="${FOTO(i.f)}" alt="" width="44" height="44" loading="lazy"><span><b>${esc(i.nome)}</b><small>${i.estado === 'pre' ? 'Em pré-lançamento' : esc(i.ben)}</small></span></a>`
  : `<span class="off"><img src="${FOTO(i.f)}" alt="" width="44" height="44" loading="lazy"><span><b>${esc(i.nome)}</b><small>Em breve</small></span></span>`;
const LOGO = (shell.match(/<a class="logo"[\s\S]*?<\/a>/) || ['<a class="logo" href="/">Qual Levar</a>'])[0];
const fazHeader = () => `<header class="pv-top"><div class="wrap pv-top-in">
${LOGO}
<nav class="pv-nav" aria-label="Principal">
<details class="pv-mega"><summary>Categorias</summary><div class="pv-mega-p">${segsVis().map((s) => `<div class="pv-mega-c"><p class="pv-mega-t">${esc(s.nome)}</p>${itensVis(s).map(tileMenu).join('')}</div>`).join('')}</div></details>
<a href="/comparativos/">Comparativos</a><a href="/guias/">Guias</a><a href="/como-funciona/">Como avaliamos</a></nav>
<form class="pv-search" role="search" action="/buscar/" method="get">${ICO.lupa}<input name="q" type="search" placeholder="Buscar produto, marca ou modelo" aria-label="Buscar" autocomplete="off" data-sugg><div class="sugg" role="listbox"></div></form>
<a class="pv-ico pv-fav" href="/favoritos/" aria-label="Favoritos" title="Favoritos">♡<span data-fav-n hidden></span></a><a class="pv-ico pv-m" href="/buscar/" aria-label="Buscar">${ICO.lupa}</a>
<details class="pv-drawer pv-m"><summary class="pv-ico" aria-label="Menu">${ICO.menu}</summary><div class="pv-drawer-p">
${segsVis().map((s, k) => `<details class="pv-dseg"${k === 0 ? ' open' : ''}><summary>${esc(s.nome)}</summary><div>${itensVis(s).map(tileMenu).join('')}</div></details>`).join('')}
<div class="pv-dlinks"><a href="/comparativos/">Comparativos</a><a href="/guias/">Guias</a><a href="/como-funciona/">Como avaliamos</a><a href="/favoritos/">Favoritos</a></div></div></details>
</div></header>`;

// ---------- Corpo ----------
const selo = (i) => i.estado === 'pub' ? (i.n ? `<small>${fmt(i.n)} modelos</small>` : '<small>Disponível</small>') : i.estado === 'pre' ? (U(i) ? '<em class="pv-tag pre">Pré-lançamento</em>' : '<em class="pv-tag pre">Em breve</em>') : '<em class="pv-tag">Em breve</em>';
const tile = (i) => {
  const inner = `<span class="pv-ph"><img src="${FOTO(i.f)}" alt="" width="520" height="520" loading="lazy"></span><b>${esc(i.nome)}</b><span class="pv-ben">${esc(i.ben)}</span>${selo(i)}`;
  return U(i) ? `<a class="pv-cat${i.estado === 'pre' ? ' is-pre' : ''}" href="${U(i)}">${inner}</a>` : `<div class="pv-cat is-off" aria-label="${esc(i.nome)}: em breve">${inner}</div>`;
};
const NECESSIDADES = [['TV para futebol e jogos', '/televisores/escolher/?uso=esportes', 'televisores'], ['Ar para o quarto', '/ar-condicionado/escolher/?amb=quarto', 'ar-condicionado'], ['Geladeira para 4 pessoas', '/geladeiras/escolher/?pessoas=4', 'geladeiras'], ['Lavar e secar sem varal', '/lavadoras/escolher/?secar=nao', 'lavadoras']].filter(([, , c]) => pubIds.has(c));
const pubN = SEG.flatMap((s) => s.itens).filter((i) => i.estado === 'pub').length;

const fazBody = () => (PROD ? fazBodyProd() : fazBodyPrevia());
const fazBodyPrevia = () => `${PROD ? '' : `<div class="pv-aviso"><div class="wrap"><b>Versão de avaliação.</b> Esta página não está indexada e não substitui a homepage publicada. Categorias marcadas como pré-lançamento ou em breve ainda não estão liberadas.</div></div>`}
<section class="pv-hero"><div class="wrap pv-hero-in">
  <div class="pv-hero-txt">
    <p class="pv-kicker">Guia independente de compra</p>
    <h1>Comprar bem é <span>saber escolher.</span></h1>
    <p class="pv-sub">Casa, tecnologia e performance comparados com dados oficiais e preço confirmado por loja e horário. A comissão nunca muda a ordem.</p>
    <form class="pv-busca" role="search" action="/buscar/" method="get">${ICO.lupa}<input name="q" type="search" placeholder="Produto, marca, modelo ou necessidade" aria-label="Buscar produto, marca, modelo ou necessidade" autocomplete="off" data-sugg><button class="btn" type="submit">Buscar</button><div class="sugg" role="listbox"></div></form>
    ${NECESSIDADES.length ? `<div class="pv-chips" aria-label="Atalhos por necessidade">${NECESSIDADES.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</div>` : ''}
  </div>
  <div class="pv-hero-segs" aria-label="Segmentos">${SEG.map((s) => { const capa = s.itens.slice(0, 3); return `<a class="pv-hseg pv-hseg-${s.id}" href="#seg-${s.id}"><span class="pv-hseg-imgs">${capa.map((i) => `<img src="${FOTO(i.f)}" alt="" width="96" height="96">`).join('')}</span><b>${esc(s.nome)}</b><small>${s.id === 'wp' ? 'Em pré-lançamento' : (() => { const k = s.itens.filter((i) => i.estado === 'pub').length; return `${k} categoria${k === 1 ? '' : 's'} disponíve${k === 1 ? 'l' : 'is'} · ${s.itens.length - k} em breve`; })()}</small></a>`; }).join('')}</div>
</div></section>

<section class="pv-sec" id="categorias"><div class="wrap">
  <div class="pv-h"><h2>Escolha pelo segmento</h2><p>${pubN} categorias disponíveis hoje, com ${fmt(total)} modelos comparados. As próximas entram uma de cada vez, com a mesma metodologia.</p></div>
  <div class="pv-tabs" role="tablist" aria-label="Segmentos">${SEG.map((s, k) => `<button type="button" role="tab" data-seg="${s.id}" aria-selected="${k === 0}">${esc(s.curto)}</button>`).join('')}</div>
  ${SEG.map((s, k) => { const vis = s.itens.filter((i) => i.estado !== 'breve'), breve = s.itens.filter((i) => i.estado === 'breve');
    return `<div class="pv-seg pv-seg-${s.id}${k === 0 ? ' is-on' : ''}" id="seg-${s.id}" role="tabpanel"><div class="pv-seg-h"><h3>${esc(s.nome)}</h3><p>${esc(s.desc)}</p></div><div class="pv-grid">${vis.map(tile).join('')}</div>${breve.length ? `<p class="pv-breve"><b>Em breve:</b> ${breve.map((i) => esc(i.nome)).join(', ')}</p>` : ''}</div>`; }).join('')}
</div></section>
<script>(function(){var sec=document.getElementById('categorias');if(!sec)return;sec.classList.add('pv-tabbed');function on(id){sec.querySelectorAll('.pv-tabs button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.seg===id)});sec.querySelectorAll('.pv-seg').forEach(function(x){x.classList.toggle('is-on',x.id==='seg-'+id)})}
sec.querySelectorAll('.pv-tabs button').forEach(function(b){b.onclick=function(){on(b.dataset.seg)}});
document.querySelectorAll('.pv-hseg').forEach(function(a){a.addEventListener('click',function(){var id=a.getAttribute('href').replace('#seg-','');on(id)})});})();</script>

${vitrine.length >= 4 ? `<section class="pv-sec pv-soft"><div class="wrap">
  <div class="pv-h"><h2>Preços confirmados hoje</h2><p>Modelos bem avaliados com preço informado por loja parceira nas últimas ${LIMITE_H} horas.${multiLoja ? ` ${fmt(multiLoja)} modelos já têm preço em mais de uma loja para comparar.` : ''}</p></div>
  <div class="pv-ofs">${vitrine.map(cardPreco).join('')}</div>
  <p class="fine">Preço, frete e disponibilidade podem mudar na loja. Mostramos sempre o horário da confirmação; sem preço confirmado, o modelo não aparece aqui.</p>
</div></section>` : !PROD && exWl.length >= 4 ? `<section class="pv-sec pv-soft"><div class="wrap">
  <div class="pv-h"><h2>Preço que faz sentido comparar</h2><p>Não basta o preço da embalagem: mostramos quanto custa o que importa. Exemplo com preços reais, confirmados por loja parceira nas últimas ${LIMITE_H} horas.</p></div>
  <div class="pv-ofs">${exWl.map(cardWl).join('')}</div>
  <p class="pv-nota"><b>Somente nesta prévia.</b> Whey e creatina estão em pré-lançamento: os rótulos ainda estão sendo conferidos com o fabricante, então nada disso é recomendação. Nas categorias publicadas, este bloco mostra os modelos bem avaliados com preço confirmado e aparece assim que houver pelo menos 4 deles (hoje: ${vitrine.length}).</p>
</div></section>` : PROD ? '' : `<section class="pv-sec pv-soft"><div class="wrap">
  <div class="pv-h"><h2>Preços e ofertas</h2><p>Este bloco só exibe preço informado por loja parceira nas últimas ${LIMITE_H} horas, sempre com loja e horário. Ele fica oculto até haver ao menos 4 modelos bem avaliados com preço confirmado.</p></div>
  <ul class="pv-cob">
    <li><b>${fmt(comPreco.length)}</b><span>modelos das categorias publicadas com preço confirmado agora (de ${fmt(total)})</span></li>
    <li><b>${fmt(WL['creatina'].preco + WL['whey-protein'].preco)}</b><span>suplementos com preço confirmado (pré-lançamento)</span></li>
    <li><b>${fmt(nCusto)}</b><span>com custo efetivo calculável (composição conferida + preço recente)</span></li>
  </ul>
  <p class="pv-nota"><b>Somente nesta prévia.</b> Os números mostram a cobertura real de hoje. Nada é estimado: sem preço confirmado, o card não aparece.</p>
</div></section>`}

<section class="pv-sec pv-wp" id="wellness"><div class="wrap pv-wp-in">
  <div class="pv-wp-txt">
    <p class="pv-kicker">Nova vertical · em pré-lançamento</p>
    <h2>Wellness e Performance</h2>
    <p>Suplementos e equipamentos de treino com a mesma régua do resto do site: composição conferida no rótulo oficial, custo efetivo e ficha técnica, sem promessa de resultado.</p>
    <ul class="pv-wp-l">
      <li>${ICO.check}<span><b>Whey protein:</b> custo por 25 g de proteína efetiva</span></li>
      <li>${ICO.check}<span><b>Creatina:</b> custo por grama e por dose, pela composição real</span></li>
      <li>${ICO.check}<span><b>Relógios esportivos:</b> GPS, bateria e métricas pela ficha do fabricante</span></li>
      <li>${ICO.check}<span><b>Tênis de corrida:</b> uso, amortecimento e peso declarados</span></li>
    </ul>
    <p class="fine">Recomendações só depois da conferência do rótulo ou da ficha oficial. Até lá, as páginas ficam em pré-lançamento.</p>
  </div>
  <div class="pv-wp-grid">${SEG[2].itens.map((i) => `<${U(i) ? `a href="${U(i)}"` : 'div'} class="pv-wpc"><img src="${FOTO(i.f)}" alt="" width="520" height="520" loading="lazy"><b>${esc(i.nome)}</b><small>${i.n ? `${fmt(i.n)} produtos em análise` : 'Coleta em andamento'}${i.preco ? ` · ${fmt(i.preco)} com preço confirmado` : ''}</small></${U(i) ? 'a' : 'div'}>`).join('')}</div>
</div></section>

${eds.length ? `<section class="pv-sec"><div class="wrap">
  <div class="pv-h pv-h-row"><div><h2>Antes de comprar, entenda</h2><p>Guias curtos e comparações diretas para as dúvidas mais comuns.</p></div><a class="pv-link" href="/guias/">Todos os guias ${ICO.seta}</a></div>
  <div class="pv-eds">${eds.map((e) => `<a class="pv-ed" href="${e.u}"><span class="pv-ed-img"><img src="${FOTO(e.f)}" alt="" width="520" height="520" loading="lazy"></span><span class="pv-ed-t">${e.tipo}</span><b>${esc(e.t)}</b></a>`).join('')}</div>
</div></section>` : ''}

<section class="pv-sec pv-como"><div class="wrap">
  <ul class="pv-trust">${[[`${fmt(total)} modelos`, 'com dados verificáveis'], ['Independente', 'comissão não muda a ordem'], ['Fontes oficiais', 'Inmetro e fabricantes'], ['Preço confirmado', 'com loja e horário']].map(([b, t]) => `<li>${ICO.check}<span><b>${b}</b> ${t}</span></li>`).join('')}</ul>
  <p><a class="pv-link" href="/como-funciona/">Como o Qual Levar decide ${ICO.seta}</a></p>
</div></section>`;

// ---------- Homepage publicada: só o que o consumidor pode usar agora (sem dados internos nem "em breve") ----------
const fazBodyProd = () => {
  const disp = SEG.flatMap((s) => itensVis(s).map((i) => ({ ...i, seg: s })));
  const agrupar = segsVis().length >= 2 && segsVis().every((s) => itensVis(s).length >= 3);
  const card = (i) => `<a class="pv-cat" href="${i.url}"><span class="pv-ph"><img src="${FOTO(i.f)}" alt="" width="520" height="520" loading="lazy"></span><b>${esc(i.nome)}</b><span class="pv-ben">${esc(i.ben)}</span></a>`;
  const grade = agrupar
    ? `<div class="pv-tabs" role="tablist" aria-label="Segmentos">${segsVis().map((s, k) => `<button type="button" role="tab" data-seg="${s.id}" aria-selected="${k === 0}">${esc(s.curto)}</button>`).join('')}</div>${segsVis().map((s, k) => `<div class="pv-seg${k === 0 ? ' is-on' : ''}" id="seg-${s.id}" role="tabpanel"><div class="pv-seg-h"><h3>${esc(s.nome)}</h3></div><div class="pv-grid">${itensVis(s).map(card).join('')}</div></div>`).join('')}`
    : `<div class="pv-grid pv-grid-unica">${disp.map(card).join('')}</div>`;
  return `<section class="pv-hero pv-hero-prod"><div class="wrap">
    <h1>Comprar bem é <span>saber escolher.</span></h1>
    <p class="pv-sub">Compare modelos com dados oficiais, entenda o que muda entre eles e encontre o certo para o seu uso. A comissão nunca muda a ordem.</p>
    <form class="pv-busca" role="search" action="/buscar/" method="get">${ICO.lupa}<input name="q" type="search" placeholder="Produto, marca, modelo ou necessidade" aria-label="Buscar produto, marca, modelo ou necessidade" autocomplete="off" data-sugg><button class="btn" type="submit">Buscar</button><div class="sugg" role="listbox"></div></form>
    ${NECESSIDADES.length ? `<div class="pv-chips" aria-label="Atalhos por necessidade">${NECESSIDADES.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</div>` : ''}
  </div></section>
  <section class="pv-sec" id="categorias"><div class="wrap"><div class="pv-h"><h2>O que você quer comprar?</h2></div>${grade}</div></section>
  ${vitrine.length >= 4 ? `<section class="pv-sec pv-soft"><div class="wrap"><div class="pv-h"><h2>Preços confirmados hoje</h2></div><div class="pv-ofs">${vitrine.map(cardPreco).join('')}</div><p class="fine">Preço e disponibilidade podem mudar na loja; mostramos sempre o horário da confirmação.</p></div></section>` : ''}
  ${eds.length ? `<section class="pv-sec pv-soft"><div class="wrap"><div class="pv-h pv-h-row"><h2>Antes de comprar, entenda</h2><a class="pv-link" href="/guias/">Todos os guias ${ICO.seta}</a></div><div class="pv-eds">${eds.map((e) => `<a class="pv-ed" href="${e.u}"><span class="pv-ed-img"><img src="${FOTO(e.f)}" alt="" width="520" height="520" loading="lazy"></span><span class="pv-ed-t">${e.tipo}</span><b>${esc(e.t)}</b></a>`).join('')}</div></div></section>` : ''}
  <section class="pv-sec pv-como"><div class="wrap"><ul class="pv-trust">${[['Independente', 'comissão não muda a ordem'], ['Fontes oficiais', 'Inmetro e fabricantes'], ['Comparação técnica', 'ficha a ficha, sem jargão'], ['Preço com horário', 'loja e hora da confirmação']].map(([b, t]) => `<li>${ICO.check}<span><b>${b}</b> ${t}</span></li>`).join('')}</ul><p><a class="pv-link" href="/como-funciona/">Como o Qual Levar decide ${ICO.seta}</a></p></div></section>
  <script>(function(){var sec=document.getElementById('categorias');if(!sec||!sec.querySelector('.pv-tabs'))return;sec.classList.add('pv-tabbed');sec.querySelectorAll('.pv-tabs button').forEach(function(b){b.onclick=function(){sec.querySelectorAll('.pv-tabs button').forEach(function(x){x.setAttribute('aria-selected',x===b)});sec.querySelectorAll('.pv-seg').forEach(function(x){x.classList.toggle('is-on',x.id==='seg-'+b.dataset.seg)})}})})();</script>`;
};

// ---------- Montagem com o mesmo <head> e rodapé do site ----------
const header = fazHeader(), body = fazBody();
let html = shell
  .replace(/<header class="top">[\s\S]*?<\/header>/, () => header)
  .replace(/<main id="conteudo">[\s\S]*<\/main>/, () => `<main id="conteudo">${body}</main>`)
  .replace(/<body class="[^"]*">/, '<body class="pv">')
  .replace(/<title>[^<]*<\/title>/, '<title>Prévia da nova homepage | Qual Levar</title>')
  .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex,nofollow">')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(/<script>\(function\(\)\{var h=location\.hash[\s\S]*?<\/script>/, '')
  .replace('</head>', '<link rel="stylesheet" href="/assets/previa.css?v=' + agora.toString(36) + '"></head>');
fs.mkdirSync('site/previa', { recursive: true });
fs.writeFileSync('site/previa/index.html', html);
fs.copyFileSync(new URL('../src/previa.css', import.meta.url), 'site/assets/previa.css');
// ---------- Wellness integrado ao site: mesmo cabeçalho, rodapé e tipografia; continua noindex ----------
const casca = (titulo, main, extra = '') => html
  .replace(/<main id="conteudo">[\s\S]*<\/main>/, () => `<main id="conteudo">${main}</main>${extra}`)
  .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(titulo)} | Qual Levar</title>`)
  .replace('<body class="pv">', '<body class="pv wl-p">');
const migalha = (itens) => `<nav class="wl-mig" aria-label="Você está aqui">${itens.map(([t, u], k) => (u && k < itens.length - 1 ? `<a href="${u}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(' <i>›</i> ')}</nav>`;
let nWl = 0;
for (const it of SEG[2].itens) {
  const arq = `site/bem-estar/${it.wl}/index.html`;
  if (!fs.existsSync(arq)) continue;
  const orig = fs.readFileSync(arq, 'utf8');
  if (orig.includes('wl-p')) continue; // já integrado neste build
  const corpo = (orig.match(/<main>([\s\S]*?)<\/main>/) || [, ''])[1]
    .replace(/<p class="aviso">[\s\S]*?<\/p>/, '')
    .replace(/<h1>([\s\S]*?)<\/h1>/, '');
  const scripts = (orig.match(/<\/main>([\s\S]*)<\/body>/) || [, ''])[1];
  const main = `<div class="pv-aviso"><div class="wrap"><b>Pré-lançamento em validação.</b> Página fora do índice dos buscadores; recomendações só com rótulo ou ficha oficial conferidos.</div></div>
<section class="wl-hero"><div class="wrap wl-hero-in"><div>${migalha([['Início', '/'], ['Wellness e Performance', '/bem-estar/'], [it.nome]])}<p class="pv-kicker">Wellness e Performance</p><h1>${esc(it.nome)}: qual levar</h1><p class="pv-sub">${esc(it.ben)}. ${it.n ? `${fmt(it.n)} produtos em análise${it.preco ? `, ${fmt(it.preco)} com preço confirmado` : ''}.` : 'Coleta em andamento.'}</p></div><img src="${FOTO(it.f)}" alt="" width="260" height="260"></div></section>
<section class="pv-sec wl-corpo"><div class="wrap wl">${corpo}</div></section>
<section class="pv-sec wl-outras"><div class="wrap"><h2>Outras categorias de Wellness e Performance</h2><div class="pv-grid">${SEG[2].itens.filter((x) => x !== it).map(tile).join('')}</div></div></section>`;
  fs.writeFileSync(arq, casca(`${it.nome}: como escolher`, main, scripts));
  nWl++;
}
if (nWl) {
  fs.writeFileSync('site/bem-estar/index.html', casca('Wellness e Performance', `<div class="pv-aviso"><div class="wrap"><b>Pré-lançamento em validação.</b> Página fora do índice dos buscadores.</div></div>
<section class="wl-hero"><div class="wrap wl-hero-in"><div>${migalha([['Início', '/'], ['Wellness e Performance']])}<p class="pv-kicker">Nova vertical</p><h1>Wellness e Performance</h1><p class="pv-sub">Suplementos e equipamentos de treino comparados pela composição real, pelo custo efetivo e pela ficha técnica oficial, sem promessa de resultado.</p></div></div></section>
<section class="pv-sec"><div class="wrap"><div class="pv-grid">${SEG[2].itens.map(tile).join('')}</div><p class="fine" style="margin-top:18px">Informação de rótulo e ficha técnica para comparar produtos. Não substitui a orientação de nutricionista, médico ou profissional de educação física.</p></div></section>`));
}

// ---------- Site publicado: homepage multivertical e cabeçalho por segmentos em todas as páginas ----------
// Reversão: HOME_MULTIVERTICAL=0 no ambiente do build mantém a homepage e o cabeçalho anteriores.
let nCab = 0;
if (process.env.HOME_MULTIVERTICAL !== '0') {
  PROD = true;
  const cabP = fazHeader(), corpoP = fazBody();
  const css = '<link rel="stylesheet" href="/assets/previa.css?v=' + agora.toString(36) + '"></head>';
  const desc = `Compare ${SEG.flatMap((s) => s.itens).filter((i) => i.estado === 'pub' && !i.tipo).map((i) => i.nome.toLowerCase()).join(', ')} com dados oficiais e descubra o modelo certo para o seu uso. A comissão nunca muda a ordem.`;
  const home = shell
    .replace(/<header class="top">[\s\S]*?<\/header>/, () => cabP)
    .replace(/<main id="conteudo">[\s\S]*<\/main>/, () => `<main id="conteudo">${corpoP}</main>`)
    .replace(/<body class="([^"]*)">/, '<body class="$1 pv">')
    .replace(/(<meta name="description" content=")[^"]*/, (m, a1) => a1 + esc(desc))
    .replace(/(<meta property="og:description" content=")[^"]*/, (m, a1) => a1 + esc(desc))
    .replace('</head>', css);
  fs.writeFileSync('site/index.html', home); nCab++;
  // Demais páginas: só o cabeçalho muda (conteúdo, URLs, canonical e dados estruturados intactos).
  const anda = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = `${d}/${e.name}`;
    if (e.isDirectory()) { if (!/^site\/(previa|bem-estar|assets|social)$/.test(f)) anda(f); continue; }
    if (!e.name.endsWith('.html') || f === 'site/index.html') continue;
    const t = fs.readFileSync(f, 'utf8'); if (!t.includes('<header class="top">') || t.includes('pv-top')) continue;
    fs.writeFileSync(f, t.replace(/<header class="top">[\s\S]*?<\/header>/, () => cabP).replace(/<body class="([^"]*)">/, '<body class="$1 pv">').replace(/<body>/, '<body class="pv">').replace('</head>', css)); nCab++; } };
  anda('site');
  PROD = false;
}

// Registro para a avaliação (privado, fora do site).
fs.mkdirSync('ops', { recursive: true });
fs.writeFileSync('ops/previa-home.md', `# Prévia da homepage multivertical\n\nGerada em ${new Date(agora).toISOString()}.\n\n- URL de avaliação: /previa/ (noindex, fora do sitemap)\n- Modelos comparados nas categorias publicadas: ${total}\n- Categorias: ${SEG.map((s) => `${s.nome}: ${s.itens.map((i) => `${i.nome} (${i.estado}${i.n ? `, ${i.n}` : ''})`).join(', ')}`).join('; ')}\n- Vitrine de preços confirmados (<= ${LIMITE_H} h): ${vitrine.length} modelos; com preço em 2+ lojas: ${multiLoja}\n- Guias e comparativos em destaque: ${eds.length}\n`);
console.log(`previa: ok (${total} modelos, vitrine ${vitrine.length}, ${eds.length} editoriais, ${nWl} páginas Wellness integradas, ${nCab} páginas com o cabeçalho novo)`);
