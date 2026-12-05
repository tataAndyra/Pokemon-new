import { ElementType } from '../types/game';

export interface SpriteTrimMetrics {
  naturalWidth: number;
  naturalHeight: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  trimWidth: number;
  trimHeight: number;
  centerXFrac: number;
  bottomFrac: number;
  widthFrac: number;
  heightFrac: number;
  isFallback?: boolean;
}

const FALLBACK_METRICS: SpriteTrimMetrics = {
  naturalWidth: 120,
  naturalHeight: 120,
  minX: 10,
  minY: 10,
  maxX: 110,
  maxY: 110,
  trimWidth: 100,
  trimHeight: 100,
  centerXFrac: 0.5,
  bottomFrac: 0.92,
  widthFrac: 0.84,
  heightFrac: 0.84,
  isFallback: true,
};

function buildProportionalFallback(natW: number, natH: number): SpriteTrimMetrics {
  const safeW = Math.max(1, natW || 120);
  const safeH = Math.max(1, natH || 120);
  const minX = Math.round(safeW * 0.08);
  const maxX = Math.round(safeW * 0.92);
  const minY = Math.round(safeH * 0.08);
  const maxY = Math.round(safeH * 0.92);
  return {
    naturalWidth: safeW,
    naturalHeight: safeH,
    minX,
    minY,
    maxX,
    maxY,
    trimWidth: Math.max(1, maxX - minX),
    trimHeight: Math.max(1, maxY - minY),
    centerXFrac: 0.5,
    bottomFrac: 0.92,
    widthFrac: 0.84,
    heightFrac: 0.84,
    isFallback: true,
  };
}

const metricsCache = new Map<string, SpriteTrimMetrics>();
const pendingLoads = new Map<string, Promise<SpriteTrimMetrics>>();

// Species that naturally float/fly above the ground rather than standing on paws/feet
const FLOATING_SPECIES_IDS = new Set<number>([
  12,  // Butterfree
  16,  // Pidgey
  92,  // Gastly
  94,  // Gengar
  130, // Gyarados (hovering serpent pose in artwork)
  149, // Dragonite
  150, // Mewtwo
  249, // Lugia
  282, // Gardevoir
  374, // Beldum
  376, // Metagross (hover mode in artwork)
  384, // Rayquaza
  635, // Hydreigon
  637, // Volcarona
  643, // Reshiram
  663, // Talonflame
  679, // Honedge
  681, // Aegislash
  733, // Toucannon
  785, // Tapu Koko
]);

export function isAirborneSpecies(
  speciesId: number,
  types: readonly (ElementType | undefined)[]
): boolean {
  if (speciesId === 716) return false;
  if (FLOATING_SPECIES_IDS.has(speciesId)) return true;
  return types.includes('Flying') || types.includes('Ghost');
}

export function measureImageBounds(img: HTMLImageElement): SpriteTrimMetrics {
  const natW = img.naturalWidth || 120;
  const natH = img.naturalHeight || 120;
  const sampleSize = 128;
  const scaleX = natW / sampleSize;
  const scaleY = natH / sampleSize;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return buildProportionalFallback(natW, natH);

    ctx.clearRect(0, 0, sampleSize, sampleSize);
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    let sMinX = sampleSize;
    let sMinY = sampleSize;
    let sMaxX = -1;
    let sMaxY = -1;

    for (let y = 0; y < sampleSize; y++) {
      for (let x = 0; x < sampleSize; x++) {
        const alpha = data[(y * sampleSize + x) * 4 + 3];
        if (alpha > 18) {
          if (x < sMinX) sMinX = x;
          if (x > sMaxX) sMaxX = x;
          if (y < sMinY) sMinY = y;
          if (y > sMaxY) sMaxY = y;
        }
      }
    }

    if (sMaxX < sMinX || sMaxY < sMinY) {
      return buildProportionalFallback(natW, natH);
    }

    const minX = Math.max(0, Math.floor(sMinX * scaleX));
    const minY = Math.max(0, Math.floor(sMinY * scaleY));
    const maxX = Math.min(natW, Math.ceil((sMaxX + 1) * scaleX));
    const maxY = Math.min(natH, Math.ceil((sMaxY + 1) * scaleY));
    const trimWidth = Math.max(1, maxX - minX);
    const trimHeight = Math.max(1, maxY - minY);

    return {
      naturalWidth: natW,
      naturalHeight: natH,
      minX,
      minY,
      maxX,
      maxY,
      trimWidth,
      trimHeight,
      centerXFrac: (minX + maxX) / 2 / natW,
      bottomFrac: maxY / natH,
      widthFrac: trimWidth / natW,
      heightFrac: trimHeight / natH,
      isFallback: false,
    };
  } catch {
    return buildProportionalFallback(natW, natH);
  }
}

export function loadSpriteMetrics(url: string): Promise<SpriteTrimMetrics> {
  const cached = metricsCache.get(url);
  if (cached) return Promise.resolve(cached);

  const existing = pendingLoads.get(url);
  if (existing) return existing;

  const promise = new Promise<SpriteTrimMetrics>((resolve) => {
    const finish = (m: SpriteTrimMetrics) => {
      metricsCache.set(url, m);
      pendingLoads.delete(url);
      resolve(m);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      finish(measureImageBounds(img));
    };
    img.onerror = () => {
      // Retry without crossOrigin so browser-cached non-CORS sprites still report exact naturalWidth & naturalHeight
      const fallbackImg = new Image();
      fallbackImg.referrerPolicy = 'no-referrer';
      fallbackImg.onload = () => {
        finish(buildProportionalFallback(fallbackImg.naturalWidth, fallbackImg.naturalHeight));
      };
      fallbackImg.onerror = () => {
        pendingLoads.delete(url);
        resolve(FALLBACK_METRICS);
      };
      fallbackImg.src = url;
    };
    img.src = url;
  });

  pendingLoads.set(url, promise);
  return promise;
}

export function getCachedSpriteMetrics(url: string): SpriteTrimMetrics | undefined {
  return metricsCache.get(url);
}
