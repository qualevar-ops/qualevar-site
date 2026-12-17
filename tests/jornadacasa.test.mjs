// Jornada de geladeiras, lavadoras (com lava e seca) e micro-ondas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JORNADAS, avaliar, curadoria, descrever, perguntasVisiveis, EXPLICA, CRITERIOS } from '../src/jornada.mjs';

const G = [
  { id: 'g1', marca: 'A', tipo: 'Geladeira duplex ou combinada', volume_l: 380, degelo: 'Frost Free', freezer_estrelas: 3, kwh_mes: 38, classe: 'A', tensao: '220', retencao_h: 12, adequacao: 60 },
  { id: 'g2', marca: 'B', tipo: 'Geladeira de uma porta', volume_l: 260, degelo: 'Manual', kwh_mes: 25, classe: 'A', tensao: '127', adequacao: 50 },
  { id: 'g3', marca: 'C', tipo: 'Frigobar', volume_l: 90, degelo: 'Manual', kwh_mes: 18, classe: 'B', tensao: 'Bivolt', adequacao: 40 },
  { id: 'g4', marca: 'A', tipo: 'Geladeira duplex ou combinada', volume_l: 450, degelo: 'Frost Free', freezer_estrelas: 3, kwh_mes: 45, classe: 'B', tensao: 'Bivolt', adequacao: 55 },
];
const L = [
  { id: 'l1', marca: 'A', tipo: 'Automática de abertura superior', capacidade_kg: 13, agua_kg: 12, umidade_pct: 60, lavagem: 1.0, classe: 'A', tensao: '127', adequacao: 50 },
  { id: 'l2', marca: 'B', tipo: 'Lava e seca', capacidade_kg: 12, agua_kg: 7, umidade_pct: 50, lavagem: 1.1, classe: 'A', tensao: '220', adequacao: 55 },
  { id: 'l3', marca: 'C', tipo: 'Semiautomática (tanquinho)', capacidade_kg: 12, agua_kg: 15, classe: 'B', tensao: '127', adequacao: 30 },
  { id: 'l4', marca: 'A', tipo: 'Automática de abertura frontal', capacidade_kg: 9, agua_kg: 6, umidade_pct: 45, lavagem: 1.2, classe: 'A', tensao: '220', adequacao: 60 },
];

test('cada critério das novas categorias tem explicação em três níveis', () => {
  for (const cat of ['geladeiras', 'lavadoras', 'micro-ondas']) for (const [id, d] of Object.entries(CRITERIOS[cat])) {
    const e = EXPLICA[cat][d.exp]; assert.ok(e && e.n1 && e.n2 && e.n3, `${cat}/${id} → ${d.exp}`);
  }
});

test('geladeira: pessoas e freezer viram capacidade e tipo; frigobar só para apoio', () => {
  const cs = JORNADAS.geladeiras.criterios({ pessoas: '4', compras: 'quinzenal', freezer: 'muito', degelo: 's', tensao: '220' });
  const r = avaliar('geladeiras', G, cs);
  assert.deepEqual(r.compat.map(l => l.p.id), ['g1', 'g4'], 'duplex, frost free, 300–470 L, tensão 220 ou bivolt');
  const apoio = avaliar('geladeiras', G, JORNADAS.geladeiras.criterios({ pessoas: 'apoio' }));
  assert.deepEqual(apoio.compat.map(l => l.p.id), ['g3']);
  assert.ok(!perguntasVisiveis('geladeiras', { pessoas: 'apoio' }).some(q => q.id === 'freezer'));
});

test('lavadora: sem lugar para secar vira lava e seca; tanquinho só quando a pessoa aceita', () => {
  const ls = avaliar('lavadoras', L, JORNADAS.lavadoras.criterios({ pessoas: '4', secar: 'nao' }, { base: L }));
  assert.deepEqual(ls.compat.map(l => l.p.id), ['l2']);
  const sem = JORNADAS.lavadoras.criterios({ pessoas: '4' }, { base: L }).find(c => c.id === 'tipo');
  assert.ok(!sem.args.includes('tanquinho'));
  const custo = JORNADAS.lavadoras.criterios({ pessoas: '4', pri: 'custo' }, { base: L }).find(c => c.id === 'tipo');
  assert.ok(custo.args.includes('tanquinho'));
  const agua = JORNADAS.lavadoras.criterios({ pessoas: '4', pri: 'agua' }, { base: L }).find(c => c.id === 'agua');
  assert.ok(agua && Number(agua.args[0]) > 0, 'limiar de água vem da mediana do catálogo');
  assert.match(descrever('lavadoras', agua).tec, /metade mais econômica/);
});

test('micro-ondas: cozinhar pede potência; tamanho vira faixa de litros', () => {
  const M = [{ id: 'm1', volume_l: 20, potencia_w: 700, eficiencia_pct: 50 }, { id: 'm2', volume_l: 32, potencia_w: 1100, eficiencia_pct: 55 }, { id: 'm3', volume_l: 35, potencia_w: 900, eficiencia_pct: 52 }];
  const cs = JORNADAS['micro-ondas'].criterios({ uso: 'cozinhar', tamanho: 'g' }, { base: M });
  assert.ok(cs.some(c => c.id === 'pot' && c.imp === 'd'));
  const r = avaliar('micro-ondas', M, cs);
  assert.ok(r.compat.every(l => l.p.volume_l >= 30));
});

test('curadoria das novas categorias usa só dados oficiais, em grupos pequenos', () => {
  const muitos = Array.from({ length: 10 }, (_, i) => ({ ...L[i % 2 ? 0 : 3], id: 'x' + i, marca: 'M' + i, agua_kg: 6 + i, umidade_pct: 40 + i, lavagem: 1 + i / 20 }));
  const cs = [{ id: 'kg', args: [8, 14], imp: 'i' }];
  const Gs = curadoria('lavadoras', avaliar('lavadoras', muitos, cs), cs);
  assert.ok(Gs.some(g => g.id === 'agua') && Gs.every(g => g.itens.length <= 3));
  assert.ok(!Gs.some(g => g.id === 'preco'));
});
