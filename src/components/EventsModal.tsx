import React from 'react';
import { SeasonalEvent } from '../types/game';
import { sound } from '../utils/audio';
import { Flame, Swords, X } from 'lucide-react';

interface Props {
  events: SeasonalEvent[];
  onTriggerBossBattle: (ev: SeasonalEvent) => void;
  onClose: () => void;
}

export const EventsModal: React.FC<Props> = ({ events, onTriggerBossBattle, onClose }) => {
  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">Eventos Sazonais & Raids Lendárias</h2>
              <p className="text-xs text-slate-400">Derrote Chefes Lendários rotativos para ganhar Master Balls, Ability Patches e capturas raras</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {events.map((ev) => (
            <div key={ev.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold uppercase text-orange-400">{ev.region}</span>
                  <span className="font-mono text-amber-300">{ev.endsAt}</span>
                </div>
                <h3 className="font-display font-bold text-base text-white mb-1.5">{ev.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">{ev.description}</p>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                  <img src={ev.bossSprite} alt={ev.bossName} referrerPolicy="no-referrer" className="w-16 h-16 object-contain" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-white truncate">{ev.bossName}</div>
                    <div className="text-[11px] font-mono text-slate-400">Nv.{ev.bossLevel} · HP Raid Global</div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-gradient-to-r from-red-500 to-amber-500"
                        style={{ width: `${Math.max(5, (ev.currentBossHp / ev.bossHp) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold mt-2.5">
                  Recompensa: {ev.rewardItem}
                </div>
              </div>

              <button
                onClick={() => {
                  sound.playEncounter();
                  onTriggerBossBattle(ev);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" /> Enfrentar Boss Lendário
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
