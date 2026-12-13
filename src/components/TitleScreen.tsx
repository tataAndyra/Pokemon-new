import React, { useState, useEffect, useMemo, useRef } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Direction,
  TrainerCustomization,
  TrainerFaceAccessory,
  TrainerHairDecor,
  TrainerHairStyle,
  TrainerHatStyle,
  TrainerJacketStyle,
} from '../types/game';
import {
  CloudSaveData,
  loginWithEmailPassword,
  logoutFirebase,
  registerWithEmailPassword,
  signInWithGoogle,
} from '../services/firebase';
import { sound } from '../utils/audio';
import { TITLE_BACKDROP_URL, preloadAllBattleBackgrounds } from '../utils/battleBackgrounds';
import { drawCharacter, styleFromCustomization } from '../utils/worldArt';
import {
  Play,
  Lock,
  User,
  KeyRound,
  Mail,
  Cloud,
  LogOut,
  CheckCircle2,
  Compass,
  RotateCw,
  Dices,
  Settings,
} from 'lucide-react';
import { OptionsModal } from './OptionsModal';
import { formatKeyLabel, useGameSettings } from '../utils/settings';
import { getActiveSeasonalEvent, seasonalEventDaysRemaining } from '../data/seasonalEvents';

/** Visual da tela inicial por evento sazonal ativo (partículas + tinta + selo). */
const SEASONAL_TITLE_VISUALS: Record<string, { glyph: string; tintClass: string; badgeClass: string }> = {
  christmas: { glyph: '❄', tintClass: 'from-sky-400/10 via-transparent to-transparent', badgeClass: 'from-sky-600 to-indigo-600 border-sky-300/60 text-sky-100' },
  halloween: { glyph: '🍂', tintClass: 'from-purple-500/15 via-transparent to-transparent', badgeClass: 'from-purple-700 to-indigo-900 border-purple-400/60 text-purple-100' },
  easter: { glyph: '🌸', tintClass: 'from-emerald-400/10 via-transparent to-transparent', badgeClass: 'from-emerald-600 to-teal-600 border-emerald-300/60 text-emerald-100' },
  valentines: { glyph: '💗', tintClass: 'from-rose-500/12 via-transparent to-transparent', badgeClass: 'from-rose-600 to-pink-600 border-rose-300/60 text-rose-100' },
  summer: { glyph: '✨', tintClass: 'from-amber-400/12 via-transparent to-transparent', badgeClass: 'from-amber-500 to-orange-600 border-amber-300/60 text-amber-50' },
};

interface Props {
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  cloudSave: CloudSaveData | null;
  cloudLoading: boolean;
  localCheckpoint: CloudSaveData | null;
  onContinueCloudSave: (save: CloudSaveData) => void;
  onContinueLocalCheckpoint: (save: CloudSaveData) => void;
  onStartGame: (
    customization: TrainerCustomization,
    options?: { offline?: boolean }
  ) => void;
}

const SKIN_COLORS = ['#fde68a', '#f5d0a9', '#d99b66', '#a1623b', '#6b3e26'];
const JACKET_COLORS = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#ec4899', '#0f172a', '#0ea5e9', '#f8fafc'];
const PANTS_COLORS = ['#1e3a8a', '#1e293b', '#78350f', '#475569', '#991b1b', '#065f46', '#f1f5f9', '#d97706'];
const SHOE_COLORS = ['#1e293b', '#f8fafc', '#dc2626', '#2563eb', '#eab308', '#7c3aed', '#10b981', '#ec4899'];
const HAIR_COLORS = ['#1e293b', '#78350f', '#eab308', '#dc2626', '#cbd5e1', '#6d28d9', '#0ea5e9', '#10b981', '#f472b6'];
const EYE_COLORS = ['#0f172a', '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'];
const HAT_COLORS = ['#dc2626', '#2563eb', '#059669', '#eab308', '#7c3aed', '#0f172a', '#f8fafc', '#ec4899'];
const BACKPACK_COLORS = ['#b45309', '#1e293b', '#dc2626', '#0284c7', '#059669', '#7c3aed', '#f59e0b'];

const HAT_OPTIONS: { value: TrainerHatStyle; label: string }[] = [
  { value: 'classic', label: 'Boné Clássico' },
  { value: 'visor', label: 'Viseira Esportiva' },
  { value: 'alola', label: 'Boné Tropical' },
  { value: 'beanie', label: 'Gorro com Pompom' },
  { value: 'bandana', label: 'Bandana Ninja' },
  { value: 'fedora', label: 'Chapéu Explorador' },
  { value: 'beret', label: 'Boina de Kalos' },
  { value: 'cat_cap', label: 'Boné de Gatinho' },
  { value: 'headphones', label: 'Fones Gamer' },
  { value: 'straw_hat', label: 'Chapéu de Palha' },
  { value: 'helmet', label: 'Capacete Ciclismo' },
  { value: 'crown', label: 'Coroa Real' },
  { value: 'none', label: 'Sem Acessório' },
];

const HAIR_OPTIONS: { value: TrainerHairStyle; label: string }[] = [
  { value: 'spiky', label: 'Anime Espetado' },
  { value: 'short', label: 'Curto Moderno' },
  { value: 'long', label: 'Longo Solto' },
  { value: 'ponytail', label: 'Rabo de Cavalo' },
  { value: 'twin_tails', label: 'Maria-Chiquinha' },
  { value: 'bob', label: 'Corte Chanel / Bob' },
  { value: 'braids', label: 'Tranças Duplas' },
  { value: 'buns', label: 'Coques Duplos' },
  { value: 'side_ponytail', label: 'Rabo Lateral Alto' },
  { value: 'wavy', label: 'Ondulado Longo' },
  { value: 'mohawk', label: 'Moicano Radical' },
  { value: 'curly', label: 'Cacheado Volumoso' },
];

const JACKET_OPTIONS: { value: TrainerJacketStyle; label: string }[] = [
  { value: 'sport', label: 'Jaqueta Esportiva' },
  { value: 'hoodie', label: 'Moletom com Capuz' },
  { value: 'coat', label: 'Sobretudo Explorador' },
  { value: 'vest', label: 'Colete de Treinador' },
  { value: 'kimono', label: 'Kimono de Johto' },
  { value: 'denim', label: 'Jaqueta Jeans' },
  { value: 'sailor', label: 'Uniforme Marinheiro' },
];

const ACCESSORY_OPTIONS: { value: TrainerFaceAccessory; label: string }[] = [
  { value: 'none', label: 'Nenhum' },
  { value: 'glasses', label: 'Óculos Clássico' },
  { value: 'sunglasses', label: 'Óculos Escuros' },
  { value: 'goggles', label: 'Óculos Aventureiro' },
  { value: 'scarf', label: 'Cachecol Herói' },
  { value: 'bandaid', label: 'Curativo no Rosto' },
];

const DECOR_OPTIONS: { value: TrainerHairDecor; label: string }[] = [
  { value: 'none', label: 'Sem Presilha' },
  { value: 'star', label: 'Presilha Estrela' },
  { value: 'pokeball', label: 'Presilha Pokébola' },
  { value: 'flower', label: 'Presilha Flor' },
  { value: 'bow', label: 'Laço Rosa' },
];

interface LookPreset {
  label: string;
  hairStyle: TrainerHairStyle;
  hairColor: string;
  hatStyle: TrainerHatStyle;
  hatColor: string;
  jacketStyle: TrainerJacketStyle;
  jacketColor: string;
  pantsColor: string;
  shoeColor: string;
  faceAccessory: TrainerFaceAccessory;
}

const LOOK_PRESETS: LookPreset[] = [
  {
    label: 'Kanto Herói',
    hairStyle: 'spiky',
    hairColor: '#1e293b',
    hatStyle: 'classic',
    hatColor: '#dc2626',
    jacketStyle: 'sport',
    jacketColor: '#dc2626',
    pantsColor: '#1e3a8a',
    shoeColor: '#f8fafc',
    faceAccessory: 'none',
  },
  {
    label: 'Kalos Moda',
    hairStyle: 'bob',
    hairColor: '#d97706',
    hatStyle: 'beret',
    hatColor: '#ec4899',
    jacketStyle: 'coat',
    jacketColor: '#f8fafc',
    pantsColor: '#1e293b',
    shoeColor: '#dc2626',
    faceAccessory: 'sunglasses',
  },
  {
    label: 'Alola Verão',
    hairStyle: 'twin_tails',
    hairColor: '#0ea5e9',
    hatStyle: 'straw_hat',
    hatColor: '#2563eb',
    jacketStyle: 'vest',
    jacketColor: '#0ea5e9',
    pantsColor: '#d97706',
    shoeColor: '#eab308',
    faceAccessory: 'goggles',
  },
  {
    label: 'Ninja Johto',
    hairStyle: 'ponytail',
    hairColor: '#6d28d9',
    hatStyle: 'bandana',
    hatColor: '#0f172a',
    jacketStyle: 'kimono',
    jacketColor: '#7c3aed',
    pantsColor: '#1e293b',
    shoeColor: '#0f172a',
    faceAccessory: 'scarf',
  },
  {
    label: 'Campeão Real',
    hairStyle: 'long',
    hairColor: '#cbd5e1',
    hatStyle: 'crown',
    hatColor: '#eab308',
    jacketStyle: 'coat',
    jacketColor: '#0f172a',
    pantsColor: '#991b1b',
    shoeColor: '#eab308',
    faceAccessory: 'glasses',
  },
];

const PREVIEW_DIRS: Direction[] = ['down', 'right', 'up', 'left'];

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code.includes('auth/operation-not-allowed')) {
    return 'Login por E-mail/Senha ainda não está ativado no servidor. Use "Entrar com Google" para jogar online agora!';
  }
  if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password') || code.includes('auth/user-not-found')) {
    return 'E-mail ou senha incorretos. Confira seus dados ou crie uma nova conta.';
  }
  if (code.includes('auth/email-already-in-use')) {
    return 'Este e-mail já está cadastrado. Mude para a aba "Entrar".';
  }
  if (code.includes('auth/weak-password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (code.includes('auth/invalid-email')) {
    return 'Digite um endereço de e-mail válido.';
  }
  if (code.includes('auth/popup-closed-by-user')) {
    return 'Login com Google cancelado.';
  }
  return err instanceof Error ? err.message : 'Falha na autenticação. Tente novamente.';
}

const ColorSwatchRow: React.FC<{
  label: string;
  colors: string[];
  selected: string;
  onSelect: (color: string) => void;
}> = ({ label, colors, selected, onSelect }) => (
  <div>
    <span className="block text-[11px] font-semibold text-slate-400 mb-1">{label}</span>
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => {
            sound.playClick();
            onSelect(c);
          }}
          className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 cursor-pointer transition-transform ${
            selected === c ? 'border-white scale-115 shadow' : 'border-slate-700/80 hover:scale-105'
          }`}
          style={{ backgroundColor: c }}
          aria-label={`${label}: ${c}`}
        />
      ))}
    </div>
  </div>
);

export const TitleScreen: React.FC<Props> = ({
  firebaseUser,
  authLoading,
  cloudSave,
  cloudLoading,
  localCheckpoint,
  onContinueCloudSave,
  onContinueLocalCheckpoint,
  onStartGame,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [trainerName, setTrainerName] = useState('Red');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const [skinColor, setSkinColor] = useState(SKIN_COLORS[1]);
  const [jacketColor, setJacketColor] = useState(JACKET_COLORS[0]);
  const [jacketStyle, setJacketStyle] = useState<TrainerJacketStyle>('sport');
  const [pantsColor, setPantsColor] = useState(PANTS_COLORS[0]);
  const [shoeColor, setShoeColor] = useState(SHOE_COLORS[0]);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [hairStyle, setHairStyle] = useState<TrainerHairStyle>('spiky');
  const [eyeColor, setEyeColor] = useState(EYE_COLORS[0]);
  const [hatStyle, setHatStyle] = useState<TrainerHatStyle>('classic');
  const [hatColor, setHatColor] = useState(HAT_COLORS[0]);
  const [faceAccessory, setFaceAccessory] = useState<TrainerFaceAccessory>('none');
  const [hairDecor, setHairDecor] = useState<TrainerHairDecor>('none');
  const [backpackColor, setBackpackColor] = useState(BACKPACK_COLORS[0]);
  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const settings = useGameSettings();
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeSeasonalEvent = getActiveSeasonalEvent();
  const seasonalVisual = activeSeasonalEvent ? SEASONAL_TITLE_VISUALS[activeSeasonalEvent.id] : undefined;
  const seasonalParticles = useMemo(() => {
    if (!activeSeasonalEvent || !seasonalVisual) return [];
    return Array.from({ length: 26 }, (_, i) => ({
      id: i,
      left: `${(i * 37.7 + 11) % 100}%`,
      fontSize: 11 + ((i * 7) % 13),
      duration: 7 + ((i * 3.1) % 8),
      delay: -((i * 2.3) % 12),
      opacity: 0.35 + ((i * 13) % 50) / 100,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSeasonalEvent?.id]);

  // Consentimento de cookies (LGPD): salvo no navegador; essencial sempre ativo.
  const [cookieConsent, setCookieConsent] = useState<{ analytics: boolean; marketing: boolean } | null>(() => {
    try {
      const raw = localStorage.getItem('pkm_cookie_consent_v1');
      return raw ? (JSON.parse(raw) as { analytics: boolean; marketing: boolean }) : null;
    } catch {
      return null;
    }
  });
  const [showCookiePrefs, setShowCookiePrefs] = useState(false);
  const [cookieAnalytics, setCookieAnalytics] = useState(false);
  const [cookieMarketing, setCookieMarketing] = useState(false);
  const showCookieBanner = !cookieConsent || showCookiePrefs;
  const saveCookieConsent = (analytics: boolean, marketing: boolean) => {
    try {
      localStorage.setItem(
        'pkm_cookie_consent_v1',
        JSON.stringify({ essential: true, analytics, marketing, at: new Date().toISOString() })
      );
    } catch {
      /* armazenamento indisponível: vale só nesta visita */
    }
    setCookieConsent({ analytics, marketing });
    setShowCookiePrefs(false);
  };
  const openCookiePrefs = () => {
    setCookieAnalytics(cookieConsent?.analytics ?? false);
    setCookieMarketing(cookieConsent?.marketing ?? false);
    setShowCookiePrefs(true);
    sound.playClick();
  };

  // Instalação PWA (Android/PC): guarda o prompt do navegador quando disponível.
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => void; userChoice: Promise<{ outcome: string }> } | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => void; userChoice: Promise<{ outcome: string }> });
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  const handleInstallClick = async () => {
    sound.playClick();
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => null);
      if (choice?.outcome === 'accepted') setInstallPrompt(null);
    } else {
      setShowInstallHelp((v) => !v);
    }
  };

  useEffect(() => {
    if (firebaseUser?.displayName && trainerName === 'Red') {
      setTrainerName(firebaseUser.displayName.slice(0, 16));
    }
  }, [firebaseUser?.displayName]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    // Escala/offset com folga: moicano, coroa e orelhinhas passam do topo do tile
    ctx.scale(1.45, 1.45);
    ctx.imageSmoothingEnabled = true;
    drawCharacter(
      ctx,
      4,
      6,
      PREVIEW_DIRS[previewDirIdx],
      0,
      false,
      styleFromCustomization({
        name: trainerName || 'Red',
        skinColor,
        jacketColor,
        jacketStyle,
        pantsColor,
        shoeColor,
        hairColor,
        hairStyle,
        eyeColor,
        hatStyle,
        hatColor,
        faceAccessory,
        backpackColor,
        hairDecor,
      }),
      'walk'
    );
    ctx.restore();
  }, [
    trainerName,
    skinColor,
    jacketColor,
    jacketStyle,
    pantsColor,
    shoeColor,
    hairColor,
    hairStyle,
    eyeColor,
    hatStyle,
    hatColor,
    faceAccessory,
    backpackColor,
    hairDecor,
    previewDirIdx,
  ]);

  const applyPreset = (p: LookPreset) => {
    sound.playClick();
    setHairStyle(p.hairStyle);
    setHairColor(p.hairColor);
    setHatStyle(p.hatStyle);
    setHatColor(p.hatColor);
    setJacketStyle(p.jacketStyle);
    setJacketColor(p.jacketColor);
    setPantsColor(p.pantsColor);
    setShoeColor(p.shoeColor);
    setFaceAccessory(p.faceAccessory);
  };

  const handleRandomizeLook = () => {
    sound.playClick();
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setSkinColor(pick(SKIN_COLORS));
    setJacketColor(pick(JACKET_COLORS));
    setJacketStyle(pick(JACKET_OPTIONS).value);
    setPantsColor(pick(PANTS_COLORS));
    setShoeColor(pick(SHOE_COLORS));
    setHairColor(pick(HAIR_COLORS));
    setHairStyle(pick(HAIR_OPTIONS).value);
    setEyeColor(pick(EYE_COLORS));
    setHatStyle(pick(HAT_OPTIONS).value);
    setHatColor(pick(HAT_COLORS));
    setFaceAccessory(pick(ACCESSORY_OPTIONS).value);
    setHairDecor(pick(DECOR_OPTIONS).value);
    setBackpackColor(pick(BACKPACK_COLORS));
  };

  const buildCurrentCustomization = (): TrainerCustomization => {
    const cleanName = (trainerName || firebaseUser?.displayName || 'Red').trim().slice(0, 16) || 'Red';
    return {
      name: cleanName,
      skinColor,
      jacketColor,
      jacketStyle,
      pantsColor,
      shoeColor,
      hairColor,
      hairStyle,
      eyeColor,
      hatStyle,
      hatColor,
      faceAccessory,
      hairDecor,
      backpackColor,
    };
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const cleanEmail = email.trim();
    const cleanName = trainerName.trim() || 'Treinador';
    if (!cleanEmail || !password) {
      setAuthError('Preencha e-mail e senha.');
      return;
    }

    setAuthBusy(true);
    try {
      if (authTab === 'register') {
        await registerWithEmailPassword(cleanEmail, password, cleanName);
        sound.playBadge();
        setAuthNotice('Conta criada com sucesso! Seu progresso será salvo automaticamente na nuvem.');
      } else {
        await loginWithEmailPassword(cleanEmail, password);
        sound.playBadge();
      }
    } catch (err) {
      sound.playHit();
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      sound.playBadge();
    } catch (err) {
      sound.playHit();
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthError('');
    setAuthNotice('');
    await logoutFirebase();
  };

  const handleStartNewAdventure = (offline = false) => {
    sound.playBadge();
    onStartGame(buildCurrentCustomization(), { offline });
  };

  useEffect(() => {
    preloadAllBattleBackgrounds();
  }, []);

  return (
    <div className="relative h-dvh w-screen overflow-y-auto overflow-x-hidden bg-slate-950 text-slate-100 flex items-start justify-center">
      <img
        src={TITLE_BACKDROP_URL}
        alt="Paisagem de Pallet Town e Ilhas Flutuantes"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover object-center scale-105 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/75 to-slate-950/85 pointer-events-none" />
      {activeSeasonalEvent && seasonalVisual && (
        <>
          <div className={`fixed inset-0 bg-gradient-to-b ${seasonalVisual.tintClass} pointer-events-none`} aria-hidden="true" />
          <div className="fixed inset-0 z-[6] overflow-hidden pointer-events-none" aria-hidden="true">
            {seasonalParticles.map((p) => (
              <span
                key={p.id}
                className="seasonal-particle"
                style={{
                  left: p.left,
                  fontSize: p.fontSize,
                  opacity: p.opacity,
                  animationDuration: `${p.duration}s`,
                  animationDelay: `${p.delay}s`,
                }}
              >
                {seasonalVisual.glyph}
              </span>
            ))}
          </div>
        </>
      )}

      <div className="fixed top-3.5 right-3.5 z-30 flex items-center gap-2">
        {activeSeasonalEvent && seasonalVisual && (
          <span
            className={`px-3 py-1.5 rounded-xl bg-gradient-to-r ${seasonalVisual.badgeClass} border text-xs font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-md`}
            title={`${activeSeasonalEvent.name} · ${activeSeasonalEvent.windowLabel}`}
          >
            <span>{activeSeasonalEvent.icon}</span>
            <span className="whitespace-nowrap">
              {activeSeasonalEvent.name} · termina em {seasonalEventDaysRemaining(activeSeasonalEvent)}d
            </span>
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setOptionsOpen(true);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-amber-300 flex items-center gap-1.5 shadow-lg cursor-pointer transition backdrop-blur-md"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Opções</span>
        </button>
      </div>

      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 sm:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center my-auto">
        {/* Left: Game Pitch & Visual Mode */}
        <div className="lg:col-span-6 flex flex-col gap-3 items-center lg:items-start text-center lg:text-left">
          {/* LOGO GRANDE — PNG transparente do usuário, sem borda, sem filtro, sem máscara */}
          <div className="relative">
            <img
              src="/logoeevee.png"
              alt="PokeEevee"
              className="h-[min(58vh,42rem)] w-auto max-w-full object-contain drop-shadow-[0_8px_30px_rgba(0,0,0,0.55)]"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Título só para leitores de tela (visualmente removido — o logo já traz o nome) */}
          <h1 className="sr-only">PokeEevee — Aventura Eevee Lendária</h1>

          <div className="flex items-center gap-3 justify-center lg:justify-start">
            <svg width="28" height="28" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <circle cx="22" cy="22" r="20" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
              <path d="M2 22h40" stroke="#f59e0b" strokeWidth="2.5" />
              <path d="M4 22a18 18 0 0 1 36 0H4z" fill="#dc2626" />
              <circle cx="22" cy="22" r="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.5" />
            </svg>
            <span className="text-xs font-semibold tracking-widest uppercase text-amber-300">
              Kanto até Alola · Gerações 1–7
            </span>
          </div>

          <p className="text-sm font-semibold text-amber-200/80">
            Aventura Eevee Lendária
          </p>

          <p className="text-sm sm:text-base text-slate-200 max-w-md leading-relaxed">
            Explore toda Kanto até Alola com hordas sazonais de 3 horas, Cassino Rocket em Celadon, Pokédex completa, gráficos 3D animados dinâmicos e PvP multiplayer em tempo real.
          </p>

          <p className="text-xs font-mono text-slate-300/90 tracking-tight">
            WASD/Setas Mover · Espaço/{formatKeyLabel(settings.overworldHotkeys.interact)} Interagir · {formatKeyLabel(settings.overworldHotkeys.bike)} Bike · {formatKeyLabel(settings.overworldHotkeys.fish)} Pescar · Esc Menu
          </p>

          {/* Aviso legal — fan game sem fins lucrativos */}
          <div
            role="note"
            className="mt-1 max-w-md rounded-xl bg-slate-950/80 border border-amber-500/40 px-3.5 py-2.5 text-left shadow-lg backdrop-blur-md"
          >
            <p className="text-[11px] font-black tracking-wide text-amber-300 uppercase">
              ⚖️ Aviso — Fan Game sem fins lucrativos
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              PokeEevee é um <strong className="text-white">fan game gratuito</strong>, feito por fãs e sem qualquer lucro:
              não vendemos o jogo nem conteúdo dele. Eventuais <strong className="text-white">doações são voluntárias</strong>,
              apenas para ajudar a manter o servidor no ar. Não somos afiliados nem endossados pela Nintendo, Game Freak,
              Creatures Inc. ou The Pokémon Company. Pokémon e todos os nomes, personagens e conteúdos relacionados são
              marcas e obras de seus <strong className="text-white">respectivos donos — todos os direitos pertencem a eles,
              nenhum direito é reivindicado por nós</strong>.
            </p>
          </div>
        </div>

        {/* Right: Trainer Account + Expanded Character Studio */}
        <div className="lg:col-span-6 bg-slate-900/92 border border-slate-700/85 rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 backdrop-blur-md">
          {/* Account Header */}
          <div className="border-b border-slate-800 pb-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
              <h2 className="text-sm font-display font-bold text-amber-400 flex items-center gap-2">
                <Cloud className="w-4 h-4 text-sky-400" />
                Conta de Treinador & Progresso Online
              </h2>
              {firebaseUser && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" /> Sair
                </button>
              )}
            </div>

            {authLoading ? (
              <div className="text-xs text-slate-400 py-2">Verificando sessão...</div>
            ) : firebaseUser ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-3 bg-emerald-950/35 border border-emerald-500/40 rounded-xl px-3.5 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        Conectado como {firebaseUser.displayName || firebaseUser.email}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {firebaseUser.email || 'Sessão conectada'} · Save automático na nuvem ativado
                      </div>
                    </div>
                  </div>
                </div>

                {cloudLoading ? (
                  <div className="text-xs text-sky-300 bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5">
                    Carregando sua aventura salva...
                  </div>
                ) : cloudSave ? (
                  <div className="bg-gradient-to-r from-sky-950/70 to-indigo-950/70 border border-sky-400/50 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                        Jornada Salva Encontrada
                      </div>
                      <div className="text-sm font-display font-bold text-white mt-0.5">
                        {cloudSave.trainerName} · {cloudSave.badges.length} Insígnias · {cloudSave.caughtSpeciesIds.length} Pokédex
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                        ${cloudSave.pokedollars.toLocaleString()} · {cloudSave.gems} Gemas · ELO {cloudSave.pvpElo}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playBadge();
                        onContinueCloudSave(cloudSave);
                      }}
                      className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-display font-black text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer shrink-0"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Continuar Aventura
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex rounded-lg bg-slate-950 border border-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('login');
                        setAuthError('');
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                        authTab === 'login' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setAuthError('');
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                        authTab === 'register' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Criar Conta
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleGoogleLogin}
                    className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center gap-2 shadow cursor-pointer disabled:opacity-60"
                  >
                    <span className="font-black text-rose-600">G</span> Entrar com Google
                  </button>
                </div>

                <form onSubmit={handleEmailAuth} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="treinador@email.com"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                      <KeyRound className="w-3 h-3" /> Senha (mín. 6)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="••••••"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs cursor-pointer transition flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {authBusy ? 'Aguarde...' : authTab === 'register' ? 'Cadastrar & Conectar' : 'Entrar na Conta'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {authError && (
              <p className="text-xs font-semibold text-rose-300 mt-2 bg-rose-950/45 border border-rose-800/60 px-3 py-2 rounded-lg">
                {authError}
              </p>
            )}
            {authNotice && (
              <p className="text-xs font-semibold text-emerald-300 mt-2 bg-emerald-950/45 border border-emerald-700/60 px-3 py-2 rounded-lg">
                {authNotice}
              </p>
            )}
          </div>

          {/* Expanded Trainer Appearance & Nickname */}
          <div className="border-b border-slate-800 pb-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-[76px] h-[76px] rounded-xl bg-slate-950 border border-amber-500/45 flex items-center justify-center shrink-0 shadow-inner">
                  <canvas ref={previewCanvasRef} width={76} height={76} className="w-[74px] h-[74px]" />
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPreviewDirIdx((d) => (d + 1) % PREVIEW_DIRS.length);
                    }}
                    title="Girar personagem (frente, lado, costas)"
                    className="absolute -bottom-1.5 -right-1.5 p-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 cursor-pointer shadow"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                    <User className="w-3 h-3" /> Nome do Treinador
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={trainerName}
                    onChange={(e) => setTrainerName(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-amber-300 w-40 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-400">Estilos Prontos:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {LOOK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-semibold text-slate-200 cursor-pointer transition"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRandomizeLook}
                  title="Sortear visual aleatório"
                  className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  <Dices className="w-3.5 h-3.5" />
                  Surpresa
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-400 mb-1">Cabelo</span>
                <select
                  value={hairStyle}
                  onChange={(e) => {
                    sound.playClick();
                    setHairStyle(e.target.value as TrainerHairStyle);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                >
                  {HAIR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-400 mb-1">Chapéu / Cabeça</span>
                <select
                  value={hatStyle}
                  onChange={(e) => {
                    sound.playClick();
                    setHatStyle(e.target.value as TrainerHatStyle);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                >
                  {HAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-400 mb-1">Estilo de Roupa</span>
                <select
                  value={jacketStyle}
                  onChange={(e) => {
                    sound.playClick();
                    setJacketStyle(e.target.value as TrainerJacketStyle);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                >
                  {JACKET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-400 mb-1">Acessório Facial</span>
                <select
                  value={faceAccessory}
                  onChange={(e) => {
                    sound.playClick();
                    setFaceAccessory(e.target.value as TrainerFaceAccessory);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                >
                  {ACCESSORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-slate-400 mb-1">Presilha / Decoração</span>
                <select
                  value={hairDecor}
                  onChange={(e) => {
                    sound.playClick();
                    setHairDecor(e.target.value as TrainerHairDecor);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                >
                  {DECOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <ColorSwatchRow label="Cor da Pele" colors={SKIN_COLORS} selected={skinColor} onSelect={setSkinColor} />
              <ColorSwatchRow label="Cor do Cabelo" colors={HAIR_COLORS} selected={hairColor} onSelect={setHairColor} />
              <ColorSwatchRow label="Cor dos Olhos" colors={EYE_COLORS} selected={eyeColor} onSelect={setEyeColor} />
              <ColorSwatchRow label="Cor do Boné" colors={HAT_COLORS} selected={hatColor} onSelect={setHatColor} />
              <ColorSwatchRow label="Cor da Roupa" colors={JACKET_COLORS} selected={jacketColor} onSelect={setJacketColor} />
              <ColorSwatchRow label="Cor da Calça" colors={PANTS_COLORS} selected={pantsColor} onSelect={setPantsColor} />
              <ColorSwatchRow label="Cor do Sapato" colors={SHOE_COLORS} selected={shoeColor} onSelect={setShoeColor} />
              <ColorSwatchRow label="Cor da Mochila" colors={BACKPACK_COLORS} selected={backpackColor} onSelect={setBackpackColor} />
            </div>
          </div>

          {/* Story Mode Notice */}
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2 flex items-center gap-3">
            <Compass className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <span className="font-bold text-amber-300">Modo História Imersivo:</span> Sua jornada começa em{' '}
              <span className="text-white font-semibold">Pallet Town</span>. Visite o Laboratório do Prof. Carvalho para escolher um dos{' '}
              <span className="text-white font-semibold">4 iniciais de Kanto</span> e ganhe novos iniciais ao alcançar Johto, Hoenn, Sinnoh, Unova, Kalos e Alola!
            </p>
          </div>

          {/* Local Checkpoint Banner (when playing offline or before cloud sync) */}
          {localCheckpoint && !cloudSave && (
            <div className="bg-gradient-to-r from-amber-950/60 to-slate-900/80 border border-amber-500/45 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <div>
                <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                  Checkpoint Local Encontrado
                </div>
                <div className="text-xs font-display font-bold text-white mt-0.5">
                  {localCheckpoint.trainerName} · {localCheckpoint.badges.length} Insígnias · {localCheckpoint.caughtSpeciesIds.length} Pokédex
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playBadge();
                  onContinueLocalCheckpoint(localCheckpoint);
                }}
                className="w-full sm:w-auto px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Continuar Checkpoint
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-0.5">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => handleStartNewAdventure(false)}
                className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-display font-extrabold text-sm rounded-xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Play className="w-4 h-4 fill-current" />
                {cloudSave ? 'Iniciar Nova Jornada em Pallet Town' : 'Começar Aventura & Salvar Progresso'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authBusy}
                  className="w-full sm:flex-1 py-2.5 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-display font-extrabold text-sm rounded-xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <Cloud className="w-4 h-4" />
                  Conectar com Google & Jogar Online
                </button>
                <button
                  type="button"
                  onClick={() => handleStartNewAdventure(true)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs rounded-xl cursor-pointer transition whitespace-nowrap"
                >
                  Testar Offline (Local)
                </button>
              </>
            )}
          </div>

          {/* Instalar / Baixar Android */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-display font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              📲 Instalar no Android
            </button>
            <span className="text-[11px] text-slate-400">Instala como app no Android, iPhone e Windows (PWA)</span>
          </div>
          {showInstallHelp && !installPrompt && (
            <div className="rounded-xl bg-slate-950/80 border border-emerald-500/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-300">
              <p className="font-bold text-emerald-300">Como instalar o PokeEevee:</p>
              <p>
                <strong className="text-white">Android (Chrome):</strong> toque em ⋮ → “Instalar app” (ou “Adicionar à
                tela inicial”).
              </p>
              <p>
                <strong className="text-white">iPhone (Safari):</strong> Compartilhar → “Adicionar à Tela de Início”.
              </p>
              <p>
                <strong className="text-white">PC:</strong> ícone de instalação na barra de endereços.
              </p>
              <p className="text-slate-400">O jogo instala sozinho como app, sem precisar baixar arquivo nenhum.</p>
            </div>
          )}
        </div>
      </div>

      {/* Banner de consentimento de cookies (LGPD) */}
      {showCookieBanner && (
        <div className="fixed inset-x-0 top-14 bottom-auto sm:top-auto sm:bottom-16 z-50 px-3 pointer-events-none">
          <div className="pointer-events-auto mx-auto max-w-3xl max-h-[55vh] overflow-y-auto rounded-2xl border border-amber-500/45 bg-slate-950/95 backdrop-blur-md shadow-2xl shadow-black/60 px-4 py-3.5">
            <p className="text-xs font-black text-amber-300 tracking-wide">🍪 Cookies &amp; Privacidade (LGPD)</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              Usamos cookies e armazenamento local para manter seu login e progresso salvos (essenciais). Cookies de
              análise só entram <strong className="text-white">com a sua permissão</strong>, para melhorar o jogo —
              nada é vendido. Você pode aceitar tudo, ficar só com os essenciais ou personalizar. Dá pra mudar depois em{' '}
              <strong className="text-white">“Cookies / Privacidade”</strong> no rodapé.
            </p>
            {showCookiePrefs ? (
              <div className="mt-2.5 flex flex-col gap-2">
                <label className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-[11px] text-slate-300">
                  <span>
                    <strong className="text-white">Essenciais</strong> — login e progresso salvo
                  </span>
                  <input type="checkbox" checked disabled className="w-4 h-4 accent-amber-500" />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-[11px] text-slate-300 cursor-pointer">
                  <span>
                    <strong className="text-white">Análise</strong> — estatísticas anônimas de uso
                  </span>
                  <input
                    type="checkbox"
                    checked={cookieAnalytics}
                    onChange={(e) => setCookieAnalytics(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-[11px] text-slate-300 cursor-pointer">
                  <span>
                    <strong className="text-white">Marketing</strong> — lembretes e novidades
                  </span>
                  <input
                    type="checkbox"
                    checked={cookieMarketing}
                    onChange={(e) => setCookieMarketing(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </label>
                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => saveCookieConsent(false, false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    Somente essenciais
                  </button>
                  <button
                    type="button"
                    onClick={() => saveCookieConsent(cookieAnalytics, cookieMarketing)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
                  >
                    Salvar escolhas
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => saveCookieConsent(false, false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  Somente essenciais
                </button>
                <button
                  type="button"
                  onClick={openCookiePrefs}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  Personalizar
                </button>
                <button
                  type="button"
                  onClick={() => saveCookieConsent(true, true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
                >
                  Aceitar tudo
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rodapé legal fixo — visível logo no início do jogo */}
      <footer className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-800 bg-slate-950/90 backdrop-blur-md px-3 py-2">
        <p className="mx-auto max-w-5xl text-center text-[10px] leading-relaxed text-slate-400">
          <span className="font-bold text-amber-300">Fan game não comercial:</span>{' '}
          <span className="hidden sm:inline">
            sem lucro e sem venda de conteúdo — apenas doações voluntárias para o servidor. Pokémon © seus respectivos
            donos (Nintendo / Game Freak / The Pokémon Company). Projeto de fã, sem afiliação ou endosso oficial; todos os
            direitos pertencem aos donos originais.
          </span>
          <span className="sm:hidden">sem fins lucrativos — todos os direitos pertencem aos donos originais.</span>
        </p>
        <div className="mt-0.5 sm:mt-1 text-center">
          <button
            type="button"
            onClick={openCookiePrefs}
            className="text-[10px] font-bold text-amber-300 underline underline-offset-2 hover:text-amber-200 cursor-pointer"
          >
            Cookies / Privacidade (LGPD)
          </button>
        </div>
      </footer>

      {optionsOpen && <OptionsModal onClose={() => setOptionsOpen(false)} />}
    </div>
  );
};
