import React, { useId, useState } from 'react';
import { getItemSpriteUrl } from '../utils/sprites';
import { TM_HM_BY_ITEM_ID } from '../data/pokemonData';
import { TYPE_COLORS } from '../data/typeChart';
import { MEGA_STONE_IDS, megaStoneColors } from '../data/megaStones';

interface ItemIconProps {
  itemId: string;
  className?: string;
}

const BERRY_STYLES: Record<
  string,
  { main: string; hi: string; shade: string; leaf: string; shape: 'round' | 'pear' | 'twin' | 'spiky' | 'peach' | 'cluster' | 'pepper' | 'star' }
> = {
  oranberry: { main: '#2563eb', hi: '#60a5fa', shade: '#1e3a8a', leaf: '#22c55e', shape: 'round' },
  sitrusberry: { main: '#eab308', hi: '#fef08a', shade: '#a16207', leaf: '#4ade80', shape: 'pear' },
  cheriberry: { main: '#dc2626', hi: '#fca5a5', shade: '#7f1d1d', leaf: '#22c55e', shape: 'twin' },
  chestoberry: { main: '#7e22ce', hi: '#c084fc', shade: '#4c1d95', leaf: '#16a34a', shape: 'spiky' },
  pechaberry: { main: '#ec4899', hi: '#fbcfe8', shade: '#9d174d', leaf: '#4ade80', shape: 'peach' },
  rawstberry: { main: '#10b981', hi: '#6ee7b7', shade: '#065f46', leaf: '#84cc16', shape: 'pear' },
  aspearberry: { main: '#facc15', hi: '#fef9c3', shade: '#b45309', leaf: '#15803d', shape: 'pear' },
  lumberry: { main: '#16a34a', hi: '#86efac', shade: '#14532d', leaf: '#a3e635', shape: 'cluster' },
  leppaberry: { main: '#e11d48', hi: '#fda4af', shade: '#881337', leaf: '#22c55e', shape: 'round' },
  pomegberry: { main: '#ef4444', hi: '#fca5a5', shade: '#991b1b', leaf: '#16a34a', shape: 'round' },
  kelpsyberry: { main: '#0284c7', hi: '#7dd3fc', shade: '#075985', leaf: '#34d399', shape: 'cluster' },
  qualotberry: { main: '#f97316', hi: '#fdba74', shade: '#9a3412', leaf: '#22c55e', shape: 'pear' },
  hondewberry: { main: '#84cc16', hi: '#d9f99d', shade: '#3f6212', leaf: '#15803d', shape: 'round' },
  grepaberry: { main: '#f59e0b', hi: '#fde68a', shade: '#92400e', leaf: '#22c55e', shape: 'cluster' },
  tamatoberry: { main: '#dc2626', hi: '#fb923c', shade: '#7f1d1d', leaf: '#16a34a', shape: 'pepper' },
  occaberry: { main: '#ea580c', hi: '#fdba74', shade: '#7c2d12', leaf: '#fbbf24', shape: 'spiky' },
  passhoberry: { main: '#0ea5e9', hi: '#bae6fd', shade: '#0369a1', leaf: '#38bdf8', shape: 'round' },
  rindoberry: { main: '#22c55e', hi: '#bbf7d0', shade: '#14532d', leaf: '#10b981', shape: 'cluster' },
  wacanberry: { main: '#facc15', hi: '#fef08a', shade: '#a16207', leaf: '#38bdf8', shape: 'spiky' },
  yacheberry: { main: '#38bdf8', hi: '#e0f2fe', shade: '#0369a1', leaf: '#a5f3fc', shape: 'pear' },
  habanberry: { main: '#be123c', hi: '#fda4af', shade: '#4c0519', leaf: '#f59e0b', shape: 'pepper' },
  starfberry: { main: '#14b8a6', hi: '#99f6e4', shade: '#115e59', leaf: '#fde047', shape: 'star' },
  enigmaberry: { main: '#312e81', hi: '#a78bfa', shade: '#0f172a', leaf: '#38bdf8', shape: 'round' },
};

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  const [spriteFailed, setSpriteFailed] = useState(false);
  const id = (itemId || '').toLowerCase();

  // Sprite oficial do jogo (o mesmo do Showdown) primeiro; SVG atual como fallback
  const spriteUrl = spriteFailed ? null : getItemSpriteUrl(itemId);
  if (spriteUrl) {
    return <img src={spriteUrl} alt="" className={`${className} object-contain`} loading="lazy" onError={() => setSpriteFailed(true)} />;
  }

  // === POKÉ BALLS ===
  if (id === 'pokeball' || id === 'greatball' || id === 'ultraball' || id === 'masterball') {
    const isMaster = id === 'masterball';
    const isUltra = id === 'ultraball';
    const isGreat = id === 'greatball';
    const topBase = isMaster ? '#7e22ce' : isUltra ? '#1e293b' : isGreat ? '#2563eb' : '#ef4444';
    const topDark = isMaster ? '#4c1d95' : isUltra ? '#090d16' : isGreat ? '#1d4ed8' : '#b91c1c';

    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`ball-top-${uid}`} cx="36%" cy="28%" r="68%">
            <stop offset="0%" stopColor={isUltra ? '#475569' : isMaster ? '#a855f7' : isGreat ? '#60a5fa' : '#f87171'} />
            <stop offset="55%" stopColor={topBase} />
            <stop offset="100%" stopColor={topDark} />
          </radialGradient>
          <radialGradient id={`ball-bot-${uid}`} cx="42%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="58" rx="18" ry="4" fill="rgba(0,0,0,0.38)" />
        <circle cx="32" cy="32" r="26" fill={`url(#ball-bot-${uid})`} stroke="#0f172a" strokeWidth="2.5" />
        <path d="M 6.2 30.5 A 25.8 25.8 0 0 1 57.8 30.5 Z" fill={`url(#ball-top-${uid})`} />

        {isGreat && (
          <>
            <path d="M 11 19 L 22 25 L 18 28 L 8 23 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
            <path d="M 53 19 L 42 25 L 46 28 L 56 23 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
          </>
        )}
        {isUltra && (
          <>
            <path d="M 16 11 L 23 11 L 23 24 L 41 24 L 41 11 L 48 11 L 48 29 L 16 29 Z" fill="#facc15" opacity="0.92" />
            <rect x="23" y="8" width="18" height="16" rx="2" fill={`url(#ball-top-${uid})`} />
          </>
        )}
        {isMaster && (
          <>
            <ellipse cx="17" cy="18" rx="5.5" ry="3.8" transform="rotate(-24 17 18)" fill="#f472b6" stroke="#be185d" strokeWidth="1" />
            <ellipse cx="47" cy="18" rx="5.5" ry="3.8" transform="rotate(24 47 18)" fill="#f472b6" stroke="#be185d" strokeWidth="1" />
            <path d="M 25 22 L 25 13 L 28.5 13 L 32 18 L 35.5 13 L 39 13 L 39 22 L 36.2 22 L 36.2 17 L 32 22 L 27.8 17 L 27.8 22 Z" fill="#f8fafc" />
          </>
        )}

        {/* Center Equatorial Band */}
        <path d="M 6 29.5 Q 32 32.5 58 29.5 L 58 34.5 Q 32 37.5 6 34.5 Z" fill="#0f172a" />
        {/* Center Button */}
        <circle cx="32" cy="33" r="9.5" fill="#0f172a" />
        <circle cx="32" cy="33" r="6.8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        <circle cx="32" cy="33" r="3.6" fill={isMaster ? '#c084fc' : isUltra ? '#fde047' : '#38bdf8'} opacity="0.85" />
        {/* Specular Gloss */}
        <ellipse cx="22" cy="17" rx="7" ry="3.2" transform="rotate(-28 22 17)" fill="rgba(255,255,255,0.42)" />
      </svg>
    );
  }

  // === POTIONS & FULL RESTORE ===
  if (id === 'potion' || id === 'superpotion' || id === 'hyperpotion' || id === 'fullrestore') {
    const palette =
      id === 'fullrestore'
        ? { cap: '#16a34a', body: '#eab308', liquid: '#38bdf8', accent: '#fef08a' }
        : id === 'hyperpotion'
        ? { cap: '#db2777', body: '#f472b6', liquid: '#fdf2f8', accent: '#f9a8d4' }
        : id === 'superpotion'
        ? { cap: '#dc2626', body: '#2563eb', liquid: '#60a5fa', accent: '#93c5fd' }
        : { cap: '#0284c7', body: '#7c3aed', liquid: '#c4b5fd', accent: '#ddd6fe' };

    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(0,0,0,0.35)" />
        {/* Trigger Nozzle */}
        <path d="M 22 10 L 40 10 L 44 15 L 36 16 L 36 22 L 26 22 L 26 16 L 19 14 Z" fill={palette.cap} stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        <rect x="16" y="10" width="6" height="5" rx="1.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
        {/* Flask Neck & Body */}
        <path
          d="M 25 22 L 37 22 L 45 31 L 45 50 C 45 53.5 42 56 38 56 L 24 56 C 20 56 17 53.5 17 50 L 17 31 Z"
          fill={palette.body}
          stroke="#0f172a"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Inner Liquid Window */}
        <path
          d="M 21 34 L 41 34 L 41 49 C 41 51 39.5 52 37.5 52 L 24.5 52 C 22.5 52 21 51 21 49 Z"
          fill={palette.liquid}
          opacity="0.88"
        />
        {/* Medical Cross / Full Restore Emblem */}
        {id === 'fullrestore' ? (
          <path d="M 31 37 L 33.5 41 L 38 41.5 L 34.5 44.5 L 35.5 49 L 31 46.5 L 26.5 49 L 27.5 44.5 L 24 41.5 L 28.5 41 Z" fill="#16a34a" />
        ) : (
          <path d="M 29.5 38 H 32.5 V 41.5 H 36 V 44.5 H 32.5 V 48 H 29.5 V 44.5 H 26 V 41.5 H 29.5 Z" fill="#0f172a" opacity="0.55" />
        )}
        <rect x="22" y="29" width="3" height="19" rx="1.5" fill="rgba(255,255,255,0.4)" />
      </svg>
    );
  }

  // === VITAMINS & RARE CANDY ===
  const vitaminIcon =
    id === 'protein'
      ? { col: '#ef4444', label: 'ATK' }
      : id === 'calcium'
      ? { col: '#a855f7', label: 'SPA' }
      : id === 'carbos'
      ? { col: '#06b6d4', label: 'SPE' }
      : id === 'iron'
      ? { col: '#f59e0b', label: 'DEF' }
      : id === 'zinc'
      ? { col: '#84cc16', label: 'SPD' }
      : id === 'hpup'
      ? { col: '#f43f5e', label: 'HP' }
      : null;
  if (vitaminIcon) {
    const col = vitaminIcon.col;
    const label = vitaminIcon.label;
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <rect x="23" y="9" width="18" height="8" rx="2.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
        <rect x="18" y="18" width="28" height="37" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
        <rect x="19" y="25" width="26" height="20" fill={col} />
        <text x="32" y="38.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900" fontFamily="monospace">
          {label}
        </text>
        <rect x="22" y="20" width="3.5" height="32" rx="1.5" fill="rgba(255,255,255,0.45)" />
      </svg>
    );
  }

  if (id === 'rarecandy') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="rgba(0,0,0,0.32)" />
        {/* Candy Wrapper Tails */}
        <path d="M 10 20 L 22 28 L 19 36 L 7 32 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M 54 44 L 42 36 L 45 28 L 57 32 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        {/* Core Sphere */}
        <circle cx="32" cy="32" r="15" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="11" fill="#e0f2fe" opacity="0.35" />
        <polygon points="32,22 35,29 42,29 36.5,33.5 38.5,40.5 32,36 25.5,40.5 27.5,33.5 22,29 29,29" fill="#fde047" stroke="#0369a1" strokeWidth="1.2" />
      </svg>
    );
  }

  // === EVOLUTION STONES ===
  if (
    id === 'firestone' ||
    id === 'waterstone' ||
    id === 'thunderstone' ||
    id === 'leafstone' ||
    id === 'moonstone'
  ) {
    const stone =
      id === 'firestone'
        ? { outer: '#f97316', inner: '#fde047', core: '#dc2626' }
        : id === 'waterstone'
        ? { outer: '#0284c7', inner: '#bae6fd', core: '#2563eb' }
        : id === 'thunderstone'
        ? { outer: '#16a34a', inner: '#fef08a', core: '#eab308' }
        : id === 'leafstone'
        ? { outer: '#15803d', inner: '#bbf7d0', core: '#65a30d' }
        : { outer: '#475569', inner: '#e0f2fe', core: '#a855f7' };

    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <polygon
          points="32,7 51,18 54,39 39,55 21,54 10,36 15,16"
          fill={stone.outer}
          stroke="#0f172a"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon points="32,12 46,21 47,36 37,48 23,47 16,35 19,20" fill={stone.inner} opacity="0.35" />
        {id === 'firestone' && (
          <path d="M 32 17 C 38 25 41 31 38 38 C 36 42 32 45 28 42 C 23 39 24 31 28 27 C 28 31 31 31 32 17 Z" fill={stone.core} stroke="#fef08a" strokeWidth="1.2" />
        )}
        {id === 'waterstone' && (
          <path d="M 32 18 C 39 28 42 33 40 39 C 38 44 35 46 32 46 C 29 46 26 44 24 39 C 22 33 25 28 32 18 Z" fill={stone.core} stroke="#e0f2fe" strokeWidth="1.4" />
        )}
        {id === 'thunderstone' && (
          <polygon points="35,16 23,33 32,33 28,48 41,29 32,29" fill={stone.core} stroke="#fef9c3" strokeWidth="1.2" />
        )}
        {id === 'leafstone' && (
          <path d="M 41 19 C 31 20 22 28 22 39 C 32 40 42 31 41 19 Z M 21 42 L 35 26" fill={stone.core} stroke="#ecfccb" strokeWidth="1.6" strokeLinecap="round" />
        )}
        {id === 'moonstone' && (
          <path d="M 37 19 C 28 20 23 28 25 37 C 27 44 35 47 41 44 C 34 43 31 37 32 30 C 33 24 36 21 37 19 Z" fill="#fef08a" stroke="#e9d5ff" strokeWidth="1.2" />
        )}
      </svg>
    );
  }

  // === KEY RELICS & RARE ITEMS ===
  if (id === 'megabracelet') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="17" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <circle cx="32" cy="34" r="20" stroke="#1e293b" strokeWidth="9" />
        <circle cx="32" cy="34" r="20" stroke="#64748b" strokeWidth="4" strokeDasharray="18 8" />
        <circle cx="32" cy="14" r="9.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="32" cy="14" r="6.5" fill="url(#key-grad)" />
        <defs>
          <radialGradient id="key-grad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#ec4899" />
          </radialGradient>
        </defs>
        <path d="M 28 14 Q 32 10 36 14 Q 32 18 28 14 Z" fill="#ffffff" opacity="0.85" />
      </svg>
    );
  }

  if (id === 'megastone') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`ms-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="55%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#3b0764" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <circle cx="32" cy="32" r="22" fill={`url(#ms-${uid})`} stroke="#0f172a" strokeWidth="2.2" />
        <path d="M 18 27 Q 32 19 46 27 Q 37 39 18 27 Z" fill="#38bdf8" opacity="0.7" />
        <path d="M 20 39 Q 32 46 45 36 Q 35 31 20 39 Z" fill="#f472b6" opacity="0.7" />
        <ellipse cx="23" cy="19" rx="6" ry="3" transform="rotate(-30 23 19)" fill="rgba(255,255,255,0.55)" />
      </svg>
    );
  }

  // === MEGA STONES ESPECÍFICAS (34 pedras — cor por tipo do Pokémon) ===
  if (MEGA_STONE_IDS.has(id)) {
    const c = megaStoneColors(id);
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`mstone-${uid}`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={c.light} />
            <stop offset="50%" stopColor={c.main} />
            <stop offset="100%" stopColor={c.dark} />
          </radialGradient>
          <radialGradient id={`mglow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={c.main} stopOpacity="0.35" />
            <stop offset="100%" stopColor={c.main} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Glow halo */}
        <circle cx="32" cy="32" r="30" fill={`url(#mglow-${uid})`} />
        {/* Shadow */}
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.35)" />
        {/* Main gem body — octagonal cut */}
        <polygon
          points="32,6 50,16 56,34 44,52 20,52 8,34 14,16"
          fill={`url(#mstone-${uid})`}
          stroke="#0f172a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Inner facets */}
        <polygon points="32,12 46,20 50,34 40,46 24,46 14,34 18,20" fill={c.light} opacity="0.25" />
        {/* Top facet highlight */}
        <polygon points="32,6 50,16 46,20 32,12 18,20 14,16" fill={c.light} opacity="0.5" />
        {/* Center sparkle */}
        <polygon points="32,20 36,28 44,30 38,35 39,43 32,39 25,43 26,35 20,30 28,28" fill="#ffffff" opacity="0.35" />
        {/* Specular gloss */}
        <ellipse cx="24" cy="18" rx="6" ry="3" transform="rotate(-30 24 18)" fill="rgba(255,255,255,0.6)" />
        {/* Small type-colored gem at center */}
        <circle cx="32" cy="32" r="7" fill={c.main} stroke={c.dark} strokeWidth="1.5" />
        <circle cx="30" cy="30" r="2.5" fill={c.light} opacity="0.7" />
      </svg>
    );
  }

  if (id === 'zcrystal') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="58" rx="15" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <polygon points="32,7 51,19 51,43 32,56 13,43 13,19" fill="#eab308" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="32,12 46,21 46,41 32,51 18,41 18,21" fill="#fde047" />
        <path d="M 23 24 H 41 L 25 39 H 41" stroke="#92400e" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'abilitypatch') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <rect x="14" y="13" width="36" height="38" rx="12" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.2" />
        <rect x="19" y="18" width="26" height="28" rx="8" fill="#1e293b" />
        <path d="M 25 22 C 35 26 29 38 39 42 M 39 22 C 29 26 35 38 25 42" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="25" y1="26" x2="39" y2="26" stroke="#fde047" strokeWidth="2" />
        <line x1="25" y1="38" x2="39" y2="38" stroke="#fde047" strokeWidth="2" />
      </svg>
    );
  }

  if (id === 'bottlecap') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="17" ry="4" fill="rgba(0,0,0,0.35)" />
        <circle cx="32" cy="31" r="22" fill="#d97706" stroke="#0f172a" strokeWidth="2.2" strokeDasharray="5 2.2" />
        <circle cx="32" cy="31" r="18" fill="#facc15" stroke="#92400e" strokeWidth="1.8" />
        <circle cx="32" cy="31" r="12" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
        <path d="M 24 27 L 28 33 L 32 25 L 36 33 L 40 27 L 38 36 H 26 Z" fill="#b45309" />
      </svg>
    );
  }

  if (id === 'starpiece') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <polygon points="32,8 39,23 55,25 43,36 46,53 32,44 18,53 21,36 9,25 25,23" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="32,14 37,25 48,26 40,34 42,46 32,40 22,46 24,34 16,26 27,25" fill="#fda4af" opacity="0.65" />
      </svg>
    );
  }

  // === CHARMS & LUCKY EGG ===
  if (id === 'shinycharm' || id === 'huntercharm' || id === 'rarecharm' || id === 'greedcharm' || id === 'catchingcharm' || id === 'luckyegg') {
    if (id === 'luckyegg') {
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(0,0,0,0.35)" />
          <path d="M 32 8 C 44 8 51 25 51 39 C 51 50 43 56 32 56 C 21 56 13 50 13 39 C 13 25 20 8 32 8 Z" fill="#fef3c7" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M 15 39 C 24 34 40 44 49 38 C 49 48 41 54 32 54 C 23 54 15 48 15 39 Z" fill="#fda4af" opacity="0.7" />
          <ellipse cx="25" cy="22" rx="4" ry="7" transform="rotate(-15 25 22)" fill="#ffffff" opacity="0.65" />
        </svg>
      );
    }
    const charmColor =
      id === 'shinycharm'
        ? '#f43f5e'
        : id === 'huntercharm'
        ? '#8b5cf6'
        : id === 'rarecharm'
        ? '#10b981'
        : id === 'greedcharm'
        ? '#f59e0b'
        : '#3b82f6';
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <path d="M 24 10 Q 32 5 40 10 L 38 17 H 26 Z" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
        <circle cx="32" cy="34" r="18" fill={charmColor} stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="32" cy="34" r="12.5" fill="#0f172a" opacity="0.25" />
        <polygon points="32,21 41,34 32,47 23,34" fill="#fef08a" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M 24 51 L 21 58 M 32 52 L 32 59 M 40 51 L 43 58" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // === KEY TOOLS & FORGE ITEMS ===
  if (id === 'oldrod' || id === 'goodrod' || id === 'superrod' || id === 'supremerod') {
    const rodColor =
      id === 'supremerod' ? '#a855f7' : id === 'superrod' ? '#e11d48' : id === 'goodrod' ? '#2563eb' : '#b45309';
    const bobberColor =
      id === 'supremerod' ? '#facc15' : id === 'superrod' ? '#f59e0b' : id === 'goodrod' ? '#38bdf8' : '#ef4444';
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <path d="M 12 52 L 46 13" stroke={rodColor} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M 10 54 L 20 43" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <circle cx="24" cy="40" r="5" fill={id === 'supremerod' ? '#facc15' : '#94a3b8'} stroke="#0f172a" strokeWidth="1.8" />
        <path d="M 46 13 Q 53 16 50 34" stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="2 2" />
        <circle cx="50" cy="37" r="4.5" fill={bobberColor} stroke="#0f172a" strokeWidth="1.5" />
        <path d="M 46 37 H 54" stroke="#f8fafc" strokeWidth="2" />
        <path d="M 50 42 C 50 48 45 49 45 45" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
        {id === 'supremerod' && (
          <text x="50" y="21" textAnchor="middle" fill="#facc15" fontSize="11" fontWeight="900">M</text>
        )}
      </svg>
    );
  }

  if (id === 'pickaxe' || id === 'steelpickaxe' || id === 'platinumpickaxe' || id === 'masterpickaxe') {
    const shaft =
      id === 'masterpickaxe' ? '#7e22ce' : id === 'platinumpickaxe' ? '#4c1d95' : id === 'steelpickaxe' ? '#7c2d12' : '#92400e';
    const head =
      id === 'masterpickaxe' ? '#facc15' : id === 'platinumpickaxe' ? '#c4b5fd' : id === 'steelpickaxe' ? '#cbd5e1' : '#38bdf8';
    const hi =
      id === 'masterpickaxe' ? '#fef9c3' : id === 'platinumpickaxe' ? '#f5f3ff' : id === 'steelpickaxe' ? '#f8fafc' : '#e0f2fe';
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <line x1="14" y1="52" x2="44" y2="22" stroke={shaft} strokeWidth="5" strokeLinecap="round" />
        <path d="M 22 14 Q 39 14 52 36 L 45 40 Q 37 25 19 21 Z" fill={head} stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="36,16 44,18 48,27 41,25" fill={hi} opacity="0.85" />
      </svg>
    );
  }

  if (id === 'metalcoat') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <path d="M 18 14 L 46 14 L 52 32 L 42 52 L 22 52 L 12 32 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M 22 19 L 42 19 L 46 32 L 38 47 L 26 47 L 18 32 Z" fill="#cbd5e1" />
        <path d="M 25 26 L 39 26 L 35 40 L 29 40 Z" fill="#334155" />
        <line x1="20" y1="22" x2="31" y2="33" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }

  if (
    id === 'copperore' ||
    id === 'ironore' ||
    id === 'crystalore' ||
    id === 'platinumore' ||
    id === 'mythrilore' ||
    id === 'goldenore' ||
    id === 'diamondore'
  ) {
    if (id === 'diamondore') {
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="rgba(103, 232, 249, 0.24)" />
          <polygon points="20,14 44,14 54,27 32,53 10,27" fill="#06b6d4" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="20,14 44,14 39,27 25,27" fill="#ecfeff" />
          <polygon points="10,27 25,27 32,53" fill="#22d3ee" />
          <polygon points="54,27 39,27 32,53" fill="#0891b2" />
          <polygon points="25,27 39,27 32,53" fill="#a5f3fc" />
          <polygon points="20,14 25,27 10,27" fill="#cffafe" />
          <polygon points="44,14 54,27 39,27" fill="#67e8f9" />
          <circle cx="24" cy="20" r="2.6" fill="#ffffff" />
        </svg>
      );
    }
    const orePalette: Record<string, { main: string; light: string; shade: string }> = {
      copperore: { main: '#f59e0b', light: '#fde68a', shade: '#92400e' },
      ironore: { main: '#94a3b8', light: '#f1f5f9', shade: '#475569' },
      crystalore: { main: '#38bdf8', light: '#e0f2fe', shade: '#0369a1' },
      platinumore: { main: '#a78bfa', light: '#ede9fe', shade: '#4f46e5' },
      mythrilore: { main: '#f472b6', light: '#fce7f3', shade: '#9d174d' },
      goldenore: { main: '#facc15', light: '#fef9c3', shade: '#b45309' },
    };
    const p = orePalette[id];
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        {id === 'goldenore' && <circle cx="32" cy="32" r="26" fill="rgba(250, 204, 21, 0.22)" />}
        <polygon points="32,10 50,22 47,46 32,54 15,45 14,23" fill={p.shade} stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="32,10 50,22 34,33 14,23" fill={p.light} />
        <polygon points="14,23 34,33 32,54 15,45" fill={p.main} />
        <polygon points="50,22 47,46 32,54 34,33" fill={p.shade} />
        <circle cx="25" cy="21" r="2.8" fill="#ffffff" opacity="0.85" />
      </svg>
    );
  }

  if (id === 'bicycle') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="17" cy="44" r="10.5" stroke="#0f172a" strokeWidth="4" fill="#1e293b" />
        <circle cx="17" cy="44" r="6.5" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="47" cy="44" r="10.5" stroke="#0f172a" strokeWidth="4" fill="#1e293b" />
        <circle cx="47" cy="44" r="6.5" stroke="#94a3b8" strokeWidth="1.5" />
        <path d="M 17 44 L 30 44 L 40 27 L 26 27 Z" stroke="#ef4444" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M 26 27 L 23 21 H 18 M 40 27 L 47 44 M 40 27 L 43 19 H 49" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'surfboard') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <g transform="rotate(-32 32 32)">
          <ellipse cx="32" cy="32" rx="12" ry="26" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="32" y1="8" x2="32" y2="56" stroke="#f8fafc" strokeWidth="4" />
          <path d="M 23 26 H 41 M 22 36 H 42" stroke="#fde047" strokeWidth="3" />
        </g>
      </svg>
    );
  }

  // === TMs & HMs (OPTICAL MOVE DISCS) ===
  const tmHmEntry = TM_HM_BY_ITEM_ID[id];
  if (tmHmEntry) {
    const typeColor = TYPE_COLORS[tmHmEntry.move.type] || '#38bdf8';
    const isHm = tmHmEntry.isHm;
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`disc-${uid}`} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="28%" stopColor={typeColor} />
            <stop offset="82%" stopColor={typeColor} stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="57" rx="18" ry="3.5" fill="rgba(0,0,0,0.35)" />
        <circle
          cx="32"
          cy="31"
          r="24"
          fill={`url(#disc-${uid})`}
          stroke={isHm ? '#fde047' : '#0f172a'}
          strokeWidth={isHm ? '2.6' : '2.2'}
        />
        <circle cx="32" cy="31" r="19" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeDasharray="10 6" />
        <path d="M 16 17 L 26 26 M 38 36 L 48 45" stroke="rgba(255,255,255,0.38)" strokeWidth="4" strokeLinecap="round" />
        {/* Center Spindle Hub */}
        <circle cx="32" cy="31" r="9.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="32" cy="31" r="4.2" fill="#0f172a" />
        {/* HM / TM Tag */}
        <rect
          x="18"
          y="42"
          width="28"
          height="13"
          rx="4"
          fill={isHm ? '#f59e0b' : '#0f172a'}
          stroke={isHm ? '#fef08a' : '#94a3b8'}
          strokeWidth="1.4"
        />
        <text
          x="32"
          y="51.2"
          textAnchor="middle"
          fill={isHm ? '#0f172a' : '#f8fafc'}
          fontSize="8.5"
          fontWeight="900"
          fontFamily="monospace"
        >
          {tmHmEntry.code}
        </text>
      </svg>
    );
  }

  // === BERRIES ===
  const berry = BERRY_STYLES[id];
  if (berry) {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`br-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={berry.hi} />
            <stop offset="55%" stopColor={berry.main} />
            <stop offset="100%" stopColor={berry.shade} />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.32)" />
        {/* Stem & Leaf */}
        <path d="M 32 19 Q 35 11 41 10" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M 31 18 C 23 9 14 14 19 21 C 23 24 29 22 31 18 Z" fill={berry.leaf} stroke="#0f172a" strokeWidth="1.6" />
        <path d="M 33 18 C 39 10 49 14 45 21 C 41 24 35 22 33 18 Z" fill={berry.leaf} stroke="#0f172a" strokeWidth="1.6" />

        {berry.shape === 'twin' ? (
          <>
            <circle cx="24" cy="39" r="12" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
            <circle cx="40" cy="39" r="12" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
          </>
        ) : berry.shape === 'pear' ? (
          <path d="M 32 19 C 38 19 41 27 45 35 C 48 44 43 54 32 54 C 21 54 16 44 19 35 C 23 27 26 19 32 19 Z" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
        ) : berry.shape === 'spiky' ? (
          <polygon points="32,17 41,23 49,25 46,35 51,44 40,51 32,55 24,51 13,44 18,35 15,25 23,23" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        ) : berry.shape === 'peach' ? (
          <path d="M 32 23 C 42 18 50 27 48 39 C 46 49 37 54 32 54 C 27 54 18 49 16 39 C 14 27 22 18 32 23 Z" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
        ) : berry.shape === 'cluster' ? (
          <>
            <circle cx="24" cy="32" r="9.5" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="1.8" />
            <circle cx="40" cy="32" r="9.5" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="1.8" />
            <circle cx="32" cy="43" r="11" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
          </>
        ) : berry.shape === 'pepper' ? (
          <path d="M 32 20 C 42 20 45 31 41 44 C 38 52 33 55 29 55 C 24 54 21 43 21 33 C 21 24 25 20 32 20 Z" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" />
        ) : berry.shape === 'star' ? (
          <polygon points="32,17 38,28 50,30 41,39 43,52 32,46 21,52 23,39 14,30 26,28" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        ) : (
          <circle cx="32" cy="37" r="17.5" fill={`url(#br-${uid})`} stroke="#0f172a" strokeWidth="2.1" />
        )}

        <ellipse cx="25" cy="31" rx="4.5" ry="2.5" transform="rotate(-25 25 31)" fill="rgba(255,255,255,0.45)" />
      </svg>
    );
  }

  if (id === 'powerherb') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <ellipse cx="32" cy="57" rx="15" ry="3.5" fill="rgba(0,0,0,0.32)" />
        <path d="M 32 52 Q 32 36 32 22" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
        <path d="M 31 35 C 18 33 11 23 14 14 C 24 13 31 22 31 35 Z" fill="#22c55e" stroke="#0f172a" strokeWidth="2" />
        <path d="M 33 31 C 45 28 52 18 49 10 C 39 10 33 19 33 31 Z" fill="#4ade80" stroke="#0f172a" strokeWidth="2" />
        <path d="M 32 24 C 26 14 30 6 37 7 C 40 13 37 21 32 24 Z" fill="#86efac" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="44" cy="40" r="5" fill="#fde047" opacity="0.85" />
      </svg>
    );
  }

  // Fallback Generic Relic Pouch
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="21" fill="#334155" stroke="#0f172a" strokeWidth="2.2" />
      <polygon points="32,16 44,32 32,48 20,32" fill="#38bdf8" />
    </svg>
  );
};
