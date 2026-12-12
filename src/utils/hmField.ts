import type { Item, PokemonInstance } from '../types/game';

/**
 * Acesso de campo (overworld) às HMs, no padrão canônico:
 * é preciso TER o disco HM na mochila E um Pokémon vivo da equipe
 * que saiba o golpe correspondente.
 *
 * O badge continua sendo o gate de obtenção do disco (ver App.tsx),
 * aqui só resolvemos se o efeito de campo está de fato disponível.
 */
export interface HmFieldAccess {
  /** HM01 · Corta arbustos/árvores pequenos bloqueando o caminho. */
  cut: boolean;
  /** HM06 · Quebra pedras frágeis bloqueando o caminho. */
  rockSmash: boolean;
  /** HM04 · Empurra pedras-bloco (Strength). */
  strength: boolean;
  /** HM03 · Anda sobre a água. */
  surf: boolean;
  /** HM05 · Ilumina cavernas escuras. */
  flash: boolean;
  /** HM07 · Sobe cachoeiras. */
  waterfall: boolean;
  /** HM02 · Voo entre cidades visitadas. */
  fly: boolean;
  /** HM08 · Mergulha em spots de água profunda rumo a zonas subaquáticas. */
  dive: boolean;
}

/** Spots de mergulho (superfície -> subaquático), por zona. */
export const DIVE_SPOTS: Record<string, { x: number; y: number; targetZoneId: string; targetX: number; targetY: number; label: string }[]> = {
  hoenn_route124: [{ x: 9, y: 9, targetZoneId: 'hoenn_route124_underwater', targetX: 15, targetY: 3, label: 'Mergulhar · Rota 124 Subaquática' }],
  hoenn_route125: [{ x: 9, y: 9, targetZoneId: 'hoenn_route125_underwater', targetX: 15, targetY: 3, label: 'Mergulhar · Rota 125 Subaquática' }],
};

const partyKnowsMove = (party: PokemonInstance[] | undefined, moveId: string): boolean => {
  if (!party || party.length === 0) return false;
  return party.some(
    (pk) => pk.stats.hp > 0 && (pk.moves || []).some((m) => m && m.id === moveId)
  );
};

const hasDisc = (inventory: Item[] | undefined, itemId: string): boolean => {
  if (!inventory) return false;
  return (inventory.find((i) => i.id === itemId)?.count || 0) > 0;
};

export function resolveHmFieldAccess(
  inventory: Item[] | undefined,
  party: PokemonInstance[] | undefined
): HmFieldAccess {
  const knows = (moveId: string) => partyKnowsMove(party, moveId);
  const disc = (itemId: string) => hasDisc(inventory, itemId);

  return {
    cut: disc('hm01') && knows('cut'),
    rockSmash: disc('hm06') && knows('rocksmash'),
    strength: disc('hm04') && knows('strength'),
    surf: disc('hm03') && knows('surf'),
    flash: disc('hm05') && knows('flash'),
    waterfall: disc('hm07') && knows('waterfall'),
    fly: disc('hm02') && knows('fly'),
    dive: disc('hm08') && knows('dive'),
  };
}

/**
 * Combina o acesso canônico (disco + golpe) com o fallback legado por
 * insígnias, usado nas versões antigas do save. Mantém compatibilidade
 * com quem já tinha Surf/Bike liberados por badge.
 */
export function resolveHmFieldAccessWithLegacy(
  inventory: Item[] | undefined,
  party: PokemonInstance[] | undefined,
  badges: string[]
): HmFieldAccess {
  const strict = resolveHmFieldAccess(inventory, party);
  const badgeCount = badges.length;
  const has = (id: string) => badges.includes(id);

  return {
    cut: strict.cut || badgeCount >= 2,
    rockSmash: strict.rockSmash || badgeCount >= 6,
    strength: strict.strength || badgeCount >= 5,
    surf: strict.surf || has('cascade') || badgeCount >= 2,
    flash: strict.flash || badgeCount >= 1,
    waterfall: strict.waterfall || badgeCount >= 7,
    fly: strict.fly || badgeCount >= 3,
    dive: strict.dive || badgeCount >= 8,
  };
}
