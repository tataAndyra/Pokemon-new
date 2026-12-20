import arenaBgUrl from '../assets/images/battle_bg_arena_1796184806291.webp';
import bossBgUrl from '../assets/images/battle_bg_boss_sanctum_1796267562389.webp';
import hordeBgUrl from '../assets/images/battle_bg_horde_clearing_1796267561202.webp';
import meadowBgUrl from '../assets/images/battle_bg_meadow_1796184804403.webp';
import waterBgUrl from '../assets/images/battle_bg_water_1796184805635.webp';
import titleBackdropUrl from '../assets/images/title_world_backdrop_1796181187068.webp';

export type BattleBiome = 'meadow' | 'water' | 'arena' | 'boss' | 'horde';

export const TITLE_BACKDROP_URL = titleBackdropUrl;

export const BATTLE_BG_URLS: Record<BattleBiome, string> = {
  meadow: meadowBgUrl,
  water: waterBgUrl,
  arena: arenaBgUrl,
  horde: hordeBgUrl,
  boss: bossBgUrl,
};

const readyUrls = new Set<string>();
const inflightLoads = new Map<string, Promise<boolean>>();
const retainedImages: HTMLImageElement[] = [];

export function getArenaBgUrl(biome: BattleBiome): string {
  return BATTLE_BG_URLS[biome] || BATTLE_BG_URLS.meadow;
}

export function isBattleBackgroundReady(url: string): boolean {
  return readyUrls.has(url);
}

export function markBattleBackgroundReady(url: string): void {
  readyUrls.add(url);
}

export function preloadBattleBackground(url: string): Promise<boolean> {
  if (readyUrls.has(url)) {
    return Promise.resolve(true);
  }
  const existing = inflightLoads.get(url);
  if (existing) {
    return existing;
  }

  const promise = new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    retainedImages.push(img);

    const finalize = async (ok: boolean) => {
      if (ok) {
        if (typeof img.decode === 'function') {
          try {
            await img.decode();
          } catch {
            // Decode errors can happen on already-decoded or interrupted frames; naturalWidth > 0 still suffices
          }
        }
        readyUrls.add(url);
      }
      inflightLoads.delete(url);
      resolve(ok);
    };

    img.onload = () => {
      void finalize(true);
    };
    img.onerror = () => {
      void finalize(false);
    };
    img.src = url;

    if (img.complete && img.naturalWidth > 0) {
      void finalize(true);
    }
  });

  inflightLoads.set(url, promise);
  return promise;
}

let allPreloadStarted = false;

export function preloadAllBattleBackgrounds(): void {
  if (allPreloadStarted || typeof window === 'undefined') return;
  allPreloadStarted = true;

  // Prioritize common wild encounter arenas first, then specialized arenas
  const ordered = [
    BATTLE_BG_URLS.meadow,
    BATTLE_BG_URLS.water,
    BATTLE_BG_URLS.arena,
    BATTLE_BG_URLS.horde,
    BATTLE_BG_URLS.boss,
  ];

  for (const url of ordered) {
    void preloadBattleBackground(url);
  }
}
