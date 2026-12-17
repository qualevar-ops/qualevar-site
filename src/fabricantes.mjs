// Enriquecimento com fichas técnicas oficiais dos fabricantes (data/fabricantes/<categoria>.json).
// Cada série tem um padrão de código de modelo, o modelo de referência consultado, o link e a data.
// Regras: o dado do fabricante complementa o Inmetro e nunca o substitui; divergências viram aviso
// no relatório de qualidade e, se atingirem um campo oficial, o produto sai das recomendações.

export function carregarSeries(json) {
  return (json?.series || []).map(s => ({ ...s, re: new RegExp(s.padrao, 'i') }));
}

const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function serieDe(p, series) {
  const marca = norm(p.marca), modelo = norm(p.modelo_ui);
  // padrão mais longo primeiro: "QN90F" não pode capturar um "QN90FA" mais específico
  return series.filter(s => norm(s.marca) === marca && s.re.test(modelo)).sort((a, b) => b.padrao.length - a.padrao.length)[0] || null;
}

// Campos do fabricante que conferem com dados oficiais do Inmetro (se ambos existirem).
const CONFERE = { resolucao_fab: 'resolucao' };

export function enriquecer(produtos, json) {
  const series = carregarSeries(json), avisos = [];
  let n = 0;
  for (const p of produtos) {
    const s = serieDe(p, series); if (!s) continue;
    n++;
    for (const [k, v] of Object.entries(s.campos)) if (p[k] == null || p[k] === '') p[k] = v;
    p.fab = { marca: s.marca, serie: s.serie, modelo_ref: s.modelo_ref, url: s.url, coletado_em: s.coletado_em || json.coletado_em };
    for (const [kf, ki] of Object.entries(CONFERE)) {
      if (p[kf] && p[ki] && norm(p[kf]) !== norm(p[ki])) avisos.push({ id: p.id, nivel: 'aviso', regra: 'divergencia_fabricante', msg: `${ki}: registro diz "${p[ki]}", fabricante diz "${p[kf]}" (vale o fabricante)` });
    }
  }
  for (const p of produtos) { p.resolucao_tela = p.resolucao_fab || p.resolucao || ''; p.tela = p.tecnologia_fab || p.tecnologia || ''; }
  return { enriquecidos: n, avisos };
}
