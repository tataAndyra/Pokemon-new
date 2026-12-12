# Audit: Ilhas Sevii (READ-ONLY)

Data: 2026-04-12  
Fonte: `src/data/worldMaps.ts` (zonas sevii_*), `src/data/interiors.ts` (interiores Sevii), `src/data/travelRoutes.ts`, verificação de caminhabilidade via script (`usesFloorEncounters`/cheque de tiles sólidos/água/prédio/placa).  
Nenhum arquivo de código foi alterado.

## 1) Estado atual (no jogo)

Zonas existentes: **5** (todas `region: kanto`, `requiredBadges: 7`, `requiresItemId: tri_pass`).

| Zona | Nome | Tam | Portais (de -> para @tile) | Pool (resumo) | NPCs | Prédios | Sinais |
|---|---|---:|---|---|---|---|---|
| `sevii_one_island` | Ilha 1 (One Island) | 32x20 | (15,0)->`sevii_kindle_road` (15,18); (16,0)->`sevii_kindle_road` (16,18); (12,18)->`sevii_two_island` (15,17) req `tri_pass`; (13,18)->`sevii_three_island` (15,17) req `tri_pass`; (18,18)->`kanto_cinnabar` (29,10); (19,18)->`kanto_vermilion` (18,16) req `tri_pass` | Meowth/Vulpix/Growlithe/Psyduck + Magikarp/Poliwag, Lv22-29 | `one_dock_sailor` (guide,19,15), `one_researcher` (guide,12,10) | `one_center` (pokecenter 3,6 4x3), `one_network` (lab 23,6 5x3) | Doca (12,15), "One Island" (10,4) |
| `sevii_kindle_road` | Kindle Road | 32x20 | (15,19)->`sevii_one_island` (15,15); (16,19)->`sevii_one_island` (16,15) | Ponyta/Growlithe/Vulpix/Meowth + Magikarp/Poliwag, Lv22-29 | `kindle_hiker` (trainer,20,16), `kindle_collector` (guide,8,16) | `kindle_spa` (house 3,12 6x3) | "Kindle Road" (12,16) |
| `sevii_two_island` | Ilha 2 (Two Island) | 32x20 | (12,18)->`sevii_one_island` (15,17) req `tri_pass`; (13,18)->`sevii_three_island` (15,17) req `tri_pass`; (18,18)->`kanto_vermilion` (18,16) req `tri_pass` | Meowth/Persian/Jigglypuff/Psyduck + Magikarp/Tentacool, Lv22-31 | `two_lostelle_father` (guide,21,10), `two_dock_sailor` (guide,19,15) | `two_center` (pokecenter 3,6 4x3), `two_gamecorner` (casino 22,6 6x3) | Doca (12,15), "Two Island" (10,4) |
| `sevii_three_island` | Ilha 3 (Three Island) | 32x20 | (0,9)->`sevii_berry_forest` (30,9); (12,18)->`sevii_one_island` (15,17) req `tri_pass`; (13,18)->`sevii_two_island` (15,17) req `tri_pass`; (18,18)->`kanto_vermilion` (18,16) req `tri_pass` | Meowth/Persian/Jigglypuff/Wigglytuff + Magikarp/Tentacool, Lv22-33 | `three_villager` (guide,16,12), `three_dock_sailor` (guide,19,15) | `three_center` (pokecenter 3,6 4x3), `three_house` (house 23,6 5x3) | Doca (12,15), "Ponte Bond" (6,9) |
| `sevii_berry_forest` | Floresta de Berries | 32x20 | (31,9)->`sevii_three_island` (1,9) | Drowzee/Hypno/Jigglypuff (hordas Drowzee/Jigglypuff), Lv25-31 | `berry_lostelle` (guide,4,4), `berry_hypno` (trainer,8,4), `berry_collector` (guide,14,10) | nenhum | "Floresta de Berries" (27,8) |

### Interiores Sevii existentes (`src/data/interiors.ts`)
- `sevii_one_island:one_network` -> NPC `sevii_celio` (guide) dá `giftItemId: 'tri_pass'` (Tri-Pass). OK para cadeia 1-3.
- `sevii_kindle_road:kindle_spa` -> NPC `kindle_spa_oldman` dá `giftItemId: 'hm06'` (Rock Smash). OK.
- `sevii_three_island:three_house` existe (key presente).

### Observações de implementação atual
- Ferry/Seagallop está modelado como portais de mapa com `requiresItemId: 'tri_pass'` (não via `travelRoutes.ts`). Funciona, mas é diferente do modelo Kanto/Johto.
- `sevii_berry_forest` é dead-end (1 portal) — coerente.
- Berry Forest já tem Lostelle + Hypno (bom gancho), mas sem evento completo (entrega/retorno/recompensa).
- Celio existe, mas sem cadeia de quests da Rede (Ruby/Sapphire, Rainbow Pass, MysticTicket/AuroraTicket).

## 2) Gaps vs cânone FRLG

### Ilha 1 (One Island / Knot Island)
- Falta: **Mt. Ember** (interior/dungeon, Moltres, Team Rocket, Ruby/Sapphire quest), **Treasure Beach**.
- Kindle Road existe mas sem encontro de pedra/itens e sem conexão para Mt. Ember.

### Ilha 2 (Two Island / Boon Island)
- Falta: **Cape Brink** (move tutor do ultimate move pós-lenda; pode ser NPC/casa), conexão explícita.
- Joyful Game Corner existe (prédio). Falta serviço real/quest do dono.

### Ilha 3 (Three Island / Kin Island)
- Falta: **Three Isle Port/Path** (separado), **Bond Bridge** como área nomeada própria (hoje só placa), evento Bikers vs Lostelle/pausa.
- Berry Forest existe (bom), mas incompleta.

### Ilha 4 (Four Island / Floe Island) — AUSENTE
- Falta zona town (`sevii_four_island`), **Icefall Cave** (Lorelei, Rocket, HM07 Waterfall em FRLG), **Lorelei's House**.
- NPCs/eventos: Lorelei, Team Rocket, ajuda ao bebê pokémon.

### Ilha 5 (Five Island / Chrono Island) — AUSENTE
- Falta town (`sevii_five_island`), **Five Isle Meadow**, **Memorial Pillar**, **Water Labyrinth**, **Resort Gorgeous** (Selphy), **Lost Cave** (Lady Selphy, puzzle), **Rocket Warehouse** (Gideon, Sapphire, Giovanni context).
- Itens/quests: Metal Coat, Selphy reward loop.

### Ilha 6 (Six Island / Fortune Island) — AUSENTE
- Falta town (`sevii_six_island`), **Water Path**, **Ruin Valley**, **Dotted Hole** (Sapphire), **Green Path**, **Outcast Island**, **Altering Cave**, **Pattern Bush**.
- Eventos: Sapphire puzzle cut/strength.

### Ilha 7 (Seven Island / Quest Island) — AUSENTE
- Falta town (`sevii_seven_island`), **Trainer Tower** (opcional), **Sevault Canyon** (movedores, TMs), **Tanoby Ruins** (Unown/puzzle), **Tanoby Key**.

### Eventos globais Sevii faltando
- Rede do Celio completa (Ruby em Mt. Ember / Rocket Warehouse; Sapphire em Dotted Hole/Rocket Warehouse) — hoje só Tri-Pass.
- Rainbow Pass (liberar 4-7).
- Lostelle quest completa (Three Island/Berry Forest/Hypno) — NPCs existem, falta recompensa/flag.
- Lendários/eventos: Moltres (Mt. Ember), Johto roamers/evento (não prioridade), Navel Rock (Lugia/Ho-Oh) e Birth Island (Deoxys) opcionais.

## 3) Cadeia de portais proposta (ilhas 4-7)

### Premissas
- Manter padrão 32x20, dock sul em y=18 com tiles caminháveis (bridge/land), igual 1-3.
- Usar `requiresItemId: 'rainbow_pass'` para 4-7 (item já existe em INITIAL_ITEMS). Tri-Pass continua para 1-3.
- Verificação de caminhabilidade (tiles existentes, script):  
  - `sevii_three_island` (14,18) = **walkable bridge** (ok) — livre para novo portal.  
  - `sevii_three_island` (30,9)/(30,10) = **walkable grass** mas borda x=31 é parede; não usar sem abrir tile.  
  - `sevii_one_island` (14,18) = walkable bridge (ok).  
  - `sevii_two_island` (14,18) = walkable bridge (ok).  
  - `kanto_vermilion` (14,18) = água (não usar); docas existentes de Vermilion usam alvos específicos já configurados.

### Portais a adicionar em zonas existentes

| Zona existente | Tile origem (x,y) | Walkable? | Novo destino | Tile destino (tx,ty) | Label | Requisito |
|---|---:|---:|---|---:|---|---|
| `sevii_three_island` | (14,18) | Sim (bridge, verificado) | `sevii_four_island` | (15,17) | "Ferry → Ilha 4 (Four Island)" | `rainbow_pass` |
| `sevii_one_island` | (14,18) | Sim (bridge, verificado) | `sevii_four_island` | (15,17) | "Ferry → Ilha 4 (Four Island)" | `rainbow_pass` |
| `kanto_vermilion` | (reusar fluxo existente via NPC/porto) | n/a | `sevii_four_island` | (18,16) | "Seagallop → Ilha 4" | `rainbow_pass` + `tri_pass` (ou só rainbow) |

> Nota: `kanto_vermilion` não tem tile de chão walkable no cais sul (y18 é água nos pontos checados); o Seagallop atual funciona por portais colocados em tiles específicos já existentes (18,18 nas ilhas apontam para vermilion 18,16). Para Vermilion -> 4/5/6/7, preferir adicionar opção no ponto de interação do porto (NPC/sistema de viagem) em vez de novo tile no mapa, ou reutilizar o tile de portal existente com menu. Se for portal de mapa, validar tile exato no editor.

### Novas zonas propostas (cadeia mínima)

| Nova zona | Tam | Conexões propostas (portal tile) | Tile de volta (zona existente) | Verificação |
|---|---:|---|---|---|
| `sevii_four_island` (Four Island town) | 32x20 | (12,18)->`sevii_one_island` (14,18) req rainbow_pass; (13,18)->`sevii_five_island` (15,17) req rainbow_pass; (15,0)->`sevii_icefall_cave_1f` (15,18) | one_island (14,18) walkable ok | Criar dock walkable em y18 x12-19 (padrão) |
| `sevii_icefall_cave_1f` | 32x20 int | (15,19)->`sevii_four_island` (15,1); (15,0)->`sevii_icefall_cave_b1f` (15,18) | four_island entrada norte (15,0) deve ser walkable | cave interior |
| `sevii_icefall_cave_b1f` | 32x20 int | (15,19)->`sevii_icefall_cave_1f` (15,1) | — | terminal/evento Lorelei |
| `sevii_five_island` (Five Island town) | 32x20 | (12,18)->`sevii_four_island` (13,18) req rainbow_pass; (13,18)->`sevii_six_island` (15,17) req rainbow_pass; (31,9)->`sevii_five_meadow` (1,9) | east edge precisa ser aberto (x31 walkable) | abrir borda leste na criação |
| `sevii_five_meadow` | 32x20 | (0,9)->`sevii_five_island` (30,9); (15,0)->`sevii_rocket_warehouse` (15,18) opcional | — | área simples |
| `sevii_rocket_warehouse` | 32x20 int | (15,19)->`sevii_five_meadow` (15,1) | — | dungeon evento Sapphire |
| `sevii_six_island` (Six Island town) | 32x20 | (12,18)->`sevii_five_island` (13,18) req rainbow_pass; (13,18)->`sevii_seven_island` (15,17) req rainbow_pass; (15,0)->`sevii_water_path` (15,18) | — | dock padrão |
| `sevii_water_path` | 32x20 | (15,19)->`sevii_six_island` (15,1); (15,0)->`sevii_ruin_valley` (15,18) | — | rota linear |
| `sevii_ruin_valley` | 32x20 | (15,19)->`sevii_water_path` (15,1); (10,8)->`sevii_dotted_hole_1f` (15,18) | entrada cave no meio do mapa (tile walkable a definir) | Dotted Hole |
| `sevii_dotted_hole_1f` | 32x20 int | (15,19)->`sevii_ruin_valley` (10,9) | — | puzzle Sapphire |
| `sevii_seven_island` (Seven Island town) | 32x20 | (12,18)->`sevii_six_island` (13,18) req rainbow_pass; (15,0)->`sevii_sevault_canyon` (15,18) | — | dock padrão |
| `sevii_sevault_canyon` | 32x20 | (15,19)->`sevii_seven_island` (15,1); (15,0)->`sevii_tanoby_ruins` (15,18) | — | rota/canyon |
| `sevii_tanoby_ruins` | 32x20 | (15,19)->`sevii_sevault_canyon` (15,1) | — | Unown/puzzle |

**Total proposto:** 13 zonas novas (4 towns + 9 áreas/caves). Mínimo viável: 4 towns + 2 dungeons (Icefall Cave, Rocket Warehouse/Dotted Hole) = 6 zonas.

## 4) Pools sugeridas (níveis coerentes com Sevii 1-3: Lv22-33)

| Zona | Pool sugerida (speciesId:Lv) | Terreno | Nota |
|---|---|---|---|
| `sevii_four_island` | Psyduck 28-32, Wooper 28-32, Marill 28-32, Slowpoke 28-32; surf Tentacool 28-32 | grass/water | clima frio costeiro |
| `sevii_icefall_cave_1f` | Seel 30-34, Swinub 30-34, Zubat 28-32, Golbat 34-38 | cave floor | encontro no piso |
| `sevii_icefall_cave_b1f` | Sneasel 34-38, Delibird 34-38, Jynx 36-40, Lapras? (evento) | cave floor | Lorelei/evento |
| `sevii_five_island` | Meowth/Persian 30-34, Sentret 28-32, Hoppip 28-32 | grass | ilha rural |
| `sevii_five_meadow` | Sentret 30-34, Hoppip 30-34, Pidgey 30-34 | grass | — |
| `sevii_rocket_warehouse` | Koffing 36-40, Grimer 36-40, Zubat 36-40, Raticate 38-42 | cave/indoor | trainers Rocket |
| `sevii_six_island` | Wooper 30-34, Quagsire 36-40, Krabby 30-34 | grass/water | — |
| `sevii_water_path` | Spearow 30-34, Fearow 36-40, Tentacool 30-34 (surf) | grass/water | — |
| `sevii_ruin_valley` | Natu 32-36, Yanma 32-36, Wobbuffet 36-40, Machoke 38-42 | grass | — |
| `sevii_dotted_hole_1f` | Unown 38-44 (varias formas) ou Zubat/Geodude | cave | puzzle |
| `sevii_seven_island` | Murkrow 34-38, Houndour 34-38, Mankey 32-36 | grass | — |
| `sevii_sevault_canyon` | Phanpy 36-40, Skarmory 38-42, Larvitar 38-42 (raro) | grass/rock | canônico tem Larvitar |
| `sevii_tanoby_ruins` | Unown 40-46, Natu 36-40 | grass/cave | puzzle Unown |

> Validar IDs/nome exatos no `pokemonData.ts` antes de implementar.

## 5) Eventos / NPCs / Itens

| Evento | Estado atual | O que falta | Itens sugeridos (IDs existentes) |
|---|---|---|---|
| Celio / Rede Pokémon | Parcial (`sevii_celio` dá `tri_pass`) | Após league: pedir Ruby (Mt. Ember) e Sapphire (Rocket Warehouse/Dotted Hole); dar `rainbow_pass` quando Ruby entregue | `tri_pass` ok, `rainbow_pass` ok |
| Lostelle / Hypno | Parcial (NPCs em Berry Forest) | Flag de resgate, diálogo de retorno ao pai (`two_lostelle_father`), recompensa | `hyperpotion`, `rarecandy`, `moonstone` |
| Bill em One Island | Não explícito | NPC Bill + acesso a Cinnabar/sevii ferry story | — |
| Bikers Three Island | Ausente | NPCs bikers bloqueando ponte/evento | — |
| Lorelei (Four Island) | Ausente | NPC Lorelei + Icefall Cave + Rocket | `lapras` gift? (fora de item) |
| Rocket Warehouse (Five Island) | Ausente | dungeon + admins + Sapphire | `sapphire` (novo item/key), `rainbow_pass` progression |
| Dotted Hole (Six Island) | Ausente | puzzle cut + Sapphire | `sapphire` key |
| Mt. Ember / Moltres | Ausente | dungeon + Moltres encounter | evento lendário |
| Selphy (Resort Gorgeous) | Ausente | quest de item mostrado | rewards variados |

## 6) Riscos / dependências

- **Rainbow Pass:** já existe em `INITIAL_ITEMS` (`rainbow_pass`). Precisa de gate de entrega (Celio quest) para não quebrar progressão.
- **Ferry para 4-7:** adicionar portais em tiles de dock existentes (14,18 verificado walkable) ou integrar ao sistema de viagem. Cuidado para não conflitar com portais já existentes.
- **Vermilion:** conexões de volta das ilhas para Vermilion já existem (18,18 -> kanto_vermilion 18,16). Novas ilhas devem seguir mesmo padrão.
- **Soft-lock:** não colocar `requiresItemId` em retorno para One/Two/Three/Vermilion.
- **Escopo:** implementar 4-7 completo é grande; priorizar towns + Icefall Cave + 1 dungeon de quest.

## 7) Prioridade recomendada

1. **P1:** `sevii_four_island` + `sevii_icefall_cave_1f` (fecha arco Lorelei/Sevii básico) + entrega `rainbow_pass` por Celio.
2. **P2:** `sevii_five_island` + `sevii_rocket_warehouse` (quest Sapphire/Ruby chain).
3. **P3:** `sevii_six_island` + `sevii_dotted_hole_1f`, `sevii_seven_island` + `sevii_tanoby_ruins`.
4. **P4:** Mt. Ember, eventos completos, Navel Rock/Birth Island.
