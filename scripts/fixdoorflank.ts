/**
 * Correção pós-realocação: NPCs de serviço/estação parados exatamente na
 * soleira (colunas de porta) bloqueiam a entrada dos prédios (audit
 * `npc-porta`) e a estação de Mauville cobria a soleira do PokéMart.
 *
 * - mau_station: x/y 11,5 -> 2,8 (longe do Mart) e mau_cable_car -> flanco
 *   esquerdo da porta nova (3,12,up).
 * - Demais NPCs da lista: desloca 1 tile para o flanco (minCol-1 ou
 *   maxCol+1 na fileira da frente), escolhendo o primeiro tile andável/livre
 *   (esquerda, depois direita), virado pra cima (pra porta).
 *
 * Uso: npx tsx scripts/fixdoorflank.ts  (aborta sem escrever se algo falhar)
 */
import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const WALK = new Set(['grass', 'path', 'floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'portal']);

const FLANK_IDS = [
  'cer_move_tutor', 'ver_boat_captain', 'fuc_egg_tutor', 'fuc_move_deleter',
  'johto_relearner', 'oli_ss_aqua', 'sla_ss_tidal', 'sla_move_tutor',
  'sno_relearner', 'cas_royal_cruise', 'sha_egg_tutor',
  'chi_cable_car', 'sno_polar_train', 'unova_gear_station',
];

interface Move { id: string; zone: string; x: number; y: number; dir: 'up' }

const moves: Move[] = [{ id: 'mau_cable_car', zone: 'hoenn_mauville', x: 3, y: 12, dir: 'up' }];
const occupiedByZone = new Map<string, Set<string>>();

for (const npcId of FLANK_IDS) {
  let found: { zoneId: string; x: number; y: number } | null = null;
  let building: { x: number; y: number; w: number; h: number; id: string } | null = null;
  for (const [zoneId, zone] of Object.entries(WORLD_ZONES)) {
    const npc = zone.npcs?.find((n) => n.id === npcId);
    if (!npc) continue;
    found = { zoneId, x: npc.x, y: npc.y };
    for (const b of zone.buildings || []) {
      const minCol = b.x + Math.floor((b.w - 1) / 2);
      const maxCol = b.x + Math.floor(b.w / 2);
      if (npc.y === b.y + b.h && npc.x >= minCol && npc.x <= maxCol) {
        building = b;
      }
    }
    break;
  }
  if (!found || !building) throw new Error(`${npcId}: NPC ou prédio da porta não encontrado`);
  const zone = WORLD_ZONES[found.zoneId];
  const minCol = building.x + Math.floor((building.w - 1) / 2);
  const maxCol = building.x + Math.floor(building.w / 2);
  const row = building.y + building.h;
  if (!occupiedByZone.has(found.zoneId)) occupiedByZone.set(found.zoneId, new Set<string>());
  const occupied = occupiedByZone.get(found.zoneId)!;
  const isFree = (x: number, y: number) => {
    const tile = zone.tiles[y]?.[x];
    if (!tile || !WALK.has(tile)) return false;
    if ((zone.portals || []).some((p) => p.x === x && p.y === y)) return false;
    if ((zone.signs || []).some((s) => s.x === x && s.y === y)) return false;
    if ((zone.npcs || []).some((n) => n.id !== npcId && n.x === x && n.y === y)) return false;
    if (occupied.has(`${x},${y}`)) return false;
    if ((zone.buildings || []).some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return false;
    return true;
  };
  const candidates = [
    { x: minCol - 1, y: row },
    { x: maxCol + 1, y: row },
    { x: maxCol + 2, y: row },
    { x: minCol - 2, y: row },
  ];
  const pick = candidates.find((c) => isFree(c.x, c.y)) || null;
  if (!pick) {
    throw new Error(
      `${npcId}: nenhum flanco livre (${candidates.map((c) => `${c.x},${c.y}`).join(' / ')})`,
    );
  }
  occupied.add(`${pick.x},${pick.y}`);
  moves.push({ id: npcId, zone: found.zoneId, x: pick.x, y: pick.y, dir: 'up' });
  console.log(`${found.zoneId}/${npcId}: (${found.x},${found.y}) -> flanco (${pick.x},${pick.y}) de ${building.id}`);
}

// --- Edição do fonte ---
let src = readFileSync(PATH, 'utf8');
const stationOld = `{ id: 'mau_station', kind: 'station', x: 11, y: 5, w: 6, h: 4, label: 'Estação Teleférico' }`;
const stationNew = `{ id: 'mau_station', kind: 'station', x: 2, y: 8, w: 6, h: 4, label: 'Estação Teleférico' }`;
if (src.split(stationOld).length !== 2) throw new Error('mau_station: padrão esperado não achado exatamente 1x — abortando');
src = src.replace(stationOld, stationNew);
console.log('mau_station movida para (2,8)');

const COORD_RE = /x:\s*\d+,\s*y:\s*\d+,\s*dir:\s*'(up|down|left|right)'/;
for (const t of moves) {
  const needle = `id: '${t.id}'`;
  let from = 0;
  let done = false;
  for (;;) {
    const start = src.indexOf(needle, from);
    if (start < 0) break;
    const nextId = src.indexOf(`id: '`, start + needle.length);
    const winEnd = Math.min(start + 600, nextId >= 0 ? nextId : src.length);
    const window = src.slice(start, winEnd);
    const m = COORD_RE.exec(window);
    if (m) {
      const replacement = `x: ${t.x}, y: ${t.y}, dir: '${t.dir}'`;
      const newWindow = window.slice(0, m.index) + replacement + window.slice(m.index + m[0].length);
      src = src.slice(0, start) + newWindow + src.slice(winEnd);
      console.log(`moved ${t.zone}/${t.id} -> (${replacement})`);
      done = true;
      break;
    }
    from = start + needle.length;
  }
  if (!done) throw new Error(`${t.id}: NPC não encontrado no fonte — abortando sem escrever`);
}

writeFileSync(PATH, src);
console.log(`DONE flankMoves=${moves.length} stationMoved=1`);
