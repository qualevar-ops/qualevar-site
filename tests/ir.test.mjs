import test from 'node:test';
import assert from 'node:assert/strict';
import { classificar, PERMITIDOS } from '../functions/ir.js';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const H = o => new Headers({ 'user-agent': UA, referer: 'https://qualevar.com.br/televisores/x/', 'accept-language': 'pt-BR', 'sec-fetch-mode': 'navigate', ...o });
const U = (q = 'l=Amazon&h=1') => new URL('https://qualevar.com.br/ir?' + q);

test('clique com interação e todos os sinais conta', () => assert.equal(classificar(U(), H({})), 'producao'));
test('sem marca de interação fica fora', () => assert.equal(classificar(U('l=Amazon'), H({})), 'sem-clique'));
test('sem referer é robô', () => assert.equal(classificar(U(), H({ referer: '' })), 'robo'));
test('referer externo é robô', () => assert.equal(classificar(U(), H({ referer: 'https://exemplo.com/' })), 'robo'));
test('user-agent de robô', () => assert.equal(classificar(U(), H({ 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' })), 'robo'));
test('pré-carregamento é robô', () => assert.equal(classificar(U(), H({ 'sec-purpose': 'prefetch' })), 'robo'));
test('fetch não navegacional é robô', () => assert.equal(classificar(U(), H({ 'sec-fetch-mode': 'no-cors' })), 'robo'));
test('sem accept-language é robô', () => assert.equal(classificar(U(), H({ 'accept-language': '' })), 'robo'));
test('robô verificado pela Cloudflare', () => assert.equal(classificar(U(), H({}), { verifiedBotCategory: 'Search Engine Crawler' }), 'robo'));
test('domínio de prévia', () => assert.equal(classificar(new URL('https://reformulacao.qualevar.pages.dev/ir?h=1'), H({})), 'previa'));
test('navegador sem sec-fetch (antigo) ainda conta', () => { const h = H({}); h.delete('sec-fetch-mode'); assert.equal(classificar(U(), h), 'producao'); });
test('lomadee permitido', () => assert.ok(PERMITIDOS.test('lmdee.link')));
