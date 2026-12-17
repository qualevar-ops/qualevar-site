// Núcleo compartilhado entre o pipeline (Node) e o navegador.
// Regras determinísticas: nenhuma chamada de IA aqui.

export const slugify = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const normModel = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const splitCSV = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
export function parseCSV(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  const cols = splitCSV(head);
  return lines.filter(Boolean).map(l => {
    const v = splitCSV(l);
    return Object.fromEntries(cols.map((c, i) => [c, v[i] === undefined || v[i] === '' ? null : v[i]]));
  });
}

// Converte linhas brutas em produtos tipados, com proveniência por produto.
export function toProducts(rows, cat, fonte) {
  const types = Object.fromEntries(cat.atributos.map(a => [a.id, a.tipo]));
  return rows.map(r => {
    const p = { categoria: cat.id };
    for (const [k, v] of Object.entries(r)) {
      if (v === null) { p[k] = null; continue; }
      p[k] = (types[k] === 'numero' || k === 'cap_w' || k === 'cap35_w') ? Number(v) : v;
    }
    p.id = slugify(`${p.marca}-${p.modelo_ui}`);
    p.nome = `${p.marca} ${p.modelo_ui}`;
    p.fonte = { id: fonte.id, nome: fonte.nome, url: fonte.url, versao: fonte.versao, data_referencia: fonte.data_referencia, coletado_em: fonte.coletado_em, metodo: fonte.metodo };
    return p;
  });
}

const median = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Validação: devolve problemas por produto (erro bloqueia; aviso sinaliza).
export function validate(products, cat) {
  const issues = [];
  const add = (p, nivel, regra, msg) => issues.push({ id: p.id, nivel, regra, msg });
  const seen = new Map();
  for (const p of products) {
    // Produto de outra fonte (fabricante, catálogo comercial): só identidade e grupo de comparação são obrigatórios.
    // Os dados oficiais que ele não tem viram limitação explícita, não exclusão (ops/decisoes.md, 03/12/2026).
    const externo = p.fonte_tipo && p.fonte_tipo !== 'inmetro';
    const essenciais = new Set(['marca', 'modelo_ui', ...((cat.perfil?.grupo?.campos) || []), ...(cat.perfil?.grupo?.faixa ? [cat.perfil.grupo.faixa.campo] : [])]);
    if (externo && cat.fontes?.[0]?.id !== 'open-icecat') add(p, 'aviso', 'sem_registro_inmetro', 'Sem registro vigente no Inmetro: sem dados oficiais de consumo e desempenho');
    for (const a of cat.atributos) {
      const v = p[a.id];
      if (externo && !essenciais.has(a.id)) { if (v != null && a.tipo === 'numero' && Number.isNaN(v)) add(p, 'erro', 'tipo', `${a.label} não numérico`); continue; }
      if (a.obrigatorio && (v === null || v === undefined)) add(p, 'erro', 'obrigatorio', `${a.label} ausente`);
      if (v !== null && v !== undefined && a.tipo === 'numero') {
        if (Number.isNaN(v)) add(p, 'erro', 'tipo', `${a.label} não numérico`);
        if (a.min !== undefined && v < a.min) add(p, 'erro', 'faixa', `${a.label} abaixo de ${a.min}`);
        if (a.max !== undefined && v > a.max) add(p, 'erro', 'faixa', `${a.label} acima de ${a.max}`);
      }
      if (v && a.tipo === 'enum' && !a.opcoes.includes(String(v))) add(p, 'erro', 'enum', `${a.label} fora das opções: ${v}`);
      if (a.obrigatorio_para_recomendar && (v === null || v === undefined)) add(p, 'aviso', 'incompleto', `${a.label}: sem informação na fonte`);
    }
    const key = [normModel(p.modelo_ui), normModel(p.modelo_ue), p.tensao || ''].join('|');
    if (seen.has(key)) add(p, 'erro', 'duplicado', `modelo repetido (${seen.get(key)})`); else seen.set(key, p.id);
  }
  for (const r of cat.validacoes || []) {
    if (r.tipo === 'razao') for (const p of products) {
      if (p[r.campo_a] == null || p[r.campo_b] == null) continue;
      const esperado = p[r.campo_b] * r.fator;
      if (Math.abs(p[r.campo_a] / esperado - 1) > r.tolerancia) add(p, r.nivel || 'erro', r.id, r.descricao);
    }
    if (r.tipo === 'mediana_relativa') {
      // Coerente se a razão bater com a mediana por PELO MENOS UM dos denominadores (ex.: capacidade medida ou nominal).
      const num = r.numerador || ['kwh_ano', 'idrs'];
      const dens = r.denominadores || [{ campo: r.denominador || 'btu', fator: 1 }];
      const ok = products.filter(p => num.every(c => p[c]));
      const prod = p => num.reduce((x, c) => x * p[c], 1);
      const meds = dens.map(d => median(ok.filter(p => p[d.campo]).map(p => prod(p) / (p[d.campo] * d.fator))));
      for (const p of ok) {
        const desvios = dens.map((d, i) => p[d.campo] ? prod(p) / (p[d.campo] * d.fator) / meds[i] - 1 : null).filter(x => x !== null);
        if (desvios.length && desvios.every(x => Math.abs(x) > r.tolerancia)) {
          const d = desvios.reduce((a, b) => Math.abs(a) < Math.abs(b) ? a : b);
          add(p, 'aviso', r.id, `${r.descricao}: desvio de ${(d * 100).toFixed(1)}%`);
        }
      }
    }
    if (r.tipo === 'razao_minima') for (const p of products) {
      // Valor medido abaixo do declarado. Muito abaixo (< ignora_abaixo) é erro de digitação no campo medido, que não é exibido.
      if (p[r.campo_a] == null || p[r.campo_b] == null) continue;
      const q = p[r.campo_a] / (p[r.campo_b] * r.fator);
      if (q < r.ignora_abaixo) add(p, 'aviso', r.id + '_digitacao', 'valor medido com provável erro de digitação na fonte (não exibido)');
      else if (q < r.minimo) add(p, 'erro', r.id, `${r.descricao}: medido ${(q * 100).toFixed(0)}% do declarado`);
    }
  }
  return issues;
}

// Agrupa variantes (mesmas especificações e código de modelo muito próximo).
export function groupVariants(products, cat) {
  const cfg = cat.variantes, groups = new Map();
  for (const p of products) {
    if (cfg.exige_campos.some(c => p[c] == null) || (p.fonte_tipo && p.fonte_tipo !== 'inmetro')) { groups.set(p.id, [p]); continue; }
    const k = cfg.chave.map(c => p[c]).join('|') + '|' + normModel(p.modelo_ui).slice(0, cfg.prefixo_modelo_min);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const out = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.modelo_ui.localeCompare(b.modelo_ui));
    const [main, ...rest] = g;
    main.variantes = rest.map(v => ({ id: v.id, modelo_ui: v.modelo_ui, modelo_ue: v.modelo_ue }));
    out.push(main);
  }
  if (!cfg.agrupar_sufixo) return out;
  // Segunda passada: mesmos dados oficiais e códigos que só diferem nas últimas letras (cor, acabamento, kit)
  // viram variações do mesmo produto, não modelos distintos. Conservador: prefixo comum longo.
  const n = cfg.agrupar_sufixo, comum = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
  const porChave = new Map(), final = [];
  for (const p of out) { if (cfg.exige_campos.some(c => p[c] == null) || (p.fonte_tipo && p.fonte_tipo !== 'inmetro')) { final.push(p); continue; } const k = cfg.chave.map(c => p[c]).join('|'); (porChave.get(k) || porChave.set(k, []).get(k)).push(p); }
  for (const g of porChave.values()) {
    g.sort((a, b) => normModel(a.modelo_ui).localeCompare(normModel(b.modelo_ui)));
    let atual = null;
    for (const p of g) {
      const a = atual && normModel(atual.modelo_ui), b = normModel(p.modelo_ui);
      if (atual && comum(a, b) >= Math.max(5, Math.min(a.length, b.length) - n)) { atual.variantes = [...(atual.variantes || []), { id: p.id, modelo_ui: p.modelo_ui, modelo_ue: p.modelo_ue }, ...(p.variantes || [])]; continue; }
      atual = p; final.push(p);
    }
  }
  return final;
}

export function applyIssues(products, issues) {
  const by = new Map();
  for (const i of issues) { if (!by.has(i.id)) by.set(i.id, []); by.get(i.id).push(i); }
  for (const p of products) {
    const list = by.get(p.id) || [];
    p.problemas = list.map(i => ({ nivel: i.nivel, regra: i.regra, msg: i.msg }));
    p.bloqueado = list.some(i => i.nivel === 'erro');
    p.recomendavel = !p.bloqueado && !list.some(i => i.regra === 'incompleto' || i.regra === 'consumo_coerente');
  }
  return products;
}

// Valor da métrica principal fisicamente implausível dentro do próprio grupo de comparação
// (ex.: TV de 55" declarando 1,1 kWh/mês quando a mediana do grupo é 10). Critério documentado em ops/decisoes.md (04/12/2026):
// abaixo de 30% ou acima de 300% da mediana de um grupo com pelo menos 8 valores → incoerente, fora das recomendações.
export function foraDaFaixaDoGrupo(products, cat) {
  const campo = cat.perfil?.metrica?.campo, f = cat.quality_gate?.faixa_metrica || { min: 0.3, max: 3, grupo_minimo: 8 };
  if (!campo) return 0;
  const grupos = new Map();
  for (const p of products) if (p.grupo && p[campo] != null) { if (!grupos.has(p.grupo)) grupos.set(p.grupo, []); grupos.get(p.grupo).push(p); }
  let n = 0;
  for (const ps of grupos.values()) {
    if (ps.length < f.grupo_minimo) continue;
    const med = median(ps.map(p => p[campo]));
    for (const p of ps) {
      const r = p[campo] / med;
      if (r < f.min || r > f.max) {
        p.problemas.push({ nivel: 'aviso', regra: 'consumo_coerente', msg: `${campo} = ${p[campo]} fora da faixa plausível do grupo (mediana ${med}); provável erro na fonte` });
        p.recomendavel = false; n++;
      }
    }
  }
  return n;
}

// Critérios mínimos para uma categoria ir ao ar.
export function qualityGate(products, cat, hoje = '2026-12-01') {
  const g = cat.quality_gate, fonte = cat.fontes[0];
  const rec = products.filter(p => p.recomendavel);
  const marcas = new Set(rec.map(p => p.marca));
  const idade = Math.round((Date.parse(hoje) - Date.parse(fonte.data_referencia)) / 864e5);
  // Incoerente = dado contraditório ou fora da faixa física. Incompleto = campo obrigatório vazio na fonte.
  // Os dois ficam fora das recomendações, mas são medidos separadamente (ops/decisoes.md, 03/12/2026).
  const incompletos = products.filter(p => p.problemas.some(x => x.regra === 'obrigatorio')).length;
  const inconsist = products.filter(p => p.problemas.some(x => x.regra === 'consumo_coerente' || (x.nivel === 'erro' && x.regra !== 'obrigatorio'))).length / products.length * 100;
  const completude = (1 - incompletos / products.length) * 100, minComp = g.min_completude_pct ?? 50;
  const checks = [
    { id: 'produtos', ok: rec.length >= g.min_produtos_recomendaveis, txt: `${rec.length} produtos recomendáveis (mínimo ${g.min_produtos_recomendaveis})` },
    { id: 'marcas', ok: marcas.size >= g.min_marcas, txt: `${marcas.size} marcas com dados completos (mínimo ${g.min_marcas})` },
    { id: 'verificacao', ok: !g.exige_verificacao_deterministica || fonte.metodo.startsWith('extração determinística'), txt: `Extração da fonte: ${fonte.metodo}` },
    { id: 'idade', ok: idade <= g.max_idade_fonte_dias, txt: `Fonte com ${idade} dias (máximo ${g.max_idade_fonte_dias})` },
    { id: 'inconsistencias', ok: inconsist <= g.max_inconsistencias_pct, txt: `${inconsist.toFixed(1)}% de produtos com dados incoerentes (máximo ${g.max_inconsistencias_pct}%)` },
    { id: 'completude', ok: completude >= minComp, txt: `${completude.toFixed(1)}% dos produtos com todos os dados obrigatórios (mínimo ${minComp}%)` }
  ];
  return { aprovado: checks.every(c => c.ok), checks, status: checks.every(c => c.ok) ? 'publicado' : 'previa' };
}

// Ferramenta: capacidade necessária (regra configurada na categoria).
export function btuNecessario({ area, sol, pessoas, aparelhos }, regra) {
  const porM2 = sol ? regra.btu_por_m2_sol : regra.btu_por_m2;
  return Math.round(area * porM2 + (Number(pessoas) + Number(aparelhos)) * regra.btu_por_pessoa_ou_aparelho);
}

export const custoAnual = (p, tarifa) => p.kwh_ano * tarifa;

// Recomendação: filtra por compatibilidade, ordena por consumo (interesse do consumidor),
// nunca por comissão. Preço entra quando houver integração de preços.
export function recomendar(products, cat, resp) {
  const necessario = btuNecessario(resp, cat.regra_capacidade);
  const base = products.filter(p => p.recomendavel);
  const capacidades = [...new Set(base.map(p => p.btu))].sort((a, b) => a - b);
  const alvo = capacidades.find(c => c >= necessario);
  if (!alvo) return { necessario, alvo: null, itens: [], aviso: `Nenhum modelo de parede da base atende ${necessario.toLocaleString('pt-BR')} BTU/h. Ambientes assim costumam pedir mais de um aparelho ou outro tipo de equipamento: consulte um profissional.` };
  const compat = base.filter(p => p.btu === alvo && (!resp.funcao || p.funcao === resp.funcao) && (!resp.tensao || p.tensao === resp.tensao));
  const media = compat.reduce((s, p) => s + p.kwh_ano, 0) / (compat.length || 1);
  const itens = compat.sort((a, b) => a.kwh_ano - b.kwh_ano || b.idrs - a.idrs).slice(0, 5).map((p, i) => {
    const motivos = [`Capacidade de ${p.btu.toLocaleString('pt-BR')} BTU/h, a menor que cobre os ${necessario.toLocaleString('pt-BR')} BTU/h estimados.`];
    const dif = (1 - p.kwh_ano / media) * 100;
    if (dif > 1) motivos.push(`Consome ${p.kwh_ano} kWh/ano, ${dif.toFixed(0)}% abaixo da média dos ${compat.length} modelos compatíveis.`);
    else motivos.push(`Consome ${p.kwh_ano} kWh/ano, perto da média dos ${compat.length} modelos compatíveis.`);
    if (resp.tarifa) motivos.push(`Custo estimado de energia: R$ ${custoAnual(p, resp.tarifa).toFixed(0)} por ano nas condições padronizadas do Inmetro.`);
    if (resp.funcao === 'Quente/Frio') motivos.push('Aquece e resfria, como você pediu.');
    return { posicao: i + 1, produto: p, motivos };
  });
  return { necessario, alvo, total_compativeis: compat.length, itens, aviso: null };
}

export function comparar(ps, tarifa) {
  const menor = Math.min(...ps.map(p => p.kwh_ano));
  return ps.map(p => ({
    produto: p,
    custo_ano: tarifa ? custoAnual(p, tarifa) : null,
    extra_vs_melhor_kwh: p.kwh_ano - menor,
    extra_vs_melhor_rs_10anos: tarifa ? (p.kwh_ano - menor) * tarifa * 10 : null,
  }));
}

export function buscar(products, q) {
  const t = normModel(q), words = slugify(q).split('-').filter(Boolean);
  if (!t) return [];
  return products.map(p => {
    let s = 0;
    if (normModel(p.modelo_ui).includes(t) || normModel(p.modelo_ue).includes(t)) s += 10;
    if ((p.variantes || []).some(v => normModel(v.modelo_ui).includes(t))) s += 8;
    const hay = slugify(`${p.marca} ${p.btu} btu ${p.funcao || ''} ${p.tensao || ''}v ${p.fluido || ''} ar condicionado split inverter`);
    s += words.filter(w => hay.includes(w)).length;
    return { p, s };
  }).filter(x => x.s >= Math.max(1, words.length)).sort((a, b) => b.s - a.s || a.p.kwh_ano - b.p.kwh_ano).map(x => x.p);
}

// Links de loja: buscas pelo modelo exato. Etiquetas de afiliado entram na configuração quando as contas existirem.
// ID público de associado da Amazon (programa Associados Amazon.com.br); não é senha.
export const AMAZON_TAG = 'qualevar-20';
export const LOJAS = {
  amazon: { nome: 'Amazon', url: (q, tag = AMAZON_TAG) => `https://www.amazon.com.br/s?k=${encodeURIComponent(q)}${tag ? `&tag=${tag}` : ''}` },
  mercadolivre: { nome: 'Mercado Livre', prep: 'no', url: q => `https://lista.mercadolivre.com.br/${encodeURIComponent(q.replace(/\s+/g, '-'))}` },
  magalu: { nome: 'Magalu', url: (q, loja) => loja ? `https://www.magazinevoce.com.br/${loja}/busca/${encodeURIComponent(q)}/` : `https://www.magazineluiza.com.br/busca/${encodeURIComponent(q)}/` },
};

export function scoreCategoria(c, pesos) {
  const k = Object.keys(pesos);
  return Math.round(k.reduce((s, key, i) => s + pesos[key] * c.notas[i], 0) * 100) / 100;
}
