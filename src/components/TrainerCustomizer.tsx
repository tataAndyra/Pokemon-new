import React, { useEffect, useRef, useState } from 'react';
import type {
  TrainerCustomization,
  TrainerFaceAccessory,
  TrainerHairDecor,
  TrainerHairStyle,
  TrainerHatStyle,
  TrainerJacketStyle,
} from '../types/game';
import { drawCharacter, styleFromCustomization } from '../utils/worldArt';
import { useUiLanguage } from '../utils/i18n';

const SKIN_COLORS = ['#fde7d3', '#f5cba7', '#e0ac69', '#c68642', '#8d5524', '#5c3317'];
const HAIR_COLORS = ['#1e293b', '#78350f', '#eab308', '#dc2626', '#cbd5e1', '#6d28d9', '#0ea5e9', '#10b981', '#f472b6'];
const EYE_COLORS = ['#0f172a', '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'];
const JACKET_COLORS = ['#dc2626', '#2563eb', '#059669', '#eab308', '#7c3aed', '#0f172a', '#f8fafc', '#ec4899', '#0ea5e9', '#f59e0b'];
const PANTS_COLORS = ['#1e3a8a', '#1e293b', '#78350f', '#475569', '#991b1b', '#065f46', '#f1f5f9', '#d97706'];
const SHOE_COLORS = ['#1e293b', '#f8fafc', '#dc2626', '#2563eb', '#eab308', '#7c3aed', '#10b981', '#ec4899'];
const HAT_COLORS = ['#dc2626', '#2563eb', '#059669', '#eab308', '#7c3aed', '#0f172a', '#f8fafc', '#ec4899'];
const BACKPACK_COLORS = ['#b45309', '#1e293b', '#dc2626', '#0284c7', '#059669', '#7c3aed', '#f59e0b'];

function withDefaults(c: TrainerCustomization): TrainerCustomization {
  return {
    pantsColor: '#1e293b',
    shoeColor: '#1e293b',
    hairStyle: 'spiky',
    jacketStyle: 'sport',
    faceAccessory: 'none',
    hatColor: '#dc2626',
    backpackColor: '#b45309',
    eyeColor: '#0f172a',
    hairDecor: 'none',
    ...c,
  };
}

function Swatches({
  label,
  colors,
  value,
  onSelect,
}: {
  label: string;
  colors: string[];
  value?: string;
  onSelect: (c: string) => void;
}) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
              (value || '').toLowerCase() === c.toLowerCase()
                ? 'border-white ring-2 ring-amber-400 scale-110'
                : 'border-slate-600 hover:border-slate-300'
            }`}
            style={{ backgroundColor: c }}
            title={c}
            aria-label={`${label}: ${c}`}
          />
        ))}
      </div>
    </div>
  );
}

function SelectRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
      <select
        value={value || options[0]?.value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg bg-slate-800 border border-slate-600 text-xs text-slate-100 px-2 py-1.5 cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

export default function TrainerCustomizer({
  initial,
  onSave,
  onClose,
}: {
  initial: TrainerCustomization;
  onSave: (c: TrainerCustomization) => void;
  onClose: () => void;
}) {
  const uiLang = useUiLanguage();
  const HAT_OPTIONS: { value: TrainerHatStyle; label: string }[] = [
    { value: 'classic', label: uiLang === 'en' ? 'Classic Cap' : 'Boné Clássico' },
    { value: 'visor', label: uiLang === 'en' ? 'Sport Visor' : 'Viseira Esportiva' },
    { value: 'alola', label: uiLang === 'en' ? 'Tropical Cap' : 'Boné Tropical' },
    { value: 'beanie', label: uiLang === 'en' ? 'Pom-Pom Beanie' : 'Gorro com Pompom' },
    { value: 'bandana', label: uiLang === 'en' ? 'Ninja Bandana' : 'Bandana Ninja' },
    { value: 'fedora', label: uiLang === 'en' ? 'Explorer Hat' : 'Chapéu Explorador' },
    { value: 'beret', label: uiLang === 'en' ? 'Kalos Beret' : 'Boina de Kalos' },
    { value: 'cat_cap', label: uiLang === 'en' ? 'Kitty Cap' : 'Boné de Gatinho' },
    { value: 'headphones', label: uiLang === 'en' ? 'Gaming Headphones' : 'Fones Gamer' },
    { value: 'straw_hat', label: uiLang === 'en' ? 'Straw Hat' : 'Chapéu de Palha' },
    { value: 'helmet', label: uiLang === 'en' ? 'Cycling Helmet' : 'Capacete Ciclismo' },
    { value: 'crown', label: uiLang === 'en' ? 'Royal Crown' : 'Coroa Real' },
    { value: 'none', label: uiLang === 'en' ? 'None' : 'Sem Acessório' },
  ];

  const HAIR_OPTIONS: { value: TrainerHairStyle; label: string }[] = [
    { value: 'spiky', label: uiLang === 'en' ? 'Spiky Anime' : 'Anime Espetado' },
    { value: 'short', label: uiLang === 'en' ? 'Modern Short' : 'Curto Moderno' },
    { value: 'long', label: uiLang === 'en' ? 'Long Loose' : 'Longo Solto' },
    { value: 'ponytail', label: uiLang === 'en' ? 'Ponytail' : 'Rabo de Cavalo' },
    { value: 'twin_tails', label: uiLang === 'en' ? 'Twin Tails' : 'Maria-Chiquinha' },
    { value: 'bob', label: uiLang === 'en' ? 'Bob Cut' : 'Chanel / Bob' },
    { value: 'braids', label: uiLang === 'en' ? 'Double Braids' : 'Tranças Duplas' },
    { value: 'buns', label: uiLang === 'en' ? 'Double Buns' : 'Coques Duplos' },
    { value: 'side_ponytail', label: uiLang === 'en' ? 'High Side Ponytail' : 'Rabo Lateral' },
    { value: 'wavy', label: uiLang === 'en' ? 'Long Wavy' : 'Ondulado Longo' },
    { value: 'mohawk', label: uiLang === 'en' ? 'Radical Mohawk' : 'Moicano Radical' },
    { value: 'curly', label: uiLang === 'en' ? 'Voluminous Curly' : 'Cacheado Volumoso' },
  ];

  const JACKET_OPTIONS: { value: TrainerJacketStyle; label: string }[] = [
    { value: 'sport', label: uiLang === 'en' ? 'Sport Jacket' : 'Jaqueta Esportiva' },
    { value: 'hoodie', label: uiLang === 'en' ? 'Hoodie' : 'Moletom com Capuz' },
    { value: 'coat', label: uiLang === 'en' ? 'Explorer Coat' : 'Sobretudo Explorador' },
    { value: 'vest', label: uiLang === 'en' ? 'Trainer Vest' : 'Colete de Treinador' },
    { value: 'kimono', label: uiLang === 'en' ? 'Johto Kimono' : 'Kimono de Johto' },
    { value: 'denim', label: uiLang === 'en' ? 'Denim Jacket' : 'Jaqueta Jeans' },
    { value: 'sailor', label: uiLang === 'en' ? 'Sailor Uniform' : 'Uniforme Marinheiro' },
  ];

  const ACCESSORY_OPTIONS: { value: TrainerFaceAccessory; label: string }[] = [
    { value: 'none', label: uiLang === 'en' ? 'None' : 'Nenhum' },
    { value: 'glasses', label: uiLang === 'en' ? 'Glasses' : 'Óculos Clássico' },
    { value: 'sunglasses', label: uiLang === 'en' ? 'Sunglasses' : 'Óculos Escuros' },
    { value: 'goggles', label: uiLang === 'en' ? 'Adventure Goggles' : 'Óculos Aventureiro' },
    { value: 'scarf', label: uiLang === 'en' ? 'Hero Scarf' : 'Cachecol Herói' },
    { value: 'bandaid', label: uiLang === 'en' ? 'Face Bandaid' : 'Curativo no Rosto' },
  ];

  const DECOR_OPTIONS: { value: TrainerHairDecor; label: string }[] = [
    { value: 'none', label: uiLang === 'en' ? 'No Hair Clip' : 'Sem Presilha' },
    { value: 'star', label: uiLang === 'en' ? 'Star Clip' : 'Estrela' },
    { value: 'pokeball', label: uiLang === 'en' ? 'Poké Ball Clip' : 'Pokébola' },
    { value: 'flower', label: uiLang === 'en' ? 'Flower Clip' : 'Flor' },
    { value: 'bow', label: uiLang === 'en' ? 'Bow' : 'Laço Rosa' },
  ];

  const LOOK_PRESETS: { label: string; apply: Partial<TrainerCustomization> }[] = [
    { label: uiLang === 'en' ? 'Kanto Hero' : 'Kanto Herói', apply: { hairStyle: 'spiky', hairColor: '#1e293b', hatStyle: 'classic', hatColor: '#dc2626', jacketStyle: 'sport', jacketColor: '#dc2626', pantsColor: '#1e3a8a', shoeColor: '#f8fafc', faceAccessory: 'none' } },
    { label: uiLang === 'en' ? 'Kalos Fashion' : 'Kalos Moda', apply: { hairStyle: 'bob', hairColor: '#d97706', hatStyle: 'beret', hatColor: '#ec4899', jacketStyle: 'coat', jacketColor: '#f8fafc', pantsColor: '#1e293b', shoeColor: '#dc2626', faceAccessory: 'sunglasses' } },
    { label: uiLang === 'en' ? 'Alola Summer' : 'Alola Verão', apply: { hairStyle: 'twin_tails', hairColor: '#0ea5e9', hatStyle: 'straw_hat', hatColor: '#2563eb', jacketStyle: 'vest', jacketColor: '#0ea5e9', pantsColor: '#d97706', shoeColor: '#eab308', faceAccessory: 'goggles' } },
    { label: uiLang === 'en' ? 'Johto Ninja' : 'Ninja Johto', apply: { hairStyle: 'ponytail', hairColor: '#6d28d9', hatStyle: 'bandana', hatColor: '#0f172a', jacketStyle: 'kimono', jacketColor: '#7c3aed', pantsColor: '#1e293b', shoeColor: '#1e293b', faceAccessory: 'scarf' } },
    { label: uiLang === 'en' ? 'Champion' : 'Campeão', apply: { hairStyle: 'wavy', hairColor: '#eab308', hatStyle: 'crown', hatColor: '#eab308', jacketStyle: 'coat', jacketColor: '#0f172a', pantsColor: '#1e293b', shoeColor: '#eab308', faceAccessory: 'none', hairDecor: 'star' } },
  ];

  const [draft, setDraft] = useState<TrainerCustomization>(() => withDefaults(initial));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const set = <K extends keyof TrainerCustomization>(key: K, value: TrainerCustomization[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(132 * dpr);
    canvas.height = Math.round(132 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 132, 132);
    // fundo suave
    const g = ctx.createRadialGradient(66, 62, 8, 66, 62, 70);
    g.addColorStop(0, 'rgba(251,191,36,0.20)');
    g.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 132, 132);
    ctx.save();
    ctx.translate(22, 26);
    ctx.scale(2, 2);
    drawCharacter(ctx, 0, 0, 'down', 0, false, styleFromCustomization(draft), 'walk', 0);
    ctx.restore();
  }, [draft]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 bg-slate-900/95 border-b border-slate-700 backdrop-blur">
          <div>
            <div className="font-black text-sm text-amber-300">{uiLang === 'en' ? '🎨 TRAINER APPEARANCE' : '🎨 APARÊNCIA DO TREINADOR'}</div>
            <div className="text-[10px] text-slate-400">{uiLang === 'en' ? 'Change anytime — the look updates on the map instantly.' : 'Muda quando quiser — visual atualiza no mapa na hora.'}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl leading-none cursor-pointer px-1"
            aria-label={uiLang === 'en' ? 'Close' : 'Fechar'}
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[132px_1fr] gap-4 p-4">
          {/* Preview + nome */}
          <div className="flex flex-col items-center gap-2">
            <canvas ref={canvasRef} className="w-[132px] h-[132px] rounded-xl bg-slate-950/60 border border-slate-700" />
            <label className="w-full">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{uiLang === 'en' ? 'Name' : 'Nome'}</span>
              <input
                value={draft.name}
                onChange={(e) => set('name', e.target.value.slice(0, 16))}
                maxLength={16}
                className="mt-1 w-full rounded-lg bg-slate-800 border border-slate-600 text-xs text-slate-100 px-2 py-1.5"
                placeholder={uiLang === 'en' ? 'Trainer' : 'Treinador'}
              />
            </label>
            <div className="w-full">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Presets</div>
              <div className="flex flex-wrap gap-1">
                {LOOK_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, ...p.apply }))}
                    className="rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200 px-1.5 py-1 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Controles */}
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
            <Swatches label={uiLang === 'en' ? 'Skin' : 'Pele'} colors={SKIN_COLORS} value={draft.skinColor} onSelect={(c) => set('skinColor', c)} />
            <Swatches label={uiLang === 'en' ? 'Eyes' : 'Olhos'} colors={EYE_COLORS} value={draft.eyeColor} onSelect={(c) => set('eyeColor', c)} />
            <SelectRow
              label={uiLang === 'en' ? 'Hair' : 'Cabelo'}
              value={draft.hairStyle}
              options={HAIR_OPTIONS}
              onChange={(v) => set('hairStyle', v as TrainerHairStyle)}
            />
            <Swatches label={uiLang === 'en' ? 'Hair Color' : 'Cor do Cabelo'} colors={HAIR_COLORS} value={draft.hairColor} onSelect={(c) => set('hairColor', c)} />
            <SelectRow
              label={uiLang === 'en' ? 'Hat' : 'Chapéu'}
              value={draft.hatStyle}
              options={HAT_OPTIONS}
              onChange={(v) => set('hatStyle', v as TrainerHatStyle)}
            />
            <Swatches label={uiLang === 'en' ? 'Hat Color' : 'Cor do Chapéu'} colors={HAT_COLORS} value={draft.hatColor} onSelect={(c) => set('hatColor', c)} />
            <SelectRow
              label={uiLang === 'en' ? 'Outfit' : 'Roupa'}
              value={draft.jacketStyle}
              options={JACKET_OPTIONS}
              onChange={(v) => set('jacketStyle', v as TrainerJacketStyle)}
            />
            <Swatches label={uiLang === 'en' ? 'Outfit Color' : 'Cor da Roupa'} colors={JACKET_COLORS} value={draft.jacketColor} onSelect={(c) => set('jacketColor', c)} />
            <Swatches label={uiLang === 'en' ? 'Pants' : 'Calça'} colors={PANTS_COLORS} value={draft.pantsColor} onSelect={(c) => set('pantsColor', c)} />
            <Swatches label={uiLang === 'en' ? 'Shoes' : 'Sapato'} colors={SHOE_COLORS} value={draft.shoeColor} onSelect={(c) => set('shoeColor', c)} />
            <Swatches label={uiLang === 'en' ? 'Backpack' : 'Mochila'} colors={BACKPACK_COLORS} value={draft.backpackColor} onSelect={(c) => set('backpackColor', c)} />
            <SelectRow
              label={uiLang === 'en' ? 'Accessory' : 'Acessório'}
              value={draft.faceAccessory}
              options={ACCESSORY_OPTIONS}
              onChange={(v) => set('faceAccessory', v as TrainerFaceAccessory)}
            />
            <SelectRow
              label={uiLang === 'en' ? 'Hair Clip' : 'Presilha'}
              value={draft.hairDecor}
              options={DECOR_OPTIONS}
              onChange={(v) => set('hairDecor', v as TrainerHairDecor)}
            />
          </div>
        </div>

        <div className="sticky bottom-0 flex gap-2 justify-end px-4 py-3 bg-slate-900/95 border-t border-slate-700 backdrop-blur">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-black px-3 py-2 cursor-pointer"
          >
            {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-4 py-2 cursor-pointer"
          >
            {uiLang === 'en' ? 'Save appearance' : 'Salvar aparência'}
          </button>
        </div>
      </div>
    </div>
  );
}
