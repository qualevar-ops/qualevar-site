// Linhas comerciais identificadas pelo código do modelo, com evidência.
import test from 'node:test';
import assert from 'node:assert/strict';
import { linhaDe, linhasCategoria, LINHAS } from '../src/linhas.mjs';

test('cada regra de linha tem fonte', () => { for (const l of LINHAS['ar-condicionado']) assert.match(l.ev, /^https:\/\//); });

test('linha só por regra confirmada; código parecido sem regra fica sem linha', () => {
  assert.equal(linhaDe('ar-condicionado', { marca: 'LG', modelo_ui: 'S3NQ09AA31A' }).linha, 'Dual Inverter Voice');
  assert.equal(linhaDe('ar-condicionado', { marca: 'Springer Midea', modelo_ui: '42AGVCI12M5' }).linha, 'Xtreme Save Connect');
  assert.equal(linhaDe('ar-condicionado', { marca: 'Springer Midea', modelo_ui: '42AGVQB12M5' }), null);
  assert.equal(linhaDe('ar-condicionado', { marca: 'Gree', modelo_ui: 'GWC09ATAXA' }), null);
  assert.equal(linhaDe('ar-condicionado', { marca: 'Elgin', modelo_ui: 'HJQI12C2WG' }).linha, 'Eco Inverter III');
});

test('resumo por linha compara eficiência medida e sugere comparáveis de outras marcas', () => {
  const rec = [
    ...[9000, 12000, 18000].map((b, i) => ({ marca: 'LG', modelo_ui: `S3NQ${b / 1000}AA31A`.replace('9AA', '09AA'), btu: b, idrs: 7, funcao: 'Frio', classe: 'A' })),
    ...[9000, 12000, 18000].map(b => ({ marca: 'Electrolux', modelo_ui: `JI${String(b / 1000).padStart(2, '0')}F`, btu: b, idrs: 7.1, funcao: 'Frio', classe: 'A' })),
    ...[9000, 12000, 18000].map(b => ({ marca: 'Electrolux', modelo_ui: `NI${String(b / 1000).padStart(2, '0')}F`, btu: b, idrs: 5, funcao: 'Quente/Frio', classe: 'B' })),
    ...[9000, 12000, 18000].map(b => ({ marca: 'Gree', modelo_ui: 'GWC' + b, btu: b, idrs: 5, funcao: 'Frio', classe: 'B' })),
  ];
  const L = linhasCategoria('ar-condicionado', rec);
  const lg = L.find(x => x.marca === 'LG'), cad = L.find(x => x.linha === 'Color Adapt'), max = L.find(x => x.linha === 'MaxComfort Full Inverter');
  assert.equal(lg.eficiencia, 'acima');
  assert.equal(max.eficiencia, 'abaixo');
  assert.deepEqual(lg.equivalentes, ['Electrolux Color Adapt']);
  assert.ok(!cad.equivalentes.includes('Electrolux MaxComfort Full Inverter'));
  assert.equal(max.qf, 3);
});
