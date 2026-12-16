import type { Move, PokemonInstance, PokemonSpecies, StatBlock } from '../types/game.ts';
import { POKEMON_SPECIES } from '../data/pokemonData.ts';
import { ALL_MOVES, NON_CONTACT_PHYSICAL_MOVE_KEYS } from '../data/moves.ts';
import { ALTERNATE_FORM_META, calculateStats, createPokemonInstance, NATURES } from '../data/typeChart.ts';
import { getGameSettings } from './settings.ts';

export interface PokepasteParseResult {
  team: PokemonInstance[];
  warnings: string[];
}

function resolveAlternateFormId(raw: string, speciesId: number): number | undefined {
  const compact = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const found = Object.values(ALTERNATE_FORM_META).find(
    (f) => f.baseSpeciesId === speciesId && f.name.toLowerCase().replace(/[^a-z0-9]/g, '') === compact
  );
  return found?.formId;
}

function normalizeSpeciesQuery(raw: string): string {
  return raw
    .trim()
    .replace(/\s+\((M|F)\)$/i, '')
    .replace(/-(Mega(-[XY])?|Alola|Galar|Therian|Incarnate|Ash|Origin|Sky|Blade|Shield|Unbound|Confined|Heat|Wash|Frost|Fan|Mow|Attack|Defense|Speed|Resolute|Pirouette|Zen|Midnight|Dusk|Noon)$/i, '')
    .trim();
}

function findSpecies(query: string): PokemonSpecies | undefined {
  // "Raichu-Alola" (paste Showdown) = espécie "Alolan Raichu", ANTES de remover o sufixo
  const alolaBase = query.trim().replace(/-Alola$/i, '');
  if (alolaBase !== query.trim()) {
    const alolan = POKEMON_SPECIES.find((s) => s.name.toLowerCase() === `alolan ${alolaBase}`.toLowerCase());
    if (alolan) return alolan;
  }
  const cleaned = normalizeSpeciesQuery(query);
  const lower = cleaned.toLowerCase();
  const compact = lower.replace(/[^a-z0-9]/g, '');

  return (
    POKEMON_SPECIES.find((s) => s.name.toLowerCase() === lower || s.id.toString() === cleaned) ||
    POKEMON_SPECIES.find((s) => s.name.toLowerCase().replace(/[^a-z0-9]/g, '') === compact) ||
    // "Hoopa-Unbound" / "Rotom-Wash": nome da espécie seguido de sufixo de forma
    POKEMON_SPECIES.find((s) => lower.startsWith(s.name.toLowerCase() + '-')) ||
    POKEMON_SPECIES.find((s) => compact.startsWith(s.name.toLowerCase().replace(/[^a-z0-9]/g, ''))) ||
    POKEMON_SPECIES.find((s) => s.name.toLowerCase().includes(lower))
  );
}

function resolveMove(rawName: string, species: PokemonSpecies): Move {
  const cleanName = rawName
    .replace(/^-\s*/, '')
    .replace(/\s*\(Z\)\s*$/i, '')
    .replace(/\[([^\]]+)\]/g, ' $1')
    .replace(/\s+/g, ' ')
    .trim();
  const key = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const found =
    ALL_MOVES[key] ||
    Object.values(ALL_MOVES).find((mv) => mv.name.toLowerCase() === cleanName.toLowerCase());

  if (found) {
    return { ...found, pp: found.maxPp };
  }

  // Hidden Power [tipo] sem definição própria (só Fire/Ice existem): usa o genérico (tipo pelos IVs no servidor)
  if (key.startsWith('hiddenpower') && ALL_MOVES.hiddenpower) {
    return { ...ALL_MOVES.hiddenpower, pp: ALL_MOVES.hiddenpower.maxPp };
  }

  const lower = cleanName.toLowerCase();
  const isPivot = /(u-turn|uturn|volt switch|parting shot|baton pass)/.test(lower);
  const isKingsShield = /king'?s shield/.test(lower);
  const isProtect = isKingsShield || /(protect|detect|spiky shield|baneful bunker)/.test(lower);
  const isStealthRock = /stealth rock/.test(lower);
  const isToxicSpikes = /toxic spikes/.test(lower);
  const isSpikes = !isToxicSpikes && /\bspikes\b/.test(lower);
  const isStickyWeb = /sticky web/.test(lower);
  const isDefog = /defog/.test(lower);
  const isRapidSpin = /rapid spin/.test(lower);
  const isHeal = /(roost|recover|synthesis|soft|slack|milk|moonlight|morning|wish|heal|shore up)/.test(lower);
  const isSetup = /(dance|plot|mind|bulk|coil|smash|curse|belly|work up|hone|shift gear|geomancy|tail glow)/.test(lower);
  const isStatus =
    isProtect ||
    isStealthRock ||
    isToxicSpikes ||
    isSpikes ||
    isStickyWeb ||
    isDefog ||
    isHeal ||
    isSetup ||
    /parting shot|baton pass/.test(lower) ||
    /(spikes|toxic|wisp|wave|substitute|taunt|encore|roar|whirlwind|trick|switcheroo|spore|sleep|hypnosis|leech seed)/.test(lower);

  const inferredEffect: Move['effect'] = isPivot
    ? 'pivot'
    : isKingsShield
    ? 'king_shield'
    : isProtect
    ? 'protect'
    : isStealthRock
    ? 'stealth_rock'
    : isToxicSpikes
    ? 'toxic_spikes'
    : isSpikes
    ? 'spikes'
    : isStickyWeb
    ? 'sticky_web'
    : isDefog
    ? 'defog'
    : isRapidSpin
    ? 'rapid_spin'
    : isHeal
    ? 'heal'
    : /dragon dance/.test(lower)
    ? 'buff_dd'
    : /calm mind/.test(lower)
    ? 'buff_cm'
    : /geomancy/.test(lower)
    ? 'buff_geomancy'
    : /quiver dance/.test(lower)
    ? 'buff_qd'
    : /shell smash/.test(lower)
    ? 'buff_smash'
    : /bulk up/.test(lower)
    ? 'buff_bulk'
    : /nasty plot/.test(lower)
    ? 'buff_nasty'
    : isSetup
    ? 'buff_atk'
    : undefined;

  const inferredType =
    /volt|thunder|discharge|wild charge/.test(lower)
      ? 'Electric'
      : /u-turn|uturn|sticky web|pin missile/.test(lower)
      ? 'Bug'
      : /scald|surf|hydro|liquidation|waterfall/.test(lower)
      ? 'Water'
      : /parting shot|knock|foul|sucker/.test(lower)
      ? 'Dark'
      : /gunk|sludge|poison/.test(lower) || isToxicSpikes
      ? 'Poison'
      : /earth|bulldoze|precipice|thousand|bone|fissure/.test(lower) || isSpikes
      ? 'Ground'
      : /stealth rock|rock|stone/.test(lower)
      ? 'Rock'
      : /defog|hurricane|brave|roost/.test(lower)
      ? 'Flying'
      : /icicle|ice|freeze/.test(lower)
      ? 'Ice'
      : /seed|leaf|bullet seed/.test(lower)
      ? 'Grass'
      : /fire|flame|flare|pyro/.test(lower)
      ? 'Fire'
      : /scale|dragon/.test(lower)
      ? 'Dragon'
      : /psycho|psychic/.test(lower)
      ? 'Psychic'
      : /spirit shackle|poltergeist|shadow/.test(lower)
      ? 'Ghost'
      : species.types[0] || 'Normal';

  const forcePhysical =
    /(rock tomb|rock blast|bulldoze|precipice blades|thousand arrows|thousand waves|seed bomb|bullet seed|icicle spear|pin missile|psycho cut|spirit shackle|scale shot|thunder punch|fire punch|poison fang|psychic fangs|gunk shot|stone edge|rock slide|earthquake|icicle crash|ice shard|razor leaf|rock throw)/.test(
      lower
    );
  const forceSpecial = /(freeze-dry|discharge|draining kiss|mystical fire|scorch)/.test(lower);
  const category: Move['category'] = isStatus
    ? 'status'
    : forcePhysical
    ? 'physical'
    : forceSpecial
    ? 'special'
    : species.baseStats.spa > species.baseStats.atk
    ? 'special'
    : 'physical';

  const power = isStatus
    ? 0
    : /precipice blades/.test(lower)
    ? 120
    : /thousand arrows|thousand waves/.test(lower)
    ? 90
    : /psychic fangs/.test(lower)
    ? 85
    : /seed bomb|spirit shackle/.test(lower)
    ? 80
    : /thunder punch|fire punch|bullet seed|icicle spear|scale shot|pin missile/.test(lower)
    ? 75
    : /psycho cut|freeze-dry/.test(lower)
    ? 70
    : isPivot
    ? 70
    : /rock tomb|bulldoze/.test(lower)
    ? 60
    : isRapidSpin
    ? 50
    : 80;

  const makesContact = category === 'physical' ? !NON_CONTACT_PHYSICAL_MOVE_KEYS.has(key) : false;

  return {
    id: key || 'tackle',
    name: cleanName || 'Tackle',
    type: inferredType,
    category,
    power,
    accuracy: /rock tomb|scale shot/.test(lower) ? 95 : /precipice blades/.test(lower) ? 85 : 100,
    pp: 15,
    maxPp: 15,
    priority: isProtect ? 4 : undefined,
    makesContact,
    effect: inferredEffect,
    description: getGameSettings().uiLanguage === 'en' ? `Imported competitive move (${cleanName}).` : `Golpe competitivo importado (${cleanName}).`,
  };
}

function parseStatSpread(line: string, base: StatBlock, maxPerStat: number): StatBlock {
  const next = { ...base };
  const parts = line.split('/');
  for (const part of parts) {
    const match = part.trim().match(/^(\d+)\s+(hp|atk|def|spa|spd|spe)$/i);
    if (!match) continue;
    const val = Math.max(0, Math.min(maxPerStat, parseInt(match[1], 10)));
    const key = match[2].toLowerCase() as keyof StatBlock;
    next[key] = val;
  }
  return next;
}

export function parsePokepasteDetailed(text: string): PokepasteParseResult {
  const en = getGameSettings().uiLanguage === 'en';
  const blocks = text
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, 6);

  const team: PokemonInstance[] = [];
  const warnings: string[] = [];

  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    let header = lines[0];
    let heldItem = '';
    if (header.includes('@')) {
      const atIdx = header.lastIndexOf('@');
      heldItem = header.slice(atIdx + 1).trim();
      header = header.slice(0, atIdx).trim();
    }

    // Remove trailing gender tag (M) or (F)
    header = header.replace(/\s+\((M|F)\)$/i, '').trim();

    let nickname = '';
    let speciesQuery = header;
    const nickMatch = header.match(/^(.*?)\(([^()]+)\)$/);
    if (nickMatch) {
      nickname = nickMatch[1].trim();
      speciesQuery = nickMatch[2].trim();
    }

    let foundSpecies = findSpecies(speciesQuery);
    let matchedQuery = speciesQuery;
    if (!foundSpecies) {
      // Fallback: cabeçalho inteiro como espécie ("Pikachu (Original Cap)" não é apelido)
      foundSpecies = findSpecies(header);
      if (foundSpecies) {
        matchedQuery = header;
        nickname = '';
      }
    }
    if (!foundSpecies) {
      warnings.push(en ? `Species "${speciesQuery}" not recognized; skipped.` : `Espécie "${speciesQuery}" não reconhecida; ignorada.`);
      continue;
    }

    const formId = resolveAlternateFormId(matchedQuery, foundSpecies.id);
    const formMeta = formId ? ALTERNATE_FORM_META[formId] : undefined;
    if (!formMeta && speciesQuery.toLowerCase().startsWith(foundSpecies.name.toLowerCase() + '-')) {
      warnings.push(
        en
          ? `Form "${speciesQuery}" has no dedicated data in-game yet; imported as ${foundSpecies.name} (base form).`
          : `Forma "${speciesQuery}" ainda sem dados próprios no jogo; importado como ${foundSpecies.name} (forma base).`
      );
    }

    let ability = formMeta?.ability || foundSpecies.ability || 'Pressure';
    let isHiddenAbility = false;
    let nature = 'Hardy';
    let level = 100;
    let shiny = false;
    let happinessFriendship: number | undefined;
    let evs: StatBlock = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    let ivs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    const moveNames: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^Ability:/i.test(line)) {
        ability = line.replace(/^Ability:/i, '').trim() || ability;
        if (!formMeta && foundSpecies.hiddenAbility && ability.toLowerCase() === foundSpecies.hiddenAbility.toLowerCase()) {
          isHiddenAbility = true;
        }
      } else if (/^Level:/i.test(line)) {
        const lv = parseInt(line.replace(/^Level:/i, '').trim(), 10);
        if (!isNaN(lv)) level = Math.max(1, Math.min(100, lv));
      } else if (/^Shiny:\s*Yes/i.test(line)) {
        shiny = true;
      } else if (/^Happiness:/i.test(line)) {
        const hv = parseInt(line.replace(/^Happiness:/i, '').trim(), 10);
        if (!isNaN(hv)) happinessFriendship = Math.max(0, Math.min(255, hv));
      } else if (/^EVs:/i.test(line)) {
        evs = parseStatSpread(line.replace(/^EVs:/i, ''), evs, 252);
      } else if (/^IVs:/i.test(line)) {
        ivs = parseStatSpread(line.replace(/^IVs:/i, ''), ivs, 31);
      } else if (/^[A-Za-z]+\s+Nature$/i.test(line)) {
        const rawNat = line.replace(/\s+Nature$/i, '').trim();
        const matchedNature = Object.keys(NATURES).find((n) => n.toLowerCase() === rawNat.toLowerCase());
        if (matchedNature) nature = matchedNature;
        else warnings.push(en ? `Nature "${rawNat}" not recognized on ${foundSpecies.name}; using Hardy.` : `Natureza "${rawNat}" não reconhecida em ${foundSpecies.name}; usando Hardy.`);
      } else if (line.startsWith('-')) {
        moveNames.push(line.replace(/^-+/, '').trim());
      }
      // Lines like Tera Type:, Happiness:, Gigantamax: are accepted cleanly without errors
    }

    // Clamp canônico: no máximo 510 EVs no total (por atributo já limitado a 252).
    let evTotal = evs.hp + evs.atk + evs.def + evs.spa + evs.spd + evs.spe;
    if (evTotal > 510) {
      for (const k of ['hp', 'def', 'spd', 'spa', 'atk', 'spe'] as (keyof StatBlock)[]) {
        if (evTotal <= 510) break;
        const over = Math.min(evs[k], evTotal - 510);
        evs[k] -= over;
        evTotal -= over;
      }
      warnings.push(
        en
          ? `EVs of "${nickname || foundSpecies.name}" exceeded 510 and were adjusted to the canonical limit.`
          : `EVs de "${nickname || foundSpecies.name}" excediam 510 e foram ajustados para o limite canônico.`
      );
    }

    const inst = createPokemonInstance(foundSpecies, level, {
      perfectIvs: false,
      shiny,
      hiddenAbility: isHiddenAbility,
      nature,
      ot: 'Pokepaste',
      formId,
    });

    inst.name = nickname || formMeta?.name || foundSpecies.name;
    inst.ability = ability;
    inst.isHiddenAbility = isHiddenAbility;
    inst.nature = nature;
    inst.evs = evs;
    inst.ivs = ivs;
    inst.stats = calculateStats(foundSpecies, level, ivs, evs, nature, undefined, formId);
    if (heldItem) inst.heldItem = heldItem;
    // Sem linha Happiness: = padrão Showdown 255 (NÃO o 70 de criação — Return/Frustration dependem disso)
    inst.friendship = happinessFriendship ?? 255;
    if (moveNames.length > 0) {
      const seenMoveIds = new Set<string>();
      inst.moves = moveNames.slice(0, 4).map((m) => resolveMove(m, foundSpecies)).filter((mv) => {
        if (seenMoveIds.has(mv.id)) {
          warnings.push(en ? `Duplicate move "${mv.name}" removed from ${foundSpecies.name}.` : `Golpe duplicado "${mv.name}" removido de ${foundSpecies.name}.`);
          return false;
        }
        seenMoveIds.add(mv.id);
        return true;
      });
    }

    team.push(inst);
  }

  return { team, warnings };
}

export function parsePokepaste(text: string): PokemonInstance[] {
  return parsePokepasteDetailed(text).team;
}

export function exportTeamToPokepaste(team: PokemonInstance[]): string {
  return team
    .map((mon) => {
      const sp = POKEMON_SPECIES.find((s) => s.id === mon.speciesId);
      const formMeta = mon.formId ? ALTERNATE_FORM_META[mon.formId] : undefined;
      const spName = formMeta?.name || sp?.name || mon.name;
      const nickname = mon.name && mon.name !== spName ? mon.name : '';
      const baseName = nickname ? `${nickname} (${spName})` : spName;
      const head = mon.heldItem ? `${baseName} @ ${mon.heldItem}` : baseName;
      const ivParts: string[] = [];
      if (mon.ivs?.hp !== undefined && mon.ivs.hp !== 31) ivParts.push(`${mon.ivs.hp} HP`);
      if (mon.ivs?.atk !== undefined && mon.ivs.atk !== 31) ivParts.push(`${mon.ivs.atk} Atk`);
      if (mon.ivs?.def !== undefined && mon.ivs.def !== 31) ivParts.push(`${mon.ivs.def} Def`);
      if (mon.ivs?.spa !== undefined && mon.ivs.spa !== 31) ivParts.push(`${mon.ivs.spa} SpA`);
      if (mon.ivs?.spd !== undefined && mon.ivs.spd !== 31) ivParts.push(`${mon.ivs.spd} SpD`);
      if (mon.ivs?.spe !== undefined && mon.ivs.spe !== 31) ivParts.push(`${mon.ivs.spe} Spe`);
      const evParts: string[] = [];
      if (mon.evs.hp) evParts.push(`${mon.evs.hp} HP`);
      if (mon.evs.atk) evParts.push(`${mon.evs.atk} Atk`);
      if (mon.evs.def) evParts.push(`${mon.evs.def} Def`);
      if (mon.evs.spa) evParts.push(`${mon.evs.spa} SpA`);
      if (mon.evs.spd) evParts.push(`${mon.evs.spd} SpD`);
      if (mon.evs.spe) evParts.push(`${mon.evs.spe} Spe`);

      const lines = [
        head,
        `Ability: ${mon.ability}`,
        `Level: ${mon.level}`,
        ...(mon.shiny ? ['Shiny: Yes'] : []),
        ...(typeof mon.friendship === 'number' && mon.friendship !== 255 ? [`Happiness: ${mon.friendship}`] : []),
        ...(evParts.length > 0 ? [`EVs: ${evParts.join(' / ')}`] : []),
        ...(ivParts.length > 0 ? [`IVs: ${ivParts.join(' / ')}`] : []),
        `${mon.nature} Nature`,
        ...mon.moves.slice(0, 4).map((m) => `- ${m.name}`),
      ];
      return lines.join('\n');
    })
    .join('\n\n');
}
