import React, { useEffect, useState } from 'react';
import { PokemonSpecies, SpriteMode } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { TYPE_COLORS } from '../data/typeChart';
import { REGION_STORY_CHAPTERS, RegionalStarterOffer, RegionStoryChapter } from '../data/storyData';
import { getMovesForLevel } from '../utils/learnsets';
import { getPokemonFallbackUrl, getPokemonSpriteUrl } from '../utils/sprites';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { translateDataLine } from '../data/dialogueEn';
import { BookOpen, ChevronRight, Sparkles, X } from 'lucide-react';

interface CutsceneProps {
  chapter: RegionStoryChapter;
  onFinish: () => void;
}

const CHAPTER_TITLE_EN: Record<string, string> = {
  kanto: 'Chapter I — Awakening in Pallet Town',
  johto: "Chapter II — Johto's Golden Towers",
  hoenn: 'Chapter III — Seas and Volcanoes of Hoenn',
  sinnoh: 'Chapter IV — The Crystal Peaks of Sinnoh',
  unova: 'Chapter V — Dunes and Dragons of Unova',
  kalos: 'Chapter VI — The Light of Mega Evolution in Kalos',
  alola: 'Chapter VII — The Sunny Archipelago of Alola',
};

const CHAPTER_SUBTITLE_EN: Record<string, string> = {
  kanto: 'The Start of the Journey (Kanto · Gen 1)',
  johto: 'New Region Unlocked (Gen 2)',
  hoenn: 'New Region Unlocked (Gen 3)',
  sinnoh: 'New Region Unlocked (Gen 4)',
  unova: 'New Region Unlocked (Gen 5)',
  kalos: 'New Region Unlocked (Gen 6)',
  alola: 'The Final Stretch of the 7 Regions (Gen 7)',
};

const BADGE_EN: Record<string, string> = {
  'Lore do Mundo': 'World Lore',
  'Perigo na Grama Alta': 'Danger in Tall Grass',
  'Maestria do Treinador': 'Trainer Mastery',
  'Rivalidade': 'Rivalry',
  'História': 'Story',
  'Conquista': 'Achievement',
  'Presente Regional': 'Regional Gift',
};

function badgeEn(badge: string): string {
  return BADGE_EN[badge] ?? badge.replace(/^Pesquisador[ao]? de (.+)$/, '$1 Researcher');
}

function speakerEn(speaker: string): string {
  return speaker.replace('Prof. Carvalho', 'Professor Oak').replace(/^Prof\. /, 'Professor ');
}

export const StoryCutsceneModal: React.FC<CutsceneProps> = ({ chapter, onFinish }) => {
  const uiLang = useUiLanguage();
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = chapter.slides[slideIdx] || chapter.slides[0];
  const isLast = slideIdx >= chapter.slides.length - 1;

  useEffect(() => {
    setSlideIdx(0);
  }, [chapter.region]);

  const advance = () => {
    sound.playClick();
    if (isLast) {
      onFinish();
    } else {
      setSlideIdx((i) => i + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-slate-900 border-2 border-amber-400/70 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-500/20 via-red-600/15 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                {uiLang === 'en' ? CHAPTER_SUBTITLE_EN[chapter.region] ?? chapter.subtitle : chapter.subtitle}
              </div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                {uiLang === 'en' ? CHAPTER_TITLE_EN[chapter.region] ?? chapter.title : chapter.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onFinish();
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 cursor-pointer shrink-0"
          >
            {uiLang === 'en' ? 'Skip' : 'Pular'}
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-slate-950 font-display font-extrabold text-xs">
              {uiLang === 'en' ? speakerEn(slide.speaker) : slide.speaker}
            </span>
            {slide.badge && (
              <span className="text-[11px] font-mono text-sky-300">{uiLang === 'en' ? badgeEn(slide.badge) : slide.badge}</span>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed min-h-[84px]">
            {uiLang === 'en' ? translateDataLine(slide.text) : slide.text}
          </p>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-1.5">
              {chapter.slides.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={advance}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:brightness-110 text-white font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <span>{isLast ? (uiLang === 'en' ? 'Start Journey!' : 'Começar Jornada!') : (uiLang === 'en' ? 'Continue' : 'Continuar')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StarterPickerProps {
  offer: RegionalStarterOffer;
  spriteMode: SpriteMode;
  onSelectStarter: (species: PokemonSpecies) => void;
  onClose: () => void;
}

export const RegionalStarterModal: React.FC<StarterPickerProps> = ({
  offer,
  spriteMode,
  onSelectStarter,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const candidates = offer.starterIds
    .map((id) => POKEMON_SPECIES.find((s) => s.id === id))
    .filter((s): s is PokemonSpecies => Boolean(s));

  const [selectedId, setSelectedId] = useState<number>(candidates[0]?.id || 1);
  const selected = candidates.find((c) => c.id === selectedId) || candidates[0];
  const lv5Moves = selected ? getMovesForLevel(selected, 5) : [];

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm">
      <div className="bg-slate-900 border-2 border-amber-400/75 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-amber-300 uppercase tracking-wider">
              {offer.professorName} · {offer.subtitle}
            </div>
            <h2 className="font-display font-bold text-lg text-white">{offer.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label={uiLang === 'en' ? 'Close' : 'Fechar'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-5">
          <div
            className={`grid gap-3 ${
              candidates.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {candidates.map((sp) => {
              const active = sp.id === selected?.id;
              const sUrl = getPokemonSpriteUrl(sp.id, { mode: spriteMode, side: 'front' });
              const fbUrl = getPokemonFallbackUrl(sp.id);
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedId(sp.id);
                  }}
                  className={`rounded-xl border p-3.5 flex flex-col items-center gap-2 transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-amber-500/20 to-red-600/15 border-amber-400 ring-2 ring-amber-400/40 shadow-lg'
                      : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <span className="text-[10px] font-mono text-slate-400">
                    #{String(sp.id).padStart(3, '0')} · Nv. 5
                  </span>
                  <div className="w-20 h-20 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                    <img
                      src={sUrl}
                      alt={sp.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== fbUrl) e.currentTarget.src = fbUrl;
                      }}
                      className="w-16 h-16 object-contain"
                    />
                  </div>
                  <div className="font-display font-bold text-sm text-white">{sp.name}</div>
                  <div className="flex flex-wrap justify-center gap-1">
                    {sp.types.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: TYPE_COLORS[t!] }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="font-display font-bold text-sm text-white">
                    {selected.name} · {uiLang === 'en' ? 'Ability:' : 'Habilidade:'} {selected.ability}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  HP {selected.baseStats.hp} · ATK {selected.baseStats.atk} · SPA {selected.baseStats.spa} · SPE {selected.baseStats.spe}
                </span>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                  {uiLang === 'en' ? 'Authentic Starting Moves (Level 5):' : 'Golpes Iniciais Autênticos (Nível 5):'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {lv5Moves.map((mv) => (
                    <div
                      key={mv.id}
                      className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-bold text-slate-100 truncate">{mv.name}</span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                        style={{ backgroundColor: TYPE_COLORS[mv.type] }}
                      >
                        {mv.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playBadge();
                  onSelectStarter(selected);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-display font-black text-sm shadow-xl cursor-pointer transition"
              >
                {uiLang === 'en' ? 'Choose' : 'Escolher'} {selected.name} {uiLang === 'en' ? '(Lv. 5) for my Journey!' : '(Nv. 5) para minha Jornada!'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export function getRegionStoryChapter(region: keyof typeof REGION_STORY_CHAPTERS): RegionStoryChapter {
  return REGION_STORY_CHAPTERS[region];
}
