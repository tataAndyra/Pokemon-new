import { GymThemeId, MapBuilding, MapNpc, TileType, WorldMapZone } from '../types/game';
import { resolveGymTheme } from '../utils/worldArt';

const INT_CHAR_MAP: Record<string, TileType> = {
  '#': 'interior_wall',
  '.': 'interior_floor',
  '=': 'path',
  'C': 'counter',
  'T': 'table',
  'M': 'slot_machine',
  'D': 'pc_desk',
  '+': 'heal_pad',
  'R': 'rug_exit',
  'W': 'water',
  '~': 'deep_water',
  'B': 'bridge',
  'F': 'flowers',
  'O': 'rock',
};

function parseIntTiles(rows: string[], w: number): TileType[][] {
  return rows.map((r) =>
    r.padEnd(w, '#').slice(0, w).split('').map((ch) => INT_CHAR_MAP[ch] || 'interior_floor')
  );
}

// Outdoor zone + building ID -> specific NPCs inside that building
/** Arquétipos de residentes para casas genéricas — 2 são escolhidos de forma determinística por casa. */
const HOUSE_NPC_POOL: Omit<MapNpc, 'id' | 'x' | 'y' | 'dir'>[] = [
  {
    name: 'Cozinheira Aposentada', role: 'guide', jacketColor: '#f97316', hairColor: '#fef3c7', hairStyle: 'buns', jacketStyle: 'vest',
    dialogue: [
      'Acabei de preparar um bolo de Oran Berry! Infelizmente ele é só para humanos — seus Pokémon preferem as berries do quintal.',
      'Dica de mestre de cozinha: berries colhidas no mapa curam status! Sempre guarde algumas para as rotas longas.',
    ],
  },
  {
    name: 'Ex-Treinador', role: 'guide', jacketColor: '#334155', hairColor: '#475569', hairStyle: 'short', jacketStyle: 'denim',
    dialogue: [
      'Já bati em 8 Ginásios na minha juventude. A lição que ficou: nunca subestime um tipo Planta com Leech Seed.',
      'Antes de enfrentar um Líder, cheque as fraquezas da equipe dele. Um bom time vence com estratégia, não só com força!',
    ],
  },
  {
    name: 'Criança Curiosa', role: 'guide', jacketColor: '#eab308', hairColor: '#7c2d12', hairStyle: 'spiky',
    dialogue: [
      'Você sabia que dá para pescar apertando [F] perto da água? Eu pesquei um Magikarp gigante ontem!',
      'Minha mãe não deixa eu sair sozinho nas rotas, mas eu sei tudo sobre os Pokémon selvagens daqui!',
    ],
  },
  {
    name: 'Jardineiro', role: 'guide', jacketColor: '#16a34a', hairColor: '#14532d', hairStyle: 'curly', jacketStyle: 'coat',
    dialogue: [
      'As flores desta região lembram as de Johto! Plantei até umas berries no canteiro do fundo.',
      'Sabia que Starf e Enigma Berry são raríssimas? Se achar uma, pense duas vezes antes de usar!',
    ],
  },
  {
    name: 'Pescador Aposentado', role: 'guide', jacketColor: '#0ea5e9', hairColor: '#94a3b8', hairStyle: 'long', jacketStyle: 'sailor',
    dialogue: [
      'Passei a vida inteira no mar. Barcos partem dos portos para as outras regiões — fale com os marinheiros!',
      'Paciência é tudo na pesca. Aquele movimento do flutuador? É um Gyarados no fundo, com certeza.',
    ],
  },
  {
    name: 'Estudante de História', role: 'guide', jacketColor: '#7c3aed', hairColor: '#1e1b4b', hairStyle: 'ponytail',
    dialogue: [
      'Estudo as lendas das 7 regiões. Dizem que Pokémon lendários aparecem em rotas específicas em noites especiais...',
      'A Liga Pokémon reúne os maiores treinadores de cada região. Sonho em ver a Elite Four de Kanto ao vivo!',
    ],
  },
  {
    name: 'Enfermeira em Folga', role: 'guide', jacketColor: '#f43f5e', hairColor: '#fecdd3', hairStyle: 'bob', jacketStyle: 'coat',
    dialogue: [
      'Descanse sempre que puder! Centros Pokémon são gratuitos e as camas deste tapete também recuperam a equipe.',
      'Queimadura e veneno drenam HP a cada turno. Cura de status é tão importante quanto Poções!',
    ],
  },
  {
    name: 'Colecionador', role: 'guide', jacketColor: '#a855f7', hairColor: '#3b0764', hairStyle: 'wavy', jacketStyle: 'sport',
    dialogue: [
      'Estou montando uma Pokédex completa — 809 espécies! Já vi até Pokémon shiny, que brilham diferente.',
      'Trocas e compras no Mercado entre jogadores são ótimas para completar a coleção. Fique de olho nos negócios!',
    ],
  },
  {
    name: 'Professor Aposentado', role: 'guide', jacketColor: '#f8fafc', hairColor: '#e2e8f0', hairStyle: 'short', jacketStyle: 'coat',
    dialogue: [
      'Naturezas e EVs decidem batalhas de alto nível. Um Gengar tímido e um corajoso são Pokémon completamente diferentes!',
      'Evoluções por nível, pedra, amizade... cada espécie tem seu jeito. Paciência com o seu parceiro!',
    ],
  },
  {
    name: 'Viajante do Mundo', role: 'guide', jacketColor: '#0d9488', hairColor: '#134e4a', hairStyle: 'braids', jacketStyle: 'kimono',
    dialogue: [
      'Já andei de trem entre Kanto e Johto e de barco até Hoenn! A malha de viagem liga todas as regiões.',
      'Cada região tem seu charme: as montanhas de Sinnoh, as cidades de Unova... e as praias de Alola são o paraíso!',
    ],
  },
  {
    name: 'Guarda-Livros', role: 'guide', jacketColor: '#b45309', hairColor: '#78350f', hairStyle: 'buns', jacketStyle: 'vest',
    dialogue: [
      'O segredo de um bom treinador é economizar. Venda itens encontrados nas rotas e fique de olho no Gold Rush!',
      'Já li tudo sobre a Equipe do Mal e as lendas regionais. Se precisar de um mapa, aperte [M]!',
    ],
  },
  {
    name: 'Monge Viajante', role: 'guide', jacketColor: '#f59e0b', hairColor: '#292524', hairStyle: 'long', jacketStyle: 'kimono',
    dialogue: [
      'O equilíbrio entre treinador e Pokémon é tudo. Batalhas sábias evitam golpes arriscados sem necessidade.',
      'Medito ao amanhecer e treino com a equipe ao entardecer. Disciplina supera talento bruto!',
    ],
  },
];

const BUILDING_NPCS: Record<string, MapNpc[]> = {
  // === KANTO ===
  'kanto_pallet:pal_home': [
    {
      id: 'kanto_mom', name: 'Mãe', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#f43f5e', hairColor: '#92400e',
      hairStyle: 'bob', jacketStyle: 'vest', pantsColor: '#334155',
      dialogue: [
        'Querido(a)! Você voltou para visitar Pallet Town? Descanse um pouco e tome um café comigo!',
        'Curei 100% da sua equipe! Siga sempre pela Rota 1 ao norte com confiança.',
      ],
    },
    {
      id: 'kanto_home_console', name: 'Conselheiro da TV', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#0284c7', hairColor: '#0f172a',
      dialogue: ['Na TV está passando a Liga de Kanto! Use [M] para Voar entre cidades ou [F] para pescar na praia ao sul!'],
    },
  ],
  'kanto_pallet:pal_rival_home': [
    {
      id: 'kanto_daisy_oak', name: 'Daisy Carvalho', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#b45309', hairStyle: 'long',
      dialogue: [
        'Oi! O Blue já saiu para desafiar os Ginásios seguindo pela Rota 1 rumo a Viridian City!',
        'Dica: use o Mapa [M] para ver os Pokémon selvagens de cada rota antes de viajar!',
      ],
    },
  ],
  'kanto_pallet:pal_lab': [
    {
      id: 'kanto_oak', name: 'Prof. Carvalho', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#94a3b8', hairStyle: 'short',
      dialogue: [
        'Olá! Bem-vindo ao meu Laboratório em Pallet Town! Este é o vasto mundo dos Pokémon!',
        'Minha missão como pesquisador é catalogar todas as espécies de Kanto até Alola na Pokédex.',
        'Tome cuidado na grama alta e utilize Poké Balls com precisão após enfraquecer os Pokémon selvagens.',
        'Colete as 8 Insígnias de cada região para desbloquear a Bicicleta, Prancha de Surf, Mega Evolução e Z-Moves!',
      ],
    },
  ],
  // === ILHAS SEVII (FRLG) ===
  'sevii_one_island:one_network': [
    {
      id: 'sevii_celio', name: 'Celio', role: 'guide', x: 8, y: 4, dir: 'down',
      jacketColor: '#0ea5e9', hairColor: '#0f172a', hairStyle: 'short', jacketStyle: 'coat',
      giftItemId: 'tri_pass',
      giftDialogue: [
        'Este é o Tri-Pass! Ele libera o Seagallop entre as Ilhas 1, 2 e 3 — e também a rota até Vermilion (Hi-Speed 7).',
        'Guarde bem: sem ele, nenhum ferry das Sevii aceita você a bordo!',
      ],
      dialogue: [
        'Bem-vindo ao Centro de Rede Pokémon da Ilha 1! Sou o Celio, responsável pela rede de comunicações das Sevii.',
        'Bill me falou de você... Tome este passe, ele é seu!',
      ],
    },
    {
      id: 'sevii_celio_assistant', name: 'Assistente da Rede', role: 'guide', x: 10, y: 4, dir: 'down',
      jacketColor: '#0f766e', hairColor: '#78350f', hairStyle: 'long',
      giftItemId: 'rainbow_pass',
      giftDialogue: [
        'O Celio concluiu a Rede! Este Rainbow Pass libera os ferries para as Ilhas 4, 5, 6 e 7.',
        'Ele disse: só para treinadores que chegaram ao Hall da Fama. Parabéns!',
      ],
      dialogue: [
        'Sou a assistente do Celio. Quando o Rubi da Rede foi restaurado, ele liberou as rotas do sul.',
        'Se venceste a Liga, toma este Rainbow Pass para as Ilhas 4 a 7!',
      ],
    },
  ],
  'sevii_kindle_road:kindle_spa': [
    {
      id: 'kindle_spa_oldman', name: 'Senhor do Ember Spa', role: 'guide', x: 7, y: 4, dir: 'down',
      jacketColor: '#f59e0b', hairColor: '#e2e8f0', hairStyle: 'short',
      giftItemId: 'hm06',
      giftDialogue: [
        'Receba a HM06 (Rock Smash)! Ela quebra as pedras frágeis de Kindle Road, do Túnel da Rocha e do Victory Road.',
        'HMs são discos reutilizáveis: ensine a um Pokémon da sua equipe e o caminho se abre!',
      ],
      dialogue: [
        'Bem-vindo ao Ember Spa das águas termais! Descanse a alma... e quem sabe encontre um segredo de pedra por aqui.',
      ],
    },
  ],
  'kanto_viridian:vir_school': [
    {
      id: 'kanto_school_teacher', name: 'Instrutora Clara', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#2563eb', hairColor: '#1e293b', hairStyle: 'ponytail',
      dialogue: [
        'Bem-vindo à Escola de Treinadores de Viridian! Lembre-se das vantagens de tipo: Água vence Fogo, Fogo vence Grama e Grama vence Água!',
        'Enfraqueça Pokémon selvagens até a barra vermelha e use Status (Paralisia/Sono) para multiplicar suas chances de captura.',
      ],
    },
    {
      id: 'kanto_school_student', name: 'Aluno Lucas', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#16a34a', hairColor: '#78350f',
      dialogue: ['Na Floresta de Viridian ao norte você pode encontrar Pikachu raro e evoluir Caterpie ou Weedle bem rápido!'],
    },
  ],
  'kanto_viridian:vir_gym': [
    {
      id: 'kanto_vir_t1', name: 'Domador Cole', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#78350f', hairColor: '#0f172a', hatStyle: 'classic', hatColor: '#92400e',
      dialogue: ['Apenas treinadores de elite chegam ao último ginásio de Kanto! Enfrente a força da terra!'],
      team: [{ speciesId: 28, level: 27 }, { speciesId: 105, level: 28 }],
      rewardMoney: 1650, rewardGems: 8,
    },
    {
      id: 'kanto_vir_t2', name: 'Faixa-Preta Takashi', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#92400e', hairColor: '#1c1917', hatStyle: 'bandana', hatColor: '#b45309',
      dialogue: ['Os tremores deste ginásio vão derrubar qualquer intruso antes de falar com o Chefe!'],
      team: [{ speciesId: 51, level: 28 }, { speciesId: 111, level: 29 }],
      rewardMoney: 1750, rewardGems: 8,
    },
    {
      id: 'kanto_vir_t3', name: 'Ás Subordinado Samuel', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#18181b', hairColor: '#475569', jacketStyle: 'coat',
      dialogue: ['Giovanni é invencível! Primeiro passe por Nidoqueen e Nidoking!'],
      team: [{ speciesId: 31, level: 29 }, { speciesId: 34, level: 30 }],
      rewardMoney: 1950, rewardGems: 10,
    },
    {
      id: 'kanto_giovanni', name: 'Líder Giovanni', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#18181b', hairColor: '#0f172a', jacketStyle: 'coat', badgeId: 'earth',
      dialogue: [
        'Você derrotou meus subordinados e os sete ginásios anteriores. Impressionante!',
        'Como Líder Supremo de Viridian, mostrarei o poder implacável do tipo Terrestre. Conquiste a 8ª Insígnia para acessar o Planalto Índigo!',
      ],
      team: [
        { speciesId: 53, level: 29, moves: ['bodyslam', 'earthquake', 'slash', 'hypervoice'] },
        { speciesId: 51, level: 29, moves: ['earthquake', 'dig', 'mudslap', 'rockslide'] },
        { speciesId: 31, level: 30, moves: ['earthquake', 'sludgebomb', 'bodyslam', 'rockslide'] },
        { speciesId: 34, level: 31, moves: ['earthquake', 'poisonjab', 'thunderbolt', 'rockslide'] },
        { speciesId: 112, level: 33, moves: ['earthquake', 'rockslide', 'stoneedge', 'superpower'] },
      ],
      rewardMoney: 7500, rewardGems: 55,
    },
  ],
  'kanto_pewter:pew_museum': [
    {
      id: 'kanto_museum_curator', name: 'Diretor do Museu', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#78350f', hairColor: '#cbd5e1',
      dialogue: [
        'Bem-vindo ao Museu de Ciências de Pewter! Exibimos fósseis pré-históricos de Omanyte, Kabuto e Aerodactyl!',
        'Fale com o Dr. Fóssil à direita para restaurar fósseis ou com o Avaliador de Relíquias para vender minérios!',
      ],
    },
    {
      id: 'kanto_pewter_fossil_npc', name: 'Dr. Fóssil', role: 'fossil_reviver', x: 11, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#cbd5e1', hatStyle: 'straw_hat', jacketStyle: 'coat',
      dialogue: ['Posso restaurar fósseis antigos de todas as regiões em Pokémon vivos!'],
    },
    {
      id: 'kanto_pewter_relic_npc', name: 'Avaliador Relíquias', role: 'relic_buyer', x: 6, y: 6, dir: 'right',
      jacketColor: '#0284c7', hairColor: '#1e293b', jacketStyle: 'vest',
      dialogue: ['Compro minérios de Cobre, Ferro, Platina, Ouro e Star Pieces pelo melhor preço ou por Gemas!'],
    },
  ],
  'kanto_pewter:pew_gym': [
    {
      id: 'kanto_pew_t1', name: 'Escoteiro Liam', role: 'trainer', x: 11, y: 9, dir: 'left', sightRange: 4,
      jacketColor: '#b45309', hairColor: '#451a03', hatStyle: 'straw_hat', hatColor: '#d97706',
      dialogue: ['Ei! Você está há anos-luz de distância para enfrentar o Brock! Mostre sua força primeiro!'],
      team: [{ speciesId: 74, level: 9 }, { speciesId: 27, level: 10 }],
      rewardMoney: 550, rewardGems: 3,
    },
    {
      id: 'kanto_pew_t2', name: 'Montanhista Bruno', role: 'trainer', x: 6, y: 5, dir: 'right', sightRange: 4,
      jacketColor: '#92400e', hairColor: '#292524', hatStyle: 'bandana', hatColor: '#78350f',
      dialogue: ['As rochas do Monte Moon moldaram a resistência dos meus Pokémon!'],
      team: [{ speciesId: 74, level: 10 }, { speciesId: 111, level: 11 }],
      rewardMoney: 650, rewardGems: 4,
    },
    {
      id: 'kanto_brock', name: 'Líder Brock', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#d97706', hairColor: '#292524', jacketStyle: 'vest', badgeId: 'boulíder',
      dialogue: [
        'Minha defesa é sólida como as rochas do Monte Moon!',
        'Vença para conquistar a Insígnia da Rocha e desbloquear a Bicicleta Mach!',
      ],
      team: [
        { speciesId: 74, level: 11, moves: ['tackle', 'defensecurl', 'rockthrow', 'mudslap'] },
        { speciesId: 111, level: 12, moves: ['tackle', 'rockthrow', 'rocktomb', 'mudslap'] },
        { speciesId: 95, level: 13, moves: ['tackle', 'rockthrow', 'rocktomb', 'dragonbreath'] },
      ],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'kanto_cerulean:cer_bike': [
    {
      id: 'kanto_bike_owner', name: 'Gerente da Loja de Bikes', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#ea580c', hairColor: '#451a03',
      dialogue: [
        'Nossas Bicicletas Mach são perfeitas para acelerar pela Ciclovia entre Celadon e Fuchsia!',
        'Vença o Líder Brock em Pewter para liberar a Bicicleta [B] e correr pelas rotas de Kanto!',
      ],
    },
  ],
  'kanto_nugget_cape:cer_bill_house': [
    {
      id: 'kanto_bill', name: 'Pesquisador Bill', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#ea580c',
      dialogue: [
        'E aí! Eu sou o Bill, criador do Sistema de Armazenamento Pokémon (PC) usado em todos os Centros Pokémon!',
        'Aqui no Cabo de Cerulean você encontra Eevee, Dratini e Clefairy raros na beira do penhasco!',
      ],
    },
  ],
  'kanto_rock_tunnel:r10_power_plant': [
    {
      id: 'kanto_power_tech', name: 'Engenheiro da Usina', role: 'guide', x: 8, y: 3, dir: 'down',
      jacketColor: '#ca8a04', hairColor: '#1e293b',
      dialogue: [
        'Os geradores da Usina Elétrica da Rota 10 atraem Magnemite, Electabuzz, Pikachu e até o lendário Zapdos!',
        'Se encontrar cristais brilhantes nas paredes de rocha do Túnel, pressione [E] para minerar pedras raras!',
      ],
    },
  ],
  'kanto_route5:r5_daycare': [
    {
      id: 'kanto_daycare_lady', name: 'Cuidadora da Creche', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#92400e', hairStyle: 'bob', jacketStyle: 'vest',
      dialogue: [
        'Bem-vindo à Creche da Rota 5! Fale com o Mestre da Creche ao lado para cruzar Pokémon e chocar ovos com IVs herdados!',
      ],
    },
    {
      id: 'kanto_daycare_breeder', name: 'Mestre da Creche', role: 'daycare', x: 9, y: 3, dir: 'down',
      jacketColor: '#db2777', hairColor: '#78350f', hatStyle: 'straw_hat', jacketStyle: 'vest',
      dialogue: ['Vamos cruzar dois Pokémon compatíveis e gerar um ovo com IVs herdados e Egg Move!'],
    },
    {
      id: 'kanto_daycare_eggtutor', name: 'Tutora Egg Moves', role: 'egg_tutor', x: 4, y: 6, dir: 'right',
      jacketColor: '#f43f5e', hairColor: '#92400e', hatStyle: 'beret', jacketStyle: 'vest',
      dialogue: ['Ensino Egg Moves e golpes de Prioridade raros por Cash, Pontos PvP ou Gemas!'],
    },
  ],
  'kanto_saffron:saf_dojo': [
    {
      id: 'kanto_karate_master', name: 'Mestre Karatê Koichi', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#b45309', hairColor: '#0f172a',
      dialogue: [
        'O Dojo de Luta de Saffron treina corpo e mente! Fale com nossos mestres ao lado para aprender golpes competitivos ou ajustar a Natureza!',
      ],
    },
    {
      id: 'kanto_dojo_tutor', name: 'Tutor Competitivo', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#0f172a', hatStyle: 'bandana',
      dialogue: ['Ensino Stealth Rock, U-turn, Knock Off, Earthquake e dezenas de golpes competitivos!'],
    },
    {
      id: 'kanto_dojo_disciple', name: 'Faixa-Preta Kenji', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#dc2626', hairColor: '#1c1917',
      dialogue: ['Treine sua equipe até o Nível 22+ para enfrentar o Ginásio de Saffron sem dificuldades!'],
    },
  ],
  'kanto_vermilion:ver_fanclub': [
    {
      id: 'kanto_fanclub_pres', name: 'Presidente do Fã-Clube', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#cbd5e1',
      dialogue: [
        'Meu amado Rapidash é fofo, inteligente e veloz como o vento! Aproveite nosso Lembrador de Golpes e o Avaliador de Relíquias aqui dentro!',
      ],
    },
    {
      id: 'kanto_vermilion_relearner', name: 'Lembrador Fã-Clube', role: 'move_relearner', x: 9, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#1e293b', jacketStyle: 'coat',
      dialogue: ['Esqueceu algum golpe do learnset do seu Pokémon? Posso relembrar qualquer um por $600!'],
    },
    {
      id: 'kanto_vermilion_relic', name: 'Comprador Relíquias', role: 'relic_buyer', x: 4, y: 6, dir: 'right',
      jacketColor: '#ca8a04', hairColor: '#451a03',
      dialogue: ['Compro minérios da mineração por excelente preço ou troco por Gemas!'],
    },
  ],
  'kanto_lavender:lav_fuji_house': [
    {
      id: 'kanto_fuji_aide', name: 'Ajudante do Santuário', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#64748b', hairColor: '#cbd5e1',
      dialogue: [
        'O Sr. Fuji cuida de Pokémon órfãos e acolhe viajantes que cruzam a Torre Pokémon rumo à Ponte do Silêncio.',
        'Os pescadores das Rotas 12–15 ao sul contam que Snorlax dorme tranquilo perto dos canais!',
      ],
    },
  ],
  'kanto_fuchsia:fuc_warden': [
    {
      id: 'kanto_safari_warden', name: 'Guardião do Safari', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#059669', hairColor: '#f59e0b',
      dialogue: [
        'A Zona do Safari fica logo pelo portão oeste de Fuchsia! Lá você encontra Scyther, Pinsir, Kangaskhan, Tauros e Dratini!',
        'Leve bastante Ultra Balls no PokéMart antes de explorar a reserva!',
      ],
    },
  ],
  'kanto_safari_zone:saf_rest': [
    {
      id: 'kanto_safari_ranger', name: 'Ranger do Safari', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#16a34a', hairColor: '#451a03', hairStyle: 'short', hatStyle: 'straw_hat', hatColor: '#15803d', jacketStyle: 'vest',
      dialogue: [
        'Bem-vindo ao Abrigo de Descanso da Zona do Safari! Curei 100% do HP e PP da sua equipe!',
        'Boa sorte caçando Scyther, Tauros, Kangaskhan e Dratini pelas gramas da reserva!',
      ],
    },
  ],
  'kanto_cerulean:cer_gym': [
    {
      id: 'kanto_cer_t1', name: 'Nadadora Diana', role: 'trainer', x: 11, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#0ea5e9', hairColor: '#f59e0b', hairStyle: 'ponytail',
      dialogue: ['A piscina olímpica de Cerulean é perfeita para meus Pokémon aquáticos brilharem!'],
      team: [{ speciesId: 116, level: 13 }, { speciesId: 118, level: 14 }],
      rewardMoney: 750, rewardGems: 4,
    },
    {
      id: 'kanto_cer_t2', name: 'Marinheiro Luis', role: 'trainer', x: 6, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#0369a1', hairColor: '#1e293b', hatStyle: 'classic', hatColor: '#f8fafc',
      dialogue: ['Marujo nenhum atravessa esta ponte sem encarar uma maré alta de ataques!'],
      team: [{ speciesId: 54, level: 14 }, { speciesId: 8, level: 15 }],
      rewardMoney: 850, rewardGems: 5,
    },
    {
      id: 'kanto_misty', name: 'Líder Misty', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#ea580c', badgeId: 'cascade', hairStyle: 'ponytail',
      dialogue: [
        'Meus Pokémon aquáticos têm a força dos sete mares!',
        'Derrote-me para liberar a Prancha de Surf e o acesso às rotas centrais de Kanto!',
      ],
      team: [
        { speciesId: 120, level: 15, moves: ['watergun', 'confusion', 'recover', 'bubblebeam'] },
        { speciesId: 55, level: 16, moves: ['watergun', 'confusion', 'scratch', 'scald'] },
        { speciesId: 121, level: 18, moves: ['watergun', 'confusion', 'recover', 'bubblebeam'] },
      ],
      rewardMoney: 3800, rewardGems: 35,
    },
  ],
  'kanto_vermilion:ver_gym': [
    {
      id: 'kanto_ver_t1', name: 'Técnico Breno', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#ca8a04', hairColor: '#1e293b', hatStyle: 'visor', hatColor: '#facc15',
      dialogue: ['Cuidado com as bobinas Tesla! Uma faísca já basta para paralisar sua equipe!'],
      team: [{ speciesId: 100, level: 16 }, { speciesId: 81, level: 17 }],
      rewardMoney: 950, rewardGems: 5,
    },
    {
      id: 'kanto_ver_t2', name: 'Soldado Rick', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#a16207', hairColor: '#78350f', hatStyle: 'bandana', hatColor: '#ca8a04',
      dialogue: ['Treinei sob as ordens rígidas do Tenente Surge! Alta voltagem máxima!'],
      team: [{ speciesId: 25, level: 17 }, { speciesId: 100, level: 18 }],
      rewardMoney: 1050, rewardGems: 5,
    },
    {
      id: 'kanto_ver_t3', name: 'Engenheiro Tucker', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#eab308', hairColor: '#334155', jacketStyle: 'coat',
      dialogue: ['Se sobreviver ao meu Electabuzz, talvez esteja pronto para o Tenente!'],
      team: [{ speciesId: 125, level: 18 }, { speciesId: 101, level: 19 }],
      rewardMoney: 1150, rewardGems: 6,
    },
    {
      id: 'kanto_surge', name: 'Líder Tenente Surge', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ca8a04', hairColor: '#fde047', jacketStyle: 'vest', badgeId: 'thunder',
      dialogue: [
        'Ei garoto! Meus Pokémon Elétricos salvaram minha vida em combate!',
        'Aguente a descarga de alta voltagem para conquistar a Insígnia do Trovão!',
      ],
      team: [
        { speciesId: 101, level: 19, moves: ['spark', 'thundershock', 'thunderwave', 'tackle'] },
        { speciesId: 82, level: 20, moves: ['thundershock', 'spark', 'thunderwave', 'tackle'] },
        { speciesId: 26, level: 22, moves: ['thunderbolt', 'quickattack', 'bodyslam', 'thunderwave'] },
      ],
      rewardMoney: 4300, rewardGems: 38,
    },
  ],
  'kanto_celadon:cel_gym': [
    {
      id: 'kanto_cel_t1', name: 'Jardineira Flora', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#16a34a', hairColor: '#92400e', hatStyle: 'straw_hat', hatColor: '#22c55e',
      dialogue: ['Não pise nos canteiros do conservatório! Primeiro enfrente minhas plantas!'],
      team: [{ speciesId: 69, level: 19 }, { speciesId: 43, level: 19 }],
      rewardMoney: 1100, rewardGems: 5,
    },
    {
      id: 'kanto_cel_t2', name: 'Bela Tamires', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#22c55e', hairColor: '#1e293b', hairStyle: 'long', jacketStyle: 'kimono',
      dialogue: ['As flores da Erika têm espinhos venenosos! Vamos testar sua equipe!'],
      team: [{ speciesId: 70, level: 20 }, { speciesId: 2, level: 21 }],
      rewardMoney: 1200, rewardGems: 6,
    },
    {
      id: 'kanto_cel_t3', name: 'Botânica Lori', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#15803d', hairColor: '#b45309', hairStyle: 'ponytail',
      dialogue: ['O pólen de Gloom e as vinhas de Tangela guardam o altar da Líder Erika!'],
      team: [{ speciesId: 44, level: 21 }, { speciesId: 114, level: 22 }],
      rewardMoney: 1300, rewardGems: 6,
    },
    {
      id: 'kanto_erika', name: 'Líder Erika', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#16a34a', hairColor: '#1e293b', badgeId: 'rainbow', hairStyle: 'long', jacketStyle: 'kimono',
      dialogue: [
        'O perfume das flores de Celadon acalma o espírito antes da batalha.',
        'Mostre sua sintonia com a natureza para conquistar a Insígnia Arco-Íris!',
      ],
      team: [
        { speciesId: 71, level: 21, moves: ['razorleaf', 'gigadrain', 'poisonsting', 'vinewhip'] },
        { speciesId: 114, level: 22, moves: ['vinewhip', 'absorb', 'poisonsting', 'razorleaf'] },
        { speciesId: 45, level: 24, moves: ['gigadrain', 'razorleaf', 'sludgebomb', 'bodyslam'] },
      ],
      rewardMoney: 4800, rewardGems: 40,
    },
  ],
  'kanto_fuchsia:fuc_gym': [
    {
      id: 'kanto_fuc_t1', name: 'Ninja Kayden', role: 'trainer', x: 12, y: 11, dir: 'left', sightRange: 5,
      jacketColor: '#4c1d95', hairColor: '#0f172a', hatStyle: 'bandana', hatColor: '#6b21a8',
      dialogue: ['Um ninja ataca das sombras antes mesmo que você perceba o veneno!'],
      team: [{ speciesId: 109, level: 21 }, { speciesId: 88, level: 22 }],
      rewardMoney: 1350, rewardGems: 6,
    },
    {
      id: 'kanto_fuc_t2', name: 'Malabarista Shawn', role: 'trainer', x: 5, y: 8, dir: 'right', sightRange: 5,
      jacketColor: '#7e22ce', hairColor: '#94a3b8', hatStyle: 'beret', hatColor: '#9333ea',
      dialogue: ['Fumaça tóxica e presas venenosas cercam o dojo de Fuchsia!'],
      team: [{ speciesId: 24, level: 22 }, { speciesId: 42, level: 23 }],
      rewardMoney: 1450, rewardGems: 7,
    },
    {
      id: 'kanto_fuc_t3', name: 'Mestre Ninja Kirk', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#581c87', hairColor: '#e2e8f0', hatStyle: 'bandana', hatColor: '#3b0764',
      dialogue: ['Atravessou os biombos secretos do dojo? Agora encare a névoa venenosa final!'],
      team: [{ speciesId: 89, level: 23 }, { speciesId: 110, level: 24 }],
      rewardMoney: 1550, rewardGems: 8,
    },
    {
      id: 'kanto_koga', name: 'Líder Koga', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#6b21a8', hairColor: '#94a3b8', badgeId: 'soul',
      dialogue: [
        'Fwahahaha! Um verdadeiro ninja confunde o inimigo com veneno e sombras!',
        'Supere minhas armadilhas para levar a Insígnia da Alma!',
      ],
      team: [
        { speciesId: 49, level: 24, moves: ['bugbuzz', 'psychic', 'gust', 'poisonsting'] },
        { speciesId: 110, level: 25, moves: ['sludgebomb', 'toxic', 'bodyslam', 'spark'] },
        { speciesId: 89, level: 26, moves: ['sludgebomb', 'poisonjab', 'crunch', 'bodyslam'] },
        { speciesId: 24, level: 27, moves: ['crunch', 'earthquake', 'gunkshot', 'coil'] },
      ],
      rewardMoney: 5500, rewardGems: 45,
    },
  ],
  'kanto_saffron:saf_gym': [
    {
      id: 'kanto_saf_t1', name: 'Psíquico Johan', role: 'trainer', x: 11, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#6d28d9', hairColor: '#1e293b', hatStyle: 'visor', hatColor: '#a855f7',
      dialogue: ['Vi nos meus sonhos você cruzando essa ponte estelar hoje!'],
      team: [{ speciesId: 64, level: 22 }, { speciesId: 97, level: 23 }],
      rewardMoney: 1400, rewardGems: 7,
    },
    {
      id: 'kanto_saf_t2', name: 'Médium Amanda', role: 'trainer', x: 6, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#9333ea', hairColor: '#312e81', hairStyle: 'bob',
      dialogue: ['Os poderes telecinéticos de Saffron dobram o próprio espaço ao redor!'],
      team: [{ speciesId: 80, level: 23 }, { speciesId: 103, level: 24 }],
      rewardMoney: 1500, rewardGems: 7,
    },
    {
      id: 'kanto_saf_t3', name: 'Oráculo Preston', role: 'trainer', x: 11, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#581c87', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: ['Último portal antes da Sabrina! Minha telepatia não falha!'],
      team: [{ speciesId: 122, level: 24 }, { speciesId: 80, level: 25 }],
      rewardMoney: 1600, rewardGems: 8,
    },
    {
      id: 'kanto_sabrina', name: 'Líder Sabrina', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#7e22ce', hairColor: '#312e81', badgeId: 'marsh', hairStyle: 'long',
      dialogue: [
        'Eu previ sua chegada há três dias. A força psíquica dobra a realidade.',
        'Prove que seu vínculo supera minhas visões para ganhar a Insígnia do Pântano!',
      ],
      team: [
        { speciesId: 122, level: 24, moves: ['psychic', 'confusion', 'energyball', 'calmmind'] },
        { speciesId: 80, level: 25, moves: ['psychic', 'surf', 'calmmind', 'amnesia'] },
        { speciesId: 65, level: 27, moves: ['psychic', 'shadowball', 'calmmind', 'energyball'] },
      ],
      rewardMoney: 6200, rewardGems: 48,
    },
  ],
  'kanto_saffron:saf_silph': [
    {
      id: 'kanto_silph_pres', name: 'Presidente Silph Co.', role: 'guide', x: 8, y: 3, dir: 'down',
      jacketColor: '#0f172a', hairColor: '#cbd5e1',
      dialogue: [
        'Bem-vindo à matriz da Silph Co. em Saffron City! Nossos técnicos operam o Relearner e o Apagador de Golpes aqui mesmo!',
      ],
    },
    {
      id: 'kanto_silph_relearner', name: 'Mestre Relearner', role: 'move_relearner', x: 11, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#1e293b', jacketStyle: 'coat',
      dialogue: ['Relembre qualquer golpe antigo do learnset do seu Pokémon por $600!'],
    },
    {
      id: 'kanto_silph_deleter', name: 'Apagador de Golpes', role: 'move_deleter', x: 6, y: 6, dir: 'right',
      jacketColor: '#be123c', hairColor: '#475569',
      dialogue: ['Deseja apagar algum golpe indesejado? Faço isso gratuitamente!'],
    },
  ],
  'kanto_lavender:lav_tower': [
    {
      id: 'kanto_mr_fuji', name: 'Sr. Fuji (Torre Pokémon)', role: 'guide', x: 8, y: 3, dir: 'down',
      jacketColor: '#64748b', hairColor: '#f8fafc',
      dialogue: [
        'Bem-vindo à sagrada Torre Pokémon de Lavender Town. Aqui honramos a memória dos Pokémon de toda Kanto.',
        'Os Snorlax da Ponte do Silêncio e os Gastly da torre respondem bem às Berries aromáticas — colha-as nas árvores pelo mundo!',
      ],
    },
  ],
  'kanto_cinnabar:cin_gym': [
    {
      id: 'kanto_cin_t1', name: 'Cientista Avery', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#f8fafc', hairColor: '#dc2626', jacketStyle: 'coat',
      dialogue: ['Os testes térmicos do vulcão de Cinnabar começam com meu time de Fogo!'],
      team: [{ speciesId: 58, level: 24 }, { speciesId: 77, level: 25 }],
      rewardMoney: 1550, rewardGems: 8,
    },
    {
      id: 'kanto_cin_t2', name: 'Ladrão Dalton', role: 'trainer', x: 6, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#991b1b', hairColor: '#0f172a', hatStyle: 'bandana', hatColor: '#ef4444',
      dialogue: ['O calor dessa ponte vulcânica não é para qualquer treinador!'],
      team: [{ speciesId: 38, level: 25 }, { speciesId: 5, level: 26 }],
      rewardMoney: 1650, rewardGems: 8,
    },
    {
      id: 'kanto_cin_t3', name: 'Pirotécnico Quinn', role: 'trainer', x: 11, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#dc2626', hairColor: '#fb923c', hatStyle: 'visor', hatColor: '#f97316',
      dialogue: ['Passe pela erupção final antes de desafiar o gênio Blaine!'],
      team: [{ speciesId: 78, level: 26 }, { speciesId: 126, level: 27 }],
      rewardMoney: 1800, rewardGems: 9,
    },
    {
      id: 'kanto_blaine', name: 'Líder Blaine', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#f8fafc', jacketStyle: 'coat', badgeId: 'volcano',
      dialogue: [
        'Hah! Espero que tenha trazido Anti-Queimadura, pois meu vulcão entra em erupção agora!',
        'Vença para receber a Insígnia do Vulcão! Depois enfrente Giovanni em Viridian!',
      ],
      team: [
        { speciesId: 38, level: 27, moves: ['flamethrower', 'fireblast', 'quickattack', 'willowisp'] },
        { speciesId: 78, level: 28, moves: ['flamewheel', 'fireblast', 'quickattack', 'bodyslam'] },
        { speciesId: 126, level: 29, moves: ['flamethrower', 'firefang', 'brickbreak', 'thunderbolt'] },
        { speciesId: 59, level: 31, moves: ['flamethrower', 'fireblast', 'crunch', 'extremespeed'] },
      ],
      rewardMoney: 6800, rewardGems: 50,
    },
  ],
  'kanto_cinnabar:cin_lab': [
    {
      id: 'kanto_cinnabar_scientist', name: 'Pesquisador Cinnabar', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#64748b', hairStyle: 'short',
      dialogue: [
        'No Laboratório de Cinnabar restauramos DNA ancestral e fósseis de todas as eras! Fale com a Dra. Amber à direita!',
      ],
    },
    {
      id: 'kanto_cinnabar_fossil', name: 'Dra. Amber (Fósseis)', role: 'fossil_reviver', x: 11, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#92400e', hatStyle: 'straw_hat', jacketStyle: 'coat',
      dialogue: ['Trouxe fósseis ou minérios? Posso reviver Omanyte, Aerodactyl, Tyrunt e muitos outros!'],
    },
    {
      id: 'kanto_cinnabar_relearner', name: 'Eng. Relearner', role: 'move_relearner', x: 6, y: 6, dir: 'right',
      jacketColor: '#0284c7', hairColor: '#1e293b', jacketStyle: 'coat',
      dialogue: ['Quer recuperar um golpe antigo para enfrentar Blaine? Posso ensinar por $600!'],
    },
  ],
  'kanto_indigo:ind_league': [
    {
      id: 'e4_kanto_lorelei', name: 'Elite 4 Lorelei', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#7c3aed', hairColor: '#dc2626', hairStyle: 'long',
      dialogue: ['Ninguém supera a precisão congelante dos meus Pokémon de Gelo!'],
      team: [
        { speciesId: 87, level: 28, moves: ['icebeam', 'surf', 'bodyslam', 'aquajet'] },
        { speciesId: 91, level: 29, moves: ['icebeam', 'surf', 'spikes', 'hydropump'] },
        { speciesId: 131, level: 30, moves: ['icebeam', 'surf', 'bodyslam', 'blizzard'] },
      ],
      rewardMoney: 3600, rewardGems: 15,
    },
    {
      id: 'e4_kanto_bruno', name: 'Elite 4 Bruno', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#b45309', hairColor: '#1c1917',
      dialogue: ['Hoo hah! Força bruta e disciplina inabalável nos punhos!'],
      team: [
        { speciesId: 95, level: 29, moves: ['rockslide', 'earthquake', 'rocktomb', 'bodyslam'] },
        { speciesId: 106, level: 30, moves: ['highjumpkick', 'machpunch', 'rockslide', 'suckerpunch'] },
        { speciesId: 68, level: 31, moves: ['closecombat', 'stoneedge', 'knockoff', 'bulletpunch'] },
      ],
      rewardMoney: 3800, rewardGems: 15,
    },
    {
      id: 'e4_kanto_agatha', name: 'Elite 4 Agatha', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#581c87', hairColor: '#e2e8f0', hairStyle: 'bob',
      dialogue: ['As sombras fantasmagóricas de Kanto vão testar seu espírito de treinador!'],
      team: [
        { speciesId: 24, level: 31, moves: ['poisonjab', 'crunch', 'earthquake', 'bodyslam'] },
        { speciesId: 93, level: 32, moves: ['shadowball', 'sludgebomb', 'hypnosis', 'darkpulse'] },
        { speciesId: 94, level: 33, moves: ['shadowball', 'sludgebomb', 'hypnosis', 'darkpulse'] },
      ],
      rewardMoney: 4000, rewardGems: 15,
    },
    {
      id: 'e4_kanto_lance', name: 'Elite 4 Lance', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#b91c1c', hairColor: '#ef4444',
      dialogue: ['Os dragões do Planalto Índigo não perdoam hesitação!'],
      team: [
        { speciesId: 130, level: 32, moves: ['waterfall', 'icefang', 'earthquake', 'crunch'] },
        { speciesId: 142, level: 33, moves: ['stoneedge', 'earthquake', 'crunch', 'roost'] },
        { speciesId: 149, level: 35, moves: ['outrage', 'dragonclaw', 'earthquake', 'firefang'] },
      ],
      rewardMoney: 4500, rewardGems: 25,
    },
    {
      id: 'champ_kanto_blue', name: 'Campeão Blue', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#1d4ed8', hairColor: '#92400e',
      dialogue: ['Você chegou até o topo do Planalto Índigo! Mostre se merece o título de Campeão de Kanto!'],
      team: [
        { speciesId: 65, level: 34, moves: ['psychic', 'shadowball', 'calmmind', 'energyball'] },
        { speciesId: 59, level: 35, moves: ['flamethrower', 'extremespeed', 'crunch', 'wildcharge'] },
        { speciesId: 9, level: 36, moves: ['hydropump', 'icebeam', 'flashcannon', 'earthquake'] },
        { speciesId: 6, level: 37, shiny: true, moves: ['flamethrower', 'airslash', 'dragonclaw', 'earthquake'] },
      ],
      rewardMoney: 8500, rewardGems: 60,
    },
  ],

  'sevii_three_island:three_house': [
    {
      id: 'three_house_keeper', name: 'Guardião da Vila', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#0f172a', hairStyle: 'short', jacketStyle: 'coat',
      dialogue: [
        'As Ilhas Sevii vivem em paz há anos... mas a Equipe dos Foguetes tem roubado berries na Floresta a oeste.',
        'A pequena Lostelle saiu para colher frutas e não voltou. Se encontrar ela na Floresta de Berries, traga-a de volta!',
      ],
    },
    {
      id: 'three_house_sailor', name: 'Navegador Ancião', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#0369a1', hairColor: '#e2e8f0', hairStyle: 'long', jacketStyle: 'sailor',
      dialogue: [
        'O Seagallop Hi-Speed 7 conecta a Ilha 3 a Vermilion. Sem o Tri-Pass, porém, nenhum ferry te deixa embarcar.',
        'Dizem que o técnico Celio da Ilha 1 consegue ligar as ilhas ao sistema de trocas de Kanto. Visite-o!',
      ],
    },
  ],
  // === JOHTO ===
  'johto_ecruteak:ecr_gym': [
    {
      id: 'johto_joh_t1', name: 'Médium Martha', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#6d28d9', hairColor: '#1e293b', hairStyle: 'bob',
      dialogue: ['Ouço sussurros etéreos vindos dos altares de Ecruteak... Prepare-se!'],
      team: [{ speciesId: 92, level: 20 }, { speciesId: 93, level: 21 }],
      rewardMoney: 1300, rewardGems: 7,
    },
    {
      id: 'johto_joh_t2', name: 'Sábia Edith', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#4c1d95', hairColor: '#cbd5e1', jacketStyle: 'kimono',
      dialogue: ['As almas guardiãs da Torre Queimada protegem o caminho até Morty!'],
      team: [{ speciesId: 93, level: 21 }, { speciesId: 200, level: 22 }],
      rewardMoney: 1450, rewardGems: 7,
    },
    {
      id: 'johto_joh_t3', name: 'Invocador Grace', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#5b21b6', hairColor: '#a855f7', hatStyle: 'beret', hatColor: '#7c3aed',
      dialogue: ['Se não resistir às maldições espectrais, não alcançará o Líder Morty!'],
      team: [{ speciesId: 92, level: 22 }, { speciesId: 200, level: 23 }],
      rewardMoney: 1600, rewardGems: 8,
    },
    {
      id: 'johto_morty', name: 'Líder Morty', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#eab308', badgeId: 'fog',
      dialogue: [
        'As torres antigas de Johto guardam segredos ancestrais e espectros lendários!',
        'Conquiste a Insígnia da Neblina para abrir o Monte Silver e Hoenn!',
      ],
      team: [
        { speciesId: 92, level: 21, moves: ['lick', 'hypnosis', 'nightshade', 'curse'] },
        { speciesId: 200, level: 22, moves: ['shadowball', 'confusion', 'psyshock', 'willowisp'] },
        { speciesId: 93, level: 24, moves: ['shadowball', 'lick', 'hypnosis', 'darkpulse'] },
        { speciesId: 94, level: 26, moves: ['shadowball', 'sludgebomb', 'hypnosis', 'darkpulse'] },
      ],
      rewardMoney: 5000, rewardGems: 45,
    },
  ],
  'johto_violet:vio_gym': [
    {
      id: 'vio_falkner', name: 'Líder Falkner', role: 'gym_leader', x: 8, y: 2, dir: 'down', badgeId: 'zephyr',
      jacketColor: '#0284c7', hairColor: '#1e293b', hatStyle: 'visor', hatColor: '#0284c7',
      dialogue: ['Os pássaros de Violet voam mais alto que qualquer torre! Conquiste a Insígnia do Zéfiro!'],
      team: [
        { speciesId: 16, level: 19, moves: ['tackle', 'sandattack', 'gust', 'quickattack'] },
        { speciesId: 17, level: 21, moves: ['gust', 'quickattack', 'whirlwind', 'sandattack'] },
      ],
      rewardMoney: 3200, rewardGems: 20,
    },
    {
      id: 'vio_falkner_apprentice', name: 'Falcoeira Rina', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#0ea5e9', hairColor: '#78350f', hatStyle: 'visor', hatColor: '#0ea5e9',
      dialogue: ['O Sr. Falkner nunca perde uma revoada!'],
      team: [{ speciesId: 163, level: 18 }, { speciesId: 17, level: 19 }],
      rewardMoney: 1400, rewardGems: 6,
    },
  ],
  'johto_ilex:ile_gym': [
    {
      id: 'ile_bugsy', name: 'Líder Bugsy', role: 'gym_leader', x: 8, y: 2, dir: 'down', badgeId: 'hive',
      jacketColor: '#65a30d', hairColor: '#7c3aed',
      dialogue: ['Insetos são fortes e evoluem rápido! Vença meu Scyther e conquiste a Insígnia da Colmeia!'],
      team: [
        { speciesId: 14, level: 21, moves: ['poisonsting', 'harden'] },
        { speciesId: 11, level: 21, moves: ['tackle', 'harden', 'bugbite'] },
        { speciesId: 123, level: 23, moves: ['quickattack', 'wingattack', 'uturn', 'doubleteam'] },
      ],
      rewardMoney: 3400, rewardGems: 22,
    },
    {
      id: 'ile_bug_trainee', name: 'Caçador José', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#84cc16', hairColor: '#78350f', hatStyle: 'straw_hat', hatColor: '#fde047',
      dialogue: ['As Apricorns desta floresta atraem Pineco e Yanma famintos!'],
      team: [{ speciesId: 205, level: 20 }, { speciesId: 193, level: 21 }],
      rewardMoney: 1500, rewardGems: 6,
    },
  ],
  'johto_goldenrod:joh_gym_whitney': [
    {
      id: 'joh_whitney', name: 'Líder Whitney', role: 'gym_leader', x: 8, y: 2, dir: 'down', badgeId: 'plain',
      jacketColor: '#ec4899', hairColor: '#fb7185',
      dialogue: ['Meu Miltank adora brincar! Vença nossa brincadeira e conquiste a Insígnia da Planície!'],
      team: [
        { speciesId: 35, level: 21, moves: ['pound', 'sing', 'metronome', 'encore'] },
        { speciesId: 30, level: 23, moves: ['poisonsting', 'bite', 'doublekick', 'toxic'] },
        { speciesId: 241, level: 24, moves: ['rollout', 'stomp', 'milkdrink', 'attract'] },
      ],
      rewardMoney: 3800, rewardGems: 28,
    },
    {
      id: 'joh_whitney_beauty', name: 'Beleza Victoria', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#f472b6', hairColor: '#b45309', hairStyle: 'long',
      dialogue: ['Beleza e fofura também vencem batalhas!'],
      team: [{ speciesId: 35, level: 20 }, { speciesId: 39, level: 21 }],
      rewardMoney: 1500, rewardGems: 6,
    },
  ],
  'johto_mahogany:mah_gym': [
    {
      id: 'mah_pryce', name: 'Líder Pryce', role: 'gym_leader', x: 8, y: 2, dir: 'down', badgeId: 'glacier',
      jacketColor: '#0284c7', hairColor: '#e2e8f0',
      dialogue: ['As águas geladas ao norte forjam o caráter! Vença meu Piloswine e conquiste a Insígnia da Geleira!'],
      team: [
        { speciesId: 86, level: 26, moves: ['watergun', 'rest', 'aurorabeam', 'icywind'] },
        { speciesId: 87, level: 27, moves: ['icebeam', 'surf', 'rest', 'aurorabeam'] },
        { speciesId: 221, level: 28, moves: ['earthquake', 'rest', 'ancientpower', 'icefang'] },
      ],
      rewardMoney: 4600, rewardGems: 40,
    },
    {
      id: 'mah_pryce_student2', name: 'Esquiadora Ana', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#38bdf8', hairColor: '#f8fafc', hatStyle: 'beret', hatColor: '#38bdf8',
      dialogue: ['O veterano Pryce domina o gelo há cinquenta anos!'],
      team: [{ speciesId: 88, level: 24 }, { speciesId: 86, level: 25 }],
      rewardMoney: 1700, rewardGems: 7,
    },
  ],
  'johto_goldenrod:joh_radio': [
    {
      id: 'radio_dj_marina', name: 'DJ Marina', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#312e81', hatStyle: 'beret', hatColor: '#ec4899',
      dialogue: ['Bem-vindo à Torre de Rádio de Goldenrod! Transmitimos as 24h as melhores batidas de Johto e as previsões do tempo da Rota 34!'],
    },
    {
      id: 'radio_fan', name: 'Fã de Rádio Beto', role: 'guide', x: 4, y: 6, dir: 'right',
      jacketColor: '#0284c7', hairColor: '#78350f',
      dialogue: ['O sinal desta torre alcança até o Lago da Fúria... estranho ultimamente, com aqueles Gyarados furiosos.'],
    },
  ],
  'johto_national_park:park_office': [
    {
      id: 'park_organizer', name: 'Organizadora Kelly', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#65a30d', hairColor: '#92400e', hairStyle: 'ponytail',
      dialogue: ['O Concurso de Captura de Insetos acontece em dias especiais no Parque! Pegue a rede na recepção quando o evento estiver rolando.'],
    },
  ],
  'johto_cianwood:cia_gym': [
    {
      id: 'cia_chuck', name: 'Líder Chuck', role: 'gym_leader', x: 8, y: 2, dir: 'down', badgeId: 'storm',
      jacketColor: '#f97316', hairColor: '#1c1917',
      dialogue: ['Gwaaah! Minha esposa diz que treino demais! Vença meu Poliwrath e conquiste a Insígnia da Tempestade!'],
      team: [
        { speciesId: 56, level: 27, moves: ['karatechop', 'seismictoss', 'furyswipes', 'rockslide'] },
        { speciesId: 62, level: 29, moves: ['surf', 'icepunch', 'brickbreak', 'hypnosis'] },
      ],
      rewardMoney: 4400, rewardGems: 38,
    },
    {
      id: 'cia_chuck_surfer', name: 'Surfista Koji', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#0284c7', hairColor: '#78350f',
      dialogue: ['Depois do treino, o mar de Cianwood é meu segundo dojo!'],
      team: [{ speciesId: 72, level: 25 }, { speciesId: 90, level: 26 }],
      rewardMoney: 1800, rewardGems: 7,
    },
  ],
  'johto_silver:sil_league': [
    {
      id: 'e4_johto_will', name: 'Elite 4 Will', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#6d28d9', hairColor: '#a855f7',
      dialogue: ['Minha mente psíquica prevê cada movimento seu!'],
      team: [
        { speciesId: 178, level: 28, moves: ['psychic', 'airslash', 'calmmind', 'shadowball'] },
        { speciesId: 80, level: 29, moves: ['psychic', 'scald', 'calmmind', 'icebeam'] },
        { speciesId: 196, level: 30, moves: ['psychic', 'shadowball', 'calmmind', 'dazzlinggleam'] },
      ],
      rewardMoney: 4200, rewardGems: 18,
    },
    {
      id: 'e4_johto_koga', name: 'Elite 4 Koga', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#4c1d95', hairColor: '#94a3b8',
      dialogue: ['Técnicas ninja e veneno letal definem minha nova equipe da Elite Four!'],
      team: [
        { speciesId: 168, level: 29, moves: ['poisonjab', 'xscissor', 'shadowball', 'toxic'] },
        { speciesId: 89, level: 30, moves: ['sludgebomb', 'poisonjab', 'crunch', 'toxic'] },
        { speciesId: 169, level: 31, moves: ['airslash', 'poisonjab', 'crunch', 'uturn'] },
      ],
      rewardMoney: 4400, rewardGems: 18,
    },
    {
      id: 'e4_johto_bruno', name: 'Elite 4 Bruno', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#b45309', hairColor: '#1c1917',
      dialogue: ['Treinamos nas montanhas de Johto para superar qualquer limite!'],
      team: [
        { speciesId: 237, level: 30, moves: ['closecombat', 'bulletpunch', 'rockslide', 'suckerpunch'] },
        { speciesId: 107, level: 31, moves: ['machpunch', 'firefang', 'icepunch', 'bulletpunch'] },
        { speciesId: 68, level: 32, moves: ['closecombat', 'stoneedge', 'knockoff', 'bulletpunch'] },
      ],
      rewardMoney: 4600, rewardGems: 18,
    },
    {
      id: 'e4_johto_karen', name: 'Elite 4 Karen', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#1e1b4b', hairColor: '#60a5fa', hairStyle: 'bob',
      dialogue: ['Treinadores de verdade vencem com os Pokémon sombrios que mais amam!'],
      team: [
        { speciesId: 197, level: 31, moves: ['darkpulse', 'moonlight', 'psychic', 'shadowball'] },
        { speciesId: 229, level: 32, moves: ['darkpulse', 'flamethrower', 'sludgebomb', 'crunch'] },
        { speciesId: 248, level: 33, moves: ['stoneedge', 'earthquake', 'crunch', 'icefang'] },
      ],
      rewardMoney: 4900, rewardGems: 22,
    },
    {
      id: 'champ_johto_lance', name: 'Campeão Lance', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#b91c1c', hairColor: '#ef4444',
      dialogue: ['Bem-vindo ao topo do Monte Silver! Enfrente a fúria suprema dos Dragões de Johto!'],
      team: [
        { speciesId: 130, level: 33, moves: ['waterfall', 'icefang', 'earthquake', 'crunch'] },
        { speciesId: 6, level: 34, moves: ['flamethrower', 'airslash', 'dragonclaw', 'earthquake'] },
        { speciesId: 149, level: 35, moves: ['outrage', 'dragonclaw', 'earthquake', 'firefang'] },
        { speciesId: 142, level: 35, moves: ['stoneedge', 'crunch', 'earthquake', 'roost'] },
        { speciesId: 149, level: 37, moves: ['outrage', 'dragonclaw', 'earthquake', 'icebeam'] },
      ],
      rewardMoney: 10000, rewardGems: 70,
    },
  ],

  'johto_olivine:oli_house': [
    {
      id: 'oli_house_keeper', name: 'Faroleiro', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#f59e0b', hairColor: '#44403c', hairStyle: 'short', jacketStyle: 'coat',
      dialogue: [
        'Este farol guia todos os navios de Olivine. A luz vem do Ampharos da Líder Jasmine — o Amphy!',
        'Mas o Amphy está doente e não acende mais a luz. A Jasmine precisa de uma Poção Secreta da farmácia de Cianwood.',
      ],
    },
    {
      id: 'oli_house_sailor', name: 'Marinheiro Visitante', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#0ea5e9', hairColor: '#f8fafc', hairStyle: 'wavy', jacketStyle: 'sailor',
      dialogue: [
        'Sem a luz do farol, nossos barcos ficam presos no porto. A poesia de ver o Amphy iluminar a baía não tem preço.',
        'Se você for até Cianwood, volte pela estrada costeira — e treine antes, o Ginásio de Lutador de lá não perdoa!',
      ],
    },
  ],
  'johto_cianwood:cia_house': [
    {
      id: 'cia_house_fisherman', name: 'Pescador Marejado', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#2563eb', hairColor: '#1e3a8a', hairStyle: 'curly', jacketStyle: 'sailor',
      dialogue: [
        'Aqui eu pesquei tudo: Magikarp, Tentacruel... e um dia jurei ver algo GRANDE emergindo perto das Ilhas Remoinho!',
        'Dizem que um Pokémon lendário dorme sob as correntezas das Ilhas Remoinho, ao norte. Lugar perigoso, mas magnífico.',
      ],
    },
    {
      id: 'cia_house_pharmacist_wife', name: 'Herbalista', role: 'guide', x: 11, y: 6, dir: 'left',
      jacketColor: '#16a34a', hairColor: '#052e16', hairStyle: 'buns', jacketStyle: 'vest',
      dialogue: [
        'Minha farmácia prepara a famosa Poção Secreta — é ela que cura o Ampharos doente do Farol de Olivine!',
        'Leve uma Poção Secreta até a Jasmine em Olivine e o farol voltará a brilhar. O mar agradece, e os navios também.',
      ],
    },
  ],
  // === HOENN ===
  'hoenn_sootopolis:hoe_gym': [
    {
      id: 'hoenn_hoe_t1', name: 'Mergulhadora Connie', role: 'trainer', x: 11, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#0284c7', hairColor: '#fef08a', hairStyle: 'ponytail',
      dialogue: ['As águas cristalinas de Sootopolis refletem apenas treinadores elegantes!'],
      team: [{ speciesId: 119, level: 26 }, { speciesId: 73, level: 27 }],
      rewardMoney: 1700, rewardGems: 8,
    },
    {
      id: 'hoenn_hoe_t2', name: 'Bela Bridget', role: 'trainer', x: 6, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#06b6d4', hairColor: '#38bdf8', hairStyle: 'long',
      dialogue: ['A graciosidade da água vence pela fluidez e ritmo!'],
      team: [{ speciesId: 340, level: 27 }, { speciesId: 272, level: 28 }],
      rewardMoney: 1850, rewardGems: 9,
    },
    {
      id: 'hoenn_hoe_t3', name: 'Nadadora Olivia', role: 'trainer', x: 11, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#0891b2', hairColor: '#1e293b', hatStyle: 'visor', hatColor: '#22d3ee',
      dialogue: ['Prepare-se para a correnteza final antes do mestre Wallace!'],
      team: [{ speciesId: 121, level: 28 }, { speciesId: 131, level: 29 }],
      rewardMoney: 1950, rewardGems: 10,
    },
    {
      id: 'hoenn_wallace', name: 'Líder Wallace', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#06b6d4', hairColor: '#2dd4bf', jacketStyle: 'coat', badgeId: 'rain',
      dialogue: [
        'A beleza sinfônica da água em Sootopolis é incomparável!',
        'Vença para conquistar a Insígnia da Chuva e alcançar Ever Grande e Sinnoh!',
      ],
      team: [
        { speciesId: 272, level: 29, moves: ['surf', 'gigadrain', 'icebeam', 'bodyslam'] },
        { speciesId: 340, level: 30, moves: ['earthquake', 'surf', 'icebeam', 'waterfall'] },
        { speciesId: 230, level: 31, moves: ['surf', 'icebeam', 'dracometeor', 'hydropump'] },
        { speciesId: 350, level: 33, moves: ['surf', 'icebeam', 'recover', 'calmmind'] },
      ],
      rewardMoney: 6800, rewardGems: 55,
    },
  ],
  'hoenn_evergrande:evg_league': [
    {
      id: 'e4_hoenn_sidney', name: 'Elite 4 Sidney', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#1e293b', hairColor: '#dc2626', hairStyle: 'mohawk',
      dialogue: ['Vamos ter uma batalha cheia de atitude sombria em Ever Grande!'],
      team: [
        { speciesId: 262, level: 34, moves: ['crunch', 'darkpulse', 'icefang', 'suckerpunch'] },
        { speciesId: 319, level: 35, moves: ['crunch', 'waterfall', 'icefang', 'poisonjab'] },
        { speciesId: 359, level: 36, moves: ['knockoff', 'playrough', 'suckerpunch', 'swordsdance'] },
      ],
      rewardMoney: 5500, rewardGems: 20,
    },
    {
      id: 'e4_hoenn_phoebe', name: 'Elite 4 Phoebe', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#7c3aed', hairColor: '#0f172a', hairStyle: 'ponytail',
      dialogue: ['Os espíritos ancestrais do Monte Pyre lutam ao meu lado!'],
      team: [
        { speciesId: 302, level: 35, moves: ['shadowball', 'darkpulse', 'calmmind', 'psychic'] },
        { speciesId: 354, level: 36, moves: ['shadowball', 'shadowclaw', 'knockoff', 'willowisp'] },
        { speciesId: 477, level: 37, moves: ['shadowball', 'icepunch', 'earthquake', 'darkpulse'] },
      ],
      rewardMoney: 5800, rewardGems: 20,
    },
    {
      id: 'e4_hoenn_glacia', name: 'Elite 4 Glacia', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#0284c7', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Veja a elegância implacável da nevasca de Hoenn!'],
      team: [
        { speciesId: 478, level: 36, moves: ['icebeam', 'shadowball', 'blizzard', 'psychic'] },
        { speciesId: 131, level: 37, moves: ['icebeam', 'surf', 'bodyslam', 'psychic'] },
        { speciesId: 365, level: 38, moves: ['icebeam', 'surf', 'earthquake', 'blizzard'] },
      ],
      rewardMoney: 6100, rewardGems: 22,
    },
    {
      id: 'e4_hoenn_drake', name: 'Elite 4 Drake', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#991b1b', hairColor: '#f8fafc',
      dialogue: ['Sem coração forte, seus Pokémon cairão diante da majestade dos meus dragões!'],
      team: [
        { speciesId: 334, level: 37, moves: ['dragonclaw', 'dracometeor', 'moonblast', 'fireblast'] },
        { speciesId: 330, level: 38, moves: ['earthquake', 'dragonclaw', 'stoneedge', 'crunch'] },
        { speciesId: 373, level: 39, moves: ['outrage', 'dragonclaw', 'earthquake', 'crunch'] },
      ],
      rewardMoney: 6500, rewardGems: 25,
    },
    {
      id: 'champ_hoenn_steven', name: 'Campeão Steven', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#334155', hairColor: '#93c5fd',
      dialogue: ['Eu colecionei as pedras e metais mais raros de Hoenn. Mostre o brilho da sua equipe contra meu Metagross!'],
      team: [
        { speciesId: 227, level: 39, moves: ['ironhead', 'bravebird', 'roost', 'spikes'] },
        { speciesId: 306, level: 40, moves: ['stoneedge', 'ironhead', 'earthquake', 'crunch'] },
        { speciesId: 376, level: 41, moves: ['meteormash', 'earthquake', 'zenheadbutt', 'bulletpunch'] },
        { speciesId: 384, level: 43, shiny: true, moves: ['dragonascent', 'outrage', 'earthquake', 'extremespeed'] },
      ],
      rewardMoney: 12000, rewardGems: 80,
    },
  ],

  // === SINNOH ===
  'sinnoh_coronet:sin_gym': [
    {
      id: 'sinnoh_sin_t1', name: 'Garoto Elétrico Dylan', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#eab308', hairColor: '#1e293b', hatStyle: 'classic', hatColor: '#facc15',
      dialogue: ['Toda a rede elétrica de Sunyshore abastece este ginásio!'],
      team: [{ speciesId: 404, level: 34 }, { speciesId: 310, level: 35 }],
      rewardMoney: 2200, rewardGems: 10,
    },
    {
      id: 'sinnoh_sin_t2', name: 'Guitarrista Preston', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#ca8a04', hairColor: '#fde047', hairStyle: 'mohawk',
      dialogue: ['Sinta o solo de alta voltagem vibrar na arena inteira!'],
      team: [{ speciesId: 101, level: 35 }, { speciesId: 181, level: 36 }],
      rewardMoney: 2350, rewardGems: 10,
    },
    {
      id: 'sinnoh_sin_t3', name: 'Veterano Jerry', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#a16207', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: ['Faz tempo que o Volkner busca um desafiante digno. Prove que é você!'],
      team: [{ speciesId: 479, level: 36 }, { speciesId: 135, level: 37 }],
      rewardMoney: 2500, rewardGems: 12,
    },
    {
      id: 'sinnoh_volkner', name: 'Líder Volkner', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#eab308', hairColor: '#fde047', badgeId: 'beacon',
      dialogue: [
        'Finalmente um desafiante capaz de acender o Farol de Sunyshore!',
        'Vença para liberar a Liga de Sinnoh e o caminho para Unova!',
      ],
      team: [
        { speciesId: 26, level: 36, moves: ['thunderbolt', 'voltswitch', 'quickattack', 'bodyslam'] },
        { speciesId: 405, level: 38, moves: ['thunderbolt', 'crunch', 'icefang', 'voltswitch'] },
        { speciesId: 462, level: 39, moves: ['thunderbolt', 'flashcannon', 'thunderwave', 'voltswitch'] },
        { speciesId: 466, level: 41, moves: ['thunderbolt', 'firefang', 'earthquake', 'wildcharge'] },
      ],
      rewardMoney: 9000, rewardGems: 65,
    },
  ],
  'sinnoh_league:sin_league': [
    {
      id: 'e4_sinnoh_aaron', name: 'Elite 4 Aaron', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#16a34a', hairColor: '#22c55e',
      dialogue: ['Meus Pokémon insetos alcançaram a beleza e velocidade perfeitas!'],
      team: [
        { speciesId: 469, level: 41, moves: ['bugbuzz', 'airslash', 'uturn', 'psychic'] },
        { speciesId: 212, level: 42, moves: ['xscissor', 'bulletpunch', 'ironhead', 'swordsdance'] },
        { speciesId: 214, level: 43, moves: ['closecombat', 'xscissor', 'stoneedge', 'poisonjab'] },
      ],
      rewardMoney: 6800, rewardGems: 24,
    },
    {
      id: 'e4_sinnoh_bertha', name: 'Elite 4 Bertha', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#78350f', hairColor: '#cbd5e1',
      dialogue: ['Mostre o respeito que merece quem domina as rochas e areias de Sinnoh!'],
      team: [
        { speciesId: 472, level: 42, moves: ['earthquake', 'stoneedge', 'poisonjab', 'xscissor'] },
        { speciesId: 450, level: 43, moves: ['earthquake', 'stoneedge', 'crunch', 'ironhead'] },
        { speciesId: 464, level: 45, moves: ['earthquake', 'stoneedge', 'xscissor', 'poisonjab'] },
      ],
      rewardMoney: 7100, rewardGems: 24,
    },
    {
      id: 'e4_sinnoh_flint', name: 'Elite 4 Flint', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#dc2626', hairColor: '#ef4444',
      dialogue: ['Deixe a chama da batalha arder em temperatura máxima!'],
      team: [
        { speciesId: 229, level: 43, moves: ['flamethrower', 'darkpulse', 'sludgebomb', 'nastyplot'] },
        { speciesId: 467, level: 44, moves: ['flamethrower', 'thunderbolt', 'focusblast', 'psychic'] },
        { speciesId: 392, level: 46, moves: ['flareblitz', 'closecombat', 'uturn', 'stoneedge'] },
      ],
      rewardMoney: 7400, rewardGems: 26,
    },
    {
      id: 'e4_sinnoh_lucian', name: 'Elite 4 Lucian', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#7e22ce', hairColor: '#c084fc',
      dialogue: ['Li dezenas de tomos psíquicos antes de nosso duelo na Liga.'],
      team: [
        { speciesId: 122, level: 44, moves: ['psychic', 'dazzlinggleam', 'calmmind', 'shadowball'] },
        { speciesId: 437, level: 45, moves: ['psychic', 'flashcannon', 'earthquake', 'calmmind'] },
        { speciesId: 475, level: 46, moves: ['psychic', 'closecombat', 'leafblade', 'poisonjab'] },
      ],
      rewardMoney: 7800, rewardGems: 28,
    },
    {
      id: 'champ_sinnoh_cynthia', name: 'Campeã Cynthia', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#0f172a', hairColor: '#fde047', hairStyle: 'long', jacketStyle: 'coat',
      dialogue: ['Ouço o coração dos seus Pokémon... Agora enfrente a força absoluta do meu Garchomp!'],
      team: [
        { speciesId: 442, level: 46, moves: ['shadowball', 'darkpulse', 'psychic', 'calmmind'] },
        { speciesId: 350, level: 47, moves: ['surf', 'icebeam', 'recover', 'calmmind'] },
        { speciesId: 448, level: 48, moves: ['closecombat', 'flashcannon', 'extremespeed', 'swordsdance'] },
        { speciesId: 445, level: 50, shiny: true, moves: ['earthquake', 'dragonclaw', 'stoneedge', 'swordsdance'] },
      ],
      rewardMoney: 15000, rewardGems: 95,
    },
  ],

  // === UNOVA ===
  'unova_opelucid:ope_gym': [
    {
      id: 'unova_uno_t1', name: 'Veterano Olav', role: 'trainer', x: 12, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#9f1239', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: ['As escamas dos dragões de Opelucid são quase impenetráveis!'],
      team: [{ speciesId: 611, level: 41 }, { speciesId: 334, level: 42 }],
      rewardMoney: 2600, rewardGems: 12,
    },
    {
      id: 'unova_uno_t2', name: 'Treinadora Ás Kendra', role: 'trainer', x: 5, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#be185d', hairColor: '#0f172a', hairStyle: 'ponytail',
      dialogue: ['Apenas mestres de coração valente domam a fúria do tipo Dragão!'],
      team: [{ speciesId: 330, level: 42 }, { speciesId: 230, level: 43 }],
      rewardMoney: 2800, rewardGems: 12,
    },
    {
      id: 'unova_uno_t3', name: 'Domador de Dragões Kim', role: 'trainer', x: 12, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#881337', hairColor: '#4c1d95', hatStyle: 'bandana', hatColor: '#e11d48',
      dialogue: ['Iris herdou o santuário dracônico de Unova. Mostre respeito em combate!'],
      team: [{ speciesId: 621, level: 43 }, { speciesId: 373, level: 44 }],
      rewardMoney: 3000, rewardGems: 14,
    },
    {
      id: 'unova_iris', name: 'Líder Iris', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#4c1d95', badgeId: 'legend', hairStyle: 'curly',
      dialogue: [
        'Os dragões de Unova reconhecem apenas verdadeiros mestres!',
        'Vença para conquistar a Insígnia da Lenda e viajar para Kalos!',
      ],
      team: [
        { speciesId: 621, level: 45, moves: ['outrage', 'dragonclaw', 'crunch', 'superpower'] },
        { speciesId: 635, level: 46, moves: ['darkpulse', 'dracometeor', 'surf', 'flashcannon'] },
        { speciesId: 612, level: 48, moves: ['outrage', 'dragonclaw', 'earthquake', 'swordsdance'] },
      ],
      rewardMoney: 11500, rewardGems: 75,
    },
  ],
  'unova_league:uno_league': [
    {
      id: 'e4_unova_shauntal', name: 'Elite 4 Shauntal', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#6b21a8', hairColor: '#a855f7', hairStyle: 'bob',
      dialogue: ['Sua história merece um capítulo sombrio e épico nesta batalha!'],
      team: [
        { speciesId: 563, level: 49, moves: ['shadowball', 'darkpulse', 'willowisp', 'psychic'] },
        { speciesId: 623, level: 50, moves: ['earthquake', 'shadowclaw', 'ironhead', 'stoneedge'] },
        { speciesId: 609, level: 51, moves: ['shadowball', 'flamethrower', 'darkpulse', 'psychic'] },
      ],
      rewardMoney: 8200, rewardGems: 28,
    },
    {
      id: 'e4_unova_marshal', name: 'Elite 4 Marshal', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#ea580c', hairColor: '#0f172a',
      dialogue: ['Mostre o fruto de todo o seu treinamento marcial e tático!'],
      team: [
        { speciesId: 620, level: 50, moves: ['closecombat', 'uturn', 'stoneedge', 'bounce'] },
        { speciesId: 534, level: 51, moves: ['closecombat', 'stoneedge', 'earthquake', 'machpunch'] },
        { speciesId: 448, level: 52, moves: ['closecombat', 'bulletpunch', 'stoneedge', 'swordsdance'] },
      ],
      rewardMoney: 8500, rewardGems: 28,
    },
    {
      id: 'e4_unova_grimsley', name: 'Elite 4 Grimsley', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#1e293b', hairColor: '#334155',
      dialogue: ['A vida e a batalha noturna são feitas de grandes apostas!'],
      team: [
        { speciesId: 553, level: 51, moves: ['earthquake', 'crunch', 'stoneedge', 'outrage'] },
        { speciesId: 625, level: 52, moves: ['ironhead', 'knockoff', 'stoneedge', 'swordsdance'] },
        { speciesId: 571, level: 53, moves: ['darkpulse', 'flamethrower', 'shadowball', 'nastyplot'] },
      ],
      rewardMoney: 8800, rewardGems: 30,
    },
    {
      id: 'e4_unova_caitlin', name: 'Elite 4 Caitlin', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#ec4899', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Por favor, traga uma batalha psíquica elegante digna de me manter acordada!'],
      team: [
        { speciesId: 576, level: 52, moves: ['psychic', 'shadowball', 'thunderbolt', 'calmmind'] },
        { speciesId: 579, level: 53, moves: ['psychic', 'shadowball', 'energyball', 'calmmind'] },
        { speciesId: 376, level: 54, moves: ['meteormash', 'earthquake', 'zenheadbutt', 'bulletpunch'] },
      ],
      rewardMoney: 9100, rewardGems: 32,
    },
    {
      id: 'champ_unova_n', name: 'Campeão N', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#059669', hairColor: '#4ade80', hairStyle: 'ponytail',
      dialogue: ['Eu ouço a voz dos seus Pokémon! Deixe que Reshiram julgue a verdade do seu vínculo!'],
      team: [
        { speciesId: 571, level: 54, moves: ['darkpulse', 'flamethrower', 'shadowball', 'nastyplot'] },
        { speciesId: 635, level: 55, moves: ['darkpulse', 'dracometeor', 'surf', 'flamethrower'] },
        { speciesId: 643, level: 57, shiny: true, moves: ['blueflare', 'dracometeor', 'psychic', 'flamethrower'] },
      ],
      rewardMoney: 17500, rewardGems: 110,
    },
  ],

  // === KALOS ===
  'kalos_anistar:ani_gym': [
    {
      id: 'kalos_kal_t1', name: 'Psíquica Paschal', role: 'trainer', x: 11, y: 10, dir: 'left', sightRange: 5,
      jacketColor: '#6d28d9', hairColor: '#f0abfc', hairStyle: 'bob',
      dialogue: ['O Relógio Solar de Anistar ilumina o destino nas cartas estelares!'],
      team: [{ speciesId: 576, level: 49 }, { speciesId: 687, level: 50 }],
      rewardMoney: 3200, rewardGems: 14,
    },
    {
      id: 'kalos_kal_t2', name: 'Médium Harry', role: 'trainer', x: 6, y: 7, dir: 'right', sightRange: 5,
      jacketColor: '#7e22ce', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: ['Nesta dimensão cósmica, somente uma mente serena encontra a vitória!'],
      team: [{ speciesId: 579, level: 50 }, { speciesId: 65, level: 51 }],
      rewardMoney: 3400, rewardGems: 15,
    },
    {
      id: 'kalos_kal_t3', name: 'Astróloga Arthura', role: 'trainer', x: 11, y: 4, dir: 'left', sightRange: 5,
      jacketColor: '#9333ea', hairColor: '#f8fafc', hairStyle: 'long',
      dialogue: ['As constelações apontam para a prova final diante da Líder Olympia!'],
      team: [{ speciesId: 196, level: 51 }, { speciesId: 561, level: 52 }],
      rewardMoney: 3600, rewardGems: 16,
    },
    {
      id: 'kalos_olympia', name: 'Líder Olympia', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#a855f7', hairColor: '#f8fafc', badgeId: 'psychic_kalos', hairStyle: 'long',
      dialogue: [
        'As estrelas anunciaram seu domínio sobre a Mega Evolução!',
        'Vença para obter a Insígnia Psíquica e voar para Alola!',
      ],
      team: [
        { speciesId: 561, level: 52, moves: ['psychic', 'airslash', 'calmmind', 'shadowball'] },
        { speciesId: 199, level: 53, moves: ['psychic', 'scald', 'calmmind', 'icebeam'] },
        { speciesId: 678, level: 54, moves: ['psychic', 'shadowball', 'calmmind', 'moonblast'] },
        { speciesId: 282, level: 56, moves: ['psychic', 'moonblast', 'calmmind', 'shadowball'] },
      ],
      rewardMoney: 14500, rewardGems: 90,
    },
  ],
  'kalos_league:kal_league': [
    {
      id: 'e4_kalos_malva', name: 'Elite 4 Malva', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#dc2626', hairColor: '#f43f5e', hairStyle: 'bob',
      dialogue: ['As chamas de Kalos vão testar sua determinação até o fim!'],
      team: [
        { speciesId: 668, level: 56, moves: ['flamethrower', 'darkpulse', 'hypervoice', 'nastyplot'] },
        { speciesId: 609, level: 57, moves: ['shadowball', 'flamethrower', 'darkpulse', 'psychic'] },
        { speciesId: 637, level: 58, moves: ['fireblast', 'bugbuzz', 'quiverdance', 'hurricane'] },
      ],
      rewardMoney: 9800, rewardGems: 32,
    },
    {
      id: 'e4_kalos_siebold', name: 'Elite 4 Siebold', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#0284c7', hairColor: '#facc15',
      dialogue: ['A alta gastronomia e a batalha aquática exigem arte pura!'],
      team: [
        { speciesId: 693, level: 57, moves: ['waterfall', 'dragonclaw', 'aurasphere', 'darkpulse'] },
        { speciesId: 689, level: 58, moves: ['stoneedge', 'earthquake', 'liquidation', 'xscissor'] },
        { speciesId: 121, level: 59, moves: ['surf', 'icebeam', 'psychic', 'recover'] },
      ],
      rewardMoney: 10200, rewardGems: 32,
    },
    {
      id: 'e4_kalos_wikstrom', name: 'Elite 4 Wikstrom', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#475569', hairColor: '#e2e8f0',
      dialogue: ['Em guarda, nobre desafiante! Minha armadura de aço nunca vacila!'],
      team: [
        { speciesId: 707, level: 58, moves: ['playrough', 'flashcannon', 'drainpunch', 'swordsdance'] },
        { speciesId: 212, level: 59, moves: ['xscissor', 'bulletpunch', 'ironhead', 'swordsdance'] },
        { speciesId: 681, level: 60, moves: ['ironhead', 'shadowclaw', 'sacredsword', 'swordsdance'] },
      ],
      rewardMoney: 10600, rewardGems: 35,
    },
    {
      id: 'e4_kalos_drasna', name: 'Elite 4 Drasna', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#7c3aed', hairColor: '#f8fafc', hairStyle: 'long',
      dialogue: ['Oh céus, meus dragões parecem tão encantadores quanto ferozes!'],
      team: [
        { speciesId: 691, level: 59, moves: ['dracometeor', 'sludgebomb', 'thunderbolt', 'hydropump'] },
        { speciesId: 715, level: 60, moves: ['dracometeor', 'hurricane', 'crunch', 'flamethrower'] },
        { speciesId: 697, level: 61, moves: ['dragonclaw', 'earthquake', 'stoneedge', 'crunch'] },
      ],
      rewardMoney: 11000, rewardGems: 38,
    },
    {
      id: 'champ_kalos_diantha', name: 'Campeã Diantha', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#334155', hairStyle: 'bob',
      dialogue: ['Que luz radiante envolve sua equipe! Venha brilhar comigo e Mega Gardevoir!'],
      team: [
        { speciesId: 697, level: 61, moves: ['dragonclaw', 'earthquake', 'stoneedge', 'crunch'] },
        { speciesId: 282, level: 62, shiny: true, moves: ['moonblast', 'psychic', 'calmmind', 'shadowball'] },
        { speciesId: 716, level: 64, moves: ['moonblast', 'geomancy', 'psychic', 'thunderbolt'] },
      ],
      rewardMoney: 21000, rewardGems: 130,
    },
  ],

  // === ALOLA ===
  'alola_lanakila:alo_league': [
    {
      id: 'alola_kukui', name: 'Prof. Kukui (8º Desafio)', role: 'gym_leader', x: 7, y: 4, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#0f172a', badgeId: 'alola_champ',
      dialogue: ['Alola, desafiante! Conquiste o Cristal Z da Liga de Alola enfrentando meu time!'],
      team: [
        { speciesId: 745, level: 60, moves: ['stoneedge', 'crunch', 'earthquake', 'quickattack'] },
        { speciesId: 727, level: 62, moves: ['flareblitz', 'darkpulse', 'earthquake', 'uturn'] },
        { speciesId: 730, level: 63, moves: ['hydropump', 'moonblast', 'icebeam', 'psychic'] },
        { speciesId: 724, level: 64, moves: ['leafblade', 'shadowball', 'bravebird', 'suckerpunch'] },
      ],
      rewardMoney: 18000, rewardGems: 120,
    },
    {
      id: 'e4_alola_hala', name: 'Elite 4 Hala', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#d97706', hairColor: '#cbd5e1',
      dialogue: ['O poder dos Kahunas de Alola está em cada golpe!'],
      team: [
        { speciesId: 297, level: 62, moves: ['closecombat', 'stoneedge', 'knockoff', 'fakeout'] },
        { speciesId: 740, level: 63, moves: ['icepunch', 'stoneedge', 'earthquake', 'liquidation'] },
        { speciesId: 760, level: 64, moves: ['superpower', 'drainpunch', 'bodyslam', 'icepunch'] },
      ],
      rewardMoney: 11500, rewardGems: 40,
    },
    {
      id: 'e4_alola_olivia', name: 'Elite 4 Olivia', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#be123c', hairColor: '#0f172a', hairStyle: 'bob',
      dialogue: ['Minhas joias de Akala são mais duras que diamante!'],
      team: [
        { speciesId: 703, level: 63, moves: ['stoneedge', 'moonblast', 'earthpower', 'psychic'] },
        { speciesId: 526, level: 64, moves: ['stoneedge', 'earthquake', 'ironhead', 'superpower'] },
        { speciesId: 745, level: 65, moves: ['stoneedge', 'crunch', 'earthquake', 'quickattack'] },
      ],
      rewardMoney: 12000, rewardGems: 40,
    },
    {
      id: 'e4_alola_acerola', name: 'Elite 4 Acerola', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#7c3aed', hairColor: '#a855f7', hairStyle: 'twin_tails',
      dialogue: ['Oiii! Vamos brincar com os fantasmas de Ula’ula!'],
      team: [
        { speciesId: 770, level: 64, moves: ['shadowball', 'earthpower', 'scald', 'willowisp'] },
        { speciesId: 781, level: 65, moves: ['shadowclaw', 'earthquake', 'leafblade', 'swordsdance'] },
        { speciesId: 778, level: 66, moves: ['shadowclaw', 'playrough', 'woodhammer', 'swordsdance'] },
      ],
      rewardMoney: 12500, rewardGems: 42,
    },
    {
      id: 'e4_alola_kahili', name: 'Elite 4 Kahili', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#0284c7', hairColor: '#0ea5e9', hairStyle: 'ponytail',
      dialogue: ['Meus Pokémon alados voam acima de todas as 7 regiões!'],
      team: [
        { speciesId: 741, level: 65, moves: ['hurricane', 'dazzlinggleam', 'calmmind', 'flamethrower'] },
        { speciesId: 630, level: 66, moves: ['bravebird', 'darkpulse', 'heatwave', 'nastyplot'] },
        { speciesId: 430, level: 67, moves: ['darkpulse', 'shadowball', 'psychic', 'nastyplot'] },
      ],
      rewardMoney: 13000, rewardGems: 45,
    },
    {
      id: 'champ_alola_red', name: 'Campeão Supremo Red', role: 'champion', x: 11, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#0f172a', hatStyle: 'classic', hatColor: '#dc2626',
      dialogue: ['...', '...!! (O lendário Campeão Red aceita seu desafio final pelo Trono Mundial!)'],
      team: [
        { speciesId: 25, level: 68, shiny: true, moves: ['thunderbolt', 'quickattack', 'surf', 'voltswitch'] },
        { speciesId: 6, level: 70, moves: ['flamethrower', 'airslash', 'dragonclaw', 'earthquake'] },
        { speciesId: 785, level: 72, moves: ['thunderbolt', 'dazzlinggleam', 'uturn', 'voltswitch'] },
        { speciesId: 791, level: 74, shiny: true, moves: ['sunsteelstrike', 'flareblitz', 'earthquake', 'psychic'] },
      ],
      rewardMoney: 35000, rewardGems: 220,
    },
  ],

  // === GUILDS / HOUSES ===
  'johto_goldenrod:joh_house': [
    {
      id: 'joh_house_master', name: 'Mestre da Guilda Kurt', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#cbd5e1',
      dialogue: [
        'Bem-vindo à Guilda de Treinadores de Goldenrod! Aqui temos Creche Pokémon e Tutora de Egg Moves!',
      ],
    },
    {
      id: 'joh_house_daycare', name: 'Creche de Goldenrod', role: 'daycare', x: 9, y: 3, dir: 'down',
      jacketColor: '#db2777', hairColor: '#92400e', hatStyle: 'straw_hat', jacketStyle: 'vest',
      dialogue: ['Cruze dois Pokémon compatíveis para gerar ovos fortes com IVs herdados e Egg Moves!'],
    },
    {
      id: 'joh_house_eggtutor', name: 'Tutora Egg Johto', role: 'egg_tutor', x: 5, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#1e293b', hatStyle: 'beret', jacketStyle: 'vest',
      dialogue: ['Ensino Dragon Dance, Extreme Speed, Bullet Punch e outros Egg Moves raros!'],
    },
    {
      id: 'joh_house_tactician', name: 'Estrategista Jasmine', role: 'guide', x: 12, y: 5, dir: 'left',
      jacketColor: '#0ea5e9', hairColor: '#78350f', hairStyle: 'ponytail',
      dialogue: ['Os Pokémon de Aço e Dragão de Johto brilham muito quando treinam até o Nível 30+ antes do Monte Silver!'],
    },
    {
      id: 'joh_house_breeder', name: 'Criadora Lyra', role: 'guide', x: 4, y: 7, dir: 'right',
      jacketColor: '#ec4899', hairColor: '#78350f', hairStyle: 'twin_tails', hatStyle: 'beret', hatColor: '#f8fafc',
      dialogue: ['Chá fresco sempre deixa a equipe animada! Pise no tapete de descanso ao lado sempre que quiser descansar.'],
    },
  ],
  'unova_nimbasa:uno_house': [
    {
      id: 'uno_house_ace', name: 'Ás de Batalha Nimbasa', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#0f172a',
      dialogue: [
        'Bem-vindo ao Centro de Batalha de Nimbasa! Aqui nosso Tutor Competitivo e o Especialista em Mints preparam sua equipe para Unova!',
      ],
    },
    {
      id: 'uno_house_tutor', name: 'Tutor Arena Nimbasa', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#0f172a', hatStyle: 'bandana',
      dialogue: ['Ensino golpes competitivos pagando com Cash, Pontos PvP ou Gemas!'],
    },
    {
      id: 'uno_house_ranger', name: 'Ranger Hilda', role: 'guide', x: 12, y: 6, dir: 'left',
      jacketColor: '#f43f5e', hairColor: '#78350f', hairStyle: 'ponytail', hatStyle: 'classic', hatColor: '#f43f5e',
      dialogue: ['As hordas do Deserto Resort e a Torre Dragão rendem ótima experiência para alcançar o Nível 50+!'],
    },
  ],

  // === LABORATÓRIOS REGIONAIS (INICIAIS DE CADA REGIÃO) ===
  'johto_route29:r29_lab': [
    {
      id: 'johto_elm', name: 'Prof. Elm', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#92400e', hairStyle: 'short',
      dialogue: ['Bem-vindo ao meu Laboratório em New Bark! Escolha Chikorita, Cyndaquil ou Totodile para sua jornada em Johto!'],
    },
  ],
  'hoenn_route101:r104_lab': [
    {
      id: 'hoenn_birch', name: 'Prof. Birch', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#78350f', hairStyle: 'short',
      dialogue: ['Olá em Littleroot! Escolha Treecko, Torchic ou Mudkip para explorar os mares e montanhas de Hoenn!'],
    },
  ],
  'sinnoh_route209:r209_lab': [
    {
      id: 'sinnoh_rowan', name: 'Prof. Rowan', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#cbd5e1', hairStyle: 'short',
      dialogue: ['Hmph! Em Sinnoh a evolução revela segredos antigos. Escolha Turtwig, Chimchar ou Piplup!'],
    },
  ],
  'unova_route4:r4_lab': [
    {
      id: 'unova_juniper', name: 'Prof. Juniper', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#b45309', hairStyle: 'bob', jacketStyle: 'coat',
      dialogue: ['Boas-vindas a Unova! Escolha Snivy, Tepig ou Oshawott para desbravar Castelia e a Liga N!'],
    },
  ],
  'kalos_route5:r5_lab': [
    {
      id: 'kalos_sycamore', name: 'Prof. Sycamore', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#1e3a8a', hairColor: '#0f172a', jacketStyle: 'coat',
      dialogue: ['Bonjour em Kalos! Escolha Chespin, Fennekin ou Froakie e domine a Mega Evolução!'],
    },
  ],
  'alola_melemele:mel_lab': [
    {
      id: 'alola_kukui_prof', name: 'Prof. Kukui', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#0f172a',
      dialogue: ['Alola! Bem-vindo a Melemele! Escolha Rowlet, Litten ou Popplio antes de encarar as ilhas e a Liga Mundial!'],
    },
  ],

  // === CASAS & SANTUÁRIOS REGIONAIS ===
  'johto_blackthorn:bla_gym': [
    {
      id: 'bla_house_clair', name: 'Líder Clair', role: 'gym_leader', x: 7, y: 3, dir: 'down', badgeId: 'rising',
      jacketColor: '#2563eb', hairColor: '#0284c7', hairStyle: 'long',
      dialogue: ['A Toca do Dragão forja mestres lendários! Passe no teste dos meus dragões e conquiste a Insígnia Ascendente!'],
      team: [
        { speciesId: 130, level: 27, moves: ['bite', 'twister', 'aquatail', 'icefang'] },
        { speciesId: 148, level: 27, moves: ['wrap', 'dragondance', 'irontail', 'surf'] },
        { speciesId: 148, level: 28, moves: ['wrap', 'dragondance', 'irontail', 'icebeam'] },
        { speciesId: 230, level: 29, moves: ['dragondance', 'icebeam', 'surf', 'dragonpulse'] },
      ],
      rewardMoney: 5200, rewardGems: 50,
    },
    {
      id: 'bla_house_elíder_tutor', name: 'Anciã Tutora Dracônica', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#e2e8f0', hatStyle: 'bandana',
      dialogue: ['Ensino Draco Meteor, Outrage, Dragon Claw e golpes lendários aos dignos!'],
    },
    {
      id: 'bla_house_deleter', name: 'Apagador Blackthorn', role: 'move_deleter', x: 4, y: 6, dir: 'right',
      jacketColor: '#be123c', hairColor: '#1e293b',
      dialogue: ['Esqueça golpes antigos sem custo algum para liberar espaço!'],
    },
  ],
  'hoenn_chimney:chi_house': [
    {
      id: 'chi_house_flannery', name: 'Flannery', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#ef4444', hairStyle: 'ponytail',
      dialogue: ['As fontes termais de Lavaridge curam até os Pokémon mais exaustos do Monte Chimney!'],
    },
  ],
  'hoenn_fortree:for_house': [
    {
      id: 'for_house_winona', name: 'Winona', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#cbd5e1', hairStyle: 'long',
      dialogue: ['Das copas de Fortree observamos Altaria e Salamence cortando os céus de Hoenn!'],
    },
  ],
  'sinnoh_snowpoint:sno_house': [
    {
      id: 'sno_house_candice', name: 'Candice', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#1e293b', hairStyle: 'twin_tails',
      dialogue: ['Foco total! No Templo de Snowpoint o gelo testa a coragem de Mamoswine e Froslass!'],
    },
  ],
  'unova_dragonspiral:dra_house': [
    {
      id: 'dra_house_drayden', name: 'Mestre Drayden', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#334155', hairColor: '#cbd5e1',
      dialogue: ['Somente corações inabaláveis alcançam o Palácio de Unova além desta torre ancestral!'],
    },
  ],
  'kalos_shalour:sha_house': [
    {
      id: 'sha_house_korrina', name: 'Guardia Korrina', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#eab308', hairColor: '#fef08a', hairStyle: 'ponytail',
      dialogue: ['A Torre Mastery celebra o elo supremo da Mega Evolução com Lucario!'],
    },
  ],
  'alola_aether:aet_house': [
    {
      id: 'aet_house_lillie', name: 'Lillie', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Cuidamos de cada Pokémon ferido nas ilhas de Alola no Conservatório da Fundação Aether!'],
    },
    {
      id: 'aet_house_eggtutor', name: 'Tutora Egg Aether', role: 'egg_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#fef08a', hatStyle: 'beret', jacketStyle: 'vest',
      dialogue: ['Nossa pesquisa de Egg Moves prepara sua equipe para a Liga Suprema de Alola!'],
    },
  ],
  'johto_violet:vio_house': [
    {
      id: 'vio_house_elíder', name: 'Sábio Ancião Li', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#eab308', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: [
        'O pilar central da Torre Sprout balança como um Bellsprout sob o vento de Johto!',
        'Respire fundo no saguão sagrado — nossa meditação restaura a energia de toda a sua equipe!',
      ],
    },
    {
      id: 'vio_house_monk', name: 'Monge Relearner', role: 'move_relearner', x: 4, y: 6, dir: 'right',
      jacketColor: '#ca8a04', hairColor: '#94a3b8',
      dialogue: ['A serenidade da Torre Sprout desperta golpes antigos esquecidos pelos seus Pokémon!'],
    },
  ],
  'johto_ilex:ile_house': [
    {
      id: 'ile_house_kurt', name: 'Mestre Kurt', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#15803d', hairColor: '#cbd5e1', hatStyle: 'classic', hatColor: '#78350f',
      giftItemId: 'squirtbottle',
      giftDialogue: [
        'Pegue minha SquirtBottle! Regue o Sudowoodo travado na Rota 36 com ela e ele vai acordar e sair do caminho entre o Parque Nacional e Violet!',
      ],
      dialogue: [
        'Trabalho manualmente com Apricorns da Floresta Ilex para criar Pokébolas lendárias como Heavy e Moon Ball!',
        'Descanse aqui na oficina antes de seguir para o altar do guardião Celebi na clareira!',
      ],
    },
  ],
  'johto_mahogany:mah_house': [
    {
      id: 'mah_house_lance', name: 'Campeão Lance', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#b91c1c', hairColor: '#dc2626', jacketStyle: 'coat',
      dialogue: [
        'Investigamos o sinal misterioso que agitava os Gyarados vermelhos do Lago da Fúria!',
        'Recupere as forças da sua equipe aqui antes de escalar a Rota de Gelo rumo a Blackthorn!',
      ],
    },
    {
      id: 'mah_house_relic', name: 'Caçador de Escamas', role: 'relic_buyer', x: 4, y: 6, dir: 'right',
      jacketColor: '#0f766e', hairColor: '#334155',
      dialogue: ['Compro escamas raras e relíquias encontradas ao redor do Lago da Fúria por ótimos preços!'],
    },
  ],
  'hoenn_slateport:sla_house': [
    {
      id: 'sla_house_stern', name: 'Capt. Stern', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#0369a1', hairColor: '#475569', jacketStyle: 'coat',
      dialogue: [
        'Construímos o Submarino Explorer 1 aqui no Estaleiro de Slateport para estudar as fossas de Hoenn!',
        'Aproveite a brisa do porto para descansar sua equipe antes da viagem até Kanto ou Lilycove!',
      ],
    },
    {
      id: 'sla_house_relic', name: 'Curador Marítimo', role: 'relic_buyer', x: 9, y: 3, dir: 'down',
      jacketColor: '#0f766e', hairColor: '#cbd5e1',
      dialogue: ['O Museu Marítimo paga muito bem por pérolas, pepitas e relíquias resgatadas do fundo do mar!'],
    },
    {
      id: 'sla_house_fossil', name: 'Geólogo Marinho', role: 'fossil_reviver', x: 4, y: 6, dir: 'right',
      jacketColor: '#b45309', hairColor: '#1e293b',
      dialogue: ['Trouxe fósseis antigos de Lileep, Anorith ou outras regiões? Eu os revivo na hora!'],
    },
  ],
  'hoenn_lilycove:lil_house': [
    {
      id: 'lil_house_elíder', name: 'Guardiã do Monte Pyre', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#6d28d9', hairColor: '#e2e8f0', hairStyle: 'long',
      dialogue: [
        'As esferas vermelha e azul descansam em paz no topo do Monte Pyre enquanto o equilíbrio de Hoenn durar.',
        'Que a calma ancestral do santuário restaure a vitalidade de todos os seus Pokémon!',
      ],
    },
    {
      id: 'lil_house_relearner', name: 'Médium Relearner', role: 'move_relearner', x: 9, y: 3, dir: 'down',
      jacketColor: '#4c1d95', hairColor: '#a78bfa', hairStyle: 'long',
      dialogue: ['Ecos espirituais fazem qualquer Pokémon recordar movimentos aprendidos no passado!'],
    },
  ],
  'sinnoh_eterna_forest:ete_house': [
    {
      id: 'ete_house_butler', name: 'Mordomo da Mansão', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#312e81', hairColor: '#cbd5e1', jacketStyle: 'coat',
      dialogue: [
        'Bem-vindo à Antiga Mansão... dizem que um Rotom travesso ainda faz os televisores piscarem à meia-noite!',
        'Tome um chá quente e deixe sua equipe descansar longe da névoa da Floresta Eterna.',
      ],
    },
    {
      id: 'ete_house_ghost_tutor', name: 'Médium da Mansão', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#581c87', hairColor: '#e2e8f0', hairStyle: 'long',
      dialogue: ['Os sussurros da mansão ensinam Shadow Ball, Dark Pulse e golpes estratégicos!'],
    },
  ],
  'sinnoh_iron_island:iro_house': [
    {
      id: 'iro_house_byron', name: 'Líder Byron', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#334155', hairColor: '#78350f', jacketStyle: 'coat',
      dialogue: [
        'A Biblioteca de Canalave guarda lendas de Dialga, Palkia e dos lagos sagrados de Sinnoh!',
        'Eu adoro fósseis e aço puro! Descanse sua equipe antes de explorar a Ilha de Ferro!',
      ],
    },
    {
      id: 'iro_house_scholar', name: 'Historiadora de Sinnoh', role: 'move_deleter', x: 4, y: 6, dir: 'right',
      jacketColor: '#475569', hairColor: '#0f172a',
      dialogue: ['Catalogando tomos antigos — também ajudo seu Pokémon a esquecer golpes que não usa mais!'],
    },
  ],
  'sinnoh_veilstone:vei_house': [
    {
      id: 'vei_house_maylene', name: 'Maylene', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#db2777', hairColor: '#f472b6', hairStyle: 'ponytail',
      dialogue: [
        'Treino todos os dias com meu Lucario aqui no Dojo de Veilstone — punhos firmes e mente tranquila!',
        'Descanse sua equipe aqui no tatame entre um treino e outro!',
      ],
    },
    {
      id: 'vei_house_tutor', name: 'Sensei Close Combat', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#be123c', hairColor: '#1e293b', hatStyle: 'bandana',
      dialogue: ['Dominamos Drain Punch, Aura Sphere e técnicas físicas de impacto!'],
    },
  ],
  'unova_castelia:cas_house': [
    {
      id: 'cas_house_burgh', name: 'Artista Burgh', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#059669', hairColor: '#92400e', jacketStyle: 'coat',
      dialogue: [
        'As ruas de Castelia vibram com cores de Leavanny, Volcarona e arte vinda de todos os continentes!',
        'Relaxe no estúdio — um bom traço começa com Pokémon descansados e inspirados!',
      ],
    },
    {
      id: 'cas_house_eggtutor', name: 'Curadora Egg Castelia', role: 'egg_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#10b981', hairColor: '#0f172a', hatStyle: 'beret',
      dialogue: ['Cada Egg Move raro é uma obra-prima genética para surpreender na Liga de Unova!'],
    },
  ],
  'unova_pinwheel:pin_house': [
    {
      id: 'pin_house_lenora', name: 'Diretora Lenora', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#92400e', hairColor: '#1e293b', jacketStyle: 'coat',
      dialogue: [
        'O Museu de Nacrene exibe esqueletos de Dragonite e fósseis antigos de Archen e Tirtouga!',
        'Fique à vontade para descansar antes de seguir pela Floresta Pinwheel!',
      ],
    },
    {
      id: 'pin_house_fossil', name: 'Curador Fóssil Unova', role: 'fossil_reviver', x: 9, y: 3, dir: 'down',
      jacketColor: '#b45309', hairColor: '#475569',
      dialogue: ['Restauro fósseis ancestrais com precisão científica para o seu time!'],
    },
    {
      id: 'pin_house_relic', name: 'Comprador do Museu', role: 'relic_buyer', x: 4, y: 6, dir: 'right',
      jacketColor: '#0369a1', hairColor: '#cbd5e1',
      dialogue: ['Relíquias e pedras valiosas da floresta têm valor histórico e rendem ótimas moedas!'],
    },
  ],
  'kalos_santalune:san_house': [
    {
      id: 'san_house_viola', name: 'Fotógrafa Viola', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#84cc16', hairColor: '#a16207', hairStyle: 'ponytail',
      dialogue: [
        'Click! Cada captura na Floresta Santalune rende um retrato inesquecível para a galeria de Kalos!',
        'Descanse sua equipe aqui no estúdio antes de partir para a Torre Mastery ou Lumiose!',
      ],
    },
  ],
  'kalos_laverre:lav_house': [
    {
      id: 'lav_house_valerie', name: 'Estilista Valerie', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#1e293b', hairStyle: 'long',
      dialogue: [
        'A Casa de Bonecas de Laverre tece vestidos e sonhos inspirados nos Pokémon do tipo Fada!',
        'Repouse no ateliê mágico para renovar toda a energia do seu time!',
      ],
    },
    {
      id: 'lav_house_eggtutor', name: 'Costureira Egg Fairy', role: 'egg_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#f472b6', hairColor: '#fef08a', hatStyle: 'beret',
      dialogue: ['Costuro Egg Moves encantadores e raros para complementar sua estratégia!'],
    },
  ],
  'kalos_snowbelle:snw_house': [
    {
      id: 'snw_house_wulfric', name: 'Líder Wulfric', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#e2e8f0', jacketStyle: 'coat',
      dialogue: [
        'O frio da Floresta Winding nunca assusta quem confia de verdade em seus companheiros Pokémon!',
        'Aqueça sua equipe na lareira antes de desafiar o Palácio Radiante de Kalos!',
      ],
    },
    {
      id: 'snw_house_relearner', name: 'Escultor de Gelo', role: 'move_relearner', x: 9, y: 3, dir: 'down',
      jacketColor: '#38bdf8', hairColor: '#cbd5e1',
      dialogue: ['Cristais da Vila Pokémon de Snowbelle fazem seus Pokémon relembrarem qualquer golpe!'],
    },
    {
      id: 'snw_house_deleter', name: 'Lenhador de Snowbelle', role: 'move_deleter', x: 4, y: 6, dir: 'right',
      jacketColor: '#475569', hairColor: '#78350f',
      dialogue: ['Se precisar limpar um golpe antigo antes de ensinar um TM novo, conte comigo!'],
    },
  ],
  'alola_brooklet:bro_house': [
    {
      id: 'bro_house_mallow', name: 'Mallow & Kiawe', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#16a34a', hairColor: '#4ade80', hairStyle: 'twin_tails',
      dialogue: [
        'O Rancho Paniola cria Tauros, Miltank e Mudbray no coração verdejante de Akala!',
        'Experimente nosso suco fresco da ilha — ele cura sua equipe num instante!',
      ],
    },
    {
      id: 'bro_house_daycare', name: 'Cuidadora do Rancho', role: 'daycare', x: 9, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#78350f', hatStyle: 'straw_hat',
      dialogue: ['Nosso rancho também cuida de cruzamentos e Ovos Pokémon com todo carinho de Alola!'],
    },
  ],
  'alola_konikoni:kon_house': [
    {
      id: 'kon_house_olivia', name: 'Kahuna Olivia', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#db2777', hairColor: '#1e293b', hairStyle: 'long',
      dialogue: [
        'Bem-vindo ao Bazar de Joias de Konikoni! Pedras preciosas e Lycanroc brilham juntos sob o sol de Akala!',
        'Descanse na loja antes de pegar o ferry rumo à Fundação Aether!',
      ],
    },
    {
      id: 'kon_house_relic', name: 'Joalheiro Konikoni', role: 'relic_buyer', x: 9, y: 3, dir: 'down',
      jacketColor: '#a21caf', hairColor: '#cbd5e1',
      dialogue: ['Avaliamos e compramos joias, pepitas e cristais raros coletados pelas ilhas!'],
    },
  ],
  'alola_ulaula:ula_house': [
    {
      id: 'ula_house_sophocles', name: 'Capitão Sophocles', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#f97316', hairColor: '#ea580c',
      dialogue: [
        'O Observatório Hokulani monitora meteoros, Vikavolt e picos magnéticos em todo o Monte Hokulani!',
        'Conecte seus Pokémon na nossa estação solar de recarga para curá-los por completo!',
      ],
    },
    {
      id: 'ula_house_tutor', name: 'Engenheiro Hokulani', role: 'move_tutor', x: 9, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#0f172a', jacketStyle: 'coat',
      dialogue: ['Ensino Volt Switch, Flash Cannon, Meteor Mash e golpes técnicos de alta voltagem!'],
    },
  ],
  'alola_poni:pon_house': [
    {
      id: 'pon_house_hapu', name: 'Kahuna Hapu', role: 'guide', healsParty: true, x: 7, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#0f172a',
      dialogue: [
        'O Altar do Sol e da Lua reverencia Solgaleo, Lunala e os guardiões antigos da Ilha Poni!',
        'Recupere suas forças aqui no santuário antes da escalada final até o Monte Lanakila!',
      ],
    },
    {
      id: 'pon_house_relearner', name: 'Sacerdotisa do Altar', role: 'move_relearner', x: 9, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#e2e8f0', hairStyle: 'long',
      dialogue: ['As flautas sagradas despertam golpes ancestrais esquecidos antes do desafio da Liga Mundial!'],
    },
  ],
  'kanto_vermilion:ver_ss_anne': [
    {
      id: 'ss_anne_captain', name: 'Capitão do S.S. Anne', role: 'guide', healsParty: true, x: 8, y: 3, dir: 'down',
      jacketColor: '#0369a1', hairColor: '#cbd5e1', jacketStyle: 'coat', hatStyle: 'visor', hatColor: '#fef08a',
      dialogue: [
        'Bem-vindo a bordo do luxuoso S.S. Anne, Comandante!',
        'Nosso médico de bordo curou toda a sua equipe e desbloqueamos o HM01 (Cut) na sua Mochila!',
        'Explore o salão principal — treinadores nobres e marinheiros adoram batalhar no convés antes de zarpamos!',
      ],
    },
    {
      id: 'ss_anne_sailor', name: 'Marinheiro Phillip', role: 'trainer', x: 4, y: 7, dir: 'right', sightRange: 3,
      jacketColor: '#0284c7', hairColor: '#f8fafc',
      dialogue: ['Os marujos do S.S. Anne treinam duro no Atlântico! Mostre sua força no convés!'],
      team: [{ speciesId: 72, level: 18 }, { speciesId: 66, level: 19 }, { speciesId: 90, level: 19 }],
      rewardMoney: 2300,
    },
    {
      id: 'ss_anne_gentleman', name: 'Cavalheiro Arthur', role: 'trainer', x: 13, y: 7, dir: 'left', sightRange: 3,
      jacketColor: '#b45309', hairColor: '#451a03', jacketStyle: 'coat',
      dialogue: ['Uma festa de batalhas digna dos salões do S.S. Anne! En garde!'],
      team: [{ speciesId: 58, level: 19 }, { speciesId: 82, level: 20 }],
      rewardMoney: 2650,
    },
    {
      id: 'ss_anne_helmsman', name: 'Oficial de Rotas Marítimas', role: 'travel_boat', x: 11, y: 3, dir: 'down',
      jacketColor: '#0ea5e9', hairColor: '#f8fafc', hatStyle: 'visor', hatColor: '#e0f2fe',
      dialogue: ['Quer navegar direto deste convés para Cinnabar, Olivine, Slateport, Castelia ou Alola?'],
    },
  ],
  'johto_olivine:oli_ship': [
    {
      id: 'ss_aqua_captain', name: 'Capitão do S.S. Aqua', role: 'guide', healsParty: true, x: 8, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#cbd5e1', jacketStyle: 'coat', hatStyle: 'visor', hatColor: '#e0f2fe',
      dialogue: [
        'Bem-vindo ao S.S. Aqua! Ligamos Johto diretamente a Vermilion em Kanto e aos mares de Hoenn!',
        'Deixe seus Pokémon descansarem no nosso salão panorâmico enquanto admiramos o Farol de Olivine!',
      ],
    },
    {
      id: 'ss_aqua_travel', name: 'Navegador S.S. Aqua', role: 'travel_boat', x: 11, y: 3, dir: 'down',
      jacketColor: '#0369a1', hairColor: '#f8fafc', hatStyle: 'visor', hatColor: '#e0f2fe',
      dialogue: ['Escolha seu porto de destino para zarpar agora mesmo!'],
    },
    {
      id: 'ss_aqua_ace', name: 'Turista Marítimo Joni', role: 'trainer', x: 4, y: 7, dir: 'right', sightRange: 3,
      jacketColor: '#0ea5e9', hairColor: '#eab308',
      dialogue: ['Cruzar o oceano entre Kanto e Johto sempre desperta vontade de batalhar!'],
      team: [{ speciesId: 171, level: 24 }, { speciesId: 226, level: 25 }],
      rewardMoney: 2800,
    },
  ],
  'hoenn_slateport:sla_ss_tidal_ship': [
    {
      id: 'ss_tidal_captain', name: 'Comandante Briney (S.S. Tidal)', role: 'guide', healsParty: true, x: 8, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#e2e8f0', jacketStyle: 'coat', hatStyle: 'visor', hatColor: '#e0f2fe',
      dialogue: [
        'Ahoy! O S.S. Tidal leva treinadores de Slateport até Lilycove e mares distantes!',
        'Meu amigo Wingull Peeko adorou ver sua equipe! Já recuperei toda a energia dos seus Pokémon!',
      ],
    },
    {
      id: 'ss_tidal_travel', name: 'Timoneiro S.S. Tidal', role: 'travel_boat', x: 11, y: 3, dir: 'down',
      jacketColor: '#0369a1', hairColor: '#f8fafc', hatStyle: 'visor', hatColor: '#e0f2fe',
      dialogue: ['Zarpando de Hoenn! Para qual porto você deseja embarcar?'],
    },
    {
      id: 'ss_tidal_tutor', name: 'Mestre Move Tutor do Convés', role: 'move_tutor', x: 13, y: 7, dir: 'left',
      jacketColor: '#dc2626', hairColor: '#1e293b',
      dialogue: ['Os ventos oceânicos de Hoenn são perfeitos para aprender golpes competitivos poderosos!'],
    },
  ],
  'unova_castelia:cas_royal_ship': [
    {
      id: 'royal_unova_captain', name: 'Comandante Royal Unova', role: 'guide', healsParty: true, x: 8, y: 3, dir: 'down',
      jacketColor: '#6d28d9', hairColor: '#f8fafc', jacketStyle: 'coat', hatStyle: 'visor', hatColor: '#fde047',
      dialogue: [
        'Bem-vindo ao Cruzeiro de Gala Royal Unova! Apenas os melhores treinadores de Castelia sobem a bordo.',
        'Sua equipe foi restaurada com serviço VIP do navio!',
      ],
    },
    {
      id: 'royal_unova_travel', name: 'Concierge Royal Unova', role: 'travel_boat', x: 11, y: 3, dir: 'down',
      jacketColor: '#4c1d95', hairColor: '#e2e8f0', hatStyle: 'visor', hatColor: '#fde047',
      dialogue: ['Rotas internacionais abertas a partir de Castelia! Escolha seu próximo continente.'],
    },
    {
      id: 'royal_unova_socialite', name: 'Aristocrata Vivian', role: 'trainer', x: 4, y: 7, dir: 'right', sightRange: 3,
      jacketColor: '#be185d', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Uma batalha elegante sob as luzes do Royal Unova! Aceita o desafio?'],
      team: [{ speciesId: 573, level: 41 }, { speciesId: 593, level: 42 }],
      rewardMoney: 5400,
    },
  ],
  'johto_olivine:oli_gym': [
    {
      id: 'johto_jasmine', name: 'Líder Jasmine', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#94a3b8', hairColor: '#e2e8f0', hairStyle: 'long', jacketStyle: 'vest', badgeId: 'mineral',
      dialogue: [
        'Meu aço foi forjado com carinho pelos meus Pokémon — Magnemite e Steelix não recuam!',
        'Prove que sua determinação é mais dura que o aço e leve a Insígnia Mineral!',
      ],
      team: [{ speciesId: 81, level: 30 }, { speciesId: 208, level: 35 }],
      rewardMoney: 4500, rewardGems: 35,
    },
  ],
  'hoenn_rustboro:rus_gym': [
    {
      id: 'hoenn_roxanne', name: 'Líder Roxanne', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#78350f', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'stone',
      dialogue: [
        'Sou a Roxanne, a estudante honorária da Academia de Rustboro! Minhas rochas são afiadas como o conhecimento!',
        'Derrote meus Pokémon de pedra e conquiste a Insígnia da Pedra!',
      ],
      team: [{ speciesId: 74, level: 12 }, { speciesId: 299, level: 15 }],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'hoenn_petalburg:pet_gym': [
    {
      id: 'hoenn_norman', name: 'Líder Norman', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#d97706', hairColor: '#292524', jacketStyle: 'vest', badgeId: 'balance',
      dialogue: [
        'Eu sou Norman, o pai de seu rival. Fora do ginásio, sou só um pai orgulhoso — dentro dele, sou seu maior teste!',
        'Supere o equilíbrio entre força e controle e ganhe a Insígnia do Equilíbrio!',
      ],
      team: [{ speciesId: 327, level: 28 }, { speciesId: 288, level: 30 }, { speciesId: 289, level: 33 }],
      rewardMoney: 5000, rewardGems: 35,
    },
  ],
  'hoenn_dewford:dew_gym': [
    {
      id: 'hoenn_brawly', name: 'Líder Brawly', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ea580c', hairColor: '#1c1917', hatStyle: 'bandana', hatColor: '#f97316', badgeId: 'knuckle',
      dialogue: [
        'O som das ondas de Dewford treina meu corpo e minha alma! Meus golpes vêm como maré alta!',
        'Aguente o impacto e a Insígnia do Punho será sua!',
      ],
      team: [{ speciesId: 66, level: 16 }, { speciesId: 296, level: 19 }],
      rewardMoney: 3000, rewardGems: 25,
    },
  ],
  'hoenn_mauville:mau_gym': [
    {
      id: 'hoenn_wattson', name: 'Líder Wattson', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#eab308', hairColor: '#a16207', hairStyle: 'long', badgeId: 'dynamo',
      dialogue: [
        'Hahahah! Eu sou Wattson! A energia de Mauville corre nas minhas veias e nos meus Pokémon elétricos!',
        'Se não tomar um choque de realidade, leva a Insígnia Dynamo para casa!',
      ],
      team: [{ speciesId: 81, level: 20 }, { speciesId: 100, level: 22 }, { speciesId: 310, level: 25 }],
      rewardMoney: 3500, rewardGems: 30,
    },
  ],
  'hoenn_chimney:lav_gym': [
    {
      id: 'hoenn_flannery', name: 'Líder Flannery', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ef4444', hairColor: '#f97316', hairStyle: 'long', badgeId: 'heat',
      dialogue: [
        'As termas de Lavaridge aqueceram meu coração! Meu fogo é jovem, mas queima forte!',
        'Sinta o calor da minha paixão e conquiste a Insígnia do Calor!',
      ],
      team: [{ speciesId: 218, level: 26 }, { speciesId: 324, level: 28 }, { speciesId: 323, level: 29 }],
      rewardMoney: 4000, rewardGems: 30,
    },
  ],
  'hoenn_fortree:for_gym': [
    {
      id: 'hoenn_winona', name: 'Líder Winona', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#0ea5e9', hairColor: '#0c4a6e', hairStyle: 'long', badgeId: 'feather',
      dialogue: [
        'Eu sou Winona, a guardiã dos céus de Fortree! Meus Pokémon voam com a graça do vento.',
        'Alce o voo, vença meu esquadrão e a Insígnia da Pena será sua!',
      ],
      team: [{ speciesId: 333, level: 31 }, { speciesId: 279, level: 31 }, { speciesId: 227, level: 33 }, { speciesId: 334, level: 36 }],
      rewardMoney: 5500, rewardGems: 40,
    },
  ],
  'hoenn_mossdeep:mos_gym': [
    {
      id: 'hoenn_tate_liza', name: 'Líderes Tate & Liza', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#a855f7', hairColor: '#fef08a', badgeId: 'mind',
      dialogue: [
        'Nós somos Tate e Liza! Gêmeos psíquicos que pensam como um só — não há brecha na nossa sintonia!',
        'Se sua mente resistir à nossa, a Insígnia da Mente é sua!',
      ],
      team: [{ speciesId: 337, level: 41 }, { speciesId: 338, level: 41 }, { speciesId: 344, level: 43 }],
      rewardMoney: 7000, rewardGems: 50,
    },
  ],
  'sinnoh_oreburgh:ore_gym': [
    {
      id: 'sinnoh_roark', name: 'Líder Roark', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#b45309', hairColor: '#1c1917', hatStyle: 'bandana', hatColor: '#78350f', badgeId: 'coal',
      dialogue: [
        'Sou Roark, minerador de Oreburgh! Fóssis e rochas contam a história de Sinnoh nas minhas mãos!',
        'Escave fundo o bastante e a Insígnia do Carvão será sua!',
      ],
      team: [{ speciesId: 74, level: 12 }, { speciesId: 95, level: 12 }, { speciesId: 408, level: 15 }],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'sinnoh_hearthome:hea_gym': [
    {
      id: 'sinnoh_fantina', name: 'Líder Fantina', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#581c87', hairStyle: 'long', badgeId: 'relic',
      dialogue: [
        'Bonjour~! Eu sou Fantina, a atriz do teatro de Hearthome! Meus fantasmas são minhas estrelas!',
        'Encare o mistério do palco e a Insígnia da Relíquia brilhará para você!',
      ],
      team: [{ speciesId: 355, level: 30 }, { speciesId: 93, level: 32 }, { speciesId: 429, level: 34 }],
      rewardMoney: 5000, rewardGems: 35,
    },
  ],
  'sinnoh_eterna:ete_gym': [
    {
      id: 'sinnoh_gardenia', name: 'Líder Gardenia', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#65a30d', hairColor: '#3f6212', hairStyle: 'long', badgeId: 'forest',
      dialogue: [
        'Eu sou Gardenia! Minha paixão pelas plantas de Eterna Forest é tão forte quanto meu Roserade!',
        'Mostre que você floresce sob pressão e leve a Insígnia da Floresta!',
      ],
      team: [{ speciesId: 406, level: 19 }, { speciesId: 420, level: 20 }, { speciesId: 407, level: 22 }],
      rewardMoney: 3000, rewardGems: 25,
    },
  ],
  'sinnoh_veilstone:may_gym': [
    {
      id: 'sinnoh_maylene', name: 'Líder Maylene', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ea580c', hairColor: '#7c2d12', hairStyle: 'long', badgeId: 'cobble',
      dialogue: [
        'Eu sou Maylene! Meu corpo é forjado no dojo de Veilstone — e meu Lucaro não perdoa hesitação!',
        'Lute com coração de lutador e ganhe a Insígnia do Paralelepípedo!',
      ],
      team: [{ speciesId: 307, level: 27 }, { speciesId: 67, level: 28 }, { speciesId: 448, level: 30 }],
      rewardMoney: 4000, rewardGems: 30,
    },
  ],
  'sinnoh_pastoria:pas_gym': [
    {
      id: 'sinnoh_wake', name: 'Líder Crasher Wake', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#0c4a6e', jacketStyle: 'vest', badgeId: 'fen',
      dialogue: [
        'CRASH! Eu sou o mascarado Crasher Wake! A maré de Pastoria é minha arena!',
        'Não afogue na minha onda e a Insígnia do Charco é sua!',
      ],
      team: [{ speciesId: 130, level: 29 }, { speciesId: 195, level: 30 }, { speciesId: 419, level: 33 }],
      rewardMoney: 4500, rewardGems: 35,
    },
  ],
  'sinnoh_canalave:can_gym': [
    {
      id: 'sinnoh_byron', name: 'Líder Byron', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#64748b', hairColor: '#292524', hairStyle: 'long', badgeId: 'mine',
      dialogue: [
        'Sou Byron, o pai de Roark! O aço de Canalave foi lapidado em três gerações de mineradores!',
        'Quebre minha defesa de aço e a Insígnia da Mina é sua!',
      ],
      team: [{ speciesId: 436, level: 36 }, { speciesId: 208, level: 38 }, { speciesId: 411, level: 41 }],
      rewardMoney: 6500, rewardGems: 45,
    },
  ],
  'sinnoh_snowpoint:cand_gym': [
    {
      id: 'sinnoh_candice', name: 'Líder Candice', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#38bdf8', hairColor: '#0c4a6e', hairStyle: 'long', badgeId: 'icicle',
      dialogue: [
        'Eu sou Candice! O frio de Snowpoint esculpe campeões — e meu gelo não derrete fácil!',
        'Aguente a nevasca e a Insígnia do Sicelo é sua!',
      ],
      team: [{ speciesId: 459, level: 38 }, { speciesId: 215, level: 40 }, { speciesId: 460, level: 42 }],
      rewardMoney: 7000, rewardGems: 50,
    },
  ],
  'unova_striaton:str_gym': [
    {
      id: 'unova_cilan', name: 'Líder Cilan', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#65a30d', hairColor: '#3f6212', hairStyle: 'short', badgeId: 'trio',
      dialogue: [
        'Olá! Eu sou Cilan, sommelier de batalhas do Striaton Gym! Sei exatamente qual golpo harmoniza com cada momento!',
        'Deixe-me degustar sua estratégia — se estiver completa, a Insígnia do Trio é sua!',
      ],
      team: [{ speciesId: 511, level: 13 }, { speciesId: 512, level: 15 }],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'unova_nacrene:nac_gym': [
    {
      id: 'unova_lenora', name: 'Líder Lenora', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#d97706', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'basic',
      dialogue: [
        'Eu sou Lenora, diretora do Museu de Nacrene! Estudo ossos antigos — e minhas batalhas são igualmente intensas!',
        'Prove seu valor diante da história viva e leve a Insígnia Básica!',
      ],
      team: [{ speciesId: 507, level: 20 }, { speciesId: 505, level: 22 }],
      rewardMoney: 3000, rewardGems: 25,
    },
  ],
  'unova_castelia:cas_gym': [
    {
      id: 'unova_burgh', name: 'Líder Burgh', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#84cc16', hairColor: '#ca8a04', hairStyle: 'long', badgeId: 'insect',
      dialogue: [
        'Eu sou Burgh, o artista de Castelia! Minha galeria é viva — cada inseto é uma obra-prima da natureza!',
        'Inspire-se na minha arte e conquiste a Insígnia do Inseto!',
      ],
      team: [{ speciesId: 557, level: 24 }, { speciesId: 544, level: 24 }, { speciesId: 542, level: 27 }],
      rewardMoney: 3500, rewardGems: 30,
    },
  ],
  'unova_nimbasa:nim_gym': [
    {
      id: 'unova_elesa', name: 'Líder Elesa', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#eab308', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'bolt',
      dialogue: [
        'Eu sou Elesa, a modelo-top de Nimbasa! Minhas batalhas são shows de eletricidade pura!',
        'Brilhe no meu palco e a Insígnia do Raio é sua, querido!',
      ],
      team: [{ speciesId: 587, level: 30 }, { speciesId: 522, level: 30 }, { speciesId: 523, level: 33 }],
      rewardMoney: 4500, rewardGems: 35,
    },
  ],
  'unova_driftveil:dri_gym': [
    {
      id: 'unova_clay', name: 'Líder Clay', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#a16207', hairColor: '#1c1917', hatStyle: 'bandana', hatColor: '#78350f', badgeId: 'quake',
      dialogue: [
        'Sou Clay, o magnata das minas de Driftveil! Terra firme, negócios firmes — e batalhas firmes!',
        'Segure o terremoto e a Insígnia do Terremoto é sua!',
      ],
      team: [{ speciesId: 552, level: 33 }, { speciesId: 536, level: 34 }, { speciesId: 530, level: 37 }],
      rewardMoney: 5000, rewardGems: 40,
    },
  ],
  'unova_mistralton:mis_gym': [
    {
      id: 'unova_skyla', name: 'Líder Skyla', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#0ea5e9', hairColor: '#f97316', hairStyle: 'long', badgeId: 'jet',
      dialogue: [
        'Eu sou Skyla, piloto de Mistralton! No céu não há freio — só velocidade e coragem!',
        'Suba aos céus comigo e a Insígnia a Jato é sua!',
      ],
      team: [{ speciesId: 528, level: 37 }, { speciesId: 581, level: 37 }, { speciesId: 521, level: 40 }],
      rewardMoney: 6000, rewardGems: 45,
    },
  ],
  'unova_icirrus:ici_gym': [
    {
      id: 'unova_brycen', name: 'Líder Brycen', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#38bdf8', hairColor: '#e2e8f0', badgeId: 'freeze',
      dialogue: [
        'Eu sou Brycen, o ator do gelo! Meu dojo em Icirrus só aceita quem não teme o frio extremo!',
        'Congele seus medos e a Insígnia da Geada é sua!',
      ],
      team: [{ speciesId: 582, level: 40 }, { speciesId: 583, level: 42 }, { speciesId: 614, level: 45 }],
      rewardMoney: 7000, rewardGems: 50,
    },
  ],
  'kalos_santalune:viol_gym': [
    {
      id: 'kalos_viola', name: 'Líder Viola', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#84cc16', hairColor: '#713f12', hairStyle: 'long', badgeId: 'bug',
      dialogue: [
        'Bonjour! Eu sou Viola, fotógrafa da Floresta Santalune! Cada detalhe da natureza merece ser eternizado!',
        'Seja digno do meu retrato de vitória e leve a Insígnia do Besouro!',
      ],
      team: [{ speciesId: 283, level: 12 }, { speciesId: 666, level: 14 }],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'kalos_cyllage:cyl_gym': [
    {
      id: 'kalos_grant', name: 'Líder Grant', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#b45309', hairColor: '#1c1917', badgeId: 'cliff',
      dialogue: [
        'Eu sou Grant, o escalador de Cyllage! Fósseis antigos despertam nas minhas mãos — Tyrunt e Amaura!',
        'Escale o penhasco comigo e a Insígnia do Penhasco é sua!',
      ],
      team: [{ speciesId: 696, level: 25 }, { speciesId: 698, level: 25 }],
      rewardMoney: 3500, rewardGems: 30,
    },
  ],
  'kalos_shalour:kor_gym': [
    {
      id: 'kalos_korrina', name: 'Líder Korrina', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ea580c', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'rumble',
      dialogue: [
        'Eu sou Korrina, a mestra da Mega Evolução de Shalour! Meu Hawlucha dança no ringue como ninguém!',
        'Sinta o ritmo da batalha e a Insígnia do Tumulto é sua!',
      ],
      team: [{ speciesId: 619, level: 29 }, { speciesId: 67, level: 29 }, { speciesId: 701, level: 32 }],
      rewardMoney: 4500, rewardGems: 35,
    },
  ],
  'kalos_coumarine:cou_gym': [
    {
      id: 'kalos_ramos', name: 'Líder Ramos', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#65a30d', hairColor: '#a16207', hairStyle: 'long', jacketStyle: 'vest', badgeId: 'plant',
      dialogue: [
        'Hohoho! Eu sou Ramos, o jardineiro de Coumarine! Plantei cada árvore desta cidade com minhas mãos.',
        'A raiz forte sobrevive à tempestade — mostre a sua e leve a Insígnia da Planta!',
      ],
      team: [{ speciesId: 189, level: 33 }, { speciesId: 70, level: 33 }, { speciesId: 673, level: 36 }],
      rewardMoney: 5500, rewardGems: 40,
    },
  ],
  'kalos_lumiose:cle_gym': [
    {
      id: 'kalos_clemont', name: 'Líder Clemont', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#eab308', hairColor: '#fde68a', hatStyle: 'visor', hatColor: '#f97316', badgeId: 'voltage',
      dialogue: [
        'Eu sou Clemont, inventor e líder do ginásio de Lumiose! Minhas invenções são... quase perfeitas!',
        'Recarregue sua coragem e a Insígnia da Voltagem é sua!',
      ],
      team: [{ speciesId: 81, level: 35 }, { speciesId: 587, level: 35 }, { speciesId: 695, level: 38 }],
      rewardMoney: 6000, rewardGems: 45,
    },
  ],
  'kalos_laverre:val_gym': [
    {
      id: 'kalos_valerie', name: 'Líder Valerie', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#be185d', hairStyle: 'long', badgeId: 'fairy',
      dialogue: [
        'Eu sou Valerie, a estilista de Laverre! Acredito que as Fadas guardam a elegância do mundo.',
        'Dance com a luz da lua e a Insígnia das Fadas é sua!',
      ],
      team: [{ speciesId: 303, level: 38 }, { speciesId: 122, level: 38 }, { speciesId: 700, level: 42 }],
      rewardMoney: 7000, rewardGems: 50,
    },
  ],
  'kalos_snowbelle:wul_gym': [
    {
      id: 'kalos_wulfric', name: 'Líder Wulfric', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#38bdf8', hairColor: '#e2e8f0', hairStyle: 'long', jacketStyle: 'vest', badgeId: 'iceberg',
      dialogue: [
        'Eu sou Wulfric, o guardião das Winding Woods! O inverno de Snowbelle revela a verdadeira força!',
        'Derreta minha defesa glacial e a Insígnia do Iceberg é sua!',
      ],
      team: [{ speciesId: 460, level: 44 }, { speciesId: 615, level: 45 }, { speciesId: 713, level: 48 }],
      rewardMoney: 8500, rewardGems: 60,
    },
  ],
  'alola_melemele:trial_ilima': [
    {
      id: 'alola_ilima', name: 'Capitão Ilima', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#d97706', hairColor: '#fef08a', badgeId: 'trial_normal',
      dialogue: [
        'Aloha! Eu sou Ilima, capitão da Trial Verdant Valley. A tradição de Melemele corre nas minhas veias!',
        'Honre a ilha com sua batalha e o Cristal Z Normal será seu!',
      ],
      team: [{ speciesId: 734, level: 16 }, { speciesId: 735, level: 18 }],
      rewardMoney: 2500, rewardGems: 25,
    },
  ],
  'alola_melemele:kahuna_hala': [
    {
      id: 'alola_hala', name: 'Kahuna Hala', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ea580c', hairColor: '#e7e5e4', hairStyle: 'long', jacketStyle: 'vest', badgeId: 'z_fighting',
      dialogue: [
        'Eu sou Hala, o Kahuna de Melemele! A ilha me escolheu para testar os dignos — e eu não decepciono Tapu Koko!',
        'Lute com o espírito de Alola e ganhe meu Cristal Z Lutador!',
      ],
      team: [{ speciesId: 297, level: 25 }, { speciesId: 740, level: 27 }],
      rewardMoney: 4000, rewardGems: 35,
    },
  ],
  'alola_brooklet:trial_lana': [
    {
      id: 'alola_lana', name: 'Capitã Lana', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#0c4a6e', hairStyle: 'long', badgeId: 'trial_water',
      dialogue: [
        'Aloha! Eu sou Lana, capitã de Brooklet Hill. As águas de Melemele guardam segredos profundos!',
        'Nade contra a minha maré e o Cristal Z Água será seu!',
      ],
      team: [{ speciesId: 751, level: 22 }, { speciesId: 752, level: 24 }],
      rewardMoney: 3500, rewardGems: 30,
    },
  ],
  'alola_brooklet:trial_mallow': [
    {
      id: 'alola_mallow', name: 'Capitã Mallow', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#65a30d', hairColor: '#3f6212', hairStyle: 'long', badgeId: 'trial_grass',
      dialogue: [
        'Aloha! Eu sou Mallow, capitã da Lush Jungle! Meu tempero secreto é a paixão das ervas de Akala!',
        'Prove que é um ingrediente de primeira e o Cristal Z Planta é seu!',
      ],
      team: [{ speciesId: 762, level: 22 }, { speciesId: 763, level: 24 }],
      rewardMoney: 3500, rewardGems: 30,
    },
  ],
  'alola_konikoni:trial_kiawe': [
    {
      id: 'alola_kiawe', name: 'Capitão Kiawe', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ef4444', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'trial_fire',
      dialogue: [
        'Aloha! Eu sou Kiawe, capitão da Wela Volcano Park! A dança do fogo de Akala queima na minha alma!',
        'Sobreviva ao meu calor e o Cristal Z Fogo é seu!',
      ],
      team: [{ speciesId: 105, level: 26 }, { speciesId: 776, level: 28 }],
      rewardMoney: 4000, rewardGems: 35,
    },
  ],
  'alola_konikoni:kahuna_olivia': [
    {
      id: 'alola_olivia', name: 'Kahuna Olivia', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#b45309', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'z_rock',
      dialogue: [
        'Eu sou Olivia, o Kahuna de Akala! Mineralogista por paixão, guerreira por destino!',
        'Brilhe como pedra preciosa e o Cristal Z Pedra é seu!',
      ],
      team: [{ speciesId: 703, level: 33 }, { speciesId: 745, level: 35 }],
      rewardMoney: 5500, rewardGems: 45,
    },
  ],
  'alola_ulaula:trial_sophocles': [
    {
      id: 'alola_sophocles', name: 'Capitão Sophocles', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#eab308', hairColor: '#b45309', badgeId: 'trial_electric',
      dialogue: [
        'Aloha! Eu sou Sophocles, capitão da Hokulani Observatory! Minhas invenções são movidas a energia pura!',
        'Recarregue sua coragem e o Cristal Z Elétrico é seu!',
      ],
      team: [{ speciesId: 738, level: 34 }, { speciesId: 777, level: 36 }],
      rewardMoney: 5500, rewardGems: 45,
    },
  ],
  'alola_ulaula:trial_acerola': [
    {
      id: 'alola_acerola', name: 'Capitã Acerola', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#1c1917', hairStyle: 'long', badgeId: 'trial_ghost',
      dialogue: [
        'Aloha! Eu sou Acerola, capitã do Thrifty Megamart... ou do que restou dele! Hehe, os fantasmas aqui adoram visitas!',
        'Encare o sobrenatural e o Cristal Z Fantasma é seu!',
      ],
      team: [{ speciesId: 426, level: 35 }, { speciesId: 781, level: 37 }],
      rewardMoney: 6000, rewardGems: 50,
    },
  ],
  'alola_ulaula:kahuna_nanu': [
    {
      id: 'alola_nanu', name: 'Kahuna Nanu', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#57534e', hairColor: '#1c1917', badgeId: 'z_dark',
      dialogue: [
        'Sou Nanu, o Kahuna de Ula\'ula... Se é que isso ainda impressiona alguém. Não gosto de cerimônias.',
        'Vai, me surpreenda. Se conseguir, o Cristal Z Sombrio é seu.',
      ],
      team: [{ speciesId: 302, level: 45 }, { speciesId: 53, level: 47 }],
      rewardMoney: 9000, rewardGems: 70,
    },
  ],
  'alola_poni:trial_mina': [
    {
      id: 'alola_mina', name: 'Capitã Mina', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#f9a8d4', hairStyle: 'long', badgeId: 'trial_fairy',
      dialogue: [
        'Aloha... Eu sou Mina, capitã do Poni Grove. Sou pintora — cada batalha é uma obra de arte para o meu quadro.',
        'Posicione-se bem... pronto. O Cristal Z Fada é seu.',
      ],
      team: [{ speciesId: 743, level: 46 }, { speciesId: 210, level: 48 }],
      rewardMoney: 9500, rewardGems: 75,
    },
  ],
  'alola_poni:kahuna_hapu': [
    {
      id: 'alola_hapu', name: 'Kahuna Hapu', role: 'gym_leader', x: 8, y: 2, dir: 'down',
      jacketColor: '#a16207', hairColor: '#1c1917', hatStyle: 'bandana', hatColor: '#a16207', badgeId: 'z_ground',
      dialogue: [
        'Eu sou Hapu, o Kahuna de Poni! Esta terra antiga me escolheu — e testa cada visitante com o peso do solo.',
        'Respeite a terra de Poni e o Cristal Z Terrestre é seu!',
      ],
      team: [{ speciesId: 750, level: 48 }, { speciesId: 423, level: 50 }],
      rewardMoney: 10000, rewardGems: 80,
    },
  ],
};

export function createBuildingInterior(outdoorZone: WorldMapZone, b: MapBuilding): {
  zone: WorldMapZone;
  spawnX: number;
  spawnY: number;
} {
  const doorX = b.x + Math.floor(b.w / 2);
  const returnPos = { x: doorX, y: Math.min(outdoorZone.height - 1, b.y + b.h) };
  const key = `${outdoorZone.id}:${b.id}`;
  const customNpcs = BUILDING_NPCS[key] || [];

  if (b.kind === 'pokecenter') {
    const w = 18;
    const h = 13;
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#..T...====...DD.#',
      '#......CCCC......#',
      '#................#',
      '#.......+........#',
      '#..============..#',
      '#..============..#',
      '#..TT........TT..#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#......====......#',
      '########RR########',
    ], w);
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Centro Pokémon',
        subtitle: `Interior · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 3, y: 2, title: 'Mural do Centro Pokémon', text: 'Use o computador PC à direita para organizar seu time, e fale com a Enfermeira Joy no balcão para curar 100% do HP e PP!' },
        ],
        npcs: [
          {
            id: `${key}:nurse`, name: 'Enfermeira Joy', role: 'nurse', x: 8, y: 2, dir: 'down',
            jacketColor: '#f472b6', hairColor: '#fb7185',
            dialogue: ['Bem-vindo ao Centro Pokémon! Curei 100% do HP e PP da sua equipe!'],
          },
          {
            id: `${key}:helper`, name: 'Aprendiz Maya', role: 'guide', x: 10, y: 2, dir: 'down',
            jacketColor: '#fb7185', hairColor: '#78350f', hairStyle: 'bob',
            dialogue: ['Dica da clínica: você também pode pisar no módulo luminoso (+) à frente para restaurar sua equipe instantaneamente!'],
          },
          {
            id: `${key}:pcuser`, name: 'Treinador Conectado', role: 'guide', x: 11, y: 5, dir: 'up',
            jacketColor: '#0284c7', hairColor: '#1e293b',
            dialogue: ['Aproxime-se dos terminais PC (azuis) e pressione [E] para gerenciar sua Box ou trocar Pokémon com a equipe!'],
          },
          {
            id: `${key}:traveler`, name: 'Mochileiro Lucas', role: 'guide', x: 2, y: 6, dir: 'right',
            jacketColor: '#059669', hairColor: '#78350f',
            dialogue: ['Sempre passo no Centro Pokémon antes de encarar um Ginásio! Líderes mais fortes exigem Pokémon no nível equivalente ao deles.'],
          },
          {
            id: `${key}:breeder`, name: 'Criadora Clara', role: 'guide', x: 15, y: 7, dir: 'left',
            jacketColor: '#eab308', hairColor: '#92400e', hairStyle: 'braids',
            dialogue: ['Enfraquecer o Pokémon selvagem e usar status como Sono ou Paralisia aumenta bastante as chances de captura!'],
          },
        ],
        portals: [
          { x: 8, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 9, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#ffe4e6', pathBorder: '#fb7185', grass: '#fff1f2', grassAlt: '#ffe4e6' },
      },
      spawnX: 8,
      spawnY: 11,
    };
  }

  if (b.kind === 'pokemart') {
    const w = 18;
    const h = 13;
    // Prateleiras (TTT) encostadas nas paredes + balcão (C) com caixa:
    // corredor central livre do balcão até a porta.
    const tiles = parseIntTiles([
      '##################',
      '#TTT..........TTT#',
      '#TTT...CCCC...TTT#',
      '#..T...CCCC...T..#',
      '#.......==.......#',
      '#..TTT...==...TTT#',
      '#..TTT...==...TTT#',
      '#.......==.......#',
      '#..TTT...==...TTT#',
      '#..TTT...==...TTT#',
      '#.......==.......#',
      '#.......==.......#',
      '########RR########',
    ], w);
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'PokéMart & Mercado',
        subtitle: `Loja Oficial · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 10, y: 4, title: 'Catálogo da Loja', text: 'Ofertas do dia: Great Balls, Ultra Balls, Poções, Pedras Evolutivas e Marketplace Global P2P com jogadores!' },
        ],
        npcs: [
          {
            id: `${key}:clerk`, name: 'Atendente PokéMart', role: 'mart', x: 7, y: 2, dir: 'down',
            jacketColor: '#2563eb', hairColor: '#0f172a',
            dialogue: ['Bem-vindo ao PokéMart, Forja de Relíquias e Marketplace P2P!'],
          },
          {
            id: `${key}:broker`, name: 'Corretor P2P', role: 'market', x: 10, y: 2, dir: 'down',
            jacketColor: '#10b981', hairColor: '#1e293b',
            dialogue: ['Negocie Pokémon raros e itens no Marketplace Global!'],
          },
          {
            id: `${key}:shopper1`, name: 'Colecionador Bruno', role: 'guide', x: 12, y: 5, dir: 'right',
            jacketColor: '#0ea5e9', hairColor: '#78350f',
            dialogue: ['As prateleiras estão cheias hoje! Estocar Ultra Balls aqui salvou minha captura de Pokémon raros na última rota.'],
          },
          {
            id: `${key}:shopper2`, name: 'Caçadora Sofia', role: 'guide', x: 5, y: 6, dir: 'left',
            jacketColor: '#ec4899', hairColor: '#1e293b', hairStyle: 'ponytail',
            dialogue: ['Fale com o Corretor P2P no balcão azul para conferir leilões e itens de outros treinadores online!'],
          },
          {
            id: `${key}:shopper3`, name: 'Minerador Theo', role: 'guide', x: 15, y: 7, dir: 'left',
            jacketColor: '#d97706', hairColor: '#475569',
            dialogue: ['Se precisar evoluir seus Pokémon por pedra, minere cristais dourados pelas rotas ou confira as relíquias no balcão!'],
          },
        ],
        portals: [
          { x: 8, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 9, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#dbeafe', pathBorder: '#60a5fa', grass: '#eff6ff', grassAlt: '#e0f2fe' },
      },
      spawnX: 8,
      spawnY: 11,
    };
  }

  if (b.kind === 'station') {
    const w = 18;
    const h = 12;
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#..TT........TT..#',
      '#.....CCCCCC.....#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#......====......#',
      '########RR########',
    ], w);
    const stationNpc: MapNpc[] = [
      {
        id: `${key}:conductor`, name: 'Condutor do Magnet Train', role: 'travel_train', x: 9, y: 2, dir: 'down',
        jacketColor: '#d97706', hairColor: '#0f172a', hatStyle: 'visor', hatColor: '#f59e0b',
        dialogue: ['Partidas do Trem Magneto para Goldenrod (Johto) e estações globais! Escolha o destino no embarque.'],
      },
      {
        id: `${key}:passenger1`, name: 'Passageira Lívia', role: 'guide', x: 4, y: 4, dir: 'right',
        jacketColor: '#ec4899', hairColor: '#92400e', hairStyle: 'long',
        dialogue: ['O Trem Magneto corta Kanto até Johto num instante! A estação de Goldenrod fica logo ao lado do Ginásio da Whitney.'],
      },
      {
        id: `${key}:passenger2`, name: 'Viajante Otávio', role: 'guide', x: 13, y: 5, dir: 'left',
        jacketColor: '#0ea5e9', hairColor: '#78350f', hatStyle: 'visor', hatColor: '#2563eb',
        dialogue: ['Comprei o passe e vou até Castelia! O metrô de Unova conecta com todas as estações no embarque.'],
      },
    ];
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Estação',
        subtitle: `Interior · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 15, y: 2, title: 'Quadro de Horários', text: 'Trem Magneto: Saffron ⇄ Goldenrod (Johto) expresso! Embarque com o condutor no guichê para viajar entre regiões.' },
        ],
        npcs: [...customNpcs, ...stationNpc],
        portals: [
          { x: 8, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 9, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#fde68a', pathBorder: '#b45309', grass: '#fef3c7', grassAlt: '#fde68a' },
      },
      spawnX: 8,
      spawnY: 10,
    };
  }

  if (b.kind === 'house') {
    const w = 16;
    const h = 12;
    // Cantos com função: cama (TT) e cômoda à esquerda, cozinha (TTT) à
    // direita, tapete (==) no meio da sala. Corredor sul livre até a porta.
    const tiles = parseIntTiles([
      '################',
      '#TT..........TTT',
      '#TT..........TTT',
      '#..............#',
      '#..==========..#',
      '#..==..TT..==..#',
      '#..==..TT..==..#',
      '#..==========..#',
      '#..........T...#',
      '#......==......#',
      '#......==......#',
      '#######RR#######',
    ], w);
    const poolHash = [...key].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const firstIdx = poolHash % HOUSE_NPC_POOL.length;
    const secondIdx = (firstIdx + 1 + (poolHash % (HOUSE_NPC_POOL.length - 1))) % HOUSE_NPC_POOL.length;
    const chosen = [HOUSE_NPC_POOL[firstIdx], HOUSE_NPC_POOL[secondIdx]];
    const defaultHouseNpcs: MapNpc[] = chosen.map((arch, i) => ({
      ...arch,
      id: `${key}:${i === 0 ? 'host' : 'resident'}`,
      x: i === 0 ? 7 : 11,
      y: i === 0 ? 3 : 6,
      dir: i === 0 ? 'down' : 'left',
    }));
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Casa Aconchegante',
        subtitle: `Interior · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 12, y: 3, title: 'Diário de Aventuras', text: 'Anotações na estante: Cada região guarda 3 ou 4 iniciais especiais oferecidos pelo Professor local assim que você chega!' },
        ],
        npcs: customNpcs.length > 0 ? customNpcs : defaultHouseNpcs,
        portals: [
          { x: 7, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 8, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#fde68a', pathBorder: '#b45309', grass: '#fef3c7', grassAlt: '#fde68a' },
      },
      spawnX: 7,
      spawnY: 10,
    };
  }

  if (b.kind === 'casino') {
    const w = 18;
    const h = 12;
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#..TTT......TTT..#',
      '#......CCCC......#',
      '#......====......#',
      '#..MMM.====.MMM..#',
      '#......====......#',
      '#..MMM.====.MMM..#',
      '#......====......#',
      '#..MMM.====.MMM..#',
      '#......====......#',
      '########RR########',
    ], w);
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Rocket Game Corner · Celadon',
        subtitle: 'Exclusivo de Celadon City · Máquinas & Prêmios',
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          {
            x: 13, y: 2, title: 'Regras do Game Corner',
            text: 'Aproxime-se de qualquer Máquina Caça-Níqueis (777) e pressione [E / Espaço] para jogar! Fale com os atendentes do balcão para comprar Fichas (50 = $1.000) e resgatar Pokémon ou Charms.',
          },
        ],
        npcs: [
          {
            id: `${key}:clerk`, name: 'Caixa de Fichas', role: 'casino', x: 7, y: 2, dir: 'down',
            jacketColor: '#eab308', hairColor: '#1e293b',
            dialogue: ['Troque PokéDollars por Fichas de Celadon (50 = $1.000 | 500 = $10.000) ou resgate prêmios!'],
          },
          {
            id: `${key}:manager`, name: 'Balcão de Prêmios', role: 'casino', x: 10, y: 2, dir: 'down',
            jacketColor: '#9333ea', hairColor: '#facc15',
            dialogue: ['Resgate Pokémon exclusivos e Charms oficiais com suas Fichas!'],
          },
          {
            id: `${key}:vip1`, name: 'Apostador Sortudo', role: 'guide', x: 2, y: 6, dir: 'right',
            jacketColor: '#dc2626', hairColor: '#0f172a',
            dialogue: ['Hoje as máquinas 777 estão pegando fogo! Consegui fichas suficientes para um Porygon!'],
          },
          {
            id: `${key}:vip2`, name: 'Colecionadora de Fichas', role: 'guide', x: 15, y: 8, dir: 'left',
            jacketColor: '#ec4899', hairColor: '#facc15', hairStyle: 'twin_tails',
            dialogue: ['Os Charms do Balcão de Prêmios aumentam suas chances Shiny e bônus nas batalhas!'],
          },
        ],
        portals: [
          { x: 8, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 9, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          ...(b.id === 'cel_casino'
            ? [{ x: 16, y: 2, targetZoneId: 'kanto_rocket_hideout', targetX: 2, targetY: 6, requiredBadges: 3, label: 'Descer atrás do pôster → ???' }]
            : []),
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#7e22ce', pathBorder: '#facc15', grass: '#3b0764', grassAlt: '#4c1d95' },
      },
      spawnX: 8,
      spawnY: 10,
    };
  }

  if (b.kind === 'lab') {
    const w = 18;
    const h = 12;
    // Bancadas (TT) dos dois lados + corredor central livre até o fundo.
    const tiles = parseIntTiles([
      '##################',
      '#TTT..........TTT#',
      '#TTT..CCCCCC..TTT#',
      '#..T....==....T..#',
      '#.......==.......#',
      '#..TT...==...TT..#',
      '#.......==.......#',
      '#..TT...==...TT..#',
      '#.......==.......#',
      '#..TT...==...TT..#',
      '#.......==.......#',
      '########RR########',
    ], w);
    const labAssistants: MapNpc[] = [
      {
        id: `${key}:aide1`, name: 'Pesquisador Alan', role: 'guide', x: 4, y: 5, dir: 'up',
        jacketColor: '#f8fafc', hairColor: '#0284c7',
        dialogue: ['Catalogar Pokémon diferentes aumenta o nível da sua Pokédex e desbloqueia novas regiões e ferramentas!'],
      },
      {
        id: `${key}:aide2`, name: 'Assistente Bia', role: 'guide', x: 14, y: 8, dir: 'left',
        jacketColor: '#f8fafc', hairColor: '#ec4899', hairStyle: 'bob', jacketStyle: 'coat',
        dialogue: ['Analisamos amostras de Mega Stones e Z-Crystals nessas bancadas todos os dias!'],
      },
    ];
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Laboratório Pokémon',
        subtitle: `Pesquisa & Pokédex · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 13, y: 3, title: 'Mesa de Pesquisa', text: 'Anotações sobre Mega Evolução e Z-Moves: requerem Bracelete Mega & Z-Ring + Mega Stone ou Z-Crystal equipado no Pokémon!' },
        ],
        npcs: [...customNpcs, ...labAssistants],
        portals: [
          { x: 8, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 9, y: 11, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#fde68a', pathBorder: '#d97706', grass: '#fef3c7', grassAlt: '#fde68a' },
      },
      spawnX: 8,
      spawnY: 10,
    };
  }

  if (b.kind === 'ship') {
    const w = 18;
    const h = 13;
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#..TT........TT..#',
      '#......====......#',
      '#..+...====...D..#',
      '#..==========....#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#......====......#',
      '#......====......#',
      '########RR########',
    ], w);
    const defaultShipNpcs: MapNpc[] = [
      {
        id: `${key}:captain`, name: 'Capitão do Navio', role: 'guide', healsParty: true, x: 8, y: 3, dir: 'down',
        jacketColor: '#0369a1', hairColor: '#cbd5e1', jacketStyle: 'coat', hatStyle: 'visor', hatColor: '#fde047',
        dialogue: ['Bem-vindo a bordo! Já curamos toda a sua equipe na enfermaria do navio!'],
      },
      {
        id: `${key}:travel`, name: 'Timoneiro Marítimo', role: 'travel_boat', x: 11, y: 3, dir: 'down',
        jacketColor: '#0284c7', hairColor: '#f8fafc', hatStyle: 'visor', hatColor: '#e0f2fe',
        dialogue: ['Escolha um porto de destino para zarpar imediatamente!'],
      },
    ];
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Cruzeiro Marítimo',
        subtitle: `Convés & Salão Principal · ${outdoorZone.name}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          {
            x: 13,
            y: 2,
            title: 'Diário de Bordo',
            text: 'Cabine médica (+) à esquerda restaura 100% da equipe. Terminal PC à direita gerencia seu Box. Fale com o Capitão e os treinadores no salão!',
          },
        ],
        npcs: customNpcs.length > 0 ? customNpcs : defaultShipNpcs,
        portals: [
          { x: 8, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Desembarcar → ${outdoorZone.name}` },
          { x: 9, y: 12, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Desembarcar → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#e11d48', pathBorder: '#facc15', grass: '#fef3c7', grassAlt: '#fde68a' },
      },
      spawnX: 8,
      spawnY: 11,
    };
  }

  if (b.kind === 'league') {
    const w = 20;
    const h = 15;
    const tiles = parseIntTiles([
      '####################',
      '####################',
      '#..T............T..#',
      '#.......====.......#',
      '#.......====.......#',
      '#..T....====....T..#',
      '#.......====.......#',
      '#......======......#',
      '#.......====.......#',
      '#..T....====....T..#',
      '#......======......#',
      '#.......====.......#',
      '#.......====.......#',
      '#.......====.......#',
      '#########RR#########',
    ], w);
    const leagueGuide: MapNpc = {
      id: `${key}:herald`, name: 'Arauto da Liga', role: 'guide', x: 6, y: 13, dir: 'right',
      jacketColor: '#b45309', hairColor: '#facc15',
      dialogue: [
        'Salve, desafiante! Antes de subir até a Elite Four e o Campeão, certifique-se de que sua equipe está totalmente curada e preparada!',
        'Visite o Centro Pokémon da cidade para recuperar sua equipe antes de iniciar o desafio supremo.',
      ],
    };
    return {
      zone: {
        id: `int:${key}`,
        name: b.label || 'Salão da Liga Elite Four',
        subtitle: `Desafio Supremo · ${outdoorZone.region.toUpperCase()}`,
        region: outdoorZone.region,
        width: w,
        height: h,
        tiles,
        buildings: [],
        signs: [
          { x: 16, y: 12, title: 'Hall da Fama', text: 'Vença os 4 membros da Elite Four e depois o Campeão Regional no trono ao norte para ganhar uma Master Ball!' },
        ],
        npcs: [...customNpcs, leagueGuide],
        portals: [
          { x: 9, y: 14, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
          { x: 10, y: 14, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        ],
        wildPool: [],
        requiredBadges: 0,
        isInterior: true,
        gymTheme: 'league',
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#991b1b', pathBorder: '#facc15', grass: '#1e1b4b', grassAlt: '#312e81' },
      },
      spawnX: 9,
      spawnY: 13,
    };
  }

  // Bespoke Thematic GYM Arena Blueprints (18x15)
  const gymTheme: GymThemeId = resolveGymTheme(b);
  const GYM_LAYOUTS: Record<
    Exclude<GymThemeId, 'league'>,
    { rows: string[]; floor: string; floorAlt: string; path: string; border: string; water?: string; badgeAdvice: string }
  > = {
    rock: {
      rows: [
        '##################',
        '##################',
        '#..T...====...T..#',
        '#..OO..====..OO..#',
        '#......====......#',
        '#.OOO........OOO.#',
        '#......====......#',
        '#..T...====...T..#',
        '#..OO..====..OO..#',
        '#......====......#',
        '#.OO..........OO.#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#292524',
      floorAlt: '#44403c',
      path: '#a8a29e',
      border: '#d97706',
      badgeAdvice: 'Água, Grama e Lutador têm vantagem decisiva contra Pokémon de Pedra!',
    },
    water: {
      rows: [
        '##################',
        '##################',
        '#T.WW..====..WW.T#',
        '#.WWWW.====.WWWW.#',
        '#.W~~W======W~~W.#',
        '#.WWWW.BBBB.WWWW.#',
        '#.W~~W.BBBB.W~~W.#',
        '#.WWWW======WWWW.#',
        '#.W~~W.BBBB.W~~W.#',
        '#.WWWW.BBBB.WWWW.#',
        '#.WWWW======WWWW.#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#082f49',
      floorAlt: '#0c4a6e',
      path: '#e0f2fe',
      border: '#38bdf8',
      water: '#0284c7',
      badgeAdvice: 'Golpes Elétricos e de Grama cortam a defesa dos nadadores aquáticos!',
    },
    electric: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.TTTT.====.TTTT.#',
        '#......====......#',
        '#.TTTT......TTTT.#',
        '#......====......#',
        '#.TT...====...TT.#',
        '#......====......#',
        '#.TTTT......TTTT.#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#0f172a',
      floorAlt: '#1e293b',
      path: '#334155',
      border: '#facc15',
      badgeAdvice: 'Pokémon Terrestres são imunes a descargas Elétricas!',
    },
    grass: {
      rows: [
        '##################',
        '##################',
        '#T.FF..====..FF.T#',
        '#.FFFF.====.FFFF.#',
        '#..TT..====..TT..#',
        '#.FF........FF...#',
        '#.FF...====...FF.#',
        '#.TT...====...TT.#',
        '#.FF...====...FF.#',
        '#.FF........FF...#',
        '#..TT..====..TT..#',
        '#..FF..====..FF..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#dcfce7',
      floorAlt: '#bbf7d0',
      path: '#16a34a',
      border: '#f472b6',
      badgeAdvice: 'Fogo, Voador, Gelo e Veneno superam os jardineiros botânicos!',
    },
    poison: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.TTTT.====.TTTT.#',
        '#..T..........T..#',
        '#..T...====...T..#',
        '#.TT...TTTT...TT.#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#..T..........T..#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#1e1b4b',
      floorAlt: '#312e81',
      path: '#581c87',
      border: '#c084fc',
      badgeAdvice: 'Contorne os biombos do dojo! Golpes Psíquicos e Terrestres brilham contra Veneno!',
    },
    psychic: {
      rows: [
        '##################',
        '##################',
        '#T.~~..====..~~.T#',
        '#.~~~~.====.~~~~.#',
        '#.~~~~======~~~~.#',
        '#.~~~~.BBBB.~~~~.#',
        '#..T...====...T..#',
        '#.~~~~======~~~~.#',
        '#.~~~~.BBBB.~~~~.#',
        '#.~~~~.BBBB.~~~~.#',
        '#.~~~~======~~~~.#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#2e1065',
      floorAlt: '#4c1d95',
      path: '#7e22ce',
      border: '#f0abfc',
      badgeAdvice: 'Sombrio, Fantasma e Inseto rompem as barreiras psíquicas!',
    },
    fire: {
      rows: [
        '##################',
        '##################',
        '#T.WW..====..WW.T#',
        '#.W~~W.====.W~~W.#',
        '#.WWWW======WWWW.#',
        '#.W~~W.BBBB.W~~W.#',
        '#..T...====...T..#',
        '#.WWWW======WWWW.#',
        '#.W~~W.BBBB.W~~W.#',
        '#.WWWW.BBBB.WWWW.#',
        '#..T...====...T..#',
        '#.WWWW.====.WWWW.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#270707',
      floorAlt: '#450a0a',
      path: '#7f1d1d',
      border: '#f97316',
      water: '#dc2626',
      badgeAdvice: 'Água, Pedra e Terrestre apagam as chamas deste vulcão!',
    },
    ground: {
      rows: [
        '##################',
        '##################',
        '#T.OO..====..OO.T#',
        '#.OOOO.====.OOOO.#',
        '#......====......#',
        '#..T...TTTT...T..#',
        '#.OO..........OO.#',
        '#......====......#',
        '#.OO...====...OO.#',
        '#..T..........T..#',
        '#......====......#',
        '#.OO...====...OO.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#18181b',
      floorAlt: '#27272a',
      path: '#451a03',
      border: '#f59e0b',
      badgeAdvice: 'Contorne o monólito central! Água, Grama e Gelo dominam o tipo Terrestre!',
    },
    ghost: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.TTTT.====.TTTT.#',
        '#......====......#',
        '#.TT..T....T..TT.#',
        '#......====......#',
        '#.TTT..====..TTT.#',
        '#......====......#',
        '#.TT..T....T..TT.#',
        '#......====......#',
        '#.TTTT.====.TTTT.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#0f0720',
      floorAlt: '#1e1b4b',
      path: '#4c1d95',
      border: '#a78bfa',
      badgeAdvice: 'Golpes Sombrios e Fantasmas atingem espectros com força dobrada!',
    },
    dragon: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.T.T..====..T.T.#',
        '#......====......#',
        '#.T.T........T.T.#',
        '#......====......#',
        '#.T.T..====..T.T.#',
        '#......====......#',
        '#.T.T........T.T.#',
        '#......====......#',
        '#.T.T..====..T.T.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#0f172a',
      floorAlt: '#1e293b',
      path: '#881337',
      border: '#fb7185',
      badgeAdvice: 'Fada, Gelo e Dragão são essenciais contra os dragões de Unova!',
    },
    steel: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.DDDD.====.DDDD.#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#.DD...====...DD.#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#.DD...====...DD.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#1e293b',
      floorAlt: '#334155',
      path: '#64748b',
      border: '#cbd5e1',
      badgeAdvice: 'Fogo e Lutador derretem o aço — também vale Golpe Terrestre contra Magneton e Steelix!',
    },
    ice: {
      rows: [
        '##################',
        '##################',
        '#T.WW..====..WW.T#',
        '#.WWWW.====.WWWW.#',
        '#.W~~W======W~~W.#',
        '#.WWWW.BBBB.WWWW.#',
        '#......====......#',
        '#.OO...====...OO.#',
        '#......====......#',
        '#.WWWW.BBBB.WWWW.#',
        '#.W~~W======W~~W.#',
        '#.WWWW.====.WWWW.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#e0f2fe',
      floorAlt: '#bae6fd',
      path: '#0284c7',
      border: '#7dd3fc',
      water: '#38bdf8',
      badgeAdvice: 'Atravesse as pontes de gelo! Fogo, Lutador, Pedra e Aço derretem os Pokémon de Gelo!',
    },
    bug: {
      rows: [
        '##################',
        '##################',
        '#T.FF..====..FF.T#',
        '#.FFFF.====.FFFF.#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#.FF...====...FF.#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#.FF...====...FF.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#f7fee7',
      floorAlt: '#ecfccb',
      path: '#4d7c0f',
      border: '#a3e635',
      badgeAdvice: 'Insetos odeiam Fogo, Voador, Pedra, Veneno e Aço — traga golpes desses tipos!',
    },
    flying: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#..T...====...T..#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#.OOOO......OOOO.#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#f0f9ff',
      floorAlt: '#e0f2fe',
      path: '#0284c7',
      border: '#38bdf8',
      badgeAdvice: 'Voadores caem para Elétrico, Gelo e Pedra — e Golpes tipo Pedra têm precisão total!',
    },
    normal: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.TT...====...TT.#',
        '#......====......#',
        '#......====......#',
        '#.TT..........TT.#',
        '#......====......#',
        '#.TT...====...TT.#',
        '#......====......#',
        '#.TT..........TT.#',
        '#......====......#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#fef9c3',
      floorAlt: '#fde68a',
      path: '#a16207',
      border: '#fbbf24',
      badgeAdvice: 'Só Lutador é super eficaz contra Normais — mas Psíquico e Fantasma também conectam bem!',
    },
    fighting: {
      rows: [
        '##################',
        '##################',
        '#T.OO..====..OO.T#',
        '#.OOOO.====.OOOO.#',
        '#......====......#',
        '#.TT..........TT.#',
        '#......====......#',
        '#.OO...====...OO.#',
        '#......====......#',
        '#.TT..........TT.#',
        '#......====......#',
        '#.OO...====...OO.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#44403c',
      floorAlt: '#57534e',
      path: '#9a3412',
      border: '#ea580c',
      badgeAdvice: 'Lutadores temem Voador, Psíquico e Fada — e nunca acertam Fantasmas!',
    },
    dark: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#.TTTT.====.TTTT.#',
        '#......====......#',
        '#.OO..........OO.#',
        '#......====......#',
        '#.TT...====...TT.#',
        '#......====......#',
        '#.OO..........OO.#',
        '#......====......#',
        '#.TTTT.====.TTTT.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#1c1917',
      floorAlt: '#292524',
      path: '#44403c',
      border: '#78716c',
      badgeAdvice: 'Sombrios sangram para Lutador, Inseto e Fada — mas anulam golpes Psíquicos!',
    },
    fairy: {
      rows: [
        '##################',
        '##################',
        '#T.FF..====..FF.T#',
        '#.FFFF.====.FFFF.#',
        '#.FF...====...FF.#',
        '#......====......#',
        '#.FF..........FF.#',
        '#......====......#',
        '#.FF...====...FF.#',
        '#......====......#',
        '#.FF..........FF.#',
        '#.FFFF.====.FFFF.#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#fdf2f8',
      floorAlt: '#fce7f3',
      path: '#be185d',
      border: '#f9a8d4',
      badgeAdvice: 'Fadas derretem para Veneno e Aço — e Dragões não conseguem nem arranhá-las!',
    },
    tournament: {
      rows: [
        '##################',
        '##################',
        '#T.....====.....T#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#..==========....#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#..T...====...T..#',
        '#......====......#',
        '#......====......#',
        '#......====......#',
        '########RR########',
      ],
      floor: '#1e293b',
      floorAlt: '#334155',
      path: '#b91c1c',
      border: '#facc15',
      badgeAdvice: 'Use a Arena de Torneios de Vermilion pelo menu para enfrentar copas diárias e torneios!',
    },
  };

  const layout = GYM_LAYOUTS[gymTheme === 'league' ? 'tournament' : gymTheme];
  const w = 18;
  const h = 15;
  const tiles = parseIntTiles(layout.rows, w);
  // Efeito ambiental por tema (partículas no ar do ginásio)
  const GYM_AMBIENT: Record<GymThemeId, 'leaves' | 'autumn' | 'mist' | 'snow' | 'sparks' | 'petals' | 'sunlight'> = {
    rock: 'autumn',
    water: 'mist',
    electric: 'sparks',
    grass: 'leaves',
    poison: 'mist',
    psychic: 'petals',
    fire: 'sparks',
    ground: 'autumn',
    ghost: 'mist',
    dragon: 'sparks',
    steel: 'sparks',
    ice: 'snow',
    bug: 'leaves',
    flying: 'leaves',
    normal: 'sunlight',
    fighting: 'sunlight',
    dark: 'mist',
    fairy: 'petals',
    tournament: 'sunlight',
    league: 'sparks',
  };
  const gymGuide: MapNpc = {
    id: `${key}:gym_guide`,
    name: 'Guia do Ginásio',
    role: 'guide',
    x: 6,
    y: 13,
    dir: 'right',
    jacketColor: '#0284c7',
    hairColor: '#cbd5e1',
    dialogue: [
      `Ei, futuro Campeão! Bem-vindo à ${b.label || 'Arena do Ginásio'}!`,
      `${layout.badgeAdvice} Cuidado ao cruzar na frente dos treinadores do ginásio — eles desafiam automaticamente!`,
    ],
  };
  return {
    zone: {
      id: `int:${key}`,
      name: b.label || 'Arena do Ginásio',
      subtitle: `Ginásio Oficial · ${outdoorZone.name}`,
      region: outdoorZone.region,
      width: w,
      height: h,
      tiles,
      buildings: [],
      signs: [
        {
          x: 11,
          y: 13,
          title: 'Estátua dos Campeões',
          text: `${layout.badgeAdvice} Derrote os treinadores pelo caminho e fale com o Líder de Ginásio no altar ao norte!`,
        },
      ],
      npcs: [...customNpcs, gymGuide],
      portals: [
        { x: 8, y: 14, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        { x: 9, y: 14, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
      ],
      wildPool: [],
      requiredBadges: 0,
      isInterior: true,
      parentZoneId: outdoorZone.id,
      returnPos,
      gymTheme,
      palette: {
        ...outdoorZone.palette,
        path: layout.path,
        pathBorder: layout.border,
        grass: layout.floor,
        grassAlt: layout.floorAlt,
        water: layout.water || outdoorZone.palette.water,
        ambient: GYM_AMBIENT[gymTheme],
      },
    },
    spawnX: 8,
    spawnY: 13,
  };
}

export function getZoneHighlights(zoneId: string): {
  badgeId?: string;
  championId?: string;
  championName?: string;
} {
  let badgeId: string | undefined;
  let championId: string | undefined;
  let championName: string | undefined;

  for (const [k, npcs] of Object.entries(BUILDING_NPCS)) {
    if (!k.startsWith(`${zoneId}:`)) continue;
    for (const n of npcs) {
      if (n.badgeId) badgeId = n.badgeId;
      if (n.role === 'champion') {
        championId = n.id;
        championName = n.name;
      }
    }
  }
  return { badgeId, championId, championName };
}

