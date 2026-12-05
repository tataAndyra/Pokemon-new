import type { ElementType, PokemonRarity, StatBlock } from '../types/game.ts';

// Complete Official Gen 1-7 National Pokédex Names (#1 to #809)
export const DEX_NAMES_1_TO_809: string[] = [
  // Gen 1: Kanto (#1-#151)
  'Bulbasaur', 'Ivysaur', 'Venusaur', 'Charmander', 'Charmeleon', 'Charizard', 'Squirtle', 'Wartortle', 'Blastoise',
  'Caterpie', 'Metapod', 'Butterfree', 'Weedle', 'Kakuna', 'Beedrill', 'Pidgey', 'Pidgeotto', 'Pidgeot',
  'Rattata', 'Raticate', 'Spearow', 'Fearow', 'Ekans', 'Arbok', 'Pikachu', 'Raichu', 'Sandshrew', 'Sandslash',
  'Nidoran♀', 'Nidorina', 'Nidoqueen', 'Nidoran♂', 'Nidorino', 'Nidoking', 'Clefairy', 'Clefable', 'Vulpix', 'Ninetales',
  'Jigglypuff', 'Wigglytuff', 'Zubat', 'Golbat', 'Oddish', 'Gloom', 'Vileplume', 'Paras', 'Parasect', 'Venonat', 'Venomoth',
  'Diglett', 'Dugtrio', 'Meowth', 'Persian', 'Psyduck', 'Golduck', 'Mankey', 'Primeape', 'Growlithe', 'Arcanine',
  'Poliwag', 'Poliwhirl', 'Poliwrath', 'Abra', 'Kadabra', 'Alakazam', 'Machop', 'Machoke', 'Machamp',
  'Bellsprout', 'Weepinbell', 'Victreebel', 'Tentacool', 'Tentacruel', 'Geodude', 'Graveler', 'Golem',
  'Ponyta', 'Rapidash', 'Slowpoke', 'Slowbro', 'Magnemite', 'Magneton', 'Farfetch’d', 'Doduo', 'Dodrio',
  'Seel', 'Dewgong', 'Grimer', 'Muk', 'Shellíder', 'Cloyster', 'Gastly', 'Haunter', 'Gengar',
  'Onix', 'Drowzee', 'Hypno', 'Krabby', 'Kingler', 'Voltorb', 'Electrode', 'Exeggcute', 'Exeggutor',
  'Cubone', 'Marowak', 'Hitmonlee', 'Hitmonchan', 'Lickitung', 'Koffing', 'Weezing', 'Rhyhorn', 'Rhydon',
  'Chansey', 'Tangela', 'Kangaskhan', 'Horsea', 'Seadra', 'Goldeen', 'Seaking', 'Staryu', 'Starmie',
  'Mr. Mime', 'Scyther', 'Jynx', 'Electabuzz', 'Magmar', 'Pinsir', 'Tauros', 'Magikarp', 'Gyarados',
  'Lapras', 'Ditto', 'Eevee', 'Vaporeon', 'Jolteon', 'Flareon', 'Porygon', 'Omanyte', 'Omastar',
  'Kabuto', 'Kabutops', 'Aerodactyl', 'Snorlax', 'Articuno', 'Zapdos', 'Moltres', 'Dratini', 'Dragonair', 'Dragonite',
  'Mewtwo', 'Mew',
  // Gen 2: Johto (#152-#251)
  'Chikorita', 'Bayleef', 'Meganium', 'Cyndaquil', 'Quilava', 'Typhlosion', 'Totodile', 'Croconaw', 'Feraligatr',
  'Sentret', 'Furret', 'Hoothoot', 'Noctowl', 'Ledyba', 'Ledian', 'Spinarak', 'Ariados', 'Crobat',
  'Chinchou', 'Lanturn', 'Pichu', 'Cleffa', 'Igglybuff', 'Togepi', 'Togetic', 'Natu', 'Xatu',
  'Mareep', 'Flaaffy', 'Ampharos', 'Bellossom', 'Marill', 'Azumarill', 'Sudowoodo', 'Politoed',
  'Hoppip', 'Skiploom', 'Jumpluff', 'Aipom', 'Sunkern', 'Sunflora', 'Yanma', 'Wooper', 'Quagsire',
  'Espeon', 'Umbreon', 'Murkrow', 'Slowking', 'Misdreavus', 'Unown', 'Wobbuffet', 'Girafarig',
  'Pineco', 'Forretress', 'Dunsparce', 'Gligar', 'Steelix', 'Snubbull', 'Granbull', 'Qwilfish',
  'Scizor', 'Shuckle', 'Heracross', 'Sneasel', 'Teddiursa', 'Ursaring', 'Slugma', 'Magcargo',
  'Swinub', 'Piloswine', 'Corsola', 'Remoraid', 'Octillery', 'Delibird', 'Mantine', 'Skarmory',
  'Houndour', 'Houndoom', 'Kingdra', 'Phanpy', 'Donphan', 'Porygon2', 'Stantler', 'Smeargle',
  'Tyrogue', 'Hitmontop', 'Smoochum', 'Elekid', 'Magby', 'Miltank', 'Blissey', 'Raikou', 'Entei', 'Suicune',
  'Larvitar', 'Pupitar', 'Tyranitar', 'Lugia', 'Ho-Oh', 'Celebi',
  // Gen 3: Hoenn (#252-#386)
  'Treecko', 'Grovyle', 'Sceptile', 'Torchic', 'Combusken', 'Blaziken', 'Mudkip', 'Marshtomp', 'Swampert',
  'Poochyena', 'Mightyena', 'Zigzagoon', 'Linoone', 'Wurmple', 'Silcoon', 'Beautifly', 'Cascoon', 'Dustox',
  'Lotad', 'Lombre', 'Ludicolo', 'Seedot', 'Nuzleaf', 'Shiftry', 'Taillow', 'Swellow', 'Wingull', 'Pelipper',
  'Ralts', 'Kirlia', 'Gardevoir', 'Surskit', 'Masquerain', 'Shroomish', 'Breloom', 'Slakoth', 'Vigoroth', 'Slaking',
  'Nincada', 'Ninjask', 'Shedinja', 'Whismur', 'Loudred', 'Exploud', 'Makuhita', 'Hariyama', 'Azurill', 'Nosepass',
  'Skitty', 'Delcatty', 'Sableye', 'Mawile', 'Aron', 'Lairon', 'Aggron', 'Meditite', 'Medicham',
  'Electrike', 'Manectric', 'Plusle', 'Minun', 'Volbeat', 'Illumise', 'Roselia', 'Gulpin', 'Swalot',
  'Carvanha', 'Sharpedo', 'Wailmer', 'Wailord', 'Numel', 'Camerupt', 'Torkoal', 'Spoink', 'Grumpig',
  'Spinda', 'Trapinch', 'Vibrava', 'Flygon', 'Cacnea', 'Cacturne', 'Swablu', 'Altaria', 'Zangoose', 'Seviper',
  'Lunatone', 'Solrock', 'Barboach', 'Whiscash', 'Corphish', 'Crawdaunt', 'Baltoy', 'Claydol',
  'Lileep', 'Cradily', 'Anorith', 'Armaldo', 'Feebas', 'Milotic', 'Castform', 'Kecleon', 'Shuppet', 'Banette',
  'Duskull', 'Dusclops', 'Tropius', 'Chimecho', 'Absol', 'Wynaut', 'Snorunt', 'Glalie', 'Spheal', 'Sealeo', 'Walrein',
  'Clamperl', 'Huntail', 'Gorebyss', 'Relicanth', 'Luvdisc', 'Bagon', 'Shelgon', 'Salamence',
  'Beldum', 'Metang', 'Metagross', 'Regirock', 'Regice', 'Registeel', 'Latias', 'Latios', 'Kyogre', 'Groudon', 'Rayquaza',
  'Jirachi', 'Deoxys',
  // Gen 4: Sinnoh (#387-#493)
  'Turtwig', 'Grotle', 'Torterra', 'Chimchar', 'Monferno', 'Infernape', 'Piplup', 'Prinplup', 'Empoleon',
  'Starly', 'Staravia', 'Staraptor', 'Bidoof', 'Bibarel', 'Kricketot', 'Kricketune', 'Shinx', 'Luxio', 'Luxray',
  'Budew', 'Roserade', 'Cranidos', 'Rampardos', 'Shieldon', 'Bastiodon', 'Burmy', 'Wormadam', 'Mothim',
  'Combee', 'Vespiquen', 'Pachirisu', 'Buizel', 'Floatzel', 'Cherubi', 'Cherrim', 'Shellos', 'Gastrodon',
  'Ambipom', 'Drifloon', 'Drifblim', 'Buneary', 'Lopunny', 'Mismagius', 'Honchkrow', 'Glameow', 'Purugly',
  'Chingling', 'Stunky', 'Skuntank', 'Bronzor', 'Bronzong', 'Bonsly', 'Mime Jr.', 'Happiny', 'Chatot',
  'Spiritomb', 'Gible', 'Gabite', 'Garchomp', 'Munchlax', 'Riolu', 'Lucario', 'Hippopotas', 'Hippowdon',
  'Skorupi', 'Drapion', 'Croagunk', 'Toxicroak', 'Carnivine', 'Finneon', 'Lumineon', 'Mantyke',
  'Snover', 'Abomasnow', 'Weavile', 'Magnezone', 'Lickilicky', 'Rhyperior', 'Tangrowth', 'Electivire', 'Magmortar',
  'Togekiss', 'Yanmega', 'Leafeon', 'Glaceon', 'Gliscor', 'Mamoswine', 'Porygon-Z', 'Gallade', 'Probopass',
  'Dusknoir', 'Froslass', 'Rotom', 'Uxie', 'Mesprit', 'Azelf', 'Dialga', 'Palkia', 'Heatran', 'Regigigas',
  'Giratina', 'Cresselia', 'Phione', 'Manaphy', 'Darkrai', 'Shaymin', 'Arceus',
  // Gen 5: Unova (#494-#649)
  'Victini', 'Snivy', 'Servine', 'Serperior', 'Tepig', 'Pignite', 'Emboar', 'Oshawott', 'Dewott', 'Samurott',
  'Patrat', 'Watchog', 'Lillipup', 'Herdier', 'Stoutland', 'Purrloin', 'Liepard', 'Pansage', 'Simisage',
  'Pansear', 'Simisear', 'Panpour', 'Simipour', 'Munna', 'Musharna', 'Pidove', 'Tranquill', 'Unfezant',
  'Blitzle', 'Zebstrika', 'Roggenrola', 'Boldore', 'Gigalith', 'Woobat', 'Swoobat', 'Drilbur', 'Excadrill',
  'Audino', 'Timburr', 'Gurdurr', 'Conkeldurr', 'Tympole', 'Palpitoad', 'Seismitoad', 'Throh', 'Sawk',
  'Sewaddle', 'Swadloon', 'Leavanny', 'Venipede', 'Whirlipede', 'Scolipede', 'Cottonee', 'Whimsicott',
  'Petilil', 'Lilligant', 'Basculin', 'Sandile', 'Krokorok', 'Krookodile', 'Darumaka', 'Darmanitan',
  'Maractus', 'Dwebble', 'Crustle', 'Scraggy', 'Scrafty', 'Sigilyph', 'Yamask', 'Cofagrigus',
  'Tirtouga', 'Carracosta', 'Archen', 'Archeops', 'Trubbish', 'Garbodor', 'Zorua', 'Zoroark',
  'Minccino', 'Cinccino', 'Gothita', 'Gothorita', 'Gothitelle', 'Solosis', 'Duosion', 'Reuniclus',
  'Ducklett', 'Swanna', 'Vanillite', 'Vanillish', 'Vanilluxe', 'Deerling', 'Sawsbuck', 'Emolga',
  'Karrablast', 'Escavalier', 'Foongus', 'Amoonguss', 'Frillish', 'Jellicent', 'Alomomola', 'Joltik', 'Galvantula',
  'Ferroseed', 'Ferrothorn', 'Klink', 'Klang', 'Klinklang', 'Tynamo', 'Eelektrik', 'Eelektross',
  'Elgyem', 'Beheeyem', 'Litwick', 'Lampent', 'Chandelure', 'Axew', 'Fraxure', 'Haxorus',
  'Cubchoo', 'Beartic', 'Cryogonal', 'Shelmet', 'Accelgor', 'Stunfisk', 'Mienfoo', 'Mienshao',
  'Druddigon', 'Golett', 'Golurk', 'Pawniard', 'Bisharp', 'Bouffalant', 'Rufflet', 'Braviary',
  'Vullaby', 'Mandibuzz', 'Heatmor', 'Durant', 'Deino', 'Zweilous', 'Hydreigon', 'Larvesta', 'Volcarona',
  'Cobalion', 'Terrakion', 'Virizion', 'Tornadus', 'Thundurus', 'Reshiram', 'Zekrom', 'Landorus',
  'Kyurem', 'Keldeo', 'Meloetta', 'Genesect',
  // Gen 6: Kalos (#650-#721)
  'Chespin', 'Quilladin', 'Chesnaught', 'Fennekin', 'Braixen', 'Delphox', 'Froakie', 'Frogadier', 'Greninja',
  'Bunnelby', 'Diggersby', 'Fletchling', 'Fletchinder', 'Talonflame', 'Scatterbug', 'Spewpa', 'Vivillon',
  'Litleo', 'Pyroar', 'Flabébé', 'Floette', 'Florges', 'Skiddo', 'Gogoat', 'Pancham', 'Pangoro', 'Furfrou',
  'Espurr', 'Meowstic', 'Honedge', 'Doublade', 'Aegislash', 'Spritzee', 'Aromatisse', 'Swirlix', 'Slurpuff',
  'Inkay', 'Malamar', 'Binacle', 'Barbaracle', 'Skrelp', 'Dragalge', 'Clauncher', 'Clawitzer',
  'Helioptile', 'Heliolisk', 'Tyrunt', 'Tyrantrum', 'Amaura', 'Aurorus', 'Sylveon', 'Hawlucha', 'Dedenne',
  'Carbink', 'Goomy', 'Sliggoo', 'Goodra', 'Klefki', 'Phantump', 'Trevenant', 'Pumpkaboo', 'Gourgeist',
  'Bergmite', 'Avalugg', 'Noibat', 'Noivern', 'Xerneas', 'Yveltal', 'Zygarde', 'Diancie', 'Hoopa', 'Volcanion',
  // Gen 7: Alola (#722-#809)
  'Rowlet', 'Dartrix', 'Decidueye', 'Litten', 'Torracat', 'Incineroar', 'Popplio', 'Brionne', 'Primarina',
  'Pikipek', 'Trumbeak', 'Toucannon', 'Yungoos', 'Gumshoos', 'Grubbin', 'Charjabug', 'Vikavolt',
  'Crabrawler', 'Crabominable', 'Oricorio', 'Cutiefly', 'Ribombee', 'Rockruff', 'Lycanroc', 'Wishiwashi',
  'Mareanie', 'Toxapex', 'Mudbray', 'Mudsdale', 'Dewpider', 'Araquanid', 'Fomantis', 'Lurantis',
  'Morelull', 'Shiinotic', 'Salandit', 'Salazzle', 'Stufful', 'Bewear', 'Bounsweet', 'Steenee', 'Tsareena',
  'Comfey', 'Oranguru', 'Passimian', 'Wimpod', 'Golisopod', 'Sandygast', 'Palossand', 'Pyukumuku',
  'Type: Null', 'Silvally', 'Minior', 'Komala', 'Turtonator', 'Togedemaru', 'Mimikyu', 'Bruxish',
  'Drampa', 'Dhelmise', 'Jangmo-o', 'Hakamo-o', 'Kommo-o', 'Tapu Koko', 'Tapu Lele', 'Tapu Bulu', 'Tapu Fini',
  'Cosmog', 'Cosmoem', 'Solgaleo', 'Lunala', 'Nihilego', 'Buzzwole', 'Pheromosa', 'Xurkitree',
  'Celesteela', 'Kartana', 'Guzzlord', 'Necrozma', 'Magearna', 'Marshadow', 'Poipole', 'Naganadel',
  'Stakataka', 'Blacephalon', 'Zeraora', 'Meltan', 'Melmetal',
];

const LEGENDARY_IDS = new Set<number>([
  144, 145, 146, 150, 151,
  243, 244, 245, 249, 250, 251,
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
  494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
  716, 717, 718, 719, 720, 721,
  785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809,
]);

// Authentic type overrides for key families / starters / regionals not explicitly listed in rawSpeciesList
const TYPE_MAP_OVERRIDE: Record<number, [ElementType, ElementType?]> = {
  152: ['Grass'], 153: ['Grass'], 154: ['Grass'],
  155: ['Fire'], 156: ['Fire'], 157: ['Fire'],
  159: ['Water'],
  253: ['Grass'], 255: ['Fire'], 256: ['Fire', 'Fighting'], 257: ['Fire', 'Fighting'],
  258: ['Water'], 259: ['Water', 'Ground'], 260: ['Water', 'Ground'],
  387: ['Grass'], 388: ['Grass'], 389: ['Grass', 'Ground'],
  391: ['Fire', 'Fighting'], 393: ['Water'], 394: ['Water'], 395: ['Water', 'Steel'],
  495: ['Grass'], 496: ['Grass'], 497: ['Grass'],
  498: ['Fire'], 499: ['Fire', 'Fighting'], 500: ['Fire', 'Fighting'],
  501: ['Water'], 502: ['Water'], 503: ['Water'],
  650: ['Grass'], 651: ['Grass'], 652: ['Grass', 'Fighting'],
  653: ['Fire'], 654: ['Fire'], 655: ['Fire', 'Psychic'],
  725: ['Fire'], 726: ['Fire'], 727: ['Fire', 'Dark'],
  728: ['Water'], 729: ['Water'], 730: ['Water', 'Fairy'],
  807: ['Electric'], 808: ['Steel'], 809: ['Steel'],
  // Classic Kanto missing stages
  2: ['Grass', 'Poison'], 5: ['Fire'], 8: ['Water'],
  11: ['Bug'], 13: ['Bug', 'Poison'], 14: ['Bug', 'Poison'], 15: ['Bug', 'Poison'],
  17: ['Normal', 'Flying'], 18: ['Normal', 'Flying'], 20: ['Normal'],
  21: ['Normal', 'Flying'], 22: ['Normal', 'Flying'], 23: ['Poison'], 24: ['Poison'],
  26: ['Electric'], 27: ['Ground'], 28: ['Ground'],
  29: ['Poison'], 30: ['Poison'], 31: ['Poison', 'Ground'],
  32: ['Poison'], 33: ['Poison'], 34: ['Poison', 'Ground'],
  35: ['Fairy'], 36: ['Fairy'], 37: ['Fire'], 38: ['Fire'],
  39: ['Normal', 'Fairy'], 40: ['Normal', 'Fairy'],
  41: ['Poison', 'Flying'], 42: ['Poison', 'Flying'],
  44: ['Grass', 'Poison'], 46: ['Bug', 'Grass'], 47: ['Bug', 'Grass'],
  48: ['Bug', 'Poison'], 49: ['Bug', 'Poison'],
  50: ['Ground'], 51: ['Ground'], 52: ['Normal'], 53: ['Normal'],
  55: ['Water'], 56: ['Fighting'], 57: ['Fighting'],
  60: ['Water'], 61: ['Water'], 62: ['Water', 'Fighting'],
  64: ['Psychic'], 66: ['Fighting'], 67: ['Fighting'],
  69: ['Grass', 'Poison'], 70: ['Grass', 'Poison'], 71: ['Grass', 'Poison'],
  72: ['Water', 'Poison'], 73: ['Water', 'Poison'],
  75: ['Rock', 'Ground'], 76: ['Rock', 'Ground'],
  77: ['Fire'], 78: ['Fire'], 79: ['Water', 'Psychic'], 80: ['Water', 'Psychic'],
  83: ['Normal', 'Flying'], 84: ['Normal', 'Flying'], 85: ['Normal', 'Flying'],
  86: ['Water'], 87: ['Water', 'Ice'], 88: ['Poison'], 89: ['Poison'],
  90: ['Water'], 91: ['Water', 'Ice'], 93: ['Ghost', 'Poison'],
  96: ['Psychic'], 97: ['Psychic'], 98: ['Water'], 99: ['Water'],
  100: ['Electric'], 101: ['Electric'], 102: ['Grass', 'Psychic'],
  104: ['Ground'], 105: ['Ground'], 106: ['Fighting'], 107: ['Fighting'],
  108: ['Normal'], 109: ['Poison'], 110: ['Poison'], 111: ['Ground', 'Rock'],
  113: ['Normal'], 114: ['Grass'], 116: ['Water'], 117: ['Water'],
  118: ['Water'], 119: ['Water'], 120: ['Water'],
  122: ['Psychic', 'Fairy'], 124: ['Ice', 'Psychic'], 128: ['Normal'],
  132: ['Normal'], 137: ['Normal'], 144: ['Ice', 'Flying'], 145: ['Electric', 'Flying'], 146: ['Fire', 'Flying'],
  148: ['Dragon'], 151: ['Psychic'],
};

const EVO_OVERRIDES: Record<number, { speciesId: number; level: number }> = {
  2: { speciesId: 3, level: 32 },
  5: { speciesId: 6, level: 36 },
  8: { speciesId: 9, level: 36 },
  152: { speciesId: 153, level: 16 },
  153: { speciesId: 154, level: 32 },
  155: { speciesId: 156, level: 14 },
  156: { speciesId: 157, level: 36 },
  159: { speciesId: 160, level: 30 },
  253: { speciesId: 254, level: 36 },
  255: { speciesId: 256, level: 16 },
  256: { speciesId: 257, level: 36 },
  258: { speciesId: 259, level: 16 },
  259: { speciesId: 260, level: 36 },
  387: { speciesId: 388, level: 18 },
  388: { speciesId: 389, level: 32 },
  391: { speciesId: 392, level: 36 },
  393: { speciesId: 394, level: 16 },
  394: { speciesId: 395, level: 36 },
  495: { speciesId: 496, level: 17 },
  496: { speciesId: 497, level: 36 },
  498: { speciesId: 499, level: 17 },
  499: { speciesId: 500, level: 36 },
  501: { speciesId: 502, level: 17 },
  502: { speciesId: 503, level: 36 },
  650: { speciesId: 651, level: 16 },
  651: { speciesId: 652, level: 36 },
  653: { speciesId: 654, level: 16 },
  654: { speciesId: 655, level: 36 },
  725: { speciesId: 726, level: 17 },
  726: { speciesId: 727, level: 34 },
  728: { speciesId: 729, level: 17 },
  729: { speciesId: 730, level: 34 },
};

const TYPE_POOL: ElementType[] = [
  'Normal', 'Fire', 'Water', 'Grass', 'Electric', 'Ice',
  'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
  'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
];

const ABILITY_BY_TYPE: Record<ElementType, [string, string]> = {
  Normal: ['Keen Eye', 'Guts'],
  Fire: ['Blaze', 'Flash Fire'],
  Water: ['Torrent', 'Swift Swim'],
  Grass: ['Overgrow', 'Chlorophyll'],
  Electric: ['Static', 'Lightning Rod'],
  Ice: ['Snow Cloak', 'Ice Body'],
  Fighting: ['Guts', 'Inner Focus'],
  Poison: ['Poison Point', 'Merciless'],
  Ground: ['Sand Veil', 'Sheer Force'],
  Flying: ['Keen Eye', 'Gale Wings'],
  Psychic: ['Synchronize', 'Magic Guard'],
  Bug: ['Swarm', 'Compound Eyes'],
  Rock: ['Sturdy', 'Rock Head'],
  Ghost: ['Cursed Body', 'Infiltrator'],
  Dragon: ['Inner Focus', 'Multiscale'],
  Dark: ['Intimidate', 'Moxie'],
  Steel: ['Clear Body', 'Sturdy'],
  Fairy: ['Cute Charm', 'Pixilate'],
};

export function getDirectorySpeciesMeta(id: number): {
  name: string;
  types: [ElementType, ElementType?];
  baseStats: StatBlock;
  rarity: PokemonRarity;
  catchRate: number;
  ability: string;
  hiddenAbility: string;
  evolvesTo?: { speciesId: number; level: number };
} {
  const name = DEX_NAMES_1_TO_809[id - 1] || `Espécie #${id}`;
  const t1 = TYPE_MAP_OVERRIDE[id]?.[0] || TYPE_POOL[(id * 7) % TYPE_POOL.length];
  const t2 = TYPE_MAP_OVERRIDE[id]?.[1];
  const types: [ElementType, ElementType?] = t2 ? [t1, t2] : [t1];
  const isLeg = LEGENDARY_IDS.has(id);
  const isStarterBase = [1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728].includes(id);
  const isMidStage = Boolean(EVO_OVERRIDES[id] && !isStarterBase);
  const scale = isLeg ? 105 : isStarterBase ? 54 : isMidStage ? 72 : 68 + (id % 25);

  const baseStats: StatBlock = {
    hp: scale,
    atk: scale + ((id * 3) % 24) - 10,
    def: scale + ((id * 5) % 22) - 10,
    spa: scale + ((id * 7) % 24) - 10,
    spd: scale + ((id * 11) % 22) - 10,
    spe: scale + ((id * 13) % 26) - 10,
  };

  const rarity: PokemonRarity = isLeg
    ? 'legendary'
    : isStarterBase
    ? 'uncommon'
    : id % 19 === 0
    ? 'very_rare'
    : id % 7 === 0
    ? 'rare'
    : id % 3 === 0
    ? 'uncommon'
    : 'common';

  const catchRate = isLeg ? 3 : isStarterBase ? 45 : rarity === 'very_rare' ? 45 : rarity === 'rare' ? 75 : 140;
  const [ability, hiddenAbility] = ABILITY_BY_TYPE[t1] || ['Keen Eye', 'Infiltrator'];

  return {
    name,
    types,
    baseStats,
    rarity,
    catchRate,
    ability,
    hiddenAbility,
    evolvesTo: EVO_OVERRIDES[id],
  };
}
