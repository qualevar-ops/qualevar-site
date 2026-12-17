// Trava editorial: nenhuma peça de rede social que fale de uma categoria pode sair se essa categoria
// não estiver publicada e funcionando no site (página da categoria respondendo 200, sem noindex).
// Regra definida em 14/12/2026, depois de um post de air fryer publicado antes da categoria existir.
export const TERMOS = [
  ['televisores', /\b(smart ?tvs?|televis(or|ores|ão|ões)|tvs?)\b|\boled\b|mini ?led|\bqled\b/i],
  ['geladeiras', /\b(geladeiras?|refrigerador(es)?|frost ?free|freezer)\b/i],
  ['lavadoras', /\b(lavadoras?|m[aá]quinas? de lavar|lava e seca)\b/i],
  ['ar-condicionado', /\b(ar[- ]condicionados?|btus?|split|inverter)\b/i],
  ['micro-ondas', /\bmicro[- ]?ondas\b/i],
  ['air-fryers', /\bair ?fryers?\b|fritadeiras? (el[eé]trica|sem [oó]leo)/i],
  ['robos-aspiradores', /\brob[oô]s? aspiradores?\b/i],
  ['notebooks', /\bnotebooks?\b|\blaptops?\b/i],
  ['cafeteiras', /\bcafeteiras?\b/i],
  ['monitores', /\bmonitor(es)?\b/i],
  ['celulares', /\b(celulares?|smartphones?|iphones?)\b/i],
  ['tenis-de-corrida', /\bt[eê]nis\b/i],
  ['creatina', /\bcreatinas?\b/i],
  ['whey', /\bwhey\b/i],
  ['relogios-esportivos', /\b(rel[oó]gios?|smartwatch(es)?)\b/i],
];

export function categoriasCitadas(texto) {
  const t = String(texto || '');
  return TERMOS.filter(([, re]) => re.test(t)).map(([c]) => c);
}

// Verifica no site publicado. Retorna { ok, faltando: [categorias sem página funcional] }.
export async function verificarCategorias(texto, base = 'https://qualevar.com.br', buscar = fetch) {
  const faltando = [];
  for (const c of categoriasCitadas(texto)) {
    let ok = false;
    try {
      const r = await buscar(`${base}/${c}/`, { redirect: 'follow' });
      ok = r.ok && !/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(await r.text());
    } catch { ok = false; }
    if (!ok) faltando.push(c);
  }
  return { ok: !faltando.length, faltando };
}
