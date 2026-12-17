import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSISTENTES } from '../src/assistente.mjs';
import { METODOLOGIA, telaParaDistancia, destaquesDe, percentil } from '../src/metodologia.mjs';

const tvs = [32, 43, 50, 55, 55, 65, 75].map((s, i) => ({ id: 't' + i, nome: 'T' + i, marca: 'M', modelo_ui: 'X' + i, polegadas: s, kwh_mes: 5 + i, tecnologia: i % 2 ? 'QLED' : 'LED', resolucao: s >= 43 ? '4K' : 'HD' }));

test('tamanho de TV pela distância segue 30° a 40° de ângulo', () => {
  assert.deepEqual(telaParaDistancia(2.5), { min: 61, max: 82 });
});

test('assistente de TV: tamanho, orçamento e o que não pagar', () => {
  const r = ASSISTENTES.televisores.avaliar({ uso: 'aberta', dist: 2.25, luz: 'misto', game: 'nao', orc: 'entrada' }, { produtos: tvs });
  assert.ok(r.produtos.every(p => p.polegadas >= 50 && p.polegadas <= 55), 'orçamento de entrada limita a 55"');
  assert.ok(r.naoPagar.some(n => n.titulo === '120 Hz'), 'sem videogame nem esporte, 120 Hz não vale pagar a mais');
  const g = ASSISTENTES.televisores.avaliar({ uso: 'games', dist: 2.25, luz: 'escuro', game: 'novo', orc: 'premium' }, { produtos: tvs });
  assert.ok(g.prioridades.some(p => /120 Hz nativos e HDMI 2.1/.test(p.titulo)));
  assert.ok(!g.naoPagar.some(n => n.titulo === '120 Hz'));
});

test('assistente de geladeira respeita tipo, tamanho e frost free', () => {
  const ps = [['Geladeira duplex ou combinada', 400, 'Frost Free', 30], ['Geladeira duplex ou combinada', 420, 'Manual', 25], ['Geladeira de uma porta', 260, 'Manual', 20], ['Geladeira duplex ou combinada', 380, 'Frost Free', 28]]
    .map(([tipo, volume_l, degelo, kwh_mes], i) => ({ id: 'g' + i, nome: 'G' + i, tipo, volume_l, degelo, kwh_mes, etiqueta: 'Etiqueta atual' }));
  const r = ASSISTENTES.geladeiras.avaliar({ pessoas: 4, tipo: 'tanto', freezer: 'muito', luz: 'nao', frost: 'nao' }, { produtos: ps });
  assert.deepEqual(r.produtos.map(p => p.id), ['g3', 'g0']);
});

test('assistente de ar-condicionado calcula BTU e não inventa acima da base', () => {
  const ps = [9000, 12000, 18000].map((btu, i) => ({ id: 'a' + i, btu, funcao: 'Frio', kwh_ano: 300 + i * 100, idrs: 7, cap35_pct: 95 }));
  const r = ASSISTENTES['ar-condicionado'].avaliar({ area: 15, sol: 'nao', pessoas: 2, horas: 8, calor: 'nao', quente: 'nao' }, { produtos: ps });
  assert.match(r.titulo, /12\.000/);
  const g = ASSISTENTES['ar-condicionado'].avaliar({ area: 32, sol: 'sim', pessoas: 4, horas: 8, calor: 'nao', quente: 'nao' }, { produtos: ps });
  assert.equal(g.produtos.length, 0);
});

test('destaques e limitações só saem dos dados do grupo', () => {
  const cat = { id: 'lavadoras', atributos: [{ id: 'lavagem', label: 'Lavagem', tipo: 'numero' }, { id: 'agua_kg', label: 'Água', tipo: 'numero', unidade: 'L/kg' }] };
  const itens = [0.8, 0.85, 0.9, 0.95, 1.0, 1.02].map((lavagem, i) => ({ id: 'l' + i, lavagem, agua_kg: 10 - i }));
  assert.equal(percentil(itens[5], itens, 'lavagem', 'desc'), 1);
  const d = destaquesDe(itens[5], itens, cat);
  assert.ok(d.destaques.some(x => x.ranking === 'lavam-melhor'));
  const pior = destaquesDe(itens[0], itens, cat);
  assert.ok(pior.limites.some(t => /Lava menos/.test(t)));
  for (const m of Object.values(METODOLOGIA)) for (const r of m.rankings) assert.ok(r.explica && r.fraco, r.id);
});

import { enriquecer, serieDe, carregarSeries } from '../src/fabricantes.mjs';
test('ficha do fabricante casa pela série e não sobrescreve dado oficial', () => {
  const json = { coletado_em: '2026-12-03', series: [
    { marca: 'Samsung', serie: 'QN90F', padrao: '^QN\\d{2,3}QN90F', campos: { taxa_nativa_hz: 120 }, url: 'u1' },
    { marca: 'Samsung', serie: 'QN90FA', padrao: '^QN\\d{2,3}QN90FA', campos: { taxa_nativa_hz: 144, polegadas: 99 }, url: 'u2' },
    { marca: 'LG', serie: 'UA8550PS', padrao: '^\\d{2,3}UA8550PS', campos: { tecnologia_fab: 'LED', resolucao_fab: '4K' }, url: 'u3' }] };
  const ps = [{ id: 'a', marca: 'Samsung', modelo_ui: 'QN55QN90FAGXZD', polegadas: 55 }, { id: 'b', marca: 'LG', modelo_ui: '65UA8550PSA', resolucao: 'Full HD' }, { id: 'c', marca: 'Philco', modelo_ui: 'PTV55' }];
  const r = enriquecer(ps, json);
  assert.equal(r.enriquecidos, 2);
  assert.equal(ps[0].taxa_nativa_hz, 144, 'padrão mais específico vence');
  assert.equal(ps[0].polegadas, 55, 'dado oficial não é sobrescrito');
  assert.equal(ps[1].tela, 'LED'); assert.equal(ps[1].resolucao_tela, '4K');
  assert.equal(r.avisos.length, 1, 'divergência de resolução vira aviso');
  assert.equal(ps[2].fab, undefined);
});
