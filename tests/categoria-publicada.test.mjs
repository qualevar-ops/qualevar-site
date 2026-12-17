import test from 'node:test';
import assert from 'node:assert/strict';
import { categoriasCitadas, verificarCategorias } from '../src/marketing/categoria-publicada.mjs';

const site = publicadas => async url => { const c = url.split('/').filter(Boolean).pop(); return { ok: publicadas.includes(c), text: async () => '<html></html>' }; };
const PUB = ['televisores', 'geladeiras', 'lavadoras', 'ar-condicionado', 'micro-ondas'];

test('detecta air fryer', () => assert.deepEqual(categoriasCitadas('Qual você levaria: Arno Dual ou Mega Digital? #airfryer'), ['air-fryers']));
test('bloqueia categoria não publicada', async () => assert.deepEqual(await verificarCategorias('Air fryer de dois cestos', 'https://x', site(PUB)), { ok: false, faltando: ['air-fryers'] }));
test('libera categoria publicada', async () => assert.equal((await verificarCategorias('Quantos BTUs o seu quarto precisa?', 'https://x', site(PUB))).ok, true));
test('libera peça institucional sem categoria', async () => assert.equal((await verificarCategorias('Como comparar produtos em 3 passos', 'https://x', site(PUB))).ok, true));
test('página com noindex não conta como publicada', async () => {
  const r = await verificarCategorias('creatina', 'https://x', async () => ({ ok: true, text: async () => '<meta name="robots" content="noindex">' }));
  assert.equal(r.ok, false);
});
