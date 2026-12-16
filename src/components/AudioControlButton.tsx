import React, { useEffect, useRef, useState } from 'react';
import { MUSIC_SCENE_LABELS, MUSIC_SCENE_LABELS_EN, sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { Music, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';

interface Props {
  placement?: 'up' | 'down';
  align?: 'left' | 'right';
  label?: string;
  className?: string;
}

export const AudioControlButton: React.FC<Props> = ({
  placement = 'down',
  align = 'right',
  label,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(() => sound.musicEnabled);
  const [sfxOn, setSfxOn] = useState(() => sound.enabled);
  const [musicVol, setMusicVol] = useState(() => sound.musicVolume);
  const [sfxVol, setSfxVol] = useState(() => sound.sfxVolume);
  const [scene, setScene] = useState(() => sound.getScene());
  const uiLang = useUiLanguage();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return sound.subscribe(() => {
      setMusicOn(sound.musicEnabled);
      setSfxOn(sound.enabled);
      setMusicVol(sound.musicVolume);
      setSfxVol(sound.sfxVolume);
      setScene(sound.getScene());
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const musicPct = musicOn ? Math.round(musicVol * 100) : 0;
  const sfxPct = sfxOn ? Math.round(sfxVol * 100) : 0;
  const allMuted = musicPct === 0 && sfxPct === 0;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          sound.unlock();
          sound.playClick();
          setOpen((v) => !v);
        }}
        title={uiLang === 'en' ? 'Volume Control (Music & Effects)' : 'Controle de Volume (Música e Efeitos)'}
        className={`min-w-11 min-h-11 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
          open
            ? 'bg-slate-800 border-sky-400/70 text-sky-200'
            : allMuted
            ? 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-rose-400'
            : 'bg-slate-900 hover:bg-slate-800 border-slate-700/70 text-slate-200'
        }`}
      >
        {allMuted ? (
          <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        {label && <span className="whitespace-nowrap">{label}</span>}
        <SlidersHorizontal className="w-3 h-3 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          className={`absolute z-50 w-64 bg-slate-900/95 backdrop-blur-md border border-slate-700/90 rounded-xl p-3.5 shadow-2xl flex flex-col gap-3 ${
            placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${align === 'left' ? 'left-0' : 'right-0'}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <span className="text-xs font-display font-bold text-white">{uiLang === 'en' ? 'Audio Control' : 'Controle de Áudio'}</span>
            <span className="text-[10px] text-sky-300 truncate">{uiLang === 'en' ? MUSIC_SCENE_LABELS_EN[scene] : MUSIC_SCENE_LABELS[scene]}</span>
          </div>

          {/* Music Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.setMusicEnabled(!musicOn);
                }}
                className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer font-semibold"
              >
                <Music className={`w-3.5 h-3.5 ${musicOn && musicVol > 0 ? 'text-sky-400' : 'text-slate-500'}`} />
                <span>{uiLang === 'en' ? 'Music' : 'Música'}</span>
              </button>
              <span className="font-mono text-slate-300 tabular-nums">{musicPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicPct}
              onChange={(e) => {
                sound.unlock();
                const pct = Number(e.target.value);
                if (pct <= 0) {
                  sound.setMusicVolume(0);
                  sound.setMusicEnabled(false);
                } else {
                  sound.setMusicVolume(pct / 100);
                }
              }}
              aria-label={uiLang === 'en' ? 'Music volume' : 'Volume da música'}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
          </div>

          {/* SFX Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.enabled = !sfxOn;
                }}
                className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer font-semibold"
              >
                {sfxOn && sfxVol > 0 ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{uiLang === 'en' ? 'Effects' : 'Efeitos'}</span>
              </button>
              <span className="font-mono text-slate-300 tabular-nums">{sfxPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sfxPct}
              onChange={(e) => {
                sound.unlock();
                const pct = Number(e.target.value);
                if (pct <= 0) {
                  sound.setSfxVolume(0);
                  sound.enabled = false;
                } else {
                  sound.setSfxVolume(pct / 100);
                }
              }}
              aria-label={uiLang === 'en' ? 'Sound effects volume' : 'Volume dos efeitos sonoros'}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
          </div>
        </div>
      )}
    </div>
  );
};
