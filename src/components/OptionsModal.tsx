import React, { useEffect, useState } from 'react';
import {
  BattleHotkeys,
  CHAT_LANGUAGES,
  ChatLanguageCode,
  formatKeyLabel,
  normalizeHotkey,
  OverworldHotkeys,
  resetGameSettings,
  updateGameSettings,
  useGameSettings,
} from '../utils/settings';
import { useTranslate } from '../utils/i18n';
import { sound } from '../utils/audio';
import {
  Keyboard,
  Music,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface Props {
  onClose: () => void;
}

type OptionsTab = 'controls' | 'audio' | 'gameplay';

type RebindTarget =
  | { group: 'battle'; key: keyof BattleHotkeys; label: string }
  | { group: 'overworld'; key: keyof OverworldHotkeys; label: string };

const BATTLE_HOTKEY_ROWS: { key: keyof BattleHotkeys; label: string; hint: string }[] = [
  { key: 'slot1', label: 'Opção 1 / Golpe 1', hint: 'Menu: Lutar · Golpes: Slot 1' },
  { key: 'slot2', label: 'Opção 2 / Golpe 2', hint: 'Menu: Pokémon · Golpes: Slot 2' },
  { key: 'slot3', label: 'Opção 3 / Golpe 3', hint: 'Menu: Mochila · Golpes: Slot 3' },
  { key: 'slot4', label: 'Opção 4 / Golpe 4', hint: 'Menu: Fugir · Golpes: Slot 4' },
  { key: 'back', label: 'Voltar / Cancelar', hint: 'Retorna do submenu para o menu principal' },
  { key: 'zMove', label: 'Ativar Z-Move', hint: 'Arma ou cancela o Poder Z em batalha' },
  { key: 'mega', label: 'Mega Evolução', hint: 'Dispara/arma Mega Evolução' },
];

const OVERWORLD_HOTKEY_ROWS: { key: keyof OverworldHotkeys; label: string; hint: string }[] = [
  { key: 'interact', label: 'Interagir / Ação', hint: 'Falar com NPCs, entrar e colher berries' },
  { key: 'bike', label: 'Bicicleta', hint: 'Montar/desmontar da Bicicleta' },
  { key: 'fish', label: 'Vara de Pescar', hint: 'Lançar vara na água à frente' },
  { key: 'map', label: 'Mapa Regional (Fly)', hint: 'Abrir mapa e viagem rápida' },
  { key: 'bag', label: 'Mochila / Inventário', hint: 'Abrir inventário e itens' },
  { key: 'pc', label: 'PC / Box', hint: 'Abrir armazenamento Pokémon' },
];

export const OptionsModal: React.FC<Props> = ({ onClose }) => {
  const settings = useGameSettings();
  const tr = useTranslate();
  const [tab, setTab] = useState<OptionsTab>('controls');
  const [rebinding, setRebinding] = useState<RebindTarget | null>(null);
  const [rebindNote, setRebindNote] = useState<string | null>(null);

  const [musicOn, setMusicOn] = useState(() => sound.musicEnabled);
  const [sfxOn, setSfxOn] = useState(() => sound.enabled);
  const [musicVol, setMusicVol] = useState(() => sound.musicVolume);
  const [sfxVol, setSfxVol] = useState(() => sound.sfxVolume);

  useEffect(() => {
    return sound.subscribe(() => {
      setMusicOn(sound.musicEnabled);
      setSfxOn(sound.enabled);
      setMusicVol(sound.musicVolume);
      setSfxVol(sound.sfxVolume);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rebinding) {
        e.preventDefault();
        e.stopPropagation();

        if (e.key === 'Escape') {
          setRebinding(null);
          setRebindNote('Alteração de tecla cancelada.');
          return;
        }

        const norm = normalizeHotkey(e.key);
        if (['shift', 'control', 'alt', 'meta', 'capslock'].includes(norm)) {
          setRebindNote('Escolha uma tecla principal (números, letras ou setas).');
          return;
        }

        if (rebinding.group === 'battle') {
          const targetKey = rebinding.key;
          const prevVal = settings.battleHotkeys[targetKey];
          const conflictEntry = (Object.keys(settings.battleHotkeys) as (keyof BattleHotkeys)[]).find(
            (k) => k !== targetKey && settings.battleHotkeys[k] === norm
          );
          updateGameSettings((prev) => {
            const nextBattle = { ...prev.battleHotkeys, [targetKey]: norm };
            if (conflictEntry) {
              nextBattle[conflictEntry] = prevVal;
            }
            return { ...prev, battleHotkeys: nextBattle };
          });
          sound.playClick();
          setRebindNote(
            conflictEntry
              ? `Tecla [${formatKeyLabel(norm)}] atribuída a "${rebinding.label}" (trocada com o atalho anterior).`
              : `Atalho "${rebinding.label}" atualizado para [${formatKeyLabel(norm)}].`
          );
          setRebinding(null);
          return;
        } else {
          const targetKey = rebinding.key;
          const prevVal = settings.overworldHotkeys[targetKey];
          const conflictEntry = (Object.keys(settings.overworldHotkeys) as (keyof OverworldHotkeys)[]).find(
            (k) => k !== targetKey && settings.overworldHotkeys[k] === norm
          );
          updateGameSettings((prev) => {
            const nextOw = { ...prev.overworldHotkeys, [targetKey]: norm };
            if (conflictEntry) {
              nextOw[conflictEntry] = prevVal;
            }
            return { ...prev, overworldHotkeys: nextOw };
          });
          sound.playClick();
          setRebindNote(
            conflictEntry
              ? `Tecla [${formatKeyLabel(norm)}] atribuída a "${rebinding.label}" (trocada com o atalho anterior).`
              : `Atalho "${rebinding.label}" atualizado para [${formatKeyLabel(norm)}].`
          );
          setRebinding(null);
          return;
        }
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        sound.playClick();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rebinding, settings, onClose]);

  const musicPct = musicOn ? Math.round(musicVol * 100) : 0;
  const sfxPct = sfxOn ? Math.round(sfxVol * 100) : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/90 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white leading-tight">Opções do Jogo</h2>
              <p className="text-xs text-slate-400">
                Personalize hotkeys de batalha, controles de exploração, áudio e exibição
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition"
            aria-label="Fechar Opções"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/50 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setRebinding(null);
              setTab('controls');
            }}
            className={`py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === 'controls'
                ? 'bg-slate-900 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Keyboard className="w-4 h-4" /> Controles & Hotkeys
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setRebinding(null);
              setTab('audio');
            }}
            className={`py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === 'audio'
                ? 'bg-slate-900 text-sky-300 border-b-2 border-sky-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Volume2 className="w-4 h-4" /> Áudio & Música
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setRebinding(null);
              setTab('gameplay');
            }}
            className={`py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === 'gameplay'
                ? 'bg-slate-900 text-emerald-300 border-b-2 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Swords className="w-4 h-4" /> Batalha & Visual
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {tab === 'controls' && (
            <>
              {rebinding ? (
                <div className="px-4 py-3 rounded-xl bg-amber-500/15 border border-amber-400 text-amber-200 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>
                    Pressione a nova tecla para <strong>{rebinding.label}</strong>...
                  </span>
                  <button
                    type="button"
                    onClick={() => setRebinding(null)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/40 text-[11px] font-bold cursor-pointer"
                  >
                    Cancelar [ESC]
                  </button>
                </div>
              ) : rebindNote ? (
                <div className="px-3.5 py-2 rounded-xl bg-slate-800/90 border border-slate-700 text-emerald-300 text-xs font-medium">
                  {rebindNote}
                </div>
              ) : null}

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div>
                    <h3 className="font-display font-bold text-sm text-white">Hotkeys de Batalha</h3>
                    <p className="text-[11px] text-slate-400">
                      Clique em uma tecla para alterar. No PvE, 1–4 alternam entre menu principal e golpes.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BATTLE_HOTKEY_ROWS.map((row) => {
                    const isListening =
                      rebinding?.group === 'battle' && rebinding.key === row.key;
                    const bound = settings.battleHotkeys[row.key];
                    return (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">{row.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">{row.hint}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setRebindNote(null);
                            setRebinding({ group: 'battle', key: row.key, label: row.label });
                          }}
                          className={`min-w-[58px] px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold border transition cursor-pointer shrink-0 ${
                            isListening
                              ? 'bg-amber-400 text-slate-950 border-white animate-pulse'
                              : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-600'
                          }`}
                        >
                          {isListening ? '...' : formatKeyLabel(bound)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-sm text-white mb-0.5">Hotkeys de Exploração</h3>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Movimento continua usando WASD ou Setas direcionais.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OVERWORLD_HOTKEY_ROWS.map((row) => {
                    const isListening =
                      rebinding?.group === 'overworld' && rebinding.key === row.key;
                    const bound = settings.overworldHotkeys[row.key];
                    return (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">{row.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">{row.hint}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setRebindNote(null);
                            setRebinding({ group: 'overworld', key: row.key, label: row.label });
                          }}
                          className={`min-w-[58px] px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold border transition cursor-pointer shrink-0 ${
                            isListening
                              ? 'bg-amber-400 text-slate-950 border-white animate-pulse'
                              : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-600'
                          }`}
                        >
                          {isListening ? '...' : formatKeyLabel(bound)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'audio' && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Music className={`w-5 h-5 ${musicOn && musicVol > 0 ? 'text-sky-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-sm font-bold text-white">Música de Fundo</div>
                      <div className="text-[11px] text-slate-400">Trilha sonora dinâmica de cidades, rotas e batalhas</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlock();
                      sound.setMusicEnabled(!musicOn);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                      musicOn
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {musicOn ? 'Ligada' : 'Mutada'}
                  </button>
                </div>
                <div className="flex items-center gap-3">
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
                    aria-label="Volume da música"
                    className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
                  />
                  <span className="w-11 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                    {musicPct}%
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {sfxOn && sfxVol > 0 ? (
                      <Volume2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-slate-500" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-white">Efeitos Sonoros (SFX)</div>
                      <div className="text-[11px] text-slate-400">Impactos de golpes, Poké Ball, captura, cura e cliques</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlock();
                      sound.enabled = !sfxOn;
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                      sfxOn
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {sfxOn ? 'Ligados' : 'Mutados'}
                  </button>
                </div>
                <div className="flex items-center gap-3">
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
                    aria-label="Volume dos efeitos sonoros"
                    className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                  />
                  <span className="w-11 text-right font-mono text-xs font-bold text-emerald-300 tabular-nums">
                    {sfxPct}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'gameplay' && (
            <div className="flex flex-col gap-3">
              {/* Battle Speed */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Velocidade das Animações de Batalha (PvE)</div>
                  <div className="text-[11px] text-slate-400">Acelera turnos, golpes e transições contra selvagens e treinadores</div>
                </div>
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, battleSpeed: 'normal' }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      settings.battleSpeed === 'normal'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, battleSpeed: 'fast' }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      settings.battleSpeed === 'fast'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Rápida (2x)
                  </button>
                </div>
              </div>

              {/* Sprite Mode */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Estilo Visual dos Pokémon</div>
                    <div className="text-[11px] text-slate-400">Alterne entre sprites 3D animados ou pixel-art 2D clássico</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, spriteMode: '3d_showdown' }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      settings.spriteMode === '3d_showdown'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    3D Animado
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, spriteMode: '2d' }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      settings.spriteMode === '2d'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    2D Clássico
                  </button>
                </div>
              </div>

              {/* Idioma da interface */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-xs font-bold text-white">{tr('options.uiLanguage')}</div>
                    <div className="text-[11px] text-slate-400">
                      {settings.uiLanguage === 'en' ? 'Menus and screens in English (battle narration stays in Portuguese for now)' : 'Menus e telas em português'}
                    </div>
                  </div>
                  <select
                    value={settings.uiLanguage}
                    onChange={(e) => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, uiLanguage: e.target.value as 'pt' | 'en' }));
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer focus:outline-none focus:border-sky-400"
                  >
                    <option value="pt">🇧🇷 Português</option>
                    <option value="en">🇺🇸 English</option>
                  </select>
                </div>
              </div>

              {/* Chat & Tradutor Automático */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-xs font-bold text-white">Idioma do Tradutor Automático no Chat</div>
                    <div className="text-[11px] text-slate-400">
                      Traduz mensagens de outros idiomas no Chat Global, Trocas, Ajuda e PvP automaticamente
                    </div>
                  </div>
                  <select
                    value={settings.chatLanguage}
                    onChange={(e) => {
                      sound.playClick();
                      updateGameSettings((p) => ({
                        ...p,
                        chatLanguage: e.target.value as ChatLanguageCode,
                      }));
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer focus:outline-none focus:border-sky-400"
                  >
                    {CHAT_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flag} {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Toggles */}
              {[
                {
                  key: 'chatAutoTranslate' as const,
                  title: 'Tradutor Automático nos Chats',
                  desc: 'Converte mensagens estrangeiras em tempo real (com opção Ver Original)',
                },
                {
                  key: 'showHotkeyHints' as const,
                  title: 'Mostrar Badges de Hotkey nos Botões',
                  desc: 'Exibe [1], [2], [3], [4], [5], [6], [7] nos comandos de batalha',
                },
                {
                  key: 'showTypeEffectiveness' as const,
                  title: 'Indicador de Efetividade nos Golpes',
                  desc: 'Mostra tags SUPER, RESISTE ou IMUNE contra o alvo atual',
                },
                {
                  key: 'showExpBar' as const,
                  title: 'Barra de EXP Detalhada no PvE',
                  desc: 'Exibe barra de experiência numérica, porcentagem e ganho de EXP em batalha',
                },
                {
                  key: 'autoConfirmVictory' as const,
                  title: 'Avançar Vitória Automaticamente',
                  desc: 'Fecha a tela após mostrar a barra de EXP subir (ou aguarda clique/tecla se desligado)',
                },
              ].map((item) => {
                const active = settings[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateGameSettings((p) => ({ ...p, [item.key]: !p[item.key] }));
                    }}
                    className="p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer transition"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{item.title}</div>
                      <div className="text-[11px] text-slate-400">{item.desc}</div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-bold border shrink-0 transition ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {active ? 'Ativo' : 'Desligado'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              resetGameSettings();
              setRebinding(null);
              setRebindNote('Todas as configurações e hotkeys foram restauradas para o padrão.');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restaurar Padrões
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition shadow-lg"
          >
            Salvar e Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
