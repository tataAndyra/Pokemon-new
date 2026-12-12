# Audit: Viagem / Acesso entre Regiões (READ-ONLY)

Data: 2026-04-12  
Fonte: `src/data/travelRoutes.ts`, `src/data/worldMaps.ts` (portais), `src/data/storyData.ts`, `src/data/pokemonData.ts` (BADGES).  
Nenhum arquivo de código foi alterado.

## Resumo

- Existem **rotas de transporte canônicas modeladas** apenas para Kanto↔Johto e intra-Hoenn (`travelRoutes.ts`).
- Apesar disso, **todas as regiões são alcançáveis a pé** hoje por portais de borda no mapa (cross-region portals). Isso funciona, mas é **não-canônico** e pouco claro para o jogador.
- `storyData.ts` não controla acesso por transporte; só define capítulos/presentes regionais. `BADGES` mencionam "Portal para Hoenn/Sinnoh/Unova/Kalos/Alola" em textos de unlock, mas isso é texto, não implementação de viagem.

## 1) Rotas de viagem implementadas (`src/data/travelRoutes.ts`)

### Barco (`BOAT_ROUTES`)
| Rota | De (zona) | Para (conexão) | Região | Requisito | Custo | Observação |
|---|---|---|---|---:|---:|---|
| S.S. Aqua | `kanto_vermilion` | Olivine (Johto) | Kanto | 3 badges | 500 | Canônico |
| S.S. Aqua | `johto_olivine` | Vermilion (Kanto) | Johto | 3 badges | 500 | Canônico |
| S.S. Tidal | `hoenn_slateport` | Lilycove (Hoenn) | Hoenn | 5 badges | 300 | Intra-regional |
| S.S. Tidal | `hoenn_lilycove` | Slateport (Hoenn) | Hoenn | 5 badges | 300 | Intra-regional |

### Trem/Teleférico (`TRAIN_ROUTES`)
| Rota | De (zona) | Para | Região | Requisito | Custo | Observação |
|---|---|---|---|---:|---:|---|
| Magnet Train | `kanto_saffron` | Goldenrod (Johto) | Kanto | 3 badges | 300 | Canônico |
| Magnet Train | `johto_goldenrod` | Saffron (Kanto) | Johto | 3 badges | 300 | Canônico |
| Cable Car | `hoenn_mauville` | Mt. Chimney (Hoenn) | Hoenn | 5 badges | 300 | Intra-regional |

**Ausentes em travelRoutes:** Sinnoh, Unova, Kalos, Alola (nenhuma entrada de barco/trem/avião).

## 2) Como o jogador chega HOJE (estado real)

### Kanto ↔ Johto
- **Canônico (implementado):** S.S. Aqua (Vermilion ↔ Olivine) e Magnet Train (Saffron ↔ Goldenrod).
- **Também por portal de mapa:** `kanto_indigo` ↔ `johto_route29` (leste/oeste, x=31/y=10-11); `johto_route26` -> `kanto_indigo` (norte); `johto_route27` -> `hoenn_route101` (leste, já cruza para Hoenn).

### Johto ↔ Hoenn
- **Sem transporte canônico.**
- **Por portal de mapa:**
  - `hoenn_route101` (0,10-11) -> `johto_blackthorn` (oeste, "Oeste → Johto (Blackthorn)")
  - `johto_route27` (25,7-8) -> `hoenn_route101` ("Leste → Littleroot (Hoenn)")
- Chegada em Hoenn hoje: andando até Blackthorn/Route 27 e cruzando borda do mapa.

### Hoenn ↔ Sinnoh
- **Sem transporte canônico.**
- **Por portal de mapa:** `hoenn_sootopolis` (31,10-11) ↔ `sinnoh_route209` (0,10-11), label "Leste → Rota 209 (Sinnoh)" / "Oeste → Hoenn (Sootopolis)".

### Sinnoh ↔ Unova
- **Sem transporte canônico.**
- **Por portal de mapa:** `sinnoh_coronet` (31,10-11) ↔ `unova_route4` (0,10-11).

### Unova ↔ Kalos
- **Sem transporte canônico.**
- **Por portal de mapa:** `unova_nimbasa` (31,10-11) ↔ `kalos_route5` (0,10-11).

### Kalos ↔ Alola
- **Sem transporte canônico.**
- **Por portal de mapa:** `kalos_lumiose` (31,10-11) ↔ `alola_melemele` (0,10-11).

## 3) Avaliação

| Região alvo | Acesso hoje | Canonicidade | Risco |
|---|---|---|---|
| Sinnoh | Sim (portal Sootopolis ↔ Route 209) | Baixa (borda de mapa arbitrária) | Jogador pode chegar cedo/sem contexto; sem gate narrativo. |
| Unova | Sim (portal Mt. Coronet ↔ Route 4) | Baixa | Idem. |
| Kalos | Sim (portal Nimbasa ↔ Route 5) | Baixa | Idem. |
| Alola | Sim (portal Lumiose ↔ Melemele) | Baixa | Idem. |

Problemas adicionais:
- `hoenn_route101` está nomeada "Littleroot & Rota 104" mas conecta a oeste com `johto_blackthorn` (muito não-canônico) e a norte com `hoenn_petalburg` (label diz Petalburg; nome da zona mistura locais).
- Conexões por borda não usam `requiredBadges`/`requiresItemId` de forma consistente (não auditado campo a campo aqui) — risco de pular progressão.
- Não existe "hub de viagem" global para regiões sem porto/trem (Sinnoh/Unova/Kalos/Alola).

## 4) Rotas canônicas faltantes (sugestão)

> Observação: Pokémon não tem uma única malha canônica inter-regional para todas as regiões; usar "equivalente plausível/canônico de transporte" e gate por badges.

| De | Para | Transporte canônico/plausível | Zona de origem (existente) | Zona destino (existente) | Gate sugerido |
|---|---|---|---|---|---|
| Kanto/Johto | Hoenn | S.S. Tidal / ferry inter-regional (ou evento) | `kanto_vermilion` ou `hoenn_slateport` | `hoenn_slateport` / `hoenn_lilycove` | 8+ badges Johto/Kanto; item Ticket |
| Hoenn | Sinnoh | Ferry/avião (não canônico direto; aceitar "porto" ou "aeroporto") | `hoenn_lilycove` | `sinnoh_canalave` (existe) ou nova zona porto | badge `rain` |
| Sinnoh | Unova | Barco/avião (Castelia tem porto) | `sinnoh_canalave` | `unova_castelia` (existe) | badge `beacon` |
| Unova | Kalos | Avião/barco (Lumiose/Mistralton tem aeroporto) | `unova_mistralton` | `kalos_lumiose` (existe) | badge `legend` |
| Kalos | Alola | Avião (Lumiose ↔ Hau'oli/Melemele) | `kalos_lumiose` | `alola_melemele` (existe) | badge `psychic_kalos` |

## 5) Plano concreto (mínimo, sem quebrar o que existe)

### Fase A — Tornar acesso explícito (baixo risco)
1. Em `travelRoutes.ts`, adicionar rotas de barco/avião para os pares acima usando zonas já existentes:
   - `hoenn_lilycove` ↔ `sinnoh_canalave` (porto)
   - `sinnoh_canalave` ↔ `unova_castelia` (porto)
   - `unova_mistralton`/`unova_castelia` ↔ `kalos_lumiose` (aeroporto)
   - `kalos_lumiose` ↔ `alola_melemele` (aeroporto)
2. Definir `requiredBadges` alinhado aos badges de entrada da região (rain/beacon/legend/psychic_kalos).
3. Definir `arrivalX/arrivalY` seguros (tiles caminháveis) nas zonas destino.
4. Adicionar UI/label de transporte coerente (porto/aeroporto) nas zonas.

### Fase B — Gates de progressão
1. Revisar portais de borda cross-region em `worldMaps.ts`:
   - `hoenn_sootopolis` ↔ `sinnoh_route209`
   - `sinnoh_coronet` ↔ `unova_route4`
   - `unova_nimbasa` ↔ `kalos_route5`
   - `kalos_lumiose` ↔ `alola_melemele`
   - `johto_route27` ↔ `hoenn_route101`
   - `hoenn_route101` ↔ `johto_blackthorn`
2. Decidir: manter como atalho secreto (com badge alto) ou remover/substituir por transporte canônico.
3. Se manter, adicionar `requiredBadges`/`requiresItemId` para evitar skip de história.

### Fase C — Coerência de mapa
1. Corrigir `hoenn_route101` (nome/labels/buildings misturados: Littleroot/Petalburg/Rustboro).
2. Garantir que cada região tenha um "ponto de chegada" canônico com placa/NPC explicando transporte.
3. Atualizar `BADGES[].unlocks` para refletir o meio real de viagem.

## 6) Dados úteis (zonas existentes para destino)

- Sinnoh: `sinnoh_canalave` (tem porto no label do ginásio? cidade costeira), `sinnoh_jubilife`, `sinnoh_league`.
- Unova: `unova_castelia` (cidade portuária), `unova_mistralton` (aeroporto no cânone).
- Kalos: `kalos_lumiose` (hub central), `kalos_coumarine` (costeira).
- Alola: `alola_melemele` (Hau'oli area), `alola_heahea`.

## 7) Evidências (portais cross-region detectados)

Total: 26 portais (13 pares bidirecionais).

- `kanto_indigo` ↔ `johto_route29`
- `johto_route26` -> `kanto_indigo`
- `johto_route27` -> `hoenn_route101`
- `hoenn_route101` -> `johto_blackthorn`
- `hoenn_sootopolis` ↔ `sinnoh_route209`
- `sinnoh_coronet` ↔ `unova_route4`
- `unova_nimbasa` ↔ `kalos_route5`
- `kalos_lumiose` ↔ `alola_melemele`
