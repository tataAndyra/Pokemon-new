# Audit: Caves / Dungeons (READ-ONLY)

Data: 2026-04-12  
Fonte: `src/data/worldMaps.ts` (zones + wildPool + portals + npcs + signs), `tmp-all-audit.mjs`, `scripts/auditContent.ts`.  
Nenhum arquivo de código foi alterado.

## Resumo

- `tmp-all-audit.mjs`: **0** problemas estruturais (portais ruins, NPC bloqueando, placa inválida, prédio sem acesso). Isso **não** significa que as caves estão completas — só que o grafo básico está consistente.
- Schema atual de mapa (`WorldMapZone`) **não tem campo de itens no chão** (só `tiles/buildings/signs/npcs/portals/wildPool`). Logo, "itens na cave" não estão modelados no mapa; se o design quiser itens coletáveis no chão, falta suporte de dado/sistema (ou usar NPC gift/interação de tile).
- Nenhum NPC de dungeon tem time declarado no mapa (MapNpc não expõe `team` no schema atual; trainers com time estão principalmente em `interiors.ts` de ginásios). Dungeons parecem sem batalhas de treinador no mapa.

## Kanto

| Zona | Tipo | Entrada (portal de) | Saída/Conexões | Andares/ramificações | Pool | Encontro no piso | NPCs | Sinais | Avaliação | O que falta / sugestão |
|---|---|---|---|---|---:|---:|---:|---:|---|---|
| `kanto_viridian_forest` | ext (floresta) | `kanto_viridian` (N/S), `kanto_pewter` (N/S), `kanto_diglett_cave` | mesma lista | área única, sem andares | 15 | não | 2 | 1 | Ok básica | Adicionar itens (Potion/Antidote/Pokeball) via sistema de item-no-chão; 1-2 treinadores Bug Catcher (Caterpie/Weedle/Kakuna Lv4-7). |
| `kanto_mt_moon` | int 1F | `kanto_route3` (2 portais) | `kanto_route4` (2), `kanto_mt_moon_b1f` (2) | 3 andares (1F/B1F/B2F) | 11 | sim | 5 | 2 | Boa estrutura | Falta loot/itens (Moon Stone, Rare Candy, Escape Rope) e treinadores de fossil/lass. Pool ok para rota 3/4. |
| `kanto_mt_moon_b1f` | int | `kanto_mt_moon` | `kanto_mt_moon_b2f` | ramificação linear | 9 | sim | 2 | 1 | Caixa simples | Adicionar itens (Star Piece, TM/Revive), 1 treinador. |
| `kanto_mt_moon_b2f` | int | `kanto_mt_moon_b1f` | volta B1F | terminal | 8 | sim | 2 | 1 | Falta evento fóssil | Falta escolha de fóssil (Helix/Dome) como NPC/gift (`helixfossil`/`domefossil` não existem em INITIAL_ITEMS; criar itens). Adicionar cientista/Team Rocket. |
| `kanto_diglett_cave` | int | `kanto_route11`, `kanto_viridian_forest` | mesmas | túnel linear | 5 | sim | 1 | 1 | Mínima | Ok como túnel curto; opcional item (Escape Rope). |
| `kanto_rock_tunnel` | int (DARK) | `kanto_route9_10` (4 portais) | `kanto_route9_10` | 1 mapa com múltiplas conexões (sem B1F separado) | 6 | sim | 6 | 3 | Boa base, mas rasa | Cave escura sem andares separados; falta loot (Repel, Escape Rope, Hard Stone), treinadores Hiker com Onix/Machop/Geodude Lv18-23, e HM Flash gate narrativo. |
| `kanto_pokemon_tower_1f` | int | `kanto_lavender` | `kanto_pokemon_tower_2f` | torre 1F-3F+roof | 2 | sim | 1 | 1 | Incompleta | Falta andares 4F-6F (canônico), Silph Scope gate, Cubone/Marowak event, Channelers com Gastly/Haunter Lv20-25, itens (Escape Rope, Elixir). |
| `kanto_pokemon_tower_2f` | int | 1F | 3F | intermediário | 3 | sim | 1 | 0 | Caixa vazia | Sem sinal/loot/treinador. |
| `kanto_pokemon_tower_3f` | int | 2F | roof | intermediário | 3 | sim | 1 | 0 | Caixa vazia | Sem sinal/loot/treinador. |
| `kanto_pokemon_tower_roof` | int | 3F | `kanto_lavender` (atalho) | topo | 0 | não | 1 | 1 | Sem encontro/evento | Falta encontro/evento Mr. Fuji/Marowak; pool vazia. |
| `kanto_rocket_hideout` | int | `kanto_celadon` (2) | `kanto_celadon` | 1 andar (canônico tem B1F-B4F) | 0 | não | 4 | 1 | **Muito incompleta** | Faltam B2F-B4F, puzzle de setas, Giovanni, Lift Key, Silph Scope, treinadores Rocket (Rattata/Zubat/Koffing Lv17-24), itens (Nugget, Rare Candy, TM). |
| `kanto_silph_co_1f` | int | `kanto_saffron` | `kanto_silph_co_2f` | 3 andares só | 0 | não | 1 | 1 | **Muito incompleta** | Canônico tem 11 andares; falta Card Key, rivais, Giovanni, Lapras gift, cientistas/rockets, itens. |
| `kanto_silph_co_2f` | int | 1F | 3F | intermediário | 0 | não | 1 | 0 | Caixa vazia | Sem conteúdo. |
| `kanto_silph_co_3f` | int | 2F | `kanto_saffron` | terminal | 0 | não | 1 | 1 | Caixa vazia | Sem conteúdo. |
| `kanto_power_plant` | int | `kanto_route9_10` | mesma | área única | 6 | sim | 3 | 1 | Falta evento | Falta Zapdos lendário (evento/gift), itens (Thunder Stone, Electric-type TMs), Voltorb/Electrode encontros de item. |
| `kanto_safari_zone` | ext | `kanto_fuchsia` | mesma | área única | 14 | não | 2 | 1 | Rasa | Safari canônica tem 4 áreas (Center/N/E/W) + casa de descanso; falta mecânica de passos/ Safari Balls, itens (HM Surf historicamente, Nuggets), encontros por área. |
| `kanto_seafoam` | ext (entrada) | `kanto_fuchsia`, `kanto_cinnabar` | `kanto_seafoam_b1f` | 5 níveis total | 10 | não | 1 | 2 | Entrada ok | Falta puzzle de pedras/corrente para Articuno. |
| `kanto_seafoam_b1f..b4f` | int | cadeia vertical | cadeia vertical | B1F-B4F | 6-8 | sim | 1-2 | 1 | Linear simples | Falta puzzle boulder/current, Articuno em B4F, itens (Ultra Ball, Water Stone). |
| `kanto_cinnabar_mansion_1f/2f/b1f` | int | `kanto_cinnabar` | cadeia | 3 andares | 4-5 | sim | 2 | 1 | Rasa | Falta puzzle de estátuas/chaves, diário Mewtwo, itens (Fire Stone, TM), treinadores Scientist/Burglar. |
| `kanto_cerulean_cave_1f/2f/b1f` | int | `kanto_cerulean` | cadeia | 3 andares | 7-9 | sim | 1-2 | 1 | Falta evento | Falta Mewtwo (B1F), ladder puzzle completo, itens (Ultra Ball, Max Revive, PP Up), high-level trainers. |
| `kanto_dept_1f..4f` | int | `kanto_celadon` | vertical | 4 andares | 0 | não | 1-2 | 0 | Sem encontros (ok loja) | Faltam andares 5F/rooftop (vending/TMs/gifts), balcões de loja reais por andar, NPCs de serviço. |
| `kanto_victory_road` | int | `kanto_indigo`, `kanto_route22_victory` | mesmas | 1 mapa | 6 | sim | 3 | 1 | Rasa | Canônico tem 3 andares + boulders; falta puzzle, Moltres (ou evento), treinadores fortes (Machoke/Onix/Graveler Lv40-45), itens (Rare Candy, Full Restore, TM). |
| `kanto_route22_victory` | ext (gate) | `kanto_viridian`, `kanto_victory_road` | mesmas | corredor | 11 | não | 2 | 1 | Ok | Revisar se rival battle final está implementada (NPC role?). |
| `sevii_berry_forest` | ext | `sevii_three_island` | volta | área única, dead-end | 6 | não | 3 | 1 | Incompleta | Falta evento Hypno/Lostelle, loot de berries, conexão com resto Sevii. |

## Johto

| Zona | Tipo | Entrada | Saídas | Andares | Pool | Piso | NPCs | Sinais | Avaliação | O que falta / sugestão |
|---|---|---|---|---|---:|---:|---:|---:|---|---|
| `johto_sprout_tower_1f/2f/3f` | int | `johto_violet` | vertical | 3F | 4 cada | sim | 1 | 0-1 | Caixa vazia | Falta Sages (Bellsprout/Gastly Lv3-7), Elder com HM Flash, item Escape Rope. |
| `johto_ruins_of_alph` | int | `johto_violet` | volta | 1 | 1 | sim | 2 | 1 | **Muito incompleta** | Falta puzzles Unown, câmaras, itens; pool só 1 (Unown?) ok mas precisa evento. |
| `johto_slowpoke_well` | int | `johto_ilex` | volta | 1 | 5 | sim | 3 | 1 | Falta evento | Falta Rockets, Kurt, Kings Rock item. |
| `johto_ilex_forest` (verificar) | ext? | — | — | — | — | — | — | — | — | Se não existir mapa dedicado, Ilex é só cidade; canônico precisa floresta com Celebi shrine/Headbutt trees. |
| `johto_union_cave` | — | — | — | — | — | — | — | — | **Ausente** | Cave canônica faltando (Rota 32/33). |
| `johto_dark_cave` | int DARK | `johto_violet`, `johto_route29` | 4 portais | 1 mapa | 8 | sim | 3 | 1 | Base ok | Falta Wobbuffet/Geodude por nível, itens (Black Glasses), conexão Rota 45/46 lado. |
| `johto_burned_tower` | int | `johto_goldenrod` | volta | 1 | 9 | sim | 3 | 1 | Falta evento | Falta B1F, evento beasts (Raikou/Entei/Suicune), Rival, itens (Burn Heal, Antidote). |
| `johto_tin_tower_1f..roof` | int | `johto_goldenrod` | vertical | 4 níveis | 1-3 | sim | 1 | 0-1 | **Muito rasa** | Falta puzzle de bells, Suicune/Ho-Oh event, sages, itens. Roof tem pool 1 (ok para lendário) mas sem evento. |
| `johto_whirl_1f/b1f/b2f` | int | `johto_cianwood`, `johto_olivine` | vertical | 3 níveis | 4 | sim | 1-2 | 0-1 | Rasa | Falta Lugia (B2F), Silver Wing gate, itens. |
| `johto_mt_mortar` | int | `johto_mahogany`, `johto_goldenrod` | 4 portais | 1 mapa | 6 | sim | 2 | 1 | Rasa | Canônico tem múltiplas câmaras/B1F; falta Tyrogue gift, treinadores Karate King. |
| `johto_ice_path` | int | `johto_blackthorn`, `johto_mahogany` | 4 portais | 1 mapa | 8 | sim | 2 | 1 | Rasa | Falta puzzle de gelo deslizante, HM Waterfall gate, itens (Never-Melt Ice). |
| `johto_dragons_den` | int | `johto_blackthorn` | volta | 1 | 4 | sim | 2 | 1 | Rasa | Falta quiz, Dratini gift, Shrine elder, Whirlpool access. |
| `johto_rocket_hq` | int | `johto_mahogany` | volta | 1 | 6 | sim | 4 | 1 | Rasa | Falta B1F-B3F, puzzle senhas, Electrodes, Murkrow, Giovanni-like executive. |
| `johto_lighthouse_1f..top` | int | `johto_olivine` | vertical + saída top | 4 níveis | 0 | não | 1-3 | 0-1 | Sem encontro | Falta Amphy (Ampharos) quest, treinadores, Potion/medicine items. Top tem Jasmine (ok) mas também cria duplicação com ginásio. |

## Hoenn

| Zona | Tipo | Entrada | Saídas | Andares | Pool | Piso | NPCs | Sinais | Avaliação | O que falta / sugestão |
|---|---|---|---|---|---:|---:|---:|---:|---|---|
| `hoenn_granite_cave` | int | `hoenn_dewford` | volta | 1 | 16 | sim | 2 | 1 | Rasa | Falta andares B1F/B2F/Steven letter, Mach Bike puzzle, itens (Everstone, Rare Candy). |
| `hoenn_fiery_path` | int | `hoenn_chimney` | volta | 1 | 11 | sim | 1 | 1 | Caixa vazia | Falta conexão correta (Route 112), itens (Fire Stone). |
| `hoenn_meteor_falls` | int | `hoenn_route114` | volta | 1 | 14 | sim | 1 | 1 | Rasa | Falta salas internas, Dragon encounter/evento, Steven/Team Magma-Aqua. |
| `hoenn_cave_of_origin` | int | `hoenn_sootopolis` | volta | 1 | 9 | sim | 1 | 1 | **Muito rasa** | Falta andares/escadarias, evento Groudon/Kyogre/Wallace, puzzle. |
| `hoenn_sky_pillar` | int | `hoenn_sootopolis` | volta | 1 | 7 | sim | 1 | 1 | **Muito rasa** | Falta andares com pisos rachados (Mach Bike), Rayquaza no topo, itens. |
| `hoenn_sealed_chamber` | int | `hoenn_mauville` | volta | 1 | 12 | sim | 1 | 1 | Rasa | Falta puzzle braille e conexão Regi caves (Regirock/Regice/Registeel). |

**Hoenn — caves canônicas faltando (sem zona):** Petalburg Woods, Rusturf Tunnel, Dewford Granite Cave multi-floor, New Mauville, Jagged Pass, Mt. Pyre (interior), Magma/Aqua Hideouts, Victory Road (multi-floor), Lilycove/Team Aqua Hideout, Shoal Cave, Mirage spots, etc.

## Sinnoh

| Zona | Tipo | Entrada | Saídas | Andares | Pool | Piso | NPCs | Sinais | Avaliação | O que falta / sugestão |
|---|---|---|---|---|---:|---:|---:|---:|---|---|
| `sinnoh_eterna_forest` | ext | `sinnoh_floaroma`, `sinnoh_iron_island`, `sinnoh_eterna` | 6 portais | 1 | 13 | não | 7 | 3 | Ok básica | Falta Moss Rock, Cheryl companion event, Old Chateau, itens (Honey). |
| `sinnoh_league` | ext | `sinnoh_snowpoint` | volta | 1 | 11 | não | 4 | 2 | Só hub | Falta Victory Road Sinnoh (mapa separado), Elite Four rooms/interiores, campeão. |

**Sinnoh — caves/dungeons canônicas faltando:** Oreburgh Gate, Oreburgh Mine, Wayward Cave, Mt. Coronet (interior multi-andar), Old Chateau, Solaceon Ruins, Iron Island interior, Lake Valor/Acuity/Verity caves, Victory Road, Stark Mountain, Turnback Cave, Distortion World (opcional). Isso explica `floorEncounters: 0` em Sinnoh.

## Unova

| Zona | Tipo | Entrada | Saídas | Andares | Pool | Piso | NPCs | Sinais | Avaliação | O que falta / sugestão |
|---|---|---|---|---|---:|---:|---:|---:|---|---|
| `unova_chargestone` | int | `unova_nimbasa` | volta | 1 | 14 | sim | 4 | 1 | Base ok | Falta B1F/B2F, pedras magnéticas/puzzle, N/Team Plasma event, itens (Thunder Stone). |
| `unova_league` | ext | `unova_opelucid` | volta | 1 | 23 | não | 4 | 2 | Só hub | Falta Victory Road Unova, Elite Four rooms. |

**Unova — caves faltando:** Dreamyard, Wellspring Cave, Pinwheel interior, Desert Resort/Relic Castle, Mistralton Cave, Twist Mountain, Dragonspiral Tower interior, Giant Chasm, Victory Road, etc.

## Kalos

Nenhuma dungeon/cave interior marcada (0 zonas com `floorEncounters`). Só `kalos_league` hub.

**Faltando:** Santalune Forest, Connecting Cave, Glittering Cave, Reflection Cave, Terminus Cave, Frost Cavern, Victory Road, Team Flare bases, Lost Hotel, etc.

## Alola

Nenhuma dungeon/cave interior marcada.

**Faltando:** Verdant Cavern (trial real), Melemele Meadow, Diglett's Tunnel, Lush Jungle interior, Wela Volcano Park, Hokulani Observatory path, Mount Lanakila interior (além do hub), Vast Poni Canyon, Resolution Cave, etc.

## Recomendações mínimas (prioridade)

1. **Sistema de loot no mapa**: adicionar suporte a itens coletáveis no chão (ou pads de item) com ids válidos de `INITIAL_ITEMS` (`src/data/pokemonData.ts`), ou ao menos gifts de NPC.
2. **Rocket/Team dungeons**: Rocket Hideout (Kanto) e Rocket HQ (Johto) precisam de multi-andares + treinadores + key items.
3. **Towers com progressão**: Pokemon Tower e Tin Tower precisam de andares/eventos.
4. **Dungeons lendárias**: Power Plant (Zapdos), Seafoam (Articuno), Cerulean Cave (Mewtwo), Tin Tower/Whirl Islands (Ho-Oh/Lugia), Cave of Origin/Sky Pillar (Kyogre/Groudon/Rayquaza).
5. **Caves faltantes por região** (Sinnoh/Kalos/Alola quase sem caves): criar pelo menos 1-2 dungeons canônicas por região para não ficar só cidade/rota.
6. **Treinadores em dungeons**: adicionar NPC `role:'trainer'` com times por andar (espécies/níveis alinhados à rota vizinha).
7. **IDs de item sugeridos (já existentes em INITIAL_ITEMS):** `escaperope`, `superpotion`/`hyperpotion`, `revive`? (verificar), `rarecandy`, `moonstone`/`firestone`/`waterstone`/`thunderstone`/`leafstone`, `ultraball`, `maxrepel`? (verificar), `starpiece`, `nugget`? (verificar). Validar existência antes de usar.
