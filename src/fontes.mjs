// Combinação de fontes de dados por identificador (EAN/GTIN ou marca + código do fabricante).
// Cada fonte tem um papel: ficha técnica, foto, preço, disponibilidade ou monetização. Uma fonte só
// preenche os papéis para os quais foi autorizada; nada é inferido de outro modelo.

export const PAPEIS = ['ficha', 'foto', 'preco', 'disponibilidade', 'monetizacao'];

// Fontes conhecidas e o que cada uma pode fornecer (conforme termos de uso de cada uma).
export const FONTES = {
  inmetro: { nome: 'Inmetro PBE (dados abertos)', papeis: ['ficha'], licenca: 'Dados abertos do governo federal', confianca: 3 },
  anatel: { nome: 'Anatel, produtos homologados (dados abertos)', papeis: ['ficha'], licenca: 'Dados abertos do governo federal', confianca: 3 },
  fabricante: { nome: 'Ficha oficial do fabricante', papeis: ['ficha'], licenca: 'Consulta pontual, com link e data', confianca: 3 },
  icecat: { nome: 'Open Icecat', papeis: ['ficha', 'foto'], licenca: 'Open Icecat Fair Use Policy', confianca: 2 },
  openfoodfacts: { nome: 'Open Food Facts', papeis: ['ficha', 'foto'], licenca: 'ODbL (dados) e CC BY-SA (fotos), com atribuição', confianca: 1 },
  awin: { nome: 'Feed de anunciante na Awin', papeis: ['foto', 'preco', 'disponibilidade', 'monetizacao'], licenca: 'Termos do programa do anunciante', confianca: 2 },
  lomadee: { nome: 'Lomadee', papeis: ['foto', 'preco', 'disponibilidade', 'monetizacao'], licenca: 'Termos da rede', confianca: 2 },
  amazon: { nome: 'Amazon Associados', papeis: ['foto', 'preco', 'disponibilidade', 'monetizacao'], licenca: 'Contrato de associados', confianca: 2 },
  mercadolivre: { nome: 'API do Mercado Livre', papeis: ['foto', 'preco', 'disponibilidade', 'monetizacao'], licenca: 'Termos da API e do programa de afiliados', confianca: 2 },
};

// Validade máxima de cada tipo de dado comercial, em horas. Depois disso o dado não é exibido.
export const VALIDADE_H = { preco: 24, disponibilidade: 24, foto: 24 * 180, ficha: 24 * 365, monetizacao: 24 * 7 };

// ---------- Identificadores ----------
export function digitos(v) { return String(v ?? '').replace(/\D/g, ''); }

// GTIN-8, 12 (UPC), 13 (EAN) ou 14, com dígito verificador. Devolve o GTIN-14 normalizado ou null.
export function gtin(v) {
  const d = digitos(v);
  if (![8, 12, 13, 14].includes(d.length) || /^0+$/.test(d)) return null;
  const n = d.padStart(14, '0');
  let s = 0;
  for (let i = 0; i < 13; i++) s += Number(n[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (s % 10)) % 10 === Number(n[13]) ? n : null;
}

// Código do fabricante sem separadores e sem sufixos que só indicam embalagem/cor/região quando informado.
export function codigo(v, { sufixos = [] } = {}) {
  let c = String(v ?? '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '');
  for (const s of sufixos) if (c.length > s.length + 3 && c.endsWith(s)) { c = c.slice(0, -s.length); break; }
  return c || null;
}

export function marca(v) {
  const m = String(v ?? '').trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '');
  return ({ LGELECTRONICS: 'LG', SAMSUNGELECTRONICS: 'SAMSUNG', ELECTROLUXDOBRASIL: 'ELECTROLUX', WHIRLPOOL: 'WHIRLPOOL' })[m] || m || null;
}

// Chaves de identidade de um registro, da mais forte para a mais fraca.
export function chaves(r) {
  const k = [];
  for (const g of [].concat(r.gtin ?? r.ean ?? [])) { const x = gtin(g); if (x) k.push('g:' + x); }
  const mc = marca(r.marca), c = codigo(r.codigo ?? r.modelo);
  if (mc && c) k.push(`m:${mc}:${c}`);
  return [...new Set(k)];
}

// ---------- Combinação ----------
// produtos: [{ id, marca, codigo, gtin? }]; registros: [{ fonte, papel, marca, codigo, gtin, dados, coletado_em, url }]
// Retorna, por id de produto, o melhor dado de cada papel e a lista de conflitos/descartes.
export function combinar(produtos, registros, { agora = Date.now() } = {}) {
  const idx = new Map();
  for (const p of produtos) for (const k of chaves(p)) { if (idx.has(k) && idx.get(k) !== p.id) idx.set(k, null); else idx.set(k, p.id); } // chave ambígua não casa
  const out = {}, avisos = [];
  for (const r of registros) {
    const f = FONTES[r.fonte];
    if (!f) { avisos.push({ tipo: 'fonte_desconhecida', r }); continue; }
    if (!f.papeis.includes(r.papel)) { avisos.push({ tipo: 'papel_nao_autorizado', r }); continue; }
    const ks = chaves(r);
    const ids = [...new Set(ks.map(k => idx.get(k)).filter(x => x !== undefined))];
    if (ids.includes(null) || ids.length > 1) { avisos.push({ tipo: 'identidade_ambigua', r }); continue; }
    const id = ids[0];
    if (!id) { avisos.push({ tipo: 'sem_correspondencia', r }); continue; }
    const forte = ks.some(k => k.startsWith('g:') && idx.get(k) === id);
    const idade = r.coletado_em ? (agora - Date.parse(r.coletado_em)) / 36e5 : Infinity;
    if (!(idade <= VALIDADE_H[r.papel])) { avisos.push({ tipo: 'vencido', r }); continue; }
    const cand = { fonte: r.fonte, dados: r.dados, coletado_em: r.coletado_em, url: r.url || null, casamento: forte ? 'gtin' : 'codigo', peso: f.confianca * 10 + (forte ? 5 : 0) };
    const slot = ((out[id] ||= {})[r.papel] ||= []);
    slot.push(cand);
  }
  // Escolha por papel: preço = menor entre ofertas válidas (todas ficam listadas, ordem não depende de comissão);
  // demais papéis = maior confiança, depois mais recente.
  for (const [id, ps] of Object.entries(out)) for (const [papel, l] of Object.entries(ps)) {
    l.sort((a, b) => b.peso - a.peso || Date.parse(b.coletado_em) - Date.parse(a.coletado_em));
    if (papel === 'preco') {
      const v = l.filter(x => Number(x.dados?.valor) > 0);
      v.sort((a, b) => a.dados.valor - b.dados.valor);
      ps[papel] = { ofertas: v.map(({ peso, ...x }) => x), menor: v[0] ? v[0].dados.valor : null };
    } else if (papel === 'ficha') {
      ps[papel] = { escolhido: strip(l[0]), conflitos: conflitosFicha(l) };
      if (ps[papel].conflitos.length) avisos.push({ tipo: 'divergencia_ficha', id, conflitos: ps[papel].conflitos });
    } else ps[papel] = { escolhido: strip(l[0]), alternativas: l.slice(1).map(strip) };
  }
  return { porProduto: out, avisos };
}
const strip = x => x && (({ peso, ...y }) => y)(x);

// Campos numéricos que divergem mais que a tolerância entre fontes de ficha.
export const TOLERANCIA = { default: 0.02, polegadas: 0.5, capacidade_kg: 0, volume_l: 0.03, btu: 0, bateria_mah: 0.02 };
export function conflitosFicha(l) {
  const cs = [];
  if (l.length < 2) return cs;
  const campos = new Set(l.flatMap(x => Object.keys(x.dados || {})));
  for (const c of campos) {
    const vs = l.map(x => ({ f: x.fonte, v: x.dados?.[c] })).filter(x => typeof x.v === 'number');
    if (vs.length < 2) continue;
    const min = Math.min(...vs.map(x => x.v)), max = Math.max(...vs.map(x => x.v));
    const tol = TOLERANCIA[c] ?? TOLERANCIA.default;
    const dif = c === 'polegadas' ? max - min : (max - min) / (Math.abs(max) || 1);
    if (dif > tol) cs.push({ campo: c, valores: vs });
  }
  return cs;
}

// Diferença de preço explicada: o que muda entre dois produtos e quanto custa cada diferença relevante.
// difs: [{ campo, rotulo, relevante: bool }] — relevância vem do perfil do usuário, nunca da comissão.
export function explicarDiferenca(a, b, difs) {
  const pa = a?.preco, pb = b?.preco;
  if (!(pa > 0 && pb > 0)) return { status: 'sem_preco', texto: 'Sem preço verificado para os dois modelos: não dá para dizer quanto custa a diferença.' };
  const [barato, caro] = pa <= pb ? [a, b] : [b, a], delta = Math.abs(pb - pa);
  const rel = difs.filter(d => d.relevante), sec = difs.filter(d => !d.relevante);
  let conclusao;
  if (!difs.length) conclusao = 'As fichas não mostram diferença que justifique o preço maior.';
  else if (!rel.length) conclusao = 'A diferença de preço paga recursos que você não indicou como importantes.';
  else if (!sec.length) conclusao = 'A diferença de preço paga recursos que você indicou como importantes.';
  else conclusao = 'Parte da diferença paga recursos importantes para você e parte paga recursos secundários.';
  return { status: 'ok', delta, barato: barato.id, caro: caro.id, relevantes: rel.map(d => d.rotulo), secundarios: sec.map(d => d.rotulo), conclusao };
}
