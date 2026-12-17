// Testes da jornada de decisão: necessidade → critérios → filtros aplicados → resultados explicáveis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JORNADAS, CRITERIOS, EXPLICA, avaliar, codificar, decodificar, descrever, testar, perguntasVisiveis, curadoria, diferenciais, tamanhoPorDistancia, focoDe, motivoNoGrupo, pagarMais, linhasTV } from '../src/jornada.mjs';

const TV = [
  { id: 'oled55', marca: 'LG', polegadas: 55, tecnologia_fab: 'OLED', fab: {}, taxa_nativa_hz: 120, hdmi_120: 'Sim', vrr: 'Sim', resolucao_fab: '4K', dolby_vision: 'Sim', adequacao: 60, adq_esportes: 70, adq_filmes: 80, linha: 'topo' },
  { id: 'mini65', marca: 'Samsung', polegadas: 65, tecnologia_fab: 'Mini LED (Neo QLED)', fab: {}, taxa_nativa_hz: 120, hdmi_120: 'Sim', vrr: 'Sim', resolucao_fab: '4K', hdr10p: 'Sim', adequacao: 62, adq_esportes: 75, adq_filmes: 70, linha: 'topo' },
  { id: 'qled55', marca: 'Samsung', polegadas: 55, tecnologia_fab: 'QLED', fab: {}, taxa_nativa_hz: 60, hdmi_120: 'Não', resolucao_fab: '4K', hdr10p: 'Sim', adequacao: 50, adq_esportes: 45, adq_filmes: 50, linha: 'intermediaria' },
  { id: 'led50', marca: 'Philco', polegadas: 50, tecnologia: 'LED', resolucao: '4K', adequacao: 30, adq_esportes: 30, adq_filmes: 30 },
  { id: 'led32', marca: 'AOC', polegadas: 32, tecnologia_fab: 'LED', fab: {}, taxa_nativa_hz: 60, resolucao_fab: 'HD', adequacao: 20, adq_esportes: 20, adq_filmes: 20, linha: 'entrada' },
  { id: 'tcl55', marca: 'TCL', polegadas: 55, tecnologia_fab: 'QLED', fab: {}, taxa_nativa_hz: 120, resolucao_fab: '4K', adequacao: 52, adq_esportes: 60, adq_filmes: 48, linha: 'intermediaria' },
];
const AC = [9000, 12000, 18000, 24000].flatMap((btu, i) => [
  { id: `a${btu}`, marca: 'Gree', btu, funcao: 'Frio', tensao: '220', classe: 'A', idrs: 7.5, cap35_pct: 98, titulo: 'Ar-condicionado Split Inverter', adequacao: 60 - i },
  { id: `b${btu}`, marca: 'Midea', btu, funcao: 'Quente/Frio', tensao: '220', classe: 'B', idrs: 6.2, cap35_pct: 90, titulo: 'Ar-condicionado Split Inverter', adequacao: 50 - i },
  { id: `c${btu}`, marca: 'Elgin', btu, funcao: 'Quente/Frio', tensao: btu === 9000 ? '127' : '220', classe: 'A', idrs: 7.1, cap35_pct: 96, titulo: 'Ar-condicionado Split Inverter', adequacao: 55 - i },
]);
const REGRA = { btu_por_m2: 600, btu_por_m2_sol: 800, btu_por_pessoa_ou_aparelho: 600 };
const ids = l => l.map(x => x.p.id);
const crit = (cat, r) => JORNADAS[cat].criterios(r, { regra: REGRA, caps: [9000, 12000, 18000, 24000] });

test('necessidades diferentes geram critérios técnicos diferentes', () => {
  const esp = crit('televisores', { uso: 'esportes', luz: 'claro', dist: '2.5' }).map(c => c.id);
  const fil = crit('televisores', { uso: 'filmes', luz: 'escuro', dist: '2.5' }).map(c => c.id);
  const game = crit('televisores', { uso: 'games', console: 'novo', dist: '2' }).map(c => c.id);
  assert.ok(esp.includes('hz') && esp.includes('brilho') && esp.includes('reflexo'));
  assert.ok(fil.includes('contraste') && fil.includes('hdr') && !fil.includes('brilho'));
  assert.ok(game.includes('hdmi21') && game.includes('vrr'));
  assert.notDeepEqual(esp, fil);
  const quarto = crit('ar-condicionado', { amb: 'quarto', area: '12', sol: 'n', pessoas: '2', aparelhos: '0', horas: '8' });
  const sala = crit('ar-condicionado', { amb: 'sala', area: '25', sol: 's', pessoas: '4', aparelhos: '2', horas: '4', aquecer: 's' });
  assert.ok(quarto.some(c => c.id === 'ruido') && !sala.some(c => c.id === 'ruido'));
  assert.ok(sala.some(c => c.id === 'qf' && c.imp === 'i'));
  assert.notDeepEqual(quarto.find(c => c.id === 'cap').args, sala.find(c => c.id === 'cap').args);
});

test('cada critério sugerido tem explicação em três níveis', () => {
  for (const cat of Object.keys(JORNADAS)) for (const [id, d] of Object.entries(CRITERIOS[cat])) {
    const e = EXPLICA[cat][d.exp]; assert.ok(e, `${cat}/${id} sem explicação`);
    assert.ok(e.n1 && e.n2 && e.n3, `${cat}/${d.exp} sem os três níveis`);
  }
});

test('o dimensionamento do ar usa as duas regras publicadas e escolhe a capacidade comercial acima da média', () => {
  const r = { amb: 'quarto', area: '12', sol: 'n', pessoas: '2', aparelhos: '0' };
  const calc = JORNADAS['ar-condicionado'].calculo(r, REGRA);
  assert.equal(calc.a, 12 * 600 + 1 * 600, 'regra A: pessoas a partir da segunda');
  assert.equal(calc.b, 12 * 600 + 2 * 600, 'regra B: todas as pessoas');
  assert.equal(calc.btu, Math.round((calc.a + calc.b) / 2));
  const cap = crit('ar-condicionado', r).find(c => c.id === 'cap');
  assert.deepEqual(cap.args.map(Number), [9000, 9000]);
  const semArea = JORNADAS['ar-condicionado'].calculo({ amb: 'sala', area: 'ns' }, REGRA);
  assert.ok(semArea.avisos.some(a => /Sem a área/.test(a)), 'falta de informação gera aviso');
});

test('indispensáveis restringem; desejáveis só ordenam', () => {
  const cs = [{ id: 'tam', args: [50, 65], imp: 'i' }, { id: 'hz', imp: 'd' }];
  const r = avaliar('televisores', TV, cs, { adq: 'adq_esportes' });
  for (const l of r.compat) assert.ok(l.p.polegadas >= 50 && l.p.polegadas <= 65);
  assert.ok(!ids(r.compat).includes('led32'));
  assert.ok(ids(r.compat).includes('qled55'), 'sem 120 Hz continua, só cai na ordem');
  assert.ok(ids(r.compat).indexOf('mini65') < ids(r.compat).indexOf('qled55'));
});

test('dado ausente vira "não confirmado", nunca sim nem não', () => {
  const led50 = TV.find(p => p.id === 'led50');
  assert.equal(testar('televisores', { id: 'hz' }, led50), null);
  assert.equal(testar('televisores', { id: 'brilho' }, TV[1]), null, 'Mini LED não presume brilho alto');
  assert.equal(testar('ar-condicionado', { id: 'ruido' }, AC[0]), null);
  const r = avaliar('televisores', TV, [{ id: 'hz', imp: 'i' }]);
  assert.ok(ids(r.confirmar).includes('led50'));
  assert.ok(!ids(r.compat).includes('led50'));
  // critério sem dado no catálogo não elimina ninguém, mesmo marcado como indispensável
  const b = avaliar('televisores', TV, [{ id: 'brilho', imp: 'i' }]);
  assert.equal(b.compat.length, TV.length);
});

test('os modelos apresentados têm as características indicadas', () => {
  const cs = crit('televisores', { uso: 'games', console: 'novo', dist: 't65' });
  const r = avaliar('televisores', TV, cs, { adq: 'adq_games' });
  for (const l of r.compat) { assert.equal(l.p.taxa_nativa_hz >= 100, true); assert.equal(l.p.hdmi_120, 'Sim'); assert.ok(l.p.polegadas >= 58 && l.p.polegadas <= 65); }
  assert.deepEqual(ids(r.compat), ['mini65']);
});

test('marca obrigatória, preferida e excluída', () => {
  const obrig = avaliar('televisores', TV, [{ id: 'marca', args: ['Samsung'], imp: 'i' }]);
  assert.ok(obrig.compat.every(l => l.p.marca === 'Samsung'));
  const pref = avaliar('televisores', TV, [{ id: 'marca', args: ['Samsung'], imp: 'd' }]);
  assert.equal(pref.compat.length, TV.length); assert.equal(pref.compat[0].p.marca, 'Samsung');
  const exc = avaliar('televisores', TV, [{ id: 'semmarca', args: ['Samsung', 'LG'], imp: 'i' }]);
  assert.ok(exc.compat.every(l => !['Samsung', 'LG'].includes(l.p.marca)));
});

test('orçamento sem preço verificado fica não confirmado e é respeitado quando há preço', () => {
  const sem = avaliar('televisores', TV, [{ id: 'orc', args: ['3000'], imp: 'i' }]);
  assert.equal(sem.compat.length, TV.length, 'sem nenhum preço, o orçamento não elimina'); assert.deepEqual(sem.semDado, ['orc']);
  const parcial = TV.map((p, i) => i === 0 ? { ...p, preco_min: 2500 } : p);
  const rp = avaliar('televisores', parcial, [{ id: 'orc', args: ['3000'], imp: 'i' }]);
  assert.equal(rp.compat.length, 1); assert.equal(rp.confirmar.length, TV.length - 1, 'sem preço = falta confirmar');
  const com = TV.map((p, i) => ({ ...p, preco_min: 1500 + i * 1000 }));
  const r = avaliar('televisores', com, [{ id: 'orc', args: ['3000'], imp: 'i' }]);
  assert.ok(r.compat.every(l => l.p.preco_min <= 3000) && r.compat.length === 2);
});

test('sem resultado, sugere o que flexibilizar e não remove filtros sozinho', () => {
  const cs = [{ id: 'tam', args: [24, 32], imp: 'i' }, { id: 'hz', imp: 'i' }];
  const r = avaliar('televisores', TV, cs);
  assert.equal(r.compat.length, 0);
  assert.ok(r.flex.some(f => f.c.id === 'hz' && f.ganho === 1 && f.perda));
  assert.equal(cs[1].imp, 'i', 'o critério do usuário continua como ele escolheu');
});

test('critérios vão e voltam pelo endereço (pesquisa compartilhável)', () => {
  const cs = [{ id: 'tam', args: ['50', '65'], imp: 'i' }, { id: 'marca', args: ['LG', 'Springer Midea'], imp: 'd' }, { id: 'hz', args: [], imp: 'o' }, { id: 'brilho', args: [], imp: 'x' }];
  const volta = decodificar(codificar(cs));
  assert.deepEqual(volta.map(c => [c.id, c.args, c.imp]), cs.map(c => [c.id, c.args, c.imp]));
  assert.equal(descrever('televisores', volta[1]).nome, 'Marcas: LG, Springer Midea');
  assert.deepEqual(decodificar(['lixo', 'hz.z']), []);
});

test('a comissão não influencia a ordem das recomendações', () => {
  const cs = crit('televisores', { uso: 'esportes', luz: 'misto', dist: '2.5' });
  const base = ids(avaliar('televisores', TV, cs, { adq: 'adq_esportes' }).compat);
  for (let s = 0; s < 5; s++) {
    const com = TV.map((p, i) => ({ ...p, comissao: ((i + 1) * (s + 3)) % 7, comissao_pct: Math.random() * 12, parceiro: i % 2 === 0 }));
    assert.deepEqual(ids(avaliar('televisores', com, cs, { adq: 'adq_esportes' }).compat), base);
  }
});

test('perguntas se adaptam às respostas anteriores', () => {
  assert.ok(!perguntasVisiveis('televisores', { uso: 'filmes' }).some(q => q.id === 'console'));
  assert.ok(perguntasVisiveis('televisores', { uso: 'games' }).some(q => q.id === 'console'));
  assert.ok(!perguntasVisiveis('televisores', { marcas: ['sp'] }).some(q => q.id === 'marcaimp'));
  assert.ok(perguntasVisiveis('ar-condicionado', { marcas: ['Gree'] }).some(q => q.id === 'marcaimp'));
  for (const cat of Object.keys(JORNADAS)) for (const q of JORNADAS[cat].perguntas) if (q.opcoes !== 'marcas') assert.ok(q.opcoes.length >= 2, q.id);
});

test('ar: quente e frio e tensão são respeitados; capacidade fica na faixa calculada', () => {
  const cs = crit('ar-condicionado', { amb: 'sala', area: '20', sol: 's', pessoas: '2', aparelhos: '1', aquecer: 's', tensao: '220', horas: '8' });
  const r = avaliar('ar-condicionado', AC, cs);
  const cap = cs.find(c => c.id === 'cap');
  assert.ok(r.compat.length);
  for (const l of r.compat) { assert.equal(l.p.funcao, 'Quente/Frio'); assert.equal(l.p.tensao, '220'); assert.ok(l.p.btu >= cap.args[0] && l.p.btu <= cap.args[1]); }
  assert.equal(r.compat[0].p.marca, 'Elgin', 'classe A (desejável) vem antes');
});

test('orçamento baixo sem preço puxa a faixa de entrada como desejável, sem eliminar', () => {
  const cs = crit('televisores', { uso: 'aberta', orc: '2000' });
  const fx = cs.find(c => c.id === 'faixa'); assert.ok(fx && fx.imp === 'd'); assert.deepEqual(fx.args, ['entrada']);
  const r = avaliar('televisores', TV, cs);
  assert.ok(r.compat.length >= 3);
  const primeiroComLinha = r.compat.find(l => l.p.linha); assert.equal(primeiroComLinha.p.linha, 'entrada');
});

test('ar: a capacidade seguinte não entra como alternativa compatível (sem superdimensionar)', () => {
  const cs = crit('ar-condicionado', { amb: 'quarto', area: '12', sol: 's', pessoas: '2', aparelhos: '1', tensao: '220' });
  const cap = cs.find(c => c.id === 'cap'); assert.equal(Number(cap.args[0]), Number(cap.args[1]));
  const r = avaliar('ar-condicionado', AC, cs);
  assert.ok(r.compat.every(l => l.p.btu === 12000));
});

test('videogame: 120 Hz e HDMI 2.1 só são indispensáveis para quem quer a máxima fluidez', () => {
  const imp = r => Object.fromEntries(crit('televisores', { uso: 'games', ...r }).map(c => [c.id, c.imp]));
  assert.equal(imp({ console: 'novo', expect: 'max' }).hdmi21, 'i');
  assert.equal(imp({ console: 'novo', expect: 'bom' }).hdmi21, 'd');
  assert.equal(imp({ console: 'novo', expect: 'casual' }).hdmi21, undefined);
  assert.equal(imp({ console: 'antigo' }).hz, undefined);
  assert.equal(imp({ console: 'seriess', expect: 'max' }).hz, 'i');
});

test('tamanho de tela muda com a preferência de imersão, na mesma distância', () => {
  const c = tamanhoPorDistancia(2.5, 'conforto'), e = tamanhoPorDistancia(2.5), i = tamanhoPorDistancia(2.5, 'imersao');
  assert.ok(c[1] < e[1] && e[1] < i[1]);
  assert.ok(e[0] >= 58 && e[0] <= 62, 'cerca de 30° a 2,5 m dá perto de 60"');
  assert.ok(perguntasVisiveis('televisores', { dist: '2.5' }).some(q => q.id === 'imersao'));
  assert.ok(!perguntasVisiveis('televisores', { dist: 't50' }).some(q => q.id === 'imersao'));
});

test('curadoria: grupos pequenos, sem grupos de preço sem preço verificado', () => {
  const muitos = Array.from({ length: 12 }, (_, i) => ({ ...TV[i % TV.length], id: 'x' + i, kwh_mes: 5 + i, recursos: 30 + i }));
  const cs = [{ id: 'k4', imp: 'd' }];
  const G = curadoria('televisores', avaliar('televisores', muitos, cs), cs);
  assert.ok(G.length >= 2 && G.every(g => g.itens.length <= 3 && g.itens.length >= 2));
  assert.ok(!G.some(g => ['preco', 'equilibrio'].includes(g.id)));
  const comPreco = muitos.map((p, i) => ({ ...p, preco_min: 1000 + i * 300 }));
  const G2 = curadoria('televisores', avaliar('televisores', comPreco, cs), cs);
  assert.ok(G2.some(g => g.id === 'preco'));
});

test('diferenciais mostram só o que varia entre os modelos', () => {
  const grupo = [{ funcao: 'Frio', btu: 12000, kwh_ano: 300, cap35_pct: 99 }, ...[310, 320, 330, 340, 350].map((k, i) => ({ funcao: 'Frio', btu: 12000, kwh_ano: k, cap35_pct: 90 + i }))];
  const d = diferenciais('ar-condicionado', grupo[0], grupo);
  assert.ok(!d.dif.some(t => /Só frio|12\.000/.test(t)), 'o que todos têm não vira diferencial');
  assert.ok(d.dif.some(t => /Consumo baixo/.test(t)) && d.dif.some(t => /35 °C/.test(t)));
});

test('cartões destacam primeiro o que importa para o perfil', () => {
  const grupo = TV.filter(p => p.fab);
  const esporte = diferenciais('televisores', TV[1], grupo, grupo, focoDe('televisores', [{ id: 'hz', imp: 'i' }]));
  const filme = diferenciais('televisores', TV[1], grupo, grupo, focoDe('televisores', [{ id: 'contraste', imp: 'i' }, { id: 'hdr', imp: 'd' }]));
  assert.match(esporte.dif[0], /Hz/);
  assert.match(filme.dif[0], /Tela|HDR|Dolby/);
});

test('motivo de cada alternativa e análise de pagar mais só com preço verificado', () => {
  const a = { ...TV[0], kwh_mes: 10 }, b = { ...TV[2], kwh_mes: 6 };
  const itens = [{ p: a }, { p: b }];
  assert.match(motivoNoGrupo('televisores', itens[1], itens), /menos energia|Outra tecnologia|Alternativa/);
  assert.equal(pagarMais('televisores', TV[2], TV[0]), null, 'sem preço, sem análise');
  const g = pagarMais('televisores', { ...TV[2], preco_min: 3000 }, { ...TV[0], preco_min: 4500 }, [{ id: 'hz', imp: 'd' }]);
  assert.equal(g.dif, 1500); assert.ok(g.ganhos.some(x => x.relevante && /Hz/.test(x.t)));
});

test('linhas de TV: só com ficha oficial, com o que muda em relação à linha de baixo', () => {
  const ps = [
    { marca: 'LG', fab: { serie: 'UA75' }, tecnologia_fab: 'LED', taxa_nativa_hz: 60, linha: 'entrada', polegadas: 50 },
    { marca: 'LG', fab: { serie: 'QNED85' }, tecnologia_fab: 'QNED', taxa_nativa_hz: 120, hdmi_120: 'Sim', linha: 'intermediaria', polegadas: 55 },
    { marca: 'Samsung', fab: { serie: 'Q70D' }, tecnologia_fab: 'QLED', taxa_nativa_hz: 120, hdmi_120: 'Sim', linha: 'intermediaria', polegadas: 55 },
    { marca: 'X', tecnologia_fab: 'LED', polegadas: 50 }];
  const L = linhasTV(ps);
  assert.equal(L.length, 3);
  const q = L.find(x => x.serie === 'QNED85');
  assert.ok(q.acima && q.acima.de === 'UA75' && q.acima.ganhos.some(g => /120 Hz/.test(g)));
  assert.ok(q.para.some(t => /Videogame/.test(t)));
  assert.deepEqual(q.equivalentes, ['Samsung Q70D'], 'QNED e QLED: mesma família (camada de cor)');
});

test('recursos secundários para o perfil não ganham destaque', () => {
  const grupo = [TV[0], TV[2]];
  const filme = diferenciais('televisores', TV[0], grupo, grupo, focoDe('televisores', [{ id: 'contraste', imp: 'i' }]));
  assert.ok(!filme.dif.some(t => /VRR|HDMI/.test(t)), 'filmes: recursos de jogo não aparecem');
});

test('famílias por fabricante usam o nome de mercado da marca', async () => {
  const { familiasTV } = await import('../src/jornada.mjs');
  const F = familiasTV([{ marca: 'Samsung', tecnologia_fab: 'LED' }, { marca: 'Samsung', tecnologia_fab: 'Mini LED (Neo QLED)' }, { marca: 'Philco', tecnologia_fab: 'LED' }]);
  assert.equal(F.find(f => f.marca === 'Samsung' && f.fam === 'led').nome, 'Crystal UHD');
  assert.match(F.find(f => f.fam === 'zonas').nome, /Neo QLED/);
  assert.equal(F.find(f => f.marca === 'Philco').nome, 'LED');
});
