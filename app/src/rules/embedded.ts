// Regras embutidas (fallback quando o Firebase e o cache falham). Cópia tipada de ARC_System_V3.html
// (:3264-3668, REGRAS_ORDER :4855); os dados são idênticos aos da V3. O que vem do Doc pelo Firebase
// é mesclado por mergeRules (merge.ts); as tabelas estáticas (perícias, rótulos, durações) nunca mudam.

export type Pericia = { name: string; sub: string }
export type Skill = { name: string; action: string; cost: string | null; desc: string; limit?: string; lb?: boolean }
export type SubSkills = Record<string, Skill[]>
export type ClassEntry = { type: string; natureza?: string; skills: Skill[]; ultimate: Skill }
export type ClassData = Record<string, ClassEntry>
export type SanTier = { label: string; min: number; max: number | null; desc: string }
export type RuleItem = { name: string; desc: string; cost?: string | null; note?: string }
export type RuleSection = { intro: string | null; items: RuleItem[]; note?: string }
export type Systems = Record<string, RuleSection>
export type ActionsData = { desc: string; columns: Record<string, RuleSection> }
export type Nature = { buff: string; debuff: string; habUnica: Skill; hp: string; sta: string }
// Catálogo do Doc (Armas/Implantes/Itens/Artefatos); só vem do Firebase/cache.
export type Arsenal = Record<string, unknown>

export type Rules = {
  CLASS_DATA: ClassData
  SUBATTR_SKILLS: SubSkills
  SUBATTR_SKILLS_ALMA: SubSkills
  SYSTEMS: Systems
  ACTIONS: ActionsData
  SAN_TIERS: SanTier[]
  ARSENAL: Arsenal | null
  NATURE_DATA: Record<string, Nature>
  STATUS_NEG: string[]
  STATUS_POS: string[]
  STATUS_DESC: Record<string, string>
  STATUS_DURATIONS: Record<string, string>
  PERICIAS_DATA_1: Pericia[]
  PERICIAS_DATA_2: Pericia[]
}

// V3 :3269
export const ACTIONS_LIST: string[] = ['Passiva', 'Padrão', 'Bônus', 'Movimento', 'Reação', 'Livre', 'Completa', 'Fala', 'Coringa', 'Padrão+Bônus', 'Padrão+Movimento', 'Reação+Bônus', 'Movimento+Reação', 'Bônus+Movimento', 'Padrão+Bônus+Movimento', 'Especial']

// V3 :3271
export const SUBS_CORPO: string[] = ['forca', 'vigor', 'agilidade']

// V3 :3272
export const SUBS_MENTE: string[] = ['habilidade', 'sincronia', 'intelecto']

// V3 :3641
export const SUBS_ALMA: string[] = ['conexao', 'entendimento']

// V3 :3273
export const SUB_LABEL: Record<string, string> = { forca: 'Força', vigor: 'Vigor', agilidade: 'Agilidade', habilidade: 'Habilidade', sincronia: 'Sincronia', intelecto: 'Intelecto', conexao: 'Conexão', entendimento: 'Entendimento' }

// V3 :3642
export const SUB_LABEL_ALMA: Record<string, string> = { conexao: 'Conexão', entendimento: 'Entendimento' }

// V3 :3274
export const SUB_PARENT: Record<string, 'corpo' | 'mente' | 'alma'> = { forca: 'corpo', vigor: 'corpo', agilidade: 'corpo', habilidade: 'mente', sincronia: 'mente', intelecto: 'mente', conexao: 'alma', entendimento: 'alma' }

// V3 :3276
export const PERICIAS_DATA_1: Pericia[] = [
  { name: 'Atletismo', sub: 'forca' }, { name: 'Luta', sub: 'forca' }, { name: 'Agarrar', sub: 'forca' }, { name: 'Intimidação', sub: 'forca' },
  { name: 'Resistência', sub: 'vigor' }, { name: 'Tolerância', sub: 'vigor' }, { name: 'Fôlego', sub: 'vigor' }, { name: 'Postura', sub: 'vigor' },
  { name: 'Acrobacia', sub: 'agilidade' }, { name: 'Furtividade', sub: 'agilidade' }, { name: 'Reflexo', sub: 'agilidade' }, { name: 'Desarme', sub: 'agilidade' }
]

// V3 :3281
export const PERICIAS_DATA_2: Pericia[] = [
  { name: 'Pontaria', sub: 'habilidade' }, { name: 'Pilotagem', sub: 'habilidade' }, { name: 'Artesanato', sub: 'habilidade' }, { name: 'Operação', sub: 'habilidade' },
  { name: 'Conhecimento', sub: 'intelecto' }, { name: 'Investigação', sub: 'intelecto' }, { name: 'Decifração', sub: 'intelecto' }, { name: 'Tática', sub: 'intelecto' },
  { name: 'Alinhamento', sub: 'sincronia' }, { name: 'Manipulação', sub: 'sincronia' }, { name: 'Presença', sub: 'sincronia' }, { name: 'Canalização', sub: 'sincronia' }
]

// V3 :3287
export const STATUS_NEG: string[] = ['Morrendo', 'Terreno Difícil', 'Quebrado', 'Amedrontado', 'Atordoado', 'Membro Quebrado', 'Imobilizado', 'Em Choque', 'Vulnerável', 'Exaustão', 'Exaustão Grave', 'Fraqueza', 'Derrubado', 'Desprotegido', 'Exposto', 'Suprimido', 'Cegueira']

// V3 :3288
export const STATUS_POS: string[] = ['Fortificado', 'Acelerado', 'Focado', 'Imparável', 'Blindado', 'Energizado', 'Fortalecido', 'Protegido']

// V3 :3289
export const STATUS_DURATIONS: Record<string, string> = { Atordoado: '1 turno', Amedrontado: 'até pass. Mente', Imobilizado: 'até pass. Corpo', 'Em Choque': 'até pass. Mente', Derrubado: 'até levantar', Desprotegido: '1 ataque', Exposto: '1 ataque', Suprimido: 'fim do turno', Acelerado: '1 turno', Imparável: '1 turno', Blindado: '1 ataque', Energizado: '1 turno', Protegido: '1 dano' }

// V3 :3290
export const STATUS_DESC: Record<string, string> = {
  'Morrendo': 'Os pontos de vida foram zerados. Quando estiver sob esse efeito você deverá rolar 1d2 todo início do seu turno, caindo 1 você ganha 1 ponto de morte, caindo 2 você ganha 1 ponto de vida, com um máximo de 3 para ambos. Caso esteja sob esse efeito, um aliado poderá gastar o seu turno completo para lhe garantir um sucesso instantaneamente. Enquanto nesse efeito, você pode, no seu turno, escolher receber 1 ponto de morte em troca de uma ação, podendo ser um ataque, movimento, skill, uso de item, etc.',
  'Terreno Difícil': 'O seu movimento é reduzido pela metade.',
  'Quebrado': 'Você recebe metade da cura que receberia normalmente.',
  'Amedrontado': 'Você é incapaz de se mover na direção do que te causou esse status e tem desvantagem em todos os testes até passar em um teste de Mente.',
  'Atordoado': 'Você não pode agir nem reagir e perde o seu próximo turno.',
  'Membro Quebrado': 'Você fica incapaz de usar o membro e perde temporariamente 2 em Corpo.',
  'Imobilizado': 'Não pode reagir ou usar habilidades até passar em um teste de Corpo contra o alvo. Cada teste falho lhe garante uma vantagem no próximo teste.',
  'Em Choque': 'Você fica paralisado até passar em um teste de Mente, ficando incapaz de reagir a qualquer coisa.',
  'Vulnerável': 'Enquanto ativo o alvo toma o dobro do dano de qualquer fonte.',
  'Exaustão': 'Após esse efeito ser ativado, você precisará ficar 1 rodada completa sem gastar stamina, e cada ação que você fizer enquanto exausto gasta o dobro de stamina. Fazer ações 2 rodadas seguidas enquanto exausto lhe dará o efeito de exaustão grave.',
  'Exaustão Grave': 'Este efeito funciona similarmente como o morrendo, você cai no chão, não podendo agir nem reagir, e é necessário fazer testes de "levantamento" no início de seus turnos, funcionando como testes de morte. Ao chegar em 2 sucessos, você se levanta, porém ainda em exaustão, ao chegar em 2 fracassos, você desmaia, sendo necessário um turno completo de um aliado para lhe acordar.',
  'Fraqueza': 'Reduz o dano em 1d, caso tenha apenas 1d de dano, reduza a categoria do dado (1d8 → 1d6).',
  'Derrubado': 'Alvos com esse efeito precisam gastar sua ação de movimento para se levantar e não podem usar ataques adjacentes.',
  'Desprotegido': 'Reduz sua CA à 0 para o próximo ataque que receber.',
  'Exposto': 'Não pode reagir ao próximo ataque que receber.',
  'Suprimido': 'Você não pode usar skills ativas nem reações especiais até o fim do seu próximo turno.',
  'Cegueira': 'Reações são feitas com 2 desvantagens verdadeiras, só pode fazer ataques em área e não pode usar nenhuma skill que exija visão.',
  'Fortificado': 'Recebe +10 em rolagens de defesa e resistência.',
  'Acelerado': 'Ganha uma ação de movimento extra no turno.',
  'Focado': 'Recebe 1 vantagem e fica imune a desvantagens em testes de Mente.',
  'Imparável': 'Ignora Terreno difícil, Derrubado e efeitos que reduzam movimento até seu próximo turno.',
  'Blindado': 'Aumenta sua CA em +50% para o próximo ataque que receber.',
  'Energizado': 'No seu próximo turno, todo custo de stamina é reduzido pela metade.',
  'Fortalecido': 'Aumenta o seu dano em +1d.',
  'Protegido': 'Diminui o próximo dano que receber pela metade.'
}

// V3 :3319
export const SAN_TIERS_EMBEDDED: SanTier[] = [
  { label: '90+', min: 90, max: null, desc: 'Todo dano mental que receber é reduzido pela metade' },
  { label: '70-89', min: 70, max: 89, desc: 'Testes de Mente envolvendo foco/concentração são jogados com desvantagem' },
  { label: '45-69', min: 45, max: 69, desc: '1x por sessão, o mestre pode inserir uma informação falsa junto de uma verdadeira que o personagem escuta, sem indicar qual é qual' },
  { label: '20-44', min: 20, max: 44, desc: 'Início de cada turno inimigo, chance de 10 de ver um vulto de um ataque contra você que não existe' },
  { label: '1-19', min: 1, max: 19, desc: 'Todo início do seu turno, role 1d6: 1) vulto hostil custa uma reação 2) voz aliada dá ordem falsa 3) hesitação, perde ação bônus 4-6) você resiste' },
  { label: '0', min: 0, max: 0, desc: 'Você enlouquece completamente' }
]

// V3 :3330
export const SYSTEMS_EMBEDDED: Systems = {
  dot: {
    intro: 'Stacks do mesmo DoT acumulam o dano que você recebe (2 stacks de 1d6 causam 2d6 de dano) e resetam a duração do efeito.',
    items: [
      { name: 'Sangramento', desc: 'Você toma dano no começo de seu turno. Toda cura que você receber é reduzida em 25%. Você pode parar sangramentos com equipamentos médicos e uma ação padrão.', note: 'Esse efeito pode stackar até 3x, quando chegar no 3° stack, você toma o dano maximizado de todos os acúmulos de uma só vez e os próximos danos de sangramento são dobrados' },
      { name: 'Queimadura', desc: 'Você toma dano por cada ação que fizer no seu turno. Seus equipamentos podem ser danificados pelas chamas no final do seu turno com 33% de chance, além disso, se entrar em contato com alguém, a outra pessoa tem 25% de chance de ganhar 1 stack desse efeito. Você pode apagar o fogo com uma ação de movimento.', note: 'Esse efeito pode stackar até 2x' },
      { name: 'Envenenado', desc: 'Você toma dano no início da rodada. O veneno além do dano lhe causa efeitos negativos aleatórios no início da rodada, você rola 1d8 entre: 1) quebrado 2) em choque 3) vulnerável 4) exaustão 5) fraqueza 6) desprotegido 7) exposto 8) cegueira. Você pode se curar com um antídoto e uma ação completa.', note: 'Esse efeito não é stackável' }
    ]
  },
  distancias: {
    intro: null,
    items: [
      { name: 'Adjacente', desc: '1 metro' }, { name: 'Curta', desc: '2 - 9 metros' },
      { name: 'Média', desc: '10 - 24 metros' }, { name: 'Longa', desc: '25 - 49 metros' },
      { name: 'Extrema', desc: '50+ metros' }
    ]
  },
  duasArmas: {
    intro: 'Para empunhar duas armas simultaneamente, ambas devem ser leves ou médias e você precisa atender os requisitos de Corpo de ambas. Armas que exigem mais de uma ação para usar não podem ser usadas com outras armas.',
    items: [
      { name: 'Melee + melee', desc: 'Você ataca com a arma principal usando sua ação padrão normalmente. Pode então atacar com a arma secundária gastando 1 ação bônus, com -2 no acerto. A arma secundária não aplica o bônus de atributo no dano, apenas o dado base e não aplica efeitos' },
      { name: 'Ranged + ranged', desc: 'Você atira com ambas as armas simultaneamente como uma única ação padrão, rolando os dois ataques ao mesmo tempo como um só, com -3 no acerto. Os dois ataques devem ter o mesmo alvo.' },
      { name: 'Melee + ranged', desc: 'Você ataca com a arma corpo a corpo usando sua ação padrão normalmente. A arma à distância pode ser usada como ação bônus, mas apenas contra o mesmo alvo do ataque melee e somente se ele estiver em distância adjacente ou curta. Ambas as armas sofrem -2 no acerto.' }
    ]
  },
  critico: {
    intro: 'A margem de crítico não pode ser menor que 11.',
    items: [
      { name: 'Forte (nat 20)', desc: 'Dano maximizado e multiplicado' },
      { name: 'Fraco (não nat 20)', desc: 'Dano apenas multiplicado' }
    ]
  },
  durabilidade: {
    intro: 'Cada equipamento (arma/armadura/implante) possui uma quantidade X de pontos de durabilidade que, quando zerados, quebram o equipamento e o tornam inutilizáveis até que sejam consertados. Equipamentos só podem ter sua durabilidade reduzida 1x por turno',
    items: [
      { name: 'Armas', desc: 'Rolar uma falha crítica em um ataque reduz a durabilidade em 1. Para cada ponto de durabilidade faltando, reduz 10% do dano total e tem -1 no acerto' },
      { name: 'Armaduras', desc: 'Receber um crítico forte reduz a durabilidade em 1. Para cada ponto de durabilidade faltando, reduz 10% a RD e tem -1 na CA' },
      { name: 'Implantes', desc: 'Receber um crítico forte reduz a durabilidade em 1. Para cada ponto de durabilidade faltando, tem 10% de chance de falhar ao ativar' }
    ]
  },
  categoriasDano: {
    intro: null,
    items: [
      { name: 'Padrão', desc: 'É o dano e a redução que todos têm normalmente' },
      { name: 'Verdadeiro', desc: 'O dano verdadeiro ignora a redução padrão. A redução verdadeira reduz o dano verdadeiro e é 2x mais efetiva contra o dano padrão' },
      { name: 'Dano absoluto', desc: 'Ele é irredutível (exceto quando algo fala explicitamente que reduz), o número que aparecer é a vida que você vai perder. Também ignora skills básicas de "você resiste com 1 de HP" ou similares, como Vigor 10, "Instinto de Preservação", entre outros' }
    ]
  },
  tiposDano: {
    intro: 'Ser resistente à um tipo de dano reduz a categoria dos dados de dano em 1 (d8 → d6). Ser vulnerável à um tipo de dano aumenta a categoria dos dados de dano em 1 (d8 → d10)',
    items: [
      { name: 'Balístico', desc: 'projéteis, flechas, lanças' },
      { name: 'Energia', desc: 'laser, plasma, elétrico' },
      { name: 'Explosivo', desc: 'área, fragmentação, incendiário' },
      { name: 'Físico', desc: 'cortante, perfurante, contundente' }
    ]
  },
  chance: { intro: 'Sempre que algo tiver uma chance você irá rolar 1d100, caso caia um número igual ou menor do que o do teste aquilo irá acontecer (exemplo: uma ação tem 20 de chance de causar sangramento, caso cair 20 ou menos, o sangramento é aplicado)', items: [] },
  arredondamentos: { intro: 'Sempre para cima, a não ser que esteja explicitamente escrito o contrário', items: [] }
}

// V3 :3392
export const ACTIONS_EMBEDDED: ActionsData = {
  desc: 'Caso o atacante não passe da CA do defensor, ele erra naturalmente, sem necessidade de reação. Caso passe, o defensor tem a opção de usar as suas ações defensivas. Em casos de ambas ações ofensivas e defensivas critarem, vence o maior resultado total. Se o resultado ainda for o mesmo, ambos rolam 1d20 puro até desempatar.',
  columns: {
    ofensivas: {
      intro: null,
      items: [
        { name: 'Atacar', cost: null, desc: 'Consome 1 ação padrão e seu teste é 1d20+Corpo/Mente+Implante. Ataques desarmados causam 1d6+Corpo.' },
        { name: 'Ataque de oportunidade', cost: null, desc: 'Consome 1 reação, pode ser usado quando um inimigo: 1- se move em distância adjacente de você; 2- sofre uma falha crítica em um ataque contra você; 3- esquivou ou bloqueou de um ataque seu sem crítico.' },
        { name: 'Quebra', cost: null, desc: 'Consome 1 ação padrão e seu teste é 1d20+Corpo, pode escolher entre aplicar desprotegido ou exposto; em caso de crítico, aplique ambos.' },
        { name: 'Desarme', cost: null, desc: 'Consome 1 ação bônus + 1 de movimento e seu teste é 1d20+Corpo+Mente.' }
      ],
      note: 'Ações ofensivas básicas custam 2S'
    },
    defensivas: {
      intro: null,
      items: [
        { name: 'Esquivar', cost: null, desc: 'Consome 1 reação e seu teste é 1d20+Mente-Armadura, nega todo o dano que iria receber; em caso de crítico, poderá usar sua ação bônus para atacar o alvo com um ataque simples (não aplica efeitos).' },
        { name: 'Bloquear', cost: null, desc: 'Consome 1 reação e seu teste é 1d20+Corpo+Armadura, reduz em 50% o dano recebido; em caso de crítico, reduza 75%. Gastando 1 ação bônus adicional, você pode entrar na frente de um ataque inimigo dentro de 5m de você — nesse caso o bloqueio é um sucesso automático sem possibilidade de crítico.' },
        { name: 'Defesa precipitada', cost: null, desc: 'Consome 1 ação padrão e você ganha vantagem e um bônus de +3 na sua próxima ação defensiva.' },
        { name: 'Mudança de postura', cost: null, desc: 'Consome 1 ação bônus + 1 ação de movimento, pode escolher entre ganhar +3 na CA, +5 em testes defensivos ou resistência a controle de grupo por 1 rodada.' },
        { name: 'Leitura de campo', cost: null, desc: 'Consome o seu turno completo; por 1 rodada nenhum aliado pode sofrer ataques de oportunidade nem críticos fracos.' }
      ],
      note: 'Ações defensivas básicas custam 2S'
    },
    inspiradoras: {
      intro: 'Você pode conceder aos seus aliados 1 ponto de inspiração fazendo algo que os inspira (um ataque que deu muito dano, um bloqueio perfeito) ou encorajá-los com 1 ação de fala. Inspirar por fala rola 1d20+bônus conforme a situação: <7 falha; 8-17 sucesso (+1 PI); 18+ sucesso alto (+2 PI).',
      items: [
        { name: 'Superar seus limites', cost: '1PI', desc: 'Transforma uma falha em um acerto, um acerto em um crítico, ou um crítico com +1x.' },
        { name: 'Elevar sua ação', cost: '1PI', desc: 'Dobra o dano e/ou cura da sua próxima ação.' },
        { name: 'Defender heroicamente', cost: '1PI', desc: 'Ignora um crítico inimigo, um ataque surpresa ou efeito de controle de grupo.' },
        { name: 'Agir em sequência', cost: '1PI', desc: 'Segue atrás de uma ação de um aliado, mesmo se não for o seu turno. Essa ação é um sucesso automático.' },
        { name: 'Dar mais um suspiro', cost: '2PI', desc: 'Em 0 de stamina, não gasta stamina no próximo turno. Em 0 de vida, luta até receber mais um ataque. Em 0 de sanidade, resiste por mais 1 rodada sem enlouquecer.' }
      ],
      note: 'Você pode ter até um máximo de 3 pontos de inspiração'
    }
  }
}

// V3 :3430
export const NATURE_DATA: Record<string, Nature> = {
  Brutamontes: { buff: '+2 vida extra por nível (+5 a partir do nível 10)', debuff: 'CA naturalmente -2', habUnica: { name: 'Avanço Brutal', action: 'Especial', cost: '4S', desc: 'Avança a distância de seu movimento, atacando e empurrando todos na linha (inclui aliados), causando 2d6+(2×Corpo).' }, hp: '10 + 5d4 + 5×Corpo | Por nível: +5 + 3×Corpo', sta: '5 + 3d6 + 3×Corpo | Por nível: +3 + 3×Corpo | Rec: 5>7>10>15' },
  Guerreiro: { buff: 'Começa usando armas adjacentes leves e médias sem restrição de Corpo', debuff: '1 desvantagem em qualquer arma à distância', habUnica: { name: 'Rajada de Golpes', action: 'Especial', cost: '5S', desc: '1× por luta, por 2 rodadas, pode atacar uma vez a mais por ação padrão.' }, hp: '10 + 3d8 + 3×Corpo | Por nível: +5 + 2×Corpo', sta: '5 + 2d4 + 2×Corpo | Por nível: +3 + 2×Corpo+Mente | Rec: 3>5>8>12' },
  Atleta: { buff: 'Gasta 1 stamina a menos por ação (mín. 1)', debuff: '3 rodadas atacando seguidas = Exaustão', habUnica: { name: 'Limite Zero', action: 'Especial', cost: '99S', desc: '1× por cena: 2 rodadas sem gastar stamina de nenhuma fonte. Após: debuff de Atleta reseta e stamina recupera pela metade.' }, hp: '10 + 3d6 + 2×Corpo | Por nível: +5 + 2×Corpo', sta: '5 + 2d4 + 2×Mente | Por nível: +3 + Corpo+2×Mente | Rec: 3>6>9>13' },
  Velocista: { buff: 'Começa com 1 reação extra', debuff: 'Toma 2 de dano a mais de ataques', habUnica: { name: 'Tornado de Lâminas', action: 'Especial', cost: '15S', desc: 'Avança em direção a todos os inimigos na cena, ignorando restrições, e ataca todos com desvantagem. Se acertar todos, retorna e ataca novamente (½ dano). Ataques no avanço não gastam stamina.' }, hp: '10 + 2d6 + Corpo | Por nível: +5 + Corpo+Mente', sta: '5 + 3d6 + 3×Mente | Por nível: +3 + 3×Mente | Rec: 4>6>10>15' }
}

// V3 :3437
export const SUBATTR_SKILLS_EMBEDDED: SubSkills = {
  forca: [
    { name: 'Golpe Fortalecido', action: 'Passiva', cost: null, desc: '+2 dano e +1 acerto de ataques desarmados.' },
    { name: 'Golpe Adicional', action: 'Reação', cost: '2S', desc: 'Ao golpear com ataque adjacente, ataca novamente com desvantagem causando Corpo×2 de dano.' },
    { name: 'Agarrão Dominante', action: 'Passiva', cost: null, desc: 'Teste de segurar com vantagem; em sucesso, alvo fica Imobilizado além de Agarrado.' },
    { name: 'Golpe Aprimorado', action: 'Bônus', cost: '3S', desc: 'Antes de atacar, aprimora o próximo golpe: +1d de dano. Se acertar: alvo Derrubado ou afastado em ½ movimento.' },
    { name: 'Força Bruta', action: 'Passiva', cost: null, desc: 'Desarmado: bônus de Corpo como dano adicional, ignora redução pela metade. Armado: atinge área à frente (½ dano).' },
    { name: 'Acúmulo de Força', action: 'Livre', cost: '1S', desc: 'Ao usar habilidade, acumula +1 no bônus do próximo teste de Força (máx. +4).' },
    { name: 'Contra-Golpe Poderoso', action: 'Bônus', cost: '4S', desc: 'Desarmado: 2 golpes; se dano superar dano recebido, recupera reação. Armado: crítico garantido; +1× se quase cair.' },
    { name: 'Ponto Fraco', action: 'Completa', cost: '4S', desc: '[LB] Próximo ataque adjacente: crítico automático +50% dano. Após: Atordoado.', lb: true },
    { name: 'Arremesso Colossal', action: 'Passiva', cost: null, desc: '[LB] Teste de Corpo para levantar objeto pesado e arremessar. Dano conforme peso.', lb: true },
    { name: 'Frenesi Muscular', action: 'Livre', cost: '20HP/rod.', desc: '[LB] Frenesi: golpes adjacentes dano ×2, redução de dano dobra, +1× no crítico.', lb: true }
  ],
  vigor: [
    { name: 'Vitalidade Extra', action: 'Passiva', cost: null, desc: '+1d4 de vida por nível (retroativo).' },
    { name: 'Resistência Inata', action: 'Livre', cost: '2S', desc: 'Ao receber dano, nega parcialmente: começa em 1, +1 a cada uso. Acúmulos duram até o fim da luta.' },
    { name: 'Cura Aprimorada', action: 'Passiva', cost: null, desc: 'Ao receber cura (aliados ou descanso), +50% do efeito. Apenas 1× por cena.' },
    { name: 'Resistência Física', action: 'Passiva', cost: null, desc: 'Testes de resistência com vantagem e +2.' },
    { name: 'Dobra de Ação', action: 'Reação', cost: '2S', desc: 'Por 1 rodada, dobra uma das suas ações. 1× por descanso.' },
    { name: 'Avanço Implacável', action: 'Movimento', cost: '3S', desc: 'Caminha ½ deslocamento em direção a inimigo ganhando Corpo como escudo. Ao chegar: ataque livre e cura ½ do dano causado.' },
    { name: 'Bastião Vivo', action: 'Passiva', cost: null, desc: 'Evita naturalmente 25% de dano à distância. Aliados atrás de você imunes a rajadas e ataques em área.' },
    { name: 'Imunidade a Toxinas', action: 'Passiva', cost: null, desc: '[LB] Imune a venenos comuns. Sangramento e queimadura com dano -50%.', lb: true },
    { name: 'Acúmulo de Dano', action: 'Reação', cost: '1S', desc: '[LB] "Guarda" dano recebido para liberar como dano verdadeiro (Bônus+3S para liberar).', lb: true },
    { name: 'Segundo Fôlego', action: 'Passiva', cost: null, desc: '[LB] Ao cair em Morrendo pela 1ª vez na luta, levanta com ½ da vida. Não conta para limite de quedas.', lb: true }
  ],
  agilidade: [
    { name: 'Esquiva Natural', action: 'Passiva', cost: null, desc: '+2 na CA.' },
    { name: 'Passo Ágil', action: 'Passiva', cost: null, desc: '+1m de deslocamento (cresce em +1 a cada nível 4/8/12/16/20).' },
    { name: 'Ímpeto', action: 'Livre', cost: '2S', desc: 'Ao fim de ação de movimento, ganha 1 ação bônus.' },
    { name: 'Fluxo de Movimento', action: 'Passiva', cost: null, desc: 'Ações de movimento (parkour, escalar etc.) não podem ser interrompidas por motivos comuns.' },
    { name: 'Esquiva Oportunista', action: 'Reação', cost: '2S', desc: 'Durante ataque de oportunidade contra você, nega-o. 1× por alvo por luta.' },
    { name: 'Ataque Rápido', action: 'Passiva', cost: null, desc: 'Armas pequenas/leves e golpes desarmados: 2 ataques por ação padrão.' },
    { name: 'Recuo Tático', action: 'Bônus', cost: '4S', desc: 'Ao ser alvo de ataque de oportunidade, recua; inimigo prossegue com 2 desvantagens. Se errar: ataque simples grátis.' },
    { name: 'Reflexos Aumentados', action: 'Passiva', cost: null, desc: '[LB] +1 reação permanente.', lb: true },
    { name: 'Ações Coringa', action: 'Passiva', cost: null, desc: '[LB] +2 ações coringa no início de cada luta.', lb: true },
    { name: 'Turno Duplo', action: 'Passiva', cost: null, desc: '[LB] +1 turno adicional nas primeiras 2 rodadas.', lb: true }
  ],
  habilidade: [
    { name: 'Alcance Estendido', action: 'Passiva', cost: null, desc: '+4m de alcance em armas de disparo/arremesso.' },
    { name: 'Disparo e Recuo', action: 'Bônus', cost: '3S', desc: 'Após disparo, desloca ½ do movimento (completo se errar).' },
    { name: 'Disparo em Cone', action: 'Padrão+Movimento', cost: '5S', desc: 'Atira em cone à frente; 1d20: cada resultado par = +2 dano e re-rola (máx. 5×). Consome 1 pente.' },
    { name: 'Modificações Extras', action: 'Passiva', cost: null, desc: '+1 no limite de modificações de armas de disparo/arremesso.' },
    { name: 'Recarga Rápida', action: 'Livre', cost: '1S', desc: 'Usa item consumível à sua escolha (pentes, granadas, etc.).' },
    { name: 'Reconfigurar em Combate', action: 'Passiva', cost: null, desc: '1× por rodada: altera uma modificação da arma. Em interlúdio: +1 slot de aprimoramento para a missão.' },
    { name: 'Especialista em Duas Armas', action: 'Passiva', cost: null, desc: 'Com ao menos 1 arma à distância: remove penalidades, alvos independentes; usa Mente para ataques.' },
    { name: 'Reparação Rápida', action: 'Completa', cost: '7S', desc: '[LB] Conserta/fortifica arma, armadura ou objeto: retira debuffs ou aplica buffs pelo resto da luta.', lb: true },
    { name: 'Hiperfoco Ofensivo', action: 'Livre', cost: '10S', desc: '[LB] Por 1d4+1 rodadas: ataques têm chance de Vulnerável(20%), Sangramento 1d6(40%), Fraqueza(60%), Atordoamento(80%).', lb: true },
    { name: 'Grande Artífice', action: 'Especial', cost: '1×/arco', desc: '[LB] Modifica 1 item sem limites; mestre avalia e atribui buffs.', lb: true }
  ],
  sincronia: [
    { name: 'Rerolar Erro', action: 'Reação', cost: '1S', desc: 'Ao errar ataque, re-rola o teste. 1× a cada 2 rodadas.' },
    { name: 'Custo de Combo Reduzido', action: 'Passiva', cost: null, desc: 'Em combo: stamina reduzida em X (= bônus de acerto/dano do combo, máx. 5).' },
    { name: 'Flanqueamento Instantâneo', action: 'Movimento', cost: '4S', desc: 'Quando aliado a 4m ataca, você flanqueia o mesmo alvo (ignora ataques de oportunidade). Ambos +2 acerto/dano.' },
    { name: 'Combo Sincronizado', action: 'Passiva', cost: null, desc: 'Chance de erro em combo em equipe -5 (ambos: -15). Aliados extras: +5 apenas.' },
    { name: 'Espelho de Resultado', action: 'Passiva', cost: null, desc: 'Resultado de dado próximo ao anterior (margem 2): sucesso. Exatamente igual: crítico.' },
    { name: 'Copiar Ação', action: 'Reação', cost: '6S', desc: 'Realiza as mesmas ações de um inimigo contra qualquer alvo inimigo. 1× por inimigo por luta.' },
    { name: 'Stamina Regenerante', action: 'Passiva', cost: null, desc: '+2 stamina no início do turno; +1 por rodada em combo. Em combo em equipe, buff passa aos aliados.' },
    { name: 'Hiperfoco', action: 'Bônus', cost: '5S', desc: '[LB] Até fim da cena: não erra ataques (nat.1 = ½ dano). Falhas nos testes = efeito reduzido.', lb: true },
    { name: 'Stamina Otimizada', action: 'Passiva', cost: null, desc: '[LB] Todo gasto de stamina reduzido pela metade.', lb: true },
    { name: 'Sincronia Perfeita', action: 'Livre', cost: '10S', desc: '[LB] Sincronia com 1 aliado até o fim da luta: combo em equipe nunca reseta, margem crítico -1 para ambos.', lb: true }
  ],
  intelecto: [
    { name: 'Clareza Mental', action: 'Passiva', cost: null, desc: '+5 de sanidade por nível.' },
    { name: 'Reutilizar Consumíveis', action: 'Passiva', cost: null, desc: 'Itens consumíveis reutilizáveis após consumo com ½ da eficácia.' },
    { name: 'Análise de Campo', action: 'Padrão', cost: '3S', desc: 'Analisa alvo(s): vantagem e +2 nos testes contra eles até o fim da luta. (Completa: 1S×todos)' },
    { name: 'Escudo Humano', action: 'Reação+Bônus', cost: '4S', desc: 'Ao ser atacado com aliado a 4m, usa-o como escudo. Aliado ganha 5 de redução antes do ataque.' },
    { name: 'Contramedida Rápida', action: 'Reação+Movimento', cost: '5S', desc: 'Ao ser alvo de DoT/efeito negativo: reduz dano à metade (DoT) ou encerra o efeito.' },
    { name: 'Posicionamento Tático', action: 'Passiva', cost: null, desc: 'No início da luta: reposiciona em raio de 12m e usa 1 item como bônus. Se 1º na iniciativa: turno extra na 1ª rodada.' },
    { name: 'Decifrador Nato', action: 'Passiva', cost: null, desc: 'Ignora 1ª penalidade de decifração de artefato; substitui item-chave por improviso. 1×/cena: altera 1 parâmetro do efeito.' },
    { name: 'Resistência Mental', action: 'Passiva', cost: null, desc: '[LB] DT de testes de artefatos reduzida em Mente. Ao chegar em 0 sanidade pela 1ª vez: surto criativo ao invés de loucura.', lb: true },
    { name: 'Plano de Batalha', action: 'Completa', cost: '5S', desc: '[LB] Aliados que seguirem o plano: +4 em qualquer teste, +50% dano/cura e +1× no crítico.', lb: true },
    { name: 'Leitura Total', action: 'Passiva', cost: null, desc: '[LB] Após 2 rodadas: você e aliados sem ataques desprevenidos, vantagem, +4 acerto, +1× crítico.', lb: true }
  ]
}

// V3 :3512
export const CLASS_DATA_EMBEDDED: ClassData = {
  'Sobrevivente': {
    type: 'geral', skills: [
      { name: 'Instinto de Preservação', action: 'Passiva', cost: null, desc: 'Após sofrer Dano Massivo pela 1ª vez na cena, resiste com 1 de vida sem destruir membro.' },
      { name: 'Improvisador Nato', action: 'Completa', cost: '5S', desc: 'Improvisa uma arma usando o turno completo. Durabilidade: 2 rodadas. Dano conforme material.' },
      { name: 'Rastreador', action: 'Bônus', cost: '3S', desc: 'Teste de investigação com vantagem para achar algo útil durante o combate.' },
      { name: 'Adaptação Rápida', action: 'Passiva', cost: null, desc: 'Após receber um DoT pela 3ª vez na cena, toma 50% menos dano das próximas aplicações.' },
      { name: 'Força do Desespero', action: 'Passiva', cost: null, desc: 'Com <30% de vida: +2 em Força (Brutamontes/Guerreiro) ou Agilidade (Atleta/Velocista).' }
    ], ultimate: { name: 'Espírito Indomável', action: 'Passiva', cost: null, limit: '1×/cena', desc: 'Ao chegar em 0 de vida pela 1ª vez: levanta com 30% de vida, remove efeitos negativos, ignora limitações de movimento e penalidades por 3 rodadas (+5 em todos os testes). Após: Exaustão Grave + 1 ponto de Degradação Corporal.' }
  },
  'Combatente': {
    type: 'geral', skills: [
      { name: 'Treinamento Militar', action: 'Passiva', cost: null, desc: 'Penalidades de requisito de armas reduzidas: sem desvantagem, dano reduzido em apenas 25%.' },
      { name: 'Foco no Alvo', action: 'Passiva', cost: null, desc: '+1 de dano por ataque consecutivo no mesmo alvo (cumulativo).' },
      { name: 'Bloqueio Tático', action: 'Reação+Bônus', cost: '3S', desc: 'Bloqueio aprimorado: -75% dano. Crítico: -100% dano + golpe extra sem custo.' },
      { name: 'Ataque Reativo', action: 'Livre', cost: '5S', desc: 'Ao receber nat.1 do inimigo, ataca de volta com ataque simples.' },
      { name: 'Disciplina de Combate', action: 'Passiva', cost: null, desc: 'Testes mentais com 1 vantagem.' }
    ], ultimate: { name: 'Tempestade de Aço', action: 'Especial', cost: '20S', limit: '1×/luta', desc: 'Por 2 rodadas: todas as ações podem atacar sem custo de stamina, sem penalidades. Divide ataques entre inimigos no alcance. Cada acerto consecutivo: +1d4 de dano (dura 2 rodadas após).' }
  },
  'Tático': {
    type: 'geral', skills: [
      { name: 'Comando de Campo', action: 'Padrão', cost: '6S', desc: 'Troca sua ação padrão pela de um aliado próximo (+3 em qualquer teste). Não gasta a ação do aliado.' },
      { name: 'Leitura de Combate', action: 'Padrão', cost: '4S', desc: 'Analisa inimigos; vantagem no próximo teste contra eles. Pode passar para aliados com ação de fala.' },
      { name: 'Cobertura Coordenada', action: 'Movimento', cost: '3S', desc: 'Move aliado próximo em até ½ do seu deslocamento. Não impede ataques de oportunidade.' },
      { name: 'Avaliação Rápida', action: 'Passiva', cost: null, desc: '1× por rodada: 1 vantagem em qualquer teste, ou gasta fala para passar a vantagem para 1 aliado.' },
      { name: 'Plano de Contingência', action: 'Completa', cost: '1S+8S', desc: '1× por missão: "salva" estado da luta. Com ação de fala, reverte todos às posições salvas. Impede ataques de oportunidade.' }
    ], ultimate: { name: 'Xadrez de Sangue', action: 'Especial', cost: '5S+3S', limit: '1×/luta', desc: 'Reorganiza ordem de turno. Por 3 rodadas: gasta movimento para mover aliados (= Mente) a qualquer lugar. Rodada seguinte: sucesso garantido e +50% dano/redução para aliados movidos.' }
  },
  'Operador Técnico': {
    type: 'geral', skills: [
      { name: 'Hackear Equipamentos', action: 'Bônus', cost: '3S', desc: 'Assume controle de 1 equipamento tecnológico no campo de visão. Chance de falha conforme complexidade.' },
      { name: 'Sobrecarga de Implante', action: 'Bônus', cost: '5S', desc: 'Força implante além da capacidade. Próprio/aliado: efeitos dobrados. Inimigo: dano conforme tier.' },
      { name: 'Kit de Campo', action: 'Completa', cost: '3S', desc: 'Repara ou melhora equipamento tecnológico no alcance de movimento.' },
      { name: 'Controle Remoto', action: 'Passiva', cost: null, desc: 'Fora de combate: conecta a dispositivos (limite = Mente). Controla no turno em distância = 2× movimento.' },
      { name: 'Diagnóstico Instantâneo', action: 'Passiva', cost: null, desc: 'Ao atacar equipamento/implante inimigo, margem de crítico -2.' }
    ], ultimate: { name: 'Controle Absoluto', action: 'Especial', cost: '15S', limit: '1×/cena', desc: 'Por 3 rodadas: dispositivos simples sob controle; complexos: 50% chance de resistir. Implantes aliados: efeitos dobrados. Implantes inimigos: Sobrecarga (Mente×2 dano/turno). Após: skills inutilizáveis por 2 rodadas.' }
  },
  'Explorador': {
    type: 'geral', skills: [
      { name: 'Movimento Silencioso', action: 'Passiva', cost: null, desc: 'Toda ação de movimento é furtiva e impede ataques de oportunidade.' },
      { name: 'Conhecimento do Terreno', action: 'Passiva', cost: null, desc: 'Em locais já conhecidos: +50% movimento e vantagem em testes ofensivos.' },
      { name: 'Olhos Afiados', action: 'Padrão', cost: '7S', desc: 'Por 3 rodadas: vantagem e margem de crítico -2 contra 1 alvo. Atacar outro: desativa.' },
      { name: 'Fora da Caixa', action: 'Passiva', cost: null, desc: 'Ao fazer algo inesperado (arma improvisada, ação incomum), ganha vantagem.' },
      { name: 'Corrida de Emergência', action: 'Padrão', cost: '3S', desc: 'Por 2 rodadas: movimento dobrado e +1 reação. 1× por luta.' }
    ], ultimate: { name: 'Caçada Sem Fim', action: 'Especial', cost: '20S', limit: '1×/missão', desc: 'Por 3 rodadas: crit -2, deslocamento ×3, 1 ataque extra por inimigo diferente no caminho, esquivas automáticas. Pode marcar 1 alvo permanentemente (+50% dano, +1× crit, sempre visível).' }
  },
  'Infiltrador': {
    type: 'geral', skills: [
      { name: 'Ataque Fantasma', action: 'Passiva', cost: null, desc: 'Ataques desprevenidos: crítico garantido e +25% dano.' },
      { name: 'Ocultação Ativa', action: 'Movimento+Reação', cost: '4S', desc: 'Move ½ movimento completamente invisível a olhos humanos. (+2S para usar como reação.)' },
      { name: 'Ponto Cego', action: 'Movimento+Reação', cost: '2S', desc: 'Move para locais fora de câmeras, sensores de movimento, etc.' },
      { name: 'Sabotagem Rápida', action: 'Passiva', cost: null, desc: 'Ao desativar equipamento: vantagem e +2.' },
      { name: 'Reflexo Relâmpago', action: 'Passiva', cost: null, desc: 'Não toma ataques desprevenidos. Todas as reações com +2.' }
    ], ultimate: { name: 'Sombra Perfeita', action: 'Especial', cost: '10S', limit: '1×/luta', desc: 'Por 2 rodadas: absolutamente indetectável. Ataques desprevenidos: +1× crit + Fraqueza (1 rod.) + Vulnerável (2 turnos). Eliminar inimigo = +1 rodada de invisibilidade.' }
  },
  'Titã': {
    type: 'especifica', natureza: 'Brutamontes', skills: [
      { name: 'Pele de Aço', action: 'Passiva', cost: null, desc: 'Redução de dano +50%. Vida +2d4+Corpo por nível (retroativo).' },
      { name: 'Muralha Viva', action: 'Movimento+Reação', cost: '5S', desc: 'Entra na frente de ataque por aliado, tomando todo o dano. Redução de dano dobra.' },
      { name: 'Pés Firmes', action: 'Passiva', cost: null, desc: 'Imune a efeitos de controle de grupo.' },
      { name: 'Recuperação Rápida', action: 'Passiva', cost: null, desc: 'Sem receber ataques por 1 rodada completa: cura 10% da vida máxima/turno até ser atacado.' },
      { name: 'Imposição Física', action: 'Especial', cost: '6S', desc: 'Por 2 rodadas: inimigos com menos Corpo ficam Amedrontados. Aliados com menos Corpo: +1 Corpo e +5 dano adjacente.' }
    ], ultimate: { name: 'Bastião', action: 'Especial', cost: '15S', limit: '1×/luta', desc: 'Por 3 rodadas: imóvel, sem agir/reagir. Dano -90%. Aliados em 5m: dano ÷2. Ataque fatal em aliado próximo: entra na frente (-99% dano). Falha de ataque inimigo: revida automaticamente.' }
  },
  'Aniquilador': {
    type: 'especifica', natureza: 'Brutamontes', skills: [
      { name: 'Golpe Brutal', action: 'Passiva', cost: null, desc: 'Armas pesadas: +50% dano. Podem quebrar estruturas.' },
      { name: 'Carga Brutal', action: 'Passiva', cost: null, desc: 'Habilidade única aprimorada: 5d10+5×Corpo. Alvos agarrados e levados junto; ao bater em estrutura, dano adicional.' },
      { name: 'Armas Brutais', action: 'Passiva', cost: null, desc: 'Pode usar qualquer objeto pesado como arma eficaz.' },
      { name: 'Grito Brutal', action: 'Especial', cost: '6S', desc: 'Todos na cena ficam Atordoados. Por inimigo atordoado: +5 dano. Por aliado atordoado: +1× crítico.' },
      { name: 'Fúria Brutal', action: 'Passiva', cost: null, desc: 'A cada 10 de vida faltando da máxima: +2 dano e +1 redução de dano.' }
    ], ultimate: { name: 'Destruição Brutal', action: 'Especial', cost: null, limit: '1×/missão', desc: 'Frenesi por 3 rodadas: ataques adjacentes com dano verdadeiro. Por inimigo acertado: onda de choque (3m) — Derrubado + 3×Corpo. 3 inimigos diferentes em 1 rodada = ação padrão extra até fim da luta.' }
  },
  'Gladiador': {
    type: 'especifica', natureza: 'Guerreiro', skills: [
      { name: 'Combo Letal', action: 'Passiva', cost: null, desc: 'Combo solo aprimorado: +2 dano e +2 acerto por acerto (ao invés de +1).' },
      { name: 'Estilo de Combate', action: 'Passiva', cost: null, desc: 'Antes da luta escolhe Agressivo (+25% dano, ignora 50% redução, redução própria ÷2) ou Defensivo (+4 reação, redução ×2, dano ÷2).' },
      { name: 'Bloqueio Perfeito', action: 'Reação+Bônus', cost: '4S', desc: 'Usa arma adjacente para bloquear: -60% dano. Crítico: -99%.' },
      { name: 'Domínio de Arma', action: 'Passiva', cost: null, desc: 'Por nível com a mesma arma: +3 dano e -0,5 margem de crítico para aquela arma.' },
      { name: 'Olhos no Alvo', action: 'Especial', cost: '2S', desc: '1 inimigo não pode se esconder de você; vantagem e margem de crítico -2 contra ele.' }
    ], ultimate: { name: 'Mestre da Arena', action: 'Especial', cost: '12S', limit: '1×/luta', desc: 'Por 3 rodadas: alterna estilos no início do turno com efeitos dobrados. Por inimigo na cena: +3 dano, -1 margem crit, +1 reação.' }
  },
  'Exterminador': {
    type: 'especifica', natureza: 'Guerreiro', skills: [
      { name: 'Precisão Cirúrgica', action: 'Bônus', cost: '4S', desc: 'Marca 1 inimigo: próximo ataque que receber é crítico garantido. Expira se não atacado por 1 rodada.' },
      { name: 'Postura de Guerra', action: 'Passiva', cost: null, desc: '+2 de dano por acerto (cumulativo até o fim da luta).' },
      { name: 'Especialista em Armas', action: 'Passiva', cost: null, desc: 'Pode alternar entre armas como ação livre.' },
      { name: 'Instinto de Combate', action: 'Bônus', cost: '2S', desc: 'Reage garantidamente (exceto críticos) a um ataque.' },
      { name: 'Última Resistência', action: 'Especial', cost: 'XS', desc: 'Ao cair em Morrendo pela 1ª vez: gasta toda stamina, resiste por 1 rodada a mais com dano dobrado, sem custo de stamina.' }
    ], ultimate: { name: 'Fim do Combate', action: 'Especial', cost: 'X×3S', limit: '1×/missão', desc: 'Marca até X inimigos (X = Mente). Por 3 rodadas: todos os ataques com acerto e crítico garantido + Em Choque + Quebrado.' }
  },
  'Corredor de Linha': {
    type: 'especifica', natureza: 'Atleta', skills: [
      { name: 'Abertura de Caminho', action: 'Passiva', cost: null, desc: 'Ignora terreno difícil. Ao se deslocar, aliados em 2m ganham +4m de deslocamento no próximo turno.' },
      { name: 'Desvio Ofensivo', action: 'Especial', cost: '4S', desc: 'Move ½ deslocamento atravessando inimigos. Cada inimigo atravessado: -2 em esquiva e acerto até fim da rodada.' },
      { name: 'Redirecionamento', action: 'Especial', cost: '3S', desc: 'Ao errar ataque adjacente: reposiciona 3m e tenta novo ataque (-2 acerto). 1× por rodada.' },
      { name: 'Impulso Controlado', action: 'Passiva', cost: null, desc: '2 ações de movimento no mesmo turno: +5 redução até próximo turno e ignora 1 ataque de oportunidade. 1× por rodada.' },
      { name: 'Retirada Estratégica', action: 'Padrão+Movimento', cost: '5S', desc: 'Recua até 2× deslocamento em linha reta sem ataques de oportunidade. Próximo inimigo tem desvantagem até fim da rodada.' }
    ], ultimate: { name: 'Avanço Fluído', action: 'Especial', cost: '15S', limit: '1×/luta', desc: 'Por 3 rodadas: +2 ações de movimento. Ao fim de cada movimento, escolhe: ataque simples / usar item / +4m para aliado. Imune a Imobilizado e redução de movimento. 1º erro em esquiva ignorado.' }
  },
  'Lutador': {
    type: 'especifica', natureza: 'Atleta', skills: [
      { name: 'Mestre do Punho', action: 'Passiva', cost: null, desc: 'Escalas por nível — Nv.5: 3d6+Corpo | Nv.10: 4d6+2×Corpo | Nv.15: 5d8+2×Corpo | Nv.20: 6d10+3×Corpo (dano verdadeiro).' },
      { name: 'Defesa Reflexiva', action: 'Passiva', cost: null, desc: 'Bloqueios ignoram 60%/90% do dano. Esquivas não são reduzidas pela armadura.' },
      { name: 'Contra-Ataque Rápido', action: 'Passiva', cost: null, desc: 'Pode contra-atacar com esquiva normal, sem crítico necessário (-2 acerto e dano).' },
      { name: 'Chave de Submissão', action: 'Padrão', cost: '5S+1S', desc: 'Adjacente ao alvo: teste de Corpo para imobilizar. Sustentado: re-testa no início do turno (+1S).' },
      { name: 'Resistência Física', action: 'Passiva', cost: null, desc: 'DoTs com dano -50%. Testes de Corpo com vantagem. Imune a Quebrado e Em Choque. Atordoado: 50% de falha.' }
    ], ultimate: { name: 'Domínio do Corpo', action: 'Especial', cost: '20S', limit: '1×/luta', desc: 'Por 2 rodadas: ataques desarmados não podem ser reagidos; cada golpe permite ataque extra (½ dano); Imobilizado sem teste. Após: recupera ½ stamina máxima.' }
  },
  'Batedor Cinético': {
    type: 'especifica', natureza: 'Velocista', skills: [
      { name: 'Passo Fantasma', action: 'Especial', cost: '4S', desc: 'Anda 6m sem ataques de oportunidade. Se não visto: próximo ataque aplica Desprevenido.' },
      { name: 'Golpe Translúcido', action: 'Especial', cost: '5S', desc: 'Próximo golpe causa Vulnerável no alvo (dura até o próximo ataque que receber).' },
      { name: 'Ritmo Quebrado', action: 'Padrão+Movimento', cost: '8S', desc: 'Move antes de atacar: dano verdadeiro e atrasa o turno do alvo atingido.' },
      { name: 'Aceleração Tática', action: 'Especial', cost: '5S', desc: 'Próximo turno: todas as ações dobradas. Nos 2 turnos subsequentes: sem ação padrão.' },
      { name: 'Ressonância Cinética', action: 'Passiva', cost: null, desc: 'A cada 4 esquivas bem-sucedidas: onda de energia (2× movimento de dano, raio 6m) + movimento dobrado por 1 rodada.' }
    ], ultimate: { name: 'Impacto Omnidirecional', action: 'Especial', cost: '25S', limit: '1×/luta', desc: 'Aparece ao lado de até 3 inimigos, atacando cada um com acerto e crítico garantido. Escolhe onde reaparecer (raio 6m). Inimigos ficam Tonteados. Por inimigo eliminado: +1 ação padrão no próximo turno.' }
  },
  'Predador': {
    type: 'especifica', natureza: 'Velocista', skills: [
      { name: 'Dança das Lâminas', action: 'Passiva', cost: null, desc: 'Ao atingir inimigo desprevenido: pode gastar reação para reposicionar até 4m sem ataques de oportunidade.' },
      { name: 'Afiado e Breve', action: 'Especial', cost: '3S', desc: '+2d6 de dano se o alvo estiver sob qualquer efeito negativo ou DoT.' },
      { name: 'Olhar do Caçador', action: 'Passiva', cost: null, desc: 'Vantagem para identificar/rastrear inimigo que já atacou ao menos 1× na luta.' },
      { name: 'Desvanecer', action: 'Especial', cost: '4S', desc: 'Após causar dano: invisível por 2 turnos. 1× por rodada.' },
      { name: 'Pulso Preciso', action: 'Especial', cost: '2S', desc: 'Próximo ataque: margem de crítico -1. Se crítico: aplica Sangramento(1) ou Fraqueza(2) (1d2).' }
    ], ultimate: { name: 'Execução Silenciosa', action: 'Especial', cost: '10S', limit: '1×/luta', desc: 'Escolhe 1 inimigo visível. Desaparece, reaparece atrás dele. Ataque não pode ser reagido + crítico garantido + Vulnerável + Quebrado. Se abatido: repete em outro em alcance curto.' }
  }
}

// V3 :3644
export const SUBATTR_SKILLS_ALMA_EMBEDDED: SubSkills = {
  conexao: [
    { name: 'Vínculo Astral', action: 'Reação', cost: '1S', desc: 'Quando errar um ataque, pode usar essa habilidade para re-rolar o teste, limitado a 1 uso por cada 2 rodadas.' },
    { name: 'Custo Reduzido em Combo', action: 'Passiva', cost: null, desc: 'Seus custos de stamina enquanto mantiver os efeitos de combo são reduzidos em X (igual ao buff de acerto e dano recebido por combo), máx. 5.' },
    { name: 'Flanqueamento Espiritual', action: 'Movimento', cost: '4S', desc: 'Quando aliado a 4m realizar um ataque, você se desloca e flanqueia o mesmo alvo, ignorando ataques de oportunidade. Ambos ganham +2 em acerto e dano.' },
    { name: 'Elo de Almas', action: 'Especial', cost: '3S', desc: 'Se outro aliado tiver o atributo de Alma desbloqueado, você pode se conectar com ele: ambos ganham +4m de movimento, 1 reação a mais e podem atacar mais uma vez por ação padrão causando metade do dano. O dano causado a qualquer um é dividido igualmente para ambos.' },
    { name: 'Proteção Kármica', action: 'Passiva', cost: null, desc: 'Todo ataque contra sua alma tem seu dano reduzido em 0,5 (arredonda para baixo).' },
    { name: 'Armadura Espiritual', action: 'Especial', cost: '2S/rod.', desc: 'Gastando sua ação bônus, externaliza a própria alma envolta do corpo: +2 na CA e +4 de redução de dano enquanto ativo.' },
    { name: 'Braços da Alma', action: 'Especial', cost: '4S/rod.', desc: 'Gastando todo o turno, invoca 2 braços adicionais que imitam seus ataques causando metade do dano. O ataque dos braços não é bloqueável e seu dano é absoluto.' }
  ],
  entendimento: [
    { name: 'Leitura de Alma', action: 'Passiva', cost: null, desc: 'Você pode olhar para a alma de um alvo e compreender quais emoções ele está sentindo naquele momento e o porquê de suas ações.' },
    { name: 'Mundo Astral — Iniciante', action: 'Completa', cost: null, desc: 'Você pode gastar uma ação completa para entrar no mundo astral, deixando o corpo no mesmo local. Pode se mover em raio de 50m do corpo, atravessar paredes e interagir com outras almas. Permanência máxima: 1 rodada sem consequências; a partir da 2ª recebe 1 de dano de alma por rodada.' },
    { name: 'Ataque Astral', action: 'Padrão', cost: null, desc: 'No plano astral, todos os ataques são corpo a corpo (1d20 sem modificadores, acerta em 13+). Cada acerto causa 1 de dano de alma com efeitos progressivos.' },
    { name: 'Bênção Espiritual', action: 'Especial', cost: '1 dano de alma', desc: 'Concede 1 buff a um aliado até o fim do combate, tomando 1 de dano de alma por aliado buffado. Bênção do Escudo: +3 CA e +5 redução. Bênção da Espada: +1d de dano. Bênção do Arco: ação padrão extra e movimento dobrado.' },
    { name: 'Presença Astral Ampliada', action: 'Passiva', cost: null, desc: 'Você pode entrar no mundo astral gastando apenas uma ação bônus ao invés de uma ação completa.' },
    { name: 'Resistência Temporal', action: 'Passiva', cost: null, desc: 'Você consegue ficar 1 rodada a mais no plano astral sem consequências (total: 2 rodadas seguras).' },
    { name: 'Domínio Etéreo', action: 'Passiva', cost: null, desc: 'Você domina completamente o plano astral. Pode interagir livremente com qualquer alma, conhece a localização exata de todos os seres na cena e pode retornar ao corpo como ação livre.' }
  ]
}

// V3 :4855
export const REGRAS_ORDER: [string, string][] = [
  ['critico', 'CRÍTICO'], ['durabilidade', 'DURABILIDADE'],
  ['tiposDano', 'TIPOS DE DANO'], ['categoriasDano', 'CATEGORIAS DE DANO'],
  ['duasArmas', 'DUAS ARMAS'], ['distancias', 'DISTÂNCIAS'], ['chance', 'CHANCE'],
  ['arredondamentos', 'ARREDONDAMENTOS']
]

export const EMBEDDED_RULES: Rules = {
  CLASS_DATA: CLASS_DATA_EMBEDDED,
  SUBATTR_SKILLS: SUBATTR_SKILLS_EMBEDDED,
  SUBATTR_SKILLS_ALMA: SUBATTR_SKILLS_ALMA_EMBEDDED,
  SYSTEMS: SYSTEMS_EMBEDDED,
  ACTIONS: ACTIONS_EMBEDDED,
  SAN_TIERS: SAN_TIERS_EMBEDDED,
  ARSENAL: null,
  NATURE_DATA,
  STATUS_NEG,
  STATUS_POS,
  STATUS_DESC,
  STATUS_DURATIONS,
  PERICIAS_DATA_1,
  PERICIAS_DATA_2,
}
