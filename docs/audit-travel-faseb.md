# Audit: Travel Fase B — Gates de Portais de Borda (READ-ONLY)

Data: 2026-04-12  
Fonte (re-lida do disco): `src/data/worldMaps.ts` (portais cross-region extraídos), `src/data/travelRoutes.ts`, `docs/audit-travel.md`.  
Nenhum arquivo de código foi alterado.

## Objetivo

Propor gates para os 13 pares de portais de borda (cross-region), coerentes com as rotas de barco/trem de Fase A, avaliar risco de soft-lock para quem já cruzou sem insígnias, e dar recomendação final (gate / atalho secreto / remoção).

## Baseline (Fase A / travelRoutes.ts)

| Rota (travelRoutes) | Tipo | Origem | Destino | requiredBadges | Custo |
|---|---|---|---|---:|---:|
| S.S. Aqua | boat | kanto_vermilion ↔ johto_olivine | Kanto↔Johto | 3 | 500 |
| Magnet Train | train | kanto_saffron ↔ johto_goldenrod | Kanto↔Johto | 3 | 300 |
| S.S. Tidal | boat | hoenn_slateport ↔ hoenn_lilycove | intra-Hoenn | 5 | 300 |
| Ferry inter-regional | boat | hoenn_slateport/lilycove ↔ sinnoh_canalave | Hoenn↔Sinnoh | 8 | 1000 |
| Ferry/voo | boat | sinnoh_canalave ↔ unova_castelia | Sinnoh↔Unova | 16 | 1500 |
| Voo | boat/air | unova_castelia ↔ kalos_lumiose | Unova↔Kalos | 24 | 2000 |
| Voo | boat/air | kalos_lumiose ↔ alola_melemele | Kalos↔Alola | 32 | 2500 |
| Cable Car | train | hoenn_mauville ↔ hoenn_chimney | intra-Hoenn | 4 | 0 |
| Seagallop Sevii | train-route data | kanto_vermilion ↔ sevii_* | Kanto↔Sevii | 7 | 200 + `tri_pass` |

Observação: os gates de Fase A escalam por total de insígnias (8/16/24/32 para saltos inter-regionais), enquanto alguns portais de borda já têm gates menores (8/10/11/12/13) só no sentido "para frente". Há **inconsistência de progressão**.

## Os 13 pares de portais de borda (estado real no disco)

Total: 26 entradas de portal (13 pares bidirecionais por tile; alguns são one-way).

| # | Par (from -> to) | Tiles (x,y)->(tx,ty) | reqBadges atual | reqItem | Direção | Região |
|---:|---|---|---:|---|---|---|
| 1 | `kanto_indigo` -> `johto_route29` | (31,10)->(1,10) | 8 | — | Kanto -> Johto | borda leste Indigo |
| 2 | `kanto_indigo` -> `johto_route29` | (31,11)->(1,11) | 8 | — | Kanto -> Johto | borda leste Indigo |
| 3 | `johto_route29` -> `kanto_indigo` | (0,10)->(30,10) | 0 | — | Johto -> Kanto | volta |
| 4 | `johto_route29` -> `kanto_indigo` | (0,11)->(30,11) | 0 | — | Johto -> Kanto | volta |
| 5 | `johto_route26` -> `kanto_indigo` | (9,0)->(1,10) | 0 | — | Johto -> Kanto | norte (one-way) |
| 6 | `johto_route26` -> `kanto_indigo` | (10,0)->(1,11) | 0 | — | Johto -> Kanto | norte (one-way) |
| 7 | `johto_route27` -> `hoenn_route101` | (25,7)->(1,10) | 0 | — | Johto -> Hoenn | leste (one-way) |
| 8 | `johto_route27` -> `hoenn_route101` | (25,8)->(1,11) | 0 | — | Johto -> Hoenn | leste (one-way) |
| 9 | `hoenn_route101` -> `johto_blackthorn` | (0,10)->(30,10) | 0 | — | Hoenn -> Johto | oeste (one-way) |
| 10 | `hoenn_route101` -> `johto_blackthorn` | (0,11)->(30,11) | 0 | — | Hoenn -> Johto | oeste (one-way) |
| 11 | `hoenn_sootopolis` -> `sinnoh_route209` | (31,10)->(1,10) | 10 | — | Hoenn -> Sinnoh | leste |
| 12 | `hoenn_sootopolis` -> `sinnoh_route209` | (31,11)->(1,11) | 10 | — | Hoenn -> Sinnoh | leste |
| 13 | `sinnoh_route209` -> `hoenn_sootopolis` | (0,10)->(30,10) | 0 | — | Sinnoh -> Hoenn | volta |
| 14 | `sinnoh_route209` -> `hoenn_sootopolis` | (0,11)->(30,11) | 0 | — | Sinnoh -> Hoenn | volta |
| 15 | `sinnoh_coronet` -> `unova_route4` | (31,10)->(1,10) | 11 | — | Sinnoh -> Unova | leste |
| 16 | `sinnoh_coronet` -> `unova_route4` | (31,11)->(1,11) | 11 | — | Sinnoh -> Unova | leste |
| 17 | `unova_route4` -> `sinnoh_coronet` | (0,10)->(30,10) | 0 | — | Unova -> Sinnoh | volta |
| 18 | `unova_route4` -> `sinnoh_coronet` | (0,11)->(30,11) | 0 | — | Unova -> Sinnoh | volta |
| 19 | `unova_nimbasa` -> `kalos_route5` | (31,10)->(1,10) | 12 | — | Unova -> Kalos | leste |
| 20 | `unova_nimbasa` -> `kalos_route5` | (31,11)->(1,11) | 12 | — | Unova -> Kalos | leste |
| 21 | `kalos_route5` -> `unova_nimbasa` | (0,10)->(30,10) | 0 | — | Kalos -> Unova | volta |
| 22 | `kalos_route5` -> `unova_nimbasa` | (0,11)->(30,11) | 0 | — | Kalos -> Unova | volta |
| 23 | `kalos_lumiose` -> `alola_melemele` | (31,10)->(1,10) | 13 | — | Kalos -> Alola | leste |
| 24 | `kalos_lumiose` -> `alola_melemele` | (31,11)->(1,11) | 13 | — | Kalos -> Alola | leste |
| 25 | `alola_melemele` -> `kalos_lumiose` | (0,10)->(30,10) | 0 | — | Alola -> Kalos | volta |
| 26 | `alola_melemele` -> `kalos_lumiose` | (0,11)->(30,11) | 0 | — | Alola -> Kalos | volta |

> Contagem "13 pares": os 26 portais acima formam 13 pares de tiles (cada linha é um portal; 2 linhas = 1 par bidirecional por borda visual). O usuário pediu gates para os 13 pares; abaixo eu trato por par lógico.

## Recomendações por par lógico

### A. Kanto Indigo <-> Johto Route 29 (pares 1-4)
- **Estado:** forward (Kanto->Johto) exige 8 badges; volta livre.
- **Coerência Fase A:** Fase A permite Kanto<->Johto por S.S. Aqua/Magnet Train com 3 badges. Gate de 8 no portal de borda é **mais restritivo** que o transporte canônico.
- **Risco soft-lock:** baixo. Quem já cruzou para Johto pode voltar (volta livre). Quem está em Johto com <8 badges não entra por Indigo leste, mas pode usar transporte canônico (3).
- **Recomendação:** **GATE suave / alinhar para 3 badges** nos dois sentidos, ou manter 8 como "atalho terrestre pós-Kanto" mas deixar transporte como rota principal. Não remover (é conexão geográfica clássica Indigo Plateau <-> Route 29).
- **Gate sugerido:** `requiredBadges: 3` em ambos os sentidos (coerente com Magnet Train/S.S. Aqua). Alternativa: 8 só no sentido Kanto->Johto e 0 na volta (como hoje) se a intenção for pós-campeão Kanto.

### B. Johto Route 26 -> Kanto Indigo (pares 5-6, one-way)
- **Estado:** sem gate.
- **Coerência:** Route 26 norte para Indigo é canônico (Victory Road approach). Sem equivalente em Fase A.
- **Risco soft-lock:** médio se jogador chegar a Indigo cedo sem badges/nível; mas é progressão natural.
- **Recomendação:** **MANTER** sem badge gate (ou gate baixo 8 se quiser forçar Liga Kanto completa). Preferível: `requiredBadges: 8` (entrada no Planalto Índigo / pós-8 insígnias Kanto) OU deixar livre pois o conteúdo de Indigo já controla.
- **Gate sugerido:** `requiredBadges: 8` (coerente com "entrada na Liga"), aplicar só neste sentido.

### C. Johto Route 27 -> Hoenn Route 101 (pares 7-8, one-way)
- **Estado:** sem gate. **Altamente não-canônico** (Johto->Hoenn a pé por rota).
- **Coerência Fase A:** Hoenn por ferry inter-regional exige 8 badges no travelRoutes (Hoenn/Slateport->Canalave é 8; mas não há rota Kanto/Johto->Hoenn no travelRoutes, só Hoenn<->Sinnoh). Gap: Fase A não definiu transporte Johto/Kanto->Hoenn.
- **Risco soft-lock:** ALTO. Jogador pode entrar em Hoenn cedo sem transporte de volta, sem contexto, e com curva de nível desalinhada. Volta depende do par 9-10.
- **Recomendação:** **GATE forte ou REMOÇÃO**.
  - Opção 1 (gate): `requiredBadges: 16` em ambos os lados (pós-Johto completo), coerente com escala Fase A.
  - Opção 2 (preferida): **remover** este atalho e criar transporte canônico Johto/Kanto -> Hoenn (porto/ferry) em Fase A. Se manter, marcar como "atalho secreto" com `requiredBadges: 16`.
- **Gate sugerido:** `requiredBadges: 16` + placa de aviso; ou remoção.

### D. Hoenn Route 101 -> Johto Blackthorn (pares 9-10, one-way)
- **Estado:** sem gate. Também não-canônico (Hoenn->Johto por Littleroot/Blackthorn).
- **Coerência Fase A:** nenhum transporte cobre esse par.
- **Risco soft-lock:** ALTO para novos jogadores (pode cair em Johto sem preparo); para quem já cruzou, bloquear volta seria pior.
- **Recomendação:** **ATALHO SECRETO com gate** ou remoção. Se C for gateado, D deve ser gateado simetricamente para evitar one-way trap.
- **Gate sugerido:** `requiredBadges: 16` simétrico com C. **Não deixar one-way livre** quando o outro lado for gateado.

### E. Hoenn Sootopolis <-> Sinnoh Route 209 (pares 11-14)
- **Estado:** forward Hoenn->Sinnoh exige 10; volta livre.
- **Coerência Fase A:** ferry Hoenn(Slateport/Lilycove) <-> Sinnoh(Canalave) exige 8 badges. Portal de borda exige 10 (ligeiramente mais restritivo) e liga locais não-canônicos (Sootopolis <-> Route 209).
- **Risco soft-lock:** médio. Volta livre evita prender em Sinnoh. Mas jogador pode ir a Sinnoh com 10 badges sem ter usado ferry canônico.
- **Recomendação:** **GATE alinhado à Fase A**. Como transporte canônico é 8, portal de borda pode ser 8 (atalho) ou 16 (se quiser forçar transporte). Melhor: `requiredBadges: 8` ambos sentidos, mantendo como atalho terrestre secundário; OU `requiredBadges: 16` para privilegiar ferry.
- **Gate sugerido:** `requiredBadges: 8` em ambos sentidos (mínimo coerente com ferry). Adicionar também no retorno (hoje 0).

### F. Sinnoh Mt. Coronet <-> Unova Route 4 (pares 15-18)
- **Estado:** forward Sinnoh->Unova exige 11; volta livre.
- **Coerência Fase A:** Sinnoh(Canalave) <-> Unova(Castelia) exige 16 badges.
- **Risco soft-lock:** médio. Forward gate (11) é mais permissivo que Fase A (16) — jogador entra em Unova cedo demais pelo portal.
- **Recomendação:** **GATE para 16** (alinhar com Fase A). Aplicar em ambos sentidos.
- **Gate sugerido:** `requiredBadges: 16` nos 4 portais.

### G. Unova Nimbasa <-> Kalos Route 5 (pares 19-22)
- **Estado:** forward exige 12; volta livre.
- **Coerência Fase A:** Unova(Castelia) <-> Kalos(Lumiose) exige 24.
- **Risco soft-lock:** médio/alto. Gate atual (12) é muito abaixo do Fase A (24), permitindo skip grande.
- **Recomendação:** **GATE para 24** em ambos sentidos.
- **Gate sugerido:** `requiredBadges: 24` nos 4 portais.

### H. Kalos Lumiose <-> Alola Melemele (pares 23-26)
- **Estado:** forward exige 13; volta livre.
- **Coerência Fase A:** Kalos(Lumiose) <-> Alola(Melemele) exige 32.
- **Risco soft-lock:** alto (Alola cedo, curva de nível/quest). Gate atual 13 é muito permissivo.
- **Recomendação:** **GATE para 32** em ambos sentidos.
- **Gate sugerido:** `requiredBadges: 32` nos 4 portais.

## Matriz de decisão (resumo)

| Par lógico | Portais | Atual | Fase A ref | Recomendação | Gate sugerido | Soft-lock se gatear agora |
|---|---|---:|---:|---|---:|---|
| Indigo <-> Route 29 | 1-4 | 8 / 0 | 3 (Kanto-Johto) | Alinhar | 3 ambos sentidos (ou manter 8 fwd) | Baixo (transporte alternativo existe) |
| Route 26 -> Indigo | 5-6 | 0 | 8 (Liga) | Gate leve | 8 | Baixo (é entrada de Liga) |
| Route 27 -> Hoenn Route 101 | 7-8 | 0 | 16 (inter-regional) | Remover ou gate forte | 16 | Médio (sem transporte alternativo Kanto/Johto->Hoenn hoje) |
| Hoenn Route 101 -> Johto Blackthorn | 9-10 | 0 | 16 | Gate simétrico com par acima | 16 | Médio (pode prender quem já está em Hoenn sem badges) |
| Sootopolis <-> Sinnoh Route 209 | 11-14 | 10 / 0 | 8 (Hoenn-Sinnoh ferry) | Alinhar | 8 ou 16 ambos sentidos | Baixo/Médio (ferry existe; volta precisa ficar livre até migração) |
| Coronet <-> Unova Route 4 | 15-18 | 11 / 0 | 16 | Alinhar | 16 ambos sentidos | Médio (quem já cruzou com 11-15 badges) |
| Nimbasa <-> Kalos Route 5 | 19-22 | 12 / 0 | 24 | Alinhar | 24 ambos sentidos | Médio/Alto (quem já cruzou com 12-23) |
| Lumiose <-> Melemele | 23-26 | 13 / 0 | 32 | Alinhar | 32 ambos sentidos | Alto (quem já cruzou com 13-31) |

## Risco de soft-lock para quem já cruzou

### Cenários

1. **Jogador já está na região avançada com badges abaixo do novo gate.**  
   - Risco: fica "preso" se o retorno também for gateado.
   - Afetados: principalmente pares F/G/H (gates sobem de 10-13 para 16/24/32).

2. **Jogador está na região avançada mas tem transporte canônico disponível.**  
   - Mitiga se o transporte canônico não exigir item faltante e se o destino de chegada for acessível.

3. **Jogador sem dinheiro para transporte e sem badges para portal.**  
   - Soft-lock real.

### Mitigações obrigatórias antes de aplicar gates

- **Nunca gatear o retorno sem rota alternativa garantida.** Para pares F/G/H, se subir gate para 16/24/32, manter `requiredBadges` do retorno em 0 temporariamente OU garantir transporte canônico gratuito/acessível de volta.
- **Adicionar fallback de retorno:** manter pelo menos um portal de volta com `requiredBadges: 0` até confirmar que o jogador tem acesso ao transporte Fase A correspondente.
- **Migração de save:** não há evidência de migration automática de posição; jogadores salvos em zona "além do gate" continuam lá. Gate no portal não os move, mas pode impedir retorno.
- **Regra segura:** aplicar gate apenas no sentido "avançar" (forward) primeiro; só gatear retorno quando transporte canônico estiver implementado, testado e com custo acessível.
- **Johto<->Hoenn (C/D):** caso especial. Hoje é caminho livre e sem transporte canônico definido. Gatear sem adicionar ferry Kanto/Johto->Hoenn cria bloqueio de progressão. Só gatear C/D depois de criar rota de transporte.

## Recomendação final

1. **Aplicar já (baixo risco):** B (Route 26 -> Indigo = 8). Simétrico e narrativamente correto.
2. **Aplicar com cuidado (forward only):** E/F/G/H aumentar gate forward para 8/16/24/32 respectivamente; **manter retorno em 0** por enquanto.
3. **Alinhar depois:** A reduzir para 3 (ou decidir se Indigo east é pós-liga). Exige decisão de design.
4. **Não gatear ainda:** C/D (Johto<->Hoenn) até existir transporte canônico Kanto/Johto->Hoenn em `travelRoutes.ts` e ponto de embarque no mapa.
5. **Limpeza de consistência:** quando gates forem aplicados, atualizar labels dos portais e `docs/audit-travel.md`/BADGES unlock text.
6. **Telemetria/manual QA:** testar save com jogador em Kalos/Alola com 13-31 badges antes de fechar retorno.

## Nota de inconsistência detectada

- `travelRoutes.ts` (Fase A) escala 8/16/24/32 para saltos inter-regionais, mas portais de borda escalam 10/11/12/13 (forward) e 0 (return). Isso permite bypass do transporte canônico e da curva de badges.
- `travelRoutes.ts` não tem rota Kanto/Johto -> Hoenn; o único caminho atual é portal de borda (C/D), que é não-canônico e sem gate.
- `kanto_indigo -> johto_route29` exige 8 (mais que S.S. Aqua/Train = 3), invertendo a lógica esperada.