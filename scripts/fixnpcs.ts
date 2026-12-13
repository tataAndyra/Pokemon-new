/**
 * Realoca NPCs em src/data/worldMaps.ts (x/y/dir) e insere prédios
 * 'station' novos. Reutilizável/idempotente.
 *
 * Uso: npx tsx scripts/fixnpcs.ts
 *
 * Regras:
 * - NPC: achar `id: '<npcId>'`. Na janela seguinte, até o próximo
 *   `id: '` ou máx. 600 chars a partir do id, substituir a 1ª ocorrência
 *   de `x:\s*\d+,\s*y:\s*\d+,\s*dir:\s*'(up|down|left|right)'` pelos
 *   novos valores. Deve haver exatamente 1 ocorrência CANDIDATA a NPC
 *   (janela com esse match x/y/dir): um id pode colidir com o id de um
 *   prédio (ex.: 'saf_dojo' prédio + NPC) — prédio não tem `dir:`, logo
 *   não é candidato e é ignorado (com log). Se houver 0 ou >1 candidatos
 *   (alvo ausente ou NPC duplicado de verdade), ABORTA com erro e NÃO
 *   escreve o arquivo (a escrita só acontece no fim, tudo-ou-nada para
 *   os NPCs movidos).
 * - Estação: achar a zona por `id: '<zoneId>'` (1 vez) e inserir o prédio
 *   logo após o primeiro `buildings: [` seguinte (antes do próximo bloco
 *   de zona). Suporta `buildings:` multilinha não-vazio e `[]` vazio.
 *   Se a inserção não puder ser feita com segurança nessa zona, NÃO
 *   força: reporta a zona, segue sem a estação e NÃO move o NPC dela.
 *   Se o prédio já existir (1 vez), pula a inserção (re-execução segura).
 *
 * Não toca em tiles/portals/teams/diálogos — só x/y/dir dos NPCs alvo
 * e a linha do prédio novo.
 */
import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');

type Dir = 'up' | 'down' | 'left' | 'right';
interface NpcTarget { zone: string; id: string; x: number; y: number; dir: Dir; stationZone?: string }
interface StationTarget {
  zone: string;
  building: { id: string; x: number; y: number; w: number; h: number; label: string };
  npcId: string; npcX: number; npcY: number; npcDir: Dir;
}

// --- Trainers de batalha: junto ao portal de saída ---
const NPC_MOVES: NpcTarget[] = [
  { zone: 'kanto_viridian', id: 'vir_lass', x: 19, y: 1, dir: 'down' },
  { zone: 'kanto_saffron', id: 'saf_psychic', x: 19, y: 1, dir: 'down' },
  { zone: 'kanto_saffron', id: 'saf_dojo', x: 22, y: 1, dir: 'down' },
  { zone: 'kanto_vermilion', id: 'ver_sailor', x: 19, y: 1, dir: 'down' },
  { zone: 'kanto_lavender', id: 'lav_channeler', x: 19, y: 1, dir: 'down' },
  { zone: 'kanto_cinnabar', id: 'cin_burglar', x: 19, y: 1, dir: 'down' },
  { zone: 'sevii_seven_island', id: 'seven_ruin_trainer', x: 1, y: 8, dir: 'right' },
  { zone: 'sevii_four_island', id: 'four_treasure_hunter', x: 14, y: 1, dir: 'down' },
  { zone: 'johto_cianwood', id: 'cia_surfer', x: 29, y: 12, dir: 'down' },
  { zone: 'hoenn_petalburg', id: 'hoenn_petalburg_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'hoenn_rustboro', id: 'hoenn_rustboro_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'hoenn_dewford', id: 'hoenn_dewford_trainer1', x: 20, y: 6, dir: 'left' },
  { zone: 'hoenn_verdanturf', id: 'hoenn_verdanturf_trainer1', x: 18, y: 6, dir: 'left' },
  { zone: 'hoenn_fallarbor', id: 'hoenn_fallarbor_trainer1', x: 9, y: 14, dir: 'up' },
  { zone: 'hoenn_mossdeep', id: 'hoenn_mossdeep_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'hoenn_pacifidlog', id: 'hoenn_pacifidlog_trainer1', x: 18, y: 6, dir: 'left' },
  { zone: 'sinnoh_jubilife', id: 'sinnoh_jubilife_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'sinnoh_oreburgh', id: 'sinnoh_oreburgh_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'sinnoh_hearthome', id: 'sinnoh_hearthome_trainer1', x: 22, y: 7, dir: 'left' },
  { zone: 'sinnoh_solaceon', id: 'sinnoh_solaceon_trainer1', x: 20, y: 6, dir: 'left' },
  { zone: 'sinnoh_celestic', id: 'sinnoh_celestic_trainer1', x: 20, y: 6, dir: 'left' },
  { zone: 'sinnoh_pastoria', id: 'sinnoh_pastoria_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'sinnoh_canalave', id: 'sinnoh_canalave_trainer1', x: 20, y: 6, dir: 'left' },
  { zone: 'sinnoh_floaroma', id: 'sinnoh_floaroma_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'sinnoh_eterna', id: 'sinnoh_eterna_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_accumula', id: 'unova_accumula_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'unova_striaton', id: 'unova_striaton_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_nacrene', id: 'unova_nacrene_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_driftveil', id: 'unova_driftveil_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_mistralton', id: 'unova_mistralton_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_icirrus', id: 'unova_icirrus_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_opelucid', id: 'unova_opelucid_trainer1', x: 10, y: 1, dir: 'down' },
  { zone: 'unova_lacunosa', id: 'unova_lacunosa_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'unova_undella', id: 'unova_undella_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'unova_blackcity', id: 'unova_blackcity_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'kalos_vaniville', id: 'kalos_vaniville_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'kalos_aquacorde', id: 'kalos_aquacorde_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'kalos_coumarine', id: 'kalos_coumarine_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'kalos_cyllage', id: 'kalos_cyllage_trainer1', x: 20, y: 6, dir: 'left' },
  { zone: 'kalos_ambrette', id: 'kalos_ambrette_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'kalos_camphrier', id: 'kalos_camphrier_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'kalos_anistar', id: 'kalos_anistar_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'alola_ikitown', id: 'alola_ikitown_trainer1', x: 9, y: 14, dir: 'up' },
  { zone: 'alola_heahea', id: 'alola_heahea_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'alola_paniola', id: 'alola_paniola_trainer1', x: 9, y: 14, dir: 'up' },
  { zone: 'alola_malie', id: 'alola_malie_trainer1', x: 1, y: 6, dir: 'right' },
  { zone: 'alola_tapu_village', id: 'alola_tapu_village_trainer1', x: 8, y: 1, dir: 'down' },
  { zone: 'alola_po_town', id: 'alola_po_town_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'alola_seafolk', id: 'alola_seafolk_trainer1', x: 18, y: 6, dir: 'left' },
  { zone: 'johto_cherrygrove', id: 'johto_cherrygrove_trainer1', x: 9, y: 1, dir: 'down' },
  { zone: 'johto_ecruteak', id: 'johto_ecruteak_trainer1', x: 1, y: 7, dir: 'right' },
  // --- NPCs de serviço: junto à porta do prédio certo ---
  { zone: 'kanto_cerulean', id: 'cer_move_tutor', x: 8, y: 15, dir: 'up' },
  { zone: 'kanto_vermilion', id: 'ver_boat_captain', x: 14, y: 16, dir: 'up' },
  { zone: 'kanto_fuchsia', id: 'fuc_egg_tutor', x: 6, y: 14, dir: 'up' },
  { zone: 'kanto_fuchsia', id: 'fuc_move_deleter', x: 5, y: 14, dir: 'up' },
  { zone: 'johto_goldenrod', id: 'johto_relearner', x: 5, y: 6, dir: 'up' },
  { zone: 'johto_olivine', id: 'oli_ss_aqua', x: 7, y: 17, dir: 'up' },
  { zone: 'hoenn_slateport', id: 'sla_ss_tidal', x: 7, y: 17, dir: 'up' },
  { zone: 'hoenn_slateport', id: 'sla_move_tutor', x: 16, y: 4, dir: 'up' },
  { zone: 'sinnoh_snowpoint', id: 'sno_relearner', x: 15, y: 4, dir: 'up' },
  { zone: 'unova_castelia', id: 'cas_royal_cruise', x: 6, y: 16, dir: 'up' },
  { zone: 'kalos_shalour', id: 'sha_egg_tutor', x: 15, y: 4, dir: 'up' },
];

// --- Estações novas (kind 'station') + NPC de viagem para a porta ---
const STATIONS: StationTarget[] = [
  {
    zone: 'hoenn_mauville',
    building: { id: 'mau_station', x: 11, y: 5, w: 6, h: 4, label: 'Estação Teleférico' },
    npcId: 'mau_cable_car', npcX: 14, npcY: 9, npcDir: 'up',
  },
  {
    zone: 'hoenn_chimney',
    building: { id: 'chi_station', x: 11, y: 4, w: 6, h: 4, label: 'Estação Teleférico' },
    npcId: 'chi_cable_car', npcX: 14, npcY: 8, npcDir: 'up',
  },
  {
    zone: 'sinnoh_snowpoint',
    building: { id: 'sno_station', x: 7, y: 1, w: 6, h: 4, label: 'Estação Polar' },
    npcId: 'sno_polar_train', npcX: 10, npcY: 5, npcDir: 'up',
  },
  {
    zone: 'unova_nimbasa',
    building: { id: 'nim_station', x: 9, y: 10, w: 6, h: 4, label: 'Estação Gear' },
    npcId: 'unova_gear_station', npcX: 12, npcY: 14, npcDir: 'up',
  },
];

function countOccurrences(needle: string): number {
  let n = 0;
  let i = 0;
  for (;;) {
    const j = src.indexOf(needle, i);
    if (j < 0) return n;
    n++;
    i = j + needle.length;
  }
}

/** Tenta inserir o prédio da estação. Retorna false (sem forçar) se inseguro. */
function tryInsertStation(st: StationTarget): boolean {
  const b = st.building;
  const line = `{ id: '${b.id}', kind: 'station', x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: '${b.label}' }`;
  const fail = (why: string) => {
    console.log(`[station] FALHOU zona=${st.zone} predio=${b.id}: ${why} (npc ${st.npcId} NAO movido)`);
    return false;
  };

  const existing = countOccurrences(`id: '${b.id}'`);
  if (existing === 1) {
    console.log(`[station] zona=${st.zone} predio=${b.id}: ja existe, pulando insercao`);
    return true;
  }
  if (existing > 1) return fail(`id do predio ocorre ${existing}x`);

  const zoneNeedle = `id: '${st.zone}'`;
  const zoneCount = countOccurrences(zoneNeedle);
  if (zoneCount !== 1) return fail(`zona ${zoneNeedle} ocorre ${zoneCount}x (esperado 1)`);
  const zoneIdx = src.indexOf(zoneNeedle);

  // Limite da zona: ate a proxima chave de zona (`\n  <id>: {`) — nao invadir a zona seguinte.
  const afterZone = src.slice(zoneIdx + zoneNeedle.length);
  const nextZoneRel = afterZone.search(/\r?\n  [A-Za-z0-9_]+: \{/);
  const zoneText = nextZoneRel >= 0 ? afterZone.slice(0, nextZoneRel) : afterZone;
  const m = /buildings:\s*\[/.exec(zoneText);
  if (!m) return fail('sem `buildings: [` dentro do bloco da zona');

  const bracketIdx = zoneIdx + zoneNeedle.length + m.index + m[0].length; // logo depois do '['
  const rest = src.slice(bracketIdx);

  // Caso 1: multilinha nao-vazia -> "buildings: [\n<indent>{ ... },\n  ..."
  const multi = /^(\r\n|\n)([ \t]*)\{/.exec(rest);
  if (multi) {
    const insert = `${multi[1]}${multi[2]}${line},`;
    src = src.slice(0, bracketIdx) + insert + src.slice(bracketIdx);
    console.log(`[station] zona=${st.zone} predio=${b.id}: inserido`);
    return true;
  }

  // Caso 2: vazio imediato -> "buildings: []" vira multilinha com 1 entrada.
  if (/^\s*\]/.test(rest.slice(0, 16))) {
    const lineStart = src.lastIndexOf('\n', zoneIdx + zoneNeedle.length + m.index);
    const baseIndent = lineStart >= 0 ? (/^[ \t]*/.exec(src.slice(lineStart + 1))?.[0] ?? '    ') : '    ';
    const closeMatch = /^\s*\]/.exec(rest);
    if (closeMatch) {
      const consumed = closeMatch[0].length;
      const insert = `\n${baseIndent}  ${line},\n${baseIndent}`;
      src = src.slice(0, bracketIdx) + insert + src.slice(bracketIdx + consumed);
      console.log(`[station] zona=${st.zone} predio=${b.id}: inserido (buildings vazio)`);
      return true;
    }
  }

  return fail('formato de `buildings:` nao suportado com seguranca (nem multilinha, nem vazio)');
}

const COORD_RE = /x:\s*\d+,\s*y:\s*\d+,\s*dir:\s*'(up|down|left|right)'/;
const WINDOW_MAX = 600;

function moveNpc(t: NpcTarget): void {
  const needle = `id: '${t.id}'`;
  // Todas as ocorrências do id; candidatas a NPC = janela com match x/y/dir.
  // (Um prédio pode reusar o id de um NPC — ex. 'saf_dojo' — mas prédio não
  // tem `dir:`, então não vira candidato. NPC duplicado de verdade gera
  // 2 candidatos e aborta.)
  const candidates: { start: number; winEnd: number; window: string; m: RegExpExecArray }[] = [];
  let total = 0;
  let from = 0;
  for (;;) {
    const start = src.indexOf(needle, from);
    if (start < 0) break;
    total++;
    const nextId = src.indexOf(`id: '`, start + needle.length);
    const winEnd = Math.min(start + WINDOW_MAX, nextId >= 0 ? nextId : src.length);
    const window = src.slice(start, winEnd);
    const m = COORD_RE.exec(window);
    if (m) candidates.push({ start, winEnd, window, m });
    from = start + needle.length;
  }
  if (candidates.length !== 1) {
    throw new Error(`NPC ${t.id} (zona ${t.zone}): esperado exatamente 1 NPC candidato de ${needle}, achados ${candidates.length} (ocorrencias totais do id: ${total}) — abortando sem escrever`);
  }
  const { start, winEnd, window, m } = candidates[0];
  const replacement = `x: ${t.x}, y: ${t.y}, dir: '${t.dir}'`;
  const newWindow = window.slice(0, m.index) + replacement + window.slice(m.index + m[0].length);
  src = src.slice(0, start) + newWindow + src.slice(winEnd);
  const note = total > 1 ? ` [id ocorre ${total}x no arquivo; so 1 e NPC]` : '';
  console.log(`moved ${t.zone}/${t.id}: (${m[0]}) -> (${replacement})${note}`);
}

// --- Execucao ---
const stationNpcTargets: NpcTarget[] = STATIONS.map((s) => ({
  zone: s.zone, id: s.npcId, x: s.npcX, y: s.npcY, dir: s.npcDir, stationZone: s.zone,
}));
const allTargets = [...NPC_MOVES, ...stationNpcTargets];
const seenIds = new Set<string>();
for (const t of allTargets) {
  if (seenIds.has(t.id)) throw new Error(`alvo duplicado na lista do script: ${t.id}`);
  seenIds.add(t.id);
}

const failedStationZones = new Set<string>();
for (const st of STATIONS) {
  if (!tryInsertStation(st)) failedStationZones.add(st.zone);
}

let moved = 0;
let skipped = 0;
for (const t of allTargets) {
  if (t.stationZone && failedStationZones.has(t.stationZone)) {
    console.log(`skip ${t.zone}/${t.id}: estacao da zona nao inserida`);
    skipped++;
    continue;
  }
  moveNpc(t);
  moved++;
}

writeFileSync(PATH, src);
console.log(`DONE moved=${moved} skippedStationNpcs=${skipped} stationsOk=${STATIONS.length - failedStationZones.size} stationsFailed=${failedStationZones.size}`);
if (failedStationZones.size) {
  console.log(`ESTACOES NAO INSERIDAS (NPCs delas nao movidos): ${[...failedStationZones].join(', ')}`);
}
