// Combinação de fontes por EAN/GTIN e código do fabricante.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gtin, codigo, chaves, combinar, explicarDiferenca } from '../src/fontes.mjs';

const H = (h) => new Date(Date.parse('2026-12-09T12:00:00Z') - h * 36e5).toISOString();
const agora = Date.parse('2026-12-09T12:00:00Z');

test('GTIN: valida dígito verificador e normaliza para 14 dígitos', () => {
  assert.equal(gtin('4006381333932'), null); // dígito errado
  assert.equal(gtin('4006381333931'), '04006381333931');
  assert.equal(gtin('0 4006381 33393 1'), '04006381333931');
  assert.equal(gtin('036000291452'), '00036000291452'); // UPC-A
  assert.equal(gtin('0000000000000'), null);
  assert.equal(gtin('123'), null);
});

test('código do fabricante ignora separadores e só remove sufixo informado', () => {
  assert.equal(codigo('qn55-q70c.a'), 'QN55Q70CA');
  assert.equal(codigo('AR12CVHZAWKNAZ', { sufixos: ['AZ'] }), 'AR12CVHZAWKN');
  assert.equal(codigo('AR12CVHZAWKNAZ'), 'AR12CVHZAWKNAZ');
});

test('chaves: GTIN primeiro, depois marca + código', () => {
  assert.deepEqual(chaves({ ean: '4006381333931', marca: 'LG Electronics', codigo: 'oled55-c4' }), ['g:04006381333931', 'm:LG:OLED55C4']);
});

const P = [{ id: 'a', marca: 'Samsung', codigo: 'QN55Q70C', gtin: '4006381333931' }, { id: 'b', marca: 'LG', codigo: '55UR8750' }];

test('combina por GTIN e por código; respeita papéis autorizados de cada fonte', () => {
  const { porProduto, avisos } = combinar(P, [
    { fonte: 'awin', papel: 'preco', gtin: '4006381333931', dados: { valor: 3299, loja: 'X' }, coletado_em: H(2) },
    { fonte: 'lomadee', papel: 'preco', marca: 'samsung', codigo: 'QN55-Q70C', dados: { valor: 3199, loja: 'Y' }, coletado_em: H(3) },
    { fonte: 'inmetro', papel: 'preco', gtin: '4006381333931', dados: { valor: 1 }, coletado_em: H(1) }, // Inmetro não fornece preço
    { fonte: 'icecat', papel: 'foto', marca: 'LG', codigo: '55UR8750', dados: { url: 'https://x/f.jpg' }, coletado_em: H(10) },
  ], { agora });
  assert.equal(porProduto.a.preco.menor, 3199);
  assert.equal(porProduto.a.preco.ofertas.length, 2);
  assert.equal(porProduto.a.preco.ofertas.find(o => o.fonte === 'awin').casamento, 'gtin');
  assert.equal(porProduto.b.foto.escolhido.fonte, 'icecat');
  assert.ok(avisos.some(a => a.tipo === 'papel_nao_autorizado'));
});

test('preço vencido não é exibido; registro sem correspondência não é atribuído a outro modelo', () => {
  const { porProduto, avisos } = combinar(P, [
    { fonte: 'awin', papel: 'preco', gtin: '4006381333931', dados: { valor: 3000 }, coletado_em: H(30) },
    { fonte: 'awin', papel: 'preco', marca: 'LG', codigo: '55UR8750B', dados: { valor: 2000 }, coletado_em: H(1) },
  ], { agora });
  assert.equal(porProduto.a, undefined);
  assert.equal(porProduto.b, undefined);
  assert.deepEqual(avisos.map(a => a.tipo).sort(), ['sem_correspondencia', 'vencido']);
});

test('identidade ambígua não casa', () => {
  const Q = [{ id: 'x', marca: 'A', codigo: 'M1', gtin: '4006381333931' }, { id: 'y', marca: 'A', codigo: 'M2', gtin: '4006381333931' }];
  const { porProduto, avisos } = combinar(Q, [{ fonte: 'awin', papel: 'preco', gtin: '4006381333931', dados: { valor: 10 }, coletado_em: H(1) }], { agora });
  assert.deepEqual(porProduto, {});
  assert.equal(avisos[0].tipo, 'identidade_ambigua');
});

test('divergência de ficha entre fontes vira aviso', () => {
  const { avisos } = combinar(P, [
    { fonte: 'inmetro', papel: 'ficha', gtin: '4006381333931', dados: { polegadas: 55 }, coletado_em: H(5) },
    { fonte: 'icecat', papel: 'ficha', gtin: '4006381333931', dados: { polegadas: 65 }, coletado_em: H(5) },
  ], { agora });
  assert.ok(avisos.some(a => a.tipo === 'divergencia_ficha'));
});

test('explicar diferença de preço separa o que é relevante para o perfil', () => {
  assert.equal(explicarDiferenca({ id: 'a' }, { id: 'b', preco: 10 }, []).status, 'sem_preco');
  const r = explicarDiferenca({ id: 'a', preco: 2000 }, { id: 'b', preco: 2600 }, [{ rotulo: '120 Hz', relevante: true }, { rotulo: 'Som Dolby Atmos', relevante: false }]);
  assert.equal(r.delta, 600);
  assert.equal(r.caro, 'b');
  assert.deepEqual(r.relevantes, ['120 Hz']);
  assert.match(r.conclusao, /Parte da diferença/);
  assert.match(explicarDiferenca({ id: 'a', preco: 1 }, { id: 'b', preco: 2 }, [{ rotulo: 'x', relevante: false }]).conclusao, /não indicou/);
});
