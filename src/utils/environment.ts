import type { WorldMapZone } from '../types/game';

/** Clima ambiente de uma zona (fora de interiores). */
export type WeatherKind = 'none' | 'rain' | 'fog' | 'sandstorm' | 'snow' | 'sun';
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

/**
 * Mapa de clima por zona. Só entra aqui o que é "canônico" de cada lugar:
 * deserto de Unova, Safari de Kanto, topo do Monte Chimney, neve de Sinnoh/Kalos,
 * névoa de Lavender/Eterna, etc. Zonas fora da lista usam a paleta como fallback.
 */
const ZONE_WEATHER: Record<string, WeatherKind> = {
  // Neve / gelo
  sinnoh_snowpoint: 'snow',
  sinnoh_coronet: 'snow',
  sinnoh_league: 'snow',
  sinnoh_route209: 'snow',
  kalos_snowbelle: 'snow',
  kalos_league: 'snow',
  johto_ice_path: 'snow',
  // Deserto / tempestade de areia
  unova_route4: 'sandstorm',
  kanto_safari_zone: 'sandstorm',
  alola_poni: 'sandstorm',
  // Chuva / trópicos
  hoenn_route101: 'rain',
  hoenn_lilycove: 'rain',
  alola_melemele: 'rain',
  alola_brooklet: 'rain',
  sevii_two_island: 'rain',
  johto_route29: 'rain',
  // Névoa
  kanto_lavender: 'fog',
  kanto_pokemon_tower_1f: 'fog',
  kanto_pokemon_tower_2f: 'fog',
  kanto_pokemon_tower_3f: 'fog',
  kanto_pokemon_tower_roof: 'fog',
  johto_burned_tower: 'fog',
  sinnoh_eterna_forest: 'fog',
  johto_ilex: 'fog',
  kanto_viridian_forest: 'fog',
  // Sol quente / calor vulcânico
  kanto_cinnabar: 'sun',
  hoenn_chimney: 'sun',
  hoenn_sootopolis: 'sun',
  kanto_cinnabar_mansion_1f: 'sun',
  kanto_cinnabar_mansion_2f: 'sun',
  kanto_cinnabar_mansion_b1f: 'sun',
};

/** Fallback pela paleta da zona quando ela não está no mapa explícito. */
function weatherFromPalette(zone: WorldMapZone): WeatherKind {
  switch (zone.palette?.ambient) {
    case 'snow':
      return 'snow';
    case 'mist':
      return 'fog';
    case 'sparks':
      return 'sun';
    case 'sunlight':
      return 'sun';
    default:
      return 'none';
  }
}

// ===== Overrides do painel DEV (não mexem em dados salvos) =====
let phaseOverride: DayPhase | null = null;
let weatherOverride: WeatherKind | 'auto' = 'auto';
let loaded = false;

function loadOverrides() {
  if (loaded) return;
  loaded = true;
  try {
    const p = localStorage.getItem('pkm_env_phase_override');
    if (p === 'dawn' || p === 'day' || p === 'dusk' || p === 'night') phaseOverride = p;
    const w = localStorage.getItem('pkm_env_weather_override');
    if (w === 'rain' || w === 'fog' || w === 'sandstorm' || w === 'snow' || w === 'sun' || w === 'none') {
      weatherOverride = w;
    }
  } catch {
    /* localStorage indisponível: segue automático */
  }
}

export function setEnvironmentOverride(next: { phase?: DayPhase | null; weather?: WeatherKind | 'auto' }) {
  loadOverrides();
  if (next.phase !== undefined) phaseOverride = next.phase;
  if (next.weather !== undefined) weatherOverride = next.weather;
  try {
    if (phaseOverride) localStorage.setItem('pkm_env_phase_override', phaseOverride);
    else localStorage.removeItem('pkm_env_phase_override');
    if (weatherOverride !== 'auto') localStorage.setItem('pkm_env_weather_override', weatherOverride);
    else localStorage.removeItem('pkm_env_weather_override');
  } catch {
    /* ignora */
  }
}

export function getEnvironmentOverride(): { phase: DayPhase | null; weather: WeatherKind | 'auto' } {
  loadOverrides();
  return { phase: phaseOverride, weather: weatherOverride };
}

/** Fase do dia. Usa o relógio local por padrão (o DEV pode forçar). */
export function getDayPhase(now = new Date()): DayPhase {
  loadOverrides();
  if (phaseOverride) return phaseOverride;
  const h = now.getHours() + now.getMinutes() / 60;
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 19.5) return 'dusk';
  return 'night';
}

/** Clima efetivo da zona, respeitando o override do DEV. */
export function resolveZoneWeather(zone: WorldMapZone): WeatherKind {
  loadOverrides();
  if (!zone || zone.isInterior) return 'none';
  if (weatherOverride !== 'auto') return weatherOverride;
  return ZONE_WEATHER[zone.id] ?? weatherFromPalette(zone);
}
