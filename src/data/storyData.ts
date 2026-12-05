import type { RegionId } from '../types/game.ts';

export interface StorySlide {
  speaker: string;
  badge?: string;
  text: string;
}

export interface RegionStoryChapter {
  region: RegionId;
  title: string;
  subtitle: string;
  slides: StorySlide[];
}

export interface RegionalStarterOffer {
  region: RegionId;
  professorId: string;
  professorName: string;
  title: string;
  subtitle: string;
  starterIds: number[];
}

export const REGIONAL_STARTER_OFFERS: Record<RegionId, RegionalStarterOffer> = {
  kanto: {
    region: 'kanto',
    professorId: 'kanto_oak',
    professorName: 'Prof. Carvalho',
    title: 'Escolha seu Primeiro Pokémon de Kanto',
    subtitle: 'Laboratório de Pallet Town · 4 Parceiros Iniciais (Nv. 5)',
    starterIds: [1, 4, 7, 25],
  },
  johto: {
    region: 'johto',
    professorId: 'johto_elm',
    professorName: 'Prof. Elm',
    title: 'Iniciais da Região de Johto',
    subtitle: 'Pesquisa de New Bark & Cherrygrove · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [152, 155, 158],
  },
  hoenn: {
    region: 'hoenn',
    professorId: 'hoenn_birch',
    professorName: 'Prof. Birch',
    title: 'Iniciais da Região de Hoenn',
    subtitle: 'Expedição de Campo em Petalburg · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [252, 255, 258],
  },
  sinnoh: {
    region: 'sinnoh',
    professorId: 'sinnoh_rowan',
    professorName: 'Prof. Rowan',
    title: 'Iniciais da Região de Sinnoh',
    subtitle: 'Pesquisa Evolutiva do Lago Valor · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [387, 390, 393],
  },
  unova: {
    region: 'unova',
    professorId: 'unova_juniper',
    professorName: 'Prof. Juniper',
    title: 'Iniciais da Região de Unova',
    subtitle: 'Rota 4 & Deserto Resort · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [495, 498, 501],
  },
  kalos: {
    region: 'kalos',
    professorId: 'kalos_sycamore',
    professorName: 'Prof. Sycamore',
    title: 'Iniciais da Região de Kalos',
    subtitle: 'Estudo da Mega Evolução · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [650, 653, 656],
  },
  alola: {
    region: 'alola',
    professorId: 'alola_kukui_prof',
    professorName: 'Prof. Kukui',
    title: 'Iniciais da Região de Alola',
    subtitle: 'Praia Melemele · Escolha 1 de 3 Iniciais (Nv. 5)',
    starterIds: [722, 725, 728],
  },
};

export const REGION_STORY_CHAPTERS: Record<RegionId, RegionStoryChapter> = {
  kanto: {
    region: 'kanto',
    title: 'Capítulo I — Despertar em Pallet Town',
    subtitle: 'O Início da Jornada (Kanto · Gen 1)',
    slides: [
      {
        speaker: 'Prof. Carvalho',
        badge: 'Pesquisador de Kanto',
        text: 'Olá! Seja muito bem-vindo ao vasto mundo dos Pokémon! Meu nome é Carvalho — todos me chamam de Professor Pokémon.',
      },
      {
        speaker: 'Prof. Carvalho',
        badge: 'Lore do Mundo',
        text: 'Este mundo é habitado por criaturas fascinantes de Kanto até Alola. Treinadores batalham lado a lado, coletam insígnias de ginásio e registram todas as 809 espécies na Pokédex.',
      },
      {
        speaker: 'Prof. Carvalho',
        badge: 'Perigo na Grama Alta',
        text: 'Antes de explorar as rotas ao norte, jamais entre na grama alta sozinho! Entre no meu Laboratório aqui em Pallet Town (prédio dourado à direita) e fale comigo para escolher um dos 4 iniciais de Kanto!',
      },
      {
        speaker: 'Prof. Carvalho',
        badge: 'Maestria do Treinador',
        text: 'Ao longo da aventura, evolua seus níveis de Pesca [F], Mineração [E] e Caça para desbloquear águas profundas, pedras raras de evolução e o bônus Gold Rush a cada 12 horas!',
      },
      {
        speaker: 'Equipe Rocket',
        badge: 'Rivalidade',
        text: 'No Laboratório Silph, a Equipe Rocket planeja roubar o escudo de proteção dos Pokémon. O Professor Carvalho precisa da ajuda de um treinador jovem!',
      },
      {
        speaker: 'Prof. Carvalho',
        badge: 'História',
        text: 'Depois da batalha contra a Equipe Rocket, sinta-se à vontade para desafiar as Ginásias de Kanto e reunir as oito insígnias para enfrentar a Liga.',
      },
      {
        speaker: 'Você',
        badge: 'Conquista',
        text: 'Com o escudo protegido e a Equipe Rocket derrotada, o caminho para a região mais forte do mundo está aberto. As Ginásias de Kanto aguardam!',
      },
    ],
  },
  johto: {
    region: 'johto',
    title: 'Capítulo II — As Torres Douradas de Johto',
    subtitle: 'Nova Região Desbloqueada (Gen 2)',
    slides: [
      {
        speaker: 'Prof. Elm',
        badge: 'Pesquisador de Johto',
        text: 'Parabéns por conquistar o Planalto Índigo em Kanto! Bem-vindo à terra histórica de Johto e às colinas da Rota 29.',
      },
      {
        speaker: 'Prof. Elm',
        badge: 'Presente Regional',
        text: 'Estou aqui mesmo na entrada da Rota 29 com três parceiros raros de Johto: Chikorita, Cyndaquil e Totodile. Venha falar comigo para escolher mais um inicial para a sua jornada!',
      },
    ],
  },
  hoenn: {
    region: 'hoenn',
    title: 'Capítulo III — Mares e Vulcões de Hoenn',
    subtitle: 'Nova Região Desbloqueada (Gen 3)',
    slides: [
      {
        speaker: 'Prof. Birch',
        badge: 'Pesquisador de Hoenn',
        text: 'Alô, campeão! A energia tropical da Rota 104 de Hoenn vibra com Pokémon selvagens e hordas poderosas.',
      },
      {
        speaker: 'Prof. Birch',
        badge: 'Presente Regional',
        text: 'Trouxe comigo na minha mochila Treecko, Torchic e Mudkip! Fale comigo na entrada da rota para escolher seu novo parceiro de Hoenn.',
      },
    ],
  },
  sinnoh: {
    region: 'sinnoh',
    title: 'Capítulo IV — Os Picos Cristalinos de Sinnoh',
    subtitle: 'Nova Região Desbloqueada (Gen 4)',
    slides: [
      {
        speaker: 'Prof. Rowan',
        badge: 'Pesquisador de Sinnoh',
        text: 'Hum. Então você chegou às terras nevadas de Sinnoh e ao sopé do Monte Coronet.',
      },
      {
        speaker: 'Prof. Rowan',
        badge: 'Presente Regional',
        text: 'Minere os cristais da montanha para obter Star Pieces e pedras raras. Fale comigo aqui na Rota 209 para escolher entre Turtwig, Chimchar e Piplup.',
      },
    ],
  },
  unova: {
    region: 'unova',
    title: 'Capítulo V — Dunas e Dragões de Unova',
    subtitle: 'Nova Região Desbloqueada (Gen 5)',
    slides: [
      {
        speaker: 'Prof. Juniper',
        badge: 'Pesquisadora de Unova',
        text: 'Bem-vindo a Unova! Nas dunas do Deserto Resort e no Estádio de Nimbasa, treinadores lendários testam cada estratégia.',
      },
      {
        speaker: 'Prof. Juniper',
        badge: 'Presente Regional',
        text: 'Separei Snivy, Tepig e Oshawott para você! Converse comigo aqui na Rota 4 para receber o seu inicial de Unova.',
      },
    ],
  },
  kalos: {
    region: 'kalos',
    title: 'Capítulo VI — A Luz da Mega Evolução em Kalos',
    subtitle: 'Nova Região Desbloqueada (Gen 6)',
    slides: [
      {
        speaker: 'Prof. Sycamore',
        badge: 'Pesquisador de Kalos',
        text: 'Très bien! Bem-vindo aos jardins de Kalos, onde o elo entre treinador e Pokémon desperta a Mega Evolução!',
      },
      {
        speaker: 'Prof. Sycamore',
        badge: 'Presente Regional',
        text: 'Venha conversar comigo aqui na Rota 5 para escolher entre Chespin, Fennekin e Froakie e continuar rumo a Lumiose!',
      },
    ],
  },
  alola: {
    region: 'alola',
    title: 'Capítulo VII — O Arquipélago Solar de Alola',
    subtitle: 'Reta Final das 7 Regiões (Gen 7)',
    slides: [
      {
        speaker: 'Prof. Kukui',
        badge: 'Pesquisador de Alola',
        text: 'Alola, primo! Você chegou às praias de Melemele, o estágio final antes do desafio supremo no Monte Lanakila!',
      },
      {
        speaker: 'Prof. Kukui',
        badge: 'Presente Regional',
        text: 'Fale comigo aqui na entrada de Melemele para escolher Rowlet, Litten ou Popplio antes de enfrentar a Liga Mundial de Alola!',
      },
    ],
  },
};
