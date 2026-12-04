import { MapBuilding, MapNpc, TileType, WorldMapZone } from '../types/game';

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
};

function parseIntTiles(rows: string[], w: number): TileType[][] {
  return rows.map((r) =>
    r.padEnd(w, '#').slice(0, w).split('').map((ch) => INT_CHAR_MAP[ch] || 'interior_floor')
  );
}

// Outdoor zone + building ID -> specific NPCs inside that building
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
      id: 'kanto_giovanni', name: 'Líder Giovanni', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#1e293b', hairColor: '#0f172a', badgeId: 'earth',
      dialogue: [
        'Você derrotou meus subordinados e os sete ginásios anteriores. Impressionante!',
        'Como Líder Supremo de Viridian, mostrarei o poder implacável do tipo Terrestre. Conquiste a 8ª Insígnia para acessar o Planalto Índigo!',
      ],
      team: [{ speciesId: 68, level: 28 }, { speciesId: 115, level: 29 }, { speciesId: 112, level: 31 }],
      rewardMoney: 7500, rewardGems: 55,
    },
  ],
  'kanto_pewter:pew_museum': [
    {
      id: 'kanto_museum_curator', name: 'Diretor do Museu', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#78350f', hairColor: '#cbd5e1',
      dialogue: [
        'Bem-vindo ao Museu de Ciências de Pewter! Exibimos fósseis pré-históricos de Omanyte, Kabuto e Aerodactyl!',
        'Explore o Monte Moon a leste e a Ilha Cinnabar ao sul para encontrar fósseis vivos raríssimos!',
      ],
    },
  ],
  'kanto_pewter:pew_gym': [
    {
      id: 'kanto_brock', name: 'Líder Brock', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#d97706', hairColor: '#292524', badgeId: 'boulder',
      dialogue: [
        'Minha defesa é sólida como as rochas do Monte Moon!',
        'Vença para conquistar a Insígnia da Rocha e desbloquear a Bicicleta Mach!',
      ],
      team: [{ speciesId: 74, level: 10 }, { speciesId: 130, level: 13 }],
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
        'Bem-vindo à Creche da Rota 5! Cuidamos de Pokémon jovens como Growlithe, Vulpix e Abra enquanto treinadores viajam para Saffron.',
        'Lembre-se de visitar a aba Equipe / Creche no menu principal para gerenciar seus companheiros!',
      ],
    },
  ],
  'kanto_saffron:saf_dojo': [
    {
      id: 'kanto_karate_master', name: 'Mestre Karatê Koichi', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#b45309', hairColor: '#0f172a',
      dialogue: [
        'O Dojo de Luta de Saffron treina corpo e mente para resistir às ilusões psíquicas da Líder Sabrina!',
        'Dica tática: ataques Sombrios, Inseto e Fantasma causam grande dano contra o ginásio Psíquico ao lado.',
      ],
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
        'Meu amado Rapidash é fofo, inteligente e veloz como o vento! Todos no Fã-Clube de Vermilion concordam!',
        'Siga a leste para a Rota 11 e Caverna Diglett para capturar Geodude, Onyx e Abra!',
      ],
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
      id: 'kanto_misty', name: 'Líder Misty', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#0284c7', hairColor: '#ea580c', badgeId: 'cascade', hairStyle: 'ponytail',
      dialogue: [
        'Meus Pokémon aquáticos têm a força dos sete mares!',
        'Derrote-me para liberar a Prancha de Surf e o acesso às rotas centrais de Kanto!',
      ],
      team: [{ speciesId: 129, level: 14 }, { speciesId: 7, level: 16 }, { speciesId: 130, level: 18 }],
      rewardMoney: 3800, rewardGems: 35,
    },
  ],
  'kanto_vermilion:ver_gym': [
    {
      id: 'kanto_surge', name: 'Líder Tenente Surge', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#ca8a04', hairColor: '#fde047', badgeId: 'thunder',
      dialogue: [
        'Ei garoto! Meus Pokémon Elétricos salvaram minha vida em combate!',
        'Aguente a descarga de alta voltagem para conquistar a Insígnia do Trovão!',
      ],
      team: [{ speciesId: 81, level: 18 }, { speciesId: 82, level: 20 }, { speciesId: 25, level: 21 }],
      rewardMoney: 4300, rewardGems: 38,
    },
  ],
  'kanto_celadon:cel_gym': [
    {
      id: 'kanto_erika', name: 'Líder Erika', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#16a34a', hairColor: '#1e293b', badgeId: 'rainbow', hairStyle: 'long', jacketStyle: 'kimono',
      dialogue: [
        'O perfume das flores de Celadon acalma o espírito antes da batalha.',
        'Mostre sua sintonia com a natureza para conquistar a Insígnia Arco-Íris!',
      ],
      team: [{ speciesId: 43, level: 20 }, { speciesId: 45, level: 22 }, { speciesId: 3, level: 23 }],
      rewardMoney: 4800, rewardGems: 40,
    },
  ],
  'kanto_fuchsia:fuc_gym': [
    {
      id: 'kanto_koga', name: 'Líder Koga', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#6b21a8', hairColor: '#94a3b8', badgeId: 'soul',
      dialogue: [
        'Fwahahaha! Um verdadeiro ninja confunde o inimigo com veneno e sombras!',
        'Supere minhas armadilhas para levar a Insígnia da Alma!',
      ],
      team: [{ speciesId: 94, level: 24 }, { speciesId: 45, level: 25 }, { speciesId: 123, level: 26 }],
      rewardMoney: 5500, rewardGems: 45,
    },
  ],
  'kanto_saffron:saf_gym': [
    {
      id: 'kanto_sabrina', name: 'Líder Sabrina', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#7e22ce', hairColor: '#312e81', badgeId: 'marsh', hairStyle: 'long',
      dialogue: [
        'Eu previ sua chegada há três dias. A força psíquica dobra a realidade.',
        'Prove que seu vínculo supera minhas visões para ganhar a Insígnia do Pântano!',
      ],
      team: [{ speciesId: 63, level: 22 }, { speciesId: 65, level: 25 }, { speciesId: 282, level: 26 }],
      rewardMoney: 6200, rewardGems: 48,
    },
  ],
  'kanto_saffron:saf_silph': [
    {
      id: 'kanto_silph_pres', name: 'Presidente Silph Co.', role: 'guide', x: 8, y: 3, dir: 'down',
      jacketColor: '#0f172a', hairColor: '#cbd5e1',
      dialogue: [
        'Bem-vindo à matriz da Silph Co. em Saffron City! É aqui que desenvolvemos a tecnologia das Master Balls e sistemas de armazenamento PC!',
        'Derrote os Campeões das Ligas Regionais para conquistar Master Balls lendárias.',
      ],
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
      id: 'kanto_blaine', name: 'Líder Blaine', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#f8fafc', badgeId: 'volcano',
      dialogue: [
        'Hah! Espero que tenha trazido Anti-Queimadura, pois meu vulcão entra em erupção agora!',
        'Vença para receber a Insígnia do Vulcão! Depois enfrente Giovanni em Viridian!',
      ],
      team: [{ speciesId: 58, level: 26 }, { speciesId: 59, level: 28 }, { speciesId: 6, level: 30 }],
      rewardMoney: 6800, rewardGems: 50,
    },
  ],
  'kanto_cinnabar:cin_lab': [
    {
      id: 'kanto_cinnabar_scientist', name: 'Dr. Fóssil (Lab. Cinnabar)', role: 'professor', x: 8, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#64748b', hairStyle: 'short',
      dialogue: [
        'No Laboratório de Cinnabar estudamos DNA ancestral, fósseis marinhos de Seafoam e energia Mega!',
        'Explore as rotas de Seafoam e Cinnabar para encontrar Articuno, Moltres e Zapdos raros!',
      ],
    },
  ],
  'kanto_indigo:ind_league': [
    {
      id: 'e4_kanto_lorelei', name: 'Elite 4 Lorelei', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#7c3aed', hairColor: '#dc2626', hairStyle: 'long',
      dialogue: ['Ninguém supera a precisão congelante dos meus Pokémon!'],
      team: [{ speciesId: 130, level: 22 }, { speciesId: 9, level: 24 }],
      rewardMoney: 3600, rewardGems: 15,
    },
    {
      id: 'e4_kanto_bruno', name: 'Elite 4 Bruno', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#b45309', hairColor: '#1c1917',
      dialogue: ['Hoo hah! Força bruta e disciplina inabalável!'],
      team: [{ speciesId: 74, level: 23 }, { speciesId: 448, level: 25 }],
      rewardMoney: 3800, rewardGems: 15,
    },
    {
      id: 'e4_kanto_agatha', name: 'Elite 4 Agatha', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#581c87', hairColor: '#e2e8f0', hairStyle: 'bob',
      dialogue: ['As sombras de Kanto vão testar seu espírito de treinador!'],
      team: [{ speciesId: 94, level: 25 }, { speciesId: 94, level: 27 }],
      rewardMoney: 4000, rewardGems: 15,
    },
    {
      id: 'e4_kanto_lance', name: 'Elite 4 Lance', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#b91c1c', hairColor: '#ef4444',
      dialogue: ['Os dragões do Planalto Índigo não perdoam hesitação!'],
      team: [{ speciesId: 130, level: 26 }, { speciesId: 149, level: 29 }],
      rewardMoney: 4500, rewardGems: 25,
    },
    {
      id: 'champ_kanto_blue', name: 'Campeão Blue', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#1d4ed8', hairColor: '#92400e',
      dialogue: ['Você chegou até o topo do Planalto Índigo! Mostre se merece o título de Campeão de Kanto!'],
      team: [{ speciesId: 3, level: 29 }, { speciesId: 9, level: 30 }, { speciesId: 6, level: 32, shiny: true }],
      rewardMoney: 8500, rewardGems: 60,
    },
  ],

  // === JOHTO ===
  'johto_goldenrod:joh_gym': [
    {
      id: 'johto_morty', name: 'Líder Morty', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#7c3aed', hairColor: '#eab308', badgeId: 'fog',
      dialogue: ['As torres antigas de Johto guardam segredos ancestrais!', 'Conquiste a Insígnia da Neblina para abrir o Monte Silver e Hoenn!'],
      team: [{ speciesId: 94, level: 22 }, { speciesId: 212, level: 24 }, { speciesId: 248, level: 26 }],
      rewardMoney: 5000, rewardGems: 45,
    },
  ],
  'johto_silver:sil_league': [
    {
      id: 'e4_johto_will', name: 'Elite 4 Will', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#6d28d9', hairColor: '#a855f7',
      dialogue: ['Minha mente psíquica prevê cada movimento seu!'],
      team: [{ speciesId: 282, level: 28 }, { speciesId: 94, level: 29 }],
      rewardMoney: 4200, rewardGems: 18,
    },
    {
      id: 'e4_johto_koga', name: 'Elite 4 Koga', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#4c1d95', hairColor: '#94a3b8',
      dialogue: ['Técnicas ninja e veneno letal definem minha equipe!'],
      team: [{ speciesId: 94, level: 29 }, { speciesId: 212, level: 31 }],
      rewardMoney: 4400, rewardGems: 18,
    },
    {
      id: 'e4_johto_bruno', name: 'Elite 4 Bruno', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#b45309', hairColor: '#1c1917',
      dialogue: ['Treinamos nas montanhas de Johto para superar qualquer limite!'],
      team: [{ speciesId: 448, level: 30 }, { speciesId: 248, level: 32 }],
      rewardMoney: 4600, rewardGems: 18,
    },
    {
      id: 'e4_johto_karen', name: 'Elite 4 Karen', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#1e1b4b', hairColor: '#60a5fa', hairStyle: 'bob',
      dialogue: ['Treinadores de verdade vencem com os Pokémon que mais amam!'],
      team: [{ speciesId: 571, level: 31 }, { speciesId: 248, level: 33 }],
      rewardMoney: 4900, rewardGems: 22,
    },
    {
      id: 'champ_johto_lance', name: 'Campeão Lance', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#b91c1c', hairColor: '#ef4444',
      dialogue: ['Bem-vindo ao topo do Monte Silver! Enfrente a fúria suprema dos Dragões de Johto!'],
      team: [{ speciesId: 130, level: 33 }, { speciesId: 149, level: 35 }, { speciesId: 249, level: 36 }],
      rewardMoney: 10000, rewardGems: 70,
    },
  ],

  // === HOENN ===
  'hoenn_sootopolis:hoe_gym': [
    {
      id: 'hoenn_wallace', name: 'Líder Wallace', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#06b6d4', hairColor: '#2dd4bf', badgeId: 'rain',
      dialogue: ['A beleza da água em Sootopolis é incomparável!', 'Vença para conquistar a Insígnia da Chuva e alcançar Ever Grande e Sinnoh!'],
      team: [{ speciesId: 254, level: 28 }, { speciesId: 282, level: 30 }, { speciesId: 376, level: 32 }],
      rewardMoney: 6800, rewardGems: 55,
    },
  ],
  'hoenn_evergrande:evg_league': [
    {
      id: 'e4_hoenn_sidney', name: 'Elite 4 Sidney', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#1e293b', hairColor: '#dc2626', hairStyle: 'mohawk',
      dialogue: ['Vamos ter uma batalha cheia de atitude em Ever Grande!'],
      team: [{ speciesId: 248, level: 34 }, { speciesId: 571, level: 35 }],
      rewardMoney: 5500, rewardGems: 20,
    },
    {
      id: 'e4_hoenn_phoebe', name: 'Elite 4 Phoebe', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#7c3aed', hairColor: '#0f172a', hairStyle: 'ponytail',
      dialogue: ['Os espíritos do Monte Pyre lutam ao meu lado!'],
      team: [{ speciesId: 778, level: 35 }, { speciesId: 94, level: 36 }],
      rewardMoney: 5800, rewardGems: 20,
    },
    {
      id: 'e4_hoenn_glacia', name: 'Elite 4 Glacia', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#0284c7', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Veja a elegância implacável do gelo de Hoenn!'],
      team: [{ speciesId: 160, level: 36 }, { speciesId: 282, level: 37 }],
      rewardMoney: 6100, rewardGems: 22,
    },
    {
      id: 'e4_hoenn_drake', name: 'Elite 4 Drake', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#991b1b', hairColor: '#f8fafc',
      dialogue: ['Sem coração forte, seus Pokémon cairão diante de meus dragões!'],
      team: [{ speciesId: 254, level: 37 }, { speciesId: 149, level: 39 }],
      rewardMoney: 6500, rewardGems: 25,
    },
    {
      id: 'champ_hoenn_steven', name: 'Campeão Steven', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#334155', hairColor: '#93c5fd',
      dialogue: ['Eu colecionei as pedras mais raras de Hoenn. Mostre o brilho da sua equipe contra meu Metagross!'],
      team: [{ speciesId: 212, level: 39 }, { speciesId: 376, level: 41 }, { speciesId: 384, level: 43, shiny: true }],
      rewardMoney: 12000, rewardGems: 80,
    },
  ],

  // === SINNOH ===
  'sinnoh_coronet:sin_gym': [
    {
      id: 'sinnoh_volkner', name: 'Líder Volkner', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#eab308', hairColor: '#fde047', badgeId: 'beacon',
      dialogue: ['Finalmente um desafiante capaz de acender o Farol de Sunyshore!', 'Vença para liberar a Liga de Sinnoh e o caminho para Unova!'],
      team: [{ speciesId: 392, level: 36 }, { speciesId: 448, level: 38 }, { speciesId: 445, level: 40 }],
      rewardMoney: 9000, rewardGems: 65,
    },
  ],
  'sinnoh_league:sin_league': [
    {
      id: 'e4_sinnoh_aaron', name: 'Elite 4 Aaron', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#16a34a', hairColor: '#22c55e',
      dialogue: ['Meus Pokémon insetos e metálicos alcançaram a perfeição!'],
      team: [{ speciesId: 212, level: 41 }, { speciesId: 637, level: 42 }],
      rewardMoney: 6800, rewardGems: 24,
    },
    {
      id: 'e4_sinnoh_bertha', name: 'Elite 4 Bertha', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#78350f', hairColor: '#cbd5e1',
      dialogue: ['Mostre o respeito que merece quem domina a terra firme!'],
      team: [{ speciesId: 248, level: 42 }, { speciesId: 445, level: 43 }],
      rewardMoney: 7100, rewardGems: 24,
    },
    {
      id: 'e4_sinnoh_flint', name: 'Elite 4 Flint', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#dc2626', hairColor: '#ef4444',
      dialogue: ['Deixe a chama da batalha arder ao máximo!'],
      team: [{ speciesId: 392, level: 43 }, { speciesId: 6, level: 45 }],
      rewardMoney: 7400, rewardGems: 26,
    },
    {
      id: 'e4_sinnoh_lucian', name: 'Elite 4 Lucian', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#7e22ce', hairColor: '#c084fc',
      dialogue: ['Li dezenas de tomos estratégicos antes de nosso duelo.'],
      team: [{ speciesId: 282, level: 44 }, { speciesId: 376, level: 46 }],
      rewardMoney: 7800, rewardGems: 28,
    },
    {
      id: 'champ_sinnoh_cynthia', name: 'Campeã Cynthia', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#0f172a', hairColor: '#fde047', hairStyle: 'long', jacketStyle: 'coat',
      dialogue: ['Ouço o coração dos seus Pokémon... Agora enfrente a força absoluta do meu Garchomp!'],
      team: [{ speciesId: 448, level: 46 }, { speciesId: 445, level: 48, shiny: true }, { speciesId: 483, level: 50 }],
      rewardMoney: 15000, rewardGems: 95,
    },
  ],

  // === UNOVA ===
  'unova_nimbasa:uno_gym': [
    {
      id: 'unova_iris', name: 'Líder Iris', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#ec4899', hairColor: '#4c1d95', badgeId: 'legend', hairStyle: 'curly',
      dialogue: ['Os dragões de Unova reconhecem apenas verdadeiros mestres!', 'Vença para conquistar a Insígnia da Lenda e viajar para Kalos!'],
      team: [{ speciesId: 571, level: 44 }, { speciesId: 637, level: 46 }, { speciesId: 635, level: 48 }],
      rewardMoney: 11500, rewardGems: 75,
    },
  ],
  'unova_league:uno_league': [
    {
      id: 'e4_unova_shauntal', name: 'Elite 4 Shauntal', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#6b21a8', hairColor: '#a855f7', hairStyle: 'bob',
      dialogue: ['Sua história merece um capítulo épico nesta batalha!'],
      team: [{ speciesId: 681, level: 49 }, { speciesId: 94, level: 50 }],
      rewardMoney: 8200, rewardGems: 28,
    },
    {
      id: 'e4_unova_marshal', name: 'Elite 4 Marshal', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#ea580c', hairColor: '#0f172a',
      dialogue: ['Mostre o fruto de todo o seu treinamento físico e tático!'],
      team: [{ speciesId: 448, level: 50 }, { speciesId: 392, level: 51 }],
      rewardMoney: 8500, rewardGems: 28,
    },
    {
      id: 'e4_unova_grimsley', name: 'Elite 4 Grimsley', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#1e293b', hairColor: '#334155',
      dialogue: ['A vida e a batalha são feitas de grandes apostas!'],
      team: [{ speciesId: 571, level: 51 }, { speciesId: 248, level: 52 }],
      rewardMoney: 8800, rewardGems: 30,
    },
    {
      id: 'e4_unova_caitlin', name: 'Elite 4 Caitlin', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#ec4899', hairColor: '#fef08a', hairStyle: 'long',
      dialogue: ['Por favor, traga uma batalha elegante digna de me manter acordada!'],
      team: [{ speciesId: 282, level: 52 }, { speciesId: 376, level: 53 }],
      rewardMoney: 9100, rewardGems: 32,
    },
    {
      id: 'champ_unova_n', name: 'Campeão N', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#059669', hairColor: '#4ade80', hairStyle: 'ponytail',
      dialogue: ['Eu ouço a voz dos seus Pokémon! Deixe que Reshiram julgue a verdade do seu vínculo!'],
      team: [{ speciesId: 571, level: 53 }, { speciesId: 635, level: 55 }, { speciesId: 643, level: 57, shiny: true }],
      rewardMoney: 17500, rewardGems: 110,
    },
  ],

  // === KALOS ===
  'kalos_lumiose:kal_gym': [
    {
      id: 'kalos_olympia', name: 'Líder Olympia', role: 'gym_leader', x: 8, y: 3, dir: 'down',
      jacketColor: '#a855f7', hairColor: '#f8fafc', badgeId: 'psychic_kalos', hairStyle: 'long',
      dialogue: ['As estrelas anunciaram seu domínio sobre a Mega Evolução!', 'Vença para obter a Insígnia Psíquica e voar para Alola!'],
      team: [{ speciesId: 700, level: 52 }, { speciesId: 681, level: 54 }, { speciesId: 658, level: 56 }],
      rewardMoney: 14500, rewardGems: 90,
    },
  ],
  'kalos_league:kal_league': [
    {
      id: 'e4_kalos_malva', name: 'Elite 4 Malva', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#dc2626', hairColor: '#f43f5e', hairStyle: 'bob',
      dialogue: ['As chamas de Kalos vão testar sua determinação até o fim!'],
      team: [{ speciesId: 637, level: 56 }, { speciesId: 6, level: 58 }],
      rewardMoney: 9800, rewardGems: 32,
    },
    {
      id: 'e4_kalos_siebold', name: 'Elite 4 Siebold', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#0284c7', hairColor: '#facc15',
      dialogue: ['A alta gastronomia e a batalha Pokémon exigem arte pura!'],
      team: [{ speciesId: 130, level: 57 }, { speciesId: 658, level: 58 }],
      rewardMoney: 10200, rewardGems: 32,
    },
    {
      id: 'e4_kalos_wikstrom', name: 'Elite 4 Wikstrom', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#475569', hairColor: '#e2e8f0',
      dialogue: ['Em guarda, nobre desafiante! Minha espada de aço nunca vacila!'],
      team: [{ speciesId: 212, level: 58 }, { speciesId: 681, level: 59 }],
      rewardMoney: 10600, rewardGems: 35,
    },
    {
      id: 'e4_kalos_drasna', name: 'Elite 4 Drasna', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#7c3aed', hairColor: '#f8fafc', hairStyle: 'long',
      dialogue: ['Oh céus, seus dragões parecem tão encantadores quanto ferozes!'],
      team: [{ speciesId: 635, level: 59 }, { speciesId: 445, level: 60 }],
      rewardMoney: 11000, rewardGems: 38,
    },
    {
      id: 'champ_kalos_diantha', name: 'Campeã Diantha', role: 'champion', x: 9, y: 3, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#334155', hairStyle: 'bob',
      dialogue: ['Que luz radiante envolve sua equipe! Venha brilhar comigo e Mega Gardevoir!'],
      team: [{ speciesId: 700, level: 60 }, { speciesId: 282, level: 62, shiny: true }, { speciesId: 716, level: 64 }],
      rewardMoney: 21000, rewardGems: 130,
    },
  ],

  // === ALOLA ===
  'alola_lanakila:alo_league': [
    {
      id: 'alola_kukui', name: 'Prof. Kukui (8º Desafio)', role: 'gym_leader', x: 7, y: 4, dir: 'down',
      jacketColor: '#f8fafc', hairColor: '#0f172a', badgeId: 'alola_champ',
      dialogue: ['Alola, desafiante! Conquiste o Cristal Z da Liga de Alola enfrentando meu time!'],
      team: [{ speciesId: 745, level: 60 }, { speciesId: 778, level: 62 }, { speciesId: 724, level: 64 }],
      rewardMoney: 18000, rewardGems: 120,
    },
    {
      id: 'e4_alola_hala', name: 'Elite 4 Hala', role: 'elite_four', x: 5, y: 7, dir: 'right',
      jacketColor: '#d97706', hairColor: '#cbd5e1',
      dialogue: ['O poder dos Kahunas de Alola está em cada golpe!'],
      team: [{ speciesId: 448, level: 62 }, { speciesId: 392, level: 63 }],
      rewardMoney: 11500, rewardGems: 40,
    },
    {
      id: 'e4_alola_olivia', name: 'Elite 4 Olivia', role: 'elite_four', x: 14, y: 7, dir: 'left',
      jacketColor: '#be123c', hairColor: '#0f172a', hairStyle: 'bob',
      dialogue: ['Minhas joias de Akala são mais duras que diamante!'],
      team: [{ speciesId: 745, level: 63 }, { speciesId: 248, level: 64 }],
      rewardMoney: 12000, rewardGems: 40,
    },
    {
      id: 'e4_alola_acerola', name: 'Elite 4 Acerola', role: 'elite_four', x: 5, y: 10, dir: 'right',
      jacketColor: '#7c3aed', hairColor: '#a855f7', hairStyle: 'twin_tails',
      dialogue: ['Oiii! Vamos brincar com os fantasmas de Ula’ula!'],
      team: [{ speciesId: 778, level: 64 }, { speciesId: 681, level: 65 }],
      rewardMoney: 12500, rewardGems: 42,
    },
    {
      id: 'e4_alola_kahili', name: 'Elite 4 Kahili', role: 'elite_four', x: 14, y: 10, dir: 'left',
      jacketColor: '#0284c7', hairColor: '#0ea5e9', hairStyle: 'ponytail',
      dialogue: ['Meus Pokémon alados voam acima de todas as 7 regiões!'],
      team: [{ speciesId: 724, level: 65 }, { speciesId: 149, level: 66 }],
      rewardMoney: 13000, rewardGems: 45,
    },
    {
      id: 'champ_alola_red', name: 'Campeão Supremo Red', role: 'champion', x: 11, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#0f172a', hatStyle: 'classic', hatColor: '#dc2626',
      dialogue: ['...', '...!! (O lendário Campeão Red aceita seu desafio final pelo Trono Mundial!)'],
      team: [
        { speciesId: 25, level: 68, shiny: true },
        { speciesId: 6, level: 70 },
        { speciesId: 785, level: 72 },
        { speciesId: 791, level: 74, shiny: true },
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
        'Bem-vindo à Guilda de Treinadores de Goldenrod! Aqui compartilhamos táticas sobre Berries, Apricorns e Breeding!',
        'Dica: Visite a Arena PvP para testar equipes competitivas e ganhar ELO mundial!',
      ],
    },
    {
      id: 'joh_house_tactician', name: 'Estrategista Jasmine', role: 'guide', x: 12, y: 5, dir: 'left',
      jacketColor: '#0ea5e9', hairColor: '#78350f', hairStyle: 'ponytail',
      dialogue: ['Os Pokémon de Aço e Dragão de Johto brilham muito quando treinam até o Nível 30+ antes do Monte Silver!'],
    },
    {
      id: 'joh_house_breeder', name: 'Criadora Lyra', role: 'guide', x: 4, y: 7, dir: 'right',
      jacketColor: '#ec4899', hairColor: '#78350f', hairStyle: 'twin_tails', hatStyle: 'beret', hatColor: '#f8fafc',
      dialogue: ['Chá fresco sempre deixa a equipe animada! Pise no tapete de cura ao lado sempre que quiser descansar.'],
    },
  ],
  'unova_nimbasa:uno_house': [
    {
      id: 'uno_house_ace', name: 'Ás de Batalha Nimbasa', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#dc2626', hairColor: '#0f172a',
      dialogue: [
        'Bem-vindo ao Centro de Batalha de Nimbasa! Aqui treinadores de Unova se preparam para enfrentar Iris e a Elite Four!',
        'Lembre-se de checar os requisitos de nível dos líderes antes de subir ao pódio!',
      ],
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
  'johto_blackthorn:bla_house': [
    {
      id: 'bla_house_clair', name: 'Mestra Clair', role: 'guide', x: 7, y: 3, dir: 'down',
      jacketColor: '#2563eb', hairColor: '#0284c7', hairStyle: 'long',
      dialogue: ['A Toca do Dragão forja mestres lendários! Treine Kingdra e Dragonite antes de subir ao Monte Silver.'],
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
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#.............TT.#',
      '#..CCCC..........#',
      '#...........TTT..#',
      '#......====......#',
      '#..TTT.====.TTT..#',
      '#......====......#',
      '#..TTT.====.TTT..#',
      '#......====......#',
      '#......====......#',
      '#......====......#',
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
          { x: 14, y: 2, title: 'Catálogo da Loja', text: 'Ofertas do dia: Great Balls, Ultra Balls, Poções, Pedras Evolutivas e Marketplace Global P2P com jogadores!' },
        ],
        npcs: [
          {
            id: `${key}:clerk`, name: 'Atendente PokéMart', role: 'mart', x: 3, y: 2, dir: 'down',
            jacketColor: '#2563eb', hairColor: '#0f172a',
            dialogue: ['Bem-vindo ao PokéMart, Forja de Relíquias e Marketplace P2P!'],
          },
          {
            id: `${key}:broker`, name: 'Corretor P2P', role: 'market', x: 5, y: 2, dir: 'down',
            jacketColor: '#10b981', hairColor: '#1e293b',
            dialogue: ['Negocie Pokémon raros e itens no Marketplace Global!'],
          },
          {
            id: `${key}:shopper1`, name: 'Colecionador Bruno', role: 'guide', x: 11, y: 5, dir: 'right',
            jacketColor: '#0ea5e9', hairColor: '#78350f',
            dialogue: ['As prateleiras estão cheias hoje! Estocar Ultra Balls aqui salvou minha captura de Pokémon raros na última rota.'],
          },
          {
            id: `${key}:shopper2`, name: 'Caçadora Sofia', role: 'guide', x: 5, y: 7, dir: 'left',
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

  if (b.kind === 'house') {
    const w = 16;
    const h = 12;
    const tiles = parseIntTiles([
      '################',
      '################',
      '#..TT........T.#',
      '#..............#',
      '#..==========..#',
      '#..==..TT..==..#',
      '#..==..TT..==..#',
      '#..==========..#',
      '#...........T..#',
      '#......==......#',
      '#......==......#',
      '#######RR#######',
    ], w);
    const defaultHouseNpcs: MapNpc[] = [
      {
        id: `${key}:host`, name: 'Anfitrião da Casa', role: 'guide', x: 7, y: 3, dir: 'down',
        jacketColor: '#d97706', hairColor: '#78350f',
        dialogue: [
          `Seja bem-vindo à ${b.label || 'nossa casa'}! Sinta-se à vontade para descansar e trocar histórias de jornada.`,
          'Se seus Pokémon estiverem cansados, o tapete de descanso (+) no canto esquerdo restaura o fôlego da equipe!',
        ],
      },
      {
        id: `${key}:resident`, name: 'Treinadora Residente', role: 'guide', x: 11, y: 6, dir: 'left',
        jacketColor: '#ec4899', hairColor: '#1e293b', hairStyle: 'long',
        dialogue: ['Adoramos receber viajantes de outras regiões! Já visitou o Cassino em Celadon ou pescou nas rotas costeiras?'],
      },
    ];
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
          { x: 13, y: 2, title: 'Diário de Aventuras', text: 'Anotações na estante: Cada região guarda 3 ou 4 iniciais especiais oferecidos pelo Professor local assim que você chega!' },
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
    const tiles = parseIntTiles([
      '##################',
      '##################',
      '#..TT........TT..#',
      '#......====......#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#......====......#',
      '#..TT..====..TT..#',
      '#......====......#',
      '#......====......#',
      '#......====......#',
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
          { x: 13, y: 2, title: 'Mesa de Pesquisa', text: 'Anotações sobre Mega Evolução e Z-Moves: requerem Bracelete Mega & Z-Ring + Mega Stone ou Z-Crystal equipado no Pokémon!' },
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
        parentZoneId: outdoorZone.id,
        returnPos,
        palette: { ...outdoorZone.palette, path: '#991b1b', pathBorder: '#facc15', grass: '#1e1b4b', grassAlt: '#312e81' },
      },
      spawnX: 9,
      spawnY: 13,
    };
  }

  // Default: GYM Arena (18x14)
  const w = 18;
  const h = 14;
  const tiles = parseIntTiles([
    '##################',
    '##################',
    '#..T..........T..#',
    '#......====......#',
    '#..============..#',
    '#......====......#',
    '#..T...====...T..#',
    '#......====......#',
    '#......====......#',
    '#..T...====...T..#',
    '#......====......#',
    '#......====......#',
    '#......====......#',
    '########RR########',
  ], w);
  const gymGuide: MapNpc = {
    id: `${key}:gym_guide`, name: 'Guia do Ginásio', role: 'guide', x: 6, y: 12, dir: 'right',
    jacketColor: '#0284c7', hairColor: '#cbd5e1',
    dialogue: [
      `Ei, futuro Campeão! Aqui na ${b.label || 'Arena do Ginásio'} você só desafia o Líder quando tiver pelo menos um Pokémon no nível dele!`,
      'Estude os tipos elementais do ginásio e monte a estratégia perfeita antes de subir ao pódio!',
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
        { x: 3, y: 2, title: 'Estátua do Ginásio', text: 'Fale com o Líder de Ginásio no pódio ao norte para iniciar a batalha oficial pela Insígnia!' },
      ],
      npcs: [...customNpcs, gymGuide],
      portals: [
        { x: 8, y: 13, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
        { x: 9, y: 13, targetZoneId: outdoorZone.id, targetX: returnPos.x, targetY: returnPos.y, label: `Sair → ${outdoorZone.name}` },
      ],
      wildPool: [],
      requiredBadges: 0,
      isInterior: true,
      parentZoneId: outdoorZone.id,
      returnPos,
      palette: {
        ...outdoorZone.palette,
        path: b.accentColor || '#0284c7',
        pathBorder: '#facc15',
        grass: '#0f172a',
        grassAlt: '#1e293b',
      },
    },
    spawnX: 8,
    spawnY: 12,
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

