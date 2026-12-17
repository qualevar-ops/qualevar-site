// Metodologia por categoria: o que decide a compra, que dado temos para cada critério,
// quais classificações dá para publicar com evidência e como resumir um produto.
// Regra de ouro: só afirmamos o que está nos dados; o que falta é dito como limitação.
import { fmt, mediana } from './motor.mjs';
import { NOVAS } from './novas.mjs';

// De onde vem cada informação (mostrado ao consumidor).
export const ORIGENS = {
  oficial: { rotulo: 'Dado oficial', texto: 'Registro no Inmetro (Programa Brasileiro de Etiquetagem), medido em ensaio padronizado.' },
  declarado: { rotulo: 'Declarado pelo fabricante', texto: 'Texto que o fabricante escreveu no registro do Inmetro. Não é medição e não foi verificado por nós.' },
  fabricante: { rotulo: 'Ficha do fabricante', texto: 'Ficha técnica oficial publicada pelo fabricante para a série do modelo, consultada na data indicada. Não é medição independente.' },
  calculado: { rotulo: 'Calculado por nós', texto: 'Conta simples feita pelo Qual Levar a partir de dados oficiais.' },
  registro: { rotulo: 'Identificação', texto: 'Dados de identificação do registro no Inmetro.' },
  loja: { rotulo: 'Lojas parceiras', texto: 'Preço e disponibilidade, quando as integrações oficiais com as lojas estiverem ativas.' },
  sem: { rotulo: 'Ainda sem fonte confiável', texto: 'Não temos dado verificável para este critério; não usamos nas classificações.' },
};

const pol = d => Math.round(d * 39.37);
// Distância do sofá para uma tela: ângulo de visão de 40° (imersivo) a 30° (confortável), tela 16:9.
export const distanciaTV = polegadas => ({ min: polegadas / 39.37 / 0.835, max: polegadas / 39.37 / 0.615 });
export const telaParaDistancia = metros => ({ min: pol(metros * 0.615), max: pol(metros * 0.835) });

const pessoasGeladeira = (p) => p.tipo === 'Frigobar' ? 'quarto, escritório ou apoio na cozinha' : p.volume_l <= 260 ? '1 a 2 pessoas' : p.volume_l <= 360 ? '2 a 3 pessoas' : p.volume_l <= 460 ? '3 a 5 pessoas' : '5 pessoas ou mais, ou quem faz compras grandes';
const pessoasLavadora = kg => kg <= 9 ? '1 a 2 pessoas' : kg <= 12 ? '3 a 4 pessoas' : '4 pessoas ou mais, e quem lava edredom em casa';
const pessoasMicro = l => l <= 20 ? '1 a 2 pessoas que usam para esquentar' : l <= 26 ? '2 a 3 pessoas' : l <= 32 ? 'famílias de 3 a 5 pessoas' : 'famílias grandes e travessas grandes';

export const METODOLOGIA = {
  televisores: {
    pergunta: 'Qual TV comprar?',
    promessa: 'Diga como você assiste e mostramos o tamanho certo, a tecnologia que vale a pena e o que não precisa pagar a mais.',
    criterios: [
      { nome: 'Tamanho certo para a distância do sofá', peso: 'alta', origem: 'oficial', porque: 'Tela pequena demais cansa; grande demais mostra defeitos e custa mais. A distância define a faixa ideal.' },
      { nome: 'Tecnologia da tela (LED, QLED, Mini LED, OLED)', peso: 'alta', origem: 'fabricante', porque: 'É o que mais muda contraste, brilho e cor. Vem da ficha do fabricante (Samsung e LG) ou do texto do registro.' },
      { nome: 'Brilho e contraste medidos', peso: 'alta', origem: 'sem', porque: 'Só testes independentes medem. Ainda não temos medições com direito de uso, então não damos nota de imagem.' },
      { nome: 'Taxa de atualização nativa (60 ou 120 Hz)', peso: 'média', origem: 'fabricante', porque: 'Importa para videogames atuais e esportes. Atenção: a “frequência” do Inmetro é a da rede elétrica, não a da tela.' },
      { nome: 'Conexões para videogame (HDMI 4K 120 Hz, VRR)', peso: 'média', origem: 'fabricante', porque: 'Necessárias para 4K a 120 quadros no PS5 e no Xbox Series X.' },
      { nome: 'Resolução', peso: 'média', origem: 'fabricante', porque: 'A partir de 43 polegadas, 4K já é o padrão.' },
      { nome: 'Sistema e aplicativos', peso: 'média', origem: 'fabricante', porque: 'Todos os grandes sistemas têm os apps principais; muda a facilidade de uso.' },
      { nome: 'Som', peso: 'baixa', origem: 'fabricante', porque: 'Potência e Dolby Atmos vêm da ficha; quem quer cinema em casa costuma usar soundbar.' },
      { nome: 'Preço e garantia', peso: 'alta', origem: 'loja', porque: 'Entram quando as integrações com as lojas estiverem ativas.' },
      { nome: 'Consumo de energia', peso: 'baixa', origem: 'oficial', porque: 'TVs gastam pouco: a diferença entre modelos do mesmo tamanho costuma ser de poucos reais por mês.' },
    ],
    rankings: [
      { id: 'recomendadas', titulo: 'Mais indicadas', fraco: 'Menos indicada que a maioria', resumo: 'O que serve melhor ao uso do dia a dia, sem pagar a mais', campo: 'adequacao', ordem: 'desc', desempate: [['kwh_mes', 'asc']], explica: 'Ordem padrão. Soma o que importa para o uso comum (4K a partir de 43 polegadas, tecnologia de tela com retorno decrescente: OLED e Mini LED não valem mais que QLED para quem vê TV aberta), o orçamento (linha do produto ou, quando houver, o preço verificado), o consumo com peso pequeno e a confiança nos dados: sem a ficha do fabricante, o modelo não passa da metade da nota. Não é nota de qualidade de imagem.' },
      { id: 'mais-economicas', titulo: 'Mais econômicas', fraco: 'Consome mais que a maioria', resumo: 'Menor consumo de energia em cada tamanho', campo: 'kwh_mes', ordem: 'asc', desempate: [['standby_w', 'asc']], explica: 'Ordenadas pelo consumo mensal medido pelo Inmetro, dentro do mesmo tamanho de tela. Não mede qualidade de imagem.' },
    ],
    bloqueados: [
      { titulo: 'Melhor qualidade de imagem', motivo: 'Precisa de medições independentes de brilho, contraste e cor com direito de uso. Não atribuímos nota sem essa evidência.' },
      { titulo: 'Melhor custo-benefício, entrada, intermediária e premium', motivo: 'Dependem de preço atualizado das lojas parceiras.' },
    ],
    resumo(p, ctx) {
      const d = distanciaTV(p.polegadas);
      const tec = p.tecnologia_fab || (p.tecnologia !== 'LED' ? p.tecnologia : ''), res = p.resolucao_fab || p.resolucao, so = p.sistema_fab || (p.sistema && p.sistema !== 'Smart TV' ? p.sistema : '');
      const extras = [res, tec, p.taxa_nativa_hz ? p.taxa_nativa_hz + ' Hz nativos' : '', so].filter(Boolean);
      return {
        oque: `TV de ${p.polegadas} polegadas da ${p.marca}${extras.length ? ` (${extras.join(', ')}, segundo ${p.fab ? 'a ficha do fabricante' : 'o registro do fabricante no Inmetro'})` : ''}.`,
        paraQuem: `Sofá a cerca de ${fmt(d.min, 1)} a ${fmt(d.max, 1)} m da tela.`,
        limites: p.fab ? ['Não temos medições independentes de brilho, contraste, cor ou som deste modelo.'] : ['Não temos a ficha do fabricante nem medições de imagem deste modelo: confira tecnologia da tela, taxa nativa e conexões no anúncio.', ...(p.resolucao ? [] : ['A resolução não foi informada no registro.'])],
      };
    },
  },

  geladeiras: {
    pergunta: 'Qual geladeira comprar?',
    promessa: 'Conte quantas pessoas moram na casa e como vocês usam o freezer. Mostramos o tamanho, o tipo e os modelos que gastam menos.',
    criterios: [
      { nome: 'Capacidade para a família', peso: 'alta', origem: 'oficial', porque: 'Pequena demais aperta; grande demais gasta energia e espaço à toa.' },
      { nome: 'Consumo de energia', peso: 'alta', origem: 'oficial', porque: 'Fica ligada 24 horas por dez anos ou mais: é o eletrodoméstico em que a etiqueta mais pesa no bolso.' },
      { nome: 'Frost free ou degelo manual', peso: 'alta', origem: 'oficial', porque: 'Frost free dispensa descongelar; o consumo já aparece na etiqueta.' },
      { nome: 'Medidas e espaço na cozinha', peso: 'alta', origem: 'sem', porque: 'Confira altura, largura e a folga de ventilação no manual antes de comprar.' },
      { nome: 'Freezer (estrelas e capacidade de congelar)', peso: 'média', origem: 'oficial', porque: 'Quem congela muito precisa de freezer de 3 ou 4 estrelas. Nem todo registro informa.' },
      { nome: 'Segura o frio na falta de energia', peso: 'média', origem: 'oficial', porque: 'Importa onde a luz cai com frequência. Informado nos registros mais recentes.' },
      { nome: 'Compressor inverter', peso: 'baixa', origem: 'declarado', porque: 'Costuma ser mais silencioso e estável, mas o que importa no bolso já está no consumo medido.' },
      { nome: 'Preço e garantia', peso: 'alta', origem: 'loja', porque: 'Entram quando as integrações com as lojas estiverem ativas.' },
    ],
    rankings: [
      { id: 'recomendadas', titulo: 'Mais indicadas', fraco: 'Menos indicada que a maioria', resumo: 'Frost free, baixo consumo e dados comparáveis', campo: 'adequacao', ordem: 'desc', desempate: [['kwh_mes', 'asc']], explica: 'Ordem padrão. Pesa o que muda o dia a dia de uma geladeira: frost free, consumo medido pelo Inmetro (fica ligada por dez anos), etiqueta atual (consumo comparável), freezer e horas segurando o frio sem energia, e o preço verificado quando houver.' },
      { id: 'mais-economicas', titulo: 'Mais econômicas', fraco: 'Consome mais que a maioria', resumo: 'Menor consumo em cada tipo e tamanho', campo: 'kwh_mes', ordem: 'asc', desempate: [['volume_l', 'desc']], explica: 'Ordenadas pelo consumo mensal medido pelo Inmetro, dentro do mesmo tipo, faixa de tamanho e metodologia de etiqueta.' },
      { id: 'seguram-o-frio', titulo: 'Seguram o frio sem energia', fraco: 'Segura o frio por menos tempo que a maioria', resumo: 'Mais horas mantendo a temperatura na falta de luz', campo: 'retencao_h', ordem: 'desc', desempate: [['kwh_mes', 'asc']], explica: 'Ordenadas pelo tempo de retenção de temperatura medido no ensaio do Inmetro. Só entram modelos que informam esse dado.' },
    ],
    bloqueados: [
      { titulo: 'Melhor custo-benefício, entrada, intermediária e premium', motivo: 'Dependem de preço atualizado das lojas parceiras.' },
      { titulo: 'Mais silenciosa e mais durável', motivo: 'Não há medição oficial de ruído nem dado confiável de durabilidade por modelo.' },
    ],
    resumo(p) {
      return {
        oque: `${p.tipo} ${p.degelo ? p.degelo.toLowerCase() === 'frost free' ? 'frost free' : `com degelo ${p.degelo.toLowerCase()}` : ''} de ${fmt(p.volume_l)} litros da ${p.marca}.`.replace(/\s+/g, ' '),
        paraQuem: cap(pessoasGeladeira(p)) + '.',
        limites: ['Medidas externas, ruído e acabamento não estão no registro oficial: confira no anúncio.', ...(p.etiqueta === 'Etiqueta anterior' ? ['O consumo segue a metodologia anterior do Inmetro: só é comparável com outros modelos da mesma etiqueta.'] : [])],
      };
    },
  },

  lavadoras: {
    pergunta: 'Qual lavadora comprar?',
    promessa: 'Diga o tamanho da família e o que você lava. Mostramos a capacidade certa e os modelos que lavam melhor gastando menos água.',
    criterios: [
      { nome: 'Capacidade', peso: 'alta', origem: 'oficial', porque: 'Define quantas lavagens por semana e se cabem edredons.' },
      { nome: 'Eficiência de lavagem', peso: 'alta', origem: 'oficial', porque: 'Medida em ensaio do Inmetro com sujeira padronizada: quanto maior, mais limpa sai a roupa.' },
      { nome: 'Tipo: abertura superior, frontal, lava e seca ou tanquinho', peso: 'alta', origem: 'oficial', porque: 'Muda preço, espaço, tempo de ciclo e consumo de água.' },
      { nome: 'Consumo de água', peso: 'alta', origem: 'calculado', porque: 'Calculamos litros por quilo de roupa para comparar máquinas de tamanhos diferentes.' },
      { nome: 'Centrifugação (roupa sai mais seca)', peso: 'média', origem: 'oficial', porque: 'Menos umidade na roupa significa secagem mais rápida no varal. Parte dos registros informa.' },
      { nome: 'Tempo do ciclo', peso: 'média', origem: 'oficial', porque: 'Máquinas frontais costumam lavar mais devagar.' },
      { nome: 'Energia', peso: 'baixa', origem: 'oficial', porque: 'Lavando com água fria, o gasto de energia por ciclo é pequeno.' },
      { nome: 'Ruído, programas e medidas', peso: 'média', origem: 'sem', porque: 'Não estão no registro oficial: confira no anúncio.' },
      { nome: 'Preço e garantia', peso: 'alta', origem: 'loja', porque: 'Entram quando as integrações com as lojas estiverem ativas.' },
    ],
    rankings: [
      { id: 'recomendadas', titulo: 'Mais indicadas', fraco: 'Menos indicada que a maioria', resumo: 'Lavam bem, gastam pouca água e entregam a roupa mais seca', campo: 'adequacao', ordem: 'desc', desempate: [['lavagem', 'desc']], explica: 'Ordem padrão. Combina a eficiência de lavagem (maior peso), a água por quilo e a umidade após a centrifugação, todas medidas pelo Inmetro, e o preço verificado quando houver.' },
      { id: 'lavam-melhor', titulo: 'Lavam melhor', fraco: 'Lava menos que a maioria no ensaio', resumo: 'Maior eficiência de lavagem no ensaio do Inmetro', campo: 'lavagem', ordem: 'desc', desempate: [['agua_kg', 'asc']], explica: 'Ordenadas pela eficiência de lavagem medida no ensaio do Inmetro (sujeira padronizada), dentro do mesmo tipo e faixa de capacidade. Empate: menos água por quilo.' },
      { id: 'menos-agua', titulo: 'Gastam menos água', fraco: 'Gasta mais água que a maioria', resumo: 'Menos litros por quilo de roupa', campo: 'agua_kg', ordem: 'asc', desempate: [['lavagem', 'desc']], explica: 'Litros de água por ciclo divididos pela capacidade, dentro do mesmo tipo e faixa de capacidade.' },
      { id: 'roupa-mais-seca', titulo: 'Roupa sai mais seca', fraco: 'Roupa sai mais úmida que na maioria', resumo: 'Menos umidade depois da centrifugação', campo: 'umidade_pct', ordem: 'asc', desempate: [['lavagem', 'desc']], explica: 'Ordenadas pela umidade que fica na roupa após a centrifugação, medida pelo Inmetro. Só entram modelos que informam esse dado.' },
    ],
    bloqueados: [
      { titulo: 'Melhor custo-benefício, entrada, intermediária e premium', motivo: 'Dependem de preço atualizado das lojas parceiras.' },
      { titulo: 'Mais silenciosa e mais durável', motivo: 'Não há medição oficial de ruído nem dado confiável de durabilidade por modelo.' },
    ],
    resumo(p) {
      return {
        oque: `${p.tipo === 'Lava e seca' ? 'Lava e seca' : `Lavadora ${p.tipo.toLowerCase()}`} de ${fmt(p.capacidade_kg)} kg da ${p.marca}.`,
        paraQuem: cap(pessoasLavadora(p.capacidade_kg)) + '.',
        limites: ['Ruído, programas de lavagem e medidas externas não estão no registro oficial.', ...(p.tipo === 'Lava e seca' ? ['A capacidade de secagem costuma ser menor que a de lavagem: confira no anúncio.'] : []), ...(p.umidade_pct ? [] : ['O registro não informa o resultado da centrifugação.'])],
      };
    },
  },

  'ar-condicionado': {
    pergunta: 'Qual ar-condicionado comprar?',
    promessa: 'Informe o tamanho do cômodo e como você usa. Calculamos os BTUs e mostramos os modelos que gastam menos e rendem bem no calor.',
    criterios: [
      { nome: 'Capacidade certa (BTUs)', peso: 'alta', origem: 'oficial', porque: 'Abaixo do necessário não gela; muito acima encarece compra e instalação.' },
      { nome: 'Consumo e eficiência (IDRS)', peso: 'alta', origem: 'oficial', porque: 'Ar-condicionado é o maior vilão da conta de luz no verão; a eficiência pesa mais quanto mais horas você usa.' },
      { nome: 'Rendimento no calor forte (35 °C)', peso: 'média', origem: 'calculado', porque: 'Mostra quanto da capacidade o aparelho mantém em dia muito quente, medido em ensaio.' },
      { nome: 'Quente e frio', peso: 'média', origem: 'oficial', porque: 'Útil em regiões com inverno frio.' },
      { nome: 'Ruído', peso: 'média', origem: 'sem', porque: 'Não há medição oficial de ruído por modelo no registro.' },
      { nome: 'Instalação e assistência técnica', peso: 'alta', origem: 'sem', porque: 'Instalação ruim derruba o desempenho. Confira a rede de assistência na sua cidade e as regras de garantia.' },
      { nome: 'Preço com instalação', peso: 'alta', origem: 'loja', porque: 'Entra quando as integrações com as lojas estiverem ativas.' },
    ],
    rankings: [
      { id: 'recomendadas', titulo: 'Mais indicados', fraco: 'Menos indicado que a maioria', resumo: 'Gastam pouco e mantêm a capacidade no calor', campo: 'adequacao', ordem: 'desc', desempate: [['kwh_ano', 'asc']], explica: 'Ordem padrão. Combina o consumo anual (maior peso, para quem usa várias horas por dia) e o rendimento a 35 °C, medidos pelo Inmetro, e o preço verificado quando houver.' },
      { id: 'rendem-no-calor', titulo: 'Rendem mais no calor forte', fraco: 'Perde mais capacidade no calor forte que a maioria', resumo: 'Mantêm mais capacidade a 35 °C', campo: 'cap35_pct', ordem: 'desc', desempate: [['kwh_ano', 'asc']], explica: 'Capacidade medida a 35 °C dividida pela capacidade nominal, dentro da mesma capacidade e função. Modelos que mantêm menos de 90% já ficam fora das nossas recomendações.' },
      { id: 'mais-economicos', titulo: 'Mais econômicos', fraco: 'Consome mais que a maioria', resumo: 'Menor consumo anual em cada capacidade', campo: 'kwh_ano', ordem: 'asc', desempate: [['idrs', 'desc']], explica: 'Ordenados pelo consumo anual medido pelo Inmetro, dentro da mesma capacidade e função.' },
    ],
    bloqueados: [
      { titulo: 'Mais silencioso', motivo: 'Não há medição oficial de ruído por modelo.' },
      { titulo: 'Melhor custo-benefício, entrada, intermediário e premium', motivo: 'Dependem de preço atualizado das lojas parceiras.' },
    ],
    resumo(p, ctx) {
      const R = ctx?.regra;
      const area = R ? [(p.btu - 2 * R.btu_por_pessoa_ou_aparelho) / R.btu_por_m2_sol, (p.btu - 2 * R.btu_por_pessoa_ou_aparelho) / R.btu_por_m2] : null;
      return {
        oque: `Ar-condicionado split inverter de ${fmt(p.btu)} BTU/h da ${p.marca}${p.funcao === 'Quente/Frio' ? ', que também aquece' : ', só frio'}.`,
        paraQuem: area ? `Cômodos de cerca de ${Math.round(area[0])} a ${Math.round(area[1])} m² com duas pessoas (regra prática; com mais sol, menos área).` : '',
        limites: ['Ruído e facilidade de instalação não estão no registro oficial.', 'Desempenho real depende de instalação correta.'],
      };
    },
  },

  'micro-ondas': {
    pergunta: 'Qual micro-ondas comprar?',
    promessa: 'Diga para que você usa e quanto espaço tem. Mostramos o tamanho certo e o que não vale pagar a mais.',
    criterios: [
      { nome: 'Capacidade', peso: 'alta', origem: 'oficial', porque: 'Define o tamanho dos pratos e travessas que cabem.' },
      { nome: 'Medidas externas e diâmetro do prato', peso: 'alta', origem: 'sem', porque: 'Não estão no registro oficial: meça a bancada e confira no anúncio.' },
      { nome: 'Potência', peso: 'média', origem: 'oficial', porque: 'Mais potência aquece mais rápido; faz diferença para quem cozinha no micro-ondas.' },
      { nome: 'Eficiência energética', peso: 'baixa', origem: 'oficial', porque: 'Funciona poucos minutos por dia: o impacto na conta é pequeno.' },
      { nome: 'Funções (grill, descongelar, receitas)', peso: 'baixa', origem: 'sem', porque: 'A maioria das pessoas usa poucas funções.' },
      { nome: 'Preço e garantia', peso: 'alta', origem: 'loja', porque: 'Entram quando as integrações com as lojas estiverem ativas.' },
    ],
    rankings: [
      { id: 'recomendadas', titulo: 'Mais indicados', fraco: 'Menos indicado que a maioria', resumo: 'Potência para o dia a dia e boa eficiência', campo: 'adequacao', ordem: 'desc', desempate: [['potencia_w', 'desc']], explica: 'Ordem padrão. Combina potência (aquece mais rápido) e eficiência medida pelo Inmetro, e o preço verificado quando houver.' },
      { id: 'mais-potentes', titulo: 'Mais potentes', fraco: 'Menos potente que a maioria', resumo: 'Aquecem mais rápido', campo: 'potencia_w', ordem: 'desc', desempate: [['eficiencia_pct', 'desc']], explica: 'Ordenados pela potência nominal registrada, dentro da mesma faixa de capacidade.' },
      { id: 'mais-eficientes', titulo: 'Mais eficientes', fraco: 'Menos eficiente que a maioria', resumo: 'Mais energia vira calor no alimento', campo: 'eficiencia_pct', ordem: 'desc', desempate: [['standby_kwh_dia', 'asc']], explica: 'Ordenados pela eficiência medida pelo Inmetro, dentro da mesma faixa de capacidade.' },
    ],
    bloqueados: [
      { titulo: 'Melhor custo-benefício, entrada, intermediário e premium', motivo: 'Dependem de preço atualizado das lojas parceiras.' },
    ],
    resumo(p) {
      return {
        oque: `Micro-ondas de ${fmt(p.volume_l)} litros e ${fmt(p.potencia_w)} W da ${p.marca}.`,
        paraQuem: cap(pessoasMicro(p.volume_l)) + '.',
        limites: ['Medidas externas, diâmetro do prato e funções não estão no registro oficial.'],
      };
    },
  },
};

// Categorias novas (ficha do fabricante via Open Icecat): mesma estrutura, ordem padrão pela adequação.
for (const [id, n] of Object.entries(NOVAS)) METODOLOGIA[id] = {
  pergunta: n.pergunta, promessa: n.promessa, criterios: n.criterios, bloqueados: n.bloqueados, resumo: n.resumo,
  rankings: [{ id: 'recomendadas', titulo: 'Mais indicados', fraco: 'Menos indicado que a maioria', resumo: 'O que serve melhor ao uso do dia a dia', campo: 'adequacao', ordem: 'desc', desempate: [], explica: 'Ordem padrão. Combina o que mais pesa no uso comum desta categoria, com retorno decrescente para o que vai além do necessário, e a confiança nos dados: ficha incompleta não passa da metade. Fonte: ficha oficial do fabricante. Preço verificado entra quando as lojas parceiras informarem.' }, ...n.rankings],
};

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

// Posição relativa num grupo: fração dos modelos que este supera (0 a 1).
export function percentil(p, itens, campo, ordem) {
  const vs = itens.map(q => q[campo]).filter(v => v != null && v !== '');
  const v = p[campo];
  if (v == null || v === '' || vs.length < 5) return null;
  const pior = vs.filter(x => ordem === 'asc' ? x > v : x < v).length;
  return pior / (vs.length - 1);
}

// Destaques e limitações comprováveis, a partir das classificações publicadas.
export function destaquesDe(p, grupoItens, cat) {
  const m = METODOLOGIA[cat.id]; const atr = Object.fromEntries(cat.atributos.map(a => [a.id, a]));
  const dest = [], lim = [];
  for (const r of m.rankings) {
    if (r.campo === 'adequacao') continue;
    const pc = percentil(p, grupoItens, r.campo, r.ordem);
    if (pc == null) continue;
    const a = atr[r.campo] || { label: r.campo };
    const med = mediana(grupoItens.map(q => q[r.campo]));
    const txtMed = med != null ? ` (mediana do grupo: ${fmt(med, a.casas != null ? a.casas : Number.isInteger(med) ? 0 : 1)}${a.unidade ? ' ' + a.unidade : ''})` : '';
    const n = grupoItens.filter(q => q[r.campo] != null && q[r.campo] !== '').length;
    if (pc === 1) dest.push({ ranking: r.id, texto: `${r.titulo}: o melhor entre ${n} modelos comparáveis${txtMed}.` });
    else if (pc >= 0.75) dest.push({ ranking: r.id, texto: `${r.titulo}: melhor que ${Math.round(pc * 100)}% dos modelos comparáveis${txtMed}.` });
    else if (pc <= 0.25) lim.push(`${r.fraco}: fica atrás de ${Math.round((1 - pc) * 100)}% dos comparáveis${txtMed}.`);
  }
  return { destaques: dest, limites: lim };
}

// Seleções: listas por perfil de uso, filtradas por características comprováveis e ordenadas pela primeira classificação.
const tela = p => p.tecnologia_fab || p.tecnologia || '';
export const SELECOES = {
  televisores: [
    { id: 'para-videogame', titulo: 'Prontas para videogame', resumo: '120 Hz nativos, HDMI 4K 120 Hz e VRR', filtro: p => p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim' && p.vrr === 'Sim', ordem: [['adq_games', 'desc'], ['kwh_mes', 'asc']], explica: 'Segundo a ficha do fabricante: taxa nativa de 120 Hz ou mais, entrada HDMI para 4K a 120 Hz e VRR. Por enquanto cobre Samsung e LG. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'oled', titulo: 'OLED para sala escura', resumo: 'Preto perfeito para filmes e séries', filtro: p => tela(p) === 'OLED', ordem: [['adq_filmes', 'desc'], ['kwh_mes', 'asc']], explica: 'TVs com tela OLED segundo a ficha do fabricante ou o registro. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'mini-led', titulo: 'Mini LED', resumo: 'Controle de luz por zonas: contraste melhor', filtro: p => /Mini (LED|RGB)/.test(tela(p)), ordem: [['adq_claro', 'desc'], ['kwh_mes', 'asc']], explica: 'TVs com retroiluminação Mini LED (inclui Neo QLED da Samsung e QNED Mini LED da LG) segundo o fabricante ou o registro. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'esportes-120hz', titulo: '120 Hz para esportes', resumo: 'Movimento mais nítido', filtro: p => p.taxa_nativa_hz >= 120, ordem: [['adq_esportes', 'desc'], ['kwh_mes', 'asc']], explica: 'Taxa de atualização nativa de 120 Hz ou mais, segundo a ficha do fabricante. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
  ],
  geladeiras: [
    { id: 'familia-4-pessoas', titulo: 'Para família de 4 pessoas', resumo: 'Duas portas, frost free, 340 a 480 litros', filtro: p => p.tipo === 'Geladeira duplex ou combinada' && p.degelo === 'Frost Free' && p.volume_l >= 340 && p.volume_l <= 480 && p.etiqueta === 'Etiqueta atual', ordem: [['adequacao', 'desc'], ['kwh_mes', 'asc']], explica: 'Regra prática de capacidade para 3 a 4 pessoas; só etiqueta atual. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'quedas-de-energia', titulo: 'Para quem tem quedas de luz', resumo: 'Seguram o frio por 10 horas ou mais', filtro: p => p.retencao_h >= 10, ordem: [['adq_luz', 'desc'], ['kwh_mes', 'asc']], explica: 'Retenção de temperatura de 10 horas ou mais no ensaio do Inmetro. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'freezer-4-estrelas', titulo: 'Freezer 4 estrelas', resumo: 'Congela alimentos frescos rápido', filtro: p => p.freezer_estrelas === 4, ordem: [['adq_freezer', 'desc'], ['kwh_mes', 'asc']], explica: 'Classificação de 4 estrelas do compartimento congelador no registro do Inmetro. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
  ],
  lavadoras: [
    { id: 'familia-4-pessoas', titulo: 'Para família de 4 pessoas', resumo: '11 a 14 kg, lavando bem', filtro: p => p.capacidade_kg >= 11 && p.capacidade_kg <= 14 && p.tipo !== 'Semiautomática (tanquinho)', ordem: [['adequacao', 'desc'], ['agua_kg', 'asc']], explica: 'Regra prática de capacidade para 3 a 4 pessoas. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'economia-de-agua', titulo: 'Economia de água', resumo: 'Menos de 8 litros por kg', filtro: p => p.agua_kg < 8, ordem: [['adq_agua', 'desc'], ['agua_kg', 'asc']], explica: 'Menos de 8 litros de água por quilo de roupa, calculado a partir do registro do Inmetro. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'lava-e-seca', titulo: 'Lava e seca', resumo: 'Para quem não tem varal', filtro: p => p.tipo === 'Lava e seca', ordem: [['adequacao', 'desc'], ['agua_kg', 'asc']], explica: 'Máquinas lava e seca. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
  ],
  'ar-condicionado': [
    { id: 'quarto-ate-12m2', titulo: 'Para quarto de até 12 m²', resumo: '9.000 BTU/h, do mais econômico', filtro: p => p.btu === 9000, ordem: [['adequacao', 'desc'], ['kwh_ano', 'asc']], explica: 'Capacidade indicada pela regra prática para quartos de até cerca de 12 m² sem sol forte. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'quente-e-frio', titulo: 'Quente e frio', resumo: 'Para quem tem inverno', filtro: p => p.funcao === 'Quente/Frio', ordem: [['adequacao', 'desc'], ['kwh_ano', 'asc']], explica: 'Aparelhos que também aquecem. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
  ],
  'micro-ondas': [
    { id: 'compactos', titulo: 'Compactos', resumo: 'Até 21 litros, para bancada pequena', filtro: p => p.volume_l <= 21, ordem: [['adequacao', 'desc'], ['eficiencia_pct', 'desc']], explica: 'Até 21 litros. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
    { id: 'familia', titulo: 'Para a família', resumo: '28 litros ou mais', filtro: p => p.volume_l >= 28, ordem: [['adequacao', 'desc'], ['eficiencia_pct', 'desc']], explica: '28 litros ou mais. Ordem: as mais indicadas para esse uso, combinando necessidade, recursos, consumo e preço verificado quando houver.' },
  ],
};

for (const [id, n] of Object.entries(NOVAS)) SELECOES[id] = n.selecoes.map(x => ({ ...x, explica: `${x.resumo}, segundo a ficha do fabricante. Ordem: os mais indicados para esse uso.` }));

// Filtros do catálogo (no navegador).
export const FILTROS = {
  televisores: [{ id: 'polegadas', rotulo: 'Tamanho', campo: 'polegadas', faixas: [[0, 32, 'Até 32"'], [33, 43, '40–43"'], [44, 50, '50"'], [51, 55, '55"'], [56, 65, '58–65"'], [66, 200, '70" ou mais']] }, { id: 'tela', rotulo: 'Tela', campo: 'tela', opcoes: ['OLED', 'Mini LED', 'QLED', 'QNED', 'NanoCell', 'LED'] }, { id: 'hz', rotulo: 'Taxa nativa', campo: 'taxa_nativa_hz', faixas: [[100, 999, '120 Hz ou mais']] }, { id: 'linha', rotulo: 'Nível de recursos', campo: 'linha', opcoes: ['entrada', 'intermediaria', 'topo'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  geladeiras: [{ id: 'tipo', rotulo: 'Tipo', campo: 'tipo', opcoes: ['Geladeira duplex ou combinada', 'Geladeira de uma porta', 'Frigobar'] }, { id: 'vol', rotulo: 'Capacidade', campo: 'volume_l', faixas: [[0, 250, 'Até 250 L'], [251, 350, '251–350 L'], [351, 450, '351–450 L'], [451, 9999, 'Acima de 450 L']] }, { id: 'degelo', rotulo: 'Degelo', campo: 'degelo', opcoes: ['Frost Free', 'Manual'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  lavadoras: [{ id: 'tipo', rotulo: 'Tipo', campo: 'tipo', opcoes: ['Automática de abertura superior', 'Automática de abertura frontal', 'Lava e seca', 'Semiautomática (tanquinho)'] }, { id: 'kg', rotulo: 'Capacidade', campo: 'capacidade_kg', faixas: [[0, 10, 'Até 10 kg'], [11, 12, '11–12 kg'], [13, 15, '13–15 kg'], [16, 99, '16 kg ou mais']] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  'ar-condicionado': [{ id: 'btu', rotulo: 'Capacidade', campo: 'btu', opcoes: [9000, 12000, 18000, 24000, 30000] }, { id: 'funcao', rotulo: 'Função', campo: 'funcao', opcoes: ['Frio', 'Quente/Frio'] }, { id: 'tensao', rotulo: 'Tensão', campo: 'tensao', opcoes: ['127', '220'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  'micro-ondas': [{ id: 'vol', rotulo: 'Capacidade', campo: 'volume_l', faixas: [[0, 21, 'Até 21 L'], [22, 27, '22–27 L'], [28, 99, '28 L ou mais']] }, { id: 'tensao', rotulo: 'Tensão', campo: 'tensao', opcoes: ['127', '220', 'Bivolt'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
};

for (const [id, n] of Object.entries(NOVAS)) FILTROS[id] = n.filtros;

// Pontos fortes e de atenção curtos para os cartões (até 2 + 1), só com base em dados.
const CURTO = {
  recomendadas: ['Entre os mais indicados', null],
  'mais-economicas': ['Entre os mais econômicos', 'Consome mais que a maioria'], 'mais-economicos': ['Entre os mais econômicos', 'Consome mais que a maioria'],
  'seguram-o-frio': ['Segura bem o frio sem luz', 'Segura pouco o frio sem luz'], 'lavam-melhor': ['Lava melhor que a maioria', 'Lava menos que a maioria'],
  'menos-agua': ['Gasta pouca água', 'Gasta mais água'], 'roupa-mais-seca': ['Roupa sai mais seca', 'Roupa sai mais úmida'],
  'rendem-no-calor': ['Rende bem no calor forte', 'Perde capacidade no calor'], 'mais-eficientes': ['Muito eficiente', 'Pouco eficiente'], 'mais-potentes': ['Potente', 'Menos potente'],
};
export function pontos(p, grupoItens, cat) {
  const m = METODOLOGIA[cat.id], f = [], a = [];
  if (cat.id === 'televisores') {
    if (p.taxa_nativa_hz >= 120) f.push(`${p.taxa_nativa_hz} Hz nativos`);
    if (p.hdmi_120 === 'Sim') f.push('HDMI 4K 120 Hz');
    if (p.dolby_vision === 'Sim') f.push('Dolby Vision');
    if (!p.fab) a.push('Sem ficha do fabricante');
  }
  if (grupoItens && grupoItens.length >= 5) for (const r of m.rankings) {
    const pc = percentil(p, grupoItens, r.campo, r.ordem); if (pc == null) continue;
    if (pc >= 0.75) f.push(CURTO[r.id]?.[0] || r.titulo); else if (pc <= 0.25 && a.length < 1 && r.id !== 'recomendadas') a.push(CURTO[r.id]?.[1] || r.fraco);
  }
  return { f: f.slice(0, 2), a: a.slice(0, 1) };
}

// Índice de recursos (ordenação "Mais completas"): soma de recursos comprováveis da ficha ou do registro.
// Não é nota de qualidade; serve para ordenar dentro do mesmo grupo e explicar o porquê em palavras.
export const RECURSOS = {
  televisores(p) {
    const tela = String(p.tecnologia_fab || '');
    if (!tela) return null; // sem ficha do fabricante: não pontuamos recursos
    const nivel = /OLED/i.test(tela) ? 40 : /Mini ?LED/i.test(tela) ? 34 : /QLED|QNED|Neo/i.test(tela) ? 24 : /Nano/i.test(tela) ? 16 : 10;
    const r = [[/OLED/i.test(tela) ? 'OLED' : /Mini ?LED/i.test(tela) ? 'Mini LED' : tela.replace(/\s*\(.*\)/, ''), nivel],
      [p.taxa_nativa_hz >= 120 ? `${p.taxa_nativa_hz} Hz` : '', p.taxa_nativa_hz >= 120 ? 12 : 0], [p.hdmi_120 === 'Sim' ? 'HDMI 2.1' : '', p.hdmi_120 === 'Sim' ? 6 : 0],
      [p.vrr === 'Sim' ? 'VRR' : '', p.vrr === 'Sim' ? 3 : 0], [p.dolby_vision === 'Sim' ? 'Dolby Vision' : '', p.dolby_vision === 'Sim' ? 3 : 0],
      [p.hdr10p === 'Sim' ? 'HDR10+' : '', p.hdr10p === 'Sim' ? 2 : 0], [/4K|8K/i.test(p.resolucao_fab || p.resolucao || '') ? (p.resolucao_fab || p.resolucao).replace(/.*(4K|8K).*/i, '$1') : '', /4K|8K/i.test(p.resolucao_fab || p.resolucao || '') ? 6 : 0]];
    return { v: r.reduce((a, x) => a + x[1], 0), t: r.map(x => x[0]).filter(Boolean).slice(0, 3).join(' · ') };
  },
  geladeiras(p) {
    const ff = /frost/i.test(p.degelo || ''), inv = /sim/i.test(String(p.inverter || '')), f4 = Number(p.freezer_estrelas) >= 4, ret = Number(p.retencao_h) || 0;
    const r = [[ff ? 'Frost free' : '', ff ? 20 : 0], [inv ? 'Inverter' : '', inv ? 8 : 0], [f4 ? 'Freezer 4 estrelas' : '', f4 ? 4 : 0], [ret >= 10 ? `${ret} h sem energia` : '', Math.min(ret, 20) / 5]];
    return { v: Math.round(r.reduce((a, x) => a + x[1], 0) * 10) / 10, t: r.map(x => x[0]).filter(Boolean).slice(0, 3).join(' · ') || 'Recursos básicos' };
  },
};
