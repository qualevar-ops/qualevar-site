import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../src/lib.mjs';
const cat = JSON.parse(fs.readFileSync('categories/ar-condicionado/category.json', 'utf8'));
const load = () => { let ps = L.toProducts(L.parseCSV(fs.readFileSync('tests/fixtures/ac-amostra.csv', 'utf8')), cat, cat.fontes[0]); L.applyIssues(ps, L.validate(ps, cat)); return L.groupVariants(ps, cat); };
const R = cat.regra_capacidade;

test('regra de BTU segue a fonte: 600/m², 800/m² com sol, +600 por pessoa ou aparelho', () => {
  assert.equal(L.btuNecessario({ area: 12, sol: false, pessoas: 2, aparelhos: 1 }, R), 12 * 600 + 3 * 600);
  assert.equal(L.btuNecessario({ area: 12, sol: true, pessoas: 1, aparelhos: 0 }, R), 12 * 800 + 600);
});
test('validação pega campo obrigatório ausente, faixa e duplicado', () => {
  const rows = [{ marca: 'X', modelo_ui: 'A1', modelo_ue: 'B1', btu: '12000', idrs: '15', kwh_ano: null, classe: 'A' }, { marca: 'X', modelo_ui: 'a-1', modelo_ue: 'B1', btu: '12000', idrs: '6', kwh_ano: '400', classe: 'Z' }];
  const is = L.validate(L.toProducts(rows, cat, cat.fontes[0]), cat).map(i => i.regra);
  for (const r of ['obrigatorio', 'faixa', 'duplicado', 'enum']) assert.ok(is.includes(r), r);
});
test('variantes idênticas viram um produto; modelos com função desconhecida não são fundidos', () => {
  const ps = load();
  const g = ps.find(p => p.modelo_ui === 'GWC09AGA-D3DNA1AW/I' || p.variantes?.some(v => v.modelo_ui === 'GWC09AGA-D3DNA1AW/I'));
  assert.ok(g.variantes.length >= 1);
  assert.ok(ps.find(p => p.modelo_ui === 'FTKP09Q5VL') && ps.find(p => p.modelo_ui === 'FTHP09Q5VL'));
});
test('recomendação só usa produtos completos e coerentes, e respeita filtros', () => {
  const ps = load();
  for (const area of [6, 9, 12, 15, 20, 25, 30]) for (const funcao of ['', 'Frio', 'Quente/Frio']) for (const tensao of ['', '220', '127']) {
    const r = L.recomendar(ps, cat, { area, sol: false, pessoas: 2, aparelhos: 1, funcao, tensao, tarifa: 1 });
    for (const it of r.itens) {
      assert.ok(it.produto.recomendavel);
      assert.ok(it.produto.btu >= r.necessario);
      if (funcao) assert.equal(it.produto.funcao, funcao);
      if (tensao) assert.equal(it.produto.tensao, tensao);
    }
    const k = r.itens.map(i => i.produto.kwh_ano); assert.deepEqual(k, [...k].sort((a, b) => a - b));
  }
});
test('capacidade recomendada nunca diminui quando a área aumenta', () => {
  const ps = load(); let prev = 0;
  for (let area = 5; area <= 40; area++) { const r = L.recomendar(ps, cat, { area, sol: false, pessoas: 2, aparelhos: 1 }); if (!r.alvo) break; assert.ok(r.alvo >= prev); prev = r.alvo; }
});
test('comissão não altera a recomendação', () => {
  const a = load(), b = load().map(p => ({ ...p, comissao_pct: Math.random() * 20 }));
  const q = { area: 14, sol: true, pessoas: 2, aparelhos: 1, funcao: 'Frio', tensao: '220' };
  assert.deepEqual(L.recomendar(a, cat, q).itens.map(i => i.produto.id), L.recomendar(b, cat, q).itens.map(i => i.produto.id));
});
test('busca encontra modelo exato e variante', () => {
  const ps = load();
  assert.equal(L.buscar(ps, 'ASBG12CMBA')[0].modelo_ui, 'ASBG12CMBA');
  assert.ok(L.buscar(ps, 'GWC09AGA-D3DNA4AW').length >= 1);
  assert.ok(L.buscar(ps, 'elgin 12000').every(p => p.marca === 'Elgin'));
});

test('consumo incoerente com a capacidade medida tira o produto das recomendações', () => {
  const base = { marca: 'M', modelo_ue: 'E', btu: '12000', idrs: '7', classe: 'A', funcao: 'Frio', tensao: '220', cap_w: '3517', cap35_w: '3500' };
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...base, modelo_ui: 'U' + i, kwh_ano: String(Math.round(0.82 * 3500 / 7)) }));
  rows.push({ ...base, modelo_ui: 'ERRO', kwh_ano: '41' }); // kWh digitado errado na fonte
  rows.push({ ...base, modelo_ui: 'CAPW', cap_w: '352', kwh_ano: '410' }); // erro só no W nominal, que não é exibido
  const ps = L.toProducts(rows, cat, cat.fontes[0]); L.applyIssues(ps, L.validate(ps, cat));
  const by = Object.fromEntries(ps.map(p => [p.modelo_ui, p]));
  assert.equal(by.ERRO.recomendavel, false);
  assert.equal(by.CAPW.recomendavel, true);
  assert.equal(by.U0.recomendavel, true);
});

test('métrica implausível dentro do grupo sai das recomendações', async () => {
  const { foraDaFaixaDoGrupo } = await import('../src/lib.mjs');
  const ps = [...Array(9)].map((_, i) => ({ id: 'p' + i, grupo: '55', kwh_mes: 10 + i * 0.5, problemas: [], recomendavel: true }));
  ps.push({ id: 'baixo', grupo: '55', kwh_mes: 1.1, problemas: [], recomendavel: true });
  ps.push({ id: 'pequeno', grupo: '24', kwh_mes: 1, problemas: [], recomendavel: true });
  const n = foraDaFaixaDoGrupo(ps, { perfil: { metrica: { campo: 'kwh_mes' } } });
  assert.equal(n, 1);
  assert.equal(ps.find(p => p.id === 'baixo').recomendavel, false);
  assert.equal(ps.find(p => p.id === 'baixo').problemas[0].regra, 'consumo_coerente');
  assert.equal(ps.find(p => p.id === 'pequeno').recomendavel, true); // grupo pequeno demais para julgar
});

test('variações de cor ou acabamento (só o final do código muda) viram um produto; linhas diferentes não', async () => {
  const { groupVariants } = await import('../src/lib.mjs');
  const cat = { variantes: { chave: ['marca', 'btu'], exige_campos: [], prefixo_modelo_min: 6, agrupar_sufixo: 2 } };
  const p = (id, m) => ({ id, marca: 'X', btu: 9000, modelo_ui: m });
  const out = groupVariants([p('a', 'PAC9FB'), p('b', 'PAC9FC'), p('c', 'HSQB-12RH1MAP/IN'), p('d', 'HSQF-12RH1MAP/IN')], cat);
  assert.equal(out.length, 3);
  assert.ok(out.find(x => x.id === 'a').variantes.some(v => v.id === 'b'));
});
