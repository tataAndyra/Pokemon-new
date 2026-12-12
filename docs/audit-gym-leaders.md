# Audit: Ginásios / Líderes (READ-ONLY)

Data: 2026-04-12  
Escopo: `src/data/worldMaps.ts` (prédios), `src/data/interiors.ts` (NPCs internos), `src/data/storyData.ts`, `src/App.tsx`, `src/data/pokemonData.ts` (BADGES).  
Nenhum arquivo de código foi alterado.

## Como rodar (reprodução)

```powershell
cmd /c "npx tsx tmp-all-audit.mjs"
cmd /c "npx tsx scripts/auditContent.ts kanto"
cmd /c "npx tsx scripts/auditContent.ts johto"
cmd /c "npx tsx scripts/auditContent.ts hoenn"
cmd /c "npx tsx scripts/auditContent.ts sinnoh"
cmd /c "npx tsx scripts/auditContent.ts unova"
cmd /c "npx tsx scripts/auditContent.ts kalos"
cmd /c "npx tsx scripts/auditContent.ts alola"
```

> Observação: no estado atual do repo, `src/data/moves.ts:281` tem erro de sintaxe (`name: 'Land's Wrath'` com aspas simples não escapada) que impede `tsx/tsc`. Os audits só rodam após correção local temporária. Isso é um bug bloqueante (ver também seção "Bugs bloqueantes").

## Resumo executivo

- Prédios de ginásio/trial encontrados em `worldMaps.ts`: **79** (inclui duplicatas/misplacements e 1 arena).
- NPCs com `role: 'gym_leader'` em `worldMaps.ts`: **1** (`lh_jasmine` em `johto_lighthouse_top`, linha ~8765). Líderes de ginásio **não** ficam no mapa externo; ficam nos NPCs de interior.
- NPCs com `role: 'gym_leader'` em `interiors.ts`: **~60** (Kanto 8, Johto 8, Hoenn 8, Sinnoh 8, Unova 8, Kalos 8, Alola 11 + Kukui). Cobertura nominal alta.
- **Gap real:** vários prédios de ginásio "corretos" (na cidade esperada) **não têm chave de interior** em `interiors.ts` (`zona:buildingId`), enquanto cópias duplicadas em zonas hub têm. O jogador que entra no prédio da cidade correta pode cair num interior genérico/sem líder, enquanto o prédio duplicado no hub tem o líder. (ver `docs/audit-duplicates.md`).
- `storyData.ts` não implementa líderes/badges de ginásio; contém capítulos de região/presente regional.
- `App.tsx` trata batalha de líder por `npc.role === 'gym_leader'` (linhas ~2564/2576/2599/2613/2619/2637) — mecânica existe.

## Bugs bloqueantes (encontrados durante auditoria)

| Bug | Arquivo | Evidência | Impacto |
|---|---|---|---|
| Sintaxe inválida | `src/data/moves.ts:281` | `name: 'Land's Wrath'` (aspas simples dentro de string simples) | Quebra `tsx`/`tsc` e qualquer script que importe o grafo de dados. |

## Kanto (8 insígnias)

| # | Badge (BADGES) | Líder | Zona/prédio (worldMaps) | Interior key (interiors.ts) | Líder implementado? | Time canônico Gen 7 (LGPE) — referência | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Boulder (`boulder`) | Brock | `kanto_pewter` / `pew_gym` (13,1 6x4) "Ginásio de Pewter (Brock)" | `kanto_pewter:pew_gym` **OK** | Sim. `kanto_brock` (gym_leader, x8,y2) + 2 treinadores (`pew_t1` Geodude Lv10/Sandshrew Lv11; `pew_t2` Onix Lv12) | Brock (LGPE): Geodude Lv12, Onix Lv14. Rematch: Onix/Golem/Kabutops/Omastar/Aerodactyl (Lv50-66) | Ajustar time/níveis para referência LGPE; conferir badgeId no NPC (não visto no trecho); confirmar que `pew_gym` dá badge `boulder` e bloqueio por ordem. |
| 2 | Cascade (`cascade`) | Misty | `kanto_cerulean` / `cer_gym` (13,1 6x4) | `kanto_cerulean:cer_gym` **OK** | Sim. `kanto_misty` + 2 treinadores (`cer_t1` Goldeen Lv18/Staryu Lv18; `cer_t2` Psyduck Lv19/Horsea Lv20) | Misty (LGPE): Psyduck Lv18, Starmie Lv19 | Ajustar time/níveis LGPE; validar badge/recompensa. |
| 3 | Thunder (`thunder`) | Lt. Surge | `kanto_vermilion` / `ver_gym` (13,1 6x4) | `kanto_vermilion:ver_gym` **OK** | Sim. `kanto_surge` + 2 treinadores (`ver_t1` Voltorb/Pikachu Lv21; `ver_t2` Magnemite Lv22/Voltorb Lv22) | Lt. Surge (LGPE): Voltorb Lv21, Magnemite Lv18, Raichu Lv24 | Ajustar time/níveis LGPE. |
| 4 | Rainbow (`rainbow`) | Erika | `kanto_celadon` / `cel_gym` (13,1 6x4) | `kanto_celadon:cel_gym` **OK** | Sim. `kanto_erika` + 2 treinadores (`cel_t1` Tangela/Victreebel Lv27; `cel_t2` Weepinbell/Vileplume Lv29) | Erika (LGPE): Tangela Lv33, Weepinbell Lv32, Vileplume Lv34 | Ajustar time/níveis LGPE. |
| 5 | Soul (`soul`) | Koga | `kanto_fuchsia` / `fuc_gym` (13,1 6x4) | `kanto_fuchsia:fuc_gym` **OK** | Sim. `kanto_koga` + 2 treinadores (`fuc_t1` Muk/Golbat Lv37; `fuc_t2` Venomoth/Weezing Lv38) | Koga (LGPE): Weezing Lv40, Muk Lv40, Golbat Lv41, Venomoth Lv43 | Ajustar time/níveis LGPE. |
| 6 | Marsh (`marsh`) | Sabrina | `kanto_saffron` / `saf_gym` (13,1 6x4) | `kanto_saffron:saf_gym` **OK** | Sim. `kanto_sabrina` + 2 treinadores (`saf_t1` Kadabra/Mr. Mime Lv40; `saf_t2` Espeon/Alakazam Lv41) | Sabrina (LGPE): Mr. Mime Lv43, Slowbro Lv43, Lapras Lv43, Alakazam Lv44 | Ajustar time/níveis LGPE (Espeon não é canônico do ginásio). |
| 7 | Volcano (`volcano`) | Blaine | `kanto_cinnabar` / `cin_gym` (13,1 6x4) | `kanto_cinnabar:cin_gym` **OK** | Sim. `kanto_blaine` + 2 treinadores (`cin_t1` Magmar/Rapidash Lv44; `cin_t2` Flareon/Arcanine Lv45) | Blaine (LGPE): Magmar Lv47, Rapidash Lv45, Ninetales Lv45, Arcanine Lv50 | Ajustar time/níveis LGPE. |
| 8 | Earth (`earth`) | Giovanni | `kanto_viridian` / `vir_gym` (13,1 6x4) | `kanto_viridian:vir_gym` **OK** | Sim. `kanto_giovanni` + 3 treinadores (`vir_t1/2/3`) | Giovanni (LGPE): Dugtrio Lv50, Persian Lv49, Nidoqueen Lv49, Nidoking Lv51, Rhydon Lv50 | Ajustar time/níveis LGPE; validar ordem (último de Kanto). |

**Kanto - nota extra:** `kanto_vermilion:ver_tournament_arena` (Arena de Torneios Vermilion, kind gym, 24,11 4x3) não tem interior key e não é ginásio de badge — tratar como arena (não líder).

## Johto (8 insígnias)

| # | Badge | Líder | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (referência: HGSS/Crystal remaster context; sem remake Gen7 nativo — usar HGSS como base) | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Zephyr (`zephyr`) | Falkner | `johto_violet` / `vio_gym` (4,14 5x3) | `johto_violet:vio_gym` **OK** | Sim. `vio_falkner` (badgeId `zephyr`) | Falkner (HGSS): Pidgey Lv9, Pidgeotto Lv13 | Confirmar níveis/time para curva do jogo; adicionar treinador pré-líder se desejado. |
| 2 | Hive (`hive`) | Bugsy | `johto_ilex` / `ile_gym` (3,8 5x3) | `johto_ilex:ile_gym` **OK** | Sim. `ile_bugsy` (badgeId `hive`) | Bugsy (HGSS): Scyther Lv17, Metapod Lv15, Kakuna Lv15 | Confirmar time/níveis. |
| 3 | Plain (`plain`) | Whitney | `johto_goldenrod` / `joh_gym_whitney` (23,1 5x3) | `johto_goldenrod:joh_gym_whitney` **OK** | Sim. `joh_whitney` (badgeId `plain`) | Whitney (HGSS): Clefairy Lv18, Miltank Lv20 | Confirmar time/níveis. |
| 4 | Fog (`fog`) | Morty | `johto_ecruteak` / `ecr_gym` (9,2 6x3) **(cidade correta)** | `johto_ecruteak:ecr_gym` **MISS** | **Sem interior mapeado na cidade correta.** Existe líder `johto_morty` em `johto_goldenrod:joh_gym` (zona errada) — ver duplicatas. | Morty (HGSS): Gastly Lv21, Haunter Lv21, Gengar Lv25, Haunter Lv23 | **Crítico:** mover/mapeamento do interior para `johto_ecruteak:ecr_gym` (ou remover duplicata e corrigir key). Garantir badge `fog`. |
| 5 | Storm (`storm`) | Chuck | `johto_cianwood` / `cia_gym` (13,3 6x4) | `johto_cianwood:cia_gym` **OK** | Sim. `cia_chuck` (badgeId `storm`) | Chuck (HGSS): Primeape Lv29, Poliwrath Lv31 | Confirmar time/níveis. |
| 6 | Mineral (`mineral`) | Jasmine | `johto_olivine` / `oli_gym` (23,14 6x3) | `johto_olivine:oli_gym` **OK** | Sim. `johto_jasmine` (gym_leader) + também existe NPC `lh_jasmine` (gym_leader) em `johto_lighthouse_top` no worldMaps. | Jasmine (HGSS): Magnemite Lv30, Steelix Lv35, Magnemite Lv30 | **Revisar duplicação de Jasmine** (interior do ginásio + Lighthouse). Definir qual entrega badge `mineral`. |
| 7 | Glacier (`glacier`) | Pryce | `johto_mahogany` / `mah_gym` (25,7 5x3) | `johto_mahogany:mah_gym` **OK** | Sim. `mah_pryce` (badgeId `glacier`) | Pryce (HGSS): Seel Lv30, Dewgong Lv32, Piloswine Lv34 | Confirmar time/níveis. |
| 8 | Rising (`rising`) | Clair | `johto_blackthorn` / `bla_house` (13,2 6x3, kind gym mas id `bla_house`) | `johto_blackthorn:bla_house` **OK** | Sim. `bla_house_clair` (badgeId `rising`) | Clair (HGSS): Dragonair Lv37/37/37, Kingdra Lv40 | Renomear id/label para consistência (`bla_gym`); confirmar time/níveis. |

## Hoenn (8 insígnias)

| # | Badge | Líder | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (ORAS) — referência | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Stone (`stone`) | Roxanne | `hoenn_rustboro` / `rus_gym` (9,2 6x3) **cidade correta** | `hoenn_rustboro:rus_gym` **MISS** | **Sem interior na cidade correta.** Líder existe em `hoenn_route101:rust_gym` (zona hub errada). | Roxanne (ORAS): Geodude Lv12, Nosepass Lv14 | Mapear interior para prédio da cidade correta; remover/ajustar duplicata em `hoenn_route101`. |
| 2 | Knuckle (`knuckle`) | Brawly | `hoenn_dewford` / `dew_gym` (11,2 6x3) **cidade correta** | `hoenn_dewford:dew_gym` **MISS** | **Sem interior na cidade correta.** Líder em `hoenn_slateport:dew_gym` (zona errada). | Brawly (ORAS): Machop Lv14, Makuhita Lv16 | Idem mapeamento/duplicata. |
| 3 | Dynamo (`dynamo`) | Wattson | `hoenn_mauville` / `mau_gym` (22,14 6x3) | `hoenn_mauville:mau_gym` **OK** | Sim. `hoenn_wattson` em interior | Wattson (ORAS): Magnemite Lv19, Voltorb Lv19, Magneton Lv21 | Confirmar time/níveis. |
| 4 | Heat (`heat`) | Flannery | `hoenn_chimney` / `lav_gym` (22,14 6x3) (nome interno `lav_gym` confuso) | `hoenn_chimney:lav_gym` **OK** | Sim. `hoenn_flannery` | Flannery (ORAS): Slugma Lv24, Numel Lv24, Torkoal Lv26 | Renomear id interno para evitar confusão com Lavaridge. |
| 5 | Balance (`balance`) | Norman | `hoenn_petalburg` / `pet_gym` (9,2 6x3) **cidade correta** | `hoenn_petalburg:pet_gym` **MISS** | **Sem interior na cidade correta.** Líder em `hoenn_route101:pet_gym`. | Norman (ORAS): Slaking Lv28, Vigoroth Lv28, Slaking Lv30 | Mapear/duplicata. |
| 6 | Feather (`feather`) | Winona | `hoenn_fortree` / `for_gym` (22,14 6x3) | `hoenn_fortree:for_gym` **OK** | Sim. `hoenn_winona` | Winona (ORAS): Swellow Lv31, Pelipper Lv30, Skarmory Lv32, Altaria Lv33 | Confirmar time/níveis. |
| 7 | Mind (`mind`) | Tate & Liza | `hoenn_mossdeep` / `mos_gym` (9,2 6x3) **cidade correta** | `hoenn_mossdeep:mos_gym` **MISS** | **Sem interior na cidade correta.** Líder em `hoenn_lilycove:mos_gym`. | Tate & Liza (ORAS): Lunatone Lv45, Solrock Lv45 (dupla) | Mapear/duplicata; batalha dupla precisa suporte. |
| 8 | Rain (`rain`) | Wallace/Juan | `hoenn_sootopolis` / `hoe_gym` (13,1 6x4) | `hoenn_sootopolis:hoe_gym` **OK** | Sim. `hoenn_wallace` | Wallace (ORAS, campeão) / Juan (líder Sootopolis Emerald): referência ORAS post-game Wallace; para ginásio Sootopolis usar Juan (Luvdisc Lv41, Whiscash Lv41, Sealeo Lv43, Crawdaunt Lv43, Kingdra Lv46) ou ajustar lore. | **Definir canon:** badge `rain` aponta "Wallace" em BADGES mas ginásio Sootopolis canônico é Wallace (RSE) / Juan (Emerald). Alinhar nome/time/lore. |

## Sinnoh (8 insígnias)

| # | Badge | Líder | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (referência: Pt/BDSP; sem Gen7 nativo) | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Coal (`coal`) | Roark | `sinnoh_oreburgh` / `ore_gym` (9,2 6x3) **cidade correta** | `sinnoh_oreburgh:ore_gym` **MISS** | Líder existe em `sinnoh_route209:ore_gym` (hub errado). | Roark (Pt): Geodude Lv12, Onix Lv12, Cranidos Lv14 | Mapear para cidade correta; ajustar duplicata. |
| 2 | Forest (`forest`) | Gardenia | `sinnoh_eterna` / `ete_gym` (9,2 6x3) **cidade correta** | `sinnoh_eterna:ete_gym` **MISS** | Líder existe em `sinnoh_eterna_forest:ete_gym`. | Gardenia (Pt): Cherubi Lv19, Turtwig Lv19, Roserade Lv22 | Mapear/duplicata. |
| 3 | Relic (`relic`) | Fantina | `sinnoh_hearthome` / `hea_gym` (9,2 6x3) **cidade correta** | `sinnoh_hearthome:hea_gym` **MISS** | Líder existe em `sinnoh_route209:fant_gym`. | Fantina (Pt): Duskull Lv24, Haunter Lv24, Mismagius Lv26 | Mapear/duplicata. |
| 4 | Cobble (`cobble`) | Maylene | `sinnoh_veilstone` / `may_gym` (6,14 6x3) | `sinnoh_veilstone:may_gym` **OK** | Sim. `sinnoh_maylene` | Maylene (Pt): Meditite Lv28, Machoke Lv29, Lucario Lv32 | Confirmar time/níveis. |
| 5 | Fen (`fen`) | Crasher Wake | `sinnoh_pastoria` / `pas_gym` (9,2 6x3) **cidade correta** | `sinnoh_pastoria:pas_gym` **MISS** | Líder existe em `sinnoh_veilstone:wait_gym` (zona errada). | Crasher Wake (Pt): Gyarados Lv33, Quagsire Lv34, Floatzel Lv37 | Mapear/duplicata. |
| 6 | Mine (`mine`) | Byron | `sinnoh_canalave` / `can_gym` (11,2 6x3) **cidade correta** | `sinnoh_canalave:can_gym` **MISS** | Líder existe em `sinnoh_iron_island:can_gym`. | Byron (Pt): Bronzor Lv37, Steelix Lv38, Bastiodon Lv41 | Mapear/duplicata. |
| 7 | Icicle (`icicle`) | Candice | `sinnoh_snowpoint` / `cand_gym` (1,14 6x3) | `sinnoh_snowpoint:cand_gym` **OK** | Sim. `sinnoh_candice` | Candice (Pt): Sneasel Lv40, Piloswine Lv40, Abomasnow Lv42, Froslass Lv44 | Confirmar time/níveis. |
| 8 | Beacon (`beacon`) | Volkner | `sinnoh_coronet` / `sin_gym` (13,1 6x4) (nome zona Sunyshore esperado, mas prédio está em `sinnoh_coronet`) | `sinnoh_coronet:sin_gym` **OK** | Sim. `sinnoh_volkner` | Volkner (Pt): Jolteon Lv46, Raichu Lv46, Luxray Lv48, Electivire Lv50 | **Revisar localização:** badge/label indica Sunyshore; prédio está em `sinnoh_coronet`. Mover para zona Sunyshore (se existir) ou criar. |

## Unova (8 insígnias)

| # | Badge | Líder | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (referência: B2W2/USUM não nativo; usar B2W2) | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Trio (`trio`) | Cilan/Chili/Cress | `unova_striaton` / `str_gym` (9,2 6x3) **cidade correta** | `unova_striaton:str_gym` **MISS** | Líder existe em `unova_route4:stri_gym` (label Cilan, theme grass). | Cilan (BW): Lillipup Lv12, Pansage Lv14 (varia por starter) | Mapear/duplicata; decidir trio vs Cilan único; alinhar tema (fire/grass/water). |
| 2 | Basic (`basic`) | Lenora | `unova_nacrene` / `nac_gym` (9,2 6x3) **cidade correta** | `unova_nacrene:nac_gym` **MISS** | Líder existe em `unova_pinwheel:nac_gym`. | Lenora (BW): Herdier Lv18, Watchog Lv20 | Mapear/duplicata. |
| 3 | Insect (`insect`) | Burgh | `unova_castelia` / `cas_gym` (22,13 6x3) | `unova_castelia:cas_gym` **OK** | Sim. `unova_burgh` | Burgh (BW): Whirlipede Lv21, Dwebble Lv21, Leavanny Lv23 | Confirmar time/níveis. |
| 4 | Bolt (`bolt`) | Elesa | `unova_nimbasa` / `nim_gym` (2,13 6x3) | `unova_nimbasa:nim_gym` **OK** | Sim. `unova_elesa` | Elesa (BW): Emolga Lv25, Emolga Lv25, Zebstrika Lv27 | Confirmar time/níveis. |
| 5 | Quake (`quake`) | Clay | `unova_driftveil` / `dri_gym` (9,2 6x3) **cidade correta** | `unova_driftveil:dri_gym` **MISS** | Líder existe em `unova_nimbasa:clay_gym`. | Clay (BW): Krokorok Lv29, Palpitoad Lv29, Excadrill Lv31 | Mapear/duplicata. |
| 6 | Jet (`jet`) | Skyla | `unova_mistralton` / `mis_gym` (9,2 6x3) **cidade correta** | `unova_mistralton:mis_gym` **MISS** | Líder existe em `unova_chargestone:sky_gym`. | Skyla (BW): Swoobat Lv33, Unfezant Lv33, Swanna Lv35 | Mapear/duplicata. |
| 7 | Freeze (`freeze`) | Brycen | `unova_icirrus` / `ici_gym` (9,2 6x3) **cidade correta** | `unova_icirrus:ici_gym` **MISS** | Líder existe em `unova_chargestone:bry_gym`. | Brycen (BW): Vanillish Lv37, Cryogonal Lv37, Beartic Lv39 | Mapear/duplicata. |
| 8 | Legend (`legend`) | Iris/Drayden | `unova_opelucid` / `ope_gym` (9,2 6x3) **cidade correta** | `unova_opelucid:ope_gym` **MISS** | Líder existe em `unova_nimbasa:uno_gym` (label "Ginásio Opelucid (Iris)", id `uno_gym`). | Iris (B2W2): Hydreigon Lv57, Druddigon Lv56, Archeops Lv56, Aggron Lv56, Lapras Lv56, Haxorus Lv58 | **Crítico:** alinhar Iris vs Drayden (BADGES diz Iris; prédio cidade diz Drayden); mapear para cidade correta. |

## Kalos (8 insígnias)

| # | Badge | Líder | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (XY, base Gen6; sem Gen7 nativo) | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | Bug (`bug`) | Viola | `kalos_santalune` / `viol_gym` (1,13 6x3) | `kalos_santalune:viol_gym` **OK** | Sim. `kalos_viola` | Viola (XY): Surskit Lv10, Vivillon Lv12 | Confirmar time/níveis. |
| 2 | Cliff (`cliff`) | Grant | `kalos_cyllage` / `cyl_gym` (11,2 6x3) **cidade correta** | `kalos_cyllage:cyl_gym` **MISS** | Líder existe em `kalos_route5:gra_gym`. | Grant (XY): Amaura Lv25, Tyrunt Lv25 | Mapear/duplicata. |
| 3 | Rumble (`rumble`) | Korrina | `kalos_shalour` / `kor_gym` (2,13 5x3) | `kalos_shalour:kor_gym` **OK** | Sim. `kalos_korrina` | Korrina (XY): Mienfoo Lv28, Machoke Lv28, Hawlucha Lv32 | Confirmar time/níveis. |
| 4 | Plant (`plant`) | Ramos | `kalos_coumarine` / `cou_gym` (11,2 6x3) **cidade correta** | `kalos_coumarine:cou_gym` **MISS** | Líder existe em `kalos_shalour:ram_gym`. | Ramos (XY): Jumpluff Lv30, Weepinbell Lv31, Gogoat Lv34 | Mapear/duplicata. |
| 5 | Voltage (`voltage`) | Clemont | `kalos_lumiose` / `cle_gym` (2,13 6x3) | `kalos_lumiose:cle_gym` **OK** | Sim. `kalos_clemont` | Clemont (XY): Emolga Lv35, Magneton Lv35, Heliolisk Lv37 | Confirmar time/níveis. |
| 6 | Fairy (`fairy`) | Valerie | `kalos_laverre` / `val_gym` (2,13 5x3) | `kalos_laverre:val_gym` **OK** | Sim. `kalos_valerie` | Valerie (XY): Mawile Lv38, Mr. Mime Lv39, Sylveon Lv42 | Confirmar time/níveis. |
| 7 | Psychic (`psychic_kalos`) | Olympia | `kalos_anistar` / `ani_gym` (11,2 6x3) **cidade correta** | `kalos_anistar:ani_gym` **MISS** | Líder existe em `kalos_lumiose:kal_gym` (label "Ginásio Anistar (Olympia)"). | Olympia (XY): Sigilyph Lv44, Slowking Lv45, Meowstic Lv48 | Mapear/duplicata. |
| 8 | Iceberg (`iceberg`) | Wulfric | `kalos_snowbelle` / `wul_gym` (2,13 6x3) | `kalos_snowbelle:wul_gym` **OK** | Sim. `kalos_wulfric` | Wulfric (XY): Abomasnow Lv56, Cryogonal Lv55, Avalugg Lv59 | Confirmar time/níveis. |

## Alola (7 Trials + 4 Kahunas + campeão)

> Alola usa Trials/Kahunas (não ginásios tradicionais). Buildings existem como kind `gym` no mapa.

| # | Badge/Crystal | Capitão/Kahuna | Zona/prédio | Interior key | Líder implementado? | Time canônico Gen 7 (SM/USUM) — referência | O que falta |
|---:|---|---|---|---|---|---|---|
| 1 | `trial_normal` | Ilima | `alola_melemele` / `trial_ilima` (15,15 5x3) | `alola_melemele:trial_ilima` **OK** | Sim. `alola_ilima` | Ilima (USUM): Gumshoos Lv10 / Smeargle Lv10 etc. (varia SM/USUM) | Confirmar time/níveis USUM; trials em Alola normalmente são Totem battles, não batalha de treinador simples. |
| 2 | `z_fighting` | Hala | `alola_melemele` / `kahuna_hala` (21,15 5x3) | `alola_melemele:kahuna_hala` **OK** | Sim. `alola_hala` | Hala (USUM): Machop Lv15, Makuhita Lv15, Crabrawler Lv16 | Confirmar. |
| 3 | `trial_water` | Lana | `alola_brooklet` / `trial_lana` (2,13 5x3) | `alola_brooklet:trial_lana` **OK** | Sim. `alola_lana` | Lana trial (Totem Wishiwashi Lv20) / battle varies | Modelar Totem se desejado. |
| 4 | `trial_grass` | Mallow | `alola_brooklet` / `trial_mallow` (25,13 5x3) | `alola_brooklet:trial_mallow` **OK** | Sim. `alola_mallow` | Mallow (Totem Lurantis Lv24) | Modelar Totem se desejado. |
| 5 | `trial_fire` | Kiawe | `alola_konikoni` / `trial_kiawe` (2,13 6x3) | `alola_konikoni:trial_kiawe` **OK** | Sim. `alola_kiawe` | Kiawe (USUM): Marowak Lv24, Magmar Lv24, Turtonator Lv25 | Confirmar. |
| 6 | `z_rock` | Olivia | `alola_konikoni` / `kahuna_olivia` (22,13 6x3) | `alola_konikoni:kahuna_olivia` **OK** | Sim. `alola_olivia` | Olivia (USUM): Anorith Lv27, Lileep Lv27, Lycanroc Lv28 | Confirmar. |
| 7 | `trial_electric` | Sophocles | `alola_ulaula` / `trial_sophocles` (2,13 5x3) | `alola_ulaula:trial_sophocles` **OK** | Sim. `alola_sophocles` | Sophocles (Totem Vikavolt Lv33) | Modelar Totem se desejado. |
| 8 | `trial_ghost` | Acerola | `alola_ulaula` / `trial_acerola` (9,13 5x3) | `alola_ulaula:trial_acerola` **OK** | Sim. `alola_acerola` | Acerola (Totem Mimikyu Lv35) | Modelar Totem se desejado. |
| 9 | `z_dark` | Nanu | `alola_ulaula` / `kahuna_nanu` (25,13 6x3) | `alola_ulaula:kahuna_nanu` **OK** | Sim. `alola_nanu` | Nanu (USUM): Sableye Lv38, Krokorok Lv38, Persian-Alola Lv39 | Confirmar. |
| 10 | `trial_fairy` | Mina | `alola_poni` / `trial_mina` (2,13 6x3) | `alola_poni:trial_mina` **OK** | Sim. `alola_mina` | Mina (USUM): Ribombee Lv55, Pelipper Lv55, Araquanid Lv55, Granbull Lv55, Shiinotic Lv55, Mawile Lv55 | Confirmar. |
| 11 | `z_ground` | Hapu | `alola_poni` / `kahuna_hapu` (22,13 6x3) | `alola_poni:kahuna_hapu` **OK** | Sim. `alola_hapu` | Hapu (USUM): Golurk Lv47, Gastrodon Lv47, Flygon Lv47, Mudsdale Lv48 | Confirmar. |
| 12 | `alola_champ` | Kukui | `alola_lanakila` / (liga/champ) | `alola_lanakila:alo_league` **OK** (contém `alola_kukui`) | Sim (interior league) | Kukui (USUM): varia por starter; Lycanroc Lv58, Braviary Lv58, Magnezone Lv58, Snorlax Lv58, Ninetales-Alola Lv58, Decidueye/Primarina/Incineroar Lv59 | Confirmar time e se deve ser "campeão" ou desafio 8. |

## Achados transversais (o que falta)

1. **Duplicação de prédios de ginásio com interior mapeado no lugar errado** (hub) e prédio correto na cidade sem interior: Hoenn (Roxanne/Norman/Brawly/Tate&Liza), Sinnoh (Roark/Gardenia/Fantina/Wake/Byron), Unova (Cilan/Lenora/Clay/Skyla/Brycen/Iris-Drayden), Kalos (Grant/Ramos/Olympia), Johto (Morty/Ecruteak). Ver `docs/audit-duplicates.md`.
2. **IDs/labels inconsistentes:** `johto_goldenrod:joh_gym` rotulado "Ginásio Ecruteak (Morty)" (deveria ser Goldenrod/Whitney ou Morty em Ecruteak); `johto_blackthorn:bla_house` é ginásio mas id parece casa; `hoenn_chimney:lav_gym` id "lav" confuso; `kanto_vermilion:ver_tournament_arena` é kind gym mas é arena.
3. **Badge/NPC alignment:** garantir que cada líder dê o `badgeId` correto (alguns têm `badgeId` explícito no interiors, outros não). Conferir consistência com `BADGES` em `pokemonData.ts`.
4. **Times/níveis:** maioria dos líderes tem time no interior, mas é necessário validar contra curva de nível da região e cânone Gen7 solicitado (principalmente Kanto LGPE e Alola USUM). Sem validação automática neste audit.
5. **Líder ausente no mapa externo (exceto Jasmine lighthouse):** por design parece ok (líder no interior), mas revisar Jasmine duplicada (lighthouse + interior ginásio).
6. **Ginásios sem pré-treinadores suficientes / puzzle:** interiores não foram auditados tile-a-tile aqui; revisar layout/puzzle por ginásio.
7. **Acesso/progressão:** travelRoutes não cobre Sinnoh/Unova/Kalos/Alola (ver `docs/audit-travel.md`), o que bloqueia progressão até esses ginásios.

## Método

- Listagem de prédios `kind=gym`/label gym via extração de `WORLD_ZONES`.
- Grep de `role: 'gym_leader'` em `worldMaps.ts` e `interiors.ts`.
- Comparação `zona:buildingId` vs chaves de `BUILDING_NPCS` em `interiors.ts`.
- BADGES extraídos de `src/data/pokemonData.ts`.
- Referências de time canônico: LGPE (Kanto), HGSS (Johto), ORAS (Hoenn), Pt/BDSP (Sinnoh), BW/B2W2 (Unova), XY (Kalos), USUM (Alola) — marcar como referência; confirmar níveis exatos na implementação.
