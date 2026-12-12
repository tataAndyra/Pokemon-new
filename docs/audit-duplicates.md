# Audit: Duplicatas / Rótulos Incorretos de Prédios (READ-ONLY)

Data: 2026-04-12  
Fonte: `src/data/worldMaps.ts` (buildings), `src/data/interiors.ts` (chaves de interior), extração estruturada dos mapas.  
Nenhum arquivo de código foi alterado.

## Critério

Marcado como problema quando:
- o mesmo ginásio/líder aparece em mais de uma zona; e/ou
- o prédio está numa zona que não corresponde ao nome/label; e/ou
- a zona "correta" tem o prédio mas **não tem mapeamento de interior** (`BUILDING_NPCS['zona:buildingId']`), enquanto a zona "errada" tem.

## Achados principais (ginásios duplicados/mal mapeados)

| Grupo | Zona/prédio (correto pelo nome) | Zona/prédio (duplicado/misplaced) | Interior mapeado? | Evidência | Sugestão |
|---|---|---|---|---|---|
| Morty (Ecruteak) | `johto_ecruteak` / `ecr_gym` (x9,y2,6x3, label "Ginásio Ecruteak — Morty") | `johto_goldenrod` / `joh_gym` (x13,y1,6x4, label "Ginásio Ecruteak (Morty)") | Correto: **MISS**. Duplicado: **OK** (`johto_goldenrod:joh_gym`) | Interior/NPC do Morty está ligado ao prédio em Goldenrod; Goldenrod também tem `joh_gym_whitney` (Whitney) no mesmo mapa. | Mover key de interior para `johto_ecruteak:ecr_gym` (ou renomear id). Remover/renomear `johto_goldenrod:joh_gym` para não conflitar com Whitney. Ajustar label/id. |
| Roxanne (Rustboro) | `hoenn_rustboro` / `rus_gym` (x9,y2,6x3, "Ginásio Rustboro — Roxanne") | `hoenn_route101` / `rust_gym` (x2,y14,6x3, "Ginásio Rustboro — Roxanne") | Correto: **MISS**. Duplicado: **OK** (`hoenn_route101:rust_gym`) | `hoenn_route101` (nome "Littleroot & Rota 104") contém Rustboro gym e Petalburg gym. | Remover gym de Rustboro de `hoenn_route101`; mapear interior para `hoenn_rustboro:rus_gym`. |
| Norman (Petalburg) | `hoenn_petalburg` / `pet_gym` (x9,y2,6x3, "Ginásio Petalburg — Norman") | `hoenn_route101` / `pet_gym` (x22,y15,6x3, "Ginásio Petalburg — Norman") | Correto: **MISS**. Duplicado: **OK** (`hoenn_route101:pet_gym`) | Mesmo caso. | Remover de `hoenn_route101`; mapear interior para `hoenn_petalburg:pet_gym`. |
| Brawly (Dewford) | `hoenn_dewford` / `dew_gym` (x11,y2,6x3, "Ginásio Dewford — Brawly") | `hoenn_slateport` / `dew_gym` (x23,y14,6x3, "Ginásio Dewford — Brawly") | Correto: **MISS**. Duplicado: **OK** (`hoenn_slateport:dew_gym`) | Slateport abriga ginásio de Dewford. | Mover interior para `hoenn_dewford:dew_gym`; remover duplicata de Slateport. |
| Tate & Liza (Mossdeep) | `hoenn_mossdeep` / `mos_gym` (x9,y2,6x3, "Ginásio Mossdeep — Tate & Liza") | `hoenn_lilycove` / `mos_gym` (x21,y14,6x3, "Ginásio Mossdeep — Tate & Liza") | Correto: **MISS**. Duplicado: **OK** (`hoenn_lilycove:mos_gym`) | Lilycove abriga Mossdeep gym. | Mover interior para `hoenn_mossdeep:mos_gym`; remover duplicata de Lilycove. |
| Roark (Oreburgh) | `sinnoh_oreburgh` / `ore_gym` (x9,y2,6x3) | `sinnoh_route209` / `ore_gym` (x2,y13,6x3) | Correto: **MISS**. Duplicado: **OK** (`sinnoh_route209:ore_gym`) | Route 209 é hub com Oreburgh+Hearthome gyms. | Mapear para Oreburgh; remover duplicata do hub. |
| Fantina (Hearthome) | `sinnoh_hearthome` / `hea_gym` (x9,y2,6x3) | `sinnoh_route209` / `fant_gym` (x22,y13,6x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`sinnoh_route209:fant_gym`) | IDs diferentes (`hea_gym` vs `fant_gym`) aumentam risco de confusão. | Padronizar id (`hea_gym` ou `fant_gym`) e mapear para `sinnoh_hearthome`. |
| Gardenia (Eterna) | `sinnoh_eterna` / `ete_gym` (x9,y2,6x3) | `sinnoh_eterna_forest` / `ete_gym` (x8,y14,6x3) | Correto: **MISS**. Duplicado: **OK** (`sinnoh_eterna_forest:ete_gym`) | Forest contém gym de cidade. | Mapear para Eterna; remover duplicata da floresta. |
| Byron (Canalave) | `sinnoh_canalave` / `can_gym` (x11,y2,6x3) | `sinnoh_iron_island` / `can_gym` (x21,y13,6x3) | Correto: **MISS**. Duplicado: **OK** (`sinnoh_iron_island:can_gym`) | Iron Island contém Canalave gym. | Mapear para Canalave; remover duplicata. |
| Crasher Wake (Pastoria) | `sinnoh_pastoria` / `pas_gym` (x9,y2,6x3) | `sinnoh_veilstone` / `wait_gym` (x20,y14,6x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`sinnoh_veilstone:wait_gym`) | Veilstone contém Pastoria gym; id `wait_gym`. | Padronizar id e mapear para Pastoria. |
| Cilan (Striaton) | `unova_striaton` / `str_gym` (x9,y2,6x3, label "Trio Elemental", theme fire) | `unova_route4` / `stri_gym` (x22,y13,6x3, label "Cilan", theme grass, id diferente) | Correto: **MISS**. Duplicado: **OK** (`unova_route4:stri_gym`) | Label/tema/id divergentes entre as duas cópias. | Unificar: escolher uma identidade (Cilan/Trio), um id, mapear para Striaton. |
| Lenora (Nacrene) | `unova_nacrene` / `nac_gym` (x9,y2,6x3) | `unova_pinwheel` / `nac_gym` (x2,y14,6x3) | Correto: **MISS**. Duplicado: **OK** (`unova_pinwheel:nac_gym`) | Pinwheel contém Nacrene gym. | Mapear para Nacrene. |
| Clay (Driftveil) | `unova_driftveil` / `dri_gym` (x9,y2,6x3) | `unova_nimbasa` / `clay_gym` (x22,y13,6x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`unova_nimbasa:clay_gym`) | Nimbasa contém 3 ginásios (Opelucid/Iris, Nimbasa/Elesa, Driftveil/Clay). | Mapear para Driftveil; remover duplicata de Nimbasa. |
| Skyla (Mistralton) | `unova_mistralton` / `mis_gym` (x9,y2,6x3) | `unova_chargestone` / `sky_gym` (x2,y13,6x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`unova_chargestone:sky_gym`) | Chargestone contém Mistralton+Icirrus gyms. | Mapear para Mistralton. |
| Brycen (Icirrus) | `unova_icirrus` / `ici_gym` (x9,y2,6x3) | `unova_chargestone` / `bry_gym` (x22,y13,6x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`unova_chargestone:bry_gym`) | Mesmo hub. | Mapear para Icirrus. |
| Iris/Drayden (Opelucid) | `unova_opelucid` / `ope_gym` (x9,y2,6x3, label Drayden, theme dragon) | `unova_nimbasa` / `uno_gym` (x13,y1,6x4, label "Opelucid (Iris)") | Correto: **MISS**. Duplicado: **OK** (`unova_nimbasa:uno_gym`) | Conflito de identidade (Iris vs Drayden) além de duplicação. BADGES diz Iris/Legend. | Definir líder canônico (Iris), padronizar label/id/tema, mapear para Opelucid. |
| Grant (Cyllage) | `kalos_cyllage` / `cyl_gym` (x11,y2,6x3) | `kalos_route5` / `gra_gym` (x2,y13,5x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`kalos_route5:gra_gym`) | Route 5 contém Cyllage gym. | Mapear para Cyllage. |
| Ramos (Coumarine) | `kalos_coumarine` / `cou_gym` (x11,y2,6x3) | `kalos_shalour` / `ram_gym` (x25,y13,5x3, id diferente) | Correto: **MISS**. Duplicado: **OK** (`kalos_shalour:ram_gym`) | Shalour contém Coumarine gym. | Mapear para Coumarine. |
| Olympia (Anistar) | `kalos_anistar` / `ani_gym` (x11,y2,6x3, theme ice no prédio cidade) | `kalos_lumiose` / `kal_gym` (x13,y1,6x4, label "Anistar (Olympia)") | Correto: **MISS**. Duplicado: **OK** (`kalos_lumiose:kal_gym`) | Lumiose contém Anistar gym; prédio cidade tem theme `ice` mas Olympia é Psychic. | Mapear para Anistar; corrigir theme para psychic; remover duplicata de Lumiose. |

## Outros problemas de rótulo/placement (não duplicata 1:1)

| Zona | Prédio | Coord | Problema | Sugestão |
|---|---|---:|---|---|
| `hoenn_route101` | `r104_center` "Centro Petalburg" (3,7 4x3) | (3,7) | Label de Petalburg dentro de zona nomeada "Littleroot & Rota 104" | Renomear para "Centro Pokémon (Littleroot)" ou mover prédio. |
| `hoenn_route101` | `r104_lab` "Lab. Prof. Birch" (23,11 5x3) | (23,11) | Ok para Littleroot, mas zona mistura 3 locais. | Dividir zona ou renomear coerentemente. |
| `hoenn_route101` | sinais/portais | — | Placa diz "Norte -> Porto Slateport" mas portal norte vai para `hoenn_petalburg`; conexões textuais confusas. | Alinhar placas, labels de portal e nome da zona. |
| `johto_goldenrod` | `joh_gym` "Ginásio Ecruteak (Morty)" | (13,1) | Ginásio de outra cidade dentro de Goldenrod. | Remover/transformar em prédio correto. |
| `johto_blackthorn` | `bla_house` "Ginásio Blackthorn (Clair)" kind=gym | (13,2) | ID usa `house` mas é gym. | Renomear id para `bla_gym` (e atualizar interior key). |
| `hoenn_chimney` | `lav_gym` "Ginásio Lavaridge — Flannery" | (22,14) | ID `lav_gym` sugere Lavender/Lavarre; confuso. | Renomear para `lava_gym`/`flan_gym`. |
| `sinnoh_coronet` | `sin_gym` "Ginásio Sunyshore (Volkner)" | (13,1) | Ginásio de Sunyshore colocado em Mt. Coronet. | Mover para zona Sunyshore (criar se necessário) ou renomear zona. |
| `unova_nimbasa` | `uno_gym` "Ginásio Opelucid (Iris)" | (13,1) | Ginásio de Opelucid dentro de Nimbasa. | Mover para Opelucid. |
| `kalos_lumiose` | `kal_gym` "Ginásio Anistar (Olympia)" | (13,1) | Ginásio de Anistar dentro de Lumiose. | Mover para Anistar. |
| `kanto_vermilion` | `ver_tournament_arena` "Arena de Torneios Vermilion" | (24,11) | kind `gym` mas não é ginásio de badge. | Trocar kind para `house`/`arena` (se suportado) ou manter mas excluir de lógica de ginásio. |
| `hoenn_slateport` | `dew_gym` | (23,14) | Ginásio de Dewford em Slateport (duplicata). | Remover. |
| `hoenn_lilycove` | `mos_gym` | (21,14) | Ginásio de Mossdeep em Lilycove (duplicata). | Remover. |

## Impacto prático

- O jogador pode encontrar o **prédio de ginásio na cidade "certa"** mas sem o líder/interior mapeado (MISS), enquanto o ginásio funcional está numa zona hub errada.
- Isso quebra descoberta natural, progressão e coerência de mapa.
- A correção exige alinhar **ambos**: `worldMaps.ts` (building id/posição/label) e `interiors.ts` (chave `zona:buildingId` e NPCs).

## Prioridade de correção

1. **P1 (quebra progressão):** Morty/Ecruteak, Roxanne/Rustboro, Norman/Petalburg, Brawly/Dewford, Tate&Liza/Mossdeep, Roark/Oreburgh, Gardenia/Eterna, Byron/Canalave, Wake/Pastoria, Fantina/Hearthome, Cilan/Striaton, Lenora/Nacrene, Clay/Driftveil, Skyla/Mistralton, Brycen/Icirrus, Iris/Opelucid, Grant/Cyllage, Ramos/Coumarine, Olympia/Anistar.
2. **P2 (coerência):** hoenn_route101 mistura de cidades, rótulos/ids confusos (`bla_house`, `lav_gym`, `wait_gym`, etc.), ginásio em zona temática errada (Sunyshore em Coronet).
3. **P3 (polimento):** arena de torneio com kind gym, temas inconsistentes (Anistar city building theme ice). 

## Checklist de correção (para implementação futura)

- [ ] Para cada P1, escolher localização canônica (cidade).
- [ ] Renomear building id para padrão (`<cidade>_gym`) quando necessário.
- [ ] Atualizar chave em `interiors.ts` para `<zona_correta>:<building_id>`.
- [ ] Remover prédio duplicado da zona hub.
- [ ] Validar portal/entrada e posição do tapete/porta.
- [ ] Confirmar badgeId/leader/dialog/reward após mover.
- [ ] Rodar `tmp-all-audit.mjs` e `scripts/auditContent.ts`.
