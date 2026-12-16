import { useGameSettings } from './settings';

/**
 * Idioma da interface (PT/EN). Cobre telas/menus/botões principais.
 * Textos dinâmicos de narração (logs de batalha, diálogos de NPC, PvP server-side)
 * permanecem em PT nesta versão.
 */
export type UiLanguage = 'pt' | 'en';

const STRINGS: Record<string, { pt: string; en: string }> = {
  // ---------- Título ----------
  'title.options': { pt: 'Opções', en: 'Options' },
  'title.subtitle': { pt: 'Kanto até Alola · Gerações 1–7', en: 'Kanto to Alola · Generations 1–7' },
  'title.tagline': { pt: 'Aventura Eevee Lendária', en: 'Legendary Eevee Adventure' },
  'title.pitch': {
    pt: 'Explore toda Kanto até Alola com hordas sazonais de 3 horas, Cassino Rocket em Celadon, Pokédex completa, gráficos 3D animados dinâmicos e PvP multiplayer em tempo real.',
    en: 'Explore all of Kanto to Alola with 3-hour seasonal hordes, the Rocket Game Corner in Celadon, a complete Pokédex, dynamic animated 3D-style graphics and real-time multiplayer PvP.',
  },
  'title.controls.move': { pt: 'Mover', en: 'Move' },
  'title.controls.arrows': { pt: 'Setas', en: 'Arrows' },
  'title.controls.space': { pt: 'Espaço', en: 'Space' },
  'title.controls.interact': { pt: 'Interagir', en: 'Interact' },
  'title.controls.bike': { pt: 'Bike', en: 'Bike' },
  'title.controls.fish': { pt: 'Pescar', en: 'Fish' },
  'title.controls.menu': { pt: 'Menu', en: 'Menu' },
  'title.legal.title': { pt: '⚖️ Aviso — Fan Game sem fins lucrativos', en: '⚖️ Notice — Non-profit Fan Game' },
  'title.legal.1': { pt: 'PokeEevee é um ', en: 'PokeEevee is a ' },
  'title.legal.strong1': { pt: 'fan game gratuito', en: 'free fan game' },
  'title.legal.2': {
    pt: ', feito por fãs e sem qualquer lucro: não vendemos o jogo nem conteúdo dele. Eventuais ',
    en: ', made by fans with no profit at all: we don\'t sell the game or its content. Eventual ',
  },
  'title.legal.strong2': { pt: 'doações são voluntárias', en: 'donations are voluntary' },
  'title.legal.3': {
    pt: ', apenas para ajudar a manter o servidor no ar. Não somos afiliados nem endossados pela Nintendo, Game Freak, Creatures Inc. ou The Pokémon Company. Pokémon e todos os nomes, personagens e conteúdos relacionados são marcas e obras de seus ',
    en: ', only to help keep the server running. We are not affiliated with or endorsed by Nintendo, Game Freak, Creatures Inc. or The Pokémon Company. Pokémon and all related names, characters and content are trademarks and works of their ',
  },
  'title.legal.strong3': {
    pt: 'respectivos donos — todos os direitos pertencem a eles, nenhum direito é reivindicado por nós',
    en: 'respective owners — all rights belong to them, no rights are claimed by us',
  },
  'title.legal.end': { pt: '.', en: '.' },
  'title.account': { pt: 'Conta de Treinador & Progresso Online', en: 'Trainer Account & Online Progress' },
  'title.logout': { pt: 'Sair', en: 'Log out' },
  'title.checking': { pt: 'Verificando sessão...', en: 'Checking session...' },
  'title.connectedAs': { pt: 'Conectado como', en: 'Signed in as' },
  'title.cloudActive': { pt: 'Sessão conectada', en: 'Signed-in session' },
  'title.cloudNote': { pt: 'Save automático na nuvem ativado', en: 'Automatic cloud save on' },
  'title.loadingSave': { pt: 'Carregando sua aventura salva...', en: 'Loading your saved adventure...' },
  'title.saveFound': { pt: 'Jornada Salva Encontrada', en: 'Saved Journey Found' },
  'title.badges': { pt: 'Insígnias', en: 'Badges' },
  'title.gems': { pt: 'Gemas', en: 'Gems' },
  'title.continueAdventure': { pt: 'Continuar Aventura', en: 'Continue Adventure' },
  'title.login': { pt: 'Entrar', en: 'Log in' },
  'title.register': { pt: 'Criar Conta', en: 'Create Account' },
  'title.google': { pt: 'Entrar com Google', en: 'Sign in with Google' },
  'title.email': { pt: 'E-mail', en: 'Email' },
  'title.password': { pt: 'Senha (mín. 6)', en: 'Password (min. 6)' },
  'title.wait': { pt: 'Aguarde...', en: 'Please wait...' },
  'title.submitRegister': { pt: 'Cadastrar & Conectar', en: 'Register & Connect' },
  'title.submitLogin': { pt: 'Entrar na Conta', en: 'Sign In' },
  'title.trainerName': { pt: 'Nome do Treinador', en: 'Trainer Name' },
  'title.rotate': { pt: 'Girar personagem (frente, lado, costas)', en: 'Rotate character (front, side, back)' },
  'title.presets': { pt: 'Estilos Prontos:', en: 'Preset Styles:' },
  'title.randomLook': { pt: 'Surpresa', en: 'Surprise' },
  'title.randomLookTitle': { pt: 'Sortear visual aleatório', en: 'Randomize appearance' },
  'title.hair': { pt: 'Cabelo', en: 'Hair' },
  'title.hat': { pt: 'Chapéu / Cabeça', en: 'Hat / Headwear' },
  'title.jacket': { pt: 'Estilo de Roupa', en: 'Outfit Style' },
  'title.face': { pt: 'Acessório Facial', en: 'Face Accessory' },
  'title.decor': { pt: 'Presilha / Decoração', en: 'Hair Decor' },
  'title.skinColor': { pt: 'Cor da Pele', en: 'Skin Color' },
  'title.hairColor': { pt: 'Cor do Cabelo', en: 'Hair Color' },
  'title.eyeColor': { pt: 'Cor dos Olhos', en: 'Eye Color' },
  'title.hatColor': { pt: 'Cor do Boné', en: 'Cap Color' },
  'title.jacketColor': { pt: 'Cor da Roupa', en: 'Outfit Color' },
  'title.pantsColor': { pt: 'Cor da Calça', en: 'Pants Color' },
  'title.shoeColor': { pt: 'Cor do Sapato', en: 'Shoe Color' },
  'title.backpackColor': { pt: 'Cor da Mochila', en: 'Backpack Color' },
  'title.storyBold': { pt: 'Modo História Imersivo:', en: 'Immersive Story Mode:' },
  'title.story1': { pt: 'Sua jornada começa em ', en: 'Your journey begins in ' },
  'title.story2': {
    pt: '. Visite o Laboratório do Prof. Carvalho para escolher um dos ',
    en: '. Visit Professor Oak\'s Lab to choose one of the ',
  },
  'title.story3': { pt: '4 iniciais de Kanto', en: '4 Kanto starters' },
  'title.story4': {
    pt: ' e ganhe novos iniciais ao alcançar Johto, Hoenn, Sinnoh, Unova, Kalos e Alola!',
    en: ' and earn new starters as you reach Johto, Hoenn, Sinnoh, Unova, Kalos and Alola!',
  },
  'title.checkpointFound': { pt: 'Checkpoint Local Encontrado', en: 'Local Checkpoint Found' },
  'title.continueCheckpoint': { pt: 'Continuar Checkpoint', en: 'Continue Checkpoint' },
  'title.newJourneyPallet': { pt: 'Iniciar Nova Jornada em Pallet Town', en: 'Start New Journey in Pallet Town' },
  'title.startAdventureSave': { pt: 'Começar Aventura & Salvar Progresso', en: 'Start Adventure & Save Progress' },
  'title.googlePlay': { pt: 'Conectar com Google & Jogar Online', en: 'Connect with Google & Play Online' },
  'title.testOffline': { pt: 'Testar Offline (Local)', en: 'Test Offline (Local)' },
  'title.install': { pt: '📲 Instalar no Android', en: '📲 Install on Android' },
  'title.installNote': { pt: 'Instala como app no Android, iPhone e Windows (PWA)', en: 'Installs as an app on Android, iPhone and Windows (PWA)' },
  'title.installTitle': { pt: 'Como instalar o PokeEevee:', en: 'How to install PokeEevee:' },
  'title.installAndroidBody': {
    pt: 'toque em ⋮ → “Instalar app” (ou “Adicionar à tela inicial”).',
    en: 'tap ⋮ → "Install app" (or "Add to Home screen").',
  },
  'title.installIphoneBody': {
    pt: 'Compartilhar → “Adicionar à Tela de Início”.',
    en: 'Share → "Add to Home Screen".',
  },
  'title.installPcBody': { pt: 'ícone de instalação na barra de endereços.', en: 'install icon in the address bar.' },
  'title.installAuto': {
    pt: 'O jogo instala sozinho como app, sem precisar baixar arquivo nenhum.',
    en: 'The game installs itself as an app — no downloads needed.',
  },
  'title.cookiesTitle': { pt: '🍪 Cookies & Privacidade (LGPD)', en: '🍪 Cookies & Privacy' },
  'title.cookiesBody1': {
    pt: 'Usamos cookies e armazenamento local para manter seu login e progresso salvos (essenciais). Cookies de análise só entram ',
    en: 'We use cookies and local storage to keep your login and progress saved (essential). Analytics cookies only run ',
  },
  'title.cookiesStrong': { pt: 'com a sua permissão', en: 'with your permission' },
  'title.cookiesBody2': {
    pt: ', para melhorar o jogo — nada é vendido. Você pode aceitar tudo, ficar só com os essenciais ou personalizar. Dá pra mudar depois em ',
    en: ', to improve the game — nothing is sold. You can accept all, keep only essentials or customize. You can change this later in ',
  },
  'title.cookiesWhere': { pt: '“Cookies / Privacidade”', en: '“Cookies / Privacy”' },
  'title.cookiesBody3': { pt: ' no rodapé.', en: ' in the footer.' },
  'title.cookieEssential': { pt: 'Essenciais', en: 'Essential' },
  'title.cookieEssentialSub': { pt: '— login e progresso salvo', en: '— login and saved progress' },
  'title.cookieAnalytics': { pt: 'Análise', en: 'Analytics' },
  'title.cookieAnalyticsSub': { pt: '— estatísticas anônimas de uso', en: '— anonymous usage stats' },
  'title.cookieMarketing': { pt: 'Marketing', en: 'Marketing' },
  'title.cookieMarketingSub': { pt: '— lembretes e novidades', en: '— reminders and news' },
  'title.cookieOnlyEssential': { pt: 'Somente essenciais', en: 'Essential only' },
  'title.cookieCustomize': { pt: 'Personalizar', en: 'Customize' },
  'title.cookieSaveChoices': { pt: 'Salvar escolhas', en: 'Save choices' },
  'title.cookieAcceptAll': { pt: 'Aceitar tudo', en: 'Accept all' },
  'title.footerBold': { pt: 'Fan game não comercial:', en: 'Non-commercial fan game:' },
  'title.footerLong': {
    pt: 'sem lucro e sem venda de conteúdo — apenas doações voluntárias para o servidor. Pokémon © seus respectivos donos (Nintendo / Game Freak / The Pokémon Company). Projeto de fã, sem afiliação ou endosso oficial; todos os direitos pertencem aos donos originais.',
    en: 'no profit and no content sales — only voluntary donations to keep the server running. Pokémon © their respective owners (Nintendo / Game Freak / The Pokémon Company). A fan project, with no official affiliation or endorsement; all rights belong to the original owners.',
  },
  'title.footerShort': {
    pt: 'sem fins lucrativos — todos os direitos pertencem aos donos originais.',
    en: 'non-profit — all rights belong to the original owners.',
  },
  'title.cookiesLink': { pt: 'Cookies / Privacidade (LGPD)', en: 'Cookies / Privacy' },
  'title.eventEndsIn': { pt: 'termina em', en: 'ends in' },

  // ---------- Dock / HUD do overworld ----------
  'dock.map': { pt: 'Mapa', en: 'Map' },
  'dock.team': { pt: 'Equipe', en: 'Team' },
  'dock.social': { pt: 'Social', en: 'Social' },
  'dock.bag': { pt: 'Inventário', en: 'Bag' },
  'dock.forge': { pt: 'Forja', en: 'Forge' },
  'dock.dex': { pt: 'Dex', en: 'Dex' },
  'dock.events': { pt: 'Eventos', en: 'Events' },
  'dock.profile': { pt: 'Perfil', en: 'Profile' },
  'dock.options': { pt: 'Opções', en: 'Options' },
  'dock.action': { pt: 'Ação', en: 'Action' },
  'dock.collapse': { pt: 'Recolher', en: 'Collapse' },
  'dock.expandControls': { pt: 'Mostrar controles touch', en: 'Show touch controls' },
  'dock.hordes': { pt: 'Hordas 3h', en: '3h Hordes' },
  'dock.hordeHere': { pt: 'Horda Aqui:', en: 'Horde Here:' },
  'dock.hordeTitle': { pt: 'Ver Hordas Ativas (Rotação a cada 3 horas)', en: 'View Active Hordes (3-hour rotation)' },

  // ---------- Batalha (comandos principais) ----------
  'battle.fight': { pt: 'Batalhar', en: 'Fight' },
  'battle.pokemon': { pt: 'Pokémon', en: 'Pokémon' },
  'battle.bag': { pt: 'Mochila', en: 'Bag' },
  'battle.flee': { pt: 'Fugir', en: 'Flee' },
  'battle.blocked': { pt: 'Bloqueado', en: 'Blocked' },
  'battle.log.usedMiss': { pt: '{name} usou {move}, mas errou!', en: '{name} used {move}, but missed!' },
  'battle.log.dealtDamage': { pt: '{name} usou {move}! {dmg} de dano.', en: '{name} used {move}! {dmg} damage.' },
  'battle.log.crit': { pt: ' Crítico!', en: ' Critical hit!' },
  'battle.log.multiHit': { pt: ' Acertou {n} vezes!', en: ' Hit {n} times!' },
  'battle.log.effSuper': { pt: ' Super efetivo!', en: ' Super effective!' },
  'battle.log.effResist': { pt: ' Pouco efetivo.', en: ' Not very effective.' },
  'battle.log.effNone': { pt: ' Sem efeito!', en: ' No effect!' },
  'battle.log.statusParalyze': { pt: '{name} ficou paralisado!', en: '{name} was paralyzed!' },
  'battle.log.statusSleep': { pt: '{name} caiu no sono!', en: '{name} fell asleep!' },
  'battle.log.statusPoison': { pt: '{name} foi envenenado!', en: '{name} was poisoned!' },
  'battle.log.statusToxic': { pt: '{name} foi gravemente envenenado!', en: '{name} was badly poisoned!' },
  'battle.log.statusBurn': { pt: '{name} sofreu queimadura!', en: '{name} was burned!' },
  'battle.log.statusFreeze': { pt: '{name} ficou congelado!', en: '{name} was frozen!' },
  'battle.log.faintChoose': { pt: '{name} desmaiou! Escolha outro Pokémon.', en: '{name} fainted! Choose another Pokémon.' },
  'battle.log.faintNext': { pt: '{name} foi derrotado! Escolha o próximo alvo.', en: '{name} was defeated! Choose the next target.' },
  'battle.log.catchEscape': { pt: 'Quase! {name} escapou da Poké Ball!', en: 'So close! {name} broke free of the Poké Ball!' },
  'battle.log.switchIn': { pt: 'Vai, {name}!', en: 'Go, {name}!' },
  'battle.log.dot': { pt: '{name} sofreu {dmg} de dano por {cause}!', en: '{name} took {dmg} damage from {cause}!' },
  'battle.log.causeBurn': { pt: 'queimadura', en: 'burn' },
  'battle.log.causeToxic': { pt: 'veneno grave', en: 'bad poisoning' },
  'battle.log.causePoison': { pt: 'veneno', en: 'poison' },

  // ---------- Modal de Eventos ----------
  'events.title': { pt: 'Eventos Sazonais & Raids Lendárias', en: 'Seasonal Events & Legendary Raids' },
  'events.subtitle': {
    pt: 'Eventos automáticos por estação nos Centros Pokémon + Chefes Lendários rotativos',
    en: 'Automatic seasonal events at Pokémon Centers + rotating Legendary Bosses',
  },
  'events.claim': { pt: '🎁 Resgatar presente', en: '🎁 Claim gift' },
  'events.claimed': { pt: '✓ Presente resgatado', en: '✓ Gift claimed' },
  'events.travelTo': { pt: 'Viajar para', en: 'Travel to' },
  'events.dexTitle': { pt: 'Pokédex do evento', en: 'Event Pokédex' },
  'events.dexGoalLine': {
    pt: 'meta: capturar {n} espécies p/ despertar o {name}',
    en: 'goal: catch {n} species to awaken {name}',
  },
  'events.dexPlain': { pt: 'meta: {n} espécies', en: 'goal: {n} species' },
  'events.activeNow': { pt: 'Ativo agora', en: 'Active now' },
  'events.endsInDays': { pt: 'termina em {d} dia(s)', en: 'ends in {d} day(s)' },
  'events.noActive': {
    pt: 'Nenhum evento sazonal ativo agora — o Anunciante dos Centros Pokémon avisa na hora que o próximo começar!',
    en: 'No seasonal event is active right now — the announcer at Pokémon Centers will let you know when the next one starts!',
  },
  'events.calendar': { pt: 'Calendário de eventos', en: 'Event calendar' },
  'events.inDays': { pt: 'em {d} dia(s)', en: 'in {d} day(s)' },
  'events.opensSoon': {
    pt: 'A região de caça deste evento abre em breve!',
    en: 'This event\'s hunting region opens soon!',
  },
  'events.raids': { pt: 'Raids Lendárias rotativas', en: 'Rotating Legendary Raids' },
  'events.fightBoss': { pt: 'Enfrentar Boss Lendário', en: 'Fight Legendary Boss' },
  'events.reward': { pt: 'Recompensa:', en: 'Reward:' },
  'events.captured': { pt: '✓ Capturado', en: '✓ Caught' },
  'events.speciesProgress': { pt: '{n}/{goal} espécies da caça', en: '{n}/{goal} species caught' },
  'events.requiresFirst': {
    pt: 'Requer {name} primeiro (cadeia de quests)',
    en: 'Requires {name} first (quest chain)',
  },

  // ---------- Arena PvP ----------
  'pvp.subtitle': {
    pt: 'Batalhas 1v1 com Pokepaste & Times de Fábrica · Ranqueadas · Casuais · Master AI · Torneios de Jogadores',
    en: '1v1 battles with Pokepaste & Factory Teams · Ranked · Casual · Master AI · Player Tournaments',
  },
  'pvp.rankedQueue': { pt: 'Fila Ranqueada', en: 'Ranked Queue' },
  'pvp.masterAi': { pt: 'Duelo 1v1 vs Master AI', en: '1v1 vs Master AI' },
  'pvp.createTournament': { pt: 'Criar Torneio', en: 'Create Tournament' },
  'pvp.challengeRanked': { pt: 'Ranqueado (ELO)', en: 'Ranked (ELO)' },
  'pvp.challengeCasual': { pt: 'Casual (Sem ELO)', en: 'Casual (No ELO)' },
  'pvp.noPlayers': {
    pt: 'Nenhum outro treinador conectado agora. Use o Duelo vs Master AI ou convide amigos!',
    en: 'No other trainer online right now. Use the Master AI duel or invite friends!',
  },
  'pvp.rankedWord': { pt: 'Ranqueada', en: 'Ranked' },
  'pvp.casualWord': { pt: 'Casual', en: 'Casual' },
  'pvp.queueWord': { pt: 'Fila', en: 'Queue' },
  'pvp.eloWord': { pt: 'ELO', en: 'ELO' },
  'pvp.title': { pt: 'Central Competitiva PvP (Separada da História)', en: 'Competitive PvP Center (Separate from Story)' },
  'pvp.casualFriends': { pt: 'Batalha Casual com Amigos (Sem ELO)', en: 'Casual Battle with Friends (No ELO)' },
  'pvp.formatWord': { pt: 'Formato:', en: 'Format:' },
  'pvp.reconnecting': { pt: 'Reconectando...', en: 'Reconnecting...' },

  // ---------- Opções ----------
  'options.uiLanguage': { pt: 'Idioma da interface', en: 'Interface language' },
};

export function translate(key: string, lang: UiLanguage, params?: Record<string, string | number>): string {
  const entry = STRINGS[key];
  let text = entry ? (lang === 'en' ? entry.en : entry.pt) : key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.split(`{${k}}`).join(String(v));
    }
  }
  return text;
}

export function useUiLanguage(): UiLanguage {
  const settings = useGameSettings();
  return settings.uiLanguage === 'en' ? 'en' : 'pt';
}

export function useTranslate(): (key: string, params?: Record<string, string | number>) => string {
  const lang = useUiLanguage();
  return (key, params) => translate(key, lang, params);
}

/** Nomes dos eventos sazonais nas duas línguas (fallback = nome PT do dado). */
const EVENT_NAMES_EN: Record<string, string> = {
  christmas: 'Christmas Event',
  halloween: 'Halloween Event',
  easter: 'Easter Event',
  valentines: 'Valentine\'s Event',
  summer: 'Summer Event',
};

export function seasonalEventName(id: string, fallback: string, lang: UiLanguage): string {
  if (lang !== 'en') return fallback;
  return EVENT_NAMES_EN[id] || fallback;
}

/** Rótulos em inglês de opções de personalização (valor -> EN), fallback = label atual. */
const OPTION_LABELS_EN: Record<string, string> = {
  classic: 'Classic Cap',
  visor: 'Sport Visor',
  alola: 'Tropical Cap',
  beanie: 'Pom-Pom Beanie',
  bandana: 'Ninja Bandana',
  fedora: 'Explorer Hat',
  beret: 'Kalos Beret',
  cat_cap: 'Kitty Cap',
  headphones: 'Gaming Headphones',
  straw_hat: 'Straw Hat',
  helmet: 'Cycling Helmet',
  crown: 'Royal Crown',
  none: 'None',
  spiky: 'Spiky Anime',
  short: 'Modern Short',
  long: 'Long Loose',
  ponytail: 'Ponytail',
  twin_tails: 'Twin Tails',
  bob: 'Bob Cut',
  braids: 'Double Braids',
  buns: 'Double Buns',
  side_ponytail: 'High Side Ponytail',
  wavy: 'Long Wavy',
  mohawk: 'Radical Mohawk',
  curly: 'Voluminous Curly',
  sport: 'Sport Jacket',
  hoodie: 'Hoodie',
  coat: 'Explorer Coat',
  vest: 'Trainer Vest',
  kimono: 'Johto Kimono',
  denim: 'Denim Jacket',
  sailor: 'Sailor Uniform',
  glasses: 'Glasses',
  sunglasses: 'Sunglasses',
  goggles: 'Adventure Goggles',
  scarf: 'Hero Scarf',
  bandaid: 'Face Bandaid',
  star: 'Star Clip',
  pokeball: 'Poké Ball Clip',
  flower: 'Flower Clip',
  bow: 'Bow',
};

export function optionLabel(value: string, fallback: string, lang: UiLanguage): string {
  if (lang !== 'en') return fallback;
  return OPTION_LABELS_EN[value] || fallback;
}
