import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { gramas, marcaDe, creatinaDe, wheyDe, relogioDe, adequacao, recomendar, deduplicar, portao, PERGUNTAS, CATEGORIAS_WELLNESS } from '../src/wellness.mjs';
import { montar, relatorio, criterios } from '../scripts/wellness.mjs';

test('gramas: formatos do rótulo', () => {
  assert.equal(gramas('600 g'), 600); assert.equal(gramas('5.0g'), 5); assert.equal(gramas('1.0 scoop (3.5 g)'), 3.5);
  assert.equal(gramas('1 portion (3 g)'), 3); assert.equal(gramas('1 kg'), 1000); assert.equal(gramas('2,5kg'), 2500);
  assert.equal(gramas(''), null); assert.equal(gramas('sem número'), null);
});

test('marca vem do campo ou do sufixo do nome', () => {
  assert.equal(marcaDe('', 'Pure Creatina Dark Lab - Dark Lab'), 'Dark Lab');
  assert.equal(marcaDe('Soldiers Nutrition', 'x'), 'Soldiers');
  assert.equal(marcaDe('', 'Creatina'), null);
});

test('creatina: pura, monoidratada e doses', () => {
  const p = creatinaDe({ gtin: '7890000000011', nome: 'Creatina Monohidratada', marca: 'Marca A', quantidade: '300 g', porcao: '3 g', ingredientes: 'Creatina monohidratada' });
  assert.equal(p.tipo, 'monoidratada'); assert.equal(p.pura, true); assert.equal(p.doses, 100); assert.equal(p.recomendavel, true);
  const q = creatinaDe({ nome: 'Creatina', marca: '', porcao: '3 g' });
  assert.equal(q.recomendavel, false); assert.ok(q.faltando.includes('marca'));
  assert.ok(adequacao(q).v <= 50, 'sem dados não passa de 50');
});

test('whey: concentração, tipo e coerência', () => {
  const p = wheyDe({ gtin: '7890000000028', nome: 'Whey Isolado e Hidrolisado', marca: 'Mu', quantidade: '450g', porcao: '27g', proteina_100g: 81.48, proteina_porcao: 22 });
  assert.equal(p.tipo, 'hidrolisado'); assert.equal(p.concentracao_pct, 81); assert.equal(p.doses, 16); assert.equal(p.recomendavel, true);
  const ruim = wheyDe({ gtin: '7890000000035', nome: 'Whey', marca: 'X', porcao: '30 g', proteina_100g: 70, proteina_porcao: 10 });
  assert.ok(ruim.inconsistencias.length); assert.equal(ruim.recomendavel, false);
  const blend = wheyDe({ nome: 'Whey 3W', marca: 'Y', porcao: '30 g', proteina_100g: 70, proteina_porcao: 21 });
  assert.match(blend.tipo, /blend/);
});

test('whey: perfil com lactose favorece zero lactose e isolado', () => {
  const z = wheyDe({ gtin: '7890000000042', nome: 'Whey Zero Lactose', marca: 'A', porcao: '30 g', proteina_100g: 75, proteina_porcao: 22.5 });
  const c = wheyDe({ gtin: '7890000000059', nome: 'Whey Concentrado', marca: 'B', porcao: '30 g', proteina_100g: 75, proteina_porcao: 22.5 });
  const top = recomendar([c, z], { lactose: 'sim' });
  assert.equal(top[0].p.marca, 'A');
});

test('relógios: só marcas identificáveis e nunca recomendável sem ficha', () => {
  const r = relogioDe({ fabricante: 'GARMIN INTERNATIONAL INC.', modelo: 'A04714', nome_comercial: 'FORERUNNER 165', homologacao: '123', data: '01/12/2025' });
  assert.equal(r.marca, 'Garmin'); assert.equal(r.recomendavel, false); assert.equal(r.nome, 'Forerunner 165');
  assert.equal(relogioDe({ fabricante: 'Shenzhen Qualquer Co.', modelo: 'X1', nome_comercial: 'Smart Watch' }), null);
});

test('tênis: pisada pronada prefere estabilidade', () => {
  const base = { categoria: 'tenis-corrida', marca: 'M', recomendavel: true, amortecimento: 'alto', superficie: 'asfalto', inconsistencias: [] };
  const est = { ...base, id: 'e', nome: 'E', estabilidade: 'estabilidade' }, neu = { ...base, id: 'n', nome: 'N', estabilidade: 'neutro' };
  assert.equal(recomendar([neu, est], { pisada: 'pronada', distancia: 'longa', peso: 'medio', piso: 'asfalto' })[0].p.id, 'e');
});

test('deduplicação e portão', () => {
  const a = creatinaDe({ gtin: '9', nome: 'Creatina', marca: 'A', porcao: '3 g' }), b = creatinaDe({ gtin: '9', nome: 'Creatina', marca: 'A', porcao: '3 g', quantidade: '300 g' });
  const d = deduplicar([a, b]); assert.equal(d.length, 1); assert.equal(d[0].embalagem_g, 300);
  const g = portao('creatina', d); assert.equal(g.aprovado, false); assert.ok(g.motivos.length);
});

test('assistentes e critérios existem para as 4 categorias', () => {
  for (const c of CATEGORIAS_WELLNESS) { assert.ok(PERGUNTAS[c].length >= 3); assert.ok(criterios(c).length >= 3); for (const q of PERGUNTAS[c]) assert.ok(q.opcoes.length >= 2); }
});

test('catálogo real: monta sem erro e sem termos proibidos', () => {
  const cats = montar('.');
  for (const c of CATEGORIAS_WELLNESS) assert.ok(Array.isArray(cats[c]));
  const txt = JSON.stringify(cats) + relatorio(cats);
  const _PB = new Set(['adafb449e23d0fef21afb8f6', '3920c0b91673b170427c3a4f', 'b6e3d8099a059c3000528c38', '0c9453f9cd26d56ee3eb86fa']); // termos pessoais, só em hash
  const palavras = String(txt).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{4,}/g) || [];
  assert.ok(!palavras.some(w => _PB.has(crypto.createHash('sha256').update(w).digest('hex').slice(0, 24))), 'nenhum dado pessoal do responsável');
  assert.doesNotMatch(relatorio(cats), /R\$/);
  for (const c of CATEGORIAS_WELLNESS) for (const p of cats[c]) for (const o of p.ofertas || []) assert.ok(!o.preco || o.coletado_em, 'preço sempre com data de coleta');
  if (fs.existsSync('data/catalogos/off-whey.json')) assert.ok(cats['whey-protein'].length > 0);
});

import { custoEfetivo, saborDe, familiaDe, gtinBrasil, normalizarFicha, definitivo, validarRotulo } from '../src/wellness.mjs';
test('venda no Brasil: prefixo 789/790 é só indício; definitivo exige venda confirmada e rótulo validado', () => {
  assert.equal(gtinBrasil('7898384808649'), true);
  const w = wheyDe({ gtin: '7898384808649', nome: 'Whey', marca: 'X', porcao: '30 g', proteina_100g: 80, proteina_porcao: 24 });
  assert.equal(w.venda, 'indicio'); assert.equal(definitivo(w), false);
  w.venda = 'confirmada'; assert.equal(definitivo(w), false, 'sem validação do rótulo');
  validarRotulo(w, { porcao_g: 30, proteina_porcao_g: 24, fonte: { id: 'fabricante' } });
  assert.equal(w.validacao, 'validado'); assert.equal(definitivo(w), true);
  const imp = wheyDe({ gtin: '0631656703290', nome: 'Whey', marca: 'X', porcao: '30 g', proteina_100g: 80, proteina_porcao: 24 });
  assert.equal(imp.venda, null);
});
test('validação: divergência acima de 5% é registrada e o fabricante prevalece', () => {
  const w = wheyDe({ gtin: '7890000000066', nome: 'Whey', marca: 'X', porcao: '30 g', proteina_100g: 80, proteina_porcao: 24 });
  validarRotulo(w, { porcao_g: 30, proteina_porcao_g: 20 });
  assert.equal(w.validacao, 'divergente'); assert.equal(w.proteina_porcao_g, 20); assert.equal(w.concentracao_pct, 67);
});
test('relógio homologado na Anatel não tem venda confirmada', () => {
  const r = relogioDe({ fabricante: 'GARMIN INTERNATIONAL INC.', modelo: 'A1', nome_comercial: 'Forerunner 265' });
  assert.equal(r.venda, 'indicio'); assert.equal(definitivo(r), false);
});
test('variações: sabor e família', () => {
  assert.equal(saborDe('Whey Protein Concentrado Dux Baunilha - 900g'), 'baunilha');
  assert.equal(familiaDe('Dux', 'Whey Protein Concentrado Baunilha 900g'), familiaDe('Dux', 'Whey Protein Concentrado Chocolate 450 g'));
});
test('custo efetivo só com preço recente', () => {
  const agora = Date.parse('2026-12-16T15:00:00Z');
  const w = { categoria: 'whey-protein', embalagem_g: 900, concentracao_pct: 80, ofertas: [{ loja: 'L', preco: 144, coletado_em: '2026-12-16T09:00:00Z' }] };
  assert.equal(custoEfetivo(w, agora).valor, 20); // 144 / 720 g * 100
  assert.equal(custoEfetivo(w, agora).por_25g, 5);
  const velho = { ...w, ofertas: [{ loja: 'L', preco: 144, coletado_em: '2026-12-10T09:00:00Z' }] };
  assert.equal(custoEfetivo(velho, agora), null);
  const c = { categoria: 'creatina', pura: true, embalagem_g: 300, porcao_g: 3, ofertas: [{ loja: 'L', preco: 90, coletado_em: '2026-12-16T09:00:00Z' }] };
  assert.deepEqual([custoEfetivo(c, agora).valor, custoEfetivo(c, agora).valor_100g, custoEfetivo(c, agora).por_dose], [0.3, 30, 0.9]);
  assert.equal(custoEfetivo(c, agora, 5).por_dose, 1.5, 'dose escolhida pelo usuário');
  const mist = { ...c, pura: false }; assert.equal(custoEfetivo(mist, agora), null, 'composição desconhecida não calcula');
  const decl = { ...c, pura: false, creatina_porcao_g: 3, porcao_g: 6 }; assert.equal(custoEfetivo(decl, agora).valor, 0.6, 'metade do pó é creatina');
});
test('ficha de relógio: Sim/Não viram booleanos', () => {
  assert.deepEqual(normalizarFicha({ gps: 'Sim', natacao: 'Não', frequencia_pulso: 'Yes' }), { gps: true, natacao: false, frequencia_pulso: true });
});
import os from 'node:os'; import path from 'node:path';
test('ofertas: casa por EAN ou por nome idêntico; kit/combo nunca casa', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-')); fs.mkdirSync(`${d}/data/catalogos`, { recursive: true }); fs.mkdirSync(`${d}/data/ofertas`, { recursive: true });
  const agora = new Date().toISOString();
  fs.writeFileSync(`${d}/data/catalogos/off-creatina.json`, JSON.stringify({ coletado_em: '2026-12-10', registros: [
    { gtin: '7898384808649', nome: 'Creatina Monohidratada e Micronizada', marca: 'Soldiers Nutrition', quantidade: '600 g', porcao: '3 g', ingredientes: 'Creatina monohidratada' },
    { gtin: '7890000000100', nome: 'Creatina Monohidratada', marca: 'Outra', quantidade: '300 g', porcao: '3 g' }] }));
  fs.writeFileSync(`${d}/data/ofertas/ofertas.json`, JSON.stringify({ ofertas: [
    { loja: 'L', nome: 'Creatina Monohidratada Micronizada 600g Soldiers Nutrition', marca: 'Soldiers Nutrition', preco: 90, categoria: 'creatina', coletado_em: agora },
    { loja: 'L', nome: 'Kit Whey 1kg + Creatina Monohidratada 300g', marca: 'Outra', preco: 150, categoria: 'creatina', coletado_em: agora },
    { loja: 'L', nome: 'Creatina Monohidratada 300g Outra', marca: 'Outra', preco: 50, categoria: 'creatina', coletado_em: agora, ean: '7890000000100' }] }));
  const cats = montar(d);
  const s = cats.creatina.find((p) => p.marca === 'Soldiers'), o = cats.creatina.find((p) => p.marca === 'Outra' && p.gtin);
  assert.equal(s.ofertas[0].casamento, 'nome'); assert.equal(s.venda, 'confirmada');
  assert.equal(o.ofertas.length, 1, 'o kit não entra'); assert.equal(o.ofertas[0].casamento, 'ean');
});
test('definitivo: preço recente não é obrigatório; comercialização comprovada é', () => {
  const w = wheyDe({ gtin: '7890000000073', nome: 'Whey', marca: 'X', porcao: '30 g', proteina_100g: 80, proteina_porcao: 24 });
  validarRotulo(w, { porcao_g: 30, proteina_porcao_g: 24 });
  w.venda = 'catalogo'; assert.equal(definitivo(w), true);
  w.venda = 'indicio'; assert.equal(definitivo(w), false);
  validarRotulo(w, { porcao_g: 30, proteina_porcao_g: 24, vende_no_brasil: true }); assert.equal(w.venda, 'fabricante'); assert.equal(definitivo(w), true);
});
