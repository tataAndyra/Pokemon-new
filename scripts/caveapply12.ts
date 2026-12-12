import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const ROWS: Record<string, string[]> = JSON.parse(readFileSync('scripts/cave_rows.json', 'utf8'));
let src = readFileSync(PATH, 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  must(start >= 0, `zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  must(end > start, `zone end ${id}`);
  return [start, end];
}
function tilesLiteral(rows: string[]): string {
  return `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
}
function setParentTile(parentId: string, x: number, y: number) {
  const [zs, ze] = zoneRange(parentId);
  let block = src.slice(zs, ze);
  const tIdx = block.indexOf('tiles: parseTiles([');
  must(tIdx >= 0, `${parentId} tiles`);
  const tEnd = block.indexOf('])', tIdx);
  const seg = block.slice(tIdx, tEnd);
  const rowStrs = [...seg.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  must(y < rowStrs.length, `${parentId} row ${y}`);
  const row = rowStrs[y].split('');
  must(x < row.length, `${parentId} col ${x}`);
  row[x] = 'P';
  rowStrs[y] = row.join('');
  block = block.slice(0, tIdx) + tilesLiteral(rowStrs) + block.slice(tEnd + 2);
  block = block.split(']),,').join(']),');
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent tile ${parentId} (${x},${y}) -> P`);
}
function addParentPortal(parentId: string, portalLines: string) {
  const [zs, ze] = zoneRange(parentId);
  let block = src.slice(zs, ze);
  const pIdx = block.indexOf('portals: [');
  must(pIdx >= 0, `${parentId} portals`);
  const nlClose = block.indexOf('\n    ],', pIdx);
  const sameLineClose = block.indexOf('}],', pIdx);
  if (nlClose > 0 && (sameLineClose < 0 || nlClose < sameLineClose)) {
    block = block.slice(0, nlClose) + '\n' + portalLines + block.slice(nlClose);
  } else {
    must(sameLineClose > pIdx, `${parentId} portals close`);
    block = block.slice(0, sameLineClose + 1) + ', ' + portalLines.trim() + block.slice(sameLineClose + 1);
  }
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent portal added in ${parentId}`);
}

const zoneText = `  sevii_mt_ember: {
    id: 'sevii_mt_ember', name: 'Mt. Ember', subtitle: 'Ilhas Sevii · Vulcão da Ilha 1, lar do Moltres',
    region: 'kanto', width: 32, height: 20, requiredBadges: 7,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['mtEmber'])}
    buildings: [],
    signs: [{ x: 15, y: 16, title: 'Mt. Ember', text: 'O vulcão da Ilha 1 ruge há séculos. No cume, o altar de pedra guarda o pássaro de fogo lendário: Moltres desperta aqui.' }],
    portals: [
      { x: 15, y: 19, targetZoneId: 'sevii_kindle_road', targetX: 15, targetY: 1, label: 'Sair → Kindle Road' },
      { x: 16, y: 19, targetZoneId: 'sevii_kindle_road', targetX: 16, targetY: 1, label: 'Sair → Kindle Road' },
    ],
    npcs: [
      { id: 'ember_hiker', name: 'Montanhista Kenta', role: 'trainer', x: 12, y: 8, dir: 'down', sightRange: 3, jacketColor: '#78350f', hairColor: '#1e293b', dialogue: ['O vulcão testou meus Pokémon de pedra por dentro... Os teus aguentam o calor do cume?'], team: [{ speciesId: 77, level: 31 }, { speciesId: 95, level: 32 }], rewardMoney: 3000 },
      { id: 'ember_moltres_boss', name: 'Altar do Ember', role: 'trainer', x: 10, y: 2, dir: 'down', jacketColor: '#b91c1c', hairColor: '#fed7aa', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Chamas eternas dançam sobre o altar do vulcão...', 'Moltres Nv.100 aguarda quem tem TODAS as insígnias e um Pokémon Nv.100.', 'Dizem que, após 30 vitórias, o altar pode gerar um Ovo do Moltres...'], team: [{ speciesId: 146, level: 100 }], rewardMoney: 25000, rewardGems: 250 },
      { id: 'ember_keeper', name: 'Guardião do Ember', role: 'guide', x: 26, y: 14, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Suprimentos dos escaladores, guardados na sala leste. Toma esta Hiper Poção antes do cume!'], giftItemId: 'hyperpotion' },
    ],
    wildPool: [
      { speciesId: 77, minLv: 30, maxLv: 35, weight: 30, terrain: 'grass' },
      { speciesId: 58, minLv: 29, maxLv: 34, weight: 25, terrain: 'grass' },
      { speciesId: 218, minLv: 30, maxLv: 35, weight: 20, terrain: 'grass' },
      { speciesId: 78, minLv: 32, maxLv: 37, weight: 10, terrain: 'grass' },
      { speciesId: 38, minLv: 32, maxLv: 37, weight: 10, terrain: 'grass' },
      { speciesId: 146, minLv: 50, maxLv: 50, weight: 300, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'sevii_kindle_road',
  } as WorldMapZone,
`;
const [zs] = zoneRange('sevii_kindle_road');
src = src.slice(0, zs) + zoneText + '\n' + src.slice(zs);
console.log('inserted sevii_mt_ember');
setParentTile('sevii_kindle_road', 15, 0);
setParentTile('sevii_kindle_road', 16, 0);
addParentPortal('sevii_kindle_road', `      { x: 15, y: 0, targetZoneId: 'sevii_mt_ember', targetX: 15, targetY: 18, label: 'Norte → Mt. Ember' },
      { x: 16, y: 0, targetZoneId: 'sevii_mt_ember', targetX: 16, targetY: 18, label: 'Norte → Mt. Ember' },`);

// Berry Forest: Lostelle presenteia uma Lum Berry ao conversar
must(src.includes("me dá medo!'],"), 'lostelle gift anchor');
src = src.replace("me dá medo!'],", "me dá medo!'], giftItemId: 'lumberry',");
console.log('Lostelle gift lumberry added');

// ZONE_ORDER
{
  const zoIdx = src.indexOf('export const ZONE_ORDER');
  const seg = src.slice(zoIdx, zoIdx + 6000);
  const anchors = ['sevii_kindle_road', 'sevii_one_island'];
  let done = false;
  for (const a of anchors) {
    const needle = `'${a}',`;
    const i = seg.indexOf(needle);
    if (i >= 0) {
      const abs = zoIdx + i + needle.length;
      src = src.slice(0, abs) + ` 'sevii_mt_ember',` + src.slice(abs);
      console.log('ZONE_ORDER += sevii_mt_ember after', a);
      done = true;
      break;
    }
  }
  must(done, 'ZONE_ORDER anchor ember');
}

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
