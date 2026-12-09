import React, { useEffect, useRef, useState } from 'react';
import { Direction, MapBuilding, MapNpc, MapPortal, MapSign, NpcRole, TileType, WorldMapZone } from '../types/game';
import { WORLD_ZONES } from '../data/worldMaps';

/**
 * Editor de mapas DEV — controle total da zona atual:
 * tiles (pintura), prédios (mover/redimensionar/criar), NPCs (mover/diálogo/time),
 * portais (destino/label/requisitos) e placas (título/texto).
 * Persiste em localStorage (v2) e aplica ao vivo + no próximo load. Exporta/importa JSON.
 */
export const MAP_OVERRIDES_KEY = 'pkm_map_overrides_v1';

export interface MapOverridesV2 {
  v: 2;
  tiles: Record<string, Record<string, TileType>>;
  buildings: Record<string, MapBuilding[]>;
  npcs: Record<string, MapNpc[]>;
  portals: Record<string, MapPortal[]>;
  signs: Record<string, MapSign[]>;
}

const emptyV2 = (): MapOverridesV2 => ({ v: 2, tiles: {}, buildings: {}, npcs: {}, portals: {}, signs: {} });

export function loadMapOverrides(): MapOverridesV2 {
  try {
    const raw = localStorage.getItem(MAP_OVERRIDES_KEY);
    if (!raw) return emptyV2();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && parsed.v === 2) {
      const o = parsed as unknown as MapOverridesV2;
      return {
        v: 2,
        tiles: (o.tiles as MapOverridesV2['tiles']) || {},
        buildings: (o.buildings as MapOverridesV2['buildings']) || {},
        npcs: (o.npcs as MapOverridesV2['npcs']) || {},
        portals: (o.portals as MapOverridesV2['portals']) || {},
        signs: (o.signs as MapOverridesV2['signs']) || {},
      };
    }
    // v1: { zoneId: { "x,y": TileType } } → migra como tiles
    if (parsed && typeof parsed === 'object') {
      const tiles: MapOverridesV2['tiles'] = {};
      for (const [zoneId, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object' && !Array.isArray(val)) tiles[zoneId] = val as Record<string, TileType>;
      }
      return { v: 2, tiles, buildings: {}, npcs: {}, portals: {}, signs: {} };
    }
    return emptyV2();
  } catch {
    return emptyV2();
  }
}

export function saveMapOverrides(overrides: MapOverridesV2) {
  try {
    localStorage.setItem(MAP_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    /* quota cheia: ignora */
  }
}

const cloneJson = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

interface ZoneSnapshot {
  tiles: TileType[][];
  buildings: MapBuilding[];
  npcs: MapNpc[];
  portals: MapPortal[];
  signs: MapSign[];
}

function snapshotZone(z: WorldMapZone): ZoneSnapshot {
  return {
    tiles: z.tiles.map((r) => [...r]),
    buildings: cloneJson(z.buildings || []),
    npcs: cloneJson(z.npcs || []),
    portals: cloneJson(z.portals || []),
    signs: cloneJson(z.signs || []),
  };
}

/**
 * Estado pristine (original, antes de QUALQUER override) por zona.
 * Capturado uma única vez logo antes de applyMapOverrides mutar a zona —
 * é a base de comparação do editor e do "Restaurar", garantindo que
 * fechar o editor sem mexer nunca apague edições salvas.
 */
const PRISTINE_SNAPSHOTS: Record<string, ZoneSnapshot> = {};

function capturePristine(zoneId: string, z: WorldMapZone) {
  if (!PRISTINE_SNAPSHOTS[zoneId]) PRISTINE_SNAPSHOTS[zoneId] = snapshotZone(z);
}

export function applyMapOverrides(overrides: MapOverridesV2 = loadMapOverrides()) {
  for (const [zoneId, tiles] of Object.entries(overrides.tiles || {})) {
    const z = WORLD_ZONES[zoneId];
    if (!z) continue;
    capturePristine(zoneId, z);
    for (const [key, t] of Object.entries(tiles)) {
      const [xs, ys] = key.split(',');
      const x = Number(xs);
      const y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y) && y >= 0 && x >= 0 && y < z.tiles.length && x < z.tiles[y].length) {
        z.tiles[y][x] = t;
      }
    }
  }
  const applyArr = <K extends 'buildings' | 'npcs' | 'portals' | 'signs'>(kind: K) => {
    for (const [zoneId, arr] of Object.entries(overrides[kind] || {})) {
      const z = WORLD_ZONES[zoneId];
      if (z && Array.isArray(arr)) {
        capturePristine(zoneId, z);
        z[kind] = cloneJson(arr) as never;
      }
    }
  };
  applyArr('buildings');
  applyArr('npcs');
  applyArr('portals');
  applyArr('signs');
}

const TILE_DEFS: { type: TileType; label: string; color: string }[] = [
  { type: 'grass', label: 'Grama', color: '#5cc866' },
  { type: 'tall_grass', label: 'Grama alta', color: '#2e9e4f' },
  { type: 'dark_grass', label: 'Grama escura', color: '#166534' },
  { type: 'path', label: 'Caminho', color: '#e8d5ae' },
  { type: 'water', label: 'Água', color: '#1ea5ea' },
  { type: 'deep_water', label: 'Água funda', color: '#075985' },
  { type: 'waterfall', label: 'Cachoeira (HM07)', color: '#38bdf8' },
  { type: 'tree', label: 'Árvore', color: '#1d974a' },
  { type: 'berry_tree', label: 'Árv. de Berry', color: '#15803d' },
  { type: 'flowers', label: 'Flores', color: '#f472b6' },
  { type: 'sand', label: 'Areia', color: '#e7d08a' },
  { type: 'snow', label: 'Neve', color: '#f1f5f9' },
  { type: 'bridge', label: 'Ponte', color: '#b45309' },
  { type: 'rock', label: 'Pedra', color: '#78716c' },
  { type: 'ore', label: 'Minério', color: '#f59e0b' },
  { type: 'boulder', label: 'Pedra empurrável', color: '#44403c' },
  { type: 'cut_tree', label: 'Árv. cortável', color: '#14532d' },
  { type: 'smash_rock', label: 'Rocha quebrável', color: '#57534e' },
  { type: 'wall', label: 'Parede', color: '#334155' },
  { type: 'interior_wall', label: 'Parede int.', color: '#475569' },
  { type: 'interior_floor', label: 'Piso int.', color: '#d8cdb8' },
  { type: 'dark_floor', label: 'Piso escuro', color: '#44403c' },
  { type: 'roof_red', label: 'Telhado verm.', color: '#dc2626' },
  { type: 'roof_blue', label: 'Telhado azul', color: '#2563eb' },
  { type: 'roof_gold', label: 'Telhado dour.', color: '#d97706' },
  { type: 'door', label: 'Porta (tile)', color: '#92400e' },
  { type: 'portal', label: 'Portal', color: '#7c3aed' },
  { type: 'heal_pad', label: 'Cura (+)', color: '#f472b6' },
  { type: 'mart_counter', label: 'Balcão Mart', color: '#1e40af' },
  { type: 'counter', label: 'Balcão', color: '#2563eb' },
  { type: 'table', label: 'Mesa', color: '#92400e' },
  { type: 'slot_machine', label: 'Caça-níquel', color: '#dc2626' },
  { type: 'pc_desk', label: 'PC', color: '#0ea5e9' },
  { type: 'casino_floor', label: 'Piso cassino', color: '#581c87' },
  { type: 'badge_gate', label: 'Portão insígnia', color: '#f59e0b' },
  { type: 'rug_exit', label: 'Tapete saída', color: '#991b1b' },
];

const NPC_ROLES: NpcRole[] = [
  'guide', 'trainer', 'gym_leader', 'elite_four', 'champion', 'rival', 'nurse', 'mart', 'market', 'casino',
  'professor', 'move_tutor', 'egg_tutor', 'move_relearner', 'move_deleter', 'nature_expert', 'travel_boat',
  'travel_train', 'daycare', 'fossil_reviver', 'relic_buyer', 'event_warden',
];
const BUILDING_KINDS: MapBuilding['kind'][] = ['pokecenter', 'pokemart', 'gym', 'league', 'lab', 'casino', 'house', 'ship', 'station'];
const GYM_THEMES = ['', 'rock', 'water', 'electric', 'grass', 'poison', 'psychic', 'fire', 'ground', 'ghost', 'dragon', 'tournament', 'league'];
const DIRS: Direction[] = ['down', 'up', 'left', 'right'];

function drawEditorTile(ctx: CanvasRenderingContext2D, zone: WorldMapZone, t: TileType, x: number, y: number, cell: number) {
  const px = x * cell;
  const py = y * cell;
  const pal = zone.palette;
  const base: Record<string, string> = {
    grass: (x + y) % 2 === 0 ? pal.grass : pal.grassAlt,
    tall_grass: pal.tallGrass,
    dark_grass: pal.darkGrass,
    path: pal.path,
    water: pal.water,
    deep_water: '#075985',
    waterfall: '#2ea6df',
    sand: '#e7d08a',
    snow: '#f1f5f9',
    bridge: '#b45309',
    flowers: pal.grass,
    interior_floor: pal.grass,
    dark_floor: '#44403c',
    casino_floor: '#581c87',
  };
  ctx.fillStyle = base[t] || '#94a3b8';
  ctx.fillRect(px, py, cell, cell);

  const cx = px + cell / 2;
  const cy = py + cell / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  switch (t) {
    case 'tree':
    case 'berry_tree':
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(cx - 1.5, cy + cell * 0.18, 3, cell * 0.26);
      ctx.fillStyle = t === 'tree' ? '#1d974a' : '#15803d';
      ctx.beginPath();
      ctx.arc(cx, cy - cell * 0.08, cell * 0.34, 0, Math.PI * 2);
      ctx.fill();
      if (t === 'berry_tree') {
        ctx.fillStyle = '#ef4444';
        for (const [dx, dy] of [[-0.16, -0.14], [0.14, -0.06], [0, 0.1]] as const) {
          ctx.beginPath();
          ctx.arc(cx + dx * cell, cy + dy * cell, Math.max(1.6, cell * 0.07), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'rock':
    case 'smash_rock':
      ctx.fillStyle = t === 'rock' ? '#78716c' : '#57534e';
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.18, py + cell * 0.78);
      ctx.lineTo(px + cell * 0.34, py + cell * 0.3);
      ctx.lineTo(px + cell * 0.62, py + cell * 0.2);
      ctx.lineTo(px + cell * 0.84, py + cell * 0.55);
      ctx.lineTo(px + cell * 0.76, py + cell * 0.78);
      ctx.closePath();
      ctx.fill();
      if (t === 'smash_rock') {
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 3, cy - 4);
        ctx.lineTo(cx + 1, cy + 1);
        ctx.lineTo(cx - 2, cy + 6);
        ctx.stroke();
      }
      break;
    case 'boulder':
      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.arc(cx - cell * 0.1, cy - cell * 0.12, cell * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ore':
      ctx.fillStyle = '#f59e0b';
      for (const [dx, dy] of [[-0.14, -0.1], [0.14, 0.06], [0.02, 0.18]] as const) {
        ctx.beginPath();
        ctx.arc(cx + dx * cell, cy + dy * cell, Math.max(1.8, cell * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'water':
    case 'deep_water':
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1, cell * 0.06);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.2, cy);
      ctx.quadraticCurveTo(cx, cy - cell * 0.14, px + cell * 0.8, cy);
      ctx.stroke();
      break;
    case 'portal':
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'flowers':
      ctx.fillStyle = '#f472b6';
      for (const [dx, dy] of [[-0.18, -0.12], [0.16, 0.02], [-0.04, 0.2]] as const) {
        ctx.beginPath();
        ctx.arc(cx + dx * cell, cy + dy * cell, Math.max(1.6, cell * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'heal_pad':
      ctx.fillStyle = '#ec4899';
      ctx.font = `bold ${Math.max(9, cell * 0.62)}px sans-serif`;
      ctx.fillText('+', cx, cy + 1);
      break;
    case 'cut_tree':
      ctx.fillStyle = '#14532d';
      ctx.fillRect(px + cell * 0.16, py + cell * 0.16, cell * 0.68, cell * 0.68);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - cell * 0.09, cy + cell * 0.1, cell * 0.18, cell * 0.3);
      break;
    case 'bridge':
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = Math.max(1.4, cell * 0.08);
      ctx.beginPath();
      ctx.moveTo(px + 2, py + cell * 0.28);
      ctx.lineTo(px + cell - 2, py + cell * 0.28);
      ctx.moveTo(px + 2, py + cell * 0.72);
      ctx.lineTo(px + cell - 2, py + cell * 0.72);
      ctx.stroke();
      break;
    case 'slot_machine':
    case 'pc_desk':
    case 'counter':
    case 'mart_counter':
    case 'table':
    case 'rug_exit':
    case 'badge_gate':
    case 'door':
    case 'casino_floor':
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.font = `bold ${Math.max(8, cell * 0.44)}px sans-serif`;
      ctx.fillText(
        t === 'slot_machine' ? '777' : t === 'pc_desk' ? 'PC' : t === 'counter' || t === 'mart_counter' ? 'C' : t === 'table' ? 'T' : t === 'rug_exit' ? '▼' : t === 'badge_gate' ? '★' : t === 'door' ? 'D' : '·',
        cx,
        cy + 1
      );
      break;
    default:
      break;
  }
}

type EditMode = 'tiles' | 'buildings' | 'npcs' | 'portals' | 'signs';

interface Props {
  zone: WorldMapZone;
  onClose: () => void;
}

const inputCls = 'w-full rounded-md bg-slate-950 border border-slate-700 text-slate-100 text-xs px-2 py-1.5';
const labelCls = 'block text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-0.5';

export const MapEditor: React.FC<Props> = ({ zone, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintingRef = useRef(false);
  const dragRef = useRef<{ kind: EditMode; id?: string; idx?: number; startX: number; startY: number; origX: number; origY: number; moved: boolean; pushed?: boolean } | null>(null);
  // Base pristine: registra UMA vez o estado original no 1º mount da zona.
  // Cobre o caso de overrides criados nesta mesma sessão (o boot só captura
  // quando já existia entrada salva) — sem isso, reabrir tiraria foto do
  // estado já pintado e "Fechar" apagaria as edições.
  if (!PRISTINE_SNAPSHOTS[zone.id]) PRISTINE_SNAPSHOTS[zone.id] = snapshotZone(zone);
  const baseSnapRef = useRef<ZoneSnapshot>(PRISTINE_SNAPSHOTS[zone.id]);
  const [, setEditVersion] = useState(0);
  const bump = () => setEditVersion((v) => v + 1);

  const [mode, setMode] = useState<EditMode>('tiles');
  const [brush, setBrush] = useState<TileType>('grass');
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [msg, setMsg] = useState('');
  const [importText, setImportText] = useState('');
  const [selBuildingId, setSelBuildingId] = useState<string | null>(null);
  const [selNpcId, setSelNpcId] = useState<string | null>(null);
  const [selPortalIdx, setSelPortalIdx] = useState<number | null>(null);
  const [selSignIdx, setSelSignIdx] = useState<number | null>(null);
  const [armedAdd, setArmedAdd] = useState(false);

  const pastRef = useRef<string[]>([]);
  const futureRef = useRef<string[]>([]);
  const [, setHistVersion] = useState(0);
  // Evita 1 snapshot de undo por caractere no campo ID: empurra só na 1ª edição de cada foco.
  const idPushedRef = useRef(false);

  const allOverridesRef = useRef<MapOverridesV2>(loadMapOverrides());
  const [allOverrides, setAllOverrides] = useState<MapOverridesV2>(() => allOverridesRef.current);

  const saveAll = () => {
    const base = baseSnapRef.current;
    const next: MapOverridesV2 = cloneJson(allOverridesRef.current);
    // tiles: só deltas vs base
    const delta: Record<string, TileType> = {};
    for (let y = 0; y < zone.height; y++) {
      for (let x = 0; x < zone.width; x++) {
        const cur = zone.tiles[y]?.[x];
        const orig = base.tiles[y]?.[x];
        if (cur && orig && cur !== orig) delta[`${x},${y}`] = cur;
      }
    }
    if (Object.keys(delta).length > 0) next.tiles[zone.id] = delta;
    else delete next.tiles[zone.id];
    const putArr = <K extends 'buildings' | 'npcs' | 'portals' | 'signs'>(kind: K, cur: unknown, orig: unknown) => {
      if (JSON.stringify(cur) !== JSON.stringify(orig)) next[kind][zone.id] = cloneJson(cur) as never;
      else delete next[kind][zone.id];
    };
    putArr('buildings', zone.buildings, base.buildings);
    putArr('npcs', zone.npcs, base.npcs);
    putArr('portals', zone.portals, base.portals);
    putArr('signs', zone.signs, base.signs);
    allOverridesRef.current = next;
    setAllOverrides(next);
    saveMapOverrides(next);
  };

  const pushHistory = () => {
    pastRef.current.push(JSON.stringify(snapshotZone(zone)));
    if (pastRef.current.length > 60) pastRef.current.shift();
    futureRef.current = [];
    setHistVersion((v) => v + 1);
  };

  const applySnapshotJson = (json: string) => {
    const snap = JSON.parse(json) as ZoneSnapshot;
    zone.tiles = snap.tiles.map((r) => [...r]);
    zone.buildings = cloneJson(snap.buildings);
    zone.npcs = cloneJson(snap.npcs);
    zone.portals = cloneJson(snap.portals);
    zone.signs = cloneJson(snap.signs);
    saveAll();
    bump();
  };

  const undo = () => {
    const prev = pastRef.current.pop();
    if (!prev) return;
    futureRef.current.push(JSON.stringify(snapshotZone(zone)));
    applySnapshotJson(prev);
    setHistVersion((v) => v + 1);
  };

  const redo = () => {
    const nxt = futureRef.current.pop();
    if (!nxt) return;
    pastRef.current.push(JSON.stringify(snapshotZone(zone)));
    applySnapshotJson(nxt);
    setHistVersion((v) => v + 1);
  };

  const baseCell = Math.max(13, Math.min(30, Math.floor(920 / zone.width)));
  const cell = Math.max(8, Math.round(baseCell * zoom));
  const canvasW = cell * zone.width;
  const canvasH = cell * zone.height;
  const isDynamicInterior = zone.id.startsWith('int:');

  const selBuilding = zone.buildings?.find((b) => b.id === selBuildingId) || null;
  const selNpc = zone.npcs?.find((n) => n.id === selNpcId) || null;
  const selPortal = selPortalIdx !== null ? zone.portals?.[selPortalIdx] || null : null;
  const selSign = selSignIdx !== null ? zone.signs?.[selSignIdx] || null : null;

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    for (let y = 0; y < zone.height; y++) {
      for (let x = 0; x < zone.width; x++) {
        drawEditorTile(ctx, zone, zone.tiles[y]?.[x] || 'grass', x, y, cell);
      }
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.13)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= zone.width; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cell + 0.5, 0);
      ctx.lineTo(x * cell + 0.5, canvasH);
      ctx.stroke();
    }
    for (let y = 0; y <= zone.height; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cell + 0.5);
      ctx.lineTo(canvasW, y * cell + 0.5);
      ctx.stroke();
    }
    // overlays por modo
    if (mode === 'buildings') {
      for (const b of zone.buildings || []) {
        const sel = b.id === selBuildingId;
        ctx.strokeStyle = sel ? '#f59e0b' : 'rgba(96,165,250,0.9)';
        ctx.lineWidth = sel ? 3 : 1.6;
        ctx.strokeRect(b.x * cell + 1, b.y * cell + 1, b.w * cell - 2, b.h * cell - 2);
        if (cell >= 16) {
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          ctx.font = `bold ${Math.max(8, cell * 0.42)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(b.label || b.id, b.x * cell + (b.w * cell) / 2, b.y * cell + (b.h * cell) / 2);
        }
      }
    }
    if (mode === 'npcs') {
      for (const n of zone.npcs || []) {
        const cx = n.x * cell + cell / 2;
        const cy = n.y * cell + cell / 2;
        ctx.fillStyle = n.jacketColor || '#2563eb';
        ctx.beginPath();
        ctx.roundRect(cx - cell * 0.22, cy - cell * 0.05, cell * 0.44, cell * 0.42, 3);
        ctx.fill();
        ctx.fillStyle = n.hairColor || '#78350f';
        ctx.beginPath();
        ctx.arc(cx, cy - cell * 0.22, cell * 0.2, 0, Math.PI * 2);
        ctx.fill();
        if (n.id === selNpcId) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(n.x * cell + 1, n.y * cell + 1, cell - 2, cell - 2);
        }
      }
    }
    if (mode === 'portals') {
      (zone.portals || []).forEach((p, idx) => {
        const cx = p.x * cell + cell / 2;
        const cy = p.y * cell + cell / 2;
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath();
        ctx.moveTo(cx, cy - cell * 0.36);
        ctx.lineTo(cx + cell * 0.3, cy);
        ctx.lineTo(cx, cy + cell * 0.36);
        ctx.lineTo(cx - cell * 0.3, cy);
        ctx.closePath();
        ctx.fill();
        if (idx === selPortalIdx) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(p.x * cell + 1, p.y * cell + 1, cell - 2, cell - 2);
        }
      });
    }
    if (mode === 'signs') {
      (zone.signs || []).forEach((s, idx) => {
        const px = s.x * cell;
        const py = s.y * cell;
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.roundRect(px + cell * 0.18, py + cell * 0.22, cell * 0.64, cell * 0.44, 3);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px + cell * 0.28, py + cell * 0.38);
        ctx.lineTo(px + cell * 0.72, py + cell * 0.38);
        ctx.moveTo(px + cell * 0.28, py + cell * 0.52);
        ctx.lineTo(px + cell * 0.64, py + cell * 0.52);
        ctx.stroke();
        if (idx === selSignIdx) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
        }
      });
    }
    if (hover) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2);
    }
  };

  useEffect(() => {
    redraw();
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      saveAll();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const cellFromEvent = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * zone.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * zone.height);
    if (x < 0 || y < 0 || x >= zone.width || y >= zone.height) return null;
    return { x, y };
  };

  const paint = (x: number, y: number, eraseMode: boolean, push = false) => {
    const t = eraseMode ? 'grass' : brush;
    if (zone.tiles[y][x] === t) return;
    if (push) pushHistory();
    zone.tiles[y][x] = t;
    redraw();
  };

  const makeDefaultBuilding = (x: number, y: number): MapBuilding => ({
    id: `custom_bld_${Date.now()}`,
    kind: 'house',
    x: Math.min(x, Math.max(0, zone.width - 4)),
    y: Math.min(y, Math.max(0, zone.height - 3)),
    w: 4,
    h: 3,
    label: 'Novo Prédio',
  });

  const makeDefaultNpc = (x: number, y: number): MapNpc => ({
    id: `custom_npc_${Date.now()}`,
    name: 'Novo NPC',
    role: 'guide',
    x,
    y,
    dir: 'down',
    jacketColor: '#2563eb',
    hairColor: '#78350f',
    dialogue: ['Olá!'],
  });

  const onPointerDown = (e: React.PointerEvent) => {
    const pos = cellFromEvent(e);
    if (!pos) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (mode === 'tiles') {
      if (e.altKey) {
        setBrush(zone.tiles[pos.y][pos.x]);
        setMsg(`Pegou o tile ${zone.tiles[pos.y][pos.x]} em (${pos.x},${pos.y})`);
        return;
      }
      paintingRef.current = true;
      paint(pos.x, pos.y, e.button === 2, true);
      return;
    }
    // modos de objetos: selecionar / arrastar / adicionar
    if (armedAdd) {
      pushHistory();
      if (mode === 'buildings') {
        const b = makeDefaultBuilding(pos.x, pos.y);
        zone.buildings = [...(zone.buildings || []), b];
        setSelBuildingId(b.id);
      } else if (mode === 'npcs') {
        const n = makeDefaultNpc(pos.x, pos.y);
        zone.npcs = [...(zone.npcs || []), n];
        setSelNpcId(n.id);
      } else if (mode === 'portals') {
        const p: MapPortal = { x: pos.x, y: pos.y, targetZoneId: 'kanto_pallet', targetX: 5, targetY: 5, label: 'Novo portal' };
        zone.portals = [...(zone.portals || []), p];
        setSelPortalIdx((zone.portals || []).length - 1);
      } else if (mode === 'signs') {
        const s: MapSign = { x: pos.x, y: pos.y, title: 'Nova Placa', text: 'Texto da placa...' };
        zone.signs = [...(zone.signs || []), s];
        setSelSignIdx((zone.signs || []).length - 1);
      }
      setArmedAdd(false);
      saveAll();
      bump();
      return;
    }
    let hit = false;
    if (mode === 'buildings') {
      const found = [...(zone.buildings || [])].reverse().find((b) => pos.x >= b.x && pos.x < b.x + b.w && pos.y >= b.y && pos.y < b.y + b.h);
      if (found) {
        setSelBuildingId(found.id);
        dragRef.current = { kind: 'buildings', id: found.id, startX: pos.x, startY: pos.y, origX: found.x, origY: found.y, moved: false };
        hit = true;
      }
    } else if (mode === 'npcs') {
      const found = (zone.npcs || []).find((n) => n.x === pos.x && n.y === pos.y);
      if (found) {
        setSelNpcId(found.id);
        dragRef.current = { kind: 'npcs', id: found.id, startX: pos.x, startY: pos.y, origX: found.x, origY: found.y, moved: false };
        hit = true;
      }
    } else if (mode === 'portals') {
      const idx = (zone.portals || []).findIndex((p) => p.x === pos.x && p.y === pos.y);
      if (idx >= 0) {
        setSelPortalIdx(idx);
        const p = (zone.portals || [])[idx];
        dragRef.current = { kind: 'portals', idx, startX: pos.x, startY: pos.y, origX: p.x, origY: p.y, moved: false };
        hit = true;
      }
    } else if (mode === 'signs') {
      const idx = (zone.signs || []).findIndex((s) => s.x === pos.x && s.y === pos.y);
      if (idx >= 0) {
        setSelSignIdx(idx);
        const s = (zone.signs || [])[idx];
        dragRef.current = { kind: 'signs', idx, startX: pos.x, startY: pos.y, origX: s.x, origY: s.y, moved: false };
        hit = true;
      }
    }
    if (!hit) {
      setSelBuildingId(null);
      setSelNpcId(null);
      setSelPortalIdx(null);
      setSelSignIdx(null);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const pos = cellFromEvent(e);
    setHover(pos);
    if (!pos) return;
    if (paintingRef.current && mode === 'tiles') {
      paint(pos.x, pos.y, (e.buttons & 2) !== 0);
      return;
    }
    const drag = dragRef.current;
    if (drag && mode === drag.kind) {
      const dx = pos.x - drag.startX;
      const dy = pos.y - drag.startY;
      if (dx !== 0 || dy !== 0) {
        // 1º movimento real do arrasto grava UMA vez o estado pré-mutação.
        if (!drag.pushed) {
          pushHistory();
          drag.pushed = true;
        }
        drag.moved = true;
      }
      if (drag.kind === 'buildings' && drag.id) {
        const b = zone.buildings?.find((x) => x.id === drag.id);
        if (b) {
          b.x = Math.max(0, Math.min(zone.width - b.w, drag.origX + dx));
          b.y = Math.max(0, Math.min(zone.height - b.h, drag.origY + dy));
        }
      } else if (drag.kind === 'npcs' && drag.id) {
        const n = zone.npcs?.find((x) => x.id === drag.id);
        if (n) {
          n.x = Math.max(0, Math.min(zone.width - 1, drag.origX + dx));
          n.y = Math.max(0, Math.min(zone.height - 1, drag.origY + dy));
        }
      } else if (drag.kind === 'portals' && drag.idx !== undefined) {
        const p = zone.portals?.[drag.idx];
        if (p) {
          p.x = Math.max(0, Math.min(zone.width - 1, drag.origX + dx));
          p.y = Math.max(0, Math.min(zone.height - 1, drag.origY + dy));
        }
      } else if (drag.kind === 'signs' && drag.idx !== undefined) {
        const s = zone.signs?.[drag.idx];
        if (s) {
          s.x = Math.max(0, Math.min(zone.width - 1, drag.origX + dx));
          s.y = Math.max(0, Math.min(zone.height - 1, drag.origY + dy));
        }
      }
      if (drag.moved) bump();
    }
  };

  const onPointerUp = () => {
    if (paintingRef.current) {
      paintingRef.current = false;
      saveAll();
      bump();
    }
    if (dragRef.current) {
      if (dragRef.current.moved) saveAll();
      dragRef.current = null;
    }
  };

  const deleteSelected = () => {
    const hasSelection =
      (mode === 'buildings' && selBuildingId !== null) ||
      (mode === 'npcs' && selNpcId !== null) ||
      (mode === 'portals' && selPortalIdx !== null) ||
      (mode === 'signs' && selSignIdx !== null);
    if (!hasSelection) return;
    pushHistory();
    if (mode === 'buildings' && selBuildingId) {
      zone.buildings = (zone.buildings || []).filter((b) => b.id !== selBuildingId);
      setSelBuildingId(null);
    } else if (mode === 'npcs' && selNpcId) {
      zone.npcs = (zone.npcs || []).filter((n) => n.id !== selNpcId);
      setSelNpcId(null);
    } else if (mode === 'portals' && selPortalIdx !== null) {
      zone.portals = (zone.portals || []).filter((_, i) => i !== selPortalIdx);
      setSelPortalIdx(null);
    } else if (mode === 'signs' && selSignIdx !== null) {
      zone.signs = (zone.signs || []).filter((_, i) => i !== selSignIdx);
      setSelSignIdx(null);
    } else {
      return;
    }
    saveAll();
    bump();
    setMsg('Excluído (Ctrl+Z desfaz).');
  };

  const resetZone = () => {
    const base = baseSnapRef.current;
    zone.tiles = base.tiles.map((r) => [...r]);
    zone.buildings = cloneJson(base.buildings);
    zone.npcs = cloneJson(base.npcs);
    zone.portals = cloneJson(base.portals);
    zone.signs = cloneJson(base.signs);
    setSelBuildingId(null);
    setSelNpcId(null);
    setSelPortalIdx(null);
    setSelSignIdx(null);
    saveAll();
    bump();
    setMsg(`Mapa ${zone.id} restaurado ao original.`);
  };

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText) as Record<string, unknown>;
      let incoming: MapOverridesV2;
      if (parsed && (parsed as unknown as MapOverridesV2).v === 2) {
        incoming = parsed as unknown as MapOverridesV2;
      } else if (parsed && typeof parsed === 'object') {
        incoming = { v: 2, tiles: parsed as MapOverridesV2['tiles'], buildings: {}, npcs: {}, portals: {}, signs: {} };
      } else {
        throw new Error('formato inválido');
      }
      applyMapOverrides(incoming);
      const merged: MapOverridesV2 = {
        v: 2,
        tiles: { ...allOverridesRef.current.tiles },
        buildings: { ...allOverridesRef.current.buildings },
        npcs: { ...allOverridesRef.current.npcs },
        portals: { ...allOverridesRef.current.portals },
        signs: { ...allOverridesRef.current.signs },
      };
      for (const [zid, tiles] of Object.entries(incoming.tiles || {})) merged.tiles[zid] = { ...(merged.tiles[zid] || {}), ...tiles };
      for (const kind of ['buildings', 'npcs', 'portals', 'signs'] as const) {
        for (const [zid, arr] of Object.entries(incoming[kind] || {})) merged[kind][zid] = arr as never;
      }
      allOverridesRef.current = merged;
      setAllOverrides(merged);
      saveMapOverrides(merged);
      setMsg('Importado e aplicado.');
      bump();
    } catch {
      setMsg('Importação falhou: JSON inválido.');
    }
  };

  const zoneList = Object.values(WORLD_ZONES).sort((a, b) => a.id.localeCompare(b.id));
  const hasHistory = pastRef.current.length > 0;

  const modeBtn = (m: EditMode, label: string) => (
    <button
      key={m}
      type="button"
      onClick={() => {
        setMode(m);
        setArmedAdd(false);
      }}
      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition ${
        mode === m ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-3 sm:p-4">
      <div className="max-w-6xl mx-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-800">
          <div className="min-w-0">
            <div className="font-black text-white text-base truncate">🗺️ Editor de Mapa — {zone.name}</div>
            <div className="text-[11px] text-slate-400 font-mono truncate">
              {zone.id} · {zone.width}x{zone.height}
              {hover ? ` · cursor (${hover.x},${hover.y}): ${zone.tiles[hover.y]?.[hover.x] || '?'}` : ''}
              {' · '}tiles editados: {Object.keys(allOverrides.tiles[zone.id] || {}).length}
            </div>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <button type="button" onClick={undo} disabled={!hasHistory} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black cursor-pointer">
              ↩ Desfazer
            </button>
            <button type="button" onClick={redo} disabled={futureRef.current.length === 0} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black cursor-pointer">
              ↪ Refazer
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.2) * 10) / 10))} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-black cursor-pointer">
              －
            </button>
            <span className="text-[11px] font-mono text-slate-300 w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(2.6, Math.round((z + 0.2) * 10) / 10))} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-black cursor-pointer">
              ＋
            </button>
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer">
              Fechar
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-slate-800">
          {modeBtn('tiles', '🎨 Tiles')}
          {modeBtn('buildings', `🏢 Prédios (${(zone.buildings || []).length})`)}
          {modeBtn('npcs', `🧑 NPCs (${(zone.npcs || []).length})`)}
          {modeBtn('portals', `🌀 Portais (${(zone.portals || []).length})`)}
          {modeBtn('signs', `🪧 Placas (${(zone.signs || []).length})`)}
          <span className="text-[10px] text-slate-400 ml-2">
            {mode === 'tiles' && 'Clique/arraste pra pintar · botão direito apaga · Alt+clique pega o tile'}
            {mode !== 'tiles' && 'Clique no objeto pra selecionar · arraste pra mover · os campos à direita editam tudo'}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-0">
          {/* Sidebar esquerda: paleta ou listas */}
          <div className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 p-3 max-h-[38vh] lg:max-h-[62vh] overflow-y-auto">
            {mode === 'tiles' ? (
              <div className="flex flex-col gap-1.5">
                {TILE_DEFS.map((d) => (
                  <button
                    key={d.type}
                    type="button"
                    onClick={() => setBrush(d.type)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-[11px] font-bold text-left cursor-pointer transition ${
                      brush === d.type ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-sm border border-black/30 shrink-0" style={{ backgroundColor: d.color }} />
                    {d.label}
                    <span className="ml-auto font-mono text-[9px] opacity-60">{d.type}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setArmedAdd((a) => !a)}
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-black cursor-pointer ${armedAdd ? 'bg-emerald-500 text-slate-950' : 'bg-emerald-700 hover:bg-emerald-600 text-white'}`}
                >
                  {armedAdd ? '📍 Clique no mapa pra colocar…' : '＋ Adicionar'}
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="px-2.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                >
                  🗑 Excluir selecionado
                </button>
                <div className="mt-1 flex flex-col gap-1">
                  {mode === 'buildings' &&
                    (zone.buildings || []).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelBuildingId(b.id)}
                        className={`px-2 py-1.5 rounded-md text-left text-[11px] font-bold cursor-pointer ${b.id === selBuildingId ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                      >
                        {b.label || b.id}
                        <span className="block font-mono text-[9px] opacity-70">{b.kind} · {b.x},{b.y} · {b.w}x{b.h}</span>
                      </button>
                    ))}
                  {mode === 'npcs' &&
                    (zone.npcs || []).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setSelNpcId(n.id)}
                        className={`px-2 py-1.5 rounded-md text-left text-[11px] font-bold cursor-pointer ${n.id === selNpcId ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                      >
                        {n.name}
                        <span className="block font-mono text-[9px] opacity-70">{n.role} · {n.x},{n.y}</span>
                      </button>
                    ))}
                  {mode === 'portals' &&
                    (zone.portals || []).map((p, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelPortalIdx(i)}
                        className={`px-2 py-1.5 rounded-md text-left text-[11px] font-bold cursor-pointer ${i === selPortalIdx ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                      >
                        {p.label || 'Portal'}
                        <span className="block font-mono text-[9px] opacity-70">{p.x},{p.y} → {p.targetZoneId} ({p.targetX},{p.targetY})</span>
                      </button>
                    ))}
                  {mode === 'signs' &&
                    (zone.signs || []).map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelSignIdx(i)}
                        className={`px-2 py-1.5 rounded-md text-left text-[11px] font-bold cursor-pointer ${i === selSignIdx ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                      >
                        {s.title}
                        <span className="block font-mono text-[9px] opacity-70">{s.x},{s.y}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Canvas central */}
          <div className="flex-1 min-w-0 p-3">
            <div className="rounded-xl overflow-auto border border-slate-800 bg-slate-950 max-h-[62vh] flex justify-center">
              <canvas
                ref={canvasRef}
                width={canvasW}
                height={canvasH}
                style={{ width: canvasW, height: canvasH, touchAction: 'none', cursor: 'crosshair' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={() => {
                  setHover(null);
                  onPointerUp();
                }}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
            <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mt-3 leading-snug">
              Edições salvam <strong className="text-amber-100">neste navegador</strong> (localStorage) e valem ao vivo. Exporte o JSON pra backup/compartilhar.
              Água/parede/portal mal postos podem travar caminho — confira antes de compartilhar.
              {isDynamicInterior && ' ⚠ Zona interior dinâmica: a edição vale só nesta visita.'}
            </div>
            {msg && <div className="text-xs text-emerald-300 font-semibold mt-2">{msg}</div>}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button type="button" onClick={resetZone} className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-black cursor-pointer">
                ↺ Restaurar zona ao original
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportText(JSON.stringify(allOverridesRef.current, null, 1));
                  setMsg('JSON de exportação atualizado abaixo (copie pra backup).');
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-black cursor-pointer"
              >
                ⬇ Exportar JSON
              </button>
              <button type="button" onClick={doImport} className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer">
                ⬆ Importar JSON
              </button>
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"v":2,"tiles":{...},"buildings":{...}} — cole aqui pra importar, ou exporte pra copiar.'
              className="mt-2 w-full h-20 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[11px] font-mono p-2"
            />
          </div>

          {/* Inspetor direito */}
          <div className="lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 p-3 max-h-[38vh] lg:max-h-[62vh] overflow-y-auto">
            {mode === 'tiles' && (
              <div className="text-xs text-slate-300 leading-relaxed">
                <div className="font-black text-white mb-1">🎨 Pincel: {TILE_DEFS.find((d) => d.type === brush)?.label}</div>
                Clique e arraste pra pintar. Botão direito apaga (grama). Alt+clique pega o tile sob o cursor.
                {hover && (
                  <div className="mt-2 font-mono text-[11px] text-slate-400">
                    cursor: ({hover.x},{hover.y}) = {zone.tiles[hover.y]?.[hover.x]}
                  </div>
                )}
              </div>
            )}

            {mode === 'buildings' && selBuilding && (
              <div className="flex flex-col gap-2">
                <div className="font-black text-white text-sm">🏢 {selBuilding.label || selBuilding.id}</div>
                <div>
                  <span className={labelCls}>ID</span>
                  <input
                    className={inputCls}
                    value={selBuilding.id}
                    onFocus={() => { idPushedRef.current = false; }}
                    onChange={(e) => {
                      const v = e.target.value;
                      // Rejeita vazio e ID já usado por outro prédio (senão o inspetor desmonta no meio da digitação).
                      if (v === '' || (zone.buildings || []).some((b) => b !== selBuilding && b.id === v)) return;
                      if (!idPushedRef.current) {
                        pushHistory();
                        idPushedRef.current = true;
                      }
                      selBuilding.id = v;
                      setSelBuildingId(v);
                      bump();
                    }}
                    onBlur={saveAll}
                  />
                </div>
                <div>
                  <span className={labelCls}>Tipo</span>
                  <select className={inputCls} value={selBuilding.kind} onChange={(e) => { pushHistory(); selBuilding.kind = e.target.value as MapBuilding['kind']; saveAll(); bump(); }}>
                    {BUILDING_KINDS.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className={labelCls}>Nome (placa)</span>
                  <input className={inputCls} value={selBuilding.label || ''} onChange={(e) => { selBuilding.label = e.target.value; bump(); }} onBlur={saveAll} />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['x', 'y', 'w', 'h'] as const).map((f) => (
                    <div key={f}>
                      <span className={labelCls}>{f}</span>
                      <input type="number" className={inputCls} value={selBuilding[f]} onChange={(e) => { selBuilding[f] = Math.max(f === 'w' || f === 'h' ? 1 : 0, Number(e.target.value) || 0); bump(); }} onBlur={() => { selBuilding.x = Math.max(0, Math.min(zone.width - selBuilding.w, selBuilding.x)); selBuilding.y = Math.max(0, Math.min(zone.height - selBuilding.h, selBuilding.y)); saveAll(); bump(); }} />
                    </div>
                  ))}
                </div>
                <div>
                  <span className={labelCls}>Cor de destaque</span>
                  <div className="flex gap-1.5 items-center">
                    <input type="color" className="w-9 h-8 rounded bg-slate-950 border border-slate-700 cursor-pointer" value={/^#[0-9a-f]{6}$/i.test(selBuilding.accentColor || '') ? selBuilding.accentColor! : '#f59e0b'} onChange={(e) => { selBuilding.accentColor = e.target.value; saveAll(); bump(); }} />
                    <input className={inputCls} value={selBuilding.accentColor || ''} placeholder="#f59e0b" onChange={(e) => { selBuilding.accentColor = e.target.value; bump(); }} onBlur={saveAll} />
                  </div>
                </div>
                <div>
                  <span className={labelCls}>Tema de ginásio</span>
                  <select className={inputCls} value={selBuilding.gymTheme || ''} onChange={(e) => { selBuilding.gymTheme = (e.target.value || undefined) as MapBuilding['gymTheme']; saveAll(); bump(); }}>
                    {GYM_THEMES.map((t) => (
                      <option key={t || 'none'} value={t}>{t || '— nenhum —'}</option>
                    ))}
                  </select>
                </div>
                <div className="text-[10px] text-slate-500">Arraste no mapa pra mover. Desfazer: Ctrl+Z.</div>
              </div>
            )}

            {mode === 'npcs' && selNpc && (
              <div className="flex flex-col gap-2">
                <div className="font-black text-white text-sm">🧑 {selNpc.name}</div>
                <div>
                  <span className={labelCls}>Nome</span>
                  <input className={inputCls} value={selNpc.name} onChange={(e) => { selNpc.name = e.target.value; bump(); }} onBlur={saveAll} />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className={labelCls}>Função</span>
                    <select className={inputCls} value={selNpc.role} onChange={(e) => { selNpc.role = e.target.value as NpcRole; saveAll(); bump(); }}>
                      {NPC_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className={labelCls}>Direção</span>
                    <select className={inputCls} value={selNpc.dir} onChange={(e) => { selNpc.dir = e.target.value as Direction; saveAll(); bump(); }}>
                      {DIRS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className={labelCls}>Jaqueta</span>
                    <input type="color" className="w-full h-8 rounded bg-slate-950 border border-slate-700 cursor-pointer" value={/^#[0-9a-f]{6}$/i.test(selNpc.jacketColor) ? selNpc.jacketColor : '#2563eb'} onChange={(e) => { selNpc.jacketColor = e.target.value; saveAll(); bump(); }} />
                  </div>
                  <div>
                    <span className={labelCls}>Cabelo</span>
                    <input type="color" className="w-full h-8 rounded bg-slate-950 border border-slate-700 cursor-pointer" value={/^#[0-9a-f]{6}$/i.test(selNpc.hairColor) ? selNpc.hairColor : '#78350f'} onChange={(e) => { selNpc.hairColor = e.target.value; saveAll(); bump(); }} />
                  </div>
                </div>
                <div>
                  <span className={labelCls}>Diálogo (uma fala por linha)</span>
                  <textarea className={inputCls} rows={3} value={(selNpc.dialogue || []).join('\n')} onChange={(e) => { selNpc.dialogue = e.target.value.split('\n'); bump(); }} onBlur={saveAll} />
                </div>
                <div>
                  <span className={labelCls}>Time (espécie:nível, ex: 25:20, 133:22)</span>
                  <textarea className={inputCls} rows={2} value={(selNpc.team || []).map((t) => `${t.speciesId}:${t.level}`).join(', ')} onChange={(e) => { const pairs = [...e.target.value.matchAll(/(\d+)\s*:\s*(\d+)/g)].map((m) => ({ speciesId: Number(m[1]), level: Number(m[2]) })); selNpc.team = pairs.length > 0 ? pairs : undefined; bump(); }} onBlur={saveAll} />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <span className={labelCls}>$ prêmio</span>
                    <input type="number" className={inputCls} value={selNpc.rewardMoney ?? ''} onChange={(e) => { selNpc.rewardMoney = e.target.value === '' ? undefined : Number(e.target.value); bump(); }} onBlur={saveAll} />
                  </div>
                  <div>
                    <span className={labelCls}>💎 prêmio</span>
                    <input type="number" className={inputCls} value={selNpc.rewardGems ?? ''} onChange={(e) => { selNpc.rewardGems = e.target.value === '' ? undefined : Number(e.target.value); bump(); }} onBlur={saveAll} />
                  </div>
                  <div>
                    <span className={labelCls}>Vista (tiles)</span>
                    <input type="number" className={inputCls} value={selNpc.sightRange ?? ''} onChange={(e) => { selNpc.sightRange = e.target.value === '' ? undefined : Number(e.target.value); bump(); }} onBlur={saveAll} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className={labelCls}>badgeId (ginásio)</span>
                    <input className={inputCls} value={selNpc.badgeId || ''} placeholder="ex: volcano" onChange={(e) => { selNpc.badgeId = e.target.value || undefined; bump(); }} onBlur={saveAll} />
                  </div>
                  <div>
                    <span className={labelCls}>giftItemId</span>
                    <input className={inputCls} value={selNpc.giftItemId || ''} placeholder="ex: squirtbottle" onChange={(e) => { selNpc.giftItemId = e.target.value || undefined; bump(); }} onBlur={saveAll} />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input type="checkbox" checked={Boolean(selNpc.healsParty)} onChange={(e) => { selNpc.healsParty = e.target.checked ? true : undefined; saveAll(); bump(); }} />
                  Cura a equipe ao falar
                </label>
                <div className="font-mono text-[10px] text-slate-500">id: {selNpc.id} · pos ({selNpc.x},{selNpc.y}) — arraste no mapa pra mover</div>
              </div>
            )}

            {mode === 'portals' && selPortal && (
              <div className="flex flex-col gap-2">
                <div className="font-black text-white text-sm">🌀 Portal ({selPortal.x},{selPortal.y})</div>
                <div>
                  <span className={labelCls}>Vai pra zona</span>
                  <select className={inputCls} value={selPortal.targetZoneId} onChange={(e) => { selPortal.targetZoneId = e.target.value; saveAll(); bump(); }}>
                    {zoneList.map((z) => (
                      <option key={z.id} value={z.id}>{z.name} ({z.id})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className={labelCls}>Chegada X</span>
                    <input type="number" className={inputCls} value={selPortal.targetX} onChange={(e) => { selPortal.targetX = Number(e.target.value) || 0; bump(); }} onBlur={saveAll} />
                  </div>
                  <div>
                    <span className={labelCls}>Chegada Y</span>
                    <input type="number" className={inputCls} value={selPortal.targetY} onChange={(e) => { selPortal.targetY = Number(e.target.value) || 0; bump(); }} onBlur={saveAll} />
                  </div>
                </div>
                <div>
                  <span className={labelCls}>Rótulo</span>
                  <input className={inputCls} value={selPortal.label} onChange={(e) => { selPortal.label = e.target.value; bump(); }} onBlur={saveAll} />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className={labelCls}>Exige insígnias</span>
                    <input type="number" className={inputCls} value={selPortal.requiredBadges ?? ''} onChange={(e) => { selPortal.requiredBadges = e.target.value === '' ? undefined : Number(e.target.value); bump(); }} onBlur={saveAll} />
                  </div>
                  <div>
                    <span className={labelCls}>Exige item (id)</span>
                    <input className={inputCls} value={selPortal.requiresItemId || ''} placeholder="ex: squirtbottle" onChange={(e) => { selPortal.requiresItemId = e.target.value || undefined; bump(); }} onBlur={saveAll} />
                  </div>
                </div>
                <div className="text-[10px] text-slate-500">Arraste no mapa pra mover o portal. A dica de contexto aparece pro jogador.</div>
              </div>
            )}

            {mode === 'signs' && selSign && (
              <div className="flex flex-col gap-2">
                <div className="font-black text-white text-sm">🪧 Placa ({selSign.x},{selSign.y})</div>
                <div>
                  <span className={labelCls}>Título</span>
                  <input className={inputCls} value={selSign.title} onChange={(e) => { selSign.title = e.target.value; bump(); }} onBlur={saveAll} />
                </div>
                <div>
                  <span className={labelCls}>Texto</span>
                  <textarea className={inputCls} rows={4} value={selSign.text} onChange={(e) => { selSign.text = e.target.value; bump(); }} onBlur={saveAll} />
                </div>
                <div className="text-[10px] text-slate-500">Arraste no mapa pra mover a placa.</div>
              </div>
            )}

            {mode !== 'tiles' && !selBuilding && !selNpc && !selPortal && !selSign && (
              <div className="text-xs text-slate-400 leading-relaxed">
                Nada selecionado. Clique num item do mapa ou da lista, ou use <strong className="text-slate-200">＋ Adicionar</strong> e clique no mapa pra colocar um novo.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
