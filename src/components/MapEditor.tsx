import React, { useEffect, useRef, useState } from 'react';
import { TileType, WorldMapZone } from '../types/game';
import { WORLD_ZONES } from '../data/worldMaps';

/**
 * Editor de mapas DEV: pinta tile por tile na zona atual (árvore, água, parede, portal...),
 * salva as edições no navegador (localStorage) e aplica sobre o jogo ao vivo.
 * Exporta/importa JSON pra backup/compartilhar. Só aparece no painel DEV (dono/localhost).
 */
export const MAP_OVERRIDES_KEY = 'pkm_map_overrides_v1';
export type TileOverrides = Record<string, Record<string, TileType>>;

export function loadMapOverrides(): TileOverrides {
  try {
    const raw = localStorage.getItem(MAP_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as TileOverrides;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveMapOverrides(overrides: TileOverrides) {
  try {
    localStorage.setItem(MAP_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    /* quota cheia: ignora */
  }
}

export function applyMapOverrides(overrides: TileOverrides = loadMapOverrides()) {
  for (const [zoneId, tiles] of Object.entries(overrides)) {
    const z = WORLD_ZONES[zoneId];
    if (!z) continue;
    for (const [key, t] of Object.entries(tiles)) {
      const [xs, ys] = key.split(',');
      const x = Number(xs);
      const y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y) && y >= 0 && x >= 0 && y < z.tiles.length && x < z.tiles[y].length) {
        z.tiles[y][x] = t;
      }
    }
  }
}

const TILE_DEFS: { type: TileType; label: string; color: string }[] = [
  { type: 'grass', label: 'Grama', color: '#5cc866' },
  { type: 'tall_grass', label: 'Grama alta', color: '#2e9e4f' },
  { type: 'dark_grass', label: 'Grama escura', color: '#166534' },
  { type: 'path', label: 'Caminho', color: '#e8d5ae' },
  { type: 'water', label: 'Água', color: '#1ea5ea' },
  { type: 'deep_water', label: 'Água funda', color: '#075985' },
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

function drawEditorTile(
  ctx: CanvasRenderingContext2D,
  zone: WorldMapZone,
  t: TileType,
  x: number,
  y: number,
  cell: number
) {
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

interface Props {
  zone: WorldMapZone;
  onClose: () => void;
}

export const MapEditor: React.FC<Props> = ({ zone, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintingRef = useRef(false);
  const baseTilesRef = useRef<TileType[][]>(zone.tiles.map((row) => [...row]));
  const [brush, setBrush] = useState<TileType>('grass');
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [allOverrides, setAllOverrides] = useState<TileOverrides>(() => loadMapOverrides());
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState('');
  const allOverridesRef = useRef(allOverrides);
  allOverridesRef.current = allOverrides;

  const cell = Math.max(13, Math.min(30, Math.floor(920 / zone.width)));
  const canvasW = cell * zone.width;
  const canvasH = cell * zone.height;
  const isDynamicInterior = zone.id.startsWith('int:');
  const zoneEditCount = Object.keys(allOverrides[zone.id] || {}).length;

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
    ctx.strokeStyle = 'rgba(15,23,42,0.14)';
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
    if (hover) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2);
    }
  };

  useEffect(() => {
    redraw();
  });

  useEffect(
    () => () => {
      saveMapOverrides(allOverridesRef.current);
    },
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

  const paint = (x: number, y: number) => {
    if (zone.tiles[y][x] === brush) return;
    zone.tiles[y][x] = brush;
    setAllOverrides((prev) => {
      const next: TileOverrides = { ...prev, [zone.id]: { ...(prev[zone.id] || {}), [`${x},${y}`]: brush } };
      saveMapOverrides(next);
      return next;
    });
    redraw();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const pos = cellFromEvent(e);
    if (!pos) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (e.altKey) {
      setBrush(zone.tiles[pos.y][pos.x]);
      setMsg(`Pegou o tile ${zone.tiles[pos.y][pos.x]} em (${pos.x},${pos.y})`);
      return;
    }
    paintingRef.current = true;
    paint(pos.x, pos.y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const pos = cellFromEvent(e);
    setHover(pos);
    if (paintingRef.current && pos) paint(pos.x, pos.y);
  };

  const endPaint = () => {
    paintingRef.current = false;
    saveMapOverrides(allOverridesRef.current);
  };

  const resetZone = () => {
    const base = baseTilesRef.current;
    for (let y = 0; y < zone.height; y++) {
      for (let x = 0; x < zone.width; x++) {
        if (base[y] && base[y][x] !== undefined) zone.tiles[y][x] = base[y][x];
      }
    }
    setAllOverrides((prev) => {
      const next = { ...prev };
      delete next[zone.id];
      saveMapOverrides(next);
      return next;
    });
    setMsg(`Mapa ${zone.id} restaurado ao original.`);
    redraw();
  };

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText) as TileOverrides;
      if (!parsed || typeof parsed !== 'object') throw new Error('formato inválido');
      applyMapOverrides(parsed);
      const merged: TileOverrides = { ...allOverridesRef.current };
      for (const [zid, tiles] of Object.entries(parsed)) {
        merged[zid] = { ...(merged[zid] || {}), ...tiles };
      }
      saveMapOverrides(merged);
      setAllOverrides(merged);
      setMsg(`Importado: ${Object.keys(parsed).length} zona(s) aplicadas.`);
      redraw();
    } catch {
      setMsg('Importação falhou: JSON inválido.');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-5">
      <div className="max-w-5xl mx-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="font-black text-white text-base">🗺️ Editor de Mapa — {zone.name}</div>
            <div className="text-[11px] text-slate-400 font-mono">
              {zone.id} · {zone.width}x{zone.height} · {zoneEditCount} tile(s) editado(s) nesta zona
              {hover ? ` · cursor (${hover.x},${hover.y}): ${zone.tiles[hover.y]?.[hover.x] || '?'}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
          >
            Fechar
          </button>
        </div>

        <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mb-3 leading-snug">
          Pinte clicando/arrastando (Alt+clique pega o tile). As edições salvam **neste navegador** e valem ao vivo —
          exporte o JSON pra backup/compartilhar. Água/parede/portal mal postos podem travar caminho ou quebrar rota:
          confira antes de salvar no jogo dos outros.
          {isDynamicInterior && ' ⚠ Zona interior dinâmica: a edição vale só nesta visita.'}
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3 max-h-36 overflow-y-auto pr-1">
          {TILE_DEFS.map((d) => (
            <button
              key={d.type}
              type="button"
              onClick={() => setBrush(d.type)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                brush === d.type
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-sm border border-black/30 shrink-0" style={{ backgroundColor: d.color }} />
              {d.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex justify-center">
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            style={{ width: '100%', maxWidth: 920, height: 'auto', touchAction: 'none', cursor: 'crosshair' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPaint}
            onPointerLeave={() => {
              setHover(null);
              endPaint();
            }}
          />
        </div>

        {msg && <div className="text-xs text-emerald-300 font-semibold mt-2">{msg}</div>}

        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button
            type="button"
            onClick={resetZone}
            className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-black cursor-pointer"
          >
            ↺ Restaurar esta zona ao original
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
          <button
            type="button"
            onClick={doImport}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
          >
            ⬆ Importar JSON
          </button>
        </div>
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='{"kanto_pallet":{"5,5":"tree"}} — cole aqui pra importar, ou exporte pra copiar.'
          className="mt-2 w-full h-24 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[11px] font-mono p-2"
        />
      </div>
    </div>
  );
};
