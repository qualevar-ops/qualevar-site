// Peças visuais compartilhadas entre o build (páginas estáticas) e o navegador (assistente, busca, comparação).
// Ilustrações originais, desenhadas para o Qual Levar (sem marcas nem imagens de terceiros).
import { fmt, termoBusca } from './motor.mjs';
import { LOJAS } from './lib.mjs';
import { NOVAS } from './novas.mjs';

const curtoTipo = t => ({ 'Geladeira duplex ou combinada': 'Duas portas', 'Geladeira de uma porta': 'Uma porta', 'Automática de abertura superior': 'Abertura superior', 'Automática de abertura frontal': 'Abertura frontal', 'Semiautomática (tanquinho)': 'Tanquinho' }[t] || t);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const K = '#0E1726', B = '#2D5BFF', L = '#DCE6FF', Y = '#FFC83D', W = '#FFFFFF';
const S = `stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
export const ILUSTRA = {
  televisores: `<rect x="14" y="14" width="92" height="56" rx="6" fill="${W}" ${S}/><rect x="20" y="20" width="80" height="44" rx="2" fill="${B}"/><path d="M20 56l18-16 14 12 12-9 36 21v0H20z" fill="#5B80FF"/><circle cx="84" cy="32" r="6" fill="${Y}"/><path d="M50 70l-6 8M70 70l6 8M40 78h40" ${S} fill="none"/>`,
  geladeiras: `<rect x="38" y="6" width="44" height="78" rx="7" fill="${W}" ${S}/><path d="M38 32h44" ${S}/><path d="M45 14v10M45 40v16" stroke="${B}" stroke-width="4" stroke-linecap="round"/><rect x="62" y="46" width="12" height="9" rx="2" fill="${Y}" ${S}/><path d="M44 84v3M76 84v3" ${S}/>`,
  lavadoras: `<rect x="28" y="8" width="64" height="74" rx="7" fill="${W}" ${S}/><path d="M28 22h64" ${S}/><circle cx="38" cy="15" r="2.5" fill="${K}"/><rect x="62" y="12" width="22" height="6" rx="3" fill="${Y}"/><circle cx="60" cy="52" r="20" fill="${L}" ${S}/><path d="M42 54c6-5 12 5 18 0s12-5 18 0v2a18 18 0 0 1-36 0z" fill="${B}"/>`,
  'ar-condicionado': `<rect x="10" y="16" width="100" height="30" rx="8" fill="${W}" ${S}/><path d="M18 38h84" ${S}/><circle cx="96" cy="26" r="2.5" fill="${B}"/><path d="M30 54c0 6-6 6-6 12M60 54c0 6-6 6-6 12M90 54c0 6-6 6-6 12" stroke="${B}" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="24" cy="74" r="3" fill="${L}"/><circle cx="54" cy="76" r="3" fill="${L}"/><circle cx="84" cy="74" r="3" fill="${L}"/>`,
  'micro-ondas': `<rect x="10" y="18" width="100" height="58" rx="7" fill="${W}" ${S}/><rect x="18" y="26" width="62" height="42" rx="4" fill="${K}"/><ellipse cx="49" cy="60" rx="22" ry="4" fill="#3B4458"/><rect x="38" y="46" width="22" height="12" rx="3" fill="${Y}"/><rect x="88" y="28" width="14" height="8" rx="2" fill="${L}" ${S}/><circle cx="95" cy="48" r="4" fill="${W}" ${S}/><circle cx="95" cy="62" r="4" fill="${W}" ${S}/>`,
};
// Vitrine sem foto oficial: em vez de uma imagem genérica, o dado que mais pesa na escolha (tamanho da tela,
// litros, quilos, BTU), desenhado com a silhueta da categoria. Não imita foto de produto.
export function vitrineDado(p, catId) {
  const n = v => v == null || v === '' ? '' : fmt(v);
  const d = {
    televisores: [p.polegadas ? `${p.polegadas}"` : '', [p.resolucao_fab || p.resolucao, (p.tecnologia_fab || p.tecnologia || '').replace(' (Neo QLED)', '')].filter(Boolean).join(' · ')],
    geladeiras: [p.volume_l ? `${n(p.volume_l)} L` : '', curtoTipo(p.tipo || '')],
    lavadoras: [p.capacidade_kg ? `${n(p.capacidade_kg)} kg` : '', curtoTipo(p.tipo || '')],
    'ar-condicionado': [p.btu ? `${n(p.btu)}` : '', p.btu ? 'BTU/h · ' + (p.funcao === 'Quente/Frio' ? 'quente e frio' : 'só frio') : ''],
    'micro-ondas': [p.volume_l ? `${n(p.volume_l)} L` : '', p.potencia_w ? `${n(p.potencia_w)} W` : ''],
  }[catId] || [NOVAS[catId]?.chips?.(p)?.filter(Boolean)[0] || '', ''];
  // Sem foto oficial: espaço discreto, com a silhueta da categoria em tom neutro e o aviso. O dado principal vai para os chips.
  return `<span class="ph">${ilustra(catId, 'ph-i')}</span>`;
}
export const ilustra = (cat, cls = 'ilu') => `<svg class="${cls}" viewBox="0 0 120 90" aria-hidden="true">${ILUSTRA[cat] || NOVAS[cat]?.ilustra || ILUSTRA.televisores}</svg>`;

export const ICO = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  alerta: '<path d="M12 4l9 16H3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 10v4M12 17v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  seta: '<path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  lupa: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  livro: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>',
};
export const ico = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;


// Características que o consumidor reconhece de relance (sem jargão).
export function chips(p, catId) {
  if (NOVAS[catId]) return NOVAS[catId].chips(p).filter(Boolean);
  const c = [];
  if (catId === 'televisores') { const t = p.tecnologia_fab || p.tecnologia; c.push(`${p.polegadas}"`, p.resolucao_fab || p.resolucao, t && t !== 'LED' ? t.replace(' (Neo QLED)', '') : '', p.taxa_nativa_hz >= 120 ? `${p.taxa_nativa_hz} Hz` : ''); }
  if (catId === 'geladeiras') c.push(curtoTipo(p.tipo), p.volume_l ? `${fmt(p.volume_l)} L` : '', p.degelo, p.etiqueta === 'Etiqueta anterior' ? 'Etiqueta anterior' : '');
  if (catId === 'lavadoras') c.push(curtoTipo(p.tipo), p.capacidade_kg ? `${fmt(p.capacidade_kg)} kg` : '');
  if (catId === 'ar-condicionado') c.push(`${fmt(p.btu)} BTU/h`, p.funcao === 'Quente/Frio' ? 'Quente e frio' : 'Só frio', p.tensao ? p.tensao + ' V' : '');
  if (catId === 'micro-ondas') c.push(p.volume_l ? `${fmt(p.volume_l)} L` : '', p.potencia_w ? `${fmt(p.potencia_w)} W` : '');
  return c.filter(Boolean);
}

export const valorTxt = (a, v) => v == null || v === '' ? '' : (a?.tipo === 'numero' ? fmt(v, a.casas != null ? a.casas : Number.isInteger(v) ? 0 : (Math.abs(v) < 1 ? 2 : 1)) : (a?.id === 'tensao' && /^\d+$/.test(v) ? v + ' V' : v)) + (a?.unidade && a?.tipo === 'numero' ? ' ' + a.unidade : '');

// Cartão de produto (grade comercial). Espaço de foto preparado: usa p.imagem quando houver foto autorizada.
export { nomeComercial, indicado } from './nomes.mjs';
import { nomeComercial, indicado } from './nomes.mjs';
export function cartao(p, cat, { pos, destaque, comparar = true } = {}) {
  const href = `/${cat.id}/${esc(p.id)}/`, pt = p.pt || { f: [], a: [] };
  return `<article class="pc" data-id="${esc(p.id)}">
  <a class="pc-foto" href="${href}" tabindex="-1" aria-hidden="true">${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : vitrineDado(p, cat.id)}${pos ? `<span class="pos">${pos}º</span>` : ''}${p.imagem ? '<span class="pc-ilu">foto oficial</span>' : ''}</a>
  <div class="pc-b"><span class="pc-marca">${esc(p.marca)}</span><a class="pc-t" href="${href}">${esc(nomeComercial(p, cat.id))}</a><span class="pc-sub">Modelo ${esc(p.modelo_ui)}</span>
  ${indicado(p, cat.id) ? `<p class="pc-ind">Indicado para <b>${esc(indicado(p, cat.id))}</b></p>` : ''}<div class="chips">${(p.recursos_txt ? p.recursos_txt.split(' · ') : chips(p, cat.id)).slice(0, 3).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
  ${pt.f.length || pt.a.length ? `<ul class="pc-pts">${pt.f.map(t => `<li class="f">${ico('check')}${esc(t)}</li>`).join('')}${pt.a.map(t => `<li class="a">${ico('alerta')}${esc(t)}</li>`).join('')}</ul>` : ''}</div>
  ${p.preco_min ? `<div class="pc-preco"><small>a partir de</small><b>R$ ${fmt(p.preco_min, 2)}</b><small>${p.ofertas?.length > 1 ? `em ${p.ofertas.length} lojas` : `na ${esc(p.ofertas?.[0]?.loja || 'loja')}`}</small></div>` : ''}
  <div class="pc-f">${destaque?.valor ? `<div class="pc-k"><b>${esc(destaque.valor)}</b><span>${esc(destaque.rotulo)}</span></div>` : '<span></span>'}
  <span class="pc-acts"><button class="pc-fav" type="button" data-fav="${cat.id}:${esc(p.id)}" aria-pressed="false" aria-label="Salvar nos favoritos" title="Salvar nos favoritos">♡</button>${comparar ? `<label class="pc-cmp"><input type="checkbox" data-cmp="${cat.id}:${esc(p.id)}"> Comparar</label>` : ''}</span></div>
  ${lojasCard(p, cat.id, href)}</article>`;
}

// Acesso à loja direto no card (17/12/2026). Três níveis, sempre distinguidos no texto:
// A) oferta exata com preço confirmado; B) página exata do modelo sem preço; C) busca do modelo na loja.
const TERMO = { televisores: 'tv {marca} {polegadas} polegadas {modelo}', geladeiras: 'geladeira {marca} {volume_l} litros {modelo}', lavadoras: 'lavadora {marca} {capacidade_kg} kg {modelo}', 'ar-condicionado': 'ar condicionado {marca} {btu} btus {modelo}', 'micro-ondas': 'micro-ondas {marca} {volume_l} litros {modelo}', 'lava-e-seca': 'lava e seca {marca} {capacidade_kg} kg {modelo}', smartphones: 'celular {marca} {modelo}', notebooks: 'notebook {marca} {modelo}', 'fones-de-ouvido': 'fone de ouvido {marca} {modelo}', cafeteiras: 'cafeteira {marca} {modelo}', 'air-fryers': 'air fryer {marca} {modelo}', 'robos-aspiradores': 'robô aspirador {marca} {modelo}' };
const irLoja = (loja, p, c, url) => `/ir?l=${encodeURIComponent(loja)}&p=${encodeURIComponent(p.id)}&c=${encodeURIComponent(c)}&u=${encodeURIComponent(url)}`;
const aLoja = (cls, loja, p, c, url, txt) => `<a class="${cls}" rel="sponsored nofollow noopener" target="_blank" data-comp="card" data-loja="${esc(loja)}" data-prod="${esc(p.id)}" href="${esc(irLoja(loja, p, c, url))}">${txt}</a>`;
export function lojasCard(p, c, href) {
  const det = `<a class="pc-det" href="${href}">Ver detalhes</a>`;
  const of = (p.ofertas || []).filter(o => o && o.url && o.preco);
  if (of.length === 1) return `<div class="pc-cta">${aLoja('pc-go pc-loja', of[0].loja, p, c, of[0].url, `Ver na ${esc(of[0].loja)}`)}${det}</div>`;
  if (of.length > 1) return `<div class="pc-cta"><details class="pc-ofs"><summary class="pc-go pc-loja">Ver ${of.length} ofertas</summary><ul>${of.slice(0, 4).map(o => `<li>${aLoja('', o.loja, p, c, o.url, `<span>${esc(o.loja)}</span><b>R$ ${fmt(o.preco, 2)}</b>`)}</li>`).join('')}</ul></details>${det}</div>`;
  const ex = p.links ? Object.entries(p.links).filter(([, u]) => /^https:\/\//.test(u)) : [];
  if (ex.length) return `<div class="pc-cta">${aLoja('pc-go pc-loja', ex[0][0], p, c, ex[0][1], `Ver este modelo na ${esc(ex[0][0])}`)}${det}</div>`;
  const q = termoBusca(p, { termo_loja: TERMO[c] });
  return `<div class="pc-cta"><details class="pc-ofs"><summary class="pc-go pc-busca">Buscar na loja</summary><ul>${Object.values(LOJAS).map(l => `<li>${aLoja('', l.nome, p, c, l.url(q), `<span>Buscar este modelo ${l.prep || 'na'} ${esc(l.nome)}</span>`)}</li>`).join('')}</ul><p>Abre a busca da loja pelo modelo; confira o anúncio.</p></details>${det}</div>`;
}

// Ficha-chave: as 4 a 6 informações que mais pesam, com link para a explicação.
export function fichaChave(p, catId) {
  const L = [];
  const add = (rotulo, valor, explica, origem) => { if (valor != null && valor !== '') L.push({ rotulo, valor: String(valor), explica, origem }); };
  if (NOVAS[catId]) for (const [r, v] of NOVAS[catId].ficha(p)) add(r, v, null, 'fabricante');
  if (catId === 'televisores') {
    add('Tela', `${p.polegadas}"`, null, 'oficial'); add('Tecnologia', p.tecnologia_fab || p.tecnologia, 'tecnologia-da-tela', p.tecnologia_fab ? 'fabricante' : 'declarado');
    add('Resolução', p.resolucao_fab || p.resolucao, 'resolucao', p.resolucao_fab ? 'fabricante' : 'declarado');
    add('Taxa nativa', p.taxa_nativa_hz ? p.taxa_nativa_hz + ' Hz' : '', 'taxa-de-atualizacao', 'fabricante');
    add('HDMI 4K 120 Hz', p.hdmi_120, 'hdmi-2-1', 'fabricante'); add('Sistema', p.sistema_fab || (p.sistema !== 'Smart TV' ? p.sistema : ''), 'sistema', p.sistema_fab ? 'fabricante' : 'declarado');
  }
  if (catId === 'geladeiras') { add('Capacidade', p.volume_l ? fmt(p.volume_l) + ' L' : '', 'capacidade', 'oficial'); add('Tipo', p.tipo, 'tipo', 'oficial'); add('Degelo', p.degelo, 'frost-free', 'oficial'); add('Consumo', p.kwh_mes ? fmt(p.kwh_mes, 1) + ' kWh/mês' : '', 'consumo', 'oficial'); add('Freezer', p.freezer_estrelas ? p.freezer_estrelas + ' estrelas' : '', 'freezer', 'oficial'); add('Sem energia', p.retencao_h ? fmt(p.retencao_h, 0) + ' horas' : '', 'retencao', 'oficial'); }
  if (catId === 'lavadoras') { add('Capacidade', p.capacidade_kg ? fmt(p.capacidade_kg) + ' kg' : '', 'capacidade', 'oficial'); add('Tipo', p.tipo, 'abertura', 'oficial'); add('Eficiência de lavagem', p.lavagem ? fmt(p.lavagem, 2) : '', 'lavagem', 'oficial'); add('Água', p.agua_kg ? fmt(p.agua_kg, 1) + ' L/kg' : '', 'agua', 'calculado'); add('Umidade final', p.umidade_pct ? fmt(p.umidade_pct, 0) + '%' : '', 'centrifugacao', 'oficial'); add('Ciclo', p.tempo_min ? fmt(p.tempo_min) + ' min' : '', null, 'oficial'); }
  if (catId === 'ar-condicionado') { add('Capacidade', fmt(p.btu) + ' BTU/h', 'btus', 'oficial'); add('Função', p.funcao === 'Quente/Frio' ? 'Quente e frio' : 'Só frio', 'quente-frio', 'oficial'); add('Consumo', p.kwh_ano ? fmt(p.kwh_ano) + ' kWh/ano' : '', 'eficiencia', 'oficial'); add('IDRS', p.idrs ? fmt(p.idrs, 2) : '', 'eficiencia', 'oficial'); add('Calor de 35 °C', p.cap35_pct ? p.cap35_pct + '% da capacidade' : '', 'calor-35', 'calculado'); add('Tensão', p.tensao ? p.tensao + ' V' : '', null, 'oficial'); }
  if (catId === 'micro-ondas') { add('Capacidade', p.volume_l ? fmt(p.volume_l) + ' L' : '', 'capacidade', 'oficial'); add('Potência', p.potencia_w ? fmt(p.potencia_w) + ' W' : '', 'potencia', 'oficial'); add('Eficiência', p.eficiencia_pct ? fmt(p.eficiencia_pct, 1) + '%' : '', 'eficiencia', 'oficial'); add('Tensão', p.tensao ? (p.tensao === 'Bivolt' ? 'Bivolt' : p.tensao + ' V') : '', null, 'oficial'); }
  return L.slice(0, 6);
}

// "Combina com": usos e se o produto atende, com base só em dados comprováveis.
export function combina(p, catId) {
  const R = [], st = (uso, s, motivo) => R.push({ uso, s, motivo });
  const tela = p.tecnologia_fab || p.tecnologia || '';
  if (NOVAS[catId]) for (const [u, s, mtv] of NOVAS[catId].combina(p)) st(u, s, mtv);
  if (catId === 'televisores') {
    if (p.fab) st('Videogame atual (PS5, Xbox Series X)', p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim' ? 'sim' : 'parcial', p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim' ? '120 Hz nativos e HDMI 4K 120 Hz, segundo o fabricante' : 'Limitado a 60 quadros em 4K, segundo a ficha');
    else st('Videogame atual (PS5, Xbox Series X)', '?', 'Sem ficha do fabricante: confira taxa nativa e HDMI no anúncio');
    st('Filmes em sala escura', tela === 'OLED' ? 'sim' : /Mini/.test(tela) ? 'sim' : tela ? 'parcial' : '?', tela === 'OLED' ? 'OLED tem preto perfeito' : /Mini/.test(tela) ? 'Mini LED controla a luz por zonas' : tela ? 'Tela LED/QLED comum: preto menos profundo' : 'Tecnologia não informada');
    st('Sala muito iluminada', /Mini|QLED|QNED/.test(tela) ? 'parcial' : tela === 'OLED' ? 'parcial' : '?', /Mini/.test(tela) ? 'Mini LED pode brilhar mais, conforme o modelo (brilho não medido)' : /QLED|QNED/.test(tela) ? 'Pontos quânticos ajudam na cor; brilho não medido' : tela === 'OLED' ? 'OLED costuma brilhar menos que Mini LED' : 'Brilho não medido');
    st('Esportes', p.taxa_nativa_hz >= 120 ? 'sim' : p.taxa_nativa_hz ? 'parcial' : '?', p.taxa_nativa_hz >= 120 ? 'Movimento mais nítido em 120 Hz' : p.taxa_nativa_hz ? '60 Hz nativos' : 'Taxa nativa não informada');
  }
  if (catId === 'geladeiras') {
    st('Família de 3 a 4 pessoas', p.tipo === 'Frigobar' ? 'nao' : p.volume_l >= 340 ? 'sim' : p.volume_l >= 280 ? 'parcial' : 'nao', `${fmt(p.volume_l)} litros`);
    st('Quem congela muito', p.tipo === 'Geladeira duplex ou combinada' && (!p.freezer_estrelas || p.freezer_estrelas >= 3) ? 'sim' : p.tipo === 'Geladeira duplex ou combinada' ? 'parcial' : 'nao', p.tipo === 'Geladeira duplex ou combinada' ? `Freezer separado${p.freezer_estrelas ? `, ${p.freezer_estrelas} estrelas` : ''}` : 'Sem freezer separado');
    st('Quedas de energia', p.retencao_h >= 10 ? 'sim' : p.retencao_h ? 'parcial' : '?', p.retencao_h ? `Segura o frio por ${fmt(p.retencao_h, 0)} horas` : 'Não informado no registro');
    st('Não quer descongelar', p.degelo === 'Frost Free' ? 'sim' : 'nao', p.degelo || 'Degelo não informado');
  }
  if (catId === 'lavadoras') {
    st('Família de 3 a 4 pessoas', p.capacidade_kg >= 11 ? 'sim' : p.capacidade_kg >= 9 ? 'parcial' : 'nao', `${fmt(p.capacidade_kg)} kg`);
    st('Lavar edredom em casa', p.capacidade_kg >= 12 ? 'sim' : 'nao', p.capacidade_kg >= 12 ? 'Capacidade de 12 kg ou mais (confira o manual)' : 'Abaixo de 12 kg');
    st('Economizar água', p.agua_kg < 8 ? 'sim' : p.agua_kg < 11 ? 'parcial' : 'nao', `${fmt(p.agua_kg, 1)} litros por kg`);
    st('Secar sem varal', p.tipo === 'Lava e seca' ? 'sim' : 'nao', p.tipo === 'Lava e seca' ? 'Tem função de secar' : 'Não seca');
  }
  if (catId === 'ar-condicionado') {
    st('Uso a noite toda', p.idrs >= 7 ? 'sim' : 'parcial', `IDRS ${fmt(p.idrs, 2)}`);
    st('Cidade muito quente', p.cap35_pct >= 95 ? 'sim' : p.cap35_pct ? 'parcial' : '?', p.cap35_pct ? `Mantém ${p.cap35_pct}% da capacidade a 35 °C` : 'Não informado');
    st('Aquecer no inverno', p.funcao === 'Quente/Frio' ? 'sim' : 'nao', p.funcao === 'Quente/Frio' ? 'Quente e frio' : 'Só frio');
  }
  if (catId === 'micro-ondas') {
    st('Só esquentar comida', 'sim', `${fmt(p.volume_l)} litros`);
    st('Travessas grandes', p.volume_l >= 30 ? 'sim' : p.volume_l >= 26 ? 'parcial' : 'nao', `${fmt(p.volume_l)} litros; confira o prato`);
    st('Cozinhar e descongelar rápido', p.potencia_w >= 1100 ? 'sim' : 'parcial', `${fmt(p.potencia_w)} W`);
  }
  return R;
}
