// Cria a configuração inicial de uma categoria a partir do registro. Uso: node scripts/nova-categoria.mjs geladeiras
import fs from 'node:fs';
const id = process.argv[2], reg = JSON.parse(fs.readFileSync('categories/registry.json', 'utf8'));
const c = reg.categorias.find(x => x.id === id); if (!c) throw new Error(`categoria ${id} não está no registro`);
const dir = `categories/${id}`; fs.mkdirSync(dir, { recursive: true });
if (fs.existsSync(`${dir}/category.json`)) throw new Error('já existe');
fs.writeFileSync(`${dir}/category.json`, JSON.stringify({
  id, nome: c.nome, onda: null, descricao: '', atributos: [], validacoes: [], variantes: { chave: [], exige_campos: [], prefixo_modelo_min: 6 },
  perguntas: [], comparacao: [], fontes: [{ id: '', nome: c.fonte_dados, url: '', versao: '', data_referencia: '', coletado_em: '', metodo: 'a definir' }],
  afiliados: ['amazon', 'mercadolivre', 'magalu'], ferramentas: [],
  quality_gate: { min_produtos_recomendaveis: 40, min_marcas: 8, exige_verificacao_deterministica: true, max_idade_fonte_dias: 400, max_inconsistencias_pct: 2 }
}, null, 2));
console.log(`${dir}/category.json criado; status ficará "em preparação" até haver dados e passar no critério de qualidade.`);
