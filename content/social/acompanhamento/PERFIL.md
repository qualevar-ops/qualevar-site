# Perfil do Instagram (@qualevar): estado e reposicionamento

Revisado em 14/12/2026 no navegador (computador) com a conta já conectada. Divisão de papéis: o CMO define a
estratégia, as artes, as legendas e o calendário; o Claude cuida da infraestrutura, da validação, da publicação e das métricas.

## O que já foi alterado

| Item | Antes | Agora |
| --- | --- | --- |
| Bio | "🛒 Na dúvida sobre o que comprar? / 🔍 Compare produtos e descubra o que vale a pena. / 👇 Escolha melhor, sem complicação." | "Comprar bem é saber escolher. / Guias e comparativos de TVs, eletrodomésticos e eletrônicos. / Ranking independente: nenhuma loja paga posição." (139 de 150 caracteres) |
| Sugestão da conta em outros perfis | desligada (a conta não era sugerida a ninguém) | **ligada** (a conta pode ser sugerida em perfis parecidos; ajuda a alcançar não seguidores) |

## Conferido e mantido

- **Foto do perfil:** já é o símbolo oficial (Q branco com check amarelo no disco azul-marinho, `site/assets/marca/perfil-redes-1080.png`), centralizado e nítido no círculo. Não precisa trocar.
- **Nome de usuário:** `qualevar`.
- **Categoria:** "Site de notícias e mídia". É a opção mais fiel entre as do Instagram, que não tem "site de avaliações". "Serviço de compras" ou "Loja" dariam a entender que vendemos, o que não é verdade.
- **Conta profissional:** ativa, com painel de insights funcionando no app e na web.
- **Privacidade:** perfil público.

## Só pelo aplicativo do celular (o Instagram não permite pela web nem pela API)

| O quê | Como | Por quê |
| --- | --- | --- |
| Arquivar as 10 publicações antigas | Em cada uma: ⋯ → Arquivar (lista em `INVENTARIO-ARQUIVAMENTO.md`) | A web não tem "Arquivar", só "Excluir", que não será usado |
| Link da bio com medição | Editar perfil → Links → trocar por `https://qualevar.com.br/?utm_source=instagram&utm_medium=social&utm_campaign=bio` | O site já registra a origem `utm_source` em cada clique para loja (tabela `cliques` do D1). Assim, o tráfego vindo do Instagram aparece separado |
| Nome exibido (opcional) | Editar perfil → Nome: `Qual Levar \| Guia de compras` | Hoje é "Qual Levar \| Compare antes de comprar". "Guia de compras" é termo de busca e reforça o posicionamento. O Instagram limita a 2 trocas a cada 14 dias |
| Botão de contato | Editar perfil → Opções de contato → e-mail | Só se houver um e-mail público da marca. Não há nenhum no site hoje, então fica sem botão até o responsável definir |
| Destaques | Criados a partir de Stories publicados | Não existe nenhum destaque hoje |

## Estrutura proposta para os destaques (capas e conteúdo a cargo do CMO)

1. **Comece aqui:** o que é o Qual Levar e como comparamos (inclui a regra de que comissão não muda ranking).
2. **TVs**
3. **Ar-condicionado**
4. **Lavanderia:** lavadoras e secadoras.
5. **Cozinha:** geladeira, micro-ondas e air fryer.
6. **Novidades do site:** novas categorias e guias.

Os destaques serão montados no app à medida que os Stories dos kits forem publicados (a API não cria destaques). O CMO
pode indicar no calendário a coluna `destaque` de cada Story e enviar as capas na pasta `destaques/` do kit.

## Contas seguidas (16)

| Grupo | Contas | Avaliação |
| --- | --- | --- |
| Fabricantes | samsungbrasil, lgbrasil, brastemp, consul, motorolabr, lenovobrasil | Relevantes: marcas das categorias cobertas |
| Varejo | magazineluiza, mercadolivre, casasbahia, kabum | Relevantes: lojas onde o público compra |
| Ofertas e mídia de tecnologia | pelandobr, lupadameli, tecmundo, canaltech, techon.adm | Relevantes: referência de pauta e tendências |
| Pessoal | carolfacanhaa | Conta pessoal, sem relação com o tema. Fica a critério do responsável (pode ser alguém conhecido) |

Seguir as marcas e lojas não gera crescimento e não é estratégia de crescimento: serve para acompanhar lançamentos e
tendências. Não haverá seguir para ser seguido.

## Descoberta e alcance de não seguidores

- **Linha de base de 30 dias:** 24,7% das visualizações vieram de não seguidores. Todos os Reels foram vistos só por não seguidores; os posts do feed, só por seguidores.
- **Sugestões de conta:** foram ligadas. As demais condições de recomendação (perfil público, conta profissional, sem restrição) estão atendidas.
- **Pendente no app:** em Configurações → Status da conta, verificar se há recomendação ou conteúdo restrito. Essa tela só existe no aplicativo.

## Monitoramento do crescimento

- **Coleta diária:** `scripts/social/acompanhamento.mjs`, pela API oficial e só leitura. Gera:
  - `conta.csv`: seguidores e alcance de seguidores × não seguidores;
  - `publicacoes.json`: cada publicação em 24 h, 48 h, 7 d e 30 d;
  - `DESTAQUES.md`: ranking automático.
- **Relatório semanal para o CMO:** sai às segundas em `content/social/relatorios/`.
- **Bloqueio atual:** o token do Instagram não tem a permissão `instagram_business_manage_insights`, mesmo ela já estando habilitada no app da Meta. Enquanto o token não for gerado de novo, a API entrega seguidores e publicações, mas não alcance, salvamentos e compartilhamentos. A linha de base foi registrada pelo painel da web.
