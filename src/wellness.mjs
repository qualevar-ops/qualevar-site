// Wellness & Performance: tênis de corrida, relógios esportivos, creatina e whey protein.
// Regras determinísticas, as mesmas no build, nos testes e no navegador (o arquivo é servido como módulo).
// Nada é inventado: cada critério usa um campo da fonte (rótulo nutricional no Open Food Facts, homologação
// na Anatel, ficha do fabricante ou catálogo da loja). Sem o campo, o critério fica "não informado" e o
// produto não é recomendado. Comissão nunca entra na conta. Preço só aparece quando verificado.

export const CATEGORIAS_WELLNESS = ['tenis-corrida', 'relogios-esportivos', 'creatina', 'whey-protein'];

export const NOMES = {
  'tenis-corrida': { nome: 'Tênis de corrida', singular: 'tênis de corrida' },
  'relogios-esportivos': { nome: 'Relógios esportivos', singular: 'relógio esportivo' },
  creatina: { nome: 'Creatina', singular: 'creatina' },
  'whey-protein': { nome: 'Whey protein', singular: 'whey protein' },
};

// Regra mínima para a categoria ir ao ar (além da revisão humana).
export const PORTAO = {
  'tenis-corrida': { min_recomendaveis: 40, min_marcas: 6 },
  'relogios-esportivos': { min_recomendaveis: 25, min_marcas: 5 },
  creatina: { min_recomendaveis: 15, min_marcas: 6 },
  'whey-protein': { min_recomendaveis: 30, min_marcas: 8 },
};

// ---------- utilidades ----------
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
export const norm = (s) => semAcento(s).toLowerCase().replace(/\s+/g, ' ').trim();
export const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
const capitaliza = (s) => String(s).replace(/\S+/g, (w) => (w.length <= 3 && w === w.toUpperCase() ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()));

// "600 g", "5.0g", "1.0 scoop (3.5 g)", "1 portion (3 g)", "1 kg", "2,5kg", "900g" → gramas
export function gramas(txt) {
  if (txt == null || txt === '') return null;
  const s = String(txt).toLowerCase().replace(',', '.');
  const par = s.match(/\(([\d.]+)\s*(kg|g)\b/);
  const m = par || s.match(/([\d.]+)\s*(kg|g)\b/);
  if (!m) return null;
  const v = parseFloat(m[1]); if (!Number.isFinite(v) || v <= 0) return null;
  return r1(m[2] === 'kg' ? v * 1000 : v);
}

// Marca: campo da fonte; se vazio, o trecho depois do último " - " no nome ("Pure Creatina Dark Lab - Dark Lab").
export function marcaDe(marca, nome) {
  let m = String(marca ?? '').split(',')[0].trim();
  if (!m) { const p = String(nome ?? '').split(' - '); if (p.length > 1) m = p[p.length - 1].trim(); }
  if (!m || /^\d/.test(m) || m.length > 40) return null;
  m = m.replace(/\b(nutrition|nutri[cç][aã]o|suplementos?|sports? nutrition)\b/gi, '').replace(/\s+/g, ' ').trim() || m;
  return capitaliza(m);
}

const fonteOFF = (reg, coletado) => ({ id: 'open-food-facts', nome: 'Open Food Facts (rótulos enviados pela comunidade, licença ODbL)', url: reg.url || 'https://br.openfoodfacts.org', coletado_em: coletado || '', metodo: 'leitura do rótulo nutricional; sem verificação de laboratório' });

// GTIN com prefixo GS1 Brasil (789/790): só indica quem registrou o código (empresa brasileira), não prova venda.
export const gtinBrasil = (g) => /^(789|790)\d{10}$/.test(String(g || ''));
// Evidência de venda no Brasil, da mais forte para a mais fraca. Só 'confirmada' conta para recomendação definitiva.
//  confirmada: oferta em loja brasileira com preço coletado recentemente;
//  catalogo:   anúncio em loja brasileira sem preço recente (cadastro parado);
//  indicio:    só o prefixo GS1 Brasil no código de barras, ou homologação na Anatel — não comprovam disponibilidade.
export const VENDA = { confirmada: 'à venda em loja brasileira (preço recente)', catalogo: 'anunciado em loja brasileira, sem preço recente', fabricante: 'vendido no site oficial brasileiro do fabricante', indicio: 'sem venda confirmada' };
// Origem do dado, do mais forte para o mais fraco.
export const VERIFICACAO = {
  fabricante: 'ficha oficial do fabricante',
  oficial: 'registro oficial (Anatel)',
  loja: 'catálogo da loja, não verificado',
  colaborativo: 'rótulo colaborativo (Open Food Facts), não verificado',
};
const SABORES = ['baunilha', 'chocolate', 'morango', 'cookies', 'cookies and cream', 'coco', 'banana', 'doce de leite', 'leite ninho', 'limao', 'uva', 'frutas vermelhas', 'laranja', 'abacaxi', 'maracuja', 'cafe', 'capuccino', 'brigadeiro', 'pacoca', 'amendoim', 'natural', 'sem sabor'];
export function saborDe(txt) { const t = norm(txt); return SABORES.filter((s) => new RegExp(`\\b${s}\\b`).test(t)).sort((a, b) => b.length - a.length)[0] || null; }
// Família: mesma marca e linha, ignorando sabor e tamanho (variações do mesmo produto).
export function familiaDe(marca, nome) {
  let t = norm(nome).replace(/\b\d+([.,]\d+)?\s*(kg|g|gr|gramas|ml|l|un|doses?|refil|pote|sache|saches)\b/g, ' ');
  for (const s of SABORES) t = t.replace(new RegExp(`\\b(sabor\\s+)?${s}\\b`, 'g'), ' ');
  t = t.replace(new RegExp(`\\b${norm(marca || '').replace(/[.*+?^${}()|[\]\\]/g, '')}\\b`, 'g'), ' ').replace(/[-–|,]/g, ' ').replace(/\s+/g, ' ').trim();
  return slug(`${marca || 'sem-marca'}-${t || 'produto'}`);
}

// ---------- creatina ----------
export function creatinaDe(reg, coletado) {
  const marca = marcaDe(reg.marca, reg.nome);
  const texto = norm(`${reg.nome} ${reg.ingredientes || ''}`);
  const ingr = norm(reg.ingredientes || '');
  const porcao_g = gramas(reg.porcao);
  const embalagem_g = gramas(reg.quantidade);
  const tipo = /monohidrat|monohydrat/.test(texto) ? 'monoidratada' : /creapure/.test(texto) ? 'monoidratada' : /hcl|cloridrat|kre-?alkalyn|malato|nitrato/.test(texto) ? 'outra forma' : null;
  const creapure = /creapure/.test(texto);
  // pura: a lista de ingredientes existe e só cita creatina (aceita "creatina monoidratada" e o nome do selo)
  let pura = null;
  if (ingr) { const resto = ingr.replace(/creatina|creatine|monohidratada|monoidratada|monohydrate|micronizada|creapure|\(.*?\)|[0-9.,%g]+|[,;:.]|\bde\b|\be\b/g, ' ').trim(); pura = resto.length === 0; }
  const sabor = /sabor|flavou?r|limao|uva|frutas|laranja|morango|abacaxi|gourmet/.test(texto) ? 'saborizada' : (pura ? 'sem sabor' : null);
  const doses = porcao_g && embalagem_g ? Math.floor(embalagem_g / porcao_g) : null;
  const inconsistencias = [];
  if (porcao_g != null && (porcao_g < 1 || porcao_g > 15)) inconsistencias.push('porção fora do esperado para creatina');
  const p = { categoria: 'creatina', gtin: reg.gtin || null, marca, nome: limpaNome(reg.nome, marca) || 'Creatina', porcao_g, embalagem_g, doses, tipo, creapure, pura, sabor, sabor_nome: saborDe(reg.nome), imagem: reg.foto || null, fonte: fonteOFF(reg, coletado), verificacao: 'colaborativo', venda: gtinBrasil(reg.gtin) ? 'indicio' : null, inconsistencias };
  p.familia = familiaDe(marca, p.nome);
  p.id = slug(`${marca || 'sem-marca'}-${p.nome}-${reg.gtin || ''}`);
  p.recomendavel = Boolean(marca && porcao_g && (tipo || pura != null) && !inconsistencias.length);
  p.faltando = [!marca && 'marca', !porcao_g && 'porção', !(tipo || pura != null) && 'tipo ou ingredientes'].filter(Boolean);
  return p;
}

// ---------- whey ----------
export function wheyDe(reg, coletado) {
  const marca = marcaDe(reg.marca, reg.nome);
  const texto = norm(`${reg.nome} ${reg.ingredientes || ''}`);
  const iso = /isolad|isolate/.test(texto), hid = /hidrolis|hydroly/.test(texto), conc = /concentrad|concentrate/.test(texto);
  const tresW = /\b3w\b/.test(texto);
  const tipo = tresW || ((iso || hid) && conc) ? 'blend (concentrado + isolado/hidrolisado)' : hid ? 'hidrolisado' : iso ? 'isolado' : conc ? 'concentrado' : null;
  const porcao_g = gramas(reg.porcao);
  const embalagem_g = gramas(reg.quantidade);
  const prot100 = num(reg.proteina_100g);
  let prot = num(reg.proteina_porcao);
  const inconsistencias = [];
  if (prot100 != null && (prot100 > 100 || prot100 < 15)) inconsistencias.push('proteína por 100 g fora do possível para whey');
  if (prot != null && porcao_g && prot > porcao_g) inconsistencias.push('proteína maior que a porção');
  if (prot == null && prot100 != null && porcao_g) prot = r1((prot100 * porcao_g) / 100);
  if (prot != null && prot100 != null && porcao_g) { const esperado = (prot100 * porcao_g) / 100; if (Math.abs(esperado - prot) / Math.max(esperado, 1) > 0.15) inconsistencias.push('proteína por porção não bate com a de 100 g'); }
  const concentracao = prot100 != null ? Math.round(prot100) : (prot != null && porcao_g ? Math.round((prot / porcao_g) * 100) : null);
  const zero_lactose = /zero lactose|sem lactose|lactose free|0% lactose/.test(texto);
  const doses = porcao_g && embalagem_g && embalagem_g > porcao_g ? Math.floor(embalagem_g / porcao_g) : null;
  const p = { categoria: 'whey-protein', gtin: reg.gtin || null, marca, nome: limpaNome(reg.nome, marca) || 'Whey protein', tipo, porcao_g, embalagem_g, doses, proteina_porcao_g: prot, concentracao_pct: concentracao, zero_lactose, sabor_nome: saborDe(reg.nome), imagem: reg.foto || null, fonte: fonteOFF(reg, coletado), verificacao: 'colaborativo', venda: gtinBrasil(reg.gtin) ? 'indicio' : null, inconsistencias };
  p.familia = familiaDe(marca, p.nome);
  p.id = slug(`${marca || 'sem-marca'}-${p.nome}-${reg.gtin || ''}`);
  p.recomendavel = Boolean(marca && porcao_g && prot != null && concentracao != null && !inconsistencias.length);
  p.faltando = [!marca && 'marca', !porcao_g && 'porção', prot == null && 'proteína por porção'].filter(Boolean);
  return p;
}

function limpaNome(nome, marca) {
  let n = String(nome ?? '').trim();
  if (marca) n = n.replace(new RegExp(`\\s*-\\s*${marca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '');
  return n.replace(/\s+/g, ' ').trim();
}

// ---------- relógios (homologação Anatel) ----------
const MARCAS_RELOGIO = [
  [/garmin/i, 'Garmin'], [/coros/i, 'COROS'], [/polar electro/i, 'Polar'], [/suunto/i, 'Suunto'],
  [/huami|zepp/i, 'Amazfit'], [/xiaomi/i, 'Xiaomi'], [/apple/i, 'Apple'], [/samsung/i, 'Samsung'],
  [/huawei/i, 'Huawei'], [/fitbit|google/i, 'Google'], [/fossil/i, 'Fossil'], [/multilaser/i, 'Multilaser'], [/wahoo/i, 'Wahoo'],
];
export function relogioDe(reg, coletado) {
  const marca = (MARCAS_RELOGIO.find(([re]) => re.test(reg.fabricante || '')) || [])[1] || null;
  if (!marca) return null; // fabricantes OEM sem marca de varejo identificável ficam fora
  const nomes = String(reg.nome_comercial || '').split(',').map((s) => s.trim()).filter((s) => s && !/^smart ?watch$/i.test(s));
  const modelo = nomes.length ? nomes.join(' / ') : String(reg.modelo || '').trim();
  if (!modelo) return null;
  return {
    categoria: 'relogios-esportivos', marca, nome: capitaliza(modelo.replace(new RegExp(`^${marca}\\s+`, 'i'), '')), codigo_anatel: reg.modelo || null,
    homologacao: reg.homologacao || null, homologado_em: reg.data || null,
    gps: null, autonomia_dias: null, resistencia_atm: null, natacao: null, frequencia_pulso: null, compatibilidade: null,
    fonte: { id: 'anatel', nome: 'Anatel, produtos homologados (dados abertos)', url: 'https://www.gov.br/anatel/pt-br/dados/dados-abertos', coletado_em: coletado || '', metodo: 'homologação confirma que o modelo é vendido legalmente no Brasil; não traz ficha técnica' },
    id: slug(`${marca}-${modelo}`), verificacao: 'oficial', venda: 'indicio', recomendavel: false, faltando: ['ficha técnica do fabricante'], inconsistencias: [],
  };
}

// ---------- assistentes ----------
export const PERGUNTAS = {
  creatina: [
    { id: 'forma', texto: 'Como você prefere tomar?', opcoes: [['pura', 'Pura, sem sabor (misturo em qualquer bebida)'], ['sabor', 'Com sabor'], ['tanto', 'Tanto faz']] },
    { id: 'dose', texto: 'Qual dose diária você usa ou foi orientado a usar?', opcoes: [['3', 'Cerca de 3 g'], ['5', 'Cerca de 5 g'], ['nao_sei', 'Não sei ainda']] },
    { id: 'prioridade', texto: 'O que pesa mais na escolha?', opcoes: [['pureza', 'Composição mais simples'], ['rendimento', 'Mais doses por embalagem'], ['custo', 'Menor custo por grama (com preço confirmado hoje)'], ['selo', 'Matéria-prima com selo de origem (Creapure)']] },
  ],
  'whey-protein': [
    { id: 'lactose', texto: 'Você tem desconforto com lactose?', opcoes: [['sim', 'Sim'], ['nao', 'Não'], ['nao_sei', 'Não sei']] },
    { id: 'prioridade', texto: 'O que pesa mais na escolha?', opcoes: [['proteina', 'Mais proteína por dose'], ['pureza', 'Menos ingredientes além da proteína'], ['custo', 'Menor custo por grama de proteína (com preço confirmado hoje)'], ['rendimento', 'Mais doses por embalagem']] },
    { id: 'uso', texto: 'Para que você vai usar?', opcoes: [['complemento', 'Completar a proteína do dia'], ['treino', 'Depois do treino'], ['receitas', 'Em receitas e vitaminas']] },
  ],
  'tenis-corrida': [
    { id: 'distancia', texto: 'Qual distância você costuma correr?', opcoes: [['curta', 'Até 5 km'], ['media', '5 a 21 km'], ['longa', 'Meia maratona ou mais']] },
    { id: 'pisada', texto: 'Como é sua pisada?', opcoes: [['neutra', 'Neutra'], ['pronada', 'Pronada (o pé gira para dentro)'], ['nao_sei', 'Não sei']] },
    { id: 'peso', texto: 'Seu peso corporal', opcoes: [['leve', 'Até 70 kg'], ['medio', '70 a 90 kg'], ['pesado', 'Acima de 90 kg']] },
    { id: 'piso', texto: 'Onde você corre mais?', opcoes: [['asfalto', 'Asfalto ou esteira'], ['trilha', 'Trilha ou terra'], ['misto', 'Um pouco de cada']] },
  ],
  'relogios-esportivos': [
    { id: 'uso', texto: 'Qual é o uso principal?', opcoes: [['corrida', 'Corrida'], ['multi', 'Vários esportes (inclui natação ou ciclismo)'], ['saude', 'Saúde e atividade no dia a dia']] },
    { id: 'gps', texto: 'Precisa de GPS no próprio relógio (sem levar o celular)?', opcoes: [['sim', 'Sim'], ['nao', 'Não']] },
    { id: 'bateria', texto: 'Quanto tempo de bateria você espera?', opcoes: [['curta', 'Carregar a cada 2 ou 3 dias está bom'], ['semana', 'Uma semana'], ['longa', 'Duas semanas ou mais']] },
    { id: 'celular', texto: 'Qual é o seu celular?', opcoes: [['android', 'Android'], ['iphone', 'iPhone']] },
  ],
};

// Adequação 0–100 com motivos e alertas. Sem ficha confirmada, não passa de 50 (mesma regra do site).
const bool = (v) => (v === true || v === false || v == null ? v : /^(sim|yes|true|1)$/i.test(String(v)) ? true : /^(n[aã]o|no|false|0)$/i.test(String(v)) ? false : null);
export function normalizarFicha(p) { for (const k of ['gps', 'natacao', 'frequencia_pulso']) if (k in p) p[k] = bool(p[k]); return p; }

export function adequacao(p, r = {}) {
  const motivos = [], alertas = [];
  let v = 50;
  if (p.categoria === 'creatina') {
    if (p.tipo === 'monoidratada') { v += 15; motivos.push('forma monoidratada, a mais usada nos estudos científicos'); }
    else if (p.tipo === 'outra forma') { v -= 5; alertas.push('forma diferente da monoidratada, menos estudada'); }
    if (p.pura === true) { v += r.prioridade === 'pureza' ? 15 : 8; motivos.push('ingredientes: só creatina'); }
    else if (p.pura === false) { v -= r.prioridade === 'pureza' ? 10 : 3; alertas.push('tem outros ingredientes além da creatina'); }
    if (p.creapure) { v += r.prioridade === 'selo' ? 15 : 5; motivos.push('matéria-prima com selo Creapure'); }
    else if (r.prioridade === 'selo') v -= 5;
    if (r.forma === 'pura' && p.sabor === 'saborizada') { v -= 12; alertas.push('é saborizada'); }
    if (r.forma === 'sabor' && p.sabor === 'sem sabor') { v -= 8; alertas.push('é sem sabor'); }
    if (p.porcao_g && r.dose && r.dose !== 'nao_sei') { const d = Number(r.dose); if (Math.abs(p.porcao_g - d) <= 0.6) { v += 4; motivos.push(`porção de ${p.porcao_g} g, igual à sua dose`); } else alertas.push(`porção do rótulo é ${p.porcao_g} g`); }
    if (p.doses) { if (r.prioridade === 'rendimento') v += Math.min(15, Math.round(p.doses / 10)); motivos.push(`${p.doses} doses por embalagem`); }
  } else if (p.categoria === 'whey-protein') {
    const c = p.concentracao_pct;
    if (c != null) {
      if (c >= 80) { v += 18; motivos.push(`${c}% de proteína no pó`); }
      else if (c >= 70) { v += 10; motivos.push(`${c}% de proteína no pó`); }
      else if (c >= 60) v += 2;
      else { v -= 12; alertas.push(`só ${c}% de proteína: mais carboidrato, gordura ou aditivos`); }
      if (r.prioridade === 'pureza') v += c >= 80 ? 8 : c < 65 ? -8 : 0;
    }
    if (p.proteina_porcao_g != null) { motivos.push(`${p.proteina_porcao_g} g de proteína por dose`); if (r.prioridade === 'proteina') v += Math.max(-10, Math.min(12, Math.round((p.proteina_porcao_g - 20) * 1.5))); }
    if (r.lactose === 'sim') {
      if (p.zero_lactose) { v += 15; motivos.push('declarado zero lactose'); }
      else if (/isolado|hidrolisado/.test(p.tipo || '') && !/blend/.test(p.tipo || '')) { v += 8; motivos.push(`${p.tipo}: costuma ter menos lactose que o concentrado`); }
      else { v -= 15; alertas.push('não declara ser zero lactose'); }
    }
    if (p.tipo) motivos.push(`tipo: ${p.tipo}`); else alertas.push('tipo de whey não informado no rótulo');
    if (p.doses) { if (r.prioridade === 'rendimento') v += Math.min(12, Math.round(p.doses / 5)); motivos.push(`${p.doses} doses por embalagem`); }
  } else if (p.categoria === 'tenis-corrida') {
    // campos de ficha: amortecimento (baixo|medio|alto), estabilidade (neutro|estabilidade), drop_mm, peso_g, superficie (asfalto|trilha|misto)
    if (r.pisada === 'pronada') { if (p.estabilidade === 'estabilidade') { v += 15; motivos.push('modelo de estabilidade, indicado para pisada pronada'); } else if (p.estabilidade === 'neutro') { v -= 10; alertas.push('modelo neutro'); } }
    else if (p.estabilidade === 'neutro') { v += 8; motivos.push('modelo neutro'); }
    const querAmort = r.distancia === 'longa' || r.peso === 'pesado' ? 'alto' : r.distancia === 'curta' && r.peso === 'leve' ? 'baixo' : 'medio';
    if (p.amortecimento) { if (p.amortecimento === querAmort) { v += 15; motivos.push(`amortecimento ${p.amortecimento}, adequado ao seu perfil`); } else if ((querAmort === 'alto' && p.amortecimento === 'baixo')) { v -= 12; alertas.push('amortecimento baixo para o seu perfil'); } else v += 3; }
    if (p.superficie && r.piso) { if (p.superficie === r.piso || p.superficie === 'misto' || r.piso === 'misto') { v += 8; motivos.push(`feito para ${p.superficie}`); } else { v -= 15; alertas.push(`feito para ${p.superficie}`); } }
    if (p.peso_g && r.distancia === 'curta' && p.peso_g < 250) { v += 4; motivos.push(`leve: ${p.peso_g} g`); }
    if (p.drop_mm != null) motivos.push(`drop de ${p.drop_mm} mm`);
  } else if (p.categoria === 'relogios-esportivos') {
    if (r.gps === 'sim') { if (p.gps === true) { v += 15; motivos.push('GPS integrado'); } else if (p.gps === false) { v -= 25; alertas.push('sem GPS próprio (usa o do celular)'); } }
    if (r.uso === 'multi') { if (p.natacao === true) { v += 10; motivos.push('modo natação'); } else if (p.natacao === false) { v -= 10; alertas.push('sem modo natação'); } }
    if (p.autonomia_dias != null && r.bateria) { const alvo = { curta: 2, semana: 7, longa: 14 }[r.bateria]; if (p.autonomia_dias >= alvo) { v += 10; motivos.push(`bateria de até ${p.autonomia_dias} dias (fabricante)`); } else { v -= 10; alertas.push(`bateria de até ${p.autonomia_dias} dias (fabricante)`); } }
    if (r.celular === 'iphone' && p.compatibilidade && !/ios|iphone/i.test(p.compatibilidade)) { v -= 30; alertas.push('não compatível com iPhone'); }
    if (p.homologacao) motivos.push('homologado na Anatel');
  }
  if (r.prioridade === 'custo' && (p.categoria === 'whey-protein' || p.categoria === 'creatina')) {
    const c = custoEfetivo(p, r._agora || Date.now(), r.dose && r.dose !== 'nao_sei' ? r.dose : null);
    const f = (n) => n.toFixed(2).replace('.', ',');
    if (c) { motivos.push(p.categoria === 'whey-protein' ? `R$ ${f(c.por_25g)} por 25 g de proteína (${c.loja})` : `R$ ${f(c.valor)} por grama de creatina${c.por_dose ? `, R$ ${f(c.por_dose)} por dose de ${c.dose_g} g` : ''} (${c.loja})`); v += 6; }
    else alertas.push(p.categoria === 'creatina' && fracaoCreatina(p) == null ? 'composição real não confirmada: custo de creatina efetiva não calculado' : 'sem preço confirmado hoje');
  }
  if (p.validacao === 'validado') motivos.push('rótulo conferido com o fabricante');
  else if (p.verificacao === 'colaborativo' || p.verificacao === 'loja') alertas.push(`dados: ${VERIFICACAO[p.verificacao]}`);
  if (p.validacao === 'divergente') alertas.push(...(p.divergencias || []).map((d) => `corrigido pelo fabricante — ${d}`));
  if (!comercializacaoComprovada(p)) alertas.push(VENDA[p.venda] || VENDA.indicio);
  else if (p.venda !== 'confirmada') alertas.push('sem preço recente (comercialização comprovada)');
  if (p.inconsistencias?.length) { alertas.push(...p.inconsistencias); v = Math.min(v, 40); }
  if (!p.recomendavel) { v = Math.min(v, 50); alertas.push(`falta confirmar: ${(p.faltando || []).join(', ') || 'ficha'}`); }
  return { v: Math.max(0, Math.min(100, Math.round(v))), motivos, alertas };
}

// Custo efetivo, a partir do preço informado pela loja (com data) e do rótulo. Sem preço recente, não calcula.
export const PRECO_VALIDO_H = 36;
export function precoRecente(p, agora = Date.now()) {
  const o = (p.ofertas || []).filter((x) => x.preco > 0 && x.coletado_em && (agora - new Date(x.coletado_em)) / 36e5 <= PRECO_VALIDO_H).sort((a, b) => a.preco - b.preco);
  return o[0] || null;
}
// Fração de creatina no pó: 100% só quando a composição confirma que é pura; senão usa a creatina declarada por porção.
export function fracaoCreatina(p) {
  if (p.creatina_porcao_g && p.porcao_g) return Math.min(1, p.creatina_porcao_g / p.porcao_g);
  if (p.pura === true) return 1;
  return null; // composição real desconhecida: não calcula custo de creatina efetiva
}
export function custoEfetivo(p, agora = Date.now(), dose = null) {
  const o = precoRecente(p, agora); if (!o || !p.embalagem_g) return null;
  const brl = (v) => Math.round(v * 100) / 100;
  if (p.categoria === 'whey-protein' && p.concentracao_pct) {
    const proteina_g = (p.embalagem_g * p.concentracao_pct) / 100;
    const por_g = o.preco / proteina_g;
    return { rotulo: 'por 100 g de proteína', valor: brl(por_g * 100), por_25g: brl(por_g * 25), loja: o.loja, em: o.coletado_em };
  }
  if (p.categoria === 'creatina') {
    const f = fracaoCreatina(p); if (!f) return null;
    const por_g = o.preco / (p.embalagem_g * f);
    const d = Number(dose) > 0 ? Number(dose) : (p.creatina_porcao_g || (f === 1 ? p.porcao_g : null));
    return { rotulo: 'por grama de creatina', valor: brl(por_g), valor_100g: brl(por_g * 100), por_dose: d ? brl(por_g * d) : null, dose_g: d || null, loja: o.loja, em: o.coletado_em };
  }
  return null;
}

export function recomendar(produtos, respostas = {}, limite = 10) {
  const agora = respostas._agora || Date.now();
  const dose = respostas.dose && respostas.dose !== 'nao_sei' ? respostas.dose : null;
  const lista = produtos.filter((p) => p.recomendavel).map((p) => ({ p, a: adequacao(p, respostas), c: custoEfetivo(p, agora, dose)?.valor ?? Infinity }));
  const desempate = (x, y) => (y.p.doses || 0) - (x.p.doses || 0) || String(x.p.id).localeCompare(String(y.p.id));
  // Com prioridade de custo: entre os bem avaliados (adequação ≥ 60), o menor custo efetivo vem primeiro.
  if (respostas.prioridade === 'custo') lista.sort((x, y) => (y.a.v >= 60) - (x.a.v >= 60) || x.c - y.c || y.a.v - x.a.v || desempate(x, y));
  else lista.sort((x, y) => y.a.v - x.a.v || desempate(x, y));
  return lista.slice(0, limite).map(({ p, a }) => ({ p, a }));
}

// Variantes iguais (mesmo GTIN, ou mesma marca + nome + embalagem) viram um só registro, mantendo o mais completo.
// Recomendação definitiva: dado técnico validado em fonte oficial (fabricante) e venda confirmada no Brasil.
// Sem isso, o produto pode aparecer como recomendação provisória, sempre sinalizada.
// Qualidade técnica e disponibilidade comercial são coisas distintas: a recomendação definitiva exige dado técnico
// validado em fonte oficial E comercialização no Brasil comprovada (oferta com preço recente OU anúncio em loja
// brasileira OU venda no site oficial brasileiro do fabricante). Preço recente não é obrigatório.
export const tecnicoValidado = (p) => Boolean(p.recomendavel && (p.validacao === 'validado' || p.validacao === 'divergente' || p.verificacao === 'fabricante'));
export const comercializacaoComprovada = (p) => ['confirmada', 'catalogo', 'fabricante'].includes(p.venda);
export function definitivo(p) { return tecnicoValidado(p) && comercializacaoComprovada(p); }
// Marcas de maior presença no varejo brasileiro de suplementos (lista de acompanhamento de cobertura, não de ranking).
export const MARCAS_PRINCIPAIS = {
  creatina: ['Growth', 'Max Titanium', 'Integralmedica', 'Probiótica', 'Black Skull', 'Dux', 'Soldiers', 'Darkness', 'Atlhetica', 'Vitafor', 'Essential Nutrition', 'New Millen'],
  'whey-protein': ['Growth', 'Max Titanium', 'Integralmedica', 'Probiótica', 'Black Skull', 'Dux', 'Soldiers', 'Darkness', 'Atlhetica', 'Vitafor', 'Essential Nutrition', 'New Millen'],
};

// Validação do rótulo colaborativo contra a ficha do fabricante (mesmo GTIN). Divergência acima de 5% vira
// inconsistência e o valor do fabricante prevalece.
export function validarRotulo(p, f) {
  if (!f) return p;
  const campos = p.categoria === 'whey-protein' ? ['porcao_g', 'proteina_porcao_g', 'embalagem_g'] : ['porcao_g', 'embalagem_g', 'creatina_porcao_g'];
  const div = [];
  for (const k of campos) {
    if (f[k] == null) continue;
    if (p[k] != null && Math.abs(p[k] - f[k]) / Math.max(f[k], 0.001) > 0.05) div.push(`${k.replace(/_/g, ' ')}: rótulo colaborativo ${p[k]}, fabricante ${f[k]}`);
    p[k] = f[k];
  }
  if (f.ingredientes_pura != null) p.pura = f.ingredientes_pura;
  if (p.categoria === 'whey-protein' && p.porcao_g && p.proteina_porcao_g) p.concentracao_pct = Math.round((p.proteina_porcao_g / p.porcao_g) * 100);
  if (p.porcao_g && p.embalagem_g) p.doses = Math.floor(p.embalagem_g / p.porcao_g);
  p.validacao = div.length ? 'divergente' : 'validado';
  if (f.vende_no_brasil && !['confirmada', 'catalogo'].includes(p.venda)) p.venda = 'fabricante';
  p.divergencias = div; p.fonte_validacao = f.fonte || null;
  return p;
}

export function deduplicar(lista) {
  const preench = (p) => Object.values(p).filter((v) => v != null && v !== '' && v !== false).length;
  const mapa = new Map();
  for (const p of lista) {
    const k = p.gtin ? `g:${p.gtin}` : `n:${norm(p.marca)}|${norm(p.nome)}|${p.embalagem_g || ''}`;
    const atual = mapa.get(k);
    if (!atual || preench(p) > preench(atual)) mapa.set(k, p);
  }
  return [...mapa.values()];
}

export function portao(cat, produtos) {
  const rec = produtos.filter(definitivo);
  const marcas = new Set(rec.map((p) => p.marca)).size;
  const regra = PORTAO[cat];
  const motivos = [];
  if (rec.length < regra.min_recomendaveis) motivos.push(`${rec.length} com recomendação definitiva (mínimo ${regra.min_recomendaveis})`);
  if (marcas < regra.min_marcas) motivos.push(`${marcas} marcas (mínimo ${regra.min_marcas})`);
  return { aprovado: motivos.length === 0, total: produtos.length, recomendaveis: produtos.filter((p) => p.recomendavel).length, definitivos: rec.length, marcas, motivos };
}
