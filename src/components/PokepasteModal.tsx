import React, { useMemo, useState } from 'react';
import { PokemonInstance } from '../types/game';
import { exportTeamToPokepaste, parsePokepasteDetailed } from '../utils/pokepaste';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { ClipboardPaste, Check, Copy, X, ShieldAlert } from 'lucide-react';

interface Props {
  currentTeam: PokemonInstance[];
  onImportTeam: (team: PokemonInstance[]) => void;
  onClose: () => void;
}

const SAMPLE_PASTE = `Garchomp (M) @ Life Orb
Ability: Rough Skin
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Earthquake
- Outrage
- Swords Dance
- Fire Fang

Charizard @ Charizardite Y
Ability: Blaze
EVs: 252 SpA / 4 SpD / 252 Spe
Timid Nature
- Flamethrower
- Solar Beam
- Focus Blast
- Roost

Greninja @ Choice Specs
Ability: Protean
Shiny: Yes
EVs: 252 SpA / 4 SpD / 252 Spe
Timid Nature
- Hydro Pump
- Ice Beam
- Dark Pulse
- U-turn`;

export const PokepasteModal: React.FC<Props> = ({ currentTeam, onImportTeam, onClose }) => {
  const uiLang = useUiLanguage();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [copiedCurrent, setCopiedCurrent] = useState(false);

  const preview = useMemo(() => {
    if (!text.trim()) return null;
    return parsePokepasteDetailed(text);
  }, [text]);

  const handleImport = () => {
    if (!text.trim()) {
      setError(uiLang === 'en' ? 'Paste your team text in the box below.' : 'Cole o texto do seu time no campo abaixo.');
      return;
    }
    try {
      const result = parsePokepasteDetailed(text);
      if (result.team.length === 0) {
        setError(uiLang === 'en' ? 'No valid Pokémon found. Check the names and format.' : 'Nenhum Pokémon válido encontrado. Verifique os nomes e o formato.');
        return;
      }
      sound.playCatchSuccess();
      setWarnings(result.warnings);
      setImportedCount(result.team.length);
      onImportTeam(result.team);
      window.setTimeout(() => {
        onClose();
      }, 1100);
    } catch {
      setError(uiLang === 'en' ? 'Error processing the Pokepaste. Check the syntax.' : 'Erro ao processar o Pokepaste. Verifique a sintaxe.');
    }
  };

  const handleLoadCurrent = () => {
    sound.playClick();
    setText(exportTeamToPokepaste(currentTeam));
    setError(null);
  };

  const handleCopyCurrent = () => {
    const paste = exportTeamToPokepaste(currentTeam);
    navigator.clipboard?.writeText(paste).catch(() => {});
    setCopiedCurrent(true);
    window.setTimeout(() => setCopiedCurrent(false), 1600);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center">
              <ClipboardPaste className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">{uiLang === 'en' ? 'PvP Pokepaste Importer' : 'Importador de Pokepaste PvP'}</h3>
              <p className="text-[11px] text-slate-400">
                {uiLang === 'en' ? 'Records species, items, abilities, IVs, EVs, nature and up to 4 moves exclusively for PvP mode' : 'Registra espécie, itens, habilidades, IVs, EVs, nature e até 4 golpes exclusivamente para o modo PvP'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-3.5">
          {error && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              {error}
            </div>
          )}

          {importedCount !== null ? (
            <div className="px-4 py-8 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-center flex flex-col items-center gap-2">
              <Check className="w-8 h-8 text-emerald-400" />
              <div className="font-bold text-sm">{uiLang === 'en' ? 'PvP team registered successfully!' : 'Equipe PvP registrada com sucesso!'} ({importedCount} Pokémon)</div>
              <div className="text-xs text-slate-300">
                {uiLang === 'en' ? 'Team ready for ranked, casual, Master AI and tournament battles. Your story team was not changed.' : 'Time pronto para batalhas ranqueadas, casuais, Master AI e torneios. Seu time da história não foi alterado.'}
              </div>
              {warnings.length > 0 && (
                <div className="text-[11px] text-amber-300 mt-1">{warnings.join(' · ')}</div>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {uiLang === 'en' ? 'Paste any Pokepaste (up to 6 Pokémon)' : 'Cole qualquer Pokepaste (até 6 Pokémon)'}
                </span>
                <div className="flex items-center gap-3 text-[11px]">
                  <button
                    onClick={handleLoadCurrent}
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Edit Current Team' : 'Editar Time Atual'}
                  </button>
                  <button
                    onClick={handleCopyCurrent}
                    className="text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCurrent ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedCurrent ? uiLang === 'en' ? 'Copied' : 'Copiado' : uiLang === 'en' ? 'Copy Current' : 'Copiar Atual'}
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      setText(SAMPLE_PASTE);
                      setError(null);
                    }}
                    className="text-cyan-400 hover:underline cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Insert Sample OR' : 'Inserir Exemplo OU'}
                  </button>
                </div>
              </div>

              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError(null);
                }}
                rows={9}
                placeholder={`Garchomp @ Life Orb\nAbility: Rough Skin\nEVs: 252 Atk / 4 SpD / 252 Spe\nJolly Nature\n- Earthquake\n- Outrage\n- Swords Dance\n- Fire Fang`}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-400 resize-none"
              />

              {preview && preview.team.length > 0 && (
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{uiLang === 'en' ? 'Detected reading:' : 'Leitura detectada:'} {preview.team.length} Pokémon</span>
                    {preview.warnings.length > 0 && (
                      <span className="text-amber-400 truncate">{preview.warnings[0]}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {preview.team.map((mon) => (
                      <div
                        key={mon.uid}
                        className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-2.5"
                      >
                        <img
                          src={mon.sprite}
                          alt={mon.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 object-contain shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">
                            {mon.name} {mon.heldItem ? `@ ${mon.heldItem}` : ''}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {uiLang === 'en' ? 'Lv.' : 'Nv.'}{mon.level} · {mon.nature} · {mon.ability}
                          </div>
                          <div className="text-[10px] text-cyan-300 truncate">
                            {mon.moves.map((m) => m.name).join(' / ')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleImport}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <ClipboardPaste className="w-4 h-4" /> {uiLang === 'en' ? 'Register Team for PvP' : 'Registrar Equipe no PvP'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
