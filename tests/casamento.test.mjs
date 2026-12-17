import test from 'node:test';
import assert from 'node:assert/strict';
import { casar, indice, codigosDoTexto, atributosDoAnuncio } from '../src/casamento.mjs';

const P = [
  { id: 'hisense-9', categoria: 'ar-condicionado', marca: 'Hisense', modelo_ui: 'AS-09TW2RLCHB00E', modelo_ue: 'AS-09TW2RLC00C', btu: 9000, tensao: '220' },
  { id: 'hisense-12', categoria: 'ar-condicionado', marca: 'Hisense', modelo_ui: 'AS-12TW2RLCHB00E', modelo_ue: 'AS-12TW2RLC00C', btu: 12000, tensao: '220' },
  { id: 'lg-a', categoria: 'geladeiras', marca: 'LG', modelo_ui: 'GN-B392PXG2', volume_l: 395, tensao: '127' },
  { id: 'lg-b', categoria: 'geladeiras', marca: 'LG', modelo_ui: 'GN-B392PXGB', volume_l: 395, tensao: '220' },
  { id: 'consul', categoria: 'geladeiras', marca: 'Consul', modelo_ui: 'CRA30FB', volume_l: 261, tensao: '127', ean: '7891129588608' },
  { id: 'baumon', categoria: 'geladeiras', marca: 'Baumon', modelo_ui: 'BD-150Q DESCRIÇÃO: BD-150Q', volume_l: 150 },
  { id: 'philco', categoria: 'lavadoras', marca: 'Philco', modelo_ui: 'PLR14A (058502005)', capacidade_kg: 14 },
];
const I = indice(P);
const C = (nome, categoria, ean = '') => casar({ nome, categoria, ean }, I);

test('códigos do anúncio', () => {
  assert.deepEqual(codigosDoTexto('Split Hisense AS-09TW2RLCHB00E 9000 BTU'), ['AS09TW2RLCHB00E']);
  assert.ok(codigosDoTexto('Geladeira LG GN B392PXG2 395 Litros').includes('GNB392PXG2'));
});

test('atributos explícitos do anúncio', () => {
  const a = atributosDoAnuncio('Ar Condicionado Split 12.000 BTUs Frio 220 Volts');
  assert.equal(a.btu, 12000); assert.equal(a.tensao, '220');
  assert.equal(atributosDoAnuncio('Refrigerador 261 Litros Bivolt').tensao, 'bivolt');
  assert.equal(atributosDoAnuncio('Lavadora 14kg').kg, 14);
});

test('EAN vincula mesmo sem código no nome', () => {
  assert.equal(C('Refrigerador Consul 263 Litros Degelo Seco', 'geladeiras', '7891129588608').produto?.id, 'consul');
});

test('código do fabricante + marca vincula', () => {
  assert.equal(C('Ar Condicionado Split Hisense AS-09TW2RLCHB00E 9000 BTUs Frio 220V', 'ar-condicionado').produto?.id, 'hisense-9');
  assert.equal(C('Lavadora Philco PLR14A 14kg', 'lavadoras').produto?.id, 'philco');
  assert.equal(C('Geladeira Baumon BD-150Q 150 Litros', 'geladeiras').produto?.id, 'baumon');
});

test('não confunde cores/versões com códigos diferentes', () => {
  assert.equal(C('Geladeira LG GN-B392PXGB 395L 220V', 'geladeiras').produto?.id, 'lg-b');
  assert.equal(C('Geladeira LG GN-B392PXG2 395L 127V', 'geladeiras').produto?.id, 'lg-a');
});

test('contradições explícitas bloqueiam', () => {
  assert.match(C('Ar Condicionado Split Hisense AS-09TW2RLCHB00E 12000 BTUs', 'ar-condicionado').motivo, /BTU/);
  assert.match(C('Geladeira LG GN-B392PXGB 395L 127V', 'geladeiras').motivo, /tensão/);
  assert.match(C('Refrigerador Consul 410 Litros', 'geladeiras', '7891129588608').motivo, /litros/);
});

test('peças, componentes e usados nunca entram', () => {
  assert.match(C('Evaporadora Hisense AS-09TW2RLCHB00E 9000 BTUs', 'ar-condicionado').motivo, /componente/);
  assert.match(C('Placa Eletrônica Geladeira LG GN-B392PXGB', 'geladeiras').motivo, /peça/);
  assert.match(C('Lavadora Philco PLR14A 14kg Usada', 'lavadoras').motivo, /usado/);
});

test('marca diferente e anúncio sem código não vinculam', () => {
  assert.match(C('Ar Condicionado Split Midea AS-09TW2RLCHB00E', 'ar-condicionado').motivo, /marca/);
  assert.match(C('Split Hisense HW 9k 220 F Hi Effic', 'ar-condicionado').motivo, /sem EAN/);
});

test('ar-condicionado: código só da evaporadora exige anúncio de conjunto', () => {
  assert.equal(C('Hisense AS-09TW2RLCHB00E 9000 BTUs', 'ar-condicionado').motivo, 'anúncio de ar-condicionado sem indicação de conjunto completo');
  assert.equal(C('Hisense AS-09TW2RLCHB00E / AS-09TW2RLC00C 9000 BTUs', 'ar-condicionado').produto?.id, 'hisense-9');
});

test('marca com razão social não casa por palavra genérica', () => {
  const I2 = indice([{ id: 'elx', categoria: 'geladeiras', marca: 'Electrolux Do Brasil S.A', modelo_ui: 'DC35A', volume_l: 260 }, { id: 'elx2', categoria: 'geladeiras', marca: 'Electrolux Do Brasil S.A', modelo_ui: 'TF56SX', volume_l: 474 }]);
  assert.equal(casar({ nome: 'Refrigerador Electrolux TF56SX 474 Litros', categoria: 'geladeiras' }, I2).produto?.id, 'elx2');
  assert.match(casar({ nome: 'Geladeira Brastemp DO TF56SX', categoria: 'geladeiras' }, I2).motivo, /marca/);
});

test('EAN de outra marca declarada pela loja não vincula (Vix x EOS)', async () => {
  const { indice, casar } = await import('../src/casamento.mjs');
  const idx = indice([{ id: 'eos-eas30001ifi', marca: 'EOS', categoria: 'ar-condicionado', modelo_ui: 'EAS30001IFI', ean: '7898753561281', btu: 24000 }]);
  const r = casar({ nome: 'Ar Condicionado Split Inverter Vix 24000 BTUs Frio AS-24TW2RBBDK03 – 220 Volts', marca: 'Vix', ean: '7898753561281', categoria: 'ar-condicionado' }, idx);
  assert.ok(!r.produto, JSON.stringify(r));
});
