// Categorias novas (ficha do fabricante via Open Icecat): configuração válida, critério de qualidade igual
// ao das demais categorias e adequação que não premia excesso nem esconde ficha incompleta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NOVAS, configCategoria } from '../src/novas.mjs';
import { ADEQUACAO, PERFIS } from '../src/adequacao.mjs';
import { METODOLOGIA } from '../src/metodologia.mjs';

test('cada categoria nova tem metodologia, perfis e critério de qualidade completo', () => {
  for (const id of Object.keys(NOVAS)) {
    const c = configCategoria(id);
    assert.ok(c.quality_gate.min_produtos_recomendaveis >= 40 && c.quality_gate.min_marcas >= 8, id);
    assert.ok(c.fontes[0].metodo.startsWith('extração determinística'), id);
    assert.equal(METODOLOGIA[id].rankings[0].id, 'recomendadas');
    assert.ok(PERFIS[id].geral, id);
  }
});
test('celular com ficha incompleta não passa de 50', () => {
  assert.ok(ADEQUACAO.smartphones({ armazenamento_gb: 128 }, PERFIS.smartphones.geral, {}).v <= 50);
});
test('para jogos, notebook com vídeo dedicado fica à frente', () => {
  const a = { ram_gb: 16, armazenamento_gb: 512, processador: 'x', gpu_dedicada: 'RTX 4050', resolucao: '1920 x 1080' };
  const b = { ram_gb: 16, armazenamento_gb: 512, processador: 'x', resolucao: '1920 x 1080' };
  assert.ok(ADEQUACAO.notebooks(a, PERFIS.notebooks.jogos, {}).v > ADEQUACAO.notebooks(b, PERFIS.notebooks.jogos, {}).v + 15);
});
test('fone com cancelamento de ruído ganha no perfil transporte', () => {
  const a = { anc: 'Sim', sem_fio: 'Sim', bateria_h: 20 }, b = { anc: 'Não', sem_fio: 'Sim', bateria_h: 20 };
  assert.ok(ADEQUACAO['fones-de-ouvido'](a, PERFIS['fones-de-ouvido'].transporte, {}).v > ADEQUACAO['fones-de-ouvido'](b, PERFIS['fones-de-ouvido'].transporte, {}).v);
});
