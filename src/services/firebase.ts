import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  getDocs,
  deleteDoc,
  deleteField,
  addDoc,
  runTransaction,
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  MarketplaceListing,
  MarketPayout,
  PokemonInstance,
  RegionId,
  SpriteMode,
  TrainerCustomization,
} from '../types/game';
import {
  cleanTradeOffer,
  getTradeCompletionClaim,
} from '../utils/multiplayer';
import { normalizeInstanceAbility } from '../utils/progression';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Required startup connection probe
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export interface CloudSaveData {
  ownerUid: string;
  trainerName: string;
  currentZoneId: string;
  playerPos: { x: number; y: number };
  customization: TrainerCustomization;
  badges: string[];
  defeatedNpcs: string[];
  minedNodes: string[];
  pickedBerries: string[];
  caughtSpeciesIds: number[];
  pokedollars: number;
  gems: number;
  casinoCoins: number;
  pvpElo: number;
  pvpPoints?: number;
  pvpWins: number;
  pvpLosses: number;
  spriteMode: SpriteMode;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  inventoryCounts: Record<string, number>;
  fishingLevel: number;
  fishingExp: number;
  miningLevel: number;
  miningExp: number;
  huntingLevel: number;
  huntingExp: number;
  trainerLevel: number;
  lastGoldRushClaim: number;
  saveVersion?: number;
  claimedRegionStarters?: RegionId[];
  storyIntroSeen?: boolean;
  visitedStoryRegions?: RegionId[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicTrainerCard {
  uid: string;
  trainerName: string;
  elo: number;
  wins: number;
  losses: number;
  badgesCount: number;
  caughtCount: number;
}

function sanitizePokemonForCloud(pk: PokemonInstance): PokemonInstance {
  pk = normalizeInstanceAbility(pk);
  const cleanMoves = (pk.moves || []).slice(0, 4).map((m) => ({
    id: String(m.id),
    name: String(m.name),
    type: m.type,
    category: m.category,
    power: Number(m.power) || 0,
    accuracy: Number(m.accuracy) || 100,
    pp: Number(m.pp) || 0,
    maxPp: Number(m.maxPp) || 1,
    description: String(m.description || ''),
    ...(m.effect ? { effect: m.effect } : {}),
    ...(m.isZMove ? { isZMove: true } : {}),
    ...(m.isSpread ? { isSpread: true } : {}),
    ...(typeof m.priority === 'number' ? { priority: m.priority } : {}),
  }));

  const cleaned: PokemonInstance = {
    uid: String(pk.uid),
    speciesId: Number(pk.speciesId),
    name: String(pk.name),
    level: Math.max(1, Math.min(100, Number(pk.level) || 1)),
    exp: Math.max(0, Number(pk.exp) || 0),
    expToNext: Math.max(1, Number(pk.expToNext) || 40),
    types: pk.types.filter(Boolean) as PokemonInstance['types'],
    stats: { ...pk.stats },
    ivs: { ...pk.ivs },
    evs: { ...pk.evs },
    nature: String(pk.nature || 'Hardy'),
    ability: String(pk.ability || 'Overgrow'),
    isHiddenAbility: Boolean(pk.isHiddenAbility),
    shiny: Boolean(pk.shiny),
    sprite: String(pk.sprite || ''),
    moves: cleanMoves,
    status: pk.status || 'none',
    ot: String(pk.ot || 'Red'),
  };
  if (pk.heldItem) {
    cleaned.heldItem = String(pk.heldItem);
  }
  return cleaned;
}

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function loginWithEmailPassword(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  trainerName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = trainerName.trim().slice(0, 24) || 'Treinador';
  await updateProfile(cred.user, { displayName: cleanName });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-blocking if email verification delivery fails in preview
  }
  return cred.user;
}

export async function logoutFirebase(): Promise<void> {
  // Presença some sozinho no servidor quando o socket fecha (nada de escrita
  // manual no Firestore). O logout só desloga — e nunca trava o botão.
  try {
    await signOut(auth);
  } catch (err) {
    // Sign-out local quase nunca falha; se falhar, segue o fluxo do jogo
    // (o botão de desconectar não pode ficar travado esperando).
    console.error('signOut failed:', err);
  }
}

export const CLOUD_SAVE_VERSION = 2;

/** Normaliza saves antigos (pré-versionamento) para o formato atual. */
function migrateCloudSave(raw: Record<string, unknown>): CloudSaveData {
  const data = raw as unknown as CloudSaveData;
  if (!Array.isArray(data.visitedStoryRegions) || data.visitedStoryRegions.length === 0) {
    data.visitedStoryRegions = ['kanto'];
  }
  data.saveVersion = CLOUD_SAVE_VERSION;
  return data;
}

export async function loadCloudTrainerSave(uid: string): Promise<CloudSaveData | null> {
  const path = `saves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'saves', uid));
    if (!snap.exists()) return null;
    return migrateCloudSave(snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCloudTrainerSave(
  uid: string,
  payload: Omit<CloudSaveData, 'ownerUid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const savePath = `saves/${uid}`;
  const publicPath = `trainers/${uid}`;

  const cleanName = (payload.trainerName || 'Red').trim().slice(0, 24) || 'Red';
  const cleanInventoryCounts: Record<string, number> = {};
  // Cap 450 = teto das rules publicadas (jogo tem 403 itens distintos).
  Object.entries(payload.inventoryCounts || {}).slice(0, 450).forEach(([k, v]) => {
    const num = Math.max(0, Math.floor(Number(v) || 0));
    if (num > 0) cleanInventoryCounts[k.slice(0, 48)] = num;
  });
  // Tetos das rules de save (acima disso o Firestore recusa o save inteiro)
  for (const charm of ['shinycharm', 'huntercharm', 'rarecharm', 'greedcharm', 'luckyegg', 'catchingcharm']) {
    if (cleanInventoryCounts[charm] > 5) cleanInventoryCounts[charm] = 5;
  }
  if (cleanInventoryCounts.masterball > 99) cleanInventoryCounts.masterball = 99;
  if (cleanInventoryCounts.megastone > 12) cleanInventoryCounts.megastone = 12;
  if (cleanInventoryCounts.zcrystal > 12) cleanInventoryCounts.zcrystal = 12;

  const validRegions: RegionId[] = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola'];
  const normalizeRegions = (arr?: RegionId[]): RegionId[] =>
    Array.from(new Set((arr || []).filter((r): r is RegionId => validRegions.includes(r)))).slice(0, 7);

  const normalizedClaimedStarters = normalizeRegions(payload.claimedRegionStarters);
  const normalizedVisitedRegions = normalizeRegions(payload.visitedStoryRegions);

  const normalizedCore = {
    trainerName: cleanName,
    currentZoneId: String(payload.currentZoneId || 'kanto_pallet').slice(0, 64),
    playerPos: {
      x: Math.max(0, Math.min(200, Math.round(Number(payload.playerPos?.x) || 15))),
      y: Math.max(0, Math.min(200, Math.round(Number(payload.playerPos?.y) || 11))),
    },
    customization: {
      name: cleanName,
      skinColor: String(payload.customization?.skinColor || '#f5d0a9').slice(0, 24),
      hairColor: String(payload.customization?.hairColor || '#1e293b').slice(0, 24),
      jacketColor: String(payload.customization?.jacketColor || '#dc2626').slice(0, 24),
      hatStyle: ([
        'classic', 'visor', 'alola', 'beanie', 'bandana', 'fedora',
        'crown', 'beret', 'headphones', 'straw_hat', 'helmet', 'none',
      ].includes(payload.customization?.hatStyle)
        ? payload.customization.hatStyle
        : 'classic') as TrainerCustomization['hatStyle'],
      pantsColor: String(payload.customization?.pantsColor || '#1e3a8a').slice(0, 24),
      shoeColor: String(payload.customization?.shoeColor || '#1e293b').slice(0, 24),
      hairStyle: ([
        'spiky', 'short', 'long', 'ponytail', 'curly',
        'twin_tails', 'mohawk', 'bob', 'braids',
      ].includes(payload.customization?.hairStyle || '')
        ? payload.customization?.hairStyle
        : 'spiky') as NonNullable<TrainerCustomization['hairStyle']>,
      jacketStyle: ([
        'sport', 'hoodie', 'coat', 'vest', 'kimono',
      ].includes(payload.customization?.jacketStyle || '')
        ? payload.customization?.jacketStyle
        : 'sport') as NonNullable<TrainerCustomization['jacketStyle']>,
      faceAccessory: ([
        'none', 'glasses', 'sunglasses', 'goggles', 'scarf', 'bandaid',
      ].includes(payload.customization?.faceAccessory || '')
        ? payload.customization?.faceAccessory
        : 'none') as NonNullable<TrainerCustomization['faceAccessory']>,
      hatColor: String(payload.customization?.hatColor || payload.customization?.jacketColor || '#dc2626').slice(0, 24),
      backpackColor: String(payload.customization?.backpackColor || '#b45309').slice(0, 24),
      eyeColor: String(payload.customization?.eyeColor || '#0f172a').slice(0, 24),
    },
    badges: (payload.badges || []).slice(0, 64).map(String),
    defeatedNpcs: (payload.defeatedNpcs || []).slice(0, 500).map(String),
    minedNodes: (payload.minedNodes || []).slice(0, 500).map(String),
    pickedBerries: (payload.pickedBerries || []).slice(0, 500).map(String),
    caughtSpeciesIds: (payload.caughtSpeciesIds || []).slice(0, 850).map(Number),
    pokedollars: Math.max(0, Math.min(100000000, Math.floor(Number(payload.pokedollars) || 0))),
    gems: Math.max(0, Math.min(10000000, Math.floor(Number(payload.gems) || 0))),
    casinoCoins: Math.max(0, Math.min(10000000, Math.floor(Number(payload.casinoCoins) || 0))),
    pvpElo: Math.max(0, Math.min(5000, Math.floor(Number(payload.pvpElo) || 1200))),
    pvpPoints: Math.max(0, Math.min(1000000, Math.floor(Number(payload.pvpPoints) || 0))),
    pvpWins: Math.max(0, Math.min(100000, Math.floor(Number(payload.pvpWins) || 0))),
    pvpLosses: Math.max(0, Math.min(100000, Math.floor(Number(payload.pvpLosses) || 0))),
    spriteMode: '3d_showdown' as SpriteMode,
    party: (payload.party || []).slice(0, 6).map(sanitizePokemonForCloud),
    pcBox: (payload.pcBox || []).slice(0, 300).map(sanitizePokemonForCloud),
    inventoryCounts: cleanInventoryCounts,
    fishingLevel: Math.max(1, Math.min(100, Math.floor(Number(payload.fishingLevel) || 1))),
    fishingExp: Math.max(0, Math.min(100000000, Math.floor(Number(payload.fishingExp) || 0))),
    miningLevel: Math.max(1, Math.min(100, Math.floor(Number(payload.miningLevel) || 1))),
    miningExp: Math.max(0, Math.min(100000000, Math.floor(Number(payload.miningExp) || 0))),
    huntingLevel: Math.max(1, Math.min(100, Math.floor(Number(payload.huntingLevel) || 1))),
    huntingExp: Math.max(0, Math.min(100000000, Math.floor(Number(payload.huntingExp) || 0))),
    trainerLevel: Math.max(1, Math.min(100, Math.floor(Number(payload.trainerLevel) || 1))),
    lastGoldRushClaim: Math.max(0, Math.min(9999999999999, Math.floor(Number(payload.lastGoldRushClaim) || 0))),
    claimedRegionStarters: normalizedClaimedStarters,
    storyIntroSeen: Boolean(payload.storyIntroSeen),
    visitedStoryRegions: normalizedVisitedRegions.length > 0 ? normalizedVisitedRegions : (['kanto'] as RegionId[]),
  };

  try {
    const saveRef = doc(db, 'saves', uid);
    const existingSnap = await getDoc(saveRef);
    if (!existingSnap.exists()) {
      await setDoc(saveRef, {
        ownerUid: uid,
        ...normalizedCore,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(saveRef, {
        ...normalizedCore,
        saveVersion: deleteField(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, savePath);
  }

  try {
    const trainerRef = doc(db, 'trainers', uid);
    const trainerSnap = await getDoc(trainerRef);
    const publicPayload = {
      trainerName: cleanName,
      elo: normalizedCore.pvpElo,
      wins: normalizedCore.pvpWins,
      losses: normalizedCore.pvpLosses,
      badgesCount: normalizedCore.badges.length,
      caughtCount: normalizedCore.caughtSpeciesIds.length,
      updatedAt: serverTimestamp(),
    };
    if (!trainerSnap.exists()) {
      await setDoc(trainerRef, {
        uid,
        ...publicPayload,
      });
    } else {
      await updateDoc(trainerRef, publicPayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, publicPath);
  }
}

export async function fetchPublicTrainers(): Promise<PublicTrainerCard[]> {
  const path = 'trainers';
  try {
    const q = query(collection(db, path), where('elo', '>=', 0), orderBy('elo', 'desc'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicTrainerCard);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ===== DEV: presente — enviar QUALQUER Pokémon para QUALQUER jogador =====
// O dono (painel 🛠️ DEV) monta o Pokémon localmente e escreve DIRETO no
// save do alvo. Só funciona com as regras especiais do dono no Firestore
// (e-mail do dono no token; só mexe em party/pcBox/caughtSpeciesIds do
// save alvo). Custo: 1 leitura + 1 escrita por presente.

export interface DevGiftTarget {
  uid: string;
  trainerName: string;
}

/** Save novo (padrão do jogo) para alvo que ainda nunca salvou na nuvem. */
function buildDefaultGiftSave(ownerUid: string, trainerName: string) {
  return {
    ownerUid,
    trainerName,
    currentZoneId: 'kanto_pallet',
    playerPos: { x: 15, y: 11 },
    customization: {
      name: trainerName,
      skinColor: '#f5d0a9',
      hairColor: '#1e293b',
      jacketColor: '#dc2626',
      hatStyle: 'classic',
      pantsColor: '#1e3a8a',
      shoeColor: '#292524',
      hairStyle: 'spiky',
      jacketStyle: 'sport',
      faceAccessory: 'none',
      hatColor: '#dc2626',
      backpackColor: '#b45309',
      eyeColor: '#0f172a',
    },
    badges: [] as string[],
    defeatedNpcs: [] as string[],
    minedNodes: [] as string[],
    pickedBerries: [] as string[],
    caughtSpeciesIds: [] as number[],
    pokedollars: 0,
    gems: 0,
    casinoCoins: 0,
    pvpElo: 1200,
    pvpWins: 0,
    pvpLosses: 0,
    spriteMode: '3d_showdown',
    party: [] as PokemonInstance[],
    pcBox: [] as PokemonInstance[],
    inventoryCounts: {} as Record<string, number>,
    fishingLevel: 1,
    fishingExp: 0,
    miningLevel: 1,
    miningExp: 0,
    huntingLevel: 1,
    huntingExp: 0,
    trainerLevel: 1,
    lastGoldRushClaim: 0,
  };
}

/**
 * Acha o jogador pelo NICK (nome do treinador) — exato primeiro, depois
 * case-insensitive. Não importa se a pessoa está online: o presente é
 * gravado no save dela. Retorna null só se TUDO rodou e nada foi achado;
 * se qualquer busca falhar (cota/regras), lança o erro para o chamador
 * traduzir na notificação.
 */
export async function devFindGiftTarget(nick: string): Promise<DevGiftTarget | null> {
  const clean = nick.trim().slice(0, 24);
  if (!clean) return null;
  // Sem sessão as queries são negadas pelas regras (trainers exige login,
  // saves exige isDev) — avisa ANTES, com mensagem que faz sentido.
  if (!auth.currentUser) {
    throw new Error('Faça login na sua conta antes de enviar o presente.');
  }
  let lastError: unknown = null;

  // 0) ID direto (doc id == uid em saves/ e trainers/): o perfil mostra o ID,
  //    então dá pra colar ele no lugar do nick. Erros aqui são só logados —
  //    não estragam a busca por nick que vem depois.
  if (/^[a-zA-Z0-9_-]{6,128}$/.test(clean)) {
    try {
      const [saveSnap, trainerSnap] = await Promise.all([
        getDoc(doc(db, 'saves', clean)),
        getDoc(doc(db, 'trainers', clean)),
      ]);
      if (saveSnap.exists()) {
        const s = saveSnap.data();
        return { uid: clean, trainerName: String(s.trainerName || clean).slice(0, 24) };
      }
      if (trainerSnap.exists()) {
        const t = trainerSnap.data() as Partial<PublicTrainerCard>;
        return { uid: clean, trainerName: String(t.trainerName || clean).slice(0, 24) };
      }
    } catch (err) {
      console.error('DEV: busca por ID falhou (seguindo para nick)', err);
    }
  }

  // 1) exato em trainers (a regra antiga já permite ler essa coleção)
  try {
    const snap = await getDocs(
      query(collection(db, 'trainers'), where('trainerName', '==', clean), limit(1))
    );
    const hit = snap.docs[0];
    if (hit) {
      const t = hit.data() as Partial<PublicTrainerCard>;
      if (t.uid) return { uid: String(t.uid), trainerName: clean };
    }
  } catch (err) {
    lastError = err;
    console.error('DEV: busca por nick (trainers) falhou', err);
  }

  // 2) case-insensitive varrendo os cards públicos
  try {
    const snap = await getDocs(query(collection(db, 'trainers'), limit(200)));
    const lower = clean.toLowerCase();
    for (const d of snap.docs) {
      const t = d.data() as Partial<PublicTrainerCard>;
      if (t.uid && String(t.trainerName || '').toLowerCase() === lower) {
        return { uid: String(t.uid), trainerName: String(t.trainerName).slice(0, 24) };
      }
    }
  } catch (err) {
    lastError = err;
    console.error('DEV: varredura de nick (trainers) falhou', err);
  }

  // 3) saves (cobre quem tem save mas nunca publicou card — regra do dev)
  try {
    const snap = await getDocs(
      query(collection(db, 'saves'), where('trainerName', '==', clean), limit(1))
    );
    const hit = snap.docs[0];
    if (hit) {
      const s = hit.data();
      return {
        uid: String(s.ownerUid || hit.id),
        trainerName: String(s.trainerName || clean).slice(0, 24),
      };
    }
  } catch (err) {
    lastError = err;
    console.error('DEV: busca por nick (saves) falhou', err);
  }

  if (lastError) throw lastError;
  return null;
}

/**
 * Entrega um presente (Pokémon) no save de OUTRO jogador — funciona com a
 * pessoa OFFLINE (grava direto no save dela). Prioridade: se a party dela
 * está vazia, entra na party (senão ela fica sem time); senão vai pro PC
 * Box; se o box estourar, volta pra party se ainda couber.
 * Se o alvo ainda não tem save, cria um novo já com o presente.
 * Retorna onde o Pokémon entrou.
 */
export async function devSendPokemonToUser(
  targetUid: string,
  targetName: string,
  mon: PokemonInstance
): Promise<'party' | 'pc'> {
  const ref = doc(db, 'saves', targetUid);
  const clean = sanitizePokemonForCloud(mon);
  // Transação: se a pessoa salvar (ou outro presente chegar) entre a leitura
  // e a escrita, NADA é perdido — antes, o getDoc→setDoc cego podia apagar
  // o save inteiro do alvo.
  let slot: 'party' | 'pc' = 'pc';
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists()) {
      const data = snap.data() as CloudSaveData;
      const party = (data.party || []).slice(0, 6);
      const pcBox = (data.pcBox || []).slice(0, 300);
      if (party.length === 0) {
        party.push(clean);
        slot = 'party';
      } else if (pcBox.length < 300) {
        pcBox.push(clean);
        slot = 'pc';
      } else if (party.length < 6) {
        party.push(clean);
        slot = 'party';
      } else {
        throw new Error('Sem espaço: a party (6) e o PC Box (300) do alvo estão cheios.');
      }
      const caught: number[] = data.caughtSpeciesIds || [];
      tx.update(ref, {
        party,
        pcBox,
        caughtSpeciesIds: caught.includes(clean.speciesId) ? caught : [...caught, clean.speciesId],
        // Campo legado, se existir: remove junto (as regras do dono permitem).
        saveVersion: deleteField(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    // Alvo registrado mas sem save na nuvem: cria um novo já com o presente
    // na party (save novo sem time deixaria a pessoa travada no jogo).
    const base = buildDefaultGiftSave(targetUid, targetName.slice(0, 24) || 'Treinador');
    base.party = [clean];
    base.caughtSpeciesIds = [clean.speciesId];
    slot = 'party';
    tx.set(ref, {
      ...base,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return slot;
}

export type SupportKind = 'doacao' | 'contato';

/**
 * Formulário público "Me paga um café (sem leite)" da tela inicial.
 * Grava em `support_inbox` (Firestore): qualquer visitante consegue
 * CRIAR (inclusive convidado sem login), mas só a conta DEV lê
 * (rules: get/list só isDev). O destino nunca é exibido na tela.
 */
export async function sendSupportMessage(input: {
  name: string;
  contact: string;
  kind: SupportKind;
  amount?: string;
  message?: string;
}): Promise<void> {
  const name = input.name.trim().slice(0, 32) || 'Treinador';
  const contact = input.contact.trim().slice(0, 80);
  if (contact.length < 3) {
    throw new Error('Deixe um Discord ou e-mail válido pra te chamarmos.');
  }
  const amount = (input.amount || '').trim().slice(0, 32);
  const message = (input.message || '').trim().slice(0, 500);
  await addDoc(collection(db, 'support_inbox'), {
    name,
    contact,
    kind: input.kind,
    ...(amount ? { amount } : {}),
    ...(message ? { message } : {}),
    createdAt: serverTimestamp(),
  });
}

export interface ChatMessage {
  id?: string;
  senderName: string;
  text: string;
  uid: string;
  createdAt: number;
}

// Chat global e presença de jogadores NÃO vivem mais no Firestore: foram para
// o servidor próprio (/ws/realtime) para não gastar a cota diária (20K
// escritas/dia no plano grátis) — quando estourava, chat/save/troca morriam
// juntos. Mantidos aqui apenas os tipos usados por trade/mercado.

export interface OnlinePresence {
  uid: string;
  username: string;
  x: number;
  y: number;
  zoneId: string;
  region: string;
  lastSeen: number;
  /** Visual compacto do treinador (mesmo campo do protocolo realtime). */
  style?: Record<string, string>;
}

// updateOnlinePresence/removeOnlinePresence/subscribeZonePresences/
// subscribeAllPresences: removidos — presença agora é broadcast do servidor
// próprio (/ws/realtime), sem escrita por heartbeat e sem cota.

export interface TradeSession {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: 'invite' | 'offered' | 'confirmed' | 'done' | 'declined';
  fromOffer: PokemonInstance | null;
  toOffer: PokemonInstance | null;
  fromItem: { id: string; name: string; count: number } | null;
  toItem: { id: string; name: string; count: number } | null;
  fromMoney: number;
  toMoney: number;
  fromAccept: boolean;
  toAccept: boolean;
  fromApplied?: boolean;
  toApplied?: boolean;
  createdAt: number;
  updatedAt: number;
}

export async function createTradeSession(
  fromUid: string,
  fromName: string,
  toUid: string,
  toName: string
): Promise<string> {
  const ref = doc(collection(db, 'trades'));
  await setDoc(ref, {
    id: ref.id,
    fromUid,
    fromName: fromName.slice(0, 32),
    toUid,
    toName: toName.slice(0, 32),
    status: 'invite',
    fromOffer: null,
    toOffer: null,
    fromItem: null,
    toItem: null,
    fromMoney: 0,
    toMoney: 0,
    fromAccept: false,
    toAccept: false,
    fromApplied: false,
    toApplied: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return ref.id;
}

export function subscribeTradeSession(id: string, onTrade: (trade: TradeSession | null) => void) {
  let unsub: (() => void) | null = null;
  let stopped = false;
  let timer: number | undefined;
  const start = () => {
    if (stopped) return;
    try {
      unsub = onSnapshot(
        doc(db, 'trades', id),
        (snap) => {
          if (!snap.exists()) {
            onTrade(null);
            return;
          }
          onTrade({ ...(snap.data() as TradeSession), id: snap.id });
        },
        (err) => {
          // Listener caiu: reassina em 2s em vez de congelar a caixinha
          console.error('Trade sync error (reassinando):', err);
          timer = window.setTimeout(start, 2000);
        }
      );
    } catch (err) {
      console.error('Trade subscribe error (reassinando):', err);
      timer = window.setTimeout(start, 2000);
    }
  };
  start();
  return () => {
    stopped = true;
    if (timer) window.clearTimeout(timer);
    if (unsub) unsub();
  };
}

const staleTradeCleanup = new Set<string>();

export function subscribeIncomingTrades(uid: string, onTrades: (trades: TradeSession[]) => void) {
  try {
    // Sem orderBy no servidor (evita índice composto): filtra e ordena no cliente.
    // O convite exibido é SEMPRE o mais recente — nunca um abandonado.
    const q = query(collection(db, 'trades'), where('toUid', '==', uid), limit(25));
    return onSnapshot(
      q,
      (snap) => {
        const list: TradeSession[] = [];
        const now = Date.now();
        snap.forEach((d) => {
          const t = { ...(d.data() as TradeSession), id: d.id };
          if (t.status !== 'invite') return;
          if (now - (t.createdAt || 0) > 5 * 60 * 1000) {
            // Convite abandonado: some da frente e é apagado (best-effort)
            if (!staleTradeCleanup.has(t.id)) {
              staleTradeCleanup.add(t.id);
              void deleteDoc(d.ref).catch(() => undefined);
            }
            return;
          }
          list.push(t);
        });
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onTrades(list);
      },
      () => onTrades([])
    );
  } catch {
    return () => {};
  }
}

export async function clearStaleTradesBetween(myUid: string, otherUid: string): Promise<void> {
  try {
    const q = query(collection(db, 'trades'), where('fromUid', '==', myUid), limit(10));
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs
        .filter((d) => {
          const data = d.data();
          return (
            data.toUid === otherUid &&
            (data.status === 'invite' || data.status === 'offered' || data.status === 'confirmed')
          );
        })
        .map((d) => deleteDoc(d.ref).catch(() => undefined))
    );
  } catch {
    /* limpeza best-effort */
  }
}

export async function declineOtherInvites(uid: string, keepId: string, fromUid: string): Promise<void> {
  try {
    const q = query(collection(db, 'trades'), where('toUid', '==', uid), limit(10));
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs
        .filter((d) => d.id !== keepId && d.data().status === 'invite' && d.data().fromUid === fromUid)
        .map((d) => deleteDoc(d.ref).catch(() => undefined))
    );
  } catch {
    /* limpeza best-effort */
  }
}

export async function updateTradeSession(id: string, patch: Partial<TradeSession>): Promise<void> {
  const wire: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    wire[k] = v;
  }
  if ('fromOffer' in wire) wire.fromOffer = cleanTradeOffer(wire.fromOffer as PokemonInstance | null);
  if ('toOffer' in wire) wire.toOffer = cleanTradeOffer(wire.toOffer as PokemonInstance | null);
  delete wire.fromOfferJson;
  delete wire.toOfferJson;
  for (const k of ['fromItem', 'toItem'] as const) {
    const it = wire[k] as { id?: unknown; name?: unknown; count?: unknown } | null;
    if (it) wire[k] = { id: String(it.id || ''), name: String(it.name || ''), count: Math.max(1, Math.floor(Number(it.count) || 1)) };
  }
  for (const k of ['fromMoney', 'toMoney'] as const) {
    if (k in wire) wire[k] = Math.max(0, Math.floor(Number(wire[k]) || 0));
  }
  wire.updatedAt = Date.now();
  const cleanWire = JSON.parse(JSON.stringify(wire)) as Record<string, unknown>;
  const ref = doc(db, 'trades', id);
  await updateDoc(ref, cleanWire);
}

export async function claimTradeCompletion(id: string, participantUid: string): Promise<boolean> {
  // Sem leitura de `presences` aqui: esses documentos não existem mais
  // (presença é do servidor /ws/realtime). A validação "os dois no mesmo
  // PokéCenter e online" acontece no App, antes de chamar esta transação,
  // usando a presença vinda do snapshot do socket — mantém a regra sem
  // leitura/escrita extra no Firestore (a cota é só do save).
  const tradeRef = doc(db, 'trades', id);
  return runTransaction(db, async (tx) => {
    const tradeSnap = await tx.get(tradeRef);
    if (!tradeSnap.exists()) return false;
    const trade = tradeSnap.data() as TradeSession;
    const claim = getTradeCompletionClaim(trade, participantUid);
    if (!claim) return false;

    tx.update(tradeRef, {
      [claim.appliedField]: true,
      status: claim.status,
      updatedAt: Date.now(),
    });
    return true;
  });
}

export async function deleteTradeSession(id: string): Promise<void> {
  try {
    const { deleteDoc } = await import('firebase/firestore');
    await deleteDoc(doc(db, 'trades', id));
  } catch {
    /* ignora */
  }
}

export function subscribeGlobalMarketListings(
  onListings: (listings: MarketplaceListing[]) => void
) {
  const path = 'market_listings';
  if (!auth.currentUser) {
    return () => {};
  }
  try {
    const q = query(collection(db, path), where('status', '==', 'active'), limit(120));
    return onSnapshot(
      q,
      (snap) => {
        const list: MarketplaceListing[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as MarketplaceListing;
          list.push({ ...data, id: docSnap.id });
        });
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onListings(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
  } catch (err) {
    console.error('Failed to subscribe global marketplace:', err);
    return () => {};
  }
}

export async function createGlobalMarketListing(input: {
  sellerName: string;
  type: 'pokemon' | 'item';
  pokemon?: PokemonInstance;
  item?: { id: string; name: string; count: number; icon: string; description: string };
  price: number;
  currency: 'pokedollars' | 'gems';
}): Promise<MarketplaceListing> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Faça login online para anunciar no Marketplace Global.');
  }
  const listingId = `mkt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `market_listings/${listingId}`;
  const now = Date.now();
  const cleanSeller = input.sellerName.trim().slice(0, 32) || 'Treinador';
  const cleanPrice = Math.max(1, Math.min(100000000, Math.floor(input.price)));

  const docPayload: MarketplaceListing = {
    id: listingId,
    sellerUid: user.uid,
    sellerName: cleanSeller,
    type: input.type,
    price: cleanPrice,
    currency: input.currency,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    ...(input.type === 'pokemon' && input.pokemon
      ? { pokemon: sanitizePokemonForCloud(input.pokemon) }
      : {}),
    ...(input.type === 'item' && input.item
      ? {
          item: {
            id: String(input.item.id).slice(0, 48),
            name: String(input.item.name).slice(0, 64),
            count: Math.max(1, Math.min(999, Math.floor(input.item.count))),
            icon: String(input.item.icon || '📦').slice(0, 16),
            description: String(input.item.description || '').slice(0, 300),
          },
        }
      : {}),
  };

  try {
    await setDoc(doc(db, 'market_listings', listingId), docPayload);
    return docPayload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/**
 * Anúncio fixo do DEV: Ralts Timid shiny Nv.50 por 500 PokéDollars no
 * Marketplace Global (presente de teste pra um jogador específico comprar).
 * ID determinístico: se o doc já existe (ativo, vendido ou cancelado) NÃO
 * recria — o anúncio é único e some do market quando comprado.
 * Retorna 'created' se anunciou agora, 'exists' se já estava lá.
 */
export const DEV_RALTS_LISTING_ID = 'dev_ralts_timid_shiny_50';
export const DEV_RALTS_LISTING_PRICE = 500;

export async function ensureDevRaltsListing(
  sellerName: string,
  pokemon: PokemonInstance
): Promise<'created' | 'exists'> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Faça login na conta DEV para anunciar o Ralts.');
  }
  const listingId = DEV_RALTS_LISTING_ID;
  const listingRef = doc(db, 'market_listings', listingId);
  const snap = await getDoc(listingRef);
  if (snap.exists()) return 'exists';

  const now = Date.now();
  const payload: MarketplaceListing = {
    id: listingId,
    sellerUid: user.uid,
    sellerName: sellerName.trim().slice(0, 32) || 'DEV',
    type: 'pokemon',
    pokemon: sanitizePokemonForCloud(pokemon),
    price: DEV_RALTS_LISTING_PRICE,
    currency: 'pokedollars',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(listingRef, payload);
  return 'created';
}

export async function cancelGlobalMarketListing(listingId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Autenticação necessária para cancelar anúncio.');
  }
  const path = `market_listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'market_listings', listingId), {
      status: 'cancelled',
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function purchaseGlobalMarketListing(
  listingId: string,
  buyerName: string
): Promise<MarketplaceListing> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Autenticação necessária para comprar no Marketplace Global.');
  }
  const path = `market_listings/${listingId}`;
  const cleanBuyer = buyerName.trim().slice(0, 32) || 'Treinador';

  try {
    return await runTransaction(db, async (tx) => {
      const listingRef = doc(db, 'market_listings', listingId);
      const snap = await tx.get(listingRef);
      if (!snap.exists()) {
        throw new Error('Este anúncio não existe mais.');
      }
      const data = snap.data() as MarketplaceListing;
      if (data.status !== 'active') {
        throw new Error('Este anúncio já foi vendido ou cancelado por outro jogador.');
      }
      if (!data.sellerUid || data.sellerUid === user.uid) {
        throw new Error('Você não pode comprar o seu próprio anúncio.');
      }

      const now = Date.now();
      tx.update(listingRef, {
        status: 'sold',
        buyerUid: user.uid,
        buyerName: cleanBuyer,
        updatedAt: now,
      });

      const summary =
        data.type === 'pokemon' && data.pokemon
          ? `${data.pokemon.name} (Nv.${data.pokemon.level})`
          : data.item
          ? `${data.item.count}x ${data.item.name}`
          : 'Anúncio Marketplace';

      const payoutRef = doc(db, 'market_payouts', listingId);
      const payoutPayload: MarketPayout = {
        id: listingId,
        listingId,
        sellerUid: data.sellerUid,
        buyerUid: user.uid,
        buyerName: cleanBuyer,
        amount: data.price,
        currency: data.currency,
        summary: summary.slice(0, 120),
        claimed: false,
        createdAt: now,
      };
      tx.set(payoutRef, payoutPayload);

      return {
        ...data,
        id: listingId,
        status: 'sold',
        buyerUid: user.uid,
        buyerName: cleanBuyer,
        updatedAt: now,
      };
    });
  } catch (err) {
    if (err instanceof Error && (err.message.includes('anúncio') || err.message.includes('próprio'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeUnclaimedMarketPayouts(
  uid: string,
  onUnclaimed: (payouts: MarketPayout[]) => void
) {
  const path = 'market_payouts';
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return () => {};
  }
  try {
    const q = query(collection(db, path), where('sellerUid', '==', uid), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const unclaimed: MarketPayout[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as MarketPayout;
          if (!data.claimed) {
            unclaimed.push({ ...data, id: docSnap.id });
          }
        });
        onUnclaimed(unclaimed);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
  } catch (err) {
    console.error('Failed to subscribe market payouts:', err);
    return () => {};
  }
}

export async function markMarketPayoutClaimed(payoutId: string): Promise<void> {
  const path = `market_payouts/${payoutId}`;
  try {
    await updateDoc(doc(db, 'market_payouts', payoutId), {
      claimed: true,
      claimedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}


