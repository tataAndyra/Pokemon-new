import { WORLD_ZONES } from '../src/data/worldMaps.ts';
const WALK = new Set(['grass', 'path', 'sand', 'flowers', 'tall_grass', 'dark_grass']);
for (const id of ['sinnoh_eterna_forest', 'sinnoh_iron_island']) {
  const z: any = (WORLD_ZONES as any)[id];
  if (!z) { console.log(id, 'NOT FOUND'); continue; }
  const walk = (x: number, y: number) => WALK.has(z.tiles[y]?.[x]);
  const top: number[] = [], bottom: number[] = [], left: number[] = [], right: number[] = [];
  for (let x = 1; x < z.width - 1; x++) { if (walk(x, 1)) top.push(x); if (walk(x, z.height - 2)) bottom.push(x); }
  for (let y = 1; y < z.height - 1; y++) { if (walk(1, y)) left.push(y); if (walk(z.width - 2, y)) right.push(y); }
  console.log(`\n${id} ${z.width}x${z.height} badges=${z.requiredBadges} "${z.name}"`);
  console.log('portals:', z.portals.map((p: any) => `(${p.x},${p.y})->${p.targetZoneId}(${p.targetX},${p.targetY}) ${p.label}`).join(' | '));
  console.log(`topo(x@1)=${top.join(',')} fundo(x@${z.height - 2})=${bottom.join(',')} esq(y)=${left.join(',')} dir(y)=${right.join(',')}`);
  console.log('npcs:', z.npcs.map((n: any) => n.id).join(', '));
}
