# Audit: Espelho PvP -> PvE (READ-ONLY)

Data: 2026-04-12  
Fonte (re-lida do disco): `server/pvpEngine.ts`, `src/components/BattleScreen.tsx`, `src/data/abilities.ts` (nomes), `src/components/battle/visuals.ts` (não alterado).  
Nenhum arquivo de código foi alterado.

## Escopo pedido

Comparar mecânicas implementadas no motor PvP, mas ausentes/parciais no PvE (`BattleScreen.tsx`): Truant, Moody, Dancer, Emergency Exit, Cursed Body/Disable enforcement, Perish Body, trapping, salas Trick/Wonder/Magic/Gravity, itens novos. Indicar onde plugar (arquivo:linha, caminhos jogador e inimigo) e riscos.

## Resumo executivo

| Mecânica | PvP (pvpEngine.ts) | PvE (BattleScreen.tsx) | Gap |
|---|---|---|---|
| Truant | Implementado (vadio a cada 2 turnos em campo) | **Ausente** | Alto |
| Moody | Implementado (EOT +2/-1) | **Ausente** | Médio |
| Dancer | Implementado (copia dança, sem encadear) | **Ausente** | Alto (mecânica complexa) |
| Emergency Exit / Wimp Out | Implementado (pivot forçado ao cruzar 50% HP) | **Ausente** | Alto |
| Cursed Body / Disable | Implementado (disable por hit + contador EOT + bloqueio de uso) | **Ausente** (Perish Song existe, Disable não) | Médio |
| Perish Body | Implementado (aplica perishTurns=3 em atacante/defensor no contato) | **Ausente** (só Perish Song move) | Médio |
| Trapping (switch/fuga) | Implementado (Shadow Tag/Arena Trap/Magnet Pull + trapTurns/partial trap damage) | **Parcial**: só fuga bloqueada por Shadow Tag/Arena Trap/Magnet Pull em `attemptFlee` | Alto |
| Trick/Wonder/Magic/Gravity rooms | Implementado (estado de sala, duração, efeitos) | **Ausente** | Alto (muito estado novo) |
| Itens novos (Binding Band etc. usados por mecânicas) | Binding Band afeta trap damage; Room Service etc. no motor | PvE não tem trap damage nem rooms | Depende das mecânicas |

## Anchors PvP (referência de comportamento)

- Estado por mon: `disabledMoveId/disabledTurns/emergencyExitPending/perishTurns/trapTurns/trapSourceUid` (`server/pvpEngine.ts:93-120`, especialmente 98-106, 101).
- Shadow Tag id/skill: `server/pvpEngine.ts:246`.
- Emergency Exit em doubles/spread: `server/pvpEngine.ts:2765-2774`; alvo único: `2816-2826`; singles/forced switch: `4515-4539`.
- Gravity active / item works in Magic Room: `server/pvpEngine.ts:3334-3343`.
- Bloqueio de troca voluntária (trap/Shadow Tag/Arena Trap/Magnet Pull): `server/pvpEngine.ts:3898-3915`.
- Reset de estado ao sair/entrar (disabled/perish/trap/emergencyExit): `server/pvpEngine.ts:3927-4056` (saída 3949-3957, entrada 4036-4056).
- Ordem por Trick Room: `server/pvpEngine.ts:4413-4421`.
- EOT salas/telas/tailwind: `server/pvpEngine.ts:4585-4600`; Perish Song countdown: `4610-4621`.
- EOT extras (Disable countdown, trapping damage, Moody, etc.): `server/pvpEngine.ts:4848-4939` (`applyEotExtras`).
- Truant check no início do ataque: `server/pvpEngine.ts:5066-5074`.
- Disable/Cursed Body bloqueia execução do golpe: `server/pvpEngine.ts:5244-5255`.
- Salas Trick/Wonder/Magic/Gravity (toggle 5 turnos): `server/pvpEngine.ts:6099-6135` (bloco de efeitos de sala no move).
- Disable (move effect) aplica em defensor: `server/pvpEngine.ts:6205-6225` (região).
- Cursed Body / Perish Body / Emergency Exit on-hit: `server/pvpEngine.ts:7235-7275` (Cursed Body ~7243-7247, Perish Body ~7248-7255, Emergency Exit flag ~7256-7262).
- Dancer copy: `server/pvpEngine.ts:7989-8005`.

## Anchors PvE (estado atual)

- Refs de turno em campo: `src/components/BattleScreen.tsx:624-629` (`playerTurnsOnFieldRef`, `enemyTurnsOnFieldRef`, reset no switch/idx).
- Seleção de move inimigo: `pickBestEnemyMove` `1268-1315`.
- Fuga PvE + bloqueio por Shadow Tag/Arena Trap/Magnet Pull: `attemptFlee` `5701-5762` (trapping só aqui).
- Troca manual do jogador: `handleSwitchToIndex` `5777-5865+` (sem checagem de trapping/arena trap/shadow tag/magnet pull; só egg/hp/idx).
- Execução do ataque inimigo: `executeEnemyAttack` `2196+` (sem Truant, sem Disable block, sem Cursed Body/Perish Body on-hit hooks, sem Dancer).
- Execução do ataque do jogador: `executePlayerAttack` `3685+` (sem Truant, sem Disable block, sem Cursed Body/Perish Body on-hit hooks, sem Dancer).
- Orquestração de turno do jogador: `handleUseMove` `5338-5495+` (ordem por velocidade/prioridade simples, sem Trick Room; sem Truant pre-check; sem Emergency Exit pós-dano).
- EOT PvE: `runEndOfTurnStatus` (início ~1500+; Perish Song countdown visível em `1715-1775`).
- Perish Song (move effect) jogador: `4092-4099`; inimigo: `2611-2618`.

## Gaps detalhados e plug points

### 1) Truant
- **PvP:** antes de executar o move, se ability Truant e `turnsActive % 2 === 1`, vadio (log/miss) e consome turno (`pvpEngine.ts:5066-5074`).
- **PvE:** não há check.
- **Plugar (jogador):** em `handleUseMove` antes de consumir PP/charging/lock (`BattleScreen.tsx:5338-5368`) ou logo antes de `executePlayerAttack` dispatch; precisa de contador por turno-em-campo (já existe `playerTurnsOnFieldRef`, incrementado em `5408`). Guard: se Truant e turno ímpar -> log "está vadiando", marcar turno consumido (incrementar contador) e fazer inimigo atacar (respeitando recarga/charging). 
- **Plugar (inimigo):** em `executeEnemyAttack` antes de escolher/executar move (`~2196-2245`), checar `enemyTurnsOnFieldRef.current % 2 === 1` e habilidade Truant; pular ataque com log.
- **Riscos:** interação com recarga (`playerRechargeRef`), charging moves (Solar Beam etc.), escolha forçada de Struggle; precisa não quebrar `playerTurnsOnFieldRef` increment (hoje incrementa em `5408` só no caminho normal). Também precisa cobrir double/horde (múltiplos inimigos).

### 2) Moody
- **PvP:** EOT `applyEotExtras` sorteia +2 stat e -1 stat diferente, aplica stage (`pvpEngine.ts:4925-4936`).
- **PvE:** sem stages Moody.
- **Plugar (jogador):** em `runEndOfTurnStatus` após aplicar status/residual do player (`BattleScreen.tsx:~1650-1768` região EOT), aplicar mudança em `playerStagesRef` + `setPlayerStages`.
- **Plugar (inimigo):** mesma função EOT, bloco do inimigo, aplicar em `enemyStagesRef` + `setEnemyStages`.
- **Riscos:** PvE usa stages simples por lado (não por mon no bench); ok para ativo. Precisa respeitar clamp -6/+6 e animação/log. Moody pode gerar snowball forte em PvE.

### 3) Dancer
- **PvP:** após dano de um move de dança, se defensor tem Dancer e não é cópia encadeada, copia o move (`pvpEngine.ts:7989-8005`).
- **PvE:** sem hook pós-move.
- **Plugar (jogador atacando, inimigo tem Dancer):** em `executePlayerAttack`, após o move resolver com sucesso (dano aplicado, antes de finalizar `onDone`), detectar `isDanceMove` (flag/data) e habilidade Dancer do alvo vivo; disparar execução extra do inimigo com o mesmo move sem PP e sem encadear. 
- **Plugar (inimigo atacando, jogador tem Dancer):** em `executeEnemyAttack`, espelho.
- **Riscos:** loop infinito se não bloquear `dancerCopy`; ordem com faint/substitute/protect; dança de status (Swords Dance) vs dano; precisa definir lista de moves "dance" (Quiver Dance, Dragon Dance, Swords Dance, Petal Dance, Fiery Dance, Revelation Dance, Lunar Dance não é dança de cópia igual etc. - confirmar regra). Em PvE há caminhos de retorno antecipado numerosos.

### 4) Emergency Exit / Wimp Out
- **PvP:** marca `emergencyExitPending` quando HP cruza para <=50% após hit; depois força troca (`pvpEngine.ts:7256-7262`, `4515-4539`, `2765-2826`).
- **PvE:** sem flag nem forced switch por habilidade.
- **Plugar (inimigo recebe dano):** em `executePlayerAttack` após aplicar dano ao inimigo (onde calcula `nextHp`/faint), se inimigo sobreviveu, cruzou 50% e tem Emergency Exit/Wimp Out, forçar pivot para outro inimigo vivo (`enemyPivotRetarget` já existe `1358+`) e encerrar turno adequadamente.
- **Plugar (jogador recebe dano):** em `executeEnemyAttack` após dano ao jogador, se jogador sobreviveu e cruzou 50% com Emergency Exit/Wimp Out, abrir forced switch (similar a pivot `tryPivotSwitch`/`setForcedSwitch`/`setShowSwitch`, `5431-5441`).
- **Riscos:** não disparar em dano de weather/status/recoil; não disparar se já faint; interação com U-turn/Volt Switch (pivot do usuário vs pivô do defensor); em multi/horde escolher alvo correto; pode causar soft-lock se não houver bench.

### 5) Cursed Body / Disable enforcement
- **PvP:** Cursed Body pode desabilitar move do atacante ao ser atingido (`pvpEngine.ts:7243-7247`); Disable move effect (`6205-6225`); bloqueio ao tentar usar move desabilitado (`5244-5255`); contagem EOT (`4852-4859`).
- **PvE:** não existe estado `disabledMoveId/disabledTurns` para player/enemy; não há bloqueio.
- **Plugar (estado):** adicionar refs/estado por ativo (ex.: `playerDisabledRef`, `enemyDisabledRef` com moveId+turns) ou no objeto de batalha. Resetar em `handleSwitchToIndex` (jogador, `5777+`) e em troca de inimigo (`enemyPivotRetarget`/faint transition).
- **Plugar (bloqueio jogador):** `handleUseMove` antes de executar (`5338-5360`), se move selecionado está desabilitado, log + bloquear.
- **Plugar (bloqueio inimigo):** `pickBestEnemyMove`/`executeEnemyAttack` filtrar move desabilitado.
- **Plugar (Cursed Body on-hit):** após hit confirmado em `executePlayerAttack` (quando inimigo é alvo) e em `executeEnemyAttack` (quando jogador é alvo), chance 30% de desabilitar último move usado.
- **Plugar (EOT countdown):** `runEndOfTurnStatus` decrementar turns.
- **Riscos:** UI precisa mostrar move desabilitado; Struggle quando todos desabilitados/sem PP; não desabilitar Z-moves/Struggle; limpar ao trocar.

### 6) Perish Body
- **PvP:** em contato, aplica `perishTurns=3` a ambos se ainda sem contagem (`pvpEngine.ts:7248-7255`).
- **PvE:** Perish Song já existe (`perishPlayerRef/perishEnemyRef`, EOT `1715-1775`, move handlers `2611-2618`, `4092-4099`) — boa base.
- **Plugar (contato recebido pelo jogador com Perish Body):** `executeEnemyAttack` quando move inimigo faz contato e jogador tem Perish Body, setar ambos refs para 3 se não setados.
- **Plugar (contato recebido pelo inimigo com Perish Body):** `executePlayerAttack` quando move do jogador faz contato e inimigo tem Perish Body, setar ambos refs para 3.
- **Riscos:** precisa definição de "makes contact" (flag do move; PvE já usa isso em vários pontos). Não sobrescrever contagem menor ativa; interação com Substitute (contato bloqueado?). 

### 7) Trapping (troca voluntária / parcial trap)
- **PvP:** bloqueio de switch por Shadow Tag/Arena Trap/Magnet Pull (`3898-3915`); trapping damage por turno (`4860-4877`); trapTurns em estado.
- **PvE:** só fuga bloqueada em `attemptFlee` (`5704-5757`). Troca manual (`handleSwitchToIndex` `5777+`) não checa trapping; não há partial trap damage (Wrap/Fire Spin/Bindi etc.).
- **Plugar (bloqueio de troca jogador):** no início de `handleSwitchToIndex` (`5777-5783`), antes de permitir troca, checar inimigos vivos por Shadow Tag/Arena Trap/Magnet Pull com as mesmas imunidades do `attemptFlee` (Ghost imune a Shadow Tag; Flying/Levitate/Ghost imune a Arena Trap; não-Steel imune a Magnet Pull). Também checar partial trap (trapTurns ref) quando implementar.
- **Plugar (bloqueio de troca forçada por pivot U-turn do jogador):** `tryPivotSwitch`/forced switch UI (`5431-5441`, `5777+`) — decidir regra (pivot move geralmente não é bloqueado por trapping em gens modernas? validar; PvP trata pivot diferente de switch voluntária).
- **Plugar (inimigo):** inimigo não escolhe "switch" manualmente no PvE, só pivot AI (`enemyPivotRetarget`); se adicionar trapping, bloquear pivot AI quando preso.
- **Plugar (partial trap damage):** `runEndOfTurnStatus` adicionar dano de Bind/Wrap/Fire Spin/Whirlpool/Sand Tomb etc., com refs `playerTrapRef/enemyTrapRef` (turns, source). Binding Band mod.
- **Riscos:** soft-lock (jogador preso sem opção; precisa permitir struggle/ataque normalmente). Ghost types e Shed Shell/banimento lógico. UI deve explicar por que não pode trocar.

### 8) Trick Room / Wonder Room / Magic Room / Gravity
- **PvP:** estado de sala no room (`trickRoomTurns/wonderRoomTurns/magicRoomTurns/gravityTurns`), toggle 5 turnos (`4595-4599`, `6099-6135`), Trick Room inverte ordem (`4413-4421`), Gravity afeta grounded/accuracy (`3334-3337`), Magic Room desativa itens (`3338-3343`).
- **PvE:** nenhum estado de sala.
- **Plugar (estado):** refs `trickRoomTurnsRef/wonderRoomTurnsRef/magicRoomTurnsRef/gravityTurnsRef` em `BattleScreen`.
- **Plugar (ordem):** `handleUseMove` cálculo `playerFirst` (`5368-5406`) deve inverter quando Trick Room ativo (mesma regra do PvP: prioridade não inverte, só velocidade dentro da mesma prioridade).
- **Plugar (move effects):** `executePlayerAttack` e `executeEnemyAttack` nos blocos de status/move.effect (perto de telas/terrain/weather handlers ~`4005-4115` e `2525-2635`) adicionar cases para `trick_room/wonder_room/magic_room/gravity`.
- **Plugar (EOT decrement):** `runEndOfTurnStatus` decrementar turnos e logar fim.
- **Plugar (Gravity):** `getMoveHitChance`/accuracy calc e grounded checks; Ground vs Flying/Levitate.
- **Plugar (Magic Room):** suprimir efeitos de itens (Choice lock, Life Orb recoil, Leftovers, berries, etc.) quando ativo.
- **Plugar (Wonder Room):** trocar Def/SpDef no cálculo de dano.
- **Riscos:** grande superfície de mudança (dano, hit chance, item hooks, ordem). Fácil introduzir regressão. Magic Room exige auditar todos os usos de held item em PvE. Wonder Room exige mudar `calculateDamage`/pipeline PvE. Recomendado implementar por fases (Trick Room primeiro).

### 9) Itens novos
- **PvP:** Binding Band influencia trap damage (`pvpEngine.ts:4866-4867`); Room Service em Trick Room (`6113` citado no grep); vários itens já tratados.
- **PvE:** não há trap damage/rooms, então Binding Band/Room Service não têm efeito. Itens de combate gerais precisam auditoria separada.
- **Plugar:** ao implementar trapping rooms, espelhar checks de item. 
- **Riscos:** itens existentes no PvE são tratados ad hoc por nome (`hasHeldItem`); adicionar casos sem mapa central aumenta divergência.

## Ordem sugerida de implementação (menor risco -> maior)

1. **Cursed Body/Disable + estado** (isolado, usa padrão simples) — jogador+inimigo.
2. **Perish Body** (reusa refs de Perish Song já existentes).
3. **Truant** (guard simples no início do turno).
4. **Moody** (EOT).
5. **Trapping completo** (bloqueio de switch + dano parcial).
6. **Emergency Exit/Wimp Out** (precisa de hook pós-dano + forced switch confiável).
7. **Dancer** (hook pós-move com risco de recursão/ordem).
8. **Trick Room** (mudança pontual de ordem).
9. **Wonder/Magic/Gravity** (alto acoplamento com dano/itens/accuracy).

## Riscos transversais

- **Dois caminhos assimétricos:** PvE tem código separado para jogador (`executePlayerAttack`/`handleUseMove`) e inimigo (`executeEnemyAttack`), ambos grandes e com muitos early returns. Qualquer mecânica precisa ser aplicada nos dois.
- **Estado por refs:** PvE usa refs mutáveis (`*Ref.current`) + React state; esquecer de resetar em switch/faint causa bug persistente.
- **Sem testes automatizados visíveis para battle PvE:** regressão provável.
- **Multi-batalha/horda:** `BattleScreen.tsx` suporta horda/double (`isMultiOnField`, `livingEnemies`); mecânicas devem considerar alvo correto.
- **Sem parity layer:** PvP está em `server/pvpEngine.ts` (autoritativo); PvE está no cliente. Divergência é estrutural; espelhar manualmente exige checklist por mecânica.
- **Moves/abilities por string matching:** ambos usam regex/string (`/truant/i.test(...)`) — consistente, mas frágil a nomes.
