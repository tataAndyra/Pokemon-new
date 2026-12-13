# Roadmap — Lendários Boss (história) + Eventos Sazonais (futuro)

> Decisão do usuário (registrada): **lendários nos locais específicos da história viram BOSS** num sistema único. **Lendários caçáveis só em eventos sazonais** (Natal, Halloween, Páscoa, Inverno, Verão) — desenhar/depois, quando o jogo base estiver pronto.

## 1. Sistema único de lendário-boss (implementado)

Todos os lendários de história usam o mesmo sistema (`LEGENDARY_BOSS_CONFIGS` em `src/App.tsx`):

- NPC de altar no local da história (ex.: `mewtwo_boss`, `articuno_boss`).
- Requisitos: **TODAS as insígnias** (14) **+ um Pokémon Nv.100** na equipe.
- Boss Nv.100, IVs perfeitos, HP ×1.5, **não capturável**.
- Recompensa: 25.000 moedas + 250 gemas + drops aleatórios de boss (`rollWildPveDrops` com `isBoss`).
- Contador de vitórias por lendário em `localStorage` (`pkm_<nome>_boss_wins_v1` — não toca Firebase).
- Após **30 vitórias**: 10% de chance por vitória de dropar o **ovo do lendário** (instância na equipe/PC que **choca andando** — 2560 passos, Flame Body/Magma Armor = 2x).
- Lendário **nunca** aparece em `wildPool`.

### Já convertidos
| Lendário | Local (altar) | NPC id | Chave de vitórias |
|---|---|---|---|
| Mewtwo (150) | Caverna Cerulean · B1F | `mewtwo_boss` | `pkm_mewtwo_boss_wins_v1` |
| Articuno (144) | Ilhas Seafoam · B4F | `articuno_boss` | `pkm_articuno_boss_wins_v1` |
| Zapdos (145) | Usina Elétrica (Túnel da Rocha) | `zapdos_boss` | `pkm_zapdos_boss_wins_v1` |
| Moltres (146) | Estrada da Vitória (caminho da Liga) | `moltres_boss` | `pkm_moltres_boss_wins_v1` |
| Celebi (251) | Floresta Ilex (clareira) | `celebi_boss` | `pkm_celebi_boss_wins_v1` |
| Suicune (245) | Tin Tower · 3F | `suicune_boss` | `pkm_suicune_boss_wins_v1` |
| Raikou (243) | Torre Queimada | `raikou_boss` | `pkm_raikou_boss_wins_v1` |
| Lugia (249) | Monte Silver (altar das marés) | `lugia_boss` | `pkm_lugia_boss_wins_v1` |
| Ho-Oh (250) | Tin Tower · Topo | `hooh_boss` | `pkm_hooh_boss_wins_v1` |
| Groudon (383) | Cratera Mt. Chimney (Hoenn) | `groudon_boss` | `pkm_groudon_boss_wins_v1` |
| Kyogre (382) | Cratera de Sootopolis (Hoenn) | `kyogre_boss` | `pkm_kyogre_boss_wins_v1` |
| Rayquaza (384) | Ever Grande (Hoenn) | `rayquaza_boss` | `pkm_rayquaza_boss_wins_v1` |
| Shaymin (492) | Floresta Eterna (Sinnoh) | `shaymin_boss` | `pkm_shaymin_boss_wins_v1` |
| Regigigas (486) | Templo Nevado, Snowpoint (Sinnoh) | `regigigas_boss` | `pkm_regigigas_boss_wins_v1` |
| Dialga (483) | Liga de Sinnoh (Sinnoh) | `dialga_boss` | `pkm_dialga_boss_wins_v1` |
| Virizion (640) | Floresta Pinwheel (Unova) | `virizion_boss` | `pkm_virizion_boss_wins_v1` |
| Thundurus (642) | Caverna Chargestone (Unova) | `thundurus_boss` | `pkm_thundurus_boss_wins_v1` |
| Zekrom (644) | Torre Dragonspiral (Unova) | `zekrom_boss` | `pkm_zekrom_boss_wins_v1` |
| Reshiram (643) | Palácio de Unova (Unova) | `reshiram_boss` | `pkm_reshiram_boss_wins_v1` |

### Pendentes — remover do selvagem e virar boss no local da história
Auditoria de `wildPool` (2026-12) ainda encontra lendários selvagens:

- **Hoenn**: Regis (377/378/379) ainda não têm pool — criar altares nas câmaras (dead-end caves) quando as zonas forem construídas.
- **Kalos**: Xerneas (716, Santalune/Lab), Yveltal (717, Laverre), Zygarde (718, Snowbelle).
- **Alola**: Tapu Koko (785, Melemele), Tapu Lele (786, Akala), Tapu Bulu (787, Ulaula), Tapu Fini (788, Poni), Kartana (798) + Magearna (801) (Aether Paradise), Lunala (792, Poni), Solgaleo (791, Mt. Lanakila).

Checklist por conversão: (1) tirar do `wildPool`; (2) altar NPC no local; (3) entrada em `LEGENDARY_BOSS_CONFIGS` (+ chave de vitórias); (4) item `legendaryegg_<nome>`; (5) `mapReach` 0 problemas + build/validadores.

## 2. Eventos sazonais — FUTURO (depois do jogo base pronto)

Desenho do usuário:

- **Automáticos por data** (calendário): Natal, Halloween, Páscoa, Inverno, Verão.
- Cada evento abre uma **região temporária de 4–5 mapas**.
- Cada mapa do evento tem:
  - **caça normal** — pool de Pokémon do evento (para completar a Pokédex do evento);
  - **1 lendário** ao final, ligado a **1 quest** do mapa;
  - requisitos: **progresso na Pokédex do evento + quest concluída** para enfrentar/caçar o lendário do mapa.
- Nessas janelas, o lendário do mapa é **caçável/encontrável** (exceção à regra "história = boss"). Fora da janela, os mapas somem/ficam inacessíveis.
- Estado atual: existe um scaffold de raids (`SEASONAL_EVENTS_DATA` em `pokemonData.ts`, sempre `active: true`, sem calendário). Substituir por agendador por data reutilizando a estrutura `SeasonalEvent`.

Ordem sugerida de implementação (futuro, com calma):
1. Agendador por data (janela ativa/inativa por evento) + HUD de evento.
2. Zonas de evento (4–5 mapas por evento, reutilizar moldes multi-andar/rotas).
3. Quests por mapa + trava por Pokédex do evento.
4. Lendário caçável por mapa (spawn/quest-boss) + drops/coleção do evento.

### Implementado (v1 — Natal completo, demais eventos com presente/calendário)
- `src/data/seasonalEvents.ts`: calendário automático (Natal 1–26/dez, Halloween 20–31/out,
  Páscoa por computus Sex Santa–Seg de Páscoa, Namorados 10–14/fev, Verão 21/jun–15/jul).
- NPC "Anunciante do Evento" (role `event`) ao lado da porta de TODOS os Centros Pokémon
  (103 zonas, scripts/fixeventnpcs*.ts) → abre o modal de Eventos com presente único
  por evento (localStorage), countdown e viagem.
- Modal de Eventos: card do evento ativo (presente, viagem, progresso da Pokédex do
  evento com chips por espécie) + calendário anual; raids rotativas mantidas abaixo.
- Chip no HUD do overworld quando há evento ativo (canto superior direito).
- Natal: Vila Nevada (hub, Papai Noel) + Floresta Natalina (caça: Delibird, Snorunt,
  Vanillite, Cubchoo, Swinub, Sneasel, Jynx, Alolan Vulpix...) via portal e pelo modal;
  saída sul → porta do Centro de Snowpoint. Quest: 5 espécies distintas da caça
  capturadas → Altar do Regice (nordeste da floresta) libera Regice Nv.70 CAPTURÁVEL.
- Demais eventos completos no mesmo molde (scripts/fixevents2.ts): Halloween
  (Clareira Sombria → Darkrai), Páscoa (Ilha dos Ovos → Shaymin), Namorados
  (Jardim dos Corações → Cresselia), Verão (Praia de Verão → Kyogre). Cada um:
  zona única de caça com anfitrião, altar no fundo e saída p/ uma cidade temática.
  O fluxo de altar no App é genérico por `legendary.altarNpcId` (`findLegendaryByAltar`).
- Natal expandido (scripts/fixxmas2.ts): +2 mapas na região (portais leste/oeste da Vila) —
  Bosque da Árvore da Vida → Xerneas Nv.75 (quest: 8 espécies do bosque + Regice capturado)
  e Aurora Boreal → Articuno Nv.75 (quest: 8 espécies da aurora + Xerneas capturado),
  via `moreLegendaries` com pool/meta próprios por mapa (cadeia de quests).
