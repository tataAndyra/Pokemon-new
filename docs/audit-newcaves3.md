# Audit: Novas Caves Candidatas (lote 3, READ-ONLY)

Data: 2026-04-12  
Fonte: `src/data/worldMaps.ts` (zonas-pai e tiles), verificação de caminhabilidade por script (tile não sólido, não água, não prédio, não placa, não portal).  
Nenhum arquivo de código foi alterado.

## Critério

- Máximo **2 caves por região** (prioridade de implementação).
- Cada entrada usa um tile **walkable verificado** no mapa-pai.
- Pools sugeridas nos níveis da rota/zona vizinha; IDs de espécie devem ser validados em `pokemonData.ts` antes de implementar.
- Sem itens de chão no schema atual; usar NPC `giftItemId` com IDs existentes em `INITIAL_ITEMS` quando possível.

## Sinnoh (2)

### 1) Oreburgh Mine (`sinnoh_oreburgh_mine`)
- **Zona-pai:** `sinnoh_oreburgh` (24x18)
- **Entrada (tile na zona-pai):** (3,2) — walkable (`grass`), verificado; adjacente a rocha em (3,1). Colocar portal em (3,2) -> `sinnoh_oreburgh_mine` (10,17).
- **Retorno (tile de chegada na zona-pai):** (3,3) (sugestão; validar que não conflita com prédio/NPC) ou (3,2) com offset.
- **Portal de volta dentro da cave:** (10,18) -> `sinnoh_oreburgh` (3,3).
- **Tamanho/forma:** 22x20, interior, `isDarkCave: false`, `requiredBadges` alinhado a Oreburgh (2-3).
- **Pool sugerida (Lv 6-12, coerente com Oreburgh):** Geodude 7-10 (common), Zubat 6-9, Onix 9-12 (uncommon), Machop 8-11 (rare).
- **NPCs:** 1 mineiro (guide, dá `potion`/`escaperope`), 1 trabalhador (trainer: Geodude/Machop Lv10-12).
- **Lendário/gift:** nenhum lendário; gift opcional `escaperope` (ID existente).
- **Risco:** zona-pai tem prédios densos; confirmar que (3,2) não fica bloqueado por redesign futuro.

### 2) Mt. Coronet Interior (`sinnoh_coronet_1f`)
- **Zona-pai:** `sinnoh_coronet` (32x20)
- **Entrada:** (3,2) — walkable (`grass`), verificado; adjacente a rocha em (3,1). Portal (3,2) -> `sinnoh_coronet_1f` (15,18).
- **Retorno:** `sinnoh_coronet` (3,3).
- **Portal de volta:** (15,19) -> `sinnoh_coronet` (3,3). Saída norte opcional (15,0) -> `sinnoh_coronet` (17,2) para atravessar a montanha.
- **Tamanho/forma:** 32x20, interior, `isDarkCave: true` (ou false se simplificar), `requiredBadges: 10`.
- **Pool sugerida (Lv 28-38):** Zubat/Golbat 28-34, Geodude/Graveler 28-35, Machop/Machoke 30-36, Bronzor 30-35, Chingling 28-32 (raro).
- **NPCs:** 2 hikers/trainers (Graveler/Onix Lv32-36), 1 NPC guia.
- **Lendário/gift:** sem lendário na 1F; preparar gancho para Spear Pillar (Dialga/Palkia/Giratina) em fase futura.
- **Risco:** Mt. Coronet canônico é enorme (multi-andar). Esta versão é "1F mínima" para preencher o gap.

## Unova (2)

### 1) Mistralton Cave (`unova_mistralton_cave`)
- **Zona-pai:** `unova_mistralton` (24x18)
- **Entrada:** (7,10) — walkable (`tall_grass`), verificado. Portal (7,10) -> `unova_mistralton_cave` (15,18).
- **Retorno:** `unova_mistralton` (7,11).
- **Portal de volta:** (15,19) -> `unova_mistralton` (7,11).
- **Tamanho/forma:** 32x20, interior, `isDarkCave: true`, `requiredBadges: 11`.
- **Pool sugerida (Lv 28-34):** Boldore 28-32, Woobat 28-31, Aron 28-32, Axew 30-34 (raro).
- **NPCs:** 1 hiker (Aron/Boldore Lv31-33), 1 pesquisador (dá `superpotion`).
- **Lendário/gift:** Cobalion (evento estático) ou apenas gancho; se incluir, NPC/evento em câmara lateral.
- **Risco:** entrada em tile de grama alta pode confundir; preferir trocar tile para path/cave entrance visual.

### 2) Twist Mountain (`unova_twist_mountain`)
- **Zona-pai:** `unova_icirrus` (24x18)
- **Entrada:** (15,16) — walkable (`tall_grass`), verificado; adjacente a rocha em (15,15). Portal (15,16) -> `unova_twist_mountain` (15,18).
- **Retorno:** `unova_icirrus` (15,17) (verificar limite; y=17 é dentro 18 de altura).
- **Portal de volta:** (15,19) inválido se height=20? usar (15,18)/(16,18) padrão de borda. Melhor: (15,18) dentro da cave -> volta para `unova_icirrus` (15,17).
- **Tamanho/forma:** 32x20, interior, `requiredBadges: 12`.
- **Pool sugerida (Lv 28-36):** Boldore 30-35, Gurdurr 32-36, Cubchoo/Beartic 32-36, Cryogonal 34-37 (raro).
- **NPCs:** 2 trabalhadores (Boldore/Gurdurr Lv33-36), 1 nurse/healer opcional.
- **Lendário/gift:** Regigigas (pós-quest Regis) apenas gancho futuro; gift `moonstone` ou `hard stone` (se existir).
- **Risco:** precisa conexão também com rota leste (Clay Tunnel/Dragonspiral) no cânone; versão mínima só Icirrus.

## Kalos (2)

### 1) Frost Cavern (`kalos_frost_cavern`)
- **Zona-pai:** `kalos_laverre` (32x20)
- **Entrada:** (2,2) — walkable (`grass`), verificado. Portal (2,2) -> `kalos_frost_cavern` (15,18).
- **Retorno:** `kalos_laverre` (2,3).
- **Portal de volta:** (15,18) -> `kalos_laverre` (2,3).
- **Tamanho/forma:** 32x20, interior, `requiredBadges: 13`.
- **Pool sugerida (Lv 38-44):** Jynx 39-43, Piloswine 39-43, Beartic 40-44, Haunter 38-42.
- **NPCs:** 1 Team Flare grunt (Houndour/Houndoom Lv42) se houver facção; senão trainer genérico. 1 NPC guia.
- **Lendário/gift:** Abomasnow static encounter (não lendário) como "boss"; gift `icestone` se existir, senão `superpotion`.
- **Risco:** posicionamento em Laverre precisa não conflitar com layout floral.

### 2) Terminus Cave (`kalos_terminus_cave`)
- **Zona-pai:** `kalos_snowbelle` (32x20)
- **Entrada:** (3,2) — walkable (`grass`), verificado; adjacente a rocha em (3,1). Portal (3,2) -> `kalos_terminus_cave` (15,18).
- **Retorno:** `kalos_snowbelle` (3,3).
- **Portal de volta:** (15,18) -> `kalos_snowbelle` (3,3).
- **Tamanho/forma:** 32x20, interior, `isDarkCave: false`, `requiredBadges: 14`.
- **Pool sugerida (Lv 44-50):** Graveler 44-48, Lairon 44-48, Durant 45-49, Ariados 44-47.
- **NPCs:** 2 trainers (Graveler/Durant Lv46-49), 1 pesquisador.
- **Lendário/gift:** Zygarde (forma 50%) evento em câmara final — alto valor; se adiar, deixar câmara vazia com placa.
- **Risco:** Zygarde depende de flags/evento; sem isso vira "caixa vazia".

## Alola (2)

### 1) Diglett's Tunnel (`alola_diglett_tunnel`)
- **Zona-pai:** `alola_route6` (26x16)
- **Entrada:** (2,2) — walkable (`grass`), verificado. Portal (2,2) -> `alola_diglett_tunnel` (10,16).
- **Retorno:** `alola_route6` (2,3).
- **Portal de volta:** (10,17) inválido (height 18 => y 0-17 ok; usar 10,17). Melhor (10,16)/(11,16) como área e (10,17) saída. Saída alternativa para `alola_paniola` (se existir) para ser túnel real.
- **Tamanho/forma:** 22x18, interior/caverna, `requiredBadges: 12`.
- **Pool sugerida (Lv 20-28):** Diglett-Alola 20-26, Zubat 20-25, Roggenrola 22-27, Larvitar 24-28 (raro).
- **NPCs:** 1 hiker, 1 trabalhador.
- **Lendário/gift:** nenhum; gift `escaperope`.
- **Risco:** precisa segunda saída para ser túnel (Route 6 <-> Route 7/Paniola side). Verificar zona de saída.

### 2) Mount Lanakila Interior (`alola_lanakila_cave`)
- **Zona-pai:** `alola_lanakila` (32x20)
- **Entrada:** (3,2) — walkable (`grass`), verificado; adjacente a rocha em (3,1). Portal (3,2) -> `alola_lanakila_cave` (15,18).
- **Retorno:** `alola_lanakila` (3,3).
- **Portal de volta:** (15,18) -> `alola_lanakila` (3,3). Portal norte (15,1) -> `alola_lanakila` (17,2) ou para câmara da liga.
- **Tamanho/forma:** 32x20, interior, `isDarkCave: false`, `requiredBadges: 14`.
- **Pool sugerida (Lv 42-50):** Golbat 42-46, Sneasel 42-46, Absol 44-48, Glalie 44-48, Drampa 45-50 (raro).
- **NPCs:** 2 trainers de elite (Absol/Glalie Lv46-50), 1 nurse.
- **Lendário/gift:** Necrozma/ Tapu não aqui (canônico varia); melhor sem lendário, só preparação para liga. Gift `fullrestore`.
- **Risco:** Lanakila já funciona como hub da liga; cave precisa não quebrar fluxo.

## Checklist de implementação (quando for fazer)

- [ ] Confirmar tile de entrada ainda walkable no estado atual do mapa-pai.
- [ ] Criar zona com `isInterior: true` (cave) e `tiles` com chão/caverna.
- [ ] Adicionar portal de ida no pai e de volta na cave (bidirecional).
- [ ] Adicionar `wildPool` com níveis coerentes.
- [ ] Adicionar 1-3 NPCs (guide/trainer) e 1 sign.
- [ ] Se `isDarkCave`, definir regra de Flash (HM05) no engine.
- [ ] Rodar `tmp-all-audit.mjs` e `scripts/auditContent.ts`.
- [ ] Não colocar lendário sem evento/flag.
