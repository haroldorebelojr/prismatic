/** Textos de ajuda ("?") das calculadoras e das telas de configuração. */

export const LETTER_HELP = {
  text: "Digite o texto exatamente como vai na fachada. O sistema conta só os caracteres visíveis: espaços não contam, acentos e números contam.",
  letterCount:
    "Use quando não for texto comum, por exemplo um logotipo ou símbolo: informe quantas peças ele equivale. Se ficar em 0, vale a contagem do texto.",
  heightCm:
    "Altura de uma letra maiúscula, do pé ao topo, em centímetros. É a medida que mais pesa no preço: dobrar a altura quase quadruplica a área de acrílico.",
  depthCm:
    "Espessura da caixa, da frente até o fundo (a lateral). Letras iluminadas costumam ter de 5 a 10 cm para o LED espalhar a luz sem manchas.",
  fontIndex:
    "O estilo da letra muda a largura, o contorno e quanto da caixa é preenchido. Serifada e cursiva têm mais curvas, então gastam mais fita lateral e tempo de montagem. Os fatores de cada estilo ficam em Configurações > Letra caixa.",
  lighting:
    "Frontal: a luz sai pela frente de acrílico. Backlight: a luz bate na parede atrás e faz um halo. Frontal + lateral: frente e lados acendem (mais LED). Sem luz: letra caixa pintada, sem LED nem fonte.",
  paintSide: "Marque se a lateral leva pintura (PU automotivo, por exemplo). Soma tinta e tempo de pintura por m² de lateral.",
  front: "Material da face da frente. Para iluminação frontal costuma ser acrílico leitoso; o consumo é a área de frente dividida pelo aproveitamento da chapa. Se escolher um filamento (kg), a frente é impressa.",
  back: "Material do fundo, onde ficam os LEDs. Em geral ACM ou PVC expandido. Escolha Nenhum se a letra não tiver fundo.",
  side: "Material da lateral (a borda da caixa). No laser: fita de alumínio (por metro) ou chapa (por m² do contorno × profundidade). Na impressão 3D: filamento PETG (por kg, pelo peso impresso).",
} as const;

export const FABRICATION_HELP =
  "Corte a laser: frente e fundo recortados em chapa e lateral em fita de alumínio ou chapa. Impressão 3D: a lateral é impressa em PETG, sem dobrar fita; o sistema calcula o peso do filamento e as horas de impressora. A frente continua em acrílico (ou escolha PETG para imprimir a frente também).";

export const INSTALL_HELP = {
  distanceKm:
    "Distância da oficina até a obra, só a ida. O sistema conta ida e volta para o combustível (R$ por km) e para o tempo de viagem da equipe.",
  heightM:
    "Altura do ponto mais alto onde a equipe vai trabalhar. Cada faixa de altura tem um multiplicador de tempo. Ao mudar a altura o risco é sugerido sozinho (você pode trocar).",
  positionIndex:
    "Onde a peça vai: cada posição tem minutos por peça e por m². Fachada e marquise dão mais trabalho que parede interna; totem exige base e chumbamento.",
  surfaceIndex: "Onde vai fixar. Vidro e drywall pedem mais cuidado (multiplicador maior); ACM e metal são mais rápidos.",
  pieces:
    "Quantas peças separadas serão fixadas. Numa letra caixa cada letra é uma peça. Cada peça soma minutos de fixação e o custo de fixação (bucha, parafuso, espaçador).",
  areaM2: "Área total do que será instalado, em m². Soma minutos por m² conforme a posição. Para letras soltas pode deixar baixo e usar as peças.",
  risk:
    "Baixo: até 2 m, área isolada. Médio: acima de 2 m (NR-35). Alto: sobre calçada com pedestres ou perto da rede elétrica. Crítico: sobre via pública ou acima de 8 m. Cada grau multiplica o tempo.",
  schedule: "Serviço noturno, de domingo ou feriado custa mais para a equipe. O multiplicador de cada horário fica em Configurações.",
  team: "Quantas pessoas vão. O tempo de trabalho e de viagem é multiplicado pela equipe, porque cada pessoa recebe pelas horas.",
  equipmentIndex:
    "Escada, andaime, plataforma ou munck. Aluguel e frete entram como repasse, com a margem de repasse (menor que a do produto). Acima de 4 m sem equipamento alugado aparece um aviso.",
  equipmentDays: "Quantas diárias do equipamento. O frete é cobrado uma vez.",
  electricalM: "Metros de cabo para levar energia do quadro até a peça. Soma material (R$ por metro) e tempo (minutos por metro).",
  fees: "ART, licença da prefeitura, taxa de condomínio e outras taxas pagas por você. Entram como repasse, com a margem de repasse.",
} as const;

export const LETTER_CONFIG_HELP = {
  fonts:
    "Largura: largura média da letra em relação à altura (0,75 = 75%). Contorno: quantas vezes a altura dá a volta da letra (define fita lateral e montagem). Preenchimento: quanto da caixa da letra é acrílico de verdade (0,55 = 55%).",
  sheetYield: "Quanto da chapa vira letra depois do recorte (0,7 = 70%; o resto é sobra). Quanto menor, mais chapa é cobrada.",
  ledModulesPerM2: "Quantos módulos de LED por m² de frente para cada tipo de iluminação. Mais módulos = luz mais uniforme e mais consumo.",
  ledWattsPerModule: "Potência de cada módulo em watts, conforme o fornecedor (ex.: 0,72 W para módulo de 3 LEDs).",
  powerMargin: "Folga sobre a potência total para escolher a fonte (1,25 = 25% a mais). Fontes trabalhando no limite queimam mais cedo.",
  times:
    "Corte: minutos de laser por metro de contorno. Montagem: minutos por metro de contorno (dobrar fita, colar). LED: minutos por letra. Pintura: minutos por m² de lateral. Teste: minutos fixos por serviço.",
  consumption: "Tinta e cola em litros por m², cabo em metros por letra.",
  refPrice:
    "Faixa de preço por cm de altura de cada letra praticada na sua região. Se o preço calculado sair dessa faixa, a calculadora avisa. Deixe 0 para não avisar.",
  materials: "Insumos que a calculadora escolhe por padrão em todo orçamento novo. O vendedor pode trocar em cada orçamento.",
  print:
    "Na impressão 3D a lateral (e, se quiser, frente ou fundo) é impressa em PETG. O peso do filamento = área impressa × espessura da parede × densidade, mais a perda. As horas de impressora = peso ÷ velocidade, e entram no custo pela hora de impressora.",
  wallMm: "Espessura da parede da lateral impressa. 2 mm é firme para fachada; 1,2 mm serve para letras internas pequenas. Dobrar a parede dobra o filamento e o tempo.",
  gramsPerHour: "Quantos gramas a impressora deposita por hora, em média, com o bico e a altura de camada que você usa. Bico 0,4 mm ≈ 15 a 25 g/h; bico 0,6 mm ≈ 30 a 45 g/h. Confira no fatiador.",
  printerHourCost: "Energia, desgaste de bico e mesa, manutenção e a parcela da impressora. Não inclui o filamento (ele entra como insumo).",
  categories:
    "Cada campo da calculadora só mostra os insumos dessas categorias. Assim cabo, conector ou parafuso não aparecem como frente ou lateral. O nome tem que ser igual ao da categoria do insumo.",
  powerSupplies: "Fontes disponíveis com a potência de cada uma. A calculadora pega a menor que cobre o consumo; se nenhuma cobrir, usa várias da maior.",
} as const;

export const INSTALL_CONFIG_HELP = {
  costPerKm: "Custo do veículo por km rodado: combustível, desgaste, pedágio médio. Multiplicado por ida e volta.",
  avgSpeedKmh: "Velocidade média no trânsito da sua cidade. Define as horas de viagem da equipe.",
  heightBands: "Faixas de altura e o multiplicador de tempo de cada uma. Ex.: até 2 m = 1×, de 4 a 8 m = 1,4×.",
  riskMultipliers: "Quanto cada grau de risco aumenta o tempo: isolamento da área, NR-35, cuidado extra.",
  scheduleMultipliers: "Quanto cada horário aumenta o custo da equipe (hora extra noturna, domingo, feriado).",
  positions: "Minutos por peça e por m² para cada tipo de local. Ajuste com o tempo real das suas últimas instalações.",
  surfaces: "Multiplicador de tempo por tipo de superfície (1 = normal).",
  equipment: "Equipamentos que você aluga: diária e frete. Entram como repasse com a margem de repasse.",
  epiPercent: "EPI, seguro e treinamento, em % do custo de mão de obra da instalação.",
  fixing: "Material de fixação por peça (bucha, parafuso, espaçador, silicone).",
  electrical: "Custo de cabo e conduíte por metro e minutos de trabalho por metro.",
  passThroughMarginPercent: "Margem sobre aluguel de equipamento e taxas. Menor que a margem do produto porque não é trabalho seu.",
} as const;
