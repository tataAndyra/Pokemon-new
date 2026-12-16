import type { ElementType, Move } from '../types/game.ts';

export const ALL_MOVES: Record<string, Move> = {
  // === MOVES INICIAIS (Lv. 1–12) ===
  tackle: { id: 'tackle', name: 'Tackle', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 35, maxPp: 35, description: 'Investida física padrão.' },
  scratch: { id: 'scratch', name: 'Scratch', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 35, maxPp: 35, description: 'Arranhão rápido com garras afiadas.' },
  cut: { id: 'cut', name: 'Cut', type: 'Normal', category: 'physical', power: 50, accuracy: 95, pp: 30, maxPp: 30, description: 'Corta o alvo com lâminas ou garras. (HM01)' },
  strength: { id: 'strength', name: 'Strength', type: 'Normal', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, description: 'Golpeia o alvo com força bruta. (HM04)' },
  pound: { id: 'pound', name: 'Pound', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 35, maxPp: 35, description: 'Golpe físico direto com patas ou cauda.' },
  growl: { id: 'growl', name: 'Growl', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 40, maxPp: 40, effect: 'drop_atk', description: 'Rosnado intimidador que reduz o Ataque do oponente.' },
  defensecurl: { id: 'defensecurl', name: 'Defense Curl', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 40, maxPp: 40, effect: 'buff_def', description: 'Enrola o corpo para aumentar a Defesa.' },
  agility: { id: 'agility', name: 'Agility', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 30, maxPp: 30, effect: 'buff_spe', description: 'Relaxa o corpo e aumenta muito a Velocidade.' },
  quickattack: { id: 'quickattack', name: 'Quick Attack', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 30, maxPp: 30, priority: 1, description: 'Ataca primeiro com alta velocidade.' },
  ember: { id: 'ember', name: 'Ember', type: 'Fire', category: 'special', power: 40, accuracy: 100, pp: 25, maxPp: 25, effect: 'burn', description: 'Chamas leves. Pode queimar.' },
  watergun: { id: 'watergun', name: 'Water Gun', type: 'Water', category: 'special', power: 40, accuracy: 100, pp: 25, maxPp: 25, description: 'Disparo de água sob pressão.' },
  vinewhip: { id: 'vinewhip', name: 'Vine Whip', type: 'Grass', category: 'physical', power: 45, accuracy: 100, pp: 25, maxPp: 25, description: 'Golpe com vinhas afiadas.' },
  absorb: { id: 'absorb', name: 'Absorb', type: 'Grass', category: 'special', power: 20, accuracy: 100, pp: 25, maxPp: 25, effect: 'drain', description: 'Golpe drenante de energia vegetal.' },
  thundershock: { id: 'thundershock', name: 'Thunder Shock', type: 'Electric', category: 'special', power: 40, accuracy: 100, pp: 30, maxPp: 30, effect: 'paralyze', description: 'Choque elétrico. Pode paralisar.' },
  thunderwave: { id: 'thunderwave', name: 'Thunder Wave', type: 'Electric', category: 'status', power: 0, accuracy: 90, pp: 20, maxPp: 20, effect: 'paralyze', description: 'Descarga fraca que paralisa o oponente.' },
  attract: { id: 'attract', name: 'Attract', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'attract', description: 'O alvo fica apaixonado e pode não atacar (falha contra mesmo gênero ou sem gênero).' },
  peck: { id: 'peck', name: 'Peck', type: 'Flying', category: 'physical', power: 35, accuracy: 100, pp: 35, maxPp: 35, description: 'Bicada veloz contra o alvo.' },
  gust: { id: 'gust', name: 'Gust', type: 'Flying', category: 'special', power: 40, accuracy: 100, pp: 35, maxPp: 35, description: 'Rajada de vento criada pelas asas.' },
  poisonsting: { id: 'poisonsting', name: 'Poison Sting', type: 'Poison', category: 'physical', power: 15, accuracy: 100, pp: 35, maxPp: 35, effect: 'poison', description: 'Ferrão venenoso que pode envenenar.' },
  mudslap: { id: 'mudslap', name: 'Mud-Slap', type: 'Ground', category: 'special', power: 20, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_acc', description: 'Arremessa lama no rosto do oponente (precisão -1).' },
  rockthrow: { id: 'rockthrow', name: 'Rock Throw', type: 'Rock', category: 'physical', power: 50, accuracy: 90, pp: 15, maxPp: 15, makesContact: false, description: 'Lança uma rocha sólida no inimigo.' },
  bugbite: { id: 'bugbite', name: 'Bug Bite', type: 'Bug', category: 'physical', power: 60, accuracy: 100, pp: 20, maxPp: 20, description: 'Mordida rápida de inseto.' },
  lick: { id: 'lick', name: 'Lick', type: 'Ghost', category: 'physical', power: 30, accuracy: 100, pp: 30, maxPp: 30, effect: 'paralyze', description: 'Lambida espectral. Pode paralisar.' },
  powdersnow: { id: 'powdersnow', name: 'Powder Snow', type: 'Ice', category: 'special', power: 40, accuracy: 100, pp: 25, maxPp: 25, effect: 'freeze', description: 'Neve gelada que pode congelar.' },
  confusion: { id: 'confusion', name: 'Confusion', type: 'Psychic', category: 'special', power: 50, accuracy: 100, pp: 25, maxPp: 25, effect: 'confusion', description: 'Onda mental leve. Pode confundir.' },
  karatechop: { id: 'karatechop', name: 'Karate Chop', type: 'Fighting', category: 'physical', power: 50, accuracy: 100, pp: 25, maxPp: 25, highCrit: true, description: 'Golpe marcial preciso com alto crítico.' },
  metalclaw: { id: 'metalclaw', name: 'Metal Claw', type: 'Steel', category: 'physical', power: 50, accuracy: 95, pp: 35, maxPp: 35, effect: 'buff_atk_chance', description: 'Corte metálico que pode elevar o Ataque.' },
  fairywind: { id: 'fairywind', name: 'Fairy Wind', type: 'Fairy', category: 'special', power: 40, accuracy: 100, pp: 30, maxPp: 30, description: 'Brisa encantada de fadas.' },
  bite: { id: 'bite', name: 'Bite', type: 'Dark', category: 'physical', power: 60, accuracy: 100, pp: 25, maxPp: 25, effect: 'flinch', description: 'Mordida feroz com presas afiadas. Pode causar flinch.' },
  dragonbreath: { id: 'dragonbreath', name: 'Dragon Breath', type: 'Dragon', category: 'special', power: 60, accuracy: 100, pp: 20, maxPp: 20, effect: 'paralyze', description: 'Sopro dracônico que pode paralisar.' },

  // === MOVES INTERMEDIÁRIOS & AVANÇADOS (Lv. 13+) ===
  razorleaf: { id: 'razorleaf', name: 'Razor Leaf', type: 'Grass', category: 'physical', power: 55, accuracy: 95, pp: 25, maxPp: 25, highCrit: true, makesContact: false, description: 'Lança folhas afiadas com alto crítico.' },
  bubblebeam: { id: 'bubblebeam', name: 'Bubble Beam', type: 'Water', category: 'special', power: 65, accuracy: 100, pp: 20, maxPp: 20, description: 'Rajada pressurizada de bolhas.' },
  flamewheel: { id: 'flamewheel', name: 'Flame Wheel', type: 'Fire', category: 'physical', power: 60, accuracy: 100, pp: 25, maxPp: 25, effect: 'burn', description: 'Giro flamejante rápido.' },
  spark: { id: 'spark', name: 'Spark', type: 'Electric', category: 'physical', power: 65, accuracy: 100, pp: 20, maxPp: 20, effect: 'paralyze', description: 'Investida eletrificada.' },
  hypnosis: { id: 'hypnosis', name: 'Hypnosis', type: 'Psychic', category: 'status', power: 0, accuracy: 60, pp: 20, maxPp: 20, effect: 'sleep', description: 'Induz o alvo a dormir profundamente.' },
  toxic: { id: 'toxic', name: 'Toxic', type: 'Poison', category: 'status', power: 0, accuracy: 90, pp: 10, maxPp: 10, effect: 'toxic', description: 'Envenena gravemente o adversário.' },
  willowisp: { id: 'willowisp', name: 'Will-O-Wisp', type: 'Fire', category: 'status', power: 0, accuracy: 85, pp: 15, maxPp: 15, effect: 'burn', description: 'Fogo fátuo que queima o alvo.' },
  bodyslam: { id: 'bodyslam', name: 'Body Slam', type: 'Normal', category: 'physical', power: 85, accuracy: 100, pp: 15, maxPp: 15, effect: 'paralyze', description: 'Pode paralisar o alvo.' },
  flamethrower: { id: 'flamethrower', name: 'Flamethrower', type: 'Fire', category: 'special', power: 90, accuracy: 100, pp: 15, maxPp: 15, effect: 'burn', description: 'Jato intenso de fogo.' },
  flareblitz: { id: 'flareblitz', name: 'Flare Blitz', type: 'Fire', category: 'physical', power: 120, accuracy: 100, pp: 15, maxPp: 15, effect: 'recoil', description: 'Investida flamejante devastadora com recuo.' },
  surf: { id: 'surf', name: 'Surf', type: 'Water', category: 'special', power: 90, accuracy: 100, pp: 15, maxPp: 15, isSpread: true, description: 'Onda gigante que atinge todos os oponentes.' },
  hydropump: { id: 'hydropump', name: 'Hydro Pump', type: 'Water', category: 'special', power: 110, accuracy: 80, pp: 5, maxPp: 5, description: 'Canhão de água de altíssima potência.' },
  energyball: { id: 'energyball', name: 'Energy Ball', type: 'Grass', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_spd', description: 'Esfera de energia natural. Pode reduzir Sp. Def.' },
  leafblade: { id: 'leafblade', name: 'Leaf Blade', type: 'Grass', category: 'physical', power: 90, accuracy: 100, pp: 15, maxPp: 15, highCrit: true, description: 'Lâmina cortante de alta taxa crítica.' },
  thunderbolt: { id: 'thunderbolt', name: 'Thunderbolt', type: 'Electric', category: 'special', power: 90, accuracy: 100, pp: 15, maxPp: 15, effect: 'paralyze', description: 'Descarga elétrica potente.' },
  icebeam: { id: 'icebeam', name: 'Ice Beam', type: 'Ice', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'freeze', description: 'Raio congelante. Pode congelar.' },
  closecombat: { id: 'closecombat', name: 'Close Combat', type: 'Fighting', category: 'physical', power: 120, accuracy: 100, pp: 5, maxPp: 5, effect: 'drop_self_def_spd', description: 'Sequência brutal que reduz Def e SpD do usuário.' },
  aurasphere: { id: 'aurasphere', name: 'Aura Sphere', type: 'Fighting', category: 'special', power: 80, accuracy: 100, pp: 20, maxPp: 20, description: 'Esfera de aura infalível.' },
  sludgebomb: { id: 'sludgebomb', name: 'Sludge Bomb', type: 'Poison', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'poison', isSpread: true, description: 'Explosão tóxica que atinge toda a horda.' },
  earthquake: { id: 'earthquake', name: 'Earthquake', type: 'Ground', category: 'physical', power: 100, accuracy: 100, pp: 10, maxPp: 10, isSpread: true, makesContact: false, description: 'Terremoto massivo que atinge todos os alvos.' },
  airslash: { id: 'airslash', name: 'Air Slash', type: 'Flying', category: 'special', power: 75, accuracy: 95, pp: 15, maxPp: 15, effect: 'flinch', description: 'Lâmina de vento cortante. Pode causar flinch.' },
  bravebird: { id: 'bravebird', name: 'Brave Bird', type: 'Flying', category: 'physical', power: 120, accuracy: 100, pp: 15, maxPp: 15, effect: 'recoil', description: 'Mergulho aéreo veloz com recuo.' },
  psychic: { id: 'psychic', name: 'Psychic', type: 'Psychic', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_spd', description: 'Onda telecinética poderosa. Pode reduzir Sp. Def.' },
  psystrike: { id: 'psystrike', name: 'Psystrike', type: 'Psychic', category: 'special', power: 100, accuracy: 100, pp: 10, maxPp: 10, description: 'Onda psíquica lendária de Mewtwo.' },
  bugbuzz: { id: 'bugbuzz', name: 'Bug Buzz', type: 'Bug', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_spd', description: 'Onda sonora destrutiva. Pode reduzir Sp. Def.' },
  rockslide: { id: 'rockslide', name: 'Rock Slide', type: 'Rock', category: 'physical', power: 75, accuracy: 90, pp: 10, maxPp: 10, effect: 'flinch', isSpread: true, makesContact: false, description: 'Avalanche de pedras. Pode causar flinch.' },
  rocktomb: { id: 'rocktomb', name: 'Rock Tomb', type: 'Rock', category: 'physical', power: 60, accuracy: 95, pp: 15, maxPp: 15, effect: 'drop_spe', description: 'Lança pedras que prendem o alvo. Reduz a Velocidade.' },
  stoneedge: { id: 'stoneedge', name: 'Stone Edge', type: 'Rock', category: 'physical', power: 100, accuracy: 80, pp: 5, maxPp: 5, highCrit: true, makesContact: false, description: 'Lanças afiadas de rocha com alto crítico.' },
  shadowball: { id: 'shadowball', name: 'Shadow Ball', type: 'Ghost', category: 'special', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_spd', description: 'Esfera espectral sombria. Pode reduzir Sp. Def.' },
  shadowclaw: { id: 'shadowclaw', name: 'Shadow Claw', type: 'Ghost', category: 'physical', power: 70, accuracy: 100, pp: 15, maxPp: 15, highCrit: true, description: 'Garra feita de sombras com alto crítico.' },
  dragonclaw: { id: 'dragonclaw', name: 'Dragon Claw', type: 'Dragon', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, description: 'Garras dracônicas afiadas.' },
  dracometeor: { id: 'dracometeor', name: 'Draco Meteor', type: 'Dragon', category: 'special', power: 130, accuracy: 90, pp: 5, maxPp: 5, effect: 'drop_self_spa', description: 'Chuva de meteoros que reduz SpA em -2.' },
  dragonascent: { id: 'dragonascent', name: 'Dragon Ascent', type: 'Flying', category: 'physical', power: 120, accuracy: 100, pp: 5, maxPp: 5, description: 'Técnica suprema de Rayquaza, sem penalidade de status.' },
  darkpulse: { id: 'darkpulse', name: 'Dark Pulse', type: 'Dark', category: 'special', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'flinch', description: 'Pulso de energia maligna.' },
  crunch: { id: 'crunch', name: 'Crunch', type: 'Dark', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_def', description: 'Mordida poderosa com presas sombrias. Pode reduzir Def.' },
  ironhead: { id: 'ironhead', name: 'Iron Head', type: 'Steel', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'flinch', description: 'Cabeçada metálica pesada. Pode causar flinch.' },
  flashcannon: { id: 'flashcannon', name: 'Flash Cannon', type: 'Steel', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_spd', description: 'Feixe concentrado de energia metálica. Pode reduzir Sp. Def.' },
  flash: { id: 'flash', name: 'Flash', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'drop_acc', description: 'Luz intensa que reduz a precisão do alvo. (HM05)' },
  moonblast: { id: 'moonblast', name: 'Moonblast', type: 'Fairy', category: 'special', power: 95, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_spa', description: 'Poder lunar feérico. Pode reduzir Sp. Atk.' },
  playrough: { id: 'playrough', name: 'Play Rough', type: 'Fairy', category: 'physical', power: 90, accuracy: 90, pp: 10, maxPp: 10, description: 'Ataque físico feérico intenso.' },
  recover: { id: 'recover', name: 'Recover', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'heal', description: 'Restaura 50% do HP máximo.' },
  swordsdance: { id: 'swordsdance', name: 'Swords Dance', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_atk', description: 'Aumenta muito o Ataque.' },

  // === MOVES COMPETITIVOS EXTRAS ===
  uturn: { id: 'uturn', name: 'U-turn', type: 'Bug', category: 'physical', power: 70, accuracy: 100, pp: 20, maxPp: 20, effect: 'pivot', description: 'Ataca e recua para trocar de Pokémon.' },
  voltswitch: { id: 'voltswitch', name: 'Volt Switch', type: 'Electric', category: 'special', power: 70, accuracy: 100, pp: 20, maxPp: 20, effect: 'pivot', description: 'Descarga elétrica que permite trocar de Pokémon.' },
  partingshot: { id: 'partingshot', name: 'Parting Shot', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'pivot', description: 'Reduz Atk/SpA do alvo e troca de Pokémon.' },
  knockoff: { id: 'knockoff', name: 'Knock Off', type: 'Dark', category: 'physical', power: 65, accuracy: 100, pp: 20, maxPp: 20, effect: 'knock_off', description: 'Golpe 1.5x mais forte se o alvo tiver item e o remove.' },
  suckerpunch: { id: 'suckerpunch', name: 'Sucker Punch', type: 'Dark', category: 'physical', power: 70, accuracy: 100, pp: 5, maxPp: 5, priority: 1, description: 'Ataque sombrio com prioridade +1.' },
  bulletpunch: { id: 'bulletpunch', name: 'Bullet Punch', type: 'Steel', category: 'physical', power: 40, accuracy: 100, pp: 30, maxPp: 30, priority: 1, description: 'Soco metálico com prioridade +1.' },
  extremespeed: { id: 'extremespeed', name: 'Extreme Speed', type: 'Normal', category: 'physical', power: 80, accuracy: 100, pp: 5, maxPp: 5, priority: 2, description: 'Investida extrema com prioridade +2.' },
  machpunch: { id: 'machpunch', name: 'Mach Punch', type: 'Fighting', category: 'physical', power: 40, accuracy: 100, pp: 30, maxPp: 30, priority: 1, description: 'Soco veloz com prioridade +1.' },
  iceshard: { id: 'iceshard', name: 'Ice Shard', type: 'Ice', category: 'physical', power: 40, accuracy: 100, pp: 30, maxPp: 30, priority: 1, makesContact: false, description: 'Estilhaço de gelo com prioridade +1.' },
  aquajet: { id: 'aquajet', name: 'Aqua Jet', type: 'Water', category: 'physical', power: 40, accuracy: 100, pp: 20, maxPp: 20, priority: 1, description: 'Investida aquática com prioridade +1.' },
  shadowsneak: { id: 'shadowsneak', name: 'Shadow Sneak', type: 'Ghost', category: 'physical', power: 40, accuracy: 100, pp: 30, maxPp: 30, priority: 1, description: 'Ataque das sombras com prioridade +1.' },
  fakeout: { id: 'fakeout', name: 'Fake Out', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 10, maxPp: 10, priority: 3, effect: 'flinch', description: 'Prioridade +3 e flinch garantido no 1º turno.' },
  roost: { id: 'roost', name: 'Roost', type: 'Flying', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'heal', description: 'Pousa e restaura 50% do HP máximo.' },
  synthesis: { id: 'synthesis', name: 'Synthesis', type: 'Grass', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'heal', description: 'Restaura 50% do HP com energia solar.' },
  leechseed: { id: 'leechseed', name: 'Leech Seed', type: 'Grass', category: 'status', power: 0, accuracy: 90, pp: 10, maxPp: 10, effect: 'leech_seed', description: 'Semeia o alvo e drena 1/8 do HP máximo por turno para o usuário. Tipo Planta é imune.' },
  softboiled: { id: 'softboiled', name: 'Soft-Boiled', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'heal', description: 'Restaura 50% do HP máximo.' },
  slackoff: { id: 'slackoff', name: 'Slack Off', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'heal', description: 'Restaura 50% do HP máximo.' },
  moonlight: { id: 'moonlight', name: 'Moonlight', type: 'Fairy', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'heal', description: 'Restaura 50% do HP máximo.' },
  morningsun: { id: 'morningsun', name: 'Morning Sun', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'heal', description: 'Restaura 50% do HP máximo.' },
  dragondance: { id: 'dragondance', name: 'Dragon Dance', type: 'Dragon', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_dd', description: 'Aumenta +1 Ataque e +1 Velocidade.' },
  calmmind: { id: 'calmmind', name: 'Calm Mind', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_cm', description: 'Eleva +1 Sp. Atk e +1 Sp. Def.' },
  nastyplot: { id: 'nastyplot', name: 'Nasty Plot', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_nasty', description: 'Eleva +2 Sp. Atk.' },
  quiverdance: { id: 'quiverdance', name: 'Quiver Dance', type: 'Bug', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_qd', description: 'Eleva +1 Sp. Atk, +1 Sp. Def e +1 Velocidade.' },
  shellsmash: { id: 'shellsmash', name: 'Shell Smash', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'buff_smash', description: 'Reduz Def/SpD em -1, mas eleva Atk/SpA/Spe em +2.' },
  geomancy: { id: 'geomancy', name: 'Geomancy', type: 'Fairy', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'buff_geomancy', description: 'Carrega no 1º turno e eleva +2 SpA/SpD/Spe no 2º (1 turno com Power Herb).' },
  bulkup: { id: 'bulkup', name: 'Bulk Up', type: 'Fighting', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'buff_bulk', description: 'Eleva +1 Ataque e +1 Defesa.' },
  focusblast: { id: 'focusblast', name: 'Focus Blast', type: 'Fighting', category: 'special', power: 120, accuracy: 70, pp: 5, maxPp: 5, effect: 'drop_spd', description: 'Esfera lutadora de altíssimo impacto. Pode reduzir Sp. Def.' },
  solarbeam: { id: 'solarbeam', name: 'Solar Beam', type: 'Grass', category: 'special', power: 120, accuracy: 100, pp: 10, maxPp: 10, description: 'Carrega no 1º turno e dispara no 2º (instantâneo no Sol; 50% poder na Chuva/Areia).' },
  solarblade: { id: 'solarblade', name: 'Solar Blade', type: 'Grass', category: 'physical', power: 125, accuracy: 100, pp: 10, maxPp: 10, description: 'Carrega no 1º turno e corta no 2º (instantâneo no Sol; 50% poder na Chuva/Areia).' },
  outrage: { id: 'outrage', name: 'Outrage', type: 'Dragon', category: 'physical', power: 120, accuracy: 100, pp: 10, maxPp: 10, effect: 'rampage', description: 'Fúria dracônica avassaladora. Dura 2-3 turnos e deixa o usuário confuso depois.' },
  thrash: { id: 'thrash', name: 'Thrash', type: 'Normal', category: 'physical', power: 120, accuracy: 100, pp: 10, maxPp: 10, effect: 'rampage', description: 'Ataque descontrolado por 2-3 turnos. Deixa o usuário confuso depois.' },
  petaldance: { id: 'petaldance', name: 'Petal Dance', type: 'Grass', category: 'special', power: 120, accuracy: 100, pp: 10, maxPp: 10, effect: 'rampage', description: 'Dança de pétalas furiosa por 2-3 turnos. Deixa o usuário confuso depois.' },
  firefang: { id: 'firefang', name: 'Fire Fang', type: 'Fire', category: 'physical', power: 65, accuracy: 95, pp: 15, maxPp: 15, effect: 'burn', description: 'Mordida flamejante que pode queimar.' },
  icefang: { id: 'icefang', name: 'Ice Fang', type: 'Ice', category: 'physical', power: 65, accuracy: 95, pp: 15, maxPp: 15, effect: 'freeze', description: 'Mordida glacial que pode congelar.' },
  thunderfang: { id: 'thunderfang', name: 'Thunder Fang', type: 'Electric', category: 'physical', power: 65, accuracy: 95, pp: 15, maxPp: 15, effect: 'paralyze', description: 'Mordida elétrica que pode paralisar.' },
  fireblast: { id: 'fireblast', name: 'Fire Blast', type: 'Fire', category: 'special', power: 110, accuracy: 85, pp: 5, maxPp: 5, effect: 'burn', description: 'Explosão de fogo em estrela.' },
  overheat: { id: 'overheat', name: 'Overheat', type: 'Fire', category: 'special', power: 130, accuracy: 90, pp: 5, maxPp: 5, effect: 'drop_self_spa', description: 'Onda térmica máxima que reduz SpA em -2.' },
  heatwave: { id: 'heatwave', name: 'Heat Wave', type: 'Fire', category: 'special', power: 95, accuracy: 90, pp: 10, maxPp: 10, effect: 'burn', isSpread: true, description: 'Onda de calor em área.' },
  scald: { id: 'scald', name: 'Scald', type: 'Water', category: 'special', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'burn', description: 'Jato de água fervente que pode queimar.' },
  liquidation: { id: 'liquidation', name: 'Liquidation', type: 'Water', category: 'physical', power: 85, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_def', description: 'Golpe aquático físico intenso. Pode reduzir Def.' },
  waterfall: { id: 'waterfall', name: 'Waterfall', type: 'Water', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'flinch', description: 'Investida em cachoeira. Pode causar flinch.' },
  earthpower: { id: 'earthpower', name: 'Earth Power', type: 'Ground', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, effect: 'drop_spd', description: 'Erupção sísmica sob o oponente. Pode reduzir Sp. Def.' },
  dazzlinggleam: { id: 'dazzlinggleam', name: 'Dazzling Gleam', type: 'Fairy', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, isSpread: true, description: 'Clarão feérico que atinge todos os alvos.' },
  psyshock: { id: 'psyshock', name: 'Psyshock', type: 'Psychic', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, description: 'Onda psíquica que atinge a Defesa física.' },
  gigadrain: { id: 'gigadrain', name: 'Giga Drain', type: 'Grass', category: 'special', power: 75, accuracy: 100, pp: 10, maxPp: 10, effect: 'drain', description: 'Drena 50% do dano causado para o HP.' },
  leafstorm: { id: 'leafstorm', name: 'Leaf Storm', type: 'Grass', category: 'special', power: 130, accuracy: 90, pp: 5, maxPp: 5, effect: 'drop_self_spa', description: 'Tempestade de folhas que reduz SpA em -2.' },
  thunder: { id: 'thunder', name: 'Thunder', type: 'Electric', category: 'special', power: 110, accuracy: 70, pp: 10, maxPp: 10, effect: 'paralyze', description: 'Trovão maciço dos céus.' },
  wildcharge: { id: 'wildcharge', name: 'Wild Charge', type: 'Electric', category: 'physical', power: 90, accuracy: 100, pp: 15, maxPp: 15, effect: 'recoil', description: 'Investida elétrica selvagem com recuo.' },
  blizzard: { id: 'blizzard', name: 'Blizzard', type: 'Ice', category: 'special', power: 110, accuracy: 70, pp: 5, maxPp: 5, effect: 'freeze', isSpread: true, description: 'Nevasca congelante em área.' },
  iciclecrash: { id: 'iciclecrash', name: 'Icicle Crash', type: 'Ice', category: 'physical', power: 85, accuracy: 90, pp: 10, maxPp: 10, effect: 'flinch', makesContact: false, description: 'Estalactites de gelo colossais. Pode causar flinch.' },
  hurricane: { id: 'hurricane', name: 'Hurricane', type: 'Flying', category: 'special', power: 110, accuracy: 70, pp: 10, maxPp: 10, description: 'Furacão devastador.' },
  acrobatics: { id: 'acrobatics', name: 'Acrobatics', type: 'Flying', category: 'physical', power: 110, accuracy: 100, pp: 15, maxPp: 15, description: 'Golpe aéreo acrobático.' },
  gunkshot: { id: 'gunkshot', name: 'Gunk Shot', type: 'Poison', category: 'physical', power: 120, accuracy: 80, pp: 5, maxPp: 5, effect: 'poison', makesContact: false, description: 'Disparo tóxico massivo.' },
  poisonjab: { id: 'poisonjab', name: 'Poison Jab', type: 'Poison', category: 'physical', power: 80, accuracy: 100, pp: 20, maxPp: 20, effect: 'poison', description: 'Golpe venenoso certeiro.' },
  drainpunch: { id: 'drainpunch', name: 'Drain Punch', type: 'Fighting', category: 'physical', power: 75, accuracy: 100, pp: 10, maxPp: 10, effect: 'drain', description: 'Soco que drena 50% do dano para o HP.' },
  superpower: { id: 'superpower', name: 'Superpower', type: 'Fighting', category: 'physical', power: 120, accuracy: 100, pp: 5, maxPp: 5, effect: 'drop_self_atk', description: 'Força física suprema que reduz Atk e Def.' },
  hammerarm: { id: 'hammerarm', name: 'Hammer Arm', type: 'Fighting', category: 'physical', power: 100, accuracy: 90, pp: 10, maxPp: 10, makesContact: true, effect: 'drop_self_spe', description: 'Punho pesado que reduz a Velocidade do usuário em -1.' },
  psychoboost: { id: 'psychoboost', name: 'Psycho Boost', type: 'Psychic', category: 'special', power: 140, accuracy: 100, pp: 5, maxPp: 5, effect: 'drop_self_spa', description: 'Golpe exclusivo de Deoxys; reduz SpA do usuário em -2.' },
  rocksmash: { id: 'rocksmash', name: 'Rock Smash', type: 'Fighting', category: 'physical', power: 40, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_def', description: 'Soco que pode reduzir a Defesa do alvo. (HM06)' },
  highjumpkick: { id: 'highjumpkick', name: 'High Jump Kick', type: 'Fighting', category: 'physical', power: 130, accuracy: 90, pp: 10, maxPp: 10, effect: 'crash', description: 'Joelhada voadora; se errar, causa dano no usuário.' },
  brickbreak: { id: 'brickbreak', name: 'Brick Break', type: 'Fighting', category: 'physical', power: 75, accuracy: 100, pp: 15, maxPp: 15, description: 'Golpe marcial que quebra barreiras.' },
  xscissor: { id: 'xscissor', name: 'X-Scissor', type: 'Bug', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, description: 'Corte cruzado veloz.' },
  leechlife: { id: 'leechlife', name: 'Leech Life', type: 'Bug', category: 'physical', power: 80, accuracy: 100, pp: 10, maxPp: 10, effect: 'drain', description: 'Mordida vampírica que drena HP.' },
  zenheadbutt: { id: 'zenheadbutt', name: 'Zen Headbutt', type: 'Psychic', category: 'physical', power: 80, accuracy: 90, pp: 15, maxPp: 15, effect: 'flinch', description: 'Cabeçada psíquica. Pode causar flinch.' },
  meteormash: { id: 'meteormash', name: 'Meteor Mash', type: 'Steel', category: 'physical', power: 90, accuracy: 90, pp: 10, maxPp: 10, effect: 'buff_atk_chance', description: 'Soco meteórico metálico. Pode elevar o Ataque.' },
  heavyslam: { id: 'heavyslam', name: 'Heavy Slam', type: 'Steel', category: 'physical', power: 100, accuracy: 100, pp: 10, maxPp: 10, description: 'Impacto metálico pesado.' },
  sunsteelstrike: { id: 'sunsteelstrike', name: 'Sunsteel Strike', type: 'Steel', category: 'physical', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Investida meteórica solar de Solgaleo (ignora habilidades).' },
  moongeistbeam: { id: 'moongeistbeam', name: 'Moongeist Beam', type: 'Ghost', category: 'special', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Raio lunar espectral de Lunala (ignora habilidades).' },
  oblivionwing: { id: 'oblivionwing', name: 'Oblivion Wing', type: 'Flying', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, effect: 'drain', description: 'Asa sombria que drena 75% do dano.' },
  roaroftime: { id: 'roaroftime', name: 'Roar of Time', type: 'Dragon', category: 'special', power: 150, accuracy: 90, pp: 5, maxPp: 5, recharge: true, description: 'Rugido temporal de Dialga que exige um turno de recarga.' },
  spacialrend: { id: 'spacialrend', name: 'Spacial Rend', type: 'Dragon', category: 'special', power: 100, accuracy: 95, pp: 5, maxPp: 5, highCrit: true, description: 'Corte dimensional de Palkia com alto crítico.' },
  blueflare: { id: 'blueflare', name: 'Blue Flare', type: 'Fire', category: 'special', power: 130, accuracy: 85, pp: 5, maxPp: 5, effect: 'burn', description: 'Chama azul lendária de Reshiram.' },
  boltstrike: { id: 'boltstrike', name: 'Bolt Strike', type: 'Electric', category: 'physical', power: 130, accuracy: 85, pp: 5, maxPp: 5, effect: 'paralyze', description: 'Raio colosal lendário de Zekrom.' },
  hypervoice: { id: 'hypervoice', name: 'Hyper Voice', type: 'Normal', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, isSpread: true, description: 'Onda sonora potente em área.' },
  return: { id: 'return', name: 'Return', type: 'Normal', category: 'physical', power: 102, accuracy: 100, pp: 20, maxPp: 20, description: 'Golpe físico de força total.' },
  facade: { id: 'facade', name: 'Facade', type: 'Normal', category: 'physical', power: 70, accuracy: 100, pp: 20, maxPp: 20, description: 'Dobra o poder sob efeito de status.' },
  stealthrock: { id: 'stealthrock', name: 'Stealth Rock', type: 'Rock', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'stealth_rock', description: 'Lança rochas pontiagudas que ferem Pokémon na troca.' },
  spikes: { id: 'spikes', name: 'Spikes', type: 'Ground', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'spikes', description: 'Espalha espinhos no chão (até 3 camadas) que ferem alvos no solo.' },
  toxicspikes: { id: 'toxicspikes', name: 'Toxic Spikes', type: 'Poison', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'toxic_spikes', description: 'Espalha espinhos tóxicos (até 2 camadas) que envenenam na entrada.' },
  stickyweb: { id: 'stickyweb', name: 'Sticky Web', type: 'Bug', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'sticky_web', description: 'Tece uma teia pegajosa no campo que reduz -1 Spe na troca.' },
  defog: { id: 'defog', name: 'Defog', type: 'Flying', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'defog', description: 'Remove hazards (Stealth Rock, Spikes, Teia), telas e terreno de ambos os lados e baixa -1 Evasão do alvo.' },
  reflect: { id: 'reflect', name: 'Reflect', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'reflect', description: 'Barreira por 5 turnos: reduz pela metade o dano físico recebido pela equipe.' },
  lightscreen: { id: 'lightscreen', name: 'Light Screen', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 30, maxPp: 30, effect: 'light_screen', description: 'Barreira por 5 turnos: reduz pela metade o dano especial recebido pela equipe.' },
  safeguard: { id: 'safeguard', name: 'Safeguard', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 25, maxPp: 25, effect: 'safeguard', description: 'Protege a equipe de condições de status por 5 turnos.' },
  mist: { id: 'mist', name: 'Mist', type: 'Ice', category: 'status', power: 0, accuracy: 100, pp: 30, maxPp: 30, effect: 'mist', description: 'Névoa por 5 turnos: impede redução de atributos da equipe.' },
  rapidspin: { id: 'rapidspin', name: 'Rapid Spin', type: 'Normal', category: 'physical', power: 20, accuracy: 100, pp: 40, maxPp: 40, effect: 'rapid_spin', description: 'Gira rapidamente e remove os hazards do seu campo.' },
  protect: { id: 'protect', name: 'Protect', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, priority: 4, effect: 'protect', description: 'Bloqueia completamente ataques neste turno (Prioridade +4).' },
  kingsshield: { id: 'kingsshield', name: "King's Shield", type: 'Steel', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, priority: 4, effect: 'king_shield', description: 'Protege Aegislash (Shield Forme) e reduz -2 Atk no contato.' },
  watershuriken: { id: 'watershuriken', name: 'Water Shuriken', type: 'Water', category: 'special', power: 15, accuracy: 100, pp: 20, maxPp: 20, priority: 1, multiHit: { min: 2, max: 5 }, description: 'Shuriken aquático de prioridade +1 que acerta 2-5 vezes (poder 20 e 3 acertos com Battle Bond).' },
  hiddenpowerice: { id: 'hiddenpowerice', name: 'Hidden Power Ice', type: 'Ice', category: 'special', power: 60, accuracy: 100, pp: 15, maxPp: 15, description: 'Energia oculta do tipo Gelo.' },
  hiddenpowerfire: { id: 'hiddenpowerfire', name: 'Hidden Power Fire', type: 'Fire', category: 'special', power: 60, accuracy: 100, pp: 15, maxPp: 15, description: 'Energia oculta do tipo Fogo.' },
  weatherball: { id: 'weatherball', name: 'Weather Ball', type: 'Normal', category: 'special', power: 50, accuracy: 100, pp: 10, maxPp: 10, description: 'Dobra para poder 100 e muda de tipo conforme o clima ativo (Sol/Chuva/Areia).' },
  woodhammer: { id: 'woodhammer', name: 'Wood Hammer', type: 'Grass', category: 'physical', power: 120, accuracy: 100, pp: 15, maxPp: 15, effect: 'recoil', description: 'Golpe brutal com madeira maciça que causa recuo.' },
  hornleech: { id: 'hornleech', name: 'Horn Leech', type: 'Grass', category: 'physical', power: 75, accuracy: 100, pp: 10, maxPp: 10, effect: 'drain', description: 'Chifrada vegetal que drena 50% do dano causado.' },
  powerwhip: { id: 'powerwhip', name: 'Power Whip', type: 'Grass', category: 'physical', power: 120, accuracy: 85, pp: 10, maxPp: 10, description: 'Chicotada violenta com vinhas poderosas.' },
  magmastorm: { id: 'magmastorm', name: 'Magma Storm', type: 'Fire', category: 'special', power: 100, accuracy: 75, pp: 5, maxPp: 5, effect: 'burn', description: 'Turbilhão de magma ardente de Heatran.' },
  lavaplume: { id: 'lavaplume', name: 'Lava Plume', type: 'Fire', category: 'special', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'burn', isSpread: true, description: 'Erupção de lava com alta chance de queimadura.' },
  gyroball: { id: 'gyroball', name: 'Gyro Ball', type: 'Steel', category: 'physical', power: 90, accuracy: 100, pp: 5, maxPp: 5, description: 'Giro metálico esmagador para defensores lentos.' },
  swift: { id: 'swift', name: 'Swift', type: 'Normal', category: 'special', power: 60, accuracy: 100, pp: 20, maxPp: 20, description: 'Estrelas que nunca erram o alvo.' },
  aerialace: { id: 'aerialace', name: 'Aerial Ace', type: 'Flying', category: 'physical', power: 60, accuracy: 100, pp: 20, maxPp: 20, makesContact: true, description: 'Golpe aéreo que nunca erra o alvo.' },
  shockwave: { id: 'shockwave', name: 'Shock Wave', type: 'Electric', category: 'special', power: 60, accuracy: 100, pp: 20, maxPp: 20, description: 'Choque rápido que nunca erra o alvo.' },
  magicalleaf: { id: 'magicalleaf', name: 'Magical Leaf', type: 'Grass', category: 'special', power: 60, accuracy: 100, pp: 20, maxPp: 20, description: 'Folhas mágicas que perseguem o alvo sem errar.' },
  magnetbomb: { id: 'magnetbomb', name: 'Magnet Bomb', type: 'Steel', category: 'physical', power: 60, accuracy: 100, pp: 20, maxPp: 20, makesContact: true, description: 'Bomba magnética que nunca erra o alvo.' },
  eruption: { id: 'eruption', name: 'Eruption', type: 'Fire', category: 'special', power: 150, accuracy: 100, pp: 5, maxPp: 5, description: 'Erupção total; o poder cai com o HP do usuário.' },
  waterspout: { id: 'waterspout', name: 'Water Spout', type: 'Water', category: 'special', power: 150, accuracy: 100, pp: 5, maxPp: 5, description: 'Jato total; o poder cai com o HP do usuário.' },
  electroball: { id: 'electroball', name: 'Electro Ball', type: 'Electric', category: 'special', power: 40, accuracy: 100, pp: 10, maxPp: 10, description: 'Esfera elétrica; mais forte quanto mais rápido que o alvo.' },
  sandattack: { id: 'sandattack', name: 'Sand Attack', type: 'Ground', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_acc', description: 'Areia nos olhos: precisão do alvo -1.' },
  smokescreen: { id: 'smokescreen', name: 'Smokescreen', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'drop_acc', description: 'Nuvem de fumaça: precisão do alvo -1.' },
  kinesis: { id: 'kinesis', name: 'Kinesis', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_acc', description: 'Torce o espaço ao redor do alvo: precisão -1.' },
  sweetscent: { id: 'sweetscent', name: 'Sweet Scent', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'drop_eva', description: 'Aroma doce: evasão do alvo -1.' },
  flail: { id: 'flail', name: 'Flail', type: 'Normal', category: 'physical', power: 20, accuracy: 100, pp: 15, maxPp: 15, makesContact: true, description: 'Poder aumenta desesperadamente conforme o HP do usuário cai.' },
  reversal: { id: 'reversal', name: 'Reversal', type: 'Fighting', category: 'physical', power: 20, accuracy: 100, pp: 15, maxPp: 15, makesContact: true, description: 'Poder aumenta conforme o HP do usuário cai.' },
  magnitude: { id: 'magnitude', name: 'Magnitude', type: 'Ground', category: 'physical', power: 10, accuracy: 100, pp: 30, maxPp: 30, description: 'Agita o solo com poder aleatório (10 a 150).' },
  spite: { id: 'spite', name: 'Spite', type: 'Ghost', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, description: 'Reduz em 4 o PP do último golpe usado pelo alvo.' },
  naturespower: { id: 'naturespower', name: "Nature's Power", type: 'Normal', category: 'physical', power: 80, accuracy: 100, pp: 20, maxPp: 20, description: 'Chama o poder da natureza (varia com o terreno).' },
  assist: { id: 'assist', name: 'Assist', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, description: 'Usa um golpe aleatório dos seus próprios golpes.' },
  metronome: { id: 'metronome', name: 'Metronome', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, description: 'Agita o dedo e usa um golpe aleatório.' },
  mefirst: { id: 'mefirst', name: 'Me First', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, priority: 1, description: 'Usa antes o golpe de dano do alvo com poder x1.5.' },
  copycat: { id: 'copycat', name: 'Copycat', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, description: 'Usa o último golpe usado no campo.' },
  mimic: { id: 'mimic', name: 'Mimic', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, description: 'Copia o último golpe do alvo para este slot.' },
  sketch: { id: 'sketch', name: 'Sketch', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 1, maxPp: 1, description: 'Desenha e copia/aprende o último golpe do alvo.' },
  futuresight: { id: 'futuresight', name: 'Future Sight', type: 'Psychic', category: 'special', power: 120, accuracy: 100, pp: 10, maxPp: 10, description: 'Atinge o alvo dois turnos depois com poder psíquico.' },
  doomdesire: { id: 'doomdesire', name: 'Doom Desire', type: 'Steel', category: 'special', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Atinge o alvo dois turnos depois com poder de aço.' },
  focuspunch: { id: 'focuspunch', name: 'Focus Punch', type: 'Fighting', category: 'physical', power: 150, accuracy: 100, pp: 20, maxPp: 20, priority: -3, makesContact: true, description: 'Soco concentrado que falha se o usuário for atingido antes.' },
  horndrill: { id: 'horndrill', name: 'Horn Drill', type: 'Water', category: 'physical', power: 1, accuracy: 30, pp: 5, maxPp: 5, makesContact: true, description: 'Perfura com a broca: acerto único devastador (OHKO).' },
  fissure: { id: 'fissure', name: 'Fissure', type: 'Ground', category: 'physical', power: 1, accuracy: 30, pp: 5, maxPp: 5, description: 'Abre uma fenda no chão: OHKO se acertar.' },
  guillotine: { id: 'guillotine', name: 'Guillotine', type: 'Normal', category: 'physical', power: 1, accuracy: 30, pp: 5, maxPp: 5, makesContact: true, description: 'Corta o alvo com lâmina afiada: OHKO se acertar.' },
  sheercold: { id: 'sheercold', name: 'Sheer Cold', type: 'Ice', category: 'special', power: 1, accuracy: 30, pp: 5, maxPp: 5, description: 'Frio glacial absoluto: OHKO se acertar.' },
  transform: { id: 'transform', name: 'Transform', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, description: 'Copia espécie, status, tipos, habilidade e golpes do alvo.' },
  gigaimpact: { id: 'gigaimpact', name: 'Giga Impact', type: 'Normal', category: 'physical', power: 150, accuracy: 90, pp: 5, maxPp: 5, makesContact: true, recharge: true, description: 'Impacto colossal que deixa o usuário recarregando.' },
  volttackle: { id: 'volttackle', name: 'Volt Tackle', type: 'Electric', category: 'physical', power: 120, accuracy: 100, pp: 15, maxPp: 15, makesContact: true, effect: 'recoil', description: 'Investida elétrica com recuo de 1/3 do dano.' },
  irontail: { id: 'irontail', name: 'Iron Tail', type: 'Steel', category: 'physical', power: 100, accuracy: 75, pp: 15, maxPp: 15, makesContact: true, effect: 'drop_def', description: 'Cauda de ferro pesada; pode reduzir a Defesa do alvo.' },
  doubleteam: { id: 'doubleteam', name: 'Double Team', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'buff_eva', description: 'Cria cópias: sua evasão +1.' },
  electricterrain: { id: 'electricterrain', name: 'Electric Terrain', type: 'Electric', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'electric_terrain', description: 'Eletrifica o campo por 5 turnos (+50% Electric no solo, evita Sono).' },
  psychicterrain: { id: 'psychicterrain', name: 'Psychic Terrain', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'psychic_terrain', description: 'Campo psíquico por 5 turnos (+50% Psychic no solo, bloqueia prioridade).' },
  grassyterrain: { id: 'grassyterrain', name: 'Grassy Terrain', type: 'Grass', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'grassy_terrain', description: 'Campo gramado por 5 turnos (+50% Grass, cura 1/16 HP/turno, reduz Earthquake).' },
  mistyterrain: { id: 'mistyterrain', name: 'Misty Terrain', type: 'Fairy', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'misty_terrain', description: 'Névoa feérica por 5 turnos (bloqueia status no solo e reduz dano Dragon).' },
  sunnyday: { id: 'sunnyday', name: 'Sunny Day', type: 'Fire', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'weather_sun', description: 'Invoca Sol Intenso no campo por 5 turnos.' },
  raindance: { id: 'raindance', name: 'Rain Dance', type: 'Water', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'weather_rain', description: 'Invoca Chuva Intensa no campo por 5 turnos.' },
  sandstorm: { id: 'sandstorm', name: 'Sandstorm', type: 'Rock', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'weather_sand', description: 'Invoca Tempestade de Areia por 5 turnos.' },
  sacredsword: { id: 'sacredsword', name: 'Sacred Sword', type: 'Fighting', category: 'physical', power: 90, accuracy: 100, pp: 15, maxPp: 15, description: 'Corte sagrado que ignora alterações defensivas do alvo.' },
  smartstrike: { id: 'smartstrike', name: 'Smart Strike', type: 'Steel', category: 'physical', power: 70, accuracy: 100, pp: 10, maxPp: 10, description: 'Estocada metálica infalível com chifre afiado.' },
  fleurcannon: { id: 'fleurcannon', name: 'Fleur Cannon', type: 'Fairy', category: 'special', power: 130, accuracy: 90, pp: 5, maxPp: 5, effect: 'drop_self_spa', description: 'Canhão feérico supremo de Magearna; reduz SpA em -2.' },
  seedflare: { id: 'seedflare', name: 'Seed Flare', type: 'Grass', category: 'special', power: 120, accuracy: 85, pp: 5, maxPp: 5, effect: 'drop_spd', description: 'Golpe assinatura de Shaymin-Sky; pode reduzir drasticamente a SpD do alvo.' },
  icepunch: { id: 'icepunch', name: 'Ice Punch', type: 'Ice', category: 'physical', power: 75, accuracy: 100, pp: 15, maxPp: 15, effect: 'freeze', description: 'Soco glacial que pode congelar o oponente.' },
  firepunch: { id: 'firepunch', name: 'Fire Punch', type: 'Fire', category: 'physical', power: 75, accuracy: 100, pp: 15, maxPp: 15, effect: 'burn', description: 'Soco flamejante que pode queimar o oponente.' },
  thunderpunch: { id: 'thunderpunch', name: 'Thunder Punch', type: 'Electric', category: 'physical', power: 75, accuracy: 100, pp: 15, maxPp: 15, effect: 'paralyze', description: 'Soco elétrico que pode paralisar o oponente.' },
  hyperspacefury: { id: 'hyperspacefury', name: 'Hyperspace Fury', type: 'Dark', category: 'physical', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Golpe assinatura de Hoopa-Unbound; atravessa Protect e golpes de proteção.' },
  finalgambit: { id: 'finalgambit', name: 'Final Gambit', type: 'Fighting', category: 'physical', power: 1, accuracy: 100, pp: 5, maxPp: 5, effect: 'final_gambit', description: 'O usuário desmaia e causa dano igual ao HP atual dele.' },
  explosion: { id: 'explosion', name: 'Explosion', type: 'Normal', category: 'physical', power: 250, accuracy: 100, pp: 5, maxPp: 5, description: 'Explode violentamente; o usuário desmaia.' },
  selfdestruct: { id: 'selfdestruct', name: 'Self-Destruct', type: 'Normal', category: 'physical', power: 200, accuracy: 100, pp: 5, maxPp: 5, description: 'O usuário explode e desmaia.' },
  mistyexplosion: { id: 'mistyexplosion', name: 'Misty Explosion', type: 'Fairy', category: 'special', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Explode em névoa feérica; o usuário desmaia. Mais forte sob Misty Terrain.' },
  tailwind: { id: 'tailwind', name: 'Tailwind', type: 'Flying', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'tailwind', description: 'Vento forte dobra a Velocidade da equipe por 4 turnos.' },
  substitute: { id: 'substitute', name: 'Substitute', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'substitute', description: 'Cria um substituto com 25% do HP máximo que absorve golpes e status.' },
  naturesmadness: { id: 'naturesmadness', name: "Nature's Madness", type: 'Fairy', category: 'special', power: 1, accuracy: 90, pp: 10, maxPp: 10, description: 'Causa dano igual a metade do HP atual do alvo.' },
  endeavor: { id: 'endeavor', name: 'Endeavor', type: 'Normal', category: 'physical', power: 1, accuracy: 100, pp: 5, maxPp: 5, description: 'Iguala o HP do alvo ao HP atual do usuário.' },
  seismictoss: { id: 'seismictoss', name: 'Seismic Toss', type: 'Fighting', category: 'physical', power: 1, accuracy: 100, pp: 20, maxPp: 20, description: 'Causa dano igual ao nível do usuário.' },
  nightshade: { id: 'nightshade', name: 'Night Shade', type: 'Ghost', category: 'special', power: 1, accuracy: 100, pp: 15, maxPp: 15, description: 'Causa dano igual ao nível do usuário.' },
  sonicboom: { id: 'sonicboom', name: 'Sonic Boom', type: 'Normal', category: 'physical', power: 1, accuracy: 90, pp: 20, maxPp: 20, description: 'Ressoa e causa exatamente 20 de dano.' },
  dragonrage: { id: 'dragonrage', name: 'Dragon Rage', type: 'Dragon', category: 'special', power: 1, accuracy: 100, pp: 10, maxPp: 10, description: 'Libera fúria draconiana causando exatamente 40 de dano.' },
  superfang: { id: 'superfang', name: 'Super Fang', type: 'Normal', category: 'physical', power: 1, accuracy: 90, pp: 10, maxPp: 10, description: 'Morde causando dano igual a metade do HP atual do alvo.' },
  perishsong: { id: 'perishsong', name: 'Perish Song', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'perish_song', description: 'Ambos os Pokémon ativos desmaiam após 3 turnos.' },
  painsplit: { id: 'painsplit', name: 'Pain Split', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'pain_split', description: 'Soma o HP dos dois e divide igualmente entre eles.' },
  healingwish: { id: 'healingwish', name: 'Healing Wish', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'healing_wish', description: 'O usuário desmaia; o próximo Pokémon entra totalmente curado.' },
  lunardance: { id: 'lunardance', name: 'Lunar Dance', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'healing_wish', description: 'O usuário desmaia; o próximo Pokémon entra totalmente curado.' },
  memento: { id: 'memento', name: 'Memento', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'memento', description: 'O usuário desmaia e reduz Atk/SpA do alvo em -2.' },
  trumpcard: { id: 'trumpcard', name: 'Trump Card', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 5, maxPp: 5, description: 'Poder aumenta em 40 para cada PP já gasto do golpe.' },
  destinybond: { id: 'destinybond', name: 'Destiny Bond', type: 'Ghost', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'destiny_bond', description: 'Se o usuário desmaiar antes da próxima jogada, o atacante também desmaia.' },
  encore: { id: 'encore', name: 'Encore', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, effect: 'encore', description: 'Força o alvo a repetir o último golpe por 3 turnos.' },
  taunt: { id: 'taunt', name: 'Taunt', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'taunt', description: 'O alvo não pode usar golpes de status por 3 turnos.' },
  trick: { id: 'trick', name: 'Trick', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'trick', description: 'Troca o item segurado com o alvo.' },
  switcheroo: { id: 'switcheroo', name: 'Switcheroo', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'trick', description: 'Troca o item segurado com o alvo.' },
  roar: { id: 'roar', name: 'Roar', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'roar', description: 'Ruge e força o alvo a trocar de Pokémon (ignora Substitute).' },
  haze: { id: 'haze', name: 'Haze', type: 'Ice', category: 'status', power: 0, accuracy: 100, pp: 30, maxPp: 30, effect: 'haze', description: 'Apaga todas as mudanças de atributos dos dois Pokémon ativos.' },
  batonpass: { id: 'batonpass', name: 'Baton Pass', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 40, maxPp: 40, effect: 'baton_pass', description: 'Passa boosts, Substitute e contagem de Perish ao substituto.' },
  endure: { id: 'endure', name: 'Endure', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'endure', priority: 4, description: 'Aguenta qualquer golpe por este turno ficando com 1 HP.' },
  hiddenpower: { id: 'hiddenpower', name: 'Hidden Power', type: 'Normal', category: 'special', power: 60, accuracy: 100, pp: 15, maxPp: 15, description: 'Golpe misterioso cujo tipo depende dos IVs do usuário.' },
  dragontail: { id: 'dragontail', name: 'Dragon Tail', type: 'Dragon', category: 'physical', power: 60, accuracy: 90, pp: 10, maxPp: 10, description: 'Atinge e força o alvo a trocar de Pokémon.' },
  circlethrow: { id: 'circlethrow', name: 'Circle Throw', type: 'Fighting', category: 'physical', power: 60, accuracy: 90, pp: 10, maxPp: 10, description: 'Atinge e força o alvo a trocar de Pokémon.' },
  clearsmog: { id: 'clearsmog', name: 'Clear Smog', type: 'Poison', category: 'special', power: 50, accuracy: 100, pp: 15, maxPp: 15, description: 'Atinge e apaga todas as mudanças de atributos do alvo.' },
  counter: { id: 'counter', name: 'Counter', type: 'Fighting', category: 'physical', power: 1, accuracy: 100, pp: 20, maxPp: 20, priority: -5, description: 'Devolve o dobro do dano físico sofrido neste turno.' },
  mirrorcoat: { id: 'mirrorcoat', name: 'Mirror Coat', type: 'Psychic', category: 'special', power: 1, accuracy: 100, pp: 20, maxPp: 20, priority: -5, description: 'Devolve o dobro do dano especial sofrido neste turno.' },
  metalburst: { id: 'metalburst', name: 'Metal Burst', type: 'Fighting', category: 'physical', power: 1, accuracy: 100, pp: 10, maxPp: 10, priority: -4, description: 'Devolve 1,5x o dano sofrido neste turno.' },
  pursuit: { id: 'pursuit', name: 'Pursuit', type: 'Dark', category: 'physical', power: 40, accuracy: 100, pp: 20, maxPp: 20, description: 'Se o alvo trocar, atinge o Pokémon que sai com o dobro do poder.' },
  hail: { id: 'hail', name: 'Hail', type: 'Ice', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'weather_hail', description: 'Invoca granizo por 5 turnos; fere quem não é tipo Gelo.' },
  auroraveil: { id: 'auroraveil', name: 'Aurora Veil', type: 'Ice', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'aurora_veil', description: 'Sob granizo, ergue Reflect e Light Screen ao mesmo tempo por 5 turnos.' },
  wideguard: { id: 'wideguard', name: 'Wide Guard', type: 'Flying', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'wide_guard', priority: 3, description: 'Protege a equipe de golpes que acertam vários alvos neste turno.' },
  quickguard: { id: 'quickguard', name: 'Quick Guard', type: 'Fighting', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'quick_guard', priority: 3, description: 'Protege a equipe de golpes prioritários neste turno.' },
  followme: { id: 'followme', name: 'Follow Me', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'follow_me', priority: 2, description: 'Atrai para si os golpes direcionados dos oponentes neste turno.' },
  ragepowder: { id: 'ragepowder', name: 'Rage Powder', type: 'Grass', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'rage_powder', priority: 2, description: 'Esporos irritantes que atraem os golpes dos oponentes (falha se for tipo Planta).' },
  helpinghand: { id: 'helpinghand', name: 'Helping Hand', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'helping_hand', priority: 5, description: 'Ajuda o aliado: o próximo golpe dele neste turno fica 1,5x mais forte.' },
  allyswitch: { id: 'allyswitch', name: 'Ally Switch', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'ally_switch', priority: 1, description: 'Troca de lugar com o aliado (dobles).' },
  spotlight: { id: 'spotlight', name: 'Spotlight', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, effect: 'spotlight', priority: 2, description: 'Holofote no alvo: todos os golpes dos oponentes miram nele neste turno.' },

  // === MOVES DE 2 TURNOS & SEMI-INVULNERÁVEIS ===
  fly: { id: 'fly', name: 'Fly', type: 'Flying', category: 'physical', power: 90, accuracy: 95, pp: 15, maxPp: 15, description: 'Voa alto no 1º turno (semi-invulnerável) e ataca no 2º.' },
  bounce: { id: 'bounce', name: 'Bounce', type: 'Flying', category: 'physical', power: 85, accuracy: 85, pp: 5, maxPp: 5, effect: 'paralyze', description: 'Salta ao alto no 1º turno e golpeia no 2º (pode paralisar).' },
  dig: { id: 'dig', name: 'Dig', type: 'Ground', category: 'physical', power: 80, accuracy: 100, pp: 10, maxPp: 10, description: 'Cava no 1º turno (semi-invulnerável) e ataca de baixo no 2º.' },
  dive: { id: 'dive', name: 'Dive', type: 'Water', category: 'physical', power: 80, accuracy: 100, pp: 10, maxPp: 10, description: 'Mergulha no 1º turno (semi-invulnerável) e golpeia no 2º.' },
  phantomforce: { id: 'phantomforce', name: 'Phantom Force', type: 'Ghost', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, description: 'Desaparece no 1º turno e atravessa Protect no 2º.' },
  shadowforce: { id: 'shadowforce', name: 'Shadow Force', type: 'Ghost', category: 'physical', power: 120, accuracy: 100, pp: 5, maxPp: 5, description: 'Golpe assinatura de Giratina; some no 1º turno e rompe Protect no 2º.' },
  skyattack: { id: 'skyattack', name: 'Sky Attack', type: 'Flying', category: 'physical', power: 140, accuracy: 90, pp: 5, maxPp: 5, highCrit: true, effect: 'flinch', makesContact: false, description: 'Carrega aura cortante no 1º turno e desfere no 2º (alto crítico).' },
  razorwind: { id: 'razorwind', name: 'Razor Wind', type: 'Normal', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, highCrit: true, isSpread: true, description: 'Prepara lâminas de vento no 1º turno e atinge no 2º.' },
  skullbash: { id: 'skullbash', name: 'Skull Bash', type: 'Normal', category: 'physical', power: 130, accuracy: 100, pp: 10, maxPp: 10, description: 'Eleva +1 Def no 1º turno e investe com força total no 2º.' },
  powergem: { id: 'powergem', name: 'Power Gem', type: 'Rock', category: 'special', power: 80, accuracy: 100, pp: 20, maxPp: 20, description: 'Dispara um feixe de luz cristalina.' },
  freezeshock: { id: 'freezeshock', name: 'Freeze Shock', type: 'Ice', category: 'physical', power: 140, accuracy: 90, pp: 5, maxPp: 5, effect: 'paralyze', makesContact: false, description: 'Carrega energia glacial no 1º turno e detona no 2º.' },
  iceburn: { id: 'iceburn', name: 'Ice Burn', type: 'Ice', category: 'special', power: 140, accuracy: 90, pp: 5, maxPp: 5, effect: 'burn', description: 'Concentra chama gélida no 1º turno e dispara no 2º.' },
  struggle: { id: 'struggle', name: 'Struggle', type: 'Normal', category: 'physical', power: 50, accuracy: 100, pp: 1, maxPp: 1, effect: 'recoil', description: 'Ataque desesperado quando todos os golpes ficam sem PP.' },
  withdraw: { id: 'withdraw', name: 'Withdraw', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'buff_def', description: 'Recua o corpo para elevar a Defesa.' },
  frenzyplant: { id: 'frenzyplant', name: 'Frenzy Plant', type: 'Grass', category: 'special', power: 150, accuracy: 90, pp: 5, maxPp: 5, makesContact: false, recharge: true, description: 'Planta devastadora que exige um turno de recarga.' },
  // === ASSINATURAS LENDÁRIAS (Gen 7) ===
  aeroblast: { id: 'aeroblast', name: 'Aeroblast', type: 'Flying', category: 'special', power: 100, accuracy: 95, pp: 5, maxPp: 5, highCrit: true, makesContact: false, description: 'Explosão cortante de Lugia com alto crítico.' },
  originpulse: { id: 'originpulse', name: 'Origin Pulse', type: 'Water', category: 'special', power: 110, accuracy: 85, pp: 10, maxPp: 10, isSpread: true, makesContact: false, description: 'Pulso primordial de Kyogre que atinge todos os alvos.' },
  precipiceblades: { id: 'precipiceblades', name: 'Precipice Blades', type: 'Ground', category: 'physical', power: 120, accuracy: 85, pp: 10, maxPp: 10, isSpread: true, makesContact: false, description: 'Lâminas de terra de Groudon que rasgam o campo inteiro.' },
  vcreate: { id: 'vcreate', name: 'V-create', type: 'Fire', category: 'physical', power: 180, accuracy: 95, pp: 5, maxPp: 5, makesContact: true, effect: 'drop_self_def_spd_spe', description: 'Chama em V de poder extremo; reduz Def, SpD e Velocidade do usuário em -1.' },
  whirlwind: { id: 'whirlwind', name: 'Whirlwind', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, description: 'Ciclone que expulsa o oponente e força a troca.' },

  // === CONFUSÃO (volátil) ===
  confuseray: { id: 'confuseray', name: 'Confuse Ray', type: 'Ghost', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'confusion', description: 'Raio sinistro que confunde o alvo.' },
  supersonic: { id: 'supersonic', name: 'Supersonic', type: 'Normal', category: 'status', power: 0, accuracy: 55, pp: 20, maxPp: 20, makesContact: false, effect: 'confusion', description: 'Ondas sonoras estridentes que confundem o alvo.' },
  sweetkiss: { id: 'sweetkiss', name: 'Sweet Kiss', type: 'Fairy', category: 'status', power: 0, accuracy: 75, pp: 10, maxPp: 10, makesContact: false, effect: 'confusion', description: 'Um beijo doce que deixa o alvo confuso.' },
  swagger: { id: 'swagger', name: 'Swagger', type: 'Normal', category: 'status', power: 0, accuracy: 85, pp: 15, maxPp: 15, makesContact: false, effect: 'confusion', description: 'Provoca o alvo, que sobe o Ataque e fica confuso.' },
  flatter: { id: 'flatter', name: 'Flatter', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'confusion', description: 'Elogia o alvo, que sobe o Sp. Atk e fica confuso.' },
  teeterdance: { id: 'teeterdance', name: 'Teeter Dance', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'confusion', description: 'Dança bizarra que confunde todos ao redor.' },
  psybeam: { id: 'psybeam', name: 'Psybeam', type: 'Psychic', category: 'special', power: 65, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'confusion', description: 'Feixe psíquico estranho. Pode confundir.' },
  waterpulse: { id: 'waterpulse', name: 'Water Pulse', type: 'Water', category: 'special', power: 60, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'confusion', description: 'Pulsação de água com ondas ultrassônicas. Pode confundir.' },
  signalbeam: { id: 'signalbeam', name: 'Signal Beam', type: 'Bug', category: 'special', power: 75, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'confusion', description: 'Raio de luz misteriosa. Pode confundir.' },
  rockclimb: { id: 'rockclimb', name: 'Rock Climb', type: 'Normal', category: 'physical', power: 90, accuracy: 85, pp: 20, maxPp: 20, makesContact: true, effect: 'confusion', description: 'Investida escalando o alvo. Pode confundir.' },
  dynamicpunch: { id: 'dynamicpunch', name: 'Dynamic Punch', type: 'Fighting', category: 'physical', power: 100, accuracy: 50, pp: 5, maxPp: 5, makesContact: true, effect: 'confusion', description: 'Soco caótico e impreciso que confunde sempre.' },

  // === CERTIFICAO PVP GEN 7: golpes que faltavam nos dados ===
  hyperspacehole: { id: 'hyperspacehole', name: 'Hyperspace Hole', type: 'Psychic', category: 'special', power: 80, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, description: 'Assinatura de Hoopa: atravessa Protect e Substitute.' },
  secretsword: { id: 'secretsword', name: 'Secret Sword', type: 'Fighting', category: 'special', power: 85, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Lâmina de luz de Keldeo: usa a menor defesa do alvo (calc).' },
  prismaticlaser: { id: 'prismaticlaser', name: 'Prismatic Laser', type: 'Psychic', category: 'special', power: 160, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, recharge: true, description: 'Feixe supremo de Necrozma: exige recarga no turno seguinte.' },
  coreenforcer: { id: 'coreenforcer', name: 'Core Enforcer', type: 'Dragon', category: 'special', power: 100, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Zygarde suprime a habilidade do alvo ao acertar.' },
  revelationdance: { id: 'revelationdance', name: 'Revelation Dance', type: 'Normal', category: 'special', power: 90, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, description: 'Dança de Oricorio: o tipo do golpe é o tipo primário do usuário.' },
  lightofruin: { id: 'lightofruin', name: 'Light of Ruin', type: 'Fairy', category: 'special', power: 140, accuracy: 90, pp: 5, maxPp: 5, makesContact: false, effect: 'recoil', description: 'Assinatura de Mega Diancie: recuo de 50% do dano.' },
  thousandarrows: { id: 'thousandarrows', name: 'Thousand Arrows', type: 'Ground', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, isSpread: true, description: 'Zygarde: acerta tipos Voadores e quem tem Levitate.' },
  landswrath: { id: 'landswrath', name: "Land's Wrath", type: 'Ground', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, isSpread: true, description: 'Zygarde: fúria da terra em área.' },
  thousandwaves: { id: 'thousandwaves', name: 'Thousand Waves', type: 'Ground', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'trap', description: 'Zygarde: prende o alvo no solo por 3 turnos.' },
  steamerupt: { id: 'steamerupt', name: 'Steam Eruption', type: 'Water', category: 'special', power: 110, accuracy: 95, pp: 5, maxPp: 5, makesContact: false, effect: 'burn', description: 'Erupção de vapor de Volcanion. Pode queimar.' },
  darkvoid: { id: 'darkvoid', name: 'Dark Void', type: 'Dark', category: 'status', power: 0, accuracy: 50, pp: 10, maxPp: 10, makesContact: false, effect: 'sleep', description: 'Darkrai mergulha o alvo num sono profundo.' },
  guardianofalola: { id: 'guardianofalola', name: 'Guardian of Alola', type: 'Fairy', category: 'special', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Z-Move dos Tapus: dano fixo de 75% do HP restante do usuário.' },
  zippyzap: { id: 'zippyzap', name: 'Zippy Zap', type: 'Electric', category: 'physical', power: 50, accuracy: 100, pp: 10, maxPp: 10, priority: 2, highCrit: true, effect: 'flinch', description: 'Pikachu: prioridade +2, alto crítico e flinch garantido.' },
  trickroom: { id: 'trickroom', name: 'Trick Room', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'trick_room', description: 'Inverte a ordem de ação por 5 turnos (usar de novo desliga).' },
  wonderroom: { id: 'wonderroom', name: 'Wonder Room', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'wonder_room', description: 'Troca Defesa e Sp. Defesa de todos por 5 turnos (usar de novo desliga).' },
  magicroom: { id: 'magicroom', name: 'Magic Room', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'magic_room', description: 'Anula os itens equipados de todos por 5 turnos (usar de novo desliga).' },
  gravity: { id: 'gravity', name: 'Gravity', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'gravity', description: 'Puxa todos ao solo por 5 turnos (usar de novo desliga).' },
  stockpile: { id: 'stockpile', name: 'Stockpile', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'stockpile', description: 'Acumula reservas (máx. 3): +1 Def e +1 SpD por estoque.' },
  swallow: { id: 'swallow', name: 'Swallow', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'swallow', description: 'Engole os estoques: cura 25%/50%/100% do HP (1/2/3 estoques).' },
  spitup: { id: 'spitup', name: 'Spit Up', type: 'Normal', category: 'special', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'spitup', description: 'Cospe os estoques com poder 10/40/90 (1/2/3 estoques).' },
  recycle: { id: 'recycle', name: 'Recycle', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'recycle', description: 'Restaura o último item consumido (berry etc.).' },
  bellydrum: { id: 'bellydrum', name: 'Belly Drum', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'belly_drum', description: 'Custa 50% do HP máximo e eleva o Ataque ao máximo (+6).' },
  charge: { id: 'charge', name: 'Charge', type: 'Electric', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'charge', description: 'Carrega energia: +1 SpD e o próximo golpe Elétrico tem poder dobrado.' },
  smackdown: { id: 'smackdown', name: 'Smack Down', type: 'Rock', category: 'physical', power: 50, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'smack_down', description: 'Derruba o alvo ao solo (grounded) até trocar.' },
  thief: { id: 'thief', name: 'Thief', type: 'Dark', category: 'physical', power: 40, accuracy: 100, pp: 10, maxPp: 10, effect: 'thief', description: 'Rouba o item do alvo (se o usuário estiver sem item).' },
  covet: { id: 'covet', name: 'Covet', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 10, maxPp: 10, effect: 'thief', description: 'Rouba o item do alvo (se o usuário estiver sem item).' },
  fling: { id: 'fling', name: 'Fling', type: 'Dark', category: 'physical', power: 30, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Arremessa o item equipado (poder base 30; consome o item).' },
  bestow: { id: 'bestow', name: 'Bestow', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'bestow', description: 'Passa o item equipado para o alvo (se ele estiver sem item).' },
  gastroacid: { id: 'gastroacid', name: 'Gastro Acid', type: 'Poison', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'gastroacid', description: 'Apaga a habilidade do alvo até ele sair de campo.' },
  worryseed: { id: 'worryseed', name: 'Worry Seed', type: 'Grass', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'worry_seed', description: 'Troca a habilidade do alvo por Insomnia.' },
  skillswap: { id: 'skillswap', name: 'Skill Swap', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'skill_swap', description: 'Troca a habilidade com o alvo.' },
  roleplay: { id: 'roleplay', name: 'Role Play', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'roleplay', description: 'Copia a habilidade do alvo.' },
  entrainment: { id: 'entrainment', name: 'Entrainment', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'entrainment', description: 'Força o alvo a copiar a sua habilidade.' },
  psychup: { id: 'psychup', name: 'Psych Up', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'psych_up', description: 'Copia todas as mudanças de atributo do alvo.' },
  powertrick: { id: 'powertrick', name: 'Power Trick', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'power_trick', description: 'Troca Ataque e Defesa (usar de novo volta).' },
  guardswap: { id: 'guardswap', name: 'Guard Swap', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'guard_swap', description: 'Troca Defesa e Sp. Defesa com o alvo.' },
  powerswap: { id: 'powerswap', name: 'Power Swap', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'power_swap', description: 'Troca Ataque e Sp. Atk com o alvo.' },
  speedswap: { id: 'speedswap', name: 'Speed Swap', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'speed_swap', description: 'Troca Velocidade com o alvo (estágios).' },
  heartswap: { id: 'heartswap', name: 'Heart Swap', type: 'Psychic', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'heart_swap', description: 'Troca todas as mudanças de atributo com o alvo.' },
  topsyturvy: { id: 'topsyturvy', name: 'Toppsy-Turvy', type: 'Dark', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'topsyturvy', description: 'Inverte todas as mudanças de atributo do alvo.' },
  punishment: { id: 'punishment', name: 'Punishment', type: 'Dark', category: 'special', power: 60, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, description: 'Poder +20 por estágio positivo do alvo (base 60).' },
  storedpower: { id: 'storedpower', name: 'Stored Power', type: 'Psychic', category: 'special', power: 20, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Poder +20 por estágio positivo do usuário (base 20).' },
  powertrip: { id: 'powertrip', name: 'Power Trip', type: 'Dark', category: 'physical', power: 20, accuracy: 100, pp: 10, maxPp: 10, description: 'Poder +20 por estágio positivo do usuário (base 20).' },
  frustration: { id: 'frustration', name: 'Frustration', type: 'Normal', category: 'physical', power: 102, accuracy: 100, pp: 20, maxPp: 20, description: 'Poder conforme a amizade baixa (máx. 102 com amizade 0).' },
  naturalgift: { id: 'naturalgift', name: 'Natural Gift', type: 'Normal', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, description: 'Consome a berry equipada e golpeia com o tipo/poder dela.' },
  present: { id: 'present', name: 'Present', type: 'Normal', category: 'physical', power: 40, accuracy: 90, pp: 15, maxPp: 15, makesContact: false, description: '50% de chance de curar o alvo em 25% do HP em vez de causar dano.' },
  payday: { id: 'payday', name: 'Payday', type: 'Normal', category: 'physical', power: 40, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, description: 'Moedas arremessadas. Sem efeito monetário no PvP.' },
  disable: { id: 'disable', name: 'Disable', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'disable', description: 'Desabilita o último golpe usado pelo alvo por 4 turnos.' },
  wrap: { id: 'wrap', name: 'Wrap', type: 'Normal', category: 'physical', power: 15, accuracy: 85, pp: 20, maxPp: 20, effect: 'trap', description: 'Prende o alvo por 4-5 turnos (1/8 do HP por turno).' },
  firespin: { id: 'firespin', name: 'Fire Spin', type: 'Fire', category: 'special', power: 35, accuracy: 85, pp: 15, maxPp: 15, makesContact: false, effect: 'trap', description: 'Prende o alvo em chamas por 4-5 turnos (1/8 do HP por turno).' },
  whirlpool: { id: 'whirlpool', name: 'Whirlpool', type: 'Water', category: 'special', power: 35, accuracy: 85, pp: 15, maxPp: 15, makesContact: false, effect: 'trap', description: 'Prende o alvo no redemoinho por 4-5 turnos (1/8 do HP por turno).' },
  sandtomb: { id: 'sandtomb', name: 'Sand Tomb', type: 'Ground', category: 'physical', power: 35, accuracy: 85, pp: 15, maxPp: 15, makesContact: false, effect: 'trap', description: 'Prende o alvo na areia por 4-5 turnos (1/8 do HP por turno).' },
  infestation: { id: 'infestation', name: 'Infestation', type: 'Bug', category: 'special', power: 20, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, effect: 'trap', description: 'Prende o alvo por 4-5 turnos (1/8 do HP por turno).' },
  bind: { id: 'bind', name: 'Bind', type: 'Normal', category: 'physical', power: 15, accuracy: 75, pp: 20, maxPp: 20, effect: 'trap', description: 'Prende o alvo por 4-5 turnos (1/8 do HP por turno).' },
  fierydance: { id: 'fierydance', name: 'Fiery Dance', type: 'Fire', category: 'special', power: 80, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'burn', description: 'Dança flamejante de Volcarona. Pode queimar.' },
  featherdance: { id: 'featherdance', name: 'Feather Dance', type: 'Flying', category: 'status', power: 0, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, effect: 'drop_atk', description: 'Dança que reduz drasticamente o Ataque do alvo.' },
  petalblizzard: { id: 'petalblizzard', name: 'Petal Blizzard', type: 'Grass', category: 'physical', power: 65, accuracy: 100, pp: 15, maxPp: 15, makesContact: false, isSpread: true, description: 'Tempestade de pétalas em área (-versa dança).' },
  relicsong: { id: 'relicsong', name: 'Relic Song', type: 'Normal', category: 'special', power: 75, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, effect: 'sleep', description: 'Canto antigo de Meloetta. Pode fazer dormir.' },
  // === Gen 7 (SM/USUM) que faltavam ===
  shoreup: { id: 'shoreup', name: 'Shore Up', type: 'Ground', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, effect: 'heal', description: 'Cura metade do HP (HP cheio em Tempestade de Areia).' },
  highhorsepower: { id: 'highhorsepower', name: 'High Horsepower', type: 'Ground', category: 'physical', power: 95, accuracy: 95, pp: 10, maxPp: 10, description: 'Investida colossal de 95 de poder.' },
  dragonhammer: { id: 'dragonhammer', name: 'Dragon Hammer', type: 'Dragon', category: 'physical', power: 90, accuracy: 100, pp: 15, maxPp: 15, description: 'Martelada draconiana de 90 de poder.' },
  brutalswing: { id: 'brutalswing', name: 'Brutal Swing', type: 'Normal', category: 'physical', power: 60, accuracy: 100, pp: 20, maxPp: 20, makesContact: false, description: 'Golpe giratório em área de 60 de poder.' },
  accelerock: { id: 'accelerock', name: 'Accelerock', type: 'Rock', category: 'physical', power: 40, accuracy: 100, pp: 20, maxPp: 20, priority: 1, description: 'Ataque rápido de pedra (Prioridade +1).' },
  shadowbone: { id: 'shadowbone', name: 'Shadow Bone', type: 'Ghost', category: 'physical', power: 85, accuracy: 100, pp: 10, maxPp: 10, description: 'Ossada espectral de 85 de poder.' },
  zingzap: { id: 'zingzap', name: 'Zing Zap', type: 'Electric', category: 'physical', power: 80, accuracy: 100, pp: 10, maxPp: 10, effect: 'flinch', description: 'Choque que pode fazer o alvo recuar.' },
  lunge: { id: 'lunge', name: 'Lunge', type: 'Bug', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_atk', description: 'Investida que pode reduzir o Ataque do alvo.' },
  firelash: { id: 'firelash', name: 'Fire Lash', type: 'Fire', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_def', description: 'Chicotada de chamas que pode reduzir a Defesa do alvo.' },
  tropkick: { id: 'tropkick', name: 'Trop Kick', type: 'Grass', category: 'physical', power: 70, accuracy: 100, pp: 15, maxPp: 15, effect: 'drop_atk', description: 'Chute tropical que pode reduzir Ataque/Sp. Atk do alvo.' },
  icehammer: { id: 'icehammer', name: 'Ice Hammer', type: 'Ice', category: 'physical', power: 100, accuracy: 90, pp: 10, maxPp: 10, priority: -3, description: 'Martelada de gelo pesada (Prioridade -3).' },
  stompingtantrum: { id: 'stompingtantrum', name: 'Stomping Tantrum', type: 'Ground', category: 'physical', power: 75, accuracy: 100, pp: 10, maxPp: 10, description: 'Pisada furiosa de 75 de poder.' },
  throatchop: { id: 'throatchop', name: 'Throat Chop', type: 'Dark', category: 'physical', power: 80, accuracy: 100, pp: 15, maxPp: 15, description: 'Golpe na garganta de 80 de poder.' },
  pollenpuff: { id: 'pollenpuff', name: 'Pollen Puff', type: 'Bug', category: 'special', power: 90, accuracy: 100, pp: 15, maxPp: 15, description: 'Explosão de pólen de 90 de poder.' },
  anchorshot: { id: 'anchorshot', name: 'Anchor Shot', type: 'Steel', category: 'physical', power: 80, accuracy: 100, pp: 20, maxPp: 20, effect: 'trap', description: 'Âncora que prende o alvo por vários turnos.' },
  spiritshackle: { id: 'spiritshackle', name: 'Spirit Shackle', type: 'Ghost', category: 'physical', power: 80, accuracy: 100, pp: 10, maxPp: 10, effect: 'trap', description: 'Correntes espectrais que prendem o alvo (Decidueye).' },
  darkestlariat: { id: 'darkestlariat', name: 'Darkest Lariat', type: 'Dark', category: 'physical', power: 85, accuracy: 100, pp: 10, maxPp: 10, description: 'Lariat sombrio de 85 de poder.' },
  sparklingaria: { id: 'sparklingaria', name: 'Sparkling Aria', type: 'Water', category: 'special', power: 90, accuracy: 100, pp: 10, maxPp: 10, makesContact: false, description: 'Ária aquática de 90 de poder (Primarina).' },
  toxicthread: { id: 'toxicthread', name: 'Toxic Thread', type: 'Poison', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'poison', description: 'Fio venenoso que envenena o alvo e reduz sua Velocidade.' },
  clangingscales: { id: 'clangingscales', name: 'Clanging Scales', type: 'Dragon', category: 'special', power: 110, accuracy: 100, pp: 5, maxPp: 5, makesContact: false, effect: 'drop_self_spa', description: 'Escamas ruidosas (Kommo-o) que reduzem o Sp. Atk do usuário.' },
  multattack: { id: 'multattack', name: 'Multi-Attack', type: 'Normal', category: 'physical', power: 120, accuracy: 100, pp: 10, maxPp: 10, description: 'Ataque do tipo da memória equipada (Silvally).' },
  mindblown: { id: 'mindblown', name: 'Mind Blown', type: 'Fire', category: 'special', power: 150, accuracy: 100, pp: 5, maxPp: 5, effect: 'recoil', description: 'Explosão colossal com recuo pesado (Blacephalon).' },
  plasmafists: { id: 'plasmafists', name: 'Plasma Fists', type: 'Electric', category: 'physical', power: 100, accuracy: 100, pp: 15, maxPp: 15, effect: 'electric_terrain', description: 'Punhos de plasma que eletrificam o campo (Zeraora).' },
  photongeyser: { id: 'photongeyser', name: 'Photon Geyser', type: 'Psychic', category: 'special', power: 100, accuracy: 100, pp: 5, maxPp: 5, description: 'Raios de fótons (Necrozma).' },
  beakblast: { id: 'beakblast', name: 'Beak Blast', type: 'Flying', category: 'physical', power: 100, accuracy: 100, pp: 15, maxPp: 15, description: 'Bicada abrasiva de 100 de poder.' },
  psychicfangs: { id: 'psychicfangs', name: 'Psychic Fangs', type: 'Psychic', category: 'physical', power: 85, accuracy: 100, pp: 10, maxPp: 10, description: 'Presas psíquicas de 85 de poder.' },
  spectralthief: { id: 'spectralthief', name: 'Spectral Thief', type: 'Ghost', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, description: 'Golpe espectral que rouba bônus do alvo (Marshadow).' },
  tearfullook: { id: 'tearfullook', name: 'Tearful Look', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 20, maxPp: 20, effect: 'drop_atk', description: 'Olhar lacrimoso que reduz Ataque/Sp. Atk do alvo.' },
  firstimpression: { id: 'firstimpression', name: 'First Impression', type: 'Bug', category: 'physical', power: 90, accuracy: 100, pp: 10, maxPp: 10, priority: 3, description: 'Ataque inicial devastador (Prioridade +3; no cânone só no 1º turno).' },
  banefulbunker: { id: 'banefulbunker', name: 'Baneful Bunker', type: 'Poison', category: 'status', power: 0, accuracy: 100, pp: 10, maxPp: 10, priority: 4, effect: 'protect', description: 'Barreira venenosa que protege o usuário (Prioridade +4).' },
  doubleironbash: { id: 'doubleironbash', name: 'Double Iron Bash', type: 'Steel', category: 'physical', power: 60, accuracy: 100, pp: 5, maxPp: 5, multiHit: { min: 2, max: 2 }, description: 'Punhos de ferro que golpeiam 2 vezes (Melmetal).' },
};

export type TwoTurnSemiInvulnerable = 'air' | 'ground' | 'water' | 'shadow';

export interface TwoTurnMoveConfig {
  semiInvulnerable: TwoTurnSemiInvulnerable | null;
  sunInstant?: boolean;
  rainInstant?: boolean;
  bypassProtect?: boolean;
  chargeBoost?: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }>;
  chargeMsg: string;
  chargeMsgEn: string;
}

export const TWO_TURN_MOVE_CONFIGS: Record<string, TwoTurnMoveConfig> = {
  solarbeam: {
    semiInvulnerable: null,
    sunInstant: true,
    chargeMsg: 'absorveu luz solar!',
    chargeMsgEn: 'absorbed sunlight!',
  },
  solarblade: {
    semiInvulnerable: null,
    sunInstant: true,
    chargeMsg: 'acumulou energia solar na lâmina!',
    chargeMsgEn: 'gathered solar energy in its blade!',
  },
  geomancy: {
    semiInvulnerable: null,
    chargeMsg: 'está canalizando a energia de Geomancy!',
    chargeMsgEn: 'is channeling Geomancy energy!',
  },
  fly: {
    semiInvulnerable: 'air',
    chargeMsg: 'voou alto nos céus!',
    chargeMsgEn: 'flew up high into the sky!',
  },
  bounce: {
    semiInvulnerable: 'air',
    chargeMsg: 'saltou altíssimo no ar!',
    chargeMsgEn: 'leaped high into the air!',
  },
  dig: {
    semiInvulnerable: 'ground',
    chargeMsg: 'cavou um túnel subterrâneo!',
    chargeMsgEn: 'dug a tunnel underground!',
  },
  dive: {
    semiInvulnerable: 'water',
    chargeMsg: 'mergulhou nas profundezas!',
    chargeMsgEn: 'dived into the depths!',
  },
  phantomforce: {
    semiInvulnerable: 'shadow',
    bypassProtect: true,
    chargeMsg: 'desapareceu nas sombras!',
    chargeMsgEn: 'vanished into the shadows!',
  },
  shadowforce: {
    semiInvulnerable: 'shadow',
    bypassProtect: true,
    chargeMsg: 'sumiu em uma fenda sombria!',
    chargeMsgEn: 'disappeared into a dark rift!',
  },
  skyattack: {
    semiInvulnerable: null,
    chargeMsg: 'foi envolvido por uma aura cortante nos céus!',
    chargeMsgEn: 'was wrapped in a cutting aura in the skies!',
  },
  razorwind: {
    semiInvulnerable: null,
    chargeMsg: 'concentrou um redemoinho cortante!',
    chargeMsgEn: 'whirled up a cutting gust!',
  },
  skullbash: {
    semiInvulnerable: null,
    chargeBoost: { def: 1 },
    chargeMsg: 'abaixou a cabeça e elevou a Defesa (+1 Def)!',
    chargeMsgEn: 'lowered its head and raised its Defense (+1 Def)!',
  },
  freezeshock: {
    semiInvulnerable: null,
    chargeMsg: 'preparou uma descarga glacial elétrica!',
    chargeMsgEn: 'prepared an icy electrical discharge!',
  },
  iceburn: {
    semiInvulnerable: null,
    chargeMsg: 'concentrou uma chama congelante!',
    chargeMsgEn: 'concentrated a freezing flame!',
  },
};

export function normalizeMoveKey(move: Pick<Move, 'id' | 'name'>): string {
  const idKey = (move.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (TWO_TURN_MOVE_CONFIGS[idKey]) return idKey;
  return (move.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function getTwoTurnMoveConfig(move: Pick<Move, 'id' | 'name'>): TwoTurnMoveConfig | null {
  const key = normalizeMoveKey(move);
  return TWO_TURN_MOVE_CONFIGS[key] || null;
}

export function canHitSemiInvulnerable(
  move: Pick<Move, 'id' | 'name' | 'category'>,
  semiInvuln: TwoTurnSemiInvulnerable | null | undefined,
  attackerAbility?: string,
  defenderAbility?: string
): boolean {
  if (!semiInvuln) return true;
  if (/no guard/i.test(attackerAbility || '') || /no guard/i.test(defenderAbility || '')) return true;
  const key = (move.id || move.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (semiInvuln === 'air') {
    return ['thunder', 'hurricane', 'gust', 'twister', 'skyuppercut', 'smackdown', 'thousandarrows'].includes(key);
  }
  if (semiInvuln === 'ground') {
    return ['earthquake', 'magnitude', 'fissure'].includes(key);
  }
  if (semiInvuln === 'water') {
    return ['surf', 'whirlpool'].includes(key);
  }
  // 'shadow' avoids everything except No Guard
  return false;
}

export function isDoubleDamageVsSemiInvulnerable(
  move: Pick<Move, 'id' | 'name'>,
  semiInvuln: TwoTurnSemiInvulnerable | null | undefined
): boolean {
  if (!semiInvuln) return false;
  const key = (move.id || move.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (semiInvuln === 'ground' && ['earthquake', 'magnitude'].includes(key)) return true;
  if (semiInvuln === 'water' && ['surf', 'whirlpool'].includes(key)) return true;
  if (semiInvuln === 'air' && ['gust', 'twister'].includes(key)) return true;
  return false;
}

export const Z_MOVES: Record<string, Move> = {
  Electric: { id: 'z_electric', name: 'Gigavolt Havoc (Z)', type: 'Electric', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Elétrico Supremo!' },
  Fire: { id: 'z_fire', name: 'Inferno Overdrive (Z)', type: 'Fire', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move de Fogo Supremo!' },
  Water: { id: 'z_water', name: 'Hydro Vortex (Z)', type: 'Water', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Aquático Supremo!' },
  Grass: { id: 'z_grass', name: 'Bloom Doom (Z)', type: 'Grass', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move de Planta Supremo!' },
  Ice: { id: 'z_ice', name: 'Subzero Slammer (Z)', type: 'Ice', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Glacial Supremo!' },
  Fighting: { id: 'z_fighting', name: 'All-Out Pummeling (Z)', type: 'Fighting', category: 'physical', power: 185, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move Lutador Supremo!' },
  Poison: { id: 'z_poison', name: 'Acid Downpour (Z)', type: 'Poison', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Venenoso Supremo!' },
  Ground: { id: 'z_ground', name: 'Tectonic Rage (Z)', type: 'Ground', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Terrestre Supremo!' },
  Flying: { id: 'z_flying', name: 'Supersonic Skystrike (Z)', type: 'Flying', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move Aéreo Supremo!' },
  Psychic: { id: 'z_psychic', name: 'Shattered Psyche (Z)', type: 'Psychic', category: 'special', power: 185, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Psíquico Supremo!' },
  Bug: { id: 'z_bug', name: 'Savage Spin-Out (Z)', type: 'Bug', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move Inseto Supremo!' },
  Rock: { id: 'z_rock', name: 'Continental Crush (Z)', type: 'Rock', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Rochoso Supremo!' },
  Ghost: { id: 'z_ghost', name: 'Never-Ending Nightmare (Z)', type: 'Ghost', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Fantasma Supremo!' },
  Dragon: { id: 'z_dragon', name: 'Devastating Drake (Z)', type: 'Dragon', category: 'special', power: 190, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Dracônico Supremo!' },
  Dark: { id: 'z_dark', name: 'Black Hole Eclipse (Z)', type: 'Dark', category: 'special', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Sombrio Supremo!' },
  Steel: { id: 'z_steel', name: 'Corkscrew Crash (Z)', type: 'Steel', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move Metálico Supremo!' },
  Fairy: { id: 'z_fairy', name: 'Twinkle Tackle (Z)', type: 'Fairy', category: 'special', power: 175, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move Feérico Supremo!' },
  Normal: { id: 'z_normal', name: 'Breakneck Blitz (Z)', type: 'Normal', category: 'physical', power: 175, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move Supremo!' },
};

// Z-Moves exclusivos de espécie (Gen7): chave = cristal normalizado -> golpe Z signature
export const EXCLUSIVE_Z_MOVES: Record<string, Move> = {
  primariumz: { id: 'z_oceanicoperetta', name: 'Oceanic Operetta (Z)', type: 'Water', category: 'special', power: 195, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo da Primarina!' },
  inciniumz: { id: 'z_maliciousmoonsault', name: 'Malicious Moonsault (Z)', type: 'Fighting', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move exclusivo do Incineroar!' },
  deciduimz: { id: 'z_sinisterarrowraid', name: 'Sinister Arrow Raid (Z)', type: 'Ghost', category: 'physical', power: 180, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo do Decidueye!' },
  snorlaziumz: { id: 'z_pulverizingpancake', name: 'Pulverizing Pancake (Z)', type: 'Normal', category: 'physical', power: 200, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move exclusivo do Snorlax!' },
  pikashuniumz: { id: 'z_10000000voltthunderbolt', name: '10,000,000 Volt Thunderbolt (Z)', type: 'Electric', category: 'special', power: 195, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo do Pikachu!' },
  eeveeiumz: { id: 'z_extremeevoboost', name: 'Extreme Evoboost (Z)', type: 'Normal', category: 'status', power: 0, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, effect: 'buff_all', description: 'Z-Move exclusivo do Eevee: todos os atributos sobem!' },
  mimikiumz: { id: 'z_letssnuggleforever', name: "Let's Snuggle Forever (Z)", type: 'Fairy', category: 'physical', power: 190, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: "Z-Move exclusivo do Mimikyu!" },
  marshadiumz: { id: 'z_soulstealing7starstrike', name: 'Soul-Stealing 7-Star Strike (Z)', type: 'Fighting', category: 'physical', power: 195, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move exclusivo do Marshadow!' },
  kommoniumz: { id: 'z_clangoroussoulblaze', name: 'Clangorous Soulblaze (Z)', type: 'Dragon', category: 'special', power: 185, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo do Kommo-o!' },
  lycaniumz: { id: 'z_splinteredstormshards', name: 'Splintered Stormshards (Z)', type: 'Rock', category: 'physical', power: 190, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move exclusivo do Lycanroc!' },
  aloraichiumz: { id: 'z_stokedsparksurfer', name: 'Stoked Sparksurfer (Z)', type: 'Electric', category: 'special', power: 175, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo do Raichu de Alola!' },
  tapuniumz: { id: 'z_guardianofalola', name: 'Guardian of Alola (Z)', type: 'Fairy', category: 'special', power: 175, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo dos Tapus!' },
  mewniumz: { id: 'z_genesisupernova', name: 'Genesis Supernova (Z)', type: 'Psychic', category: 'special', power: 195, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move exclusivo do Mew!' },
  solganiumz: { id: 'z_searingsunrazesmash', name: 'Searing Sunraze Smash (Z)', type: 'Steel', category: 'physical', power: 200, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move de Solgaleo e Necrozma-Dusk Mane!' },
  lunaliumz: { id: 'z_menacingmoonrazemaelstrom', name: 'Menacing Moonraze Maelstrom (Z)', type: 'Ghost', category: 'special', power: 200, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move de Lunala e Necrozma-Dawn Wings!' },
  ultranecroziumz: { id: 'z_lightthatburnsthesky', name: 'Light That Burns the Sky (Z)', type: 'Psychic', category: 'special', power: 200, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: false, description: 'Z-Move supremo do Ultra Necrozma!' },
  genesectz: { id: 'z_aczincerate', name: 'Ac-Zincerate (Z)', type: 'Normal', category: 'physical', power: 160, accuracy: 100, pp: 1, maxPp: 1, isZMove: true, makesContact: true, description: 'Z-Move exclusivo do Genesect!' },
};

export const NON_CONTACT_PHYSICAL_MOVE_KEYS = new Set<string>([
  'earthquake',
  'rockslide',
  'stoneedge',
  'rockthrow',
  'rocktomb',
  'rockblast',
  'rockwrecker',
  'smackdown',
  'bulldoze',
  'magnitude',
  'fissure',
  'landswrath',
  'precipiceblades',
  'thousandarrows',
  'thousandwaves',
  'bonemerang',
  'boneclub',
  'bonerush',
  'sandtomb',
  'razorleaf',
  'iceshard',
  'iciclecrash',
  'iciclespear',
  'gunkshot',
  'seedbomb',
  'bulletseed',
  'leafage',
  'petalblizzard',
  'pinmissile',
  'spikecannon',
  'magnetbomb',
  'psychocut',
  'spiritshackle',
  'poltergeist',
  'pyroball',
  'drumbeating',
  'attackorder',
  'barrage',
  'eggbomb',
  'explosion',
  'selfdestruct',
  'fling',
  'freezeshock',
  'naturalgift',
  'present',
  'feint',
  'skyattack',
  'scaleshot',
  'aurawheel',
  'payday',
  'gravapple',
  'flowertrick',
  'saltcure',
  'gigatonhammer',
  'tectonicrage',
  'tectonicragez',
  'continentalcrush',
  'continentalcrushz',
  'subzeroslammer',
  'subzeroslammerz',
  'neverendingnightmare',
  'neverendingnightmarez',
  'devastatingdrake',
  'devastatingdrakez',
  'twinkletackle',
  'twinkletacklez',
  'zground',
  'zrock',
  'zice',
  'zghost',
  'zdragon',
  'zfairy',
  'zfire',
  'zwater',
  'zgrass',
  'zelectric',
  'zpoison',
  'zpsychic',
  'zdark',
]);

export function doesMoveMakeContact(move: Move, attackerAbility?: string): boolean {
  if (move.category !== 'physical') return false;
  if (/long reach/i.test(attackerAbility || '')) return false;
  if (move.makesContact === false) return false;
  const idKey = (move.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const nameKey = (move.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (NON_CONTACT_PHYSICAL_MOVE_KEYS.has(idKey) || NON_CONTACT_PHYSICAL_MOVE_KEYS.has(nameKey)) {
    return false;
  }
  return true;
}

export function protectsFromContactEffects(attackerAbility?: string, attackerItem?: string): boolean {
  const itemKey = (attackerItem || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return /long reach/i.test(attackerAbility || '') || itemKey === 'protectivepads';
}

const Z_CRYSTAL_TYPE_MAP: Record<string, ElementType> = {
  electrium: 'Electric',
  firium: 'Fire',
  waterium: 'Water',
  grassium: 'Grass',
  icium: 'Ice',
  fightinium: 'Fighting',
  poisonium: 'Poison',
  groundium: 'Ground',
  flyinium: 'Flying',
  psychium: 'Psychic',
  buginium: 'Bug',
  rockium: 'Rock',
  ghostium: 'Ghost',
  dragonium: 'Dragon',
  darkinium: 'Dark',
  steelium: 'Steel',
  fairium: 'Fairy',
  normalium: 'Normal',
};

export function isGenericZCrystal(heldItem: string | undefined): boolean {
  const clean = (heldItem || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return false;
  for (const key of Object.keys(Z_CRYSTAL_TYPE_MAP)) {
    if (clean.includes(key)) return false;
  }
  return clean === 'zcrystal';
}

export function resolveZMoveType(heldItem: string | undefined, activeTypes: [ElementType, ElementType?]): ElementType {
  const clean = (heldItem || '').toLowerCase().replace(/[^a-z]/g, '');
  for (const [key, t] of Object.entries(Z_CRYSTAL_TYPE_MAP)) {
    if (clean.includes(key)) return t;
  }
  return activeTypes[0] || 'Normal';
}

function getScaledZPower(baseMovePower: number, fallbackPower: number): number {
  if (!baseMovePower || baseMovePower <= 0) return fallbackPower;
  // Tabela canônica (Showdown sim/dex-moves.ts)
  if (baseMovePower >= 140) return 200;
  if (baseMovePower >= 130) return 195;
  if (baseMovePower >= 120) return 190;
  if (baseMovePower >= 110) return 185;
  if (baseMovePower >= 100) return 180;
  if (baseMovePower >= 90) return 175;
  if (baseMovePower >= 80) return 160;
  if (baseMovePower >= 70) return 140;
  if (baseMovePower >= 60) return 120;
  return 100;
}

/** Golpe-base exigido pelo Z exclusivo (cânone Gen7). 'anydamaging' = qualquer golpe damaging; 'any' = qualquer golpe. */
export const EXCLUSIVE_Z_BASE_MOVES: Record<string, string> = {
  primariumz: 'sparklingaria',
  inciniumz: 'darkestlariat',
  deciduimz: 'spiritshackle',
  snorlaziumz: 'gigaimpact',
  pikashuniumz: 'volttackle',
  eeveeiumz: 'any',
  mimikiumz: 'playrough',
  marshadiumz: 'spectralthief',
  kommoniumz: 'clangingscales',
  lycaniumz: 'stoneedge',
  aloraichiumz: 'surf',
  tapuniumz: 'anydamaging',
  mewniumz: 'psychic',
  solganiumz: 'sunsteelstrike',
  lunaliumz: 'moongeistbeam',
  ultranecroziumz: 'photongeyser',
  genesectz: 'anydamaging',
};

export function isMoveCompatibleWithZCrystal(
  heldItem: string | undefined,
  move: Move,
  allMoves: Move[] = []
): boolean {
  if (!heldItem) return false;
  const crystalKey = (heldItem || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const exclusiveCrystal = EXCLUSIVE_Z_MOVES[crystalKey];
  if (exclusiveCrystal) {
    const requiredBase = EXCLUSIVE_Z_BASE_MOVES[crystalKey];
    if (requiredBase === 'any') return true;
    if (requiredBase === 'anydamaging') return move.category !== 'status' && move.power > 0;
    if (requiredBase) return move.id === requiredBase;
    return exclusiveCrystal.category === 'status' ? true : move.category !== 'status';
  }
  if (isGenericZCrystal(heldItem)) {
    const hasDamaging = allMoves.some((m) => m.category !== 'status' && m.power > 0);
    return hasDamaging ? move.category !== 'status' && move.power > 0 : true;
  }
  const crystalType = resolveZMoveType(heldItem, [move.type]);
  const hasMatchingDamaging = allMoves.some(
    (m) => m.type === crystalType && m.category !== 'status' && m.power > 0
  );
  if (hasMatchingDamaging) {
    return move.type === crystalType && move.category !== 'status' && move.power > 0;
  }
  const hasMatchingAny = allMoves.some((m) => m.type === crystalType);
  if (hasMatchingAny) {
    return move.type === crystalType;
  }
  return allMoves.length === 0 || move.id === allMoves[0]?.id;
}

export function resolveZMoveForMove(
  heldItem: string | undefined,
  baseMove: Move | undefined,
  activeTypes: [ElementType, ElementType?],
  preferPhysical?: boolean
): Move {
  if (!baseMove) {
    return resolveZMoveForSet(heldItem, activeTypes, [], preferPhysical);
  }
  // Cristal exclusivo de espécie: o Z signature vence o genérico (poder fixo, sem escala) — só com o golpe-base certo
  const crystalKey2 = (heldItem || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const exclusiveZ = EXCLUSIVE_Z_MOVES[crystalKey2];
  const requiredBase2 = EXCLUSIVE_Z_BASE_MOVES[crystalKey2];
  const baseOk =
    requiredBase2 === 'any' ||
    (requiredBase2 === 'anydamaging' && baseMove.category !== 'status' && baseMove.power > 0) ||
    (requiredBase2 ? baseMove.id === requiredBase2 : exclusiveZ?.category === 'status' || baseMove.category !== 'status');
  if (exclusiveZ && baseOk) {
    return { ...exclusiveZ, description: `${exclusiveZ.description} (Base: ${baseMove.name})` };
  }
  const zType: ElementType = isGenericZCrystal(heldItem)
    ? baseMove.category !== 'status' && baseMove.power > 0
      ? baseMove.type
      : activeTypes[0] || baseMove.type || 'Normal'
    : resolveZMoveType(heldItem, activeTypes);

  const base = Z_MOVES[zType] || Z_MOVES.Normal;
  const category: 'physical' | 'special' =
    baseMove.category !== 'status'
      ? baseMove.category
      : preferPhysical !== undefined
      ? preferPhysical
        ? 'physical'
        : 'special'
      : base.category === 'physical'
      ? 'physical'
      : 'special';

  return {
    ...base,
    category,
    makesContact: category === 'physical' ? base.makesContact !== false : false,
    power: getScaledZPower(baseMove.power, base.power),
    description: `${base.description} (Base: ${baseMove.name})`,
  };
}

export function resolveZMoveForSet(
  heldItem: string | undefined,
  activeTypes: [ElementType, ElementType?],
  moves?: Move[],
  preferPhysical?: boolean
): Move {
  const exclusiveZSet = EXCLUSIVE_Z_MOVES[(heldItem || '').toLowerCase().replace(/[^a-z0-9]/g, '')];
  if (exclusiveZSet) return { ...exclusiveZSet };
  const zType = resolveZMoveType(heldItem, activeTypes);
  const base = Z_MOVES[zType] || Z_MOVES.Normal;
  const matchingMoves = (moves || []).filter((m) => m.type === zType && m.category !== 'status');
  let category: 'physical' | 'special' = base.category === 'physical' ? 'physical' : 'special';
  let bestPower = base.power;
  if (matchingMoves.length > 0) {
    const physCount = matchingMoves.filter((m) => m.category === 'physical').length;
    const specCount = matchingMoves.filter((m) => m.category === 'special').length;
    if (physCount !== specCount) {
      category = physCount > specCount ? 'physical' : 'special';
    } else if (preferPhysical !== undefined) {
      category = preferPhysical ? 'physical' : 'special';
    }
    const maxBase = Math.max(...matchingMoves.map((m) => m.power || 0));
    bestPower = getScaledZPower(maxBase, base.power);
  } else if (preferPhysical !== undefined) {
    category = preferPhysical ? 'physical' : 'special';
  }
  return {
    ...base,
    category,
    makesContact: category === 'physical' ? base.makesContact !== false : false,
    power: bestPower,
  };
}
