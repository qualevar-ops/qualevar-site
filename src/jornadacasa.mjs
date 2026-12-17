// Jornada de decisão para geladeiras, lavadoras (inclui lava e seca) e micro-ondas.
// Mesma metodologia de TVs e ar-condicionado: perguntas do dia a dia → critérios explicados → filtros editáveis.
// Limiares relativos (água, eficiência, centrifugação) usam a mediana do próprio catálogo, calculada na hora:
// "melhor que a metade dos modelos", nunca um número inventado.
const fmt = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const NS = { v: 'ns', t: 'Não sei', d: 'Seguimos com um padrão e avisamos' };
const SP = { v: 'sp', t: 'Não tenho preferência' };
export const mediana = (ps, k) => { const v = ps.map(p => p[k]).filter(x => x != null && x !== '').map(Number).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };
const TIPO_G = { duplex: 'Geladeira duplex ou combinada', umaporta: 'Geladeira de uma porta', frigobar: 'Frigobar' };
const TIPO_L = { superior: 'Automática de abertura superior', frontal: 'Automática de abertura frontal', lavaseca: 'Lava e seca', tanquinho: 'Semiautomática (tanquinho)' };
const NOME_TIPO = { duplex: 'duplex ou combinada', umaporta: 'de uma porta', frigobar: 'frigobar', superior: 'abertura superior', frontal: 'abertura frontal', lavaseca: 'lava e seca', tanquinho: 'tanquinho' };
const tensaoOk = (p, v) => p.tensao ? (String(p.tensao) === String(v) || p.tensao === 'Bivolt') : null;
const marcaC = { nome: (...ms) => ms.length === 1 ? `Marca ${ms[0]}` : `Marcas: ${ms.join(', ')}`, tec: () => 'Fabricante', exp: 'marcas', testa: (p, ...ms) => ms.includes(p.marca) };
const semmarcaC = { nome: (...ms) => `Sem ${ms.join(', ')}`, tec: () => 'Marcas excluídas', exp: 'marcas', testa: (p, ...ms) => !ms.includes(p.marca) };
const orcC = { nome: v => `Até R$ ${fmt(Number(v))}`, tec: () => 'Menor preço verificado nas lojas', exp: 'orcamento', testa: (p, v) => p.preco_min ? p.preco_min <= Number(v) : null };
const tensaoC = { nome: v => v === 'Bivolt' ? 'Bivolt' : `Tomada de ${v} V`, tec: v => `Tensão ${v} V ou bivolt`, exp: 'tensao', testa: (p, v) => tensaoOk(p, v) };
const classeC = { nome: () => 'Gasta pouca energia', tec: () => 'Classe A na etiqueta do Inmetro', exp: 'consumo', testa: p => p.classe ? p.classe === 'A' : null };
const ORC = { orcamento: { t: 'Orçamento e preços', n1: 'Ainda não temos preços verificados das lojas para todos os modelos. Guardamos o seu orçamento e ele passa a filtrar quando os preços forem confirmados.', n2: '<p>Não exibimos preço sem confirmação de uma loja parceira, com data e hora da coleta.</p>', n3: '<p>Quando houver preços, mostramos o que você ganha ao pagar mais e se há uma opção mais barata que atende aos mesmos requisitos.</p>' } };
const MARCAS_E = { marcas: { t: 'Marcas e linhas', n1: 'Marca é o fabricante; linha é a família de produtos; modelo é o código exato. A mesma marca vende modelos muito diferentes.', n2: '<p>Compare modelos com a mesma capacidade e o mesmo tipo, pelos dados oficiais, antes de olhar a marca.</p>', n3: '<p>Não classificamos marcas como melhores ou piores. Garantia e rede de assistência variam por fabricante e região: confirme antes de comprar.</p>' } };
const TENSAO_E = { tensao: { t: 'Tensão elétrica', n1: 'O aparelho precisa da mesma tensão da tomada (127 V ou 220 V). Bivolt funciona nas duas.', n2: '<p>Ligar um aparelho de 127 V em 220 V pode queimá-lo; o contrário faz com que ele não funcione direito. Se não souber, um eletricista confirma no quadro.</p>', n3: '<p>Modelos bivolt costumam ter seleção automática. Confira no manual se há chave manual.</p>' } };

export const CRITERIOS_CASA = {
  geladeiras: {
    vol: { nome: (a, b) => Number(b) >= 900 ? `${fmt(Number(a))} litros ou mais` : `De ${fmt(Number(a))} a ${fmt(Number(b))} litros`, tec: (a, b) => `${a} L ≤ volume total ≤ ${b} L`, exp: 'capacidade', testa: (p, a, b) => p.volume_l == null ? null : p.volume_l >= Number(a) && p.volume_l <= Number(b) },
    tipo: { nome: (...ts) => `Tipo: ${ts.map(t => NOME_TIPO[t] || t).join(' ou ')}`, tec: () => 'Configuração das portas e do freezer', exp: 'tipos', testa: (p, ...ts) => p.tipo ? ts.some(t => TIPO_G[t] === p.tipo) : null },
    frost: { nome: () => 'Não precisa descongelar', tec: () => 'Degelo Frost Free', exp: 'frostfree', testa: p => p.degelo ? p.degelo === 'Frost Free' : null },
    freezer: { nome: () => 'Freezer para congelar por meses', tec: () => 'Freezer de 3 estrelas ou mais (-18 °C)', exp: 'freezer', testa: p => p.freezer_estrelas ? p.freezer_estrelas >= 3 : null },
    quedas: { nome: () => 'Segura o frio sem energia', tec: () => '10 horas ou mais de autonomia sem energia (Inmetro)', exp: 'retencao', testa: p => p.retencao_h ? p.retencao_h >= 10 : null },
    classeA: classeC, tensao: tensaoC,
    inverter: { nome: () => 'Compressor inverter', tec: () => 'Compressor de velocidade variável', exp: 'consumo', testa: p => p.inverter ? p.inverter === 'Sim' : null },
    marca: marcaC, semmarca: semmarcaC, orc: orcC,
  },
  lavadoras: {
    kg: { nome: (a, b) => `De ${fmt(Number(a))} a ${fmt(Number(b))} kg`, tec: (a, b) => `${a} kg ≤ capacidade de lavagem ≤ ${b} kg`, exp: 'capacidade', testa: (p, a, b) => p.capacidade_kg == null ? null : p.capacidade_kg >= Number(a) && p.capacidade_kg <= Number(b) },
    tipo: { nome: (...ts) => `Tipo: ${ts.map(t => NOME_TIPO[t] || t).join(' ou ')}`, tec: () => 'Abertura e função de secagem', exp: 'tipos', testa: (p, ...ts) => p.tipo ? ts.some(t => TIPO_L[t] === p.tipo) : null },
    edredom: { nome: () => 'Lava edredom em casa', tec: () => 'Capacidade de 12 kg ou mais (confira o manual)', exp: 'capacidade', testa: p => p.capacidade_kg == null ? null : p.capacidade_kg >= 12 },
    agua: { nome: () => 'Gasta menos água', tec: m => `Até ${fmt(Number(m), 1)} litros por kg (metade mais econômica do catálogo)`, exp: 'agua', testa: (p, m) => p.agua_kg == null ? null : p.agua_kg <= Number(m) },
    seca: { nome: () => 'Roupa sai mais seca', tec: m => `Umidade final até ${fmt(Number(m))}% (centrifugação melhor que a metade do catálogo)`, exp: 'centrifugacao', testa: (p, m) => p.umidade_pct == null ? null : p.umidade_pct <= Number(m) },
    limpeza: { nome: () => 'Lava melhor', tec: m => `Eficiência de lavagem ${fmt(Number(m), 2)} ou mais (Inmetro)`, exp: 'lavagem', testa: (p, m) => p.lavagem == null ? null : p.lavagem >= Number(m) },
    classeA: classeC, tensao: tensaoC, marca: marcaC, semmarca: semmarcaC, orc: orcC,
  },
  'micro-ondas': {
    vol: { nome: (a, b) => `De ${a} a ${b} litros`, tec: (a, b) => `${a} L ≤ volume interno ≤ ${b} L`, exp: 'capacidade', testa: (p, a, b) => p.volume_l == null ? null : p.volume_l >= Number(a) && p.volume_l <= Number(b) },
    pot: { nome: m => `Potência de ${fmt(Number(m))} W ou mais`, tec: m => `Potência de micro-ondas ≥ ${m} W`, exp: 'potencia', testa: (p, m) => p.potencia_w == null ? null : p.potencia_w >= Number(m) },
    eficiencia: { nome: () => 'Aproveita melhor a energia', tec: m => `Eficiência de ${fmt(Number(m), 1)}% ou mais (Inmetro, metade mais eficiente)`, exp: 'eficiencia', testa: (p, m) => p.eficiencia_pct == null ? null : p.eficiencia_pct >= Number(m) },
    classeA: classeC, tensao: tensaoC, marca: marcaC, semmarca: semmarcaC, orc: orcC,
  },
};

export const EXPLICA_CASA = {
  geladeiras: {
    capacidade: { t: 'Capacidade em litros', n1: 'A capacidade certa depende de quantas pessoas moram na casa, de quantas vezes você faz compras e de quanto congela. Pouco espaço lota a geladeira; espaço demais gasta energia e ocupa a cozinha.',
      n2: '<p><b>Regra prática que usamos:</b> 1 pessoa, de 120 a 300 L; 2 pessoas, de 200 a 360 L; 3 a 4 pessoas, de 300 a 470 L; 5 pessoas ou mais, a partir de 420 L. Compras mensais pedem cerca de 40 L a mais; compras semanais permitem um pouco menos.</p><p>O volume total soma refrigerador e freezer. Se você congela muito, olhe também o volume do freezer na ficha.</p>',
      n3: '<p><b>Limitações:</b> é regra prática, não norma. Não temos as medidas externas de todos os modelos no catálogo: confira largura, altura e profundidade (com folga para a porta e a ventilação) no espaço da sua cozinha antes de comprar.</p>' },
    tipos: { t: 'Duplex, uma porta ou frigobar', n1: 'A duplex (ou combinada) tem freezer separado, com porta própria. A de uma porta tem só um compartimento de congelamento pequeno. O frigobar é para apoio, quarto ou escritório.',
      n2: '<p>Freezer separado mantém temperatura mais baixa e estável, o que importa para quem congela carnes e refeições por semanas. Na de uma porta, o compartimento interno serve para gelo e itens de curta duração.</p><p>Inverse (freezer embaixo) e side by side são variações da duplex.</p>', n3: '<p>A classificação de tipo vem do registro do Inmetro.</p>' },
    frostfree: { t: 'Frost Free ou degelo manual', n1: 'Frost Free não forma gelo nas paredes, então você não precisa descongelar. O degelo manual exige desligar e descongelar de tempos em tempos.',
      n2: '<p>O Frost Free circula ar frio com ventilador e faz o degelo automático. Costuma custar mais e pode ressecar alimentos descobertos; o degelo manual é mais simples e barato.</p>', n3: '<p>Fonte: tipo de degelo declarado no registro do Inmetro.</p>' },
    freezer: { t: 'Estrelas do freezer', n1: 'As estrelas indicam a temperatura do freezer e por quanto tempo ele conserva congelados. Três estrelas ou mais (-18 °C) conservam por meses.',
      n2: '<p>Uma estrela: -6 °C, conserva por cerca de uma semana. Duas: -12 °C, cerca de um mês. Três: -18 °C, por meses. Quatro: também congela alimentos frescos rapidamente.</p>', n3: '<p>Fonte: classificação declarada no registro do Inmetro. Sem a informação, o critério aparece como não confirmado.</p>' },
    retencao: { t: 'Autonomia sem energia', n1: 'Em regiões com quedas de energia, vale ver quantas horas a geladeira segura a temperatura desligada.',
      n2: '<p>O Inmetro mede o tempo de elevação de temperatura com a geladeira desligada. Mais horas, mais tempo até os alimentos começarem a esquentar.</p>', n3: '<p>Nem todo registro traz essa medida; quando falta, mostramos como não confirmado.</p>' },
    consumo: { t: 'Consumo de energia', n1: 'A geladeira fica ligada o tempo todo: o consumo mensal pesa na conta. Compare modelos de tamanho parecido pela etiqueta do Inmetro.',
      n2: '<p>A etiqueta informa o consumo em kWh por mês em condições padronizadas. Modelos maiores gastam mais; por isso comparamos dentro da mesma faixa de volume. O compressor inverter costuma reduzir o consumo, mas poucos registros informam isso.</p>', n3: '<p>Fonte: Programa Brasileiro de Etiquetagem (Inmetro).</p>' },
    ...TENSAO_E, ...MARCAS_E, ...ORC,
  },
  lavadoras: {
    capacidade: { t: 'Capacidade em quilos', n1: 'A capacidade é quanto de roupa seca cabe por ciclo. Depende de quantas pessoas moram na casa, de quantas vezes você lava e de itens grandes, como edredom.',
      n2: '<p><b>Regra prática:</b> 1 a 2 pessoas, de 8 a 12 kg; 3 a 4 pessoas, de 11 a 15 kg; 5 ou mais, de 13 a 20 kg. Quem acumula para lavar uma vez por semana precisa de cerca de 2 kg a mais. Para edredom de casal, procure 12 kg ou mais e confira o manual.</p>',
      n3: '<p><b>Limitações:</b> encher a máquina além do recomendado reduz a qualidade da lavagem. Lava e seca: a capacidade de secagem é menor que a de lavagem; confira os dois números na ficha.</p>' },
    tipos: { t: 'Abertura superior, frontal, lava e seca ou tanquinho', n1: 'A de abertura superior é a mais comum e prática de carregar. A frontal costuma gastar menos água e tratar melhor as roupas. A lava e seca também seca, para quem não tem varal. O tanquinho é semiautomático: lava, mas exige mais trabalho manual.',
      n2: '<p>Frontais usam tambor horizontal: a roupa cai na água em vez de ficar submersa, o que economiza água. Superiores com agitador ou impeller são mais baratas e rápidas de carregar.</p><p><b>Lava e seca:</b> seca por ar quente dentro do tambor; leva mais tempo e energia que a secagem no varal e seca menos roupa por vez que lava.</p>', n3: '<p>Tipo declarado no registro do Inmetro.</p>' },
    agua: { t: 'Consumo de água', n1: 'O consumo de água por quilo de roupa varia bastante entre modelos. Mostramos quem está na metade mais econômica do catálogo.',
      n2: '<p>Calculamos litros por quilo a partir do consumo de água por ciclo e da capacidade declarados ao Inmetro. Frontais costumam gastar menos.</p>', n3: '<p>Fonte: Inmetro. O critério usa a mediana do catálogo atual, sem número inventado.</p>' },
    centrifugacao: { t: 'Centrifugação e umidade final', n1: 'Quanto menor a umidade que fica na roupa no fim do ciclo, mais rápido ela seca no varal.',
      n2: '<p>O Inmetro mede a umidade remanescente em porcentagem. Rotações mais altas costumam deixar a roupa mais seca, mas podem amassar mais.</p>', n3: '<p>Nem todo registro traz a medida; quando falta, mostramos como não confirmado.</p>' },
    lavagem: { t: 'Eficiência de lavagem', n1: 'É uma medida do Inmetro de quanto a máquina remove a sujeira em um teste padronizado.',
      n2: '<p>Quanto maior o índice, melhor a remoção de sujeira no teste. Útil para comparar modelos parecidos, não para prometer resultado em toda roupa.</p>', n3: '<p>Fonte: ensaio do Inmetro.</p>' },
    consumo: { t: 'Consumo de energia', n1: 'Lavadoras gastam pouca energia por ciclo; lava e seca gasta bem mais quando seca.', n2: '<p>A classe A da etiqueta indica os mais eficientes do grupo.</p>', n3: '<p>Fonte: Inmetro.</p>' },
    ...TENSAO_E, ...MARCAS_E, ...ORC,
  },
  'micro-ondas': {
    capacidade: { t: 'Capacidade em litros', n1: 'A capacidade define o tamanho de pratos e travessas que cabem. Para esquentar pratos individuais, 20 a 25 litros bastam; para travessas e famílias, 30 litros ou mais.',
      n2: '<p>Mais importante que os litros é o diâmetro do prato giratório: confira se suas travessas cabem e giram.</p>', n3: '<p>Não temos as medidas externas de todos os modelos: confira o espaço disponível e a ventilação recomendada no manual.</p>' },
    potencia: { t: 'Potência', n1: 'Mais potência aquece e cozinha mais rápido. Para só esquentar, qualquer modelo atende; para cozinhar receitas, vale mais potência.',
      n2: '<p>A potência de micro-ondas (em watts) é a que chega ao alimento. Não confunda com a potência consumida da tomada, que é maior.</p>', n3: '<p>Fonte: potência declarada no registro do Inmetro.</p>' },
    eficiencia: { t: 'Eficiência energética', n1: 'Mostra quanto da energia da tomada vira calor no alimento. Mostramos quem está na metade mais eficiente.', n2: '<p>Medida pelo Inmetro em porcentagem. O consumo em espera (relógio aceso) também conta na etiqueta.</p>', n3: '<p>Fonte: Inmetro. Usamos a mediana do catálogo atual.</p>' },
    consumo: { t: 'Classe de energia', n1: 'A classe A indica os mais eficientes na etiqueta do Inmetro.', n2: '<p>Para uso curto, a diferença na conta é pequena; pesa mais para quem cozinha no micro-ondas todo dia.</p>', n3: '<p>Fonte: Inmetro.</p>' },
    ...TENSAO_E, ...MARCAS_E, ...ORC,
  },
};

const tens = { id: 'tensao', titulo: 'Qual a tensão da tomada?', opcoes: [{ v: '127', t: '127 V' }, { v: '220', t: '220 V' }, NS] };
const marcasQ = { id: 'marcas', titulo: 'Tem preferência de marca?', multi: true, opcoes: 'marcas' };
const marcaImp = { id: 'marcaimp', titulo: 'Essas marcas são obrigatórias?', quando: r => r.marcas?.length && !r.marcas.includes('sp'), opcoes: [{ v: 'i', t: 'Sim, só quero essas marcas' }, { v: 'd', t: 'Prefiro, mas aceito outras' }] };
const orcQ = v => ({ id: 'orc', titulo: 'Quanto você pretende gastar?', ajuda: 'O orçamento fica guardado e passa a filtrar quando os preços forem confirmados.', opcoes: [...v.map(x => ({ v: String(x), t: `Até R$ ${fmt(x)}` })), { v: 'livre', t: 'Sem limite definido' }] });
const fim = (C, add, r) => {
  if (r.tensao && r.tensao !== 'ns') add('tensao', 'i', [r.tensao], 'Precisa ser compatível com a tomada.');
  const ms = (r.marcas || []).filter(m => m !== 'sp'); if (ms.length) add('marca', r.marcaimp === 'i' ? 'i' : 'd', ms, r.marcaimp === 'i' ? 'Você quer só essas marcas.' : 'Você prefere essas marcas, mas aceita outras.');
  if (r.orc && r.orc !== 'livre') add('orc', 'i', [r.orc], 'Seu limite de orçamento.');
  return C;
};
const novo = () => { const C = []; return [C, (id, imp, args = [], porque = '') => C.push({ id, imp, args, porque })]; };

export const JORNADAS_CASA = {
  geladeiras: {
    perguntas: [
      { id: 'pessoas', titulo: 'Para quantas pessoas é a geladeira?', opcoes: [{ v: '1', t: '1 pessoa', i: 'familia' }, { v: '2', t: '2 pessoas', i: 'familia' }, { v: '4', t: '3 a 4 pessoas', i: 'familia' }, { v: '5', t: '5 ou mais', i: 'familia' }, { v: 'apoio', t: 'Frigobar ou apoio', d: 'Quarto, escritório, área de lazer', i: 'mix' }] },
      { id: 'compras', titulo: 'De quanto em quanto tempo você faz compras grandes?', quando: r => r.pessoas !== 'apoio', opcoes: [{ v: 'semanal', t: 'Toda semana' }, { v: 'quinzenal', t: 'A cada 15 dias' }, { v: 'mensal', t: 'Uma vez por mês' }] },
      { id: 'freezer', titulo: 'Quanto você usa o freezer?', quando: r => r.pessoas !== 'apoio', opcoes: [{ v: 'pouco', t: 'Pouco', d: 'Gelo e sorvete' }, { v: 'medio', t: 'Médio', d: 'Algumas carnes e congelados' }, { v: 'muito', t: 'Muito', d: 'Congelo refeições e carnes por semanas' }] },
      { id: 'degelo', titulo: 'Descongelar a geladeira de tempos em tempos é um problema?', quando: r => r.pessoas !== 'apoio', opcoes: [{ v: 's', t: 'Sim, não quero descongelar' }, { v: 'n', t: 'Não me importo' }] },
      { id: 'quedas', titulo: 'Falta energia com frequência onde você mora?', quando: r => r.pessoas !== 'apoio', opcoes: [{ v: 's', t: 'Sim' }, { v: 'n', t: 'Não' }] },
      tens, marcasQ, marcaImp, orcQ([1500, 2500, 4000, 6000]),
    ],
    criterios(r) {
      const [C, add] = novo();
      if (r.pessoas === 'apoio') { add('tipo', 'i', ['frigobar'], 'Para apoio, o frigobar ocupa pouco espaço.'); return fim(C, add, r); }
      const F = { 1: [120, 300], 2: [200, 360], 4: [300, 470], 5: [420, 900] }[r.pessoas] || [250, 450];
      let [a, b] = F; if (r.compras === 'mensal') { a += 40; b += 40; } if (r.compras === 'semanal') a = Math.max(100, a - 30);
      add('vol', 'i', [a, b], `Faixa prática para ${({ 1: '1 pessoa', 2: '2 pessoas', 4: '3 a 4 pessoas', 5: '5 pessoas ou mais' })[r.pessoas] || 'a sua casa'}${r.compras === 'mensal' ? ', com compras mensais' : ''}.`);
      add('tipo', r.freezer === 'muito' ? 'i' : 'd', r.freezer === 'pouco' ? ['duplex', 'umaporta'] : ['duplex'], r.freezer === 'muito' ? 'Para congelar por semanas, o freezer separado é o mais indicado.' : r.freezer === 'pouco' ? 'Com pouco uso de freezer, a de uma porta também atende.' : 'Freezer separado ajuda a manter os congelados.');
      if (r.freezer !== 'pouco') add('freezer', r.freezer === 'muito' ? 'd' : 'o', [], 'Conservar congelados por meses pede freezer de 3 estrelas ou mais.');
      add('frost', r.degelo === 's' ? 'i' : 'o', [], r.degelo === 's' ? 'Você não quer descongelar.' : 'Comodidade, se couber no orçamento.');
      if (r.quedas === 's') add('quedas', 'd', [], 'Com quedas de energia, mais horas de autonomia protegem os alimentos.');
      add('classeA', 'd', [], 'A geladeira fica ligada o tempo todo: eficiência pesa na conta.');
      return fim(C, add, r);
    },
    resumo: r => r.pessoas === 'apoio' ? 'Frigobar para apoio' : `Geladeira para ${({ 1: '1 pessoa', 2: '2 pessoas', 4: '3 a 4 pessoas', 5: '5 pessoas ou mais' })[r.pessoas] || 'a sua casa'}${r.freezer === 'muito' ? ', com freezer bastante usado' : ''}`,
    adq: r => r.freezer === 'muito' ? 'adq_freezer' : r.quedas === 's' ? 'adq_luz' : 'adequacao',
    aprender: () => ['tipos', 'consumo'],
  },
  lavadoras: {
    perguntas: [
      { id: 'pessoas', titulo: 'Quantas pessoas moram na casa?', opcoes: [{ v: '2', t: '1 a 2 pessoas', i: 'familia' }, { v: '4', t: '3 a 4 pessoas', i: 'familia' }, { v: '5', t: '5 ou mais', i: 'familia' }] },
      { id: 'freq', titulo: 'Com que frequência você lava roupa?', opcoes: [{ v: 'varias', t: 'Várias vezes por semana' }, { v: 'semanal', t: 'Uma vez por semana', d: 'Acumulo para lavar tudo de uma vez' }] },
      { id: 'secar', titulo: 'Onde você seca a roupa?', opcoes: [{ v: 'varal', t: 'Tenho varal ou área de serviço', i: 'sol' }, { v: 'pouco', t: 'Tenho pouco espaço para secar' }, { v: 'nao', t: 'Não tenho onde secar', d: 'Quero que a máquina seque' }] },
      { id: 'edredom', titulo: 'Quer lavar edredom e itens grandes em casa?', opcoes: [{ v: 's', t: 'Sim' }, { v: 'n', t: 'Não' }] },
      { id: 'abertura', titulo: 'Tem preferência de abertura?', quando: r => r.secar !== 'nao', opcoes: [{ v: 'superior', t: 'Por cima', d: 'Mais comum, carrega sem se abaixar' }, { v: 'frontal', t: 'Frontal', d: 'Costuma gastar menos água' }, SP] },
      { id: 'pri', titulo: 'O que é mais importante?', opcoes: [{ v: 'agua', t: 'Gastar menos água' }, { v: 'seca', t: 'Roupa sair mais seca' }, { v: 'limpeza', t: 'Lavar melhor' }, { v: 'custo', t: 'Gastar o mínimo', d: 'Aceito tanquinho' }, SP] },
      tens, marcasQ, marcaImp, orcQ([1500, 2500, 4000, 6000]),
    ],
    criterios(r, ctx = {}) {
      const [C, add] = novo(), base = ctx.base || [];
      let [a, b] = { 2: [8, 12], 4: [11, 15], 5: [13, 20] }[r.pessoas] || [10, 15]; if (r.freq === 'semanal') { a += 2; b += 2; }
      add('kg', 'i', [a, b], `Faixa prática para ${({ 2: '1 a 2 pessoas', 4: '3 a 4 pessoas', 5: '5 pessoas ou mais' })[r.pessoas] || 'a sua casa'}${r.freq === 'semanal' ? ', lavando uma vez por semana' : ''}.`);
      const tipos = r.secar === 'nao' ? ['lavaseca'] : r.abertura === 'superior' ? ['superior'] : r.abertura === 'frontal' ? ['frontal', 'lavaseca'] : ['superior', 'frontal', 'lavaseca'];
      add('tipo', 'i', r.pri === 'custo' && r.secar !== 'nao' ? [...tipos, 'tanquinho'] : tipos, r.secar === 'nao' ? 'Sem lugar para secar, a lava e seca resolve.' : r.pri === 'custo' ? 'Você aceita o tanquinho para gastar menos.' : 'Automáticas, no tipo que você indicou.');
      if (r.secar === 'pouco') add('seca', 'd', [mediana(base, 'umidade_pct') ?? 60], 'Com pouco espaço, roupa mais seca no varal ajuda.');
      if (r.edredom === 's') add('edredom', 'i', [], 'Edredom pede 12 kg ou mais.');
      if (r.pri === 'agua') add('agua', 'd', [mediana(base, 'agua_kg') ?? 10], 'Você priorizou economia de água.');
      if (r.pri === 'seca' && r.secar !== 'pouco') add('seca', 'd', [mediana(base, 'umidade_pct') ?? 60], 'Você quer a roupa mais seca.');
      if (r.pri === 'limpeza') add('limpeza', 'd', [mediana(base, 'lavagem') ?? 1], 'Você priorizou a lavagem.');
      add('classeA', 'o', [], 'Eficiência na conta de luz.');
      return fim(C, add, r);
    },
    resumo: r => `${r.secar === 'nao' ? 'Lava e seca' : 'Lavadora'} para ${({ 2: '1 a 2 pessoas', 4: '3 a 4 pessoas', 5: '5 pessoas ou mais' })[r.pessoas] || 'a sua casa'}${r.edredom === 's' ? ', com edredom' : ''}`,
    adq: r => r.pri === 'agua' ? 'adq_agua' : 'adequacao',
    aprender: () => ['tipos'],
  },
  'micro-ondas': {
    perguntas: [
      { id: 'uso', titulo: 'Para que você vai usar o micro-ondas?', opcoes: [{ v: 'esquentar', t: 'Esquentar comida', d: 'Uso rápido do dia a dia' }, { v: 'descongelar', t: 'Esquentar e descongelar' }, { v: 'cozinhar', t: 'Cozinhar receitas', d: 'Uso frequente e mais longo' }] },
      { id: 'tamanho', titulo: 'O que vai no micro-ondas?', opcoes: [{ v: 'p', t: 'Pratos individuais' }, { v: 'm', t: 'Pratos e travessas médias' }, { v: 'g', t: 'Travessas grandes', d: 'Família ou refeições grandes' }] },
      tens, marcasQ, marcaImp, orcQ([500, 800, 1200]),
    ],
    criterios(r, ctx = {}) {
      const [C, add] = novo(), base = ctx.base || [];
      const [a, b] = { p: [18, 26], m: [25, 33], g: [30, 50] }[r.tamanho] || [20, 35];
      add('vol', 'i', [a, b], 'Faixa de capacidade para o que você vai aquecer. Confira também o diâmetro do prato.');
      if (r.uso === 'cozinhar') add('pot', 'd', [Math.max(900, mediana(base.filter(p => p.volume_l >= a && p.volume_l <= b), 'potencia_w') || 900)], 'Para cozinhar, mais potência encurta o preparo.');
      add('eficiencia', r.uso === 'cozinhar' ? 'd' : 'o', [mediana(base, 'eficiencia_pct') ?? 50], r.uso === 'cozinhar' ? 'Com uso frequente, a eficiência pesa mais.' : 'Para uso curto, a diferença na conta é pequena.');
      return fim(C, add, r);
    },
    resumo: r => `Micro-ondas para ${({ esquentar: 'esquentar comida', descongelar: 'esquentar e descongelar', cozinhar: 'cozinhar receitas' })[r.uso] || 'o dia a dia'}${r.tamanho === 'g' ? ', com travessas grandes' : ''}`,
    adq: r => r.uso === 'cozinhar' ? 'adq_cozinhar' : 'adequacao',
    aprender: () => ['potencia'],
  },
};

// Foco do perfil para os cartões
export const FOCO_CASA = {
  geladeiras: { vol: ['volume'], tipo: ['tipo'], frost: ['degelo'], freezer: ['freezer'], quedas: ['retencao'], classeA: ['consumo'], orc: ['preco'] },
  lavadoras: { kg: ['kg'], tipo: ['tipo'], agua: ['agua'], seca: ['umidade'], limpeza: ['lavagem'], edredom: ['kg'], classeA: ['consumo'], orc: ['preco'] },
  'micro-ondas': { vol: ['volume'], pot: ['potencia'], eficiencia: ['eficiencia'], classeA: ['consumo'], orc: ['preco'] },
};

// Curadoria e diferenciais por categoria. pctl/grupo vêm do módulo principal.
export function gruposCasa(cat, base, grupo, crits) {
  const ord = (k, dir = 1) => (a, b) => (a.p[k] == null) - (b.p[k] == null) || dir * ((a.p[k] ?? 0) - (b.p[k] ?? 0));
  const com = k => base.filter(l => l.p[k] != null);
  if (cat === 'geladeiras') {
    if (com('kwh_mes').length >= 5) grupo('energia', 'Menor consumo de energia', 'Menor consumo mensal declarado ao Inmetro, entre os compatíveis.', [...com('kwh_mes')].sort(ord('kwh_mes')));
    if (com('retencao_h').length >= 5) grupo('autonomia', 'Seguram o frio por mais tempo sem energia', 'Mais horas de autonomia medidas pelo Inmetro.', [...com('retencao_h')].sort(ord('retencao_h', -1)));
    if (!crits.some(c => c.id === 'frost' && c.imp === 'i')) { const m = base.filter(l => l.p.degelo && l.p.degelo !== 'Frost Free'); if (m.length >= 2) grupo('essencial', 'Degelo manual, sem pagar pelo Frost Free', 'Atendem ao que você pediu com tecnologia mais simples.', m); }
  }
  if (cat === 'lavadoras') {
    if (com('agua_kg').length >= 5) grupo('agua', 'Menor consumo de água', 'Menos litros por quilo de roupa, segundo o Inmetro.', [...com('agua_kg')].sort(ord('agua_kg')));
    if (com('umidade_pct').length >= 5) grupo('seca', 'Roupa sai mais seca', 'Menor umidade no fim do ciclo, medida pelo Inmetro.', [...com('umidade_pct')].sort(ord('umidade_pct')));
    if (com('lavagem').length >= 5) grupo('limpeza', 'Maior eficiência de lavagem', 'Maior índice de lavagem no ensaio do Inmetro.', [...com('lavagem')].sort(ord('lavagem', -1)));
  }
  if (cat === 'micro-ondas') {
    if (com('eficiencia_pct').length >= 5) grupo('eficiencia', 'Mais eficientes', 'Maior eficiência energética medida pelo Inmetro.', [...com('eficiencia_pct')].sort(ord('eficiencia_pct', -1)));
    if (crits.some(c => c.id === 'pot') && com('potencia_w').length >= 5) grupo('potencia', 'Mais potentes', 'Maior potência declarada, para cozinhar mais rápido.', [...com('potencia_w')].sort(ord('potencia_w', -1)));
  }
}
export function diferenciaisCasa(cat, p, d, l, variam, pctl, col) {
  if (cat === 'geladeiras') {
    if (variam('tipo')) d('tipo', ({ 'Geladeira duplex ou combinada': 'Duplex (freezer separado)', 'Geladeira de uma porta': 'Uma porta', Frigobar: 'Frigobar' })[p.tipo] || p.tipo);
    if (variam('volume_l')) d('volume', `${fmt(p.volume_l)} litros`);
    if (variam('degelo')) (p.degelo === 'Frost Free' ? d : l)('degelo', p.degelo === 'Frost Free' ? 'Frost Free' : 'Degelo manual');
    const k = pctl(col('kwh_mes'), p.kwh_mes); if (k != null && k <= 0.25) d('consumo', `Consumo baixo: ${fmt(p.kwh_mes, 1)} kWh/mês`); else if (k != null && k >= 0.75) l('consumo', `Consumo alto: ${fmt(p.kwh_mes, 1)} kWh/mês`);
    if (p.retencao_h) { const r = pctl(col('retencao_h'), p.retencao_h); if (r != null && r >= 0.75) d('retencao', `Segura o frio por ${fmt(p.retencao_h)} h sem energia`); }
    if (p.freezer_estrelas && variam('freezer_estrelas')) (p.freezer_estrelas >= 3 ? d : l)('freezer', `Freezer de ${p.freezer_estrelas} estrela${p.freezer_estrelas > 1 ? 's' : ''}`);
  }
  if (cat === 'lavadoras') {
    if (variam('tipo')) d('tipo', ({ 'Automática de abertura superior': 'Abertura superior', 'Automática de abertura frontal': 'Abertura frontal', 'Lava e seca': 'Lava e seca', 'Semiautomática (tanquinho)': 'Tanquinho' })[p.tipo] || p.tipo);
    if (variam('capacidade_kg')) d('kg', `${fmt(p.capacidade_kg)} kg`);
    const a = pctl(col('agua_kg'), p.agua_kg); if (a != null && a <= 0.25) d('agua', `Pouca água: ${fmt(p.agua_kg, 1)} L/kg`); else if (a != null && a >= 0.75) l('agua', `Gasta mais água: ${fmt(p.agua_kg, 1)} L/kg`);
    const u = pctl(col('umidade_pct'), p.umidade_pct); if (u != null && u <= 0.25) d('umidade', `Roupa mais seca: ${fmt(p.umidade_pct)}% de umidade`); else if (u != null && u >= 0.75) l('umidade', `Roupa mais úmida: ${fmt(p.umidade_pct)}%`);
    const w = pctl(col('lavagem'), p.lavagem); if (w != null && w >= 0.75) d('lavagem', `Lavagem acima da média (${fmt(p.lavagem, 2)})`);
  }
  if (cat === 'micro-ondas') {
    if (variam('volume_l')) d('volume', `${fmt(p.volume_l)} litros`);
    const pw = pctl(col('potencia_w'), p.potencia_w); if (pw != null && pw >= 0.75) d('potencia', `Potência alta: ${fmt(p.potencia_w)} W`); else if (pw != null && pw <= 0.25) l('potencia', `Potência menor: ${fmt(p.potencia_w)} W`);
    const e = pctl(col('eficiencia_pct'), p.eficiencia_pct); if (e != null && e >= 0.75) d('eficiencia', `Eficiência alta: ${fmt(p.eficiencia_pct, 1)}%`); else if (e != null && e <= 0.25) l('eficiencia', `Eficiência baixa: ${fmt(p.eficiencia_pct, 1)}%`);
  }
}
export function motivoCasa(cat, p, a, M) {
  const pct = (x, y) => Math.round((1 - x / y) * 100);
  if (cat === 'geladeiras') { if (p.kwh_mes && a.kwh_mes && p.kwh_mes < a.kwh_mes * 0.9) M.push(['consumo', `Consome ${pct(p.kwh_mes, a.kwh_mes)}% menos energia`]); if (p.volume_l && a.volume_l && Math.abs(p.volume_l - a.volume_l) >= 40) M.push(['volume', `${p.volume_l > a.volume_l ? 'Mais' : 'Menos'} espaço: ${fmt(p.volume_l)} L`]); if (p.degelo !== a.degelo) M.push(['degelo', p.degelo === 'Frost Free' ? 'Frost Free: não precisa descongelar' : 'Degelo manual: tecnologia mais simples']); }
  if (cat === 'lavadoras') { if (p.agua_kg && a.agua_kg && p.agua_kg < a.agua_kg * 0.9) M.push(['agua', `Gasta ${pct(p.agua_kg, a.agua_kg)}% menos água por kg`]); if (p.tipo !== a.tipo) M.push(['tipo', `Outro tipo: ${String(p.tipo).replace('Automática de abertura ', 'abertura ')}`]); if (p.capacidade_kg !== a.capacidade_kg) M.push(['kg', `${p.capacidade_kg > a.capacidade_kg ? 'Mais' : 'Menos'} capacidade: ${fmt(p.capacidade_kg)} kg`]); }
  if (cat === 'micro-ondas') { if (p.potencia_w > a.potencia_w) M.push(['potencia', `Mais potência: ${fmt(p.potencia_w)} W`]); if (p.eficiencia_pct > a.eficiencia_pct + 2) M.push(['eficiencia', `Mais eficiente: ${fmt(p.eficiencia_pct, 1)}%`]); if (p.volume_l !== a.volume_l) M.push(['volume', `${p.volume_l > a.volume_l ? 'Maior' : 'Menor'}: ${fmt(p.volume_l)} L`]); }
}
// Resumo por marca na página de marcas
export function infoMarcaCasa(cat, ps) {
  const r = (k, u = '', c = 0) => { const v = ps.map(p => p[k]).filter(x => x != null); return v.length ? `${fmt(Math.min(...v), c)} a ${fmt(Math.max(...v), c)}${u}` : '—'; };
  const tipos = () => { const m = {}; ps.forEach(p => { m[p.tipo] = (m[p.tipo] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${String(t).replace('Geladeira ', '').replace('Automática de abertura ', 'abertura ').replace('Semiautomática (tanquinho)', 'tanquinho')} (${n})`).join(', '); };
  const A = `${ps.filter(p => p.classe === 'A').length} de ${ps.length}`;
  if (cat === 'geladeiras') return [['Tipos', tipos()], ['Capacidades', r('volume_l', ' L')], ['Frost Free', `${ps.filter(p => p.degelo === 'Frost Free').length} de ${ps.length}`], ['Classe A (Inmetro)', A]];
  if (cat === 'lavadoras') return [['Tipos', tipos()], ['Capacidades', r('capacidade_kg', ' kg')], ['Água por kg', r('agua_kg', ' L', 1)], ['Classe A (Inmetro)', A]];
  if (cat === 'micro-ondas') return [['Capacidades', r('volume_l', ' L')], ['Potências', r('potencia_w', ' W')], ['Classe A (Inmetro)', A]];
  return [];
}
