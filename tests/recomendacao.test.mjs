// Ordenação "Mais completas" e textos de indicação: baseadas só em dados declarados, sem nota inventada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RECURSOS, METODOLOGIA } from '../src/metodologia.mjs';
import { nomeComercial, indicado } from '../src/nomes.mjs';

test('TV sem ficha do fabricante não recebe índice de recursos', () => {
  assert.equal(RECURSOS.televisores({ polegadas: 55, kwh_mes: 9 }), null);
});
test('OLED com 120 Hz e HDMI 2.1 fica acima de LED básico', () => {
  const oled = RECURSOS.televisores({ tecnologia_fab: 'OLED', taxa_nativa_hz: 120, hdmi_120: 'Sim', vrr: 'Sim', resolucao_fab: '4K' });
  const led = RECURSOS.televisores({ tecnologia_fab: 'LED', taxa_nativa_hz: 60, resolucao_fab: '4K' });
  assert.ok(oled.v > led.v); assert.match(oled.t, /OLED/);
});
test('ordem padrão de todas as categorias é a adequação, não consumo nem quantidade de recursos', () => {
  for (const c of Object.keys(METODOLOGIA)) assert.equal(METODOLOGIA[c].rankings[0].id, 'recomendadas', c);
});
test('nome comercial e indicação em linguagem simples', () => {
  assert.equal(nomeComercial({ marca: 'LG', polegadas: 55, fab: { serie: 'OLEDC4PS' } }, 'televisores'), 'LG OLEDC4PS 55"');
  assert.equal(nomeComercial({ marca: 'Brastemp', volume_l: 375, degelo: 'Frost Free' }, 'geladeiras'), 'Geladeira Brastemp 375 L Frost Free');
  assert.equal(indicado({ volume_l: 375 }, 'geladeiras'), 'família de 3 ou 4');
  assert.equal(indicado({ tecnologia_fab: 'OLED', taxa_nativa_hz: 60 }, 'televisores'), 'filmes na sala escura');
});

import { ADEQUACAO, PERFIS, opcoes } from '../src/adequacao.mjs';
const tv = (o) => ({ polegadas: 55, resolucao_fab: '4K', kwh_mes: 10, ...o });
const oled8k = tv({ tecnologia_fab: 'OLED', resolucao_fab: '8K', taxa_nativa_hz: 120, hdmi_120: 'Sim', vrr: 'Sim', dolby_vision: 'Sim' });
const qled = tv({ tecnologia_fab: 'QLED', taxa_nativa_hz: 60 });
const qledGame = tv({ tecnologia_fab: 'QLED', taxa_nativa_hz: 120, hdmi_120: 'Sim', vrr: 'Sim' });
const ledFHD = tv({ tecnologia_fab: 'LED', resolucao_fab: 'Full HD' });
test('o mais completo não é o mais indicado para quem vê TV aberta com orçamento médio', () => {
  const g = { grupo: [oled8k, qled, qledGame, ledFHD] }, P = PERFIS.televisores.geral;
  assert.ok(ADEQUACAO.televisores(qledGame, P, g).v > ADEQUACAO.televisores(oled8k, P, g).v);
  assert.ok(ADEQUACAO.televisores(oled8k, P, g).alertas.some(t => /8K/.test(t)));
});
test('para PS5, 120 Hz e HDMI 2.1 pesam mais que a tecnologia da tela', () => {
  const g = { grupo: [qled, qledGame] }, P = PERFIS.televisores.games;
  assert.ok(ADEQUACAO.televisores(qledGame, P, g).v > ADEQUACAO.televisores(qled, P, g).v + 20);
});
test('para filmes no escuro com orçamento alto, OLED vence', () => {
  const g = { grupo: [oled8k, qledGame] }, P = { ...PERFIS.televisores.filmes };
  const oled4k = tv({ tecnologia_fab: 'OLED', taxa_nativa_hz: 120, hdmi_120: 'Sim' });
  assert.ok(ADEQUACAO.televisores(oled4k, P, g).v > ADEQUACAO.televisores(qledGame, P, g).v);
});
test('sem a ficha do fabricante, a adequação não passa de 50', () => {
  assert.ok(ADEQUACAO.televisores(tv({}), PERFIS.televisores.geral, {}).v <= 50);
});
test('preço verificado entra na conta quando existe', () => {
  const a = tv({ tecnologia_fab: 'QLED', preco_min: 2000 }), b = tv({ tecnologia_fab: 'QLED', preco_min: 3500 }), c2 = tv({ tecnologia_fab: 'QLED', preco_min: 2800 });
  const g = { grupo: [a, b, c2] }, P = PERFIS.televisores.geral;
  assert.ok(ADEQUACAO.televisores(a, P, g).v > ADEQUACAO.televisores(b, P, g).v);
});
test('opções: mais indicada, mais simples e superior', () => {
  const P = PERFIS.televisores.geral, lista = [qledGame, qled, oled8k, ledFHD].map(x => ({ ...x }));
  const av = q => ADEQUACAO.televisores(q, P, { grupo: lista });
  lista.sort((x, y) => av(y).v - av(x).v);
  const o = opcoes(lista, av);
  assert.equal(o[0].tipo, 'melhor');
  assert.ok(o.some(x => x.tipo === 'superior'));
});
