import type { RegionId } from '../types/game.ts';
import { BADGES } from './pokemonData.ts';
import { REGIONAL_STARTER_OFFERS } from './storyData.ts';

/**
 * Questline principal (Fase 5) derivada do save atual — sem campo novo:
 * starter da região (claimedRegionStarters) -> insígnias na ordem da dex
 * de medalhas -> campeóes derrotados (defeatedNpcs) -> próxima região.
 * O jogador sempre vê UM próximo passo claro no HUD.
 */

export interface StoryObjective {
  region: RegionId;
  step: 'starter' | 'badge' | 'league' | 'champion' | 'next_region' | 'complete';
  /** Texto PT do objetivo. */
  textPt: string;
  /** Texto EN do objetivo. */
  textEn: string;
  /** Nome do lugar/destino (para o ponteiro em diálogo). */
  placeName: string;
  badgeId?: string;
  /** NPC do professor/líder a procurar (para o '!' em diálogo). */
  npcHint: string;
}

export const REGION_ORDER: RegionId[] = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola'];

/** Destino de viagem quando a região fecha (descricao da ultima medalha). */
const REGION_GATE_BADGE: Partial<Record<RegionId, string>> = {
  kanto: 'earth',
  johto: 'fog',
  hoenn: 'rain',
  sinnoh: 'beacon',
  unova: 'legend',
  kalos: 'psychic_kalos',
};

const LEAGUE_GYM_LABEL: Partial<Record<RegionId, string>> = {
  kanto: 'Liga Índigo',
  johto: 'Liga de Johto',
  hoenn: 'Liga de Hoenn',
  sinnoh: 'Liga de Sinnoh',
  unova: 'Liga de Unova',
  kalos: 'Liga de Kalos',
};

function badgesOfRegion(region: RegionId): typeof BADGES {
  return BADGES.filter((b) => b.region === region);
}

export function getStoryObjective(input: {
  claimedRegionStarters: RegionId[];
  badges: string[];
  defeatedNpcs: string[];
  visitedStoryRegions: RegionId[];
}): StoryObjective | null {
  const { badges, defeatedNpcs } = input;

  for (const region of REGION_ORDER) {
    const offer = REGIONAL_STARTER_OFFERS[region];
    if (!input.claimedRegionStarters.includes(region)) {
      // Só aponta o starter se a região já foi visitada (ou é Kanto, o começo).
      if (region === 'kanto' || input.visitedStoryRegions.includes(region)) {
        return {
          region,
          step: 'starter',
          textPt: `Fale com ${offer.professorName} (${offer.title.split('·')[0]?.trim() || 'professor local'}) e escolha seu inicial!`,
          textEn: `Talk to ${offer.professorName} and choose your starter!`,
          placeName: offer.title,
          npcHint: offer.professorId,
        };
      }
      return null;
    }

    const regionBadges = badgesOfRegion(region);
    const missing = regionBadges.find((b) => !badges.includes(b.id));
    if (region === 'alola') {
      // Alola: trials viram "badges" na lista — faltando algum, aponta o próximo.
      if (missing) {
        return {
          region,
          step: 'badge',
          badgeId: missing.id,
          textPt: `${missing.name} — ${missing.description}`,
          textEn: `${missing.name} — ${missing.description}`,
          placeName: missing.description,
          npcHint: missing.leader,
        };
      }
      const champDone = defeatedNpcs.some((id) => id.includes('champion') || id.includes('kukui'));
      if (!champDone) {
        return {
          region,
          step: 'champion',
          textPt: 'Desafie a Liga Alola: Elite Four e o Campeão Prof. Kukui no Monte Lanakila!',
          textEn: 'Challenge the Alola League: Elite Four and Champion Professor Kukui at Mount Lanakila!',
          placeName: 'Monte Lanakila',
          npcHint: 'champion',
        };
      }
      return {
        region,
        step: 'complete',
        textPt: '🎉 Jornada completa! Explore, complete a Pokédex (809) e vença lendários!',
        textEn: '🎉 Journey complete! Explore, finish the Pokédex (809) and hunt legendaries!',
        placeName: 'Todas as regiões',
        npcHint: '',
      };
    }

    if (missing) {
      return {
        region,
        step: 'badge',
        badgeId: missing.id,
        textPt: `${missing.name} — ${missing.description}`,
        textEn: `${missing.name} — ${missing.description}`,
        placeName: missing.description,
        npcHint: missing.leader,
      };
    }

    // Região com todas as medalhas: falta a Liga (se nunca derrotou o campeão dela).
    const gateId = REGION_GATE_BADGE[region];
    const gate = gateId ? BADGES.find((b) => b.id === gateId) : undefined;
    const champDone = defeatedNpcs.some((id) => id.includes('champion') || id.includes(gate?.leader.toLowerCase() || '___'));
    if (!champDone) {
      const handled = defeatedNpcs.some((id) => id.toLowerCase().includes('league') || id.toLowerCase().includes('champion') || id.toLowerCase().includes('elite'));
      void handled;
      return {
        region,
        step: 'league',
        textPt: `Todas as insígnias de ${region.toUpperCase()}! Desafie a ${LEAGUE_GYM_LABEL[region] || 'Liga'} (Elite Four + Campeão)!`,
        textEn: `All ${region.toUpperCase()} badges earned! Challenge the ${LEAGUE_GYM_LABEL[region] || 'League'} (Elite Four + Champion)!`,
        placeName: LEAGUE_GYM_LABEL[region] || 'Liga',
        npcHint: 'champion',
      };
    }

    const next = REGION_ORDER[REGION_ORDER.indexOf(region) + 1];
    if (next) {
      return {
        region: next,
        step: 'next_region',
        textPt: `Viaje para ${next.toUpperCase()} e fale com ${REGIONAL_STARTER_OFFERS[next].professorName} para pegar o inicial da região!`,
        textEn: `Travel to ${next.toUpperCase()} and talk to ${REGIONAL_STARTER_OFFERS[next].professorName} to get that region's starter!`,
        placeName: next.toUpperCase(),
        npcHint: REGIONAL_STARTER_OFFERS[next].professorId,
      };
    }
  }
  return null;
}
