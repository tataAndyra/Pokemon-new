import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function zoneBlock(id: string) {
  const start = src.indexOf(`  ${id}: {`);
  must(start >= 0, `zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  must(end > start, `zone end ${id}`);
  return { start, end, text: src.slice(start, end) };
}

const ZONES = ['johto_tin_tower_1f', 'johto_tin_tower_2f', 'johto_tin_tower_3f', 'johto_tin_tower_roof', 'johto_sprout_tower_1f', 'johto_sprout_tower_2f', 'johto_sprout_tower_3f', 'johto_burned_tower'];
for (const zid of ZONES) {
  const { start, end, text } = zoneBlock(zid);
  let t = text;
  // 1) extrai linhas de NPC que caíram no bloco portals
  const pIdx = t.indexOf('portals: [');
  const pEnd = t.indexOf('\n    ],', pIdx);
  must(pIdx >= 0 && pEnd > pIdx, `${zid} portals`);
  const portalsBlock = t.slice(pIdx, pEnd);
  const lines = portalsBlock.split('\n');
  const npcLines = lines.filter((l) => /^\s*\{ id: '/.test(l));
  if (npcLines.length) {
    const kept = lines.filter((l) => !/^\s*\{ id: '/.test(l));
    t = t.slice(0, pIdx) + kept.join('\n') + t.slice(pEnd);
    // 2) reinsere no npcs (antes do ']' que fecha o array, logo antes de wildPool)
    const nIdx = t.indexOf('npcs:');
    must(nIdx >= 0, `${zid} npcs`);
    const wpIdx = t.indexOf('wildPool:', nIdx);
    must(wpIdx > nIdx, `${zid} wildPool`);
    const closeBracket = t.lastIndexOf(']', wpIdx);
    must(closeBracket > nIdx, `${zid} npcs close bracket`);
    const head = t.slice(nIdx, nIdx + 40);
    const compact = /^npcs: \[\s*\{/.test(head) && !head.includes('\n');
    if (compact) {
      const entries = npcLines.map((l) => l.trim().replace(/,$/, '')).join(', ');
      t = t.slice(0, closeBracket) + ', ' + entries + t.slice(closeBracket);
    } else {
      t = t.slice(0, closeBracket) + npcLines.join('\n') + '\n    ' + t.slice(closeBracket);
    }
    console.log(`${zid}: movidos ${npcLines.length} NPC(s) de portals -> npcs`);
  } else {
    console.log(`${zid}: nada movido`);
  }
  src = src.slice(0, start) + t + src.slice(end);
}

// coords dos dois sábios/monges do 1F (sala de entrada, tile andável)
for (const [npcId, nx, ny] of [['tin_sage_1f', 8, 9], ['sprout_monk_1', 8, 9]] as [string, number, number][]) {
  const i = src.indexOf(`id: '${npcId}'`);
  must(i >= 0, `npc ${npcId}`);
  const seg = src.slice(i, i + 500);
  must(/x: \d+, y: \d+/.test(seg), `${npcId} coords`);
  src = src.slice(0, i) + seg.replace(/x: \d+, y: \d+/, `x: ${nx}, y: ${ny}`) + src.slice(i + 500);
  console.log('moved', npcId, '->', nx, ny);
}

writeFileSync(PATH, src);
console.log('DONE');
