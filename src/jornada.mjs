// Jornada de decisão: Entenda → Aprenda → Personalize → Compare → Compre.
// 1. Perguntas em linguagem do dia a dia, adaptadas às respostas anteriores (cada categoria tem as suas).
// 2. As respostas viram CRITÉRIOS técnicos explicados, cada um com importância:
//    i = indispensável (restringe), d = desejável (ordena), o = opcional (desempata), x = desligado.
// 3. Cada critério testa o produto e devolve true, false ou null (não confirmado: sem dado, nunca presumimos).
// 4. avaliar() separa: atendem a tudo, atendem aos indispensáveis, falta confirmar, alternativas próximas,
//    e, quando não há resultado, diz qual critério flexibilizar e o que se perde.
// A ordem usa só critérios e adequação ao uso. Nenhum campo de comissão, loja ou parceria entra na conta.
import { CRITERIOS_CASA, EXPLICA_CASA, JORNADAS_CASA, FOCO_CASA, gruposCasa, diferenciaisCasa, motivoCasa } from './jornadacasa.mjs';

const fmt = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const tela = p => String(p.tecnologia_fab || p.tecnologia || p.tela || '');
const temFicha = p => !!(p.fab || p.tecnologia_fab);
export const IMP = { i: 'Indispensável', d: 'Desejável', o: 'Opcional', x: 'Desligado' };

// ---------------- Critérios (o que cada um testa) ----------------
// nome: linguagem acessível · tec: correspondência técnica · testa: true | false | null (não confirmado)
// semDado: o catálogo ainda não tem esse dado para nenhum modelo (aparece explicado, mas não filtra).
export const CRITERIOS = {
  televisores: {
    tam: { nome: (a, b) => `Tela de ${a} a ${b} polegadas`, tec: (a, b) => `${a}" ≤ diagonal ≤ ${b}"`, exp: 'tamanho',
      testa: (p, a, b) => p.polegadas == null ? null : p.polegadas >= Number(a) && p.polegadas <= Number(b) },
    hz: { nome: () => 'Movimento mais nítido', tec: () => '120 Hz nativos ou mais', exp: 'hz',
      testa: p => p.taxa_nativa_hz ? p.taxa_nativa_hz >= 100 : null },
    hdmi21: { nome: () => 'Pronta para PS5 e Xbox Series', tec: () => 'HDMI 2.1 com 4K a 120 Hz', exp: 'hdmi21',
      testa: p => p.hdmi_120 ? p.hdmi_120 === 'Sim' : null },
    vrr: { nome: () => 'Jogo sem cortes na imagem', tec: () => 'VRR (taxa variável)', exp: 'vrr',
      testa: p => p.vrr ? p.vrr === 'Sim' : null },
    k4: { nome: () => 'Imagem 4K', tec: () => 'Resolução 3840 × 2160', exp: 'resolucao',
      testa: p => { const r = String(p.resolucao_fab || p.resolucao || p.resolucao_tela || ''); return r ? /4K|8K|UHD/i.test(r) : null; } },
    contraste: { nome: () => 'Tecnologia que favorece o preto', tec: () => 'OLED (luz por pixel) ou Mini LED (luz por zonas); o resultado varia por modelo', exp: 'contraste',
      testa: p => { const t = tela(p); return t ? /OLED|M(ini|icro) ?(LED|RGB)/i.test(t) : null; } },
    cor: { nome: () => 'Tecnologia que favorece a cor', tec: () => 'Pontos quânticos (QLED, QNED, Neo QLED) ou OLED; o resultado varia por modelo', exp: 'paineis',
      testa: p => { const t = tela(p); return t ? /QLED|QNED|Neo|M(ini|icro) ?(LED|RGB)|OLED/i.test(t) : null; } },
    brilho: { nome: () => 'Brilho alto medido', tec: () => '600 nits ou mais em HDR, medido de forma independente', exp: 'brilho', testa: p => p.brilho_hdr_nits ? p.brilho_hdr_nits >= 600 : null },
    reflexo: { nome: () => 'Tela que reflete pouco', tec: () => 'Tratamento antirreflexo declarado pelo fabricante', exp: 'reflexo', testa: p => p.antirreflexo ? p.antirreflexo === 'Sim' : null },
    hdr: { nome: () => 'HDR dinâmico em filmes', tec: () => 'Dolby Vision ou HDR10+', exp: 'hdr',
      testa: p => p.dolby_vision === 'Sim' || p.hdr10p === 'Sim' ? true : (p.dolby_vision || p.hdr10p) ? false : null },
    atmos: { nome: () => 'Som com Dolby Atmos', tec: () => 'Decodifica Dolby Atmos', exp: 'som',
      testa: p => p.dolby_atmos ? p.dolby_atmos === 'Sim' : null },
    marca: { nome: (...ms) => ms.length === 1 ? `Marca ${ms[0]}` : `Marcas: ${ms.join(', ')}`, tec: () => 'Fabricante', exp: 'marcas',
      testa: (p, ...ms) => ms.includes(p.marca) },
    familia: { nome: (...fs) => `Família: ${fs.map(f => FAMILIA_INFO[f]?.nome || f).join(' ou ')}`, tec: () => 'Tecnologia da tela agrupada por família', exp: 'paineis',
      testa: (p, ...fs) => { const t = p.tecnologia_fab || p.tela || p.tecnologia; return t ? fs.includes(familiaTela(t)) : null; } },
    serie: { nome: (...ss) => ss.length === 1 ? `Linha ${ss[0]}` : `Linhas ${ss.join(', ')}`, tec: () => 'Série na ficha oficial do fabricante', exp: 'marcas',
      testa: (p, ...ss) => p.fab?.serie ? ss.includes(p.fab.serie) : null },
    semmarca: { nome: (...ms) => `Sem ${ms.join(', ')}`, tec: () => 'Marcas excluídas', exp: 'marcas',
      testa: (p, ...ms) => !ms.includes(p.marca) },
    orc: { nome: v => `Até R$ ${fmt(Number(v))}`, tec: () => 'Menor preço verificado nas lojas', exp: 'orcamento',
      testa: (p, v) => p.preco_min ? p.preco_min <= Number(v) : null },
    faixa: { nome: (...ls) => `Faixa ${ls.map(l => ({ entrada: 'de entrada', intermediaria: 'intermediária', topo: 'topo de linha' }[l] || l)).join(' ou ')}`, tec: () => 'Faixa de recursos pela tecnologia da tela (referência; não é preço)', exp: 'orcamento',
      testa: (p, ...ls) => p.linha ? ls.includes(p.linha) : null },
  },
  'ar-condicionado': {
    cap: { nome: (a, b) => a === b ? `Capacidade de ${fmt(Number(a))} BTU/h` : `Capacidade de ${fmt(Number(a))} a ${fmt(Number(b))} BTU/h`, tec: (a, b) => `${fmt(Number(a))} ≤ BTU/h ≤ ${fmt(Number(b))}`, exp: 'btu',
      testa: (p, a, b) => p.btu == null ? null : p.btu >= Number(a) && p.btu <= Number(b) },
    capalvo: { nome: a => `Capacidade mais próxima do cálculo (${fmt(Number(a))} BTU/h)`, tec: a => `BTU/h = ${fmt(Number(a))}`, exp: 'btu',
      testa: (p, a) => p.btu == null ? null : p.btu === Number(a) },
    qf: { nome: () => 'Também aquece no inverno', tec: () => 'Ciclo quente e frio (bomba de calor)', exp: 'ciclo',
      testa: p => p.funcao ? p.funcao === 'Quente/Frio' : null },
    tensao: { nome: v => `Tomada de ${v} V`, tec: v => `Tensão nominal ${v} V`, exp: 'tensao',
      testa: (p, v) => p.tensao ? String(p.tensao) === String(v) : null },
    classeA: { nome: () => 'Gasta pouca energia', tec: () => 'Classe A na etiqueta do Inmetro (IDRS)', exp: 'eficiencia',
      testa: p => p.classe ? p.classe === 'A' : null },
    calor: { nome: () => 'Rende bem nos dias de 35 °C', tec: () => 'Mantém 95% ou mais da capacidade a 35 °C', exp: 'calor',
      testa: p => p.cap35_pct ? p.cap35_pct >= 95 : null },
    inverter: { nome: () => 'Compressor inverter', tec: () => 'Velocidade variável do compressor', exp: 'inverter',
      testa: p => /inverter/i.test(p.titulo || '') ? true : null },
    ruido: { nome: () => 'Funcionamento silencioso', tec: () => 'Unidade interna com 24 dB(A) ou menos na velocidade mínima', exp: 'ruido', testa: p => p.ruido_int_db ? p.ruido_int_db <= 24 : null },
    marca: { nome: (...ms) => ms.length === 1 ? `Marca ${ms[0]}` : `Marcas: ${ms.join(', ')}`, tec: () => 'Fabricante', exp: 'marcas',
      testa: (p, ...ms) => ms.includes(p.marca) },
    semmarca: { nome: (...ms) => `Sem ${ms.join(', ')}`, tec: () => 'Marcas excluídas', exp: 'marcas',
      testa: (p, ...ms) => !ms.includes(p.marca) },
    orc: { nome: v => `Até R$ ${fmt(Number(v))}`, tec: () => 'Menor preço verificado nas lojas', exp: 'orcamento',
      testa: (p, v) => p.preco_min ? p.preco_min <= Number(v) : null },
  },
};

// O que se perde ao flexibilizar cada critério (usado quando não há resultado suficiente).
const PERDA = {
  tam: 'a tela fica maior ou menor que o ideal para a sua distância', hz: 'o movimento rápido fica um pouco menos nítido', hdmi21: 'o videogame fica limitado a 60 quadros em 4K',
  semmarca: 'voltam marcas que você excluiu', vrr: 'podem aparecer cortes na imagem quando o jogo oscila', k4: 'menos definição em telas grandes', contraste: 'o preto fica acinzentado em sala escura', cor: 'cores um pouco menos intensas',
  faixa: 'aparecem modelos de outras faixas de recursos', hdr: 'filmes em HDR ficam um pouco menos ajustados cena a cena', atmos: 'o som em 3D depende de soundbar', marca: 'você passa a ver outras marcas', orc: 'o preço sobe',
  cap: 'a capacidade fica fora da faixa calculada para o cômodo', qf: 'o aparelho não aquece', tensao: 'pode exigir mudar a instalação elétrica', classeA: 'a conta de luz tende a ser maior',
  calor: 'rende um pouco menos nos dias mais quentes', inverter: '', ruido: '', brilho: '', reflexo: '',
};

// ---------------- Codificação no endereço ----------------
// k=tam.50.65.i  ·  k=marca.LG~Samsung.d  ·  k=hz.d
export const codificar = cs => cs.map(c => [c.id, ...(/marca$|^serie$/.test(c.id) ? [(c.args || []).join('~')] : (c.args || []).map(String)), c.imp].join('.'));
export function decodificar(lista) {
  return (lista || []).map(s => { const ps = String(s).split('.'); if (ps.length < 2) return null; const imp = ps.pop(); const id = ps.shift(); const args = /marca$|^serie$/.test(id) ? (ps[0] || '').split('~').filter(Boolean) : ps; return IMP[imp] ? { id, args, imp } : null; }).filter(Boolean);
}
export function descrever(cat, c) {
  const d = CRITERIOS[cat]?.[c.id]; if (!d) return null;
  return { ...c, nome: d.nome(...(c.args || [])), tec: d.tec(...(c.args || [])), exp: d.exp, semDado: !!d.semDado };
}
export const testar = (cat, c, p) => { const d = CRITERIOS[cat]?.[c.id]; return d ? d.testa(p, ...(c.args || [])) : null; };

// ---------------- Avaliação ----------------
// adq: campo de adequação ao uso (já calculado no catálogo, sem preço nem comissão) para desempate.
export function avaliar(cat, produtos, criterios, { adq = 'adequacao' } = {}) {
  const ativos = criterios.filter(c => c.imp !== 'x' && CRITERIOS[cat]?.[c.id]);
  // Critério sem nenhum dado no conjunto (ex.: preço antes da integração com lojas) não elimina ninguém.
  const semDadoAgora = c => CRITERIOS[cat][c.id].semDado || (produtos.length > 0 && produtos.every(p => testar(cat, c, p) == null));
  const ind = ativos.filter(c => c.imp === 'i' && !semDadoAgora(c));
  const des = ativos.filter(c => c.imp !== 'i');
  const linhas = produtos.map(p => {
    const r = Object.fromEntries(ativos.map(c => [c.id, testar(cat, c, p)]));
    const falhaInd = ind.filter(c => r[c.id] === false), semInd = ind.filter(c => r[c.id] == null);
    const pts = des.reduce((s, c) => s + (r[c.id] === true ? (c.imp === 'd' ? 2 : 1) : 0), 0);
    return { p, r, falhaInd, semInd, pts, desOk: des.filter(c => c.imp === 'd').every(c => r[c.id] === true) };
  });
  const ord = (a, b) => b.pts - a.pts || (Number(b.p[adq]) || 0) - (Number(a.p[adq]) || 0) || String(a.p.id).localeCompare(String(b.p.id));
  const compat = linhas.filter(l => !l.falhaInd.length && !l.semInd.length).sort(ord);
  const confirmar = linhas.filter(l => !l.falhaInd.length && l.semInd.length).sort(ord);
  const proximos = linhas.filter(l => l.falhaInd.length === 1).sort(ord);
  // Contagem por critério, sobre todos os produtos recebidos
  const contagem = Object.fromEntries(ativos.map(c => { let s = 0, n = 0; for (const l of linhas) { if (l.r[c.id] === true) s++; else if (l.r[c.id] == null) n++; } return [c.id, { sim: s, sem: n }]; }));
  // Sugestões de flexibilização: quantos modelos entram se o critério deixar de ser indispensável
  const flex = compat.length >= 3 ? [] : ind.map(c => ({ c, ganho: linhas.filter(l => l.falhaInd.length === 1 && l.falhaInd[0].id === c.id && !l.semInd.length).length, perda: PERDA[c.id] || '' })).filter(x => x.ganho > 0).sort((a, b) => b.ganho - a.ganho);
  return { compat, confirmar, proximos, contagem, flex, total: produtos.length, ativos, semDado: ativos.filter(semDadoAgora).map(c => c.id) };
}

// ---------------- Curadoria: poucos grupos antes do catálogo completo ----------------
// Cada grupo só aparece com dados que o sustentem. Grupos de preço só existem com preço verificado.
const LIN = { entrada: 0, intermediaria: 1, topo: 2 };
const comPreco = l => l.filter(x => x.p.preco_min > 0);
export function curadoria(cat, res, crits, { n = 3 } = {}) {
  let base = res.compat.length ? res.compat : res.confirmar;
  if (!base.length) return [];
  // TV: a seleção usa modelos com ficha do fabricante confirmada, quando houver o bastante; os demais seguem no catálogo completo.
  if (cat === 'televisores') { const cf = base.filter(l => l.p.fab); if (cf.length >= 3) base = cf; }
  const G = [], usados = new Set();
  const grupo = (id, titulo, explica, lista, { distintos = true } = {}) => {
    let itens = distintos ? lista.filter(l => !usados.has(l.p.id)) : lista;
    if (itens.length < 2 && distintos) itens = lista;
    // Variedade: evita dois modelos quase iguais (mesma marca, família de tela e classe de taxa nativa) no mesmo grupo
    const chave = l => cat === 'televisores' ? [l.p.marca, String(l.p.tela || '').split(' ')[0], (l.p.taxa_nativa_hz || 60) >= 100].join('|') : l.p.marca, vistos = new Set(), out = [];
    for (const l of itens) { if (vistos.has(chave(l))) continue; vistos.add(chave(l)); out.push(l); if (out.length === n) break; }
    for (const l of itens) { if (out.length >= n) break; if (!out.includes(l)) out.push(l); }
    itens = out; if (itens.length < 2) return;
    itens.forEach(l => usados.add(l.p.id));
    let nota = null;
    if (cat === 'televisores') { const fams = [...new Set(itens.map(l => familiaTela(String(l.p.tela || l.p.tecnologia_fab || ''))))]; const f = focoDe(cat, crits);
      nota = { tecnologias: fams.length > 1 ? fams.map(k => ({ nome: FAMILIA_INFO[k].nome, texto: PRATICA[k][USO_DO_FOCO(f)] })) : [], limite: LIMITE_DADOS_TV }; }
    G.push({ id, titulo, explica, itens, nota });
  };
  const ord = (k, dir = 1) => (a, b) => (a.p[k] == null) - (b.p[k] == null) || dir * ((a.p[k] ?? 0) - (b.p[k] ?? 0));
  // Com orçamento indicado e sem preço verificado, os mais adequados vêm do nível de recursos compatível com ele
  const fx = crits.find(c => c.id === 'faixa' && c.imp !== 'x'), dentro = fx ? base.filter(l => l.r.faixa === true) : base;
  grupo('adequados', 'Mais adequados ao que você pediu', fx && dentro.length >= 3 ? 'Atendem a mais características desejáveis, no nível de recursos que costuma caber no seu orçamento.' : 'Atendem a mais características desejáveis e combinam melhor com o seu uso.', dentro.length >= 3 ? dentro : base);
  const prefs = crits.find(c => c.id === 'marca' && c.imp === 'd');
  if (prefs) grupo('marcas', `Das marcas que você prefere`, `Os mais adequados entre ${prefs.args.join(', ')}.`, base.filter(l => prefs.args.includes(l.p.marca)));
  const cp = comPreco(base);
  if (cp.length >= 6) {
    grupo('preco', 'Menor preço verificado', 'Atendem aos requisitos indispensáveis com o menor preço informado pelas lojas parceiras.', [...cp].sort(ord('preco_min')));
    const ref = [...cp].sort((a, b) => b.pts - a.pts || a.p.preco_min - b.p.preco_min);
    const top = cp[0]; const mais = cp.filter(l => l.p.preco_min > top.p.preco_min && l.p.preco_min <= top.p.preco_min * 1.15 && l.pts > top.pts);
    if (mais.length) grupo('pouco_mais', 'Mais completos por pouco a mais', 'Até 15% acima do preço da primeira opção, com mais características que você pediu.', mais);
    grupo('equilibrio', 'Melhor equilíbrio entre recursos e preço', 'Mais características desejáveis por real gasto, entre os com preço verificado.', [...cp].sort((a, b) => (b.pts + 1) / b.p.preco_min - (a.pts + 1) / a.p.preco_min).filter(l => l.pts >= (ref[0]?.pts || 0) - 2));
  }
  if (cat === 'televisores') {
    const comLinha = base.filter(l => l.p.linha && l.desOk);
    const menor = Math.min(...comLinha.map(l => LIN[l.p.linha]));
    if (comLinha.length && menor < 2) grupo('essencial', 'Atendem ao seu perfil sem recursos de sobra', 'Cumprem o que você pediu com o nível de recursos mais simples entre os compatíveis. Nível de recursos não é preço.', comLinha.filter(l => LIN[l.p.linha] === menor));
    const consumo = base.filter(l => l.p.kwh_mes > 0 && l.p.polegadas);
    if (consumo.length >= 5) grupo('energia', 'Menor consumo de energia', 'Menor consumo declarado ao Inmetro, em kWh por mês, entre os compatíveis.', [...consumo].sort(ord('kwh_mes')));
    const rec = base.filter(l => l.p.recursos != null);
    const enxuto = crits.some(c => c.id === 'faixa' && c.imp !== 'x');
    if (rec.length >= 5 && !enxuto) grupo('completos', 'Mais recursos confirmados na ficha', 'Mais recursos de imagem, jogos e conexões declarados pelo fabricante. Mais recursos não significa melhor para todo uso.', [...rec].sort(ord('recursos', -1)));
  }
  if (CRITERIOS_CASA[cat]) gruposCasa(cat, base, grupo, crits);
  if (cat === 'ar-condicionado') {
    const qf = crits.some(c => c.id === 'qf' && c.imp !== 'x');
    if (!qf) grupo('essencial', 'Só frio, sem pagar pelo aquecimento', 'Você não pediu aquecimento: estes resfriam e costumam custar menos que os quente e frio.', base.filter(l => l.p.funcao === 'Frio'));
    const e = base.filter(l => l.p.kwh_ano > 0);
    if (e.length >= 5) grupo('energia', 'Menor consumo de energia', 'Menor consumo anual na etiqueta do Inmetro, entre os compatíveis.', [...e].sort(ord('kwh_ano')));
    const c35 = base.filter(l => l.p.cap35_pct > 0);
    if (c35.length >= 5) grupo('conforto', 'Mais folga nos dias muito quentes', 'Mantêm mais capacidade a 35 °C, segundo os dados do Inmetro.', [...c35].sort(ord('cap35_pct', -1)));
  }
  return G;
}

// ---------------- Diferenciais: o que separa um modelo dos outros compatíveis ----------------
// Mostra só o que varia no grupo. O que todos atendem vira um resumo.
const pctl = (vs, v) => { const s = vs.filter(x => x != null).sort((a, b) => a - b); if (s.length < 5 || v == null) return null; return s.filter(x => x < v).length / (s.length - 1); };
// Foco do perfil: quais características importam mais, na ordem dos critérios (indispensáveis primeiro).
const FOCO = {
  televisores: { hz: ['hz', 'brilho', 'reflexo'], hdmi21: ['hdmi21'], vrr: ['vrr'], contraste: ['tela', 'hdr'], cor: ['tela'], hdr: ['hdr'], brilho: ['brilho'], reflexo: ['reflexo'], atmos: ['som'], k4: ['res'], tam: ['polegadas'], faixa: ['preco', 'consumo'], orc: ['preco'], marca: ['marca'] },
  'ar-condicionado': { cap: ['btu'], classeA: ['consumo', 'classe'], calor: ['cap35'], ruido: ['ruido'], qf: ['funcao'], orc: ['preco'], marca: ['marca'] },
};
Object.assign(FOCO, FOCO_CASA);
export function focoDe(cat, crits = []) {
  const ord = { i: 0, d: 1, o: 2 }, f = [];
  for (const c of [...crits].filter(c => c.imp !== 'x').sort((a, b) => ord[a.imp] - ord[b.imp])) for (const k of FOCO[cat]?.[c.id] || []) if (!f.includes(k)) f.push(k);
  return f;
}
export function diferenciais(cat, p, grupo, vis = grupo, foco = []) {
  // grupo: todos os compatíveis (para percentis); vis: os modelos mostrados juntos (para saber o que varia entre eles);
  // foco: o que importa para o perfil, em ordem. O que é secundário para o perfil vai para o fim.
  const D = [], L = [], col = k => grupo.map(q => q[k]);
  const variam = k => new Set(vis.map(q => q[k]).filter(v => v != null && v !== '')).size > 1;
  const d = (k, t) => D.push({ k, t }), l = (k, t) => L.push({ k, t });
  if (cat === 'televisores') {
    const t = String(p.tecnologia_fab || p.tecnologia || p.tela || '');
    if (t && variam('tela')) d('tela', `Tela ${t}`);
    if (p.polegadas && variam('polegadas')) d('polegadas', `${p.polegadas} polegadas`);
    if (variam('taxa_nativa_hz') && p.taxa_nativa_hz >= 100) d('hz', `${p.taxa_nativa_hz} Hz nativos`);
    if (p.hdmi_120 === 'Sim' && vis.some(q => q.hdmi_120 !== 'Sim')) d('hdmi21', 'HDMI 2.1 com 4K a 120 Hz');
    if (p.vrr === 'Sim' && vis.some(q => q.vrr !== 'Sim')) d('vrr', 'VRR para jogos');
    if ((p.dolby_vision === 'Sim' || p.hdr10p === 'Sim') && vis.some(q => q.dolby_vision !== 'Sim' && q.hdr10p !== 'Sim')) d('hdr', p.dolby_vision === 'Sim' ? 'Dolby Vision' : 'HDR10+');
    if (p.dolby_atmos === 'Sim' && vis.some(q => q.dolby_atmos !== 'Sim')) d('som', 'Dolby Atmos');
    if (p.brilho_hdr_nits) { const b = pctl(col('brilho_hdr_nits'), p.brilho_hdr_nits); if (b != null && b >= 0.75) d('brilho', `Brilho medido alto: ${fmt(p.brilho_hdr_nits)} nits`); else if (b != null && b <= 0.25) l('brilho', `Brilho medido baixo: ${fmt(p.brilho_hdr_nits)} nits`); }
    if (p.antirreflexo === 'Sim' && vis.some(q => q.antirreflexo !== 'Sim')) d('reflexo', 'Tratamento antirreflexo');
    const k = pctl(col('kwh_mes'), p.kwh_mes); if (k != null && k <= 0.25) d('consumo', `Consumo baixo: ${String(p.kwh_mes).replace('.', ',')} kWh/mês`); else if (k != null && k >= 0.75) l('consumo', `Consumo alto: ${String(p.kwh_mes).replace('.', ',')} kWh/mês`);
    if (!p.fab) l('ficha', 'Sem ficha do fabricante: recursos não confirmados');
  }
  if (cat === 'ar-condicionado') {
    if (variam('funcao')) d('funcao', p.funcao === 'Quente/Frio' ? 'Quente e frio' : 'Só frio');
    if (variam('btu')) d('btu', `${fmt(p.btu)} BTU/h`);
    const k = pctl(col('kwh_ano'), p.kwh_ano); if (k != null && k <= 0.25) d('consumo', `Consumo baixo: ${fmt(p.kwh_ano)} kWh/ano`); else if (k != null && k >= 0.75) l('consumo', `Consumo alto: ${fmt(p.kwh_ano)} kWh/ano`);
    const c = pctl(col('cap35_pct'), p.cap35_pct); if (c != null && c >= 0.75) d('cap35', `Mantém ${p.cap35_pct}% da capacidade a 35 °C`); else if (c != null && c <= 0.25) l('cap35', `Perde mais capacidade a 35 °C (${p.cap35_pct}%)`);
    if (p.ruido_int_db) { const r = pctl(col('ruido_int_db'), p.ruido_int_db); if (r != null && r <= 0.25) d('ruido', `Silencioso: ${p.ruido_int_db} dB(A)`); else if (r != null && r >= 0.75) l('ruido', `Mais ruidoso: ${p.ruido_int_db} dB(A)`); }
    if (p.classe && p.classe !== 'A' && variam('classe')) l('classe', `Classe ${p.classe} no Inmetro`);
  }
  if (CRITERIOS_CASA[cat]) diferenciaisCasa(cat, p, d, l, variam, pctl, col);
  if (p.preco_min) { const q = pctl(col('preco_min'), p.preco_min); if (q != null && q <= 0.25) d('preco', 'Entre os menores preços verificados'); else if (q != null && q >= 0.75) l('preco', 'Entre os preços mais altos do grupo'); }
  const peso = x => { const i = foco.indexOf(x.k); return i < 0 ? 99 : i; };
  // Com perfil definido, recursos fora do foco só aparecem se forem gerais (tela, tamanho, consumo, preço, ficha)
  const geral = new Set(['tela', 'polegadas', 'consumo', 'preco', 'ficha', 'btu', 'funcao', 'cap35', 'classe']);
  const filtra = arr => foco.length ? arr.filter(x => foco.includes(x.k) || geral.has(x.k)) : arr;
  const D2 = filtra(D).sort((a, b) => peso(a) - peso(b)), L2 = filtra(L).sort((a, b) => peso(a) - peso(b));
  return { dif: D2.slice(0, 3).map(x => x.t), lim: L2.slice(0, 2).map(x => x.t) };
}

// Por que considerar cada alternativa de um grupo, em relação à primeira (a mais indicada do grupo).
export function motivoNoGrupo(cat, l, itens, foco = []) {
  const i = itens.indexOf(l), p = l.p, a = itens[0]?.p;
  if (i <= 0 || !a) return null;
  const M = [], pct = (x, y) => Math.round((1 - x / y) * 100);
  if (p.preco_min && a.preco_min && p.preco_min < a.preco_min * 0.9) M.push(['preco', `Custa ${pct(p.preco_min, a.preco_min)}% menos que a primeira opção`]);
  if (cat === 'televisores') {
    if (p.kwh_mes && a.kwh_mes && p.kwh_mes < a.kwh_mes * 0.85) M.push(['consumo', `Consome ${pct(p.kwh_mes, a.kwh_mes)}% menos energia`]);
    if ((p.taxa_nativa_hz || 0) > (a.taxa_nativa_hz || 0)) M.push(['hz', `${p.taxa_nativa_hz} Hz nativos, contra ${a.taxa_nativa_hz || 60} Hz`]);
    const tp = String(p.tela || ''), ta = String(a.tela || '');
    if (tp && ta && familiaTela(tp) !== familiaTela(ta)) M.push(['tela', `Tela ${tp}: ${praticaTela(tp, foco)}`]);
    if (p.polegadas && a.polegadas && p.polegadas !== a.polegadas) M.push(['polegadas', `${p.polegadas > a.polegadas ? 'Tela maior' : 'Tela menor'}: ${p.polegadas}"`]);
  }
  if (cat === 'ar-condicionado') {
    if (p.kwh_ano && a.kwh_ano && p.kwh_ano < a.kwh_ano * 0.95) M.push(['consumo', `Consome ${pct(p.kwh_ano, a.kwh_ano)}% menos energia`]);
    if (p.cap35_pct && a.cap35_pct && p.cap35_pct > a.cap35_pct + 2) M.push(['cap35', `Rende mais no calor: ${p.cap35_pct}% a 35 °C`]);
    if (p.funcao !== a.funcao) M.push(['funcao', p.funcao === 'Quente/Frio' ? 'Também aquece' : 'Só frio, sem pagar pelo aquecimento']);
  }
  if (CRITERIOS_CASA[cat]) motivoCasa(cat, p, a, M);
  if (p.marca !== a.marca) M.push(['marca', `Alternativa da ${p.marca} com o mesmo atendimento ao seu perfil`]);
  const peso = k => { const j = foco.indexOf(k); return j < 0 ? 50 : j; };
  M.sort((x, y) => peso(x[0]) - peso(y[0]));
  return M[0]?.[1] || null;
}

// O que muda ao pagar mais (só com preço verificado nos dois): diferença de preço e características a mais,
// separando as que importam para o perfil das que não importam.
export function pagarMais(cat, barato, caro, crits = []) {
  if (!(barato?.preco_min > 0 && caro?.preco_min > 0) || caro.preco_min <= barato.preco_min) return null;
  const foco = focoDe(cat, crits), ganhos = [];
  const add = (k, t) => ganhos.push({ t, relevante: foco.includes(k) });
  if (cat === 'televisores') {
    if ((caro.taxa_nativa_hz || 0) > (barato.taxa_nativa_hz || 0)) add('hz', `${caro.taxa_nativa_hz} Hz nativos (contra ${barato.taxa_nativa_hz || 60})`);
    if (caro.hdmi_120 === 'Sim' && barato.hdmi_120 !== 'Sim') add('hdmi21', 'HDMI 2.1 com 4K a 120 Hz');
    if (/OLED|M(ini|icro)/i.test(caro.tela || '') && !/OLED|M(ini|icro)/i.test(barato.tela || '')) add('tela', `Tela ${caro.tela}, que favorece o contraste`);
    if ((caro.dolby_vision === 'Sim' || caro.hdr10p === 'Sim') && barato.dolby_vision !== 'Sim' && barato.hdr10p !== 'Sim') add('hdr', 'HDR dinâmico (Dolby Vision ou HDR10+)');
    if ((caro.polegadas || 0) > (barato.polegadas || 0)) add('polegadas', `Tela maior: ${caro.polegadas}"`);
  }
  if (cat === 'ar-condicionado') {
    if (caro.kwh_ano < barato.kwh_ano) add('consumo', `Consome ${fmt(barato.kwh_ano - caro.kwh_ano)} kWh a menos por ano`);
    if ((caro.cap35_pct || 0) > (barato.cap35_pct || 0) + 2) add('cap35', `Rende mais a 35 °C (${caro.cap35_pct}%)`);
    if (caro.funcao === 'Quente/Frio' && barato.funcao !== 'Quente/Frio') add('funcao', 'Também aquece');
  }
  const dif = caro.preco_min - barato.preco_min;
  return { dif, pct: Math.round(dif / barato.preco_min * 100), ganhos, relevantes: ganhos.filter(g => g.relevante).length };
}

// ---------------- O que cada tecnologia de tela significa na prática, por necessidade ----------------
// Tecnologia indica tendência, não desempenho medido: cada texto deixa isso claro.
const USO_DO_FOCO = f => f.includes('contraste') || f.includes('tela') && f.includes('hdr') ? 'filmes' : f.includes('brilho') || f.includes('reflexo') ? 'claro' : f.includes('hdmi21') ? 'games' : f.includes('hz') ? 'esportes' : 'geral';
const PRATICA = {
  oled: { filmes: 'cada pixel apaga sozinho: preto total e nenhum halo em cenas escuras. Faz mais sentido para quem assiste à noite com pouca luz.', claro: 'em geral brilha menos que as Mini LED mais fortes e pode refletir mais; faz sentido se a luz da sala for controlável.', esportes: 'movimento muito nítido, porque o pixel muda quase instantaneamente; em sala muito clara, o brilho pode ser o limite.', games: 'resposta quase instantânea e baixo atraso; evite imagens fixas por muitas horas, porque podem marcar a tela.', geral: 'preto total e contraste máximo; brilha menos que as Mini LED mais fortes.' },
  zonas: { filmes: 'o preto é controlado por zonas: bom, mas pode surgir halo em volta de objetos claros em cenas escuras. Costuma brilhar mais que OLED, o que ajuda no HDR.', claro: 'tende a brilhar mais que OLED, o que ajuda a vencer o reflexo da sala clara.', esportes: 'brilho alto ajuda em jogos de dia; a nitidez do movimento depende do processamento de cada modelo.', games: 'brilho alto em HDR; o atraso depende do modo jogo de cada modelo.', geral: 'controle de luz por zonas: contraste melhor que LED comum e brilho que costuma ser alto, conforme o número de zonas.' },
  cor: { filmes: 'cores mais saturadas que LED comum, mas sem controle de luz por zonas: o preto fica acinzentado no escuro.', claro: 'cores que se mantêm vivas com luz ambiente; o brilho varia por modelo.', esportes: 'cores vivas em gramados e uniformes; o movimento depende da taxa nativa e do processamento.', games: 'cores vivas; para 120 quadros, o que importa é a taxa nativa e o HDMI 2.1.', geral: 'meio-termo entre LED comum e Mini LED: cores melhores, preto comum.' },
  led: { filmes: 'contraste mais limitado: em sala escura o preto fica acinzentado.', claro: 'brilho geralmente modesto; atende salas com luz moderada.', esportes: 'atende bem futebol na TV aberta; para movimento mais nítido, procure 120 Hz.', games: 'atende consoles a 60 quadros.', geral: 'tecnologia mais simples, que atende TV aberta e uso do dia a dia.' },
};
export const praticaTela = (tela, foco = []) => { const f = familiaTela(String(tela || '')); return tela ? `${PRATICA[f][USO_DO_FOCO(foco)]}${/RGB/i.test(tela) ? ' Mini RGB e Micro RGB usam LEDs coloridos atrás da tela; é tecnologia recente, com poucos testes independentes.' : ''}` : null; };
export const LIMITE_DADOS_TV = 'Ainda não temos medições independentes de brilho, contraste e processamento destes modelos: a diferença real de imagem entre eles não está confirmada.';

// Famílias comerciais por fabricante (nomes de mercado) → família técnica. Posicionamento tecnológico, não preço nem qualidade medida.
export const FAMILIAS_MARCA = {
  Samsung: { led: 'Crystal UHD', cor: 'QLED', zonas: 'Neo QLED (Mini LED) e Micro RGB', oled: 'OLED' },
  LG: { led: 'UHD', cor: 'NanoCell e QNED', zonas: 'QNED Mini LED e Mini RGB', oled: 'OLED' },
  TCL: { led: 'LED', cor: 'QLED', zonas: 'QD-Mini LED', oled: 'OLED' },
  Hisense: { led: 'UHD', cor: 'QLED', zonas: 'Mini LED', oled: 'OLED' },
};
export const FAMILIA_INFO = {
  led: { nome: 'LED', nivel: 'Entrada', tec: 'Tela LCD com iluminação simples.', para: 'TV aberta, notícias e uso do dia a dia.' },
  cor: { nome: 'Pontos quânticos (QLED e similares)', nivel: 'Intermediária', tec: 'LCD com camada de cor para cores mais saturadas.', para: 'Uso geral e salas claras, com cores mais vivas.' },
  zonas: { nome: 'Mini LED e RGB', nivel: 'Topo', tec: 'LCD com muitos LEDs pequenos em zonas que acendem e apagam.', para: 'Salas claras, HDR e uso misto com filmes.' },
  oled: { nome: 'OLED', nivel: 'Topo', tec: 'Cada pixel acende e apaga sozinho, sem luz de fundo.', para: 'Filmes e séries em sala escura.' },
};
export function familiasTV(produtos) {
  const M = new Map();
  for (const p of produtos) { const t = p.tecnologia_fab || p.tela || p.tecnologia; if (!t || !p.marca) continue; const f = familiaTela(t), k = p.marca + '|' + f; const x = M.get(k) || M.set(k, { marca: p.marca, fam: f, n: 0, comFicha: 0, hz120: 0, tamanhos: new Set() }).get(k); x.n++; if (p.fab) x.comFicha++; if (p.taxa_nativa_hz >= 100) x.hz120++; if (p.polegadas) x.tamanhos.add(p.polegadas); }
  const ord = { led: 0, cor: 1, zonas: 2, oled: 3 };
  return [...M.values()].map(x => ({ ...FAMILIA_INFO[x.fam], ...x, nome: FAMILIAS_MARCA[x.marca]?.[x.fam] || FAMILIA_INFO[x.fam].nome, nome_tec: FAMILIA_INFO[x.fam].nome, tamanhos: [...x.tamanhos].sort((a, b) => a - b) })).sort((a, b) => a.marca.localeCompare(b.marca) || ord[a.fam] - ord[b.fam]);
}

// ---------------- Linhas de TV por fabricante ----------------
const familiaTela = t => /OLED/i.test(t) ? 'oled' : /M(ini|icro) ?(LED|RGB)/i.test(t) ? 'zonas' : /QLED|QNED|Nano|Neo/i.test(t) ? 'cor' : 'led';
// Só com dados das fichas oficiais. Nível = classificação do Qual Levar pela tecnologia (não é preço nem qualidade medida).
export function linhasTV(produtos) {
  const L = new Map();
  for (const p of produtos) if (p.fab?.serie && p.marca) { const k = p.marca + '|' + p.fab.serie; (L.get(k) || L.set(k, []).get(k)).push(p); }
  const out = [...L.entries()].map(([k, ps]) => {
    const p0 = ps[0], tela = String(p0.tecnologia_fab || p0.tela || ''), hz = Math.max(...ps.map(p => p.taxa_nativa_hz || 0)) || null;
    const tem = c => ps.some(p => p[c] === 'Sim'), precos = ps.map(p => p.preco_min).filter(Boolean);
    const para = [], ben = [], lim = [];
    if (/OLED/i.test(tela)) { para.push('Filmes e séries em sala escura'); ben.push('Preto total e contraste máximo, pixel a pixel'); lim.push('Em geral brilha menos que as Mini LED mais fortes em sala muito clara'); }
    else if (/M(ini|icro) ?(LED|RGB)/i.test(tela)) { para.push('Sala clara e uso misto com filmes'); ben.push('Controle de luz por zonas, que favorece o contraste'); lim.push('O resultado depende do número de zonas e do controle, que variam por modelo'); }
    else if (/QLED|QNED|Nano|Neo/i.test(tela)) { para.push('Uso geral com cores mais vivas'); ben.push('Camada de cor (pontos quânticos ou similar) para cores mais saturadas'); lim.push('Preto menos profundo que OLED e Mini LED'); }
    else if (tela) { para.push('TV aberta, notícias e uso simples'); ben.push('Tecnologia mais simples, que costuma custar menos'); lim.push('Contraste e cores mais limitados'); }
    if (hz >= 120 && tem('hdmi_120')) { para.push('Videogame atual e esportes'); ben.push(`${hz} Hz nativos e HDMI 2.1`); }
    else if (hz && hz < 100) lim.push('60 Hz nativos: menos fluidez em jogos e esportes');
    if (tem('dolby_vision') || tem('hdr10p')) ben.push(tem('dolby_vision') ? 'Dolby Vision' : 'HDR10+');
    return { marca: p0.marca, serie: p0.fab.serie, nivel: p0.linha || null, tela, hz, hdmi21: tem('hdmi_120'), hdr: tem('dolby_vision') ? 'Dolby Vision' : tem('hdr10p') ? 'HDR10+' : null,
      tamanhos: [...new Set(ps.map(p => p.polegadas).filter(Boolean))].sort((a, b) => a - b), n: ps.length, para, ben, lim, preco: precos.length ? [Math.min(...precos), Math.max(...precos)] : null };
  });
  const ord = { entrada: 0, intermediaria: 1, topo: 2 };
  // O que muda em relação à linha imediatamente abaixo, na mesma marca
  for (const x of out) {
    const abaixo = out.filter(y => y.marca === x.marca && y !== x && (ord[y.nivel] ?? 1) <= (ord[x.nivel] ?? 1) && (y.hz || 0) <= (x.hz || 0) && !(y.nivel === x.nivel && y.tela === x.tela && y.hz === x.hz)).sort((a, b) => (ord[b.nivel] ?? 1) - (ord[a.nivel] ?? 1) || (b.hz || 0) - (a.hz || 0))[0];
    if (abaixo) { const g = []; if (x.tela && x.tela !== abaixo.tela) g.push(`tela ${x.tela} em vez de ${abaixo.tela}`); if ((x.hz || 0) > (abaixo.hz || 0)) g.push(`${x.hz} Hz nativos em vez de ${abaixo.hz || 60}`); if (x.hdmi21 && !abaixo.hdmi21) g.push('HDMI 2.1'); if (x.hdr && !abaixo.hdr) g.push(x.hdr); x.acima = g.length ? { de: abaixo.serie, ganhos: g } : null; }
    x.equivalentes = out.filter(y => y.marca !== x.marca && y.nivel === x.nivel && familiaTela(y.tela) === familiaTela(x.tela) && ((y.hz || 60) >= 100) === ((x.hz || 60) >= 100)).sort((a, b) => b.n - a.n).slice(0, 3).map(y => `${y.marca} ${y.serie}`);
  }
  return out.sort((a, b) => a.marca.localeCompare(b.marca) || (ord[a.nivel] ?? 1) - (ord[b.nivel] ?? 1) || (a.hz || 0) - (b.hz || 0));
}

// ---------------- Explicações em três níveis ----------------
// n1: resumo prático · n2: entenda a tecnologia · n3: aprofundamento, limitações e fontes
// Os textos não afirmam características de modelos: dizem o que olhar e como confirmar na ficha.
export const EXPLICA = {
  televisores: {
    tamanho: { t: 'Tamanho da tela: distância, conforto e imersão',
      n1: 'O tamanho certo depende da distância até o sofá e do quanto você quer que a tela ocupe a sua visão. Não existe um único tamanho correto: há uma faixa confortável e uma faixa mais imersiva.',
      n2: '<p><b>Como calculamos:</b> pelo ângulo que a tela ocupa no seu campo de visão. Cerca de 30° é a referência mais citada para uso geral (atribuída à SMPTE); a THX indica até 40° para uma experiência de cinema. Separamos três preferências: <b>conforto</b> (25° a 30°), <b>equilíbrio</b> (30° a 36°) e <b>imersão</b> (36° a 40°).</p><p>Exemplo a 2,5 m: conforto, de 49" a 61"; equilíbrio, de 60" a 74"; imersão, de 73" a 82".</p><p><b>Resolução:</b> em 4K, dá para sentar mais perto sem perceber os pontos da imagem. Em Full HD ou com muita TV aberta, as faixas menores costumam ser mais agradáveis.</p>',
      n3: '<p><b>Limitações:</b> o cálculo não considera a largura do móvel, a parede disponível nem a altura da TV. Uma TV de 65" tem cerca de 1,45 m de largura; uma de 55", cerca de 1,23 m. Telas muito grandes para a distância cansam em uso longo, principalmente com movimento rápido.</p><p><b>Fontes:</b> referências de ângulo de visão da SMPTE (cerca de 30°) e da THX (até cerca de 40°), resumidas em <a href="https://en.wikipedia.org/wiki/Optimum_HDTV_viewing_distance" rel="noopener">Optimum HDTV viewing distance</a>. A diagonal vem do nome do modelo (55 em QN55…).</p>' },
    hz: { t: 'Taxa de atualização nativa (60, 120 e 144 Hz)',
      n1: 'É quantas vezes por segundo a tela troca a imagem. Com 120 Hz nativos, bolas, carros e jogadores em movimento rápido ficam mais definidos. Para futebol ajuda, mas não faz milagre: o ganho maior aparece em videogames.',
      n2: '<p><b>Como funciona:</b> uma tela de 60 Hz mostra até 60 imagens por segundo; uma de 120 Hz, até 120. Transmissões de futebol chegam a até 60 quadros por segundo. Por isso, nos esportes, os 120 Hz ajudam sobretudo quando a TV cria quadros intermediários (interpolação de movimento) ou usa inserção de quadro preto, reduzindo o rastro em panorâmicas rápidas.</p><p><b>Atenção ao marketing:</b> nomes como "Motion Rate", "Motion Xcelerator", "TruMotion", "Clear Motion" ou números como "240" muitas vezes somam processamento ao painel e não indicam a taxa nativa. Uma TV anunciada com "Motion Rate 120" pode ter painel de 60 Hz.</p><p><b>Videogames:</b> PS5, Xbox Series X e Xbox Series S oferecem 120 quadros só em alguns jogos, geralmente com resolução ou detalhes reduzidos. Switch, PS4 e Xbox One ficam em até 60. Por isso, 120 Hz e HDMI 2.1 só são indispensáveis para quem quer essa fluidez; para quem joga casualmente, são um bônus.</p><p><b>144 Hz e 165 Hz:</b> só fazem diferença para computador ou console ligado a jogos que passam de 120 quadros. Para TV e futebol, não justificam pagar mais.</p>',
      n3: '<p><b>Tempo de resposta:</b> é quanto o pixel demora para mudar de cor. OLED troca quase instantaneamente; telas LCD (LED, QLED, Mini LED) são mais lentas e podem deixar leve rastro. Fabricantes raramente informam esse número para TVs, e ele não consta do nosso catálogo.</p><p><b>Processamento de movimento:</b> a interpolação suaviza o movimento, mas pode gerar o "efeito novela" em filmes e pequenos erros na bola. Vale ativar em esportes e desativar em filmes.</p><p><b>Como conferir:</b> procure "taxa de atualização nativa" ou "refresh rate nativo" na ficha oficial. Usamos apenas a taxa nativa declarada pelo fabricante; quando a ficha não informa, mostramos "não confirmado".</p>' },
    hdmi21: { t: 'HDMI 2.1 e 4K a 120 Hz',
      n1: 'PS5 e Xbox Series X rodam alguns jogos a 120 quadros por segundo em 4K. Para isso, a TV precisa de uma entrada HDMI 2.1 com 4K a 120 Hz e painel de 120 Hz nativos.',
      n2: '<p>O HDMI 2.1 aumenta a banda da conexão (até 48 Gbit/s) e traz recursos de jogo como VRR e ALLM. Nem toda porta de uma TV é 2.1: muitas têm só uma ou duas.</p><p>Sem HDMI 2.1, o console funciona normalmente, mas fica limitado a 60 quadros em 4K.</p>',
      n3: '<p><b>Marketing:</b> "compatível com HDMI 2.1" às vezes significa apenas um recurso do padrão (como eARC), sem 4K a 120 Hz. O que importa é a ficha dizer "4K 120 Hz" na entrada HDMI.</p><p><b>Como conferir:</b> na ficha oficial, procure "HDMI 2.1", "4K 120 Hz" ou "HFR" por porta.</p>' },
    vrr: { t: 'VRR (taxa de atualização variável)',
      n1: 'Faz a TV acompanhar o ritmo do jogo, evitando cortes horizontais na imagem quando o console oscila de quadros.',
      n2: '<p>Os padrões mais comuns são HDMI Forum VRR, AMD FreeSync e NVIDIA G-Sync Compatible. Para consoles, o HDMI Forum VRR é o que importa.</p>',
      n3: '<p>VRR não melhora filmes nem TV aberta. Confira na ficha oficial se o recurso aparece como "VRR" ou "taxa de atualização variável".</p>' },
    resolucao: { t: 'Resolução: Full HD, 4K e 8K',
      n1: 'Acima de 43 polegadas, 4K é o padrão e vale ter. 8K ainda tem pouquíssimo conteúdo e não justifica o preço para a maioria.',
      n2: '<p>4K tem quatro vezes mais pontos que Full HD. A diferença aparece em telas grandes, a distâncias normais, e em conteúdo 4K de streaming. Na TV aberta, que chega em até 1080i, quem trabalha é o processador da TV, que amplia a imagem (upscaling).</p>',
      n3: '<p><b>Processamento de imagens de baixa resolução:</b> a qualidade do upscaling varia entre processadores e não é medida por números da ficha. Avaliações independentes são o melhor indicador; ainda não as incorporamos ao catálogo.</p>' },
    contraste: { t: 'Contraste e preto: tecnologia, implementação e desempenho',
      n1: 'Em sala escura, o preto faz muita diferença. OLED e Mini LED são tecnologias que favorecem o preto, mas não garantem bom resultado: depende de como cada modelo foi feito e do que foi medido.',
      n2: '<p><b>Três coisas diferentes:</b> a <b>tecnologia</b> (OLED, Mini LED, LED), a <b>implementação</b> (quantas zonas de luz, que painel, que processador) e o <b>desempenho verificado</b> (contraste e brilho medidos em teste). A sigla diz só a primeira.</p><p><b>OLED:</b> cada pixel acende sozinho e pode apagar por completo, por isso o preto é total. Em geral brilha menos que as Mini LED mais fortes.</p><p><b>Mini LED:</b> tela LCD com muitos LEDs pequenos atrás, divididos em zonas. Com poucas zonas ou controle ruim, aparecem halos em volta de objetos claros.</p><p><b>LED comum:</b> o tipo de painel pesa. Painéis VA costumam ter mais contraste que IPS; IPS tem ângulo de visão melhor.</p>',
      n3: '<p>Usamos a tecnologia apenas como indício e deixamos isso claro nos resultados. Ainda não temos medições independentes de contraste e brilho no catálogo; quando tivermos, elas passam a valer mais que a sigla.</p><p><b>Como conferir:</b> na ficha, procure "local dimming" e o número de zonas; em testes independentes, procure contraste medido e brilho em HDR.</p>' },
    paineis: { t: 'LED, QLED, QNED, Mini LED e OLED',
      n1: 'Essas siglas não são degraus de uma mesma escada. Algumas falam da luz de fundo (LED, Mini LED), outras de uma camada de cor (QLED, QNED) e uma é outra tecnologia (OLED). Uma TV pode ser Mini LED e QLED ao mesmo tempo.',
      n2: '<p><b>LED:</b> tela LCD iluminada por LEDs. <b>QLED:</b> LCD com camada de pontos quânticos, que dá cores mais saturadas. <b>QNED (LG):</b> LCD com pontos quânticos ou filtro NanoCell, às vezes com Mini LED. <b>Neo QLED (Samsung):</b> Mini LED com pontos quânticos. <b>OLED:</b> cada pixel acende sozinho, sem luz de fundo. <b>QD-OLED:</b> OLED com pontos quânticos.</p><p>Na prática: pontos quânticos ajudam na cor; Mini LED ajuda no contraste e pode ajudar no brilho; OLED vence no preto.</p>',
      n3: '<p>A sigla é do fabricante, não um padrão técnico. Duas TVs "QLED" podem ter painéis, brilho e processamento bem diferentes. Por isso usamos a tecnologia só como indício e mostramos as medidas reais quando existirem.</p>' },
    brilho: { t: 'Brilho da tela em sala clara',
      n1: 'Em sala com janela e luz do dia, brilho alto ajuda a imagem a vencer o reflexo. É um dos fatores mais importantes para esse ambiente, mas fabricantes quase nunca publicam o valor em nits.',
      n2: '<p>Brilho é medido em nits (candelas por m²). TVs de entrada costumam ficar perto de 250 a 350 nits; modelos avançados passam de 1.000 nits em HDR. Mini LED e QLED <i>podem</i> chegar mais alto, mas isso varia muito de modelo para modelo.</p>',
      n3: '<p><b>Por que não filtramos por brilho:</b> não temos medições verificadas de brilho para os modelos do catálogo. Em vez de presumir pela tecnologia, marcamos como "não confirmado". Quando houver medições independentes autorizadas, este critério passa a filtrar.</p><p><b>Como conferir:</b> procure testes que informem o brilho em janela de 10% e em tela cheia (SDR e HDR).</p>' },
    reflexo: { t: 'Tratamento de reflexos',
      n1: 'Telas brilhantes refletem janelas e lâmpadas. Algumas TVs têm camada antirreflexo ou tela fosca; na sala clara, isso pode pesar tanto quanto o brilho.',
      n2: '<p>Camadas antirreflexo espalham ou absorvem a luz que chega à tela. Telas foscas reduzem reflexos nítidos, mas podem deixar o preto um pouco mais claro com luz ambiente.</p>',
      n3: '<p>As fichas raramente informam o tipo de tratamento. Não temos esse dado verificado; por isso o critério aparece como não confirmado. Posicionar a TV fora da linha das janelas costuma ajudar mais que qualquer recurso.</p>' },
    hdr: { t: 'HDR, Dolby Vision e HDR10+',
      n1: 'HDR amplia a diferença entre claro e escuro em filmes e séries compatíveis. Dolby Vision e HDR10+ ajustam a imagem cena a cena.',
      n2: '<p>Quase toda TV aceita o HDR10 básico. Dolby Vision (Netflix, Disney+, Apple TV+) e HDR10+ (Prime Video) trazem ajustes dinâmicos. O efeito depende do brilho e do contraste da tela: em TVs de entrada, o selo quase não aparece na imagem.</p>',
      n3: '<p>Samsung não adota Dolby Vision; LG não adota HDR10+. Ter um ou outro é suficiente para a maioria. Fonte: fichas oficiais dos fabricantes.</p>' },
    som: { t: 'Som da TV e Dolby Atmos',
      n1: 'TVs finas têm pouco espaço para alto-falantes. A potência em watts diz pouco sobre a qualidade; se o som importa muito, uma soundbar costuma fazer mais diferença.',
      n2: '<p>Dolby Atmos é um formato de som com altura. Ter Atmos na ficha significa que a TV decodifica o formato, não que ela reproduza o efeito com qualidade.</p>',
      n3: '<p>Não há medição padronizada de qualidade sonora nas fichas. Usamos só os dados declarados (potência e formatos).</p>' },
    marcas: { t: 'Marcas, linhas e modelos',
      n1: 'Marca é o fabricante, linha é a família de produtos (por exemplo, uma série de entrada ou topo) e modelo é o código exato, com o tamanho. Duas TVs da mesma marca podem ser muito diferentes.',
      n2: '<p>Os fabricantes organizam as linhas por tecnologia: entrada (LED 60 Hz), intermediária (pontos quânticos e, às vezes, 120 Hz) e topo (Mini LED, OLED). Compare linhas equivalentes entre marcas, não marcas inteiras.</p>',
      n3: '<p>Não classificamos marcas como melhores ou piores. Informações de garantia e assistência variam por região e não fazem parte da avaliação.</p>' },
    orcamento: { t: 'Orçamento e preços',
      n1: 'Ainda não temos preços verificados das lojas para estes modelos. Guardamos o seu orçamento e ele passa a filtrar quando os preços forem confirmados.',
      n2: '<p>Enquanto isso, mostramos a faixa de recursos de cada modelo (entrada, intermediária, topo), que costuma acompanhar o preço. Não é preço: confirme na loja.</p>',
      n3: '<p>Não exibimos preços sem confirmação de uma loja parceira, com data e hora da coleta.</p>' },
  },
  'ar-condicionado': {
    btu: { t: 'Capacidade em BTUs e o tamanho do cômodo',
      n1: 'BTU/h é quanto calor o aparelho tira do ambiente por hora. A capacidade certa depende da área, do sol, das pessoas e dos aparelhos que esquentam o cômodo. Mais capacidade não é melhor: o ideal é a capacidade comercial logo acima da estimativa.',
      n2: '<p><b>Como estimamos:</b> fabricantes publicam regras práticas diferentes, então usamos duas e mostramos a média. <b>Regra A (LG):</b> 600 BTU/h por m², mais 600 por pessoa a partir da segunda, mais 600 por aparelho ligado com frequência e de 800 a 1.000 com sol direto (usamos 1.000). <b>Regra B (Samsung, via Canaltech):</b> 600 BTU/h por m² (800 com sol forte), mais 600 por pessoa e por aparelho. Escolhemos a capacidade comercial logo acima da média (9.000, 12.000, 18.000…).</p><p><b>Capacidade insuficiente:</b> o aparelho trabalha no máximo por muito tempo, pode não alcançar a temperatura e gasta mais.</p><p><b>Capacidade em excesso, mesmo no inverter:</b> o compressor inverter reduz a velocidade até um mínimo. Quando a carga do cômodo fica abaixo desse mínimo, ele volta a ligar e desligar em ciclos curtos. Isso reduz a retirada de umidade (o ambiente fica frio, mas abafado), aumenta o desgaste e tira parte da economia do inverter. Além disso, o aparelho maior custa mais na compra e na instalação (tubulação, disjuntor e fiação maiores).</p>',
      n3: '<p><b>Por isso a capacidade seguinte não aparece como vantagem.</b> Ela só faz sentido quando a estimativa fica muito perto do limite da capacidade escolhida ou quando há fatores que a regra não cobre.</p><p><b>Limitações:</b> as regras não consideram pé-direito alto, grandes áreas de vidro, último andar, isolamento, cozinha integrada (a ENERGY STAR sugere somar cerca de 4.000 BTU/h nesse caso) ou equipamentos muito quentes. Para ambientes grandes ou comerciais, o dimensionamento correto é o cálculo de carga térmica feito por profissional (ABNT NBR 16401).</p><p><b>Fontes:</b> <a href="https://www.lg.com/br/sobre-a-lg/press-media/como-calcular-a-potencia-ideal-do-ar-condicionado/" rel="noopener">LG Brasil</a>; <a href="https://canaltech.com.br/eletro/como-calcular-btu-do-ar-condicionado/" rel="noopener">Canaltech, citando a Samsung</a>; <a href="https://www.energystar.gov/products/room_air_conditioners" rel="noopener">ENERGY STAR, aparelhos superdimensionados retiram menos umidade</a>; sobre o limite mínimo de modulação do inverter, <a href="https://acdirect.com/blogs/learn/oversized-inverter-heat-pump" rel="noopener">AC Direct, citando a NEEP</a>.</p>' },
    inverter: { t: 'Inverter ou convencional',
      n1: 'O inverter ajusta a potência do compressor em vez de ligar e desligar. Gasta menos em uso prolongado e mantém a temperatura mais estável. Todos os modelos do nosso catálogo são inverter.',
      n2: '<p>O convencional liga o compressor no máximo até atingir a temperatura e desliga; o ciclo se repete. O inverter reduz a velocidade e segue funcionando de forma suave, com menos picos de consumo e, em geral, menos ruído.</p><p>A economia é maior para quem usa várias horas por dia.</p>',
      n3: '<p>Placas eletrônicas do inverter tendem a ser mais caras de consertar. Desde a etiqueta atual do Inmetro (Portaria 269/2021), a eficiência de ambos é medida pelo IDRS, então dá para comparar os dois tipos pelo mesmo índice.</p>' },
    eficiencia: { t: 'Eficiência (IDRS), classe e consumo',
      n1: 'O IDRS mostra quanto frio o aparelho entrega para cada kWh ao longo do ano. Quanto maior, menor a conta de luz. A classe A é a melhor faixa da etiqueta.',
      n2: '<p>O Inmetro mede o desempenho em várias condições de temperatura e calcula um índice sazonal (IDRS), que é mais realista do que o antigo coeficiente medido em um único ponto. O consumo em kWh/ano da etiqueta usa condições padronizadas: serve para comparar modelos, não para prever exatamente a sua conta.</p><p>Compare sempre modelos da mesma capacidade.</p>',
      n3: '<p>Fonte: Programa Brasileiro de Etiquetagem (Inmetro), tabela de condicionadores de ar. Usamos os valores declarados e publicados na tabela, sem ajustes.</p>' },
    calor: { t: 'Rendimento no calor forte',
      n1: 'A capacidade do ar-condicionado cai quando faz muito calor lá fora. Em cidades com verão acima de 35 °C, vale preferir aparelhos que mantêm mais capacidade nessas condições.',
      n2: '<p>O Inmetro mede a capacidade também a 35 °C externos. Calculamos quanto da capacidade nominal o aparelho mantém nessa condição; 95% ou mais é um bom resultado.</p>',
      n3: '<p>A diferença entre bons modelos é pequena. Use como critério desejável, não indispensável, a menos que a sua cidade passe com frequência dos 35 °C.</p>' },
    ciclo: { t: 'Só frio ou quente e frio',
      n1: 'O modelo quente e frio inverte o ciclo e aquece o ambiente no inverno, com eficiência maior que a de um aquecedor elétrico comum.',
      n2: '<p>Funciona como bomba de calor: tira calor do ar de fora e leva para dentro. Rende bem em invernos moderados; em frio muito intenso, o rendimento cai.</p>',
      n3: '<p>Custa um pouco mais que o só frio. Se você não usaria aquecedor, não vale pagar a diferença.</p>' },
    tensao: { t: 'Tensão elétrica (127 V ou 220 V)',
      n1: 'O aparelho precisa da mesma tensão da tomada onde vai ser instalado. A maioria dos modelos é 220 V; em 127 V há poucas opções, quase sempre de baixa capacidade.',
      n2: '<p>Ar-condicionado deve ter circuito exclusivo, com disjuntor e fiação dimensionados conforme o manual. Se não souber a tensão, um eletricista confirma no quadro de distribuição.</p>',
      n3: '<p>A instalação por profissional qualificado costuma ser exigida para manter a garantia. Confira o manual do fabricante. O custo de instalação não está incluído nos dados do catálogo.</p>' },
    ruido: { t: 'Nível de ruído',
      n1: 'Em quartos, o silêncio pesa. O ruído da unidade interna é informado em dB(A) e pode variar bastante entre modelos.',
      n2: '<p>Modelos com modo silencioso costumam ficar perto de 20 a 25 dB(A) na velocidade mínima. Cada 3 dB a menos corresponde a metade da potência sonora.</p>',
      n3: '<p><b>Por que não filtramos:</b> o ruído não está na tabela do Inmetro que usamos e ainda não coletamos esse dado das fichas. O critério aparece como não confirmado. Confira o dB(A) da unidade interna na ficha do fabricante.</p>' },
    marcas: { t: 'Marcas e linhas',
      n1: 'Marca é o fabricante; linha é a família de produtos; modelo é o código exato. A mesma marca vende linhas com eficiência e recursos bem diferentes.',
      n2: '<p>Compare modelos da mesma capacidade pela eficiência (IDRS) e pelo rendimento no calor, independentemente da marca.</p>',
      n3: '<p>Não classificamos marcas como melhores ou piores. Garantia e rede de assistência variam por fabricante e região e ainda não fazem parte da avaliação: confirme antes de comprar.</p>' },
    orcamento: { t: 'Orçamento e preços',
      n1: 'Ainda não temos preços verificados das lojas para estes modelos. Guardamos o seu orçamento e ele passa a filtrar quando os preços forem confirmados.',
      n2: '<p>Lembre-se de somar a instalação, que costuma ser cobrada à parte e varia com a distância entre as unidades e a infraestrutura elétrica.</p>',
      n3: '<p>Não exibimos preços sem confirmação de uma loja parceira, com data e hora da coleta.</p>' },
  },
};

// ---------------- Perguntas e regras de cada categoria ----------------
// Tamanho pelo ângulo de visão (tela 16:9): diagonal em polegadas = 2·d·tan(θ/2) / 0,8716 / 0,0254.
// Conforto 25°–30°, equilíbrio 30°–36° (SMPTE indica cerca de 30°), imersão 36°–40° (THX indica até 40°).
const polPorGrau = g => 2 * Math.tan(g * Math.PI / 360) / 0.8716 / 0.0254;
export function tamanhoPorDistancia(d, pref) {
  const [g1, g2] = { conforto: [25, 30], imersao: [36, 40] }[pref] || [30, 36];
  return [Math.max(24, Math.round(polPorGrau(g1) * d) - 1), Math.round(polPorGrau(g2) * d) + 1];
}
const NS = { v: 'ns', t: 'Não sei', d: 'Seguimos com um padrão e avisamos' };
const SP = { v: 'sp', t: 'Não tenho preferência' };
export const JORNADAS = {
  televisores: {
    perguntas: [
      { id: 'uso', titulo: 'Para que você vai usar a TV, principalmente?', ajuda: 'Escolha o uso mais importante. Os outros continuam bem atendidos.', opcoes: [
        { v: 'esportes', t: 'Futebol e esportes', d: 'Movimento rápido, jogos ao vivo', i: 'bola' }, { v: 'filmes', t: 'Filmes e séries', d: 'Streaming, cinema em casa', i: 'filme' },
        { v: 'games', t: 'Videogame', d: 'PS5, Xbox, computador', i: 'controle' }, { v: 'aberta', t: 'TV aberta e notícias', d: 'Canais abertos, uso simples', i: 'antena' },
        { v: 'familia', t: 'Uso da família', d: 'Um pouco de tudo, várias pessoas', i: 'familia' }, { v: 'variado', t: 'Uso variado', d: 'Sem um uso principal', i: 'mix' }] },
      { id: 'console', titulo: 'Qual videogame você usa ou pretende usar?', quando: r => r.uso === 'games', opcoes: [
        { v: 'novo', t: 'PS5 ou Xbox Series X', d: 'Alguns jogos chegam a 120 quadros' }, { v: 'seriess', t: 'Xbox Series S', d: 'Alguns jogos a 120 quadros, em resolução menor' }, { v: 'pc', t: 'Computador gamer', d: 'Pode passar de 120 quadros' }, { v: 'antigo', t: 'Switch, PS4 ou Xbox One', d: 'Até 60 quadros' }, NS] },
      { id: 'expect', titulo: 'O que você espera nos jogos?', quando: r => ['novo', 'seriess', 'pc'].includes(r.console), ajuda: 'Só alguns jogos oferecem 120 quadros por segundo, e a TV precisa de recursos específicos para isso.', opcoes: [
        { v: 'max', t: 'Máxima fluidez', d: 'Jogo competitivo, quero os 120 quadros' }, { v: 'bom', t: 'Boa experiência', d: '60 quadros me atendem, 120 seria um bônus' }, { v: 'casual', t: 'Jogo de vez em quando', d: 'Não quero pagar por recursos de jogo' }] },
      { id: 'luz', titulo: 'Como é a luz do ambiente na maior parte do tempo?', opcoes: [
        { v: 'claro', t: 'Clara', d: 'Janelas, luz do dia, sala iluminada', i: 'sol' }, { v: 'misto', t: 'Varia', d: 'Clara de dia, escura à noite', i: 'meia' }, { v: 'escuro', t: 'Escura', d: 'Assisto com pouca luz', i: 'lua' }, NS] },
      { id: 'dist', titulo: 'Qual a distância entre o sofá e a TV?', ajuda: 'Usamos a distância para sugerir o tamanho. Se você já sabe o tamanho, escolha abaixo.', opcoes: [
        { v: '1.5', t: 'Até 1,5 m', d: 'Quarto pequeno' }, { v: '2', t: 'Cerca de 2 m' }, { v: '2.5', t: 'Cerca de 2,5 m' }, { v: '3', t: 'Cerca de 3 m' }, { v: '3.5', t: '3,5 m ou mais', d: 'Sala grande' },
        { v: 't32', t: 'Já sei: até 32"' }, { v: 't43', t: 'Já sei: 40 a 43"' }, { v: 't50', t: 'Já sei: 50 a 55"' }, { v: 't65', t: 'Já sei: 58 a 65"' }, { v: 't75', t: 'Já sei: 70" ou mais' }, NS] },
      { id: 'imersao', titulo: 'Como você prefere a tela, nessa distância?', quando: r => /^\d/.test(r.dist || ''), ajuda: 'A mesma distância aceita tamanhos diferentes. A escolha é de conforto e gosto.', opcoes: [
        { v: 'conforto', t: 'Mais confortável', d: 'Tela menor, vejo tudo sem mexer os olhos' }, { v: 'equilibrio', t: 'Equilibrada', d: 'O meio-termo recomendado para uso diário' }, { v: 'imersao', t: 'Mais imersiva', d: 'Tela grande, sensação de cinema' }] },
      { id: 'pri', titulo: 'O que pesa mais na sua escolha?', ajuda: 'Uma prioridade. Ela vira um critério desejável, que você pode ajustar depois.', opcoes: [
        { v: 'imagem', t: 'Qualidade de imagem' }, { v: 'fluidez', t: 'Movimento fluido' }, { v: 'som', t: 'Som melhor' }, { v: 'custo', t: 'Gastar o mínimo necessário' }, SP] },
      { id: 'marcas', titulo: 'Tem preferência de marca?', multi: true, ajuda: 'Pode escolher mais de uma. Depois você decide se é obrigatória ou só uma preferência.', opcoes: 'marcas' },
      { id: 'marcaimp', titulo: 'Essas marcas são obrigatórias?', quando: r => r.marcas?.length && !r.marcas.includes('sp'), opcoes: [
        { v: 'i', t: 'Sim, só quero essas marcas' }, { v: 'd', t: 'Prefiro, mas aceito outras', d: 'Aparecem primeiro, sem esconder alternativas' }] },
      { id: 'orc', titulo: 'Quanto você pretende gastar?', ajuda: 'Ainda não temos preços verificados: o orçamento fica guardado e passa a filtrar quando os preços forem confirmados.', opcoes: [
        { v: '2000', t: 'Até R$ 2.000' }, { v: '3000', t: 'Até R$ 3.000' }, { v: '5000', t: 'Até R$ 5.000' }, { v: '8000', t: 'Até R$ 8.000' }, { v: 'livre', t: 'Sem limite definido' }] },
    ],
    // Respostas → critérios
    criterios(r) {
      const C = [], add = (id, imp, args = [], porque = '') => C.push({ id, imp, args, porque });
      // Tamanho
      const tams = { t32: [24, 32], t43: [39, 43], t50: [50, 55], t65: [58, 65], t75: [70, 100] };
      if (tams[r.dist]) add('tam', 'i', tams[r.dist], 'Você indicou o tamanho.');
      else if (r.dist && r.dist !== 'ns') { const [a, b] = tamanhoPorDistancia(Number(r.dist), r.imersao); add('tam', 'i', [a, b], `Para ${String(r.dist).replace('.', ',')} m e preferência ${({ conforto: 'por conforto', imersao: 'por imersão' }[r.imersao] || 'equilibrada')}: a tela ocupa ${({ conforto: '25° a 30°', imersao: '36° a 40°' }[r.imersao] || '30° a 36°')} do seu campo de visão.`); }
      // Uso
      const u = r.uso;
      if (u === 'esportes') { add('hz', 'd', [], 'Futebol tem movimento rápido: 120 Hz nativos deixam a bola e os jogadores mais definidos.'); add('k4', 'd', [], 'Transmissões e streaming esportivo já chegam em 4K em alguns serviços.'); }
      if (u === 'filmes') { add(r.luz === 'claro' ? 'cor' : 'contraste', 'd', [], r.luz === 'claro' ? 'Em sala clara, cores intensas e brilho fazem mais diferença que o preto.' : 'Em filmes, o preto profundo é o que mais muda a imagem.'); add('hdr', 'd', [], 'Dolby Vision ou HDR10+ ajustam filmes cena a cena.'); add('k4', 'd', [], 'Streaming de filmes em 4K aproveita a resolução.'); add('atmos', 'o', [], 'Para quem quer som de cinema.'); }
      if (u === 'games') {
        const novo = ['novo', 'seriess', 'pc'].includes(r.console), e = r.expect || 'bom';
        if (novo && e === 'max') { add('hz', 'i', [], 'Você quer os 120 quadros: a tela precisa de 120 Hz nativos.'); add('hdmi21', 'i', [], `Para 120 quadros${r.console === 'seriess' ? '' : ' em 4K'}, a entrada precisa de HDMI 2.1 com 120 Hz.`); add('vrr', 'd', [], 'Evita cortes na imagem quando o jogo oscila.'); }
        else if (novo && e === 'bom') { add('hz', 'd', [], '120 Hz deixa os jogos compatíveis mais fluidos, mas a maioria roda a 60 quadros.'); add('hdmi21', 'd', [], 'Necessário só para os jogos a 120 quadros.'); add('vrr', 'o', [], 'Ajuda quando o jogo oscila de quadros.'); }
        else if (novo) add('hz', 'o', [], 'Para quem joga pouco, 120 Hz é um bônus, não uma necessidade.');
        else if (r.console === 'ns') add('hz', 'o', [], 'Se o videogame for PS5, Xbox Series ou PC, 120 Hz ajuda; responda a pergunta anterior para refinar.');
        if (r.console !== 'antigo' && r.console !== 'seriess') add('k4', 'd', [], 'PS5, Xbox Series X e PCs atuais trabalham em 4K.'); else add('k4', 'o', [], 'Seu console trabalha em resolução menor; 4K ajuda em telas grandes e no streaming.');
      }
      if (u === 'aberta') add('k4', 'o', [], 'TV aberta chega em até 1080i: 4K só ajuda em telas grandes e no streaming.');
      if (u === 'familia' || u === 'variado') { add('k4', 'd', [], 'Para uso variado em telas a partir de 43", 4K é o padrão.'); add('hz', 'o', [], 'Ajuda em esportes e jogos, se a família assiste.'); }
      // Luz
      if (r.luz === 'claro') { add('brilho', 'd', [], 'Em sala clara, brilho alto vence o reflexo.'); add('reflexo', 'd', [], 'Tela que reflete menos ajuda com janelas.'); if (!C.some(c => c.id === 'cor')) add('cor', 'o', [], 'Pontos quânticos ajudam a manter cores vivas com luz ambiente.'); }
      if (r.luz === 'escuro' && u !== 'filmes') add('contraste', 'd', [], 'Com pouca luz, o preto profundo faz diferença.');
      // Prioridade
      if (r.pri === 'imagem' && !C.some(c => c.id === 'contraste')) add('contraste', 'o', [], 'Você priorizou a qualidade de imagem.');
      if (r.pri === 'fluidez' && !C.some(c => c.id === 'hz')) add('hz', 'd', [], 'Você priorizou movimento fluido.');
      if (r.pri === 'som' && !C.some(c => c.id === 'atmos')) add('atmos', 'd', [], 'Você priorizou o som.');
      // Marcas e orçamento
      const ms = (r.marcas || []).filter(m => m !== 'sp'); if (ms.length) add('marca', r.marcaimp === 'i' ? 'i' : 'd', ms, r.marcaimp === 'i' ? 'Você quer só essas marcas.' : 'Você prefere essas marcas, mas aceita outras.');
      if (r.orc && r.orc !== 'livre') add('orc', 'i', [r.orc], 'Seu limite de orçamento.');
      // Sem preços verificados, a faixa de recursos serve de referência para não puxar modelos de topo para quem quer gastar pouco
      const fx = r.orc === '2000' ? ['entrada'] : r.orc === '3000' || r.pri === 'custo' || r.expect === 'casual' ? ['entrada', 'intermediaria'] : r.uso === 'aberta' && !r.orc ? ['entrada', 'intermediaria'] : null;
      if (fx) add('faixa', 'd', fx, 'Enquanto não há preços verificados, a faixa de recursos indica o que costuma caber no orçamento. Não é preço: confirme na loja.');
      return C;
    },
    resumo(r) {
      const U = { esportes: 'futebol e esportes', filmes: 'filmes e séries', games: 'videogame', aberta: 'TV aberta', familia: 'uso da família', variado: 'uso variado' }, L = { claro: 'em ambiente claro', escuro: 'em ambiente escuro', misto: 'com luz variada' };
      return `TV para ${U[r.uso] || 'uso geral'}${L[r.luz] ? ' ' + L[r.luz] : ''}${r.dist && /^\d/.test(r.dist) ? `, a ${String(r.dist).replace('.', ',')} m do sofá` : ''}`;
    },
    adq: r => (r.uso === 'games' && (r.expect === 'casual' || r.console === 'antigo') ? 'adequacao' : { esportes: 'adq_esportes', filmes: 'adq_filmes', games: 'adq_games' }[r.uso]) || (r.luz === 'claro' ? 'adq_claro' : 'adequacao'),
    // explicações extras mostradas mesmo sem critério (ex.: siglas de tela)
    aprender: r => ['paineis', ...(r.uso === 'esportes' || r.uso === 'games' ? [] : [])],
  },
  'ar-condicionado': {
    perguntas: [
      { id: 'amb', titulo: 'Onde o ar-condicionado vai ficar?', opcoes: [
        { v: 'quarto', t: 'Quarto', d: 'Uso à noite, silêncio importa', i: 'cama' }, { v: 'sala', t: 'Sala', d: 'Uso de dia e à noite', i: 'sofa' },
        { v: 'escritorio', t: 'Escritório', d: 'Computadores e uso diurno', i: 'mesa' }, { v: 'comercial', t: 'Ambiente comercial', d: 'Loja, consultório, sala de reunião', i: 'loja' }, { v: 'outro', t: 'Outro', i: 'mix' }] },
      { id: 'area', titulo: 'Qual o tamanho aproximado do cômodo?', ajuda: 'Multiplique a largura pelo comprimento. Um quarto comum tem de 9 a 12 m².', opcoes: [
        { v: '9', t: 'Até 9 m²' }, { v: '12', t: '10 a 12 m²' }, { v: '15', t: '13 a 15 m²' }, { v: '20', t: '16 a 20 m²' }, { v: '25', t: '21 a 25 m²' }, { v: '32', t: '26 a 32 m²' }, { v: '40', t: 'Mais de 32 m²' }, NS] },
      { id: 'sol', titulo: 'O cômodo pega sol forte, principalmente à tarde?', opcoes: [{ v: 's', t: 'Sim', i: 'sol' }, { v: 'n', t: 'Não', i: 'meia' }, NS] },
      { id: 'pessoas', titulo: 'Quantas pessoas costumam ficar no cômodo?', opcoes: [{ v: '1', t: '1' }, { v: '2', t: '2' }, { v: '3', t: '3' }, { v: '4', t: '4 ou mais' }] },
      { id: 'aparelhos', titulo: 'Quantos aparelhos que esquentam ficam ligados lá?', ajuda: 'TV, computador, geladeira, equipamentos.', opcoes: [{ v: '0', t: 'Nenhum' }, { v: '1', t: '1' }, { v: '2', t: '2' }, { v: '3', t: '3 ou mais' }] },
      { id: 'horas', titulo: 'Quanto tempo ele vai ficar ligado por dia?', opcoes: [{ v: '4', t: 'Poucas horas', d: 'Até 4 horas' }, { v: '8', t: 'A noite toda', d: 'Cerca de 8 horas' }, { v: '12', t: 'Boa parte do dia', d: '10 horas ou mais' }] },
      { id: 'calor', titulo: 'Na sua cidade, o verão passa de 35 °C com frequência?', opcoes: [{ v: 's', t: 'Sim' }, { v: 'n', t: 'Não' }, NS] },
      { id: 'aquecer', titulo: 'Quer que ele também aqueça no inverno?', opcoes: [{ v: 's', t: 'Sim', d: 'Ciclo quente e frio' }, { v: 'n', t: 'Não, só resfriar' }] },
      { id: 'pri', titulo: 'O que é mais importante para você?', opcoes: [{ v: 'silencio', t: 'Silêncio' }, { v: 'economia', t: 'Conta de luz baixa' }, { v: 'custo', t: 'Gastar o mínimo na compra' }, SP] },
      { id: 'tensao', titulo: 'Qual a tensão da tomada onde ele vai ficar?', opcoes: [{ v: '220', t: '220 V' }, { v: '127', t: '127 V', d: 'Poucas opções, quase só baixa capacidade' }, NS] },
      { id: 'marcas', titulo: 'Tem preferência de marca?', multi: true, opcoes: 'marcas' },
      { id: 'marcaimp', titulo: 'Essas marcas são obrigatórias?', quando: r => r.marcas?.length && !r.marcas.includes('sp'), opcoes: [{ v: 'i', t: 'Sim, só quero essas marcas' }, { v: 'd', t: 'Prefiro, mas aceito outras' }] },
      { id: 'orc', titulo: 'Quanto você pretende gastar no aparelho?', ajuda: 'Sem a instalação. O orçamento fica guardado e passa a filtrar quando os preços forem confirmados.', opcoes: [{ v: '2000', t: 'Até R$ 2.000' }, { v: '3000', t: 'Até R$ 3.000' }, { v: '5000', t: 'Até R$ 5.000' }, { v: 'livre', t: 'Sem limite definido' }] },
    ],
    // regra: regra_capacidade dos dados; caps: capacidades existentes no catálogo
    calculo(r, regra) {
      const padrao = { quarto: 12, sala: 20, escritorio: 15, comercial: 25, outro: 15 };
      const area = r.area && r.area !== 'ns' ? Number(r.area) : padrao[r.amb] || 12;
      const sol = r.sol === 's' || r.sol === 'ns', pes = Number(r.pessoas || 1), apa = Number(r.aparelhos || 0);
      // Duas regras práticas publicadas por fabricantes, que dão resultados diferentes. Mostramos as duas e usamos a média.
      // A (LG): 600 BTU/h por m²; +600 por pessoa a partir da segunda; +600 por aparelho ligado com frequência; sol direto: +800 a 1.000 (usamos 1.000).
      // B (Samsung, via Canaltech): 600 BTU/h por m² (800 com sol); +600 por pessoa e por aparelho, contando todas as pessoas.
      const a = Math.round(area * 600 + Math.max(0, pes - 1) * 600 + apa * 600 + (sol ? 1000 : 0));
      const b = Math.round(area * (sol ? regra.btu_por_m2_sol : regra.btu_por_m2) + (pes + apa) * regra.btu_por_pessoa_ou_aparelho);
      const min = Math.min(a, b), max = Math.max(a, b), btu = Math.round((a + b) / 2);
      const avisos = [];
      if (!r.area || r.area === 'ns') avisos.push(`Sem a área, usamos ${area} m², típico de ${r.amb === 'outro' || !r.amb ? 'um cômodo médio' : 'um(a) ' + ({ quarto: 'quarto', sala: 'sala', escritorio: 'escritório', comercial: 'pequeno ambiente comercial' }[r.amb])}. Meça o cômodo para um resultado melhor.`);
      if (r.sol === 'ns') avisos.push('Sem saber do sol, consideramos sol forte, para não faltar capacidade.');
      if (r.area === '40') avisos.push('Acima de 32 m², a regra prática perde precisão: peça um cálculo de carga térmica a um profissional.');
      if (r.amb === 'comercial') avisos.push('Em ambiente comercial, a circulação de pessoas e os equipamentos mudam muito a carga térmica. Use o resultado como ponto de partida e confirme com um profissional. A manutenção segue o PMOC (Lei 13.589/2018) em ambientes de uso coletivo.');
      return { area, btu, min, max, a, b, avisos };
    },
    criterios(r, ctx = {}) {
      const C = [], add = (id, imp, args = [], porque = '') => C.push({ id, imp, args, porque });
      const { btu, max } = this.calculo(r, ctx.regra || { btu_por_m2: 600, btu_por_m2_sol: 800, btu_por_pessoa_ou_aparelho: 600 });
      const caps = (ctx.caps || [9000, 12000, 18000, 24000, 30000, 36000]).filter(c => c >= 9000).sort((a, b) => a - b);
      const i = caps.findIndex(c => c >= btu), alvo = i >= 0 ? caps[i] : caps[caps.length - 1];
      // Só a capacidade comercial logo acima da estimativa. A seguinte NÃO entra como alternativa vantajosa:
      // superdimensionar encarece compra e instalação e, mesmo no inverter, reduz o controle de umidade com pouca carga.
      add('cap', 'i', [alvo, alvo], `A estimativa fica em cerca de ${fmt(btu)} BTU/h. ${fmt(alvo)} BTU/h é a capacidade comercial logo acima.${max > alvo ? ` Pela regra mais conservadora, o resultado passa de ${fmt(alvo)} BTU/h: veja o aviso sobre a capacidade seguinte.` : ''}`);
      if (r.aquecer === 's') add('qf', 'i', [], 'Você quer aquecer no inverno.');
      if (r.tensao && r.tensao !== 'ns') add('tensao', 'i', [r.tensao], 'Precisa ser igual à tensão da tomada.');
      add('inverter', 'o', [], 'Economia e temperatura estável.');
      add('classeA', Number(r.horas) >= 8 || r.pri === 'economia' ? 'd' : 'o', [], Number(r.horas) >= 8 ? 'Com muitas horas de uso, a eficiência pesa na conta de luz.' : 'Ajuda na conta de luz.');
      if (r.calor === 's') add('calor', 'd', [], 'Seu verão passa de 35 °C.');
      if (r.amb === 'quarto' || r.pri === 'silencio') add('ruido', 'd', [], r.amb === 'quarto' ? 'No quarto, o silêncio pesa para dormir.' : 'Você priorizou o silêncio.');
      const ms = (r.marcas || []).filter(m => m !== 'sp'); if (ms.length) add('marca', r.marcaimp === 'i' ? 'i' : 'd', ms, r.marcaimp === 'i' ? 'Você quer só essas marcas.' : 'Você prefere essas marcas, mas aceita outras.');
      if (r.orc && r.orc !== 'livre') add('orc', 'i', [r.orc], 'Seu limite de orçamento (sem instalação).');
      return C;
    },
    resumo(r) {
      const A = { quarto: 'quarto', sala: 'sala', escritorio: 'escritório', comercial: 'ambiente comercial', outro: 'cômodo' };
      return `Ar-condicionado para ${A[r.amb] || 'cômodo'}${r.area && r.area !== 'ns' ? ` de até ${r.area === '40' ? 'mais de 32' : r.area} m²` : ''}${r.sol === 's' ? ' com sol forte' : ''}${r.aquecer === 's' ? ', quente e frio' : ''}`;
    },
    adq: r => r.calor === 's' ? 'adq_calor' : 'adequacao',
    aprender: () => ['inverter'],
  },
};

// Marcas presentes no catálogo (com contagem), para as perguntas e a seção de marcas.
export function marcasDe(produtos, max = 12) {
  const m = new Map(); for (const p of produtos) if (p.marca) m.set(p.marca, (m.get(p.marca) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([marca, n]) => ({ marca, n }));
}

// Perguntas visíveis para as respostas atuais (adaptação).
export const perguntasVisiveis = (cat, r) => JORNADAS[cat].perguntas.filter(q => !q.quando || q.quando(r));

Object.assign(CRITERIOS, CRITERIOS_CASA); Object.assign(EXPLICA, EXPLICA_CASA); Object.assign(JORNADAS, JORNADAS_CASA);
