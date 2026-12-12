import { readFileSync, writeFileSync } from 'fs';

function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }

// [hubZone, hubId, cityZone, cityId]
const PAIRS: [string, string, string, string][] = [
  ['johto_goldenrod', 'joh_gym', 'johto_ecruteak', 'ecr_gym'],
  ['hoenn_route101', 'rust_gym', 'hoenn_rustboro', 'rus_gym'],
  ['hoenn_route101', 'pet_gym', 'hoenn_petalburg', 'pet_gym'],
  ['hoenn_slateport', 'dew_gym', 'hoenn_dewford', 'dew_gym'],
  ['hoenn_lilycove', 'mos_gym', 'hoenn_mossdeep', 'mos_gym'],
  ['sinnoh_route209', 'ore_gym', 'sinnoh_oreburgh', 'ore_gym'],
  ['sinnoh_route209', 'fant_gym', 'sinnoh_hearthome', 'hea_gym'],
  ['sinnoh_eterna_forest', 'ete_gym', 'sinnoh_eterna', 'ete_gym'],
  ['sinnoh_iron_island', 'can_gym', 'sinnoh_canalave', 'can_gym'],
  ['sinnoh_veilstone', 'wait_gym', 'sinnoh_pastoria', 'pas_gym'],
  ['unova_route4', 'stri_gym', 'unova_striaton', 'str_gym'],
  ['unova_pinwheel', 'nac_gym', 'unova_nacrene', 'nac_gym'],
  ['unova_nimbasa', 'clay_gym', 'unova_driftveil', 'dri_gym'],
  ['unova_chargestone', 'sky_gym', 'unova_mistralton', 'mis_gym'],
  ['unova_chargestone', 'bry_gym', 'unova_icirrus', 'ici_gym'],
  ['unova_nimbasa', 'uno_gym', 'unova_opelucid', 'ope_gym'],
  ['kalos_route5', 'gra_gym', 'kalos_cyllage', 'cyl_gym'],
  ['kalos_shalour', 'ram_gym', 'kalos_coumarine', 'cou_gym'],
  ['kalos_lumiose', 'kal_gym', 'kalos_anistar', 'ani_gym'],
];

// ---------- interiors.ts: remapeia as chaves ----------
let interiors = readFileSync('src/data/interiors.ts', 'utf8');
for (const [hz, hid, cz, cid] of PAIRS) {
  const oldKey = `'${hz}:${hid}':`;
  const newKey = `'${cz}:${cid}':`;
  must(interiors.split(oldKey).length === 2, `interior key not found once: ${oldKey}`);
  must(!interiors.includes(newKey), `interior target already exists: ${newKey}`);
  interiors = interiors.replace(oldKey, newKey);
  console.log('interior remapped', oldKey, '->', newKey);
}
// bla_house -> bla_gym (só a chave; ids de NPC ficam)
must(interiors.split("'johto_blackthorn:bla_house':").length === 2, 'bla_house key');
interiors = interiors.replace("'johto_blackthorn:bla_house':", "'johto_blackthorn:bla_gym':");
writeFileSync('src/data/interiors.ts', interiors);

// ---------- worldMaps.ts: remove prédios duplicados dos hubs ----------
let maps = readFileSync('src/data/worldMaps.ts', 'utf8');
function zoneRange(srcText: string, zoneId: string): [number, number] {
  const start = srcText.indexOf(`  ${zoneId}: {`);
  must(start >= 0, `zone ${zoneId} not found`);
  const endMarker = srcText.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = srcText.indexOf('\n  },', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  must(end > start, `zone end ${zoneId}`);
  return [start, end];
}
for (const [hz, hid] of PAIRS) {
  const [zs, ze] = zoneRange(maps, hz);
  let block = maps.slice(zs, ze);
  const idIdx = block.indexOf(`id: '${hid}'`);
  must(idIdx >= 0, `building ${hid} in ${hz}`);
  const objStart = block.lastIndexOf('{', idIdx);
  const objEndRel = block.indexOf('},', idIdx);
  must(objStart >= 0 && objEndRel > idIdx, `building ${hid} bounds`);
  const objEnd = objEndRel + 2;
  const removed = block.slice(objStart, objEnd);
  must(removed.includes('gym'), `building ${hid} not gym? ${removed.slice(0, 80)}`);
  // remove a linha inteira se o objeto ocupa a linha toda (com indentação e \n)
  const lineStart = block.lastIndexOf('\n', objStart) + 1;
  const lineEnd = block.indexOf('\n', objEnd);
  const segment = block.slice(lineStart, lineEnd);
  if (segment.trim().startsWith('{') && segment.trim().endsWith('},')) {
    block = block.slice(0, lineStart) + block.slice(lineEnd + 1);
  } else {
    block = block.slice(0, objStart) + block.slice(objEnd);
  }
  maps = maps.slice(0, zs) + block + maps.slice(ze);
  console.log('removed duplicate building', hz, hid);
}
// bla_house -> bla_gym no prédio
{
  const [zs, ze] = zoneRange(maps, 'johto_blackthorn');
  let block = maps.slice(zs, ze);
  must(block.includes("id: 'bla_house', kind: 'gym'"), 'bla_house building');
  block = block.replace("id: 'bla_house', kind: 'gym'", "id: 'bla_gym', kind: 'gym'");
  maps = maps.slice(0, zs) + block + maps.slice(ze);
  console.log('renamed bla_house -> bla_gym');
}
// Opelucid: label Drayden -> Iris (BADGES usa Iris)
{
  const [zs, ze] = zoneRange(maps, 'unova_opelucid');
  let block = maps.slice(zs, ze);
  const i = block.indexOf("id: 'ope_gym'");
  must(i >= 0, 'ope_gym building');
  const seg = block.slice(i, i + 400);
  must(seg.includes('Drayden'), 'ope label Drayden');
  block = block.slice(0, i) + seg.replace('Drayden', 'Iris') + block.slice(i + 400);
  maps = maps.slice(0, zs) + block + maps.slice(ze);
  console.log('ope_gym label -> Iris');
}
// Anistar: gymTheme ice -> psychic no prédio da cidade
{
  const [zs, ze] = zoneRange(maps, 'kalos_anistar');
  let block = maps.slice(zs, ze);
  const i = block.indexOf("id: 'ani_gym'");
  must(i >= 0, 'ani_gym building');
  const seg = block.slice(i, i + 400);
  if (seg.includes("gymTheme: 'ice'")) {
    block = block.slice(0, i) + seg.replace("gymTheme: 'ice'", "gymTheme: 'psychic'") + block.slice(i + 400);
    console.log('ani_gym theme -> psychic');
  } else {
    console.log('ani_gym sem gymTheme ice (nada a fazer)');
  }
  maps = maps.slice(0, zs) + block + maps.slice(ze);
}
// Striaton: tema do trio — label já é Trio Elemental; garante theme fire consistente (mantém)
writeFileSync('src/data/worldMaps.ts', maps);
console.log('DONE');
