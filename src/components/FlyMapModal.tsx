import React, { useState } from 'react';
import { WORLD_ZONES, ZONE_ORDER } from '../data/worldMaps';
import { getZoneHighlights } from '../data/interiors';
import { BADGES, POKEMON_SPECIES, REGION_LABELS } from '../data/pokemonData';
import { RegionId, WorldMapZone } from '../types/game';
import { sound } from '../utils/audio';
import { useUiLanguage, UiLanguage } from '../utils/i18n';
import { Map as MapIcon, Lock, Navigation, Trophy, Compass, X } from 'lucide-react';

interface Props {
  currentZoneId: string;
  badges: string[];
  defeatedNpcs: string[];
  ownedItemIds: string[];
  /** Zona de destino da questline (destacada no mapa). */
  objectiveZoneId?: string | null;
  onFlyToZone: (zoneId: string) => void;
  onClose: () => void;
}

const REGION_ORDER: RegionId[] = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola'];

interface RegionMapNode {
  zoneId: string;
  x: number;
  y: number;
  kind: 'route' | 'gym' | 'league';
  shortLabel?: string;
  labelPos?: 'bottom' | 'top';
  compact?: boolean;
}

interface RegionGeoConfig {
  bg: string;
  landPath: string;
  landFill: string;
  landStroke: string;
  accentPath: string;
  seaPath?: string;
  nodes: RegionMapNode[];
}

function getRegionMaps(uiLang: UiLanguage): Record<RegionId, RegionGeoConfig> {
  return {
  kanto: {
    bg: 'from-sky-950 via-cyan-950 to-slate-950',
    landPath:
      'M40,66 Q145,26 285,38 L525,44 Q572,62 566,144 Q562,238 498,274 L416,314 Q356,312 318,274 Q282,258 260,236 L220,248 Q186,258 148,252 Q118,236 112,196 Q62,186 40,136 Z M108,298 Q138,284 168,300 Q176,328 140,338 Q102,332 108,298 Z M436,330 Q452,316 470,328 Q476,346 456,352 Q438,348 436,330 Z M486,338 Q504,326 520,338 Q524,356 502,358 Q484,354 486,338 Z M534,326 Q552,314 568,326 Q572,344 552,350 Q534,346 534,326 Z',
    landFill: '#14532d',
    landStroke: '#4ade80',
    accentPath:
      'M148,238 L148,162 L148,72 L356,74 L388,38 M356,74 L474,92 L502,158 M148,162 L64,96 M356,74 L356,158 L356,238 L502,238 L502,158 M246,158 L502,158 M246,158 L278,242 L384,294 L316,294 M384,294 L502,238',
    seaPath: 'M148,238 L138,318 L258,316 L384,294 M356,238 L452,334',
    nodes: [
      { zoneId: 'kanto_indigo', x: 64, y: 96, kind: 'league', shortLabel: uiLang === 'en' ? 'Indigo Plateau' : 'Planalto Índigo', labelPos: 'top' },
      { zoneId: 'kanto_route22_victory', x: 104, y: 132, kind: 'route', shortLabel: uiLang === 'en' ? 'Routes 22–23 & Victory' : 'Rotas 22–23 & Victory', labelPos: 'top', compact: true },
      { zoneId: 'kanto_pewter', x: 148, y: 72, kind: 'gym', shortLabel: 'Pewter', labelPos: 'top' },
      { zoneId: 'kanto_viridian_forest', x: 148, y: 118, kind: 'route', shortLabel: uiLang === 'en' ? 'Viridian Forest' : 'Floresta Viridian', labelPos: 'top', compact: true },
      { zoneId: 'kanto_viridian', x: 148, y: 162, kind: 'gym', shortLabel: 'Viridian', labelPos: 'bottom' },
      { zoneId: 'kanto_route1', x: 148, y: 200, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 1' : 'Rota 1', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_pallet', x: 148, y: 238, kind: 'route', shortLabel: 'Pallet Town', labelPos: 'bottom' },
      { zoneId: 'kanto_route21', x: 143, y: 278, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 21 Sea' : 'Rota 21 Mar', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_cinnabar', x: 138, y: 318, kind: 'gym', shortLabel: 'Cinnabar', labelPos: 'bottom' },
      { zoneId: 'kanto_route3', x: 202, y: 72, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 3' : 'Rota 3', labelPos: 'top', compact: true },
      { zoneId: 'kanto_mt_moon', x: 252, y: 72, kind: 'route', shortLabel: uiLang === 'en' ? 'Mt. Moon' : 'Monte Moon', labelPos: 'top', compact: true },
      { zoneId: 'kanto_route4', x: 302, y: 73, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 4' : 'Rota 4', labelPos: 'top', compact: true },
      { zoneId: 'kanto_cerulean', x: 356, y: 74, kind: 'gym', shortLabel: 'Cerulean', labelPos: 'top' },
      { zoneId: 'kanto_nugget_cape', x: 388, y: 38, kind: 'route', shortLabel: uiLang === 'en' ? 'Nugget Bridge & Bill' : 'Ponte Pepita & Bill', labelPos: 'top', compact: true },
      { zoneId: 'kanto_rock_tunnel', x: 474, y: 92, kind: 'route', shortLabel: uiLang === 'en' ? 'Rock Tunnel & Power Plant' : 'Túnel Rocha & Usina', labelPos: 'top', compact: true },
      { zoneId: 'kanto_route9_10', x: 440, y: 120, kind: 'route', shortLabel: uiLang === 'en' ? 'Routes 9–10' : 'Rotas 9–10', labelPos: 'top', compact: true },
      { zoneId: 'kanto_route5', x: 356, y: 116, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 5' : 'Rota 5', labelPos: 'top', compact: true },
      { zoneId: 'kanto_saffron', x: 356, y: 158, kind: 'gym', shortLabel: 'Saffron', labelPos: 'top' },
      { zoneId: 'kanto_route6', x: 356, y: 198, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 6' : 'Rota 6', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_vermilion', x: 356, y: 238, kind: 'gym', shortLabel: 'Vermilion', labelPos: 'bottom' },
      { zoneId: 'kanto_route7', x: 300, y: 158, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 7' : 'Rota 7', labelPos: 'top', compact: true },
      { zoneId: 'kanto_celadon', x: 246, y: 158, kind: 'gym', shortLabel: 'Celadon', labelPos: 'top' },
      { zoneId: 'kanto_cycling_road', x: 278, y: 242, kind: 'route', shortLabel: uiLang === 'en' ? 'Cycling Road (16–18)' : 'Ciclovia (16–18)', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_route8', x: 428, y: 158, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 8' : 'Rota 8', labelPos: 'top', compact: true },
      { zoneId: 'kanto_lavender', x: 502, y: 158, kind: 'route', shortLabel: 'Lavender', labelPos: 'top' },
      { zoneId: 'kanto_route11', x: 426, y: 238, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 11 & Diglett' : 'Rota 11 & Diglett', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_route12_15', x: 502, y: 238, kind: 'route', shortLabel: uiLang === 'en' ? 'Silence Bridge (12–15)' : 'Ponte Silêncio (12–15)', labelPos: 'bottom', compact: true },
      { zoneId: 'kanto_fuchsia', x: 384, y: 294, kind: 'gym', shortLabel: 'Fuchsia', labelPos: 'bottom' },
      { zoneId: 'kanto_safari_zone', x: 316, y: 294, kind: 'route', shortLabel: uiLang === 'en' ? 'Safari Zone' : 'Zona do Safari', labelPos: 'top', compact: true },
      { zoneId: 'kanto_seafoam', x: 258, y: 316, kind: 'route', shortLabel: 'Seafoam (19–20)', labelPos: 'bottom', compact: true },
      // Ilhas Sevii (FRLG) — exigem o Tri-Pass (Celio, Rede de Comunicações)
      { zoneId: 'sevii_one_island', x: 452, y: 334, kind: 'route', shortLabel: uiLang === 'en' ? 'Island 1 (One)' : 'Ilha 1 (One)', labelPos: 'top', compact: true },
      { zoneId: 'sevii_kindle_road', x: 466, y: 322, kind: 'route', shortLabel: uiLang === 'en' ? 'Kindle Road (One)' : 'Estrada Kindle (One)', labelPos: 'top', compact: true },
      { zoneId: 'sevii_two_island', x: 502, y: 344, kind: 'route', shortLabel: uiLang === 'en' ? 'Island 2 (Two)' : 'Ilha 2 (Two)', labelPos: 'bottom', compact: true },
      { zoneId: 'sevii_three_island', x: 551, y: 332, kind: 'route', shortLabel: uiLang === 'en' ? 'Island 3 (Three)' : 'Ilha 3 (Three)', labelPos: 'top', compact: true },
      { zoneId: 'sevii_berry_forest', x: 476, y: 352, kind: 'route', shortLabel: uiLang === 'en' ? 'Berry Forest' : 'Floresta de Berries', labelPos: 'bottom', compact: true },
    ],
  },
  johto: {
    bg: 'from-amber-950 via-stone-900 to-slate-950',
    landPath:
      'M65,95 Q185,48 335,62 L525,74 Q575,98 565,185 Q555,278 440,304 Q285,318 145,268 Q78,225 65,95 Z',
    landFill: '#78350f',
    landStroke: '#fbbf24',
    accentPath:
      'M495,245 L455,245 L432,215 L410,175 L378,200 L345,270 L245,215 L290,222 L330,205 L355,165 L330,120 L230,160 L130,175 M410,175 L375,95 L500,115 L520,160 L535,205 M330,120 L375,95 M130,175 L145,80 L375,95',
    seaPath: 'M130,175 Q95,235 160,275 L245,215',
    nodes: [
      { zoneId: 'johto_route29', x: 495, y: 245, kind: 'route', shortLabel: uiLang === 'en' ? 'New Bark & Route 29' : 'New Bark & Rota 29', labelPos: 'bottom' },
      { zoneId: 'johto_violet', x: 410, y: 175, kind: 'route', shortLabel: 'Violet & Sprout', labelPos: 'top', compact: true },
      { zoneId: 'johto_national_park', x: 330, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'National Park' : 'Parque Nacional', labelPos: 'top', compact: true },
      { zoneId: 'johto_ilex', x: 345, y: 270, kind: 'route', shortLabel: 'Azalea & Ilex', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_goldenrod', x: 245, y: 215, kind: 'gym', shortLabel: 'Goldenrod & Ecruteak', labelPos: 'bottom' },
      { zoneId: 'johto_olivine', x: 130, y: 175, kind: 'route', shortLabel: 'Olivine & Cianwood', labelPos: 'top', compact: true },
      { zoneId: 'johto_cianwood', x: 150, y: 262, kind: 'route', shortLabel: 'Cianwood', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_mahogany', x: 375, y: 95, kind: 'route', shortLabel: uiLang === 'en' ? 'Mahogany & Lake of Rage' : 'Mahogany & Lago Fúria', labelPos: 'top', compact: true },
      { zoneId: 'johto_blackthorn', x: 500, y: 115, kind: 'route', shortLabel: uiLang === 'en' ? 'Blackthorn & Dragons' : 'Blackthorn & Dragões', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_silver', x: 145, y: 80, kind: 'league', shortLabel: uiLang === 'en' ? 'Mt. Silver' : 'Monte Silver', labelPos: 'top' },
      { zoneId: 'johto_cherrygrove', x: 455, y: 245, kind: 'route', shortLabel: 'Cherrygrove', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_route30', x: 432, y: 215, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 30' : 'Rota 30', labelPos: 'top', compact: true },
      { zoneId: 'johto_route32', x: 378, y: 200, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 32' : 'Rota 32', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_route35', x: 290, y: 222, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 35' : 'Rota 35', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_route36', x: 355, y: 165, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 36' : 'Rota 36', labelPos: 'top', compact: true },
      { zoneId: 'johto_ecruteak', x: 330, y: 120, kind: 'gym', shortLabel: 'Ecruteak', labelPos: 'top', compact: true },
      { zoneId: 'johto_route38', x: 230, y: 160, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 38' : 'Rota 38', labelPos: 'bottom', compact: true },
      { zoneId: 'johto_route26', x: 520, y: 160, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 26' : 'Rota 26', labelPos: 'top', compact: true },
      { zoneId: 'johto_route27', x: 535, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 27 & Tohjo' : 'Rota 27 & Tohjo', labelPos: 'bottom', compact: true },
    ],
  },
  hoenn: {
    bg: 'from-teal-950 via-cyan-950 to-slate-950',
    landPath:
      'M72,115 Q195,55 345,78 Q465,75 495,148 Q455,212 345,195 Q255,232 165,285 Q82,272 72,115 Z M405,205 Q475,182 495,232 Q465,282 405,260 Z M510,145 Q575,135 580,195 Q555,248 505,222 Z',
    landFill: '#065f46',
    landStroke: '#2dd4bf',
    accentPath: 'M115,250 L142,230 L155,212 L192,188 L182,198 L175,205 L235,155 L212,148 L198,140 M235,155 L165,95 L158,92 L150,82 M165,95 L315,105 L410,135 L430,160 L455,205 L478,178 L462,252 M142,230 L122,258 L108,270',
    seaPath: 'M175,205 Q290,260 445,225 L540,185 M410,135 L445,225',
    nodes: [
      { zoneId: 'hoenn_route101', x: 115, y: 250, kind: 'route', shortLabel: uiLang === 'en' ? 'Littleroot & Route 104' : 'Littleroot & Rota 104', labelPos: 'bottom' },
      { zoneId: 'hoenn_slateport', x: 175, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Slateport City' : 'Porto Slateport', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_mauville', x: 235, y: 155, kind: 'route', shortLabel: 'Mauville', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_chimney', x: 165, y: 95, kind: 'route', shortLabel: 'Mt. Chimney & Lavaridge', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_fortree', x: 315, y: 105, kind: 'route', shortLabel: 'Fortree', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_lilycove', x: 410, y: 135, kind: 'route', shortLabel: 'Lilycove & Mt. Pyre', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_sootopolis', x: 445, y: 225, kind: 'gym', shortLabel: 'Sootopolis', labelPos: 'bottom' },
      { zoneId: 'hoenn_evergrande', x: 540, y: 185, kind: 'league', shortLabel: 'Ever Grande', labelPos: 'top' },
      { zoneId: 'hoenn_petalburg', x: 142, y: 230, kind: 'gym', shortLabel: 'Petalburg', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_route102', x: 155, y: 212, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 102' : 'Rota 102', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_rustboro', x: 192, y: 188, kind: 'gym', shortLabel: 'Rustboro', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_route104', x: 182, y: 198, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 104' : 'Rota 104', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_dewford', x: 108, y: 270, kind: 'gym', shortLabel: 'Dewford', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_route106', x: 122, y: 258, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 106 (Surf)' : 'Rota 106 (Surf)', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_verdanturf', x: 198, y: 140, kind: 'route', shortLabel: 'Verdanturf', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_route117', x: 212, y: 148, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 117' : 'Rota 117', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_fallarbor', x: 150, y: 82, kind: 'route', shortLabel: 'Fallarbor', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_route114', x: 158, y: 92, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 114' : 'Rota 114', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_mossdeep', x: 478, y: 178, kind: 'gym', shortLabel: 'Mossdeep', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_route124', x: 430, y: 160, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 124 (Surf)' : 'Rota 124 (Surf)', labelPos: 'top', compact: true },
      { zoneId: 'hoenn_route125', x: 455, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 125 (Surf)' : 'Rota 125 (Surf)', labelPos: 'bottom', compact: true },
      { zoneId: 'hoenn_pacifidlog', x: 462, y: 252, kind: 'route', shortLabel: 'Pacifidlog', labelPos: 'bottom', compact: true },
    ],
  },
  sinnoh: {
    bg: 'from-slate-900 via-blue-950 to-slate-950',
    landPath:
      'M135,125 Q235,50 385,60 Q485,82 475,180 Q465,280 345,295 Q205,305 135,235 Z M75,95 Q125,78 135,132 Q105,165 70,135 Z M478,90 Q545,75 555,145 Q520,185 478,150 Z',
    landFill: '#1e3a8a',
    landStroke: '#93c5fd',
    accentPath:
      'M160,255 L185,205 L210,175 L225,150 L268,158 L310,165 L315,75 M160,255 L188,238 L212,235 L238,230 L258,222 L282,215 L305,208 L332,200 L360,195 L388,190 L405,205 L445,220 L425,205 L410,195 M410,195 L505,125',
    seaPath: 'M210,175 L105,120 M188,238 L175,228 L155,205 M410,195 Q470,170 505,125',
    nodes: [
      { zoneId: 'sinnoh_route209', x: 160, y: 255, kind: 'route', shortLabel: uiLang === 'en' ? 'Twinleaf & Route 209' : 'Twinleaf & Rota 209', labelPos: 'bottom' },
      { zoneId: 'sinnoh_eterna_forest', x: 210, y: 175, kind: 'route', shortLabel: uiLang === 'en' ? 'Eterna Forest' : 'Floresta Eterna', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_iron_island', x: 105, y: 120, kind: 'route', shortLabel: uiLang === 'en' ? 'Iron Island' : 'Ilha de Ferro', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_veilstone', x: 410, y: 195, kind: 'route', shortLabel: 'Veilstone', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_coronet', x: 310, y: 165, kind: 'gym', shortLabel: 'Mt. Coronet & Sunyshore', labelPos: 'bottom' },
      { zoneId: 'sinnoh_snowpoint', x: 315, y: 75, kind: 'route', shortLabel: 'Snowpoint', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_league', x: 505, y: 125, kind: 'league', shortLabel: uiLang === 'en' ? 'Sinnoh League' : 'Liga Sinnoh', labelPos: 'top' },
      { zoneId: 'sinnoh_jubilife', x: 188, y: 238, kind: 'route', shortLabel: 'Jubilife', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route203', x: 212, y: 235, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 203' : 'Rota 203', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_oreburgh', x: 238, y: 230, kind: 'gym', shortLabel: 'Oreburgh', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route207', x: 258, y: 222, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 207' : 'Rota 207', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_hearthome', x: 282, y: 215, kind: 'gym', shortLabel: 'Hearthome', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route208', x: 305, y: 208, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 208' : 'Rota 208', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_solaceon', x: 332, y: 200, kind: 'route', shortLabel: 'Solaceon', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route210', x: 360, y: 195, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 210' : 'Rota 210', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_celestic', x: 388, y: 190, kind: 'route', shortLabel: 'Celestic', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route214', x: 405, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 214' : 'Rota 214', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_pastoria', x: 445, y: 220, kind: 'gym', shortLabel: 'Pastoria', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route212', x: 425, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 212' : 'Rota 212', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_canalave', x: 155, y: 205, kind: 'gym', shortLabel: 'Canalave', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_route218', x: 175, y: 228, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 218 (Surf)' : 'Rota 218 (Surf)', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_floaroma', x: 185, y: 205, kind: 'route', shortLabel: 'Floaroma', labelPos: 'bottom', compact: true },
      { zoneId: 'sinnoh_eterna', x: 225, y: 150, kind: 'gym', shortLabel: 'Eterna', labelPos: 'top', compact: true },
      { zoneId: 'sinnoh_route211', x: 268, y: 158, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 211' : 'Rota 211', labelPos: 'bottom', compact: true },
    ],
  },
  unova: {
    bg: 'from-emerald-950 via-slate-900 to-slate-950',
    landPath:
      'M85,135 Q200,55 365,78 Q515,60 565,145 Q545,282 390,295 Q220,310 95,245 Z',
    landFill: '#064e3b',
    landStroke: '#34d399',
    accentPath:
      'M215,245 L232,238 L252,232 L272,226 L295,210 L320,145 L300,172 L340,150 L385,128 L455,105 L485,95 L520,100 L545,140 L552,158 M455,105 L415,105 M455,105 L515,80 M295,210 L145,195 L160,115 L320,145',
    seaPath: 'M215,245 Q255,275 295,210',
    nodes: [
      { zoneId: 'unova_route4', x: 215, y: 245, kind: 'route', shortLabel: uiLang === 'en' ? 'Nuvema & Desert' : 'Nuvema & Deserto', labelPos: 'bottom' },
      { zoneId: 'unova_castelia', x: 295, y: 210, kind: 'route', shortLabel: uiLang === 'en' ? 'Castelia City' : 'Porto Castelia', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_pinwheel', x: 145, y: 195, kind: 'route', shortLabel: uiLang === 'en' ? 'Pinwheel Forest' : 'Floresta Pinwheel', labelPos: 'top', compact: true },
      { zoneId: 'unova_nimbasa', x: 320, y: 145, kind: 'gym', shortLabel: 'Nimbasa & Opelucid', labelPos: 'top' },
      { zoneId: 'unova_chargestone', x: 160, y: 115, kind: 'route', shortLabel: uiLang === 'en' ? 'Chargestone Cave' : 'Caverna Chargestone', labelPos: 'top', compact: true },
      { zoneId: 'unova_dragonspiral', x: 415, y: 105, kind: 'route', shortLabel: uiLang === 'en' ? 'Dragonspiral Tower' : 'Torre Dragonspiral', labelPos: 'top', compact: true },
      { zoneId: 'unova_league', x: 515, y: 80, kind: 'league', shortLabel: uiLang === 'en' ? 'N League Palace' : 'Palácio Liga N', labelPos: 'top' },
      { zoneId: 'unova_accumula', x: 232, y: 238, kind: 'route', shortLabel: 'Accumula', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_striaton', x: 252, y: 232, kind: 'gym', shortLabel: 'Striaton', labelPos: 'top', compact: true },
      { zoneId: 'unova_nacrene', x: 272, y: 226, kind: 'gym', shortLabel: 'Nacrene', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_driftveil', x: 300, y: 172, kind: 'gym', shortLabel: 'Driftveil', labelPos: 'top', compact: true },
      { zoneId: 'unova_mistralton', x: 340, y: 150, kind: 'gym', shortLabel: 'Mistralton', labelPos: 'top', compact: true },
      { zoneId: 'unova_icirrus', x: 385, y: 128, kind: 'gym', shortLabel: 'Icirrus', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_opelucid', x: 455, y: 105, kind: 'gym', shortLabel: 'Opelucid', labelPos: 'top', compact: true },
      { zoneId: 'unova_route13', x: 485, y: 95, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 13' : 'Rota 13', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_lacunosa', x: 520, y: 100, kind: 'route', shortLabel: 'Lacunosa', labelPos: 'top', compact: true },
      { zoneId: 'unova_undella', x: 545, y: 140, kind: 'route', shortLabel: 'Undella', labelPos: 'bottom', compact: true },
      { zoneId: 'unova_blackcity', x: 552, y: 158, kind: 'route', shortLabel: 'Black City', labelPos: 'top', compact: true },
    ],
  },
  kalos: {
    bg: 'from-purple-950 via-indigo-950 to-slate-950',
    landPath:
      'M105,125 Q265,48 445,78 Q565,128 542,248 Q410,318 215,295 Q85,255 105,125 Z',
    landFill: '#4c1d95',
    landStroke: '#c4b5fd',
    accentPath:
      'M220,250 L200,268 L175,262 L145,205 L165,135 L150,160 L122,150 L128,192 L185,195 L315,165 L345,150 L265,95 L385,170 L430,195 L505,115',
    seaPath: 'M145,205 Q125,165 165,135',
    nodes: [
      { zoneId: 'kalos_route5', x: 220, y: 250, kind: 'route', shortLabel: uiLang === 'en' ? 'Vaniville & Route 5' : 'Vaniville & Rota 5', labelPos: 'bottom' },
      { zoneId: 'kalos_santalune', x: 145, y: 205, kind: 'route', shortLabel: uiLang === 'en' ? 'Santalune Forest' : 'Floresta Santalune', labelPos: 'bottom', compact: true },
      { zoneId: 'kalos_shalour', x: 165, y: 135, kind: 'route', shortLabel: uiLang === 'en' ? 'Shalour Bay' : 'Baía Shalour', labelPos: 'top', compact: true },
      { zoneId: 'kalos_lumiose', x: 315, y: 165, kind: 'gym', shortLabel: 'Lumiose & Anistar', labelPos: 'bottom' },
      { zoneId: 'kalos_laverre', x: 265, y: 95, kind: 'route', shortLabel: 'Laverre', labelPos: 'top', compact: true },
      { zoneId: 'kalos_snowbelle', x: 430, y: 195, kind: 'route', shortLabel: 'Snowbelle & Terminus', labelPos: 'bottom', compact: true },
      { zoneId: 'kalos_league', x: 505, y: 115, kind: 'league', shortLabel: uiLang === 'en' ? 'Radiant Chamber' : 'Câmara Radiante', labelPos: 'top' },
      { zoneId: 'kalos_vaniville', x: 200, y: 268, kind: 'route', shortLabel: 'Vaniville', labelPos: 'bottom', compact: true },
      { zoneId: 'kalos_aquacorde', x: 175, y: 262, kind: 'route', shortLabel: 'Aquacorde', labelPos: 'top', compact: true },
      { zoneId: 'kalos_route15', x: 345, y: 150, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 15' : 'Rota 15', labelPos: 'top', compact: true },
      { zoneId: 'kalos_coumarine', x: 150, y: 160, kind: 'gym', shortLabel: 'Coumarine', labelPos: 'bottom', compact: true },
      { zoneId: 'kalos_cyllage', x: 122, y: 150, kind: 'gym', shortLabel: 'Cyllage', labelPos: 'top', compact: true },
      { zoneId: 'kalos_ambrette', x: 128, y: 192, kind: 'route', shortLabel: 'Ambrette', labelPos: 'bottom', compact: true },
      { zoneId: 'kalos_camphrier', x: 185, y: 195, kind: 'route', shortLabel: 'Camphrier', labelPos: 'top', compact: true },
      { zoneId: 'kalos_anistar', x: 385, y: 170, kind: 'gym', shortLabel: 'Anistar', labelPos: 'top', compact: true },
    ],
  },
  alola: {
    bg: 'from-cyan-950 via-teal-950 to-slate-950',
    landPath:
      'M75,105 Q135,70 185,115 Q175,168 115,168 Q68,152 75,105 Z M215,92 Q285,78 302,155 Q292,222 225,215 Q195,168 215,92 Z M320,162 Q368,150 375,188 Q345,205 318,185 Z M415,82 Q525,68 565,138 Q568,238 475,258 Q405,215 415,82 Z M98,230 Q175,212 205,262 Q178,308 112,292 Q85,265 98,230 Z',
    landFill: '#0f766e',
    landStroke: '#5eead4',
    accentPath: 'M125,120 L150,112 L168,102 M255,110 L252,168 L285,170 L298,166 L330,168 L345,175 M250,195 L300,195 L345,188 L395,150 L465,115 M465,115 L470,145 L475,185 M465,115 L505,215 M145,255 L105,248',
    seaPath: 'M125,120 L255,110 M250,195 L345,175 M250,195 L465,115 M465,115 L145,255 L505,215',
    nodes: [
      { zoneId: 'alola_melemele', x: 125, y: 120, kind: 'route', shortLabel: uiLang === 'en' ? 'Melemele Island' : 'Ilha Melemele', labelPos: 'top' },
      { zoneId: 'alola_brooklet', x: 255, y: 110, kind: 'route', shortLabel: uiLang === 'en' ? 'Brooklet Hill' : 'Colina Brooklet', labelPos: 'top', compact: true },
      { zoneId: 'alola_konikoni', x: 250, y: 195, kind: 'route', shortLabel: 'Konikoni & Wela', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_aether', x: 345, y: 175, kind: 'route', shortLabel: uiLang === 'en' ? 'Aether Paradise' : 'Paraíso Aether', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_ulaula', x: 465, y: 115, kind: 'route', shortLabel: uiLang === 'en' ? 'Ula’ula Island' : 'Ilha Ula’ula', labelPos: 'top', compact: true },
      { zoneId: 'alola_poni', x: 145, y: 255, kind: 'route', shortLabel: uiLang === 'en' ? 'Poni Island' : 'Ilha Poni', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_lanakila', x: 505, y: 215, kind: 'league', shortLabel: uiLang === 'en' ? 'Mt. Lanakila' : 'Monte Lanakila', labelPos: 'bottom' },
      { zoneId: 'alola_route1', x: 150, y: 112, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 1' : 'Rota 1', labelPos: 'top', compact: true },
      { zoneId: 'alola_ikitown', x: 168, y: 102, kind: 'route', shortLabel: 'Iki Town', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_route4', x: 252, y: 168, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 4' : 'Rota 4', labelPos: 'top', compact: true },
      { zoneId: 'alola_heahea', x: 285, y: 170, kind: 'route', shortLabel: 'Heahea', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_route5', x: 298, y: 166, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 5' : 'Rota 5', labelPos: 'top', compact: true },
      { zoneId: 'alola_paniola', x: 330, y: 168, kind: 'route', shortLabel: 'Paniola', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_route6', x: 300, y: 195, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 6' : 'Rota 6', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_malie', x: 345, y: 188, kind: 'route', shortLabel: 'Malie', labelPos: 'top', compact: true },
      { zoneId: 'alola_route7', x: 395, y: 150, kind: 'route', shortLabel: uiLang === 'en' ? 'Route 7' : 'Rota 7', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_tapu_village', x: 470, y: 145, kind: 'route', shortLabel: 'Tapu Village', labelPos: 'top', compact: true },
      { zoneId: 'alola_po_town', x: 475, y: 185, kind: 'route', shortLabel: 'Po Town', labelPos: 'bottom', compact: true },
      { zoneId: 'alola_seafolk', x: 105, y: 248, kind: 'route', shortLabel: 'Seafolk', labelPos: 'top', compact: true },
    ],
  },
  };
}

/** Suaviza polilinhas M/L em curvas Q pelos pontos do meio (rotas do mapa). */
function smoothPolylinePath(d: string): string {
  const subs = d.split('M').filter((s) => s.trim().length > 0);
  return subs
    .map((sub) => {
      const nums = (sub.match(/-?\d+(\.\d+)?/g) || []).map(Number);
      const pts: [number, number][] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
      if (pts.length < 3) return 'M' + sub.trim();
      const mid = (a: [number, number], b: [number, number]) =>
        `${((a[0] + b[0]) / 2).toFixed(1)},${((a[1] + b[1]) / 2).toFixed(1)}`;
      let out = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length - 1; i++) {
        out += ` Q${pts[i][0]},${pts[i][1]} ${mid(pts[i], pts[i + 1])}`;
      }
      out += ` L${pts[pts.length - 1][0]},${pts[pts.length - 1][1]}`;
      return out;
    })
    .join(' ');
}

export const FlyMapModal: React.FC<Props> = ({
  currentZoneId,
  badges,
  defeatedNpcs,
  ownedItemIds,
  objectiveZoneId,
  onFlyToZone,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const REGION_MAPS = getRegionMaps(uiLang);
  const initialZone = WORLD_ZONES[currentZoneId] || WORLD_ZONES.kanto_pallet;
  const objectiveZone = objectiveZoneId ? WORLD_ZONES[objectiveZoneId] : undefined;
  const [activeRegion, setActiveRegion] = useState<RegionId>(objectiveZone?.region ?? initialZone.region);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(objectiveZone?.id ?? initialZone.id);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);

  const geo = REGION_MAPS[activeRegion];
  const accentSmooth = smoothPolylinePath(geo.accentPath);
  const seaSmooth = geo.seaPath ? smoothPolylinePath(geo.seaPath) : undefined;
  // Relevo decorativo determinístico recortado na terra (árvores + montanhas)
  const terrainItems = (() => {
    let s = activeRegion.split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 7) >>> 0;
    const rnd = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const items: { x: number; y: number; r: number; kind: 'tree' | 'mountain' }[] = [];
    for (let i = 0; i < 70; i++) items.push({ x: 60 + rnd() * 520, y: 45 + rnd() * 270, r: 2 + rnd() * 2.2, kind: 'tree' });
    for (let i = 0; i < 16; i++) items.push({ x: 70 + rnd() * 500, y: 50 + rnd() * 240, r: 4 + rnd() * 3, kind: 'mountain' });
    return items;
  })();
  const selectedZone =
    WORLD_ZONES[selectedZoneId]?.region === activeRegion
      ? WORLD_ZONES[selectedZoneId]
      : WORLD_ZONES[geo.nodes[0].zoneId];

  /** Zona que exige item-chave (ex.: Ilhas Sevii exigem o Tri-Pass). */
  const itemLockLabel = (z: WorldMapZone) => {
    if (!z.requiresItemId) return null;
    if (ownedItemIds.includes(z.requiresItemId)) return null;
    return z.requiresItemId === 'tri_pass'
      ? 'Tri-Pass'
      : z.requiresItemId === 'rainbow_pass'
        ? 'Rainbow Pass'
        : z.requiresItemId.toUpperCase();
  };
  const selectedItemLock = itemLockLabel(selectedZone);
  const unlocked = badges.length >= selectedZone.requiredBadges && !selectedItemLock;
  const isCurrent = currentZoneId === selectedZone.id;
  const hl = getZoneHighlights(selectedZone.id);
  const zoneBadge = hl.badgeId ? BADGES.find((b) => b.id === hl.badgeId) : undefined;
  const earnedBadge = zoneBadge ? badges.includes(zoneBadge.id) : false;
  const champDefeated = hl.championId ? defeatedNpcs.includes(hl.championId) : false;

  const speciesFromEntries = (entries: typeof selectedZone.wildPool) =>
    Array.from(new Set(entries.map((w) => w.speciesId)))
      .map((id) => POKEMON_SPECIES.find((s) => s.id === id))
      .filter(Boolean);
  const grassSpecies = speciesFromEntries(
    selectedZone.wildPool.filter((w) => w.terrain === 'grass' || w.terrain === 'horde')
  );
  const waterSpecies = speciesFromEntries(
    selectedZone.wildPool.filter((w) => w.terrain === 'water')
  );
  const hasWildSpecies = grassSpecies.length > 0 || waterSpecies.length > 0;
  const renderSpeciesChips = (speciesList: typeof grassSpecies) => (
    <div className="flex flex-wrap gap-1.5">
      {speciesList.map((sp) => (
        <div
          key={sp!.id}
          title={sp!.name}
          className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 flex items-center gap-1.5"
        >
          <img src={sp!.sprite} alt={sp!.name} referrerPolicy="no-referrer" className="w-6 h-6 object-contain" />
          <span className="text-[11px] text-slate-200">{sp!.name}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-950/88 z-40 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <MapIcon className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white">{uiLang === 'en' ? 'Regional Geographic Map [M]' : 'Mapa Geográfico Regional [M]'}</h2>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'Select a region and click a city, route, cave or league to see wild Pokémon and fly' : 'Selecione uma região e clique em uma cidade, rota, caverna ou liga para ver Pokémon selvagens e voar'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Region Tabs */}
        <div className="px-5 py-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          {REGION_ORDER.map((reg) => {
            const isActive = activeRegion === reg;
            const regZones = ZONE_ORDER.map((id) => WORLD_ZONES[id]).filter((z) => z.region === reg);
            const hasAccess = badges.length >= Math.min(...regZones.map((z) => z.requiredBadges));
            const isPlayerHere = initialZone.region === reg;
            return (
              <button
                key={reg}
                onClick={() => {
                  sound.playClick();
                  setActiveRegion(reg);
                  setSelectedZoneId(REGION_MAPS[reg].nodes[0].zoneId);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? 'bg-sky-600 text-white shadow'
                    : hasAccess
                    ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    : 'bg-slate-950 text-slate-500 border border-slate-800/60'
                }`}
              >
                {!hasAccess && <Lock className="w-3 h-3 text-rose-400" />}
                <span>{REGION_LABELS[reg]}</span>
                {isPlayerHere && <span className="w-2 h-2 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Main Content: Illustrated Regional Map + Zone Inspector */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Illustrated SVG Regional Map */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className={`rounded-2xl border border-slate-700/80 bg-gradient-to-br ${geo.bg} relative overflow-hidden min-h-[300px] flex items-center justify-center shadow-inner`}>
              {/* Subtle Map Grid */}
              <svg viewBox="0 0 640 360" className="w-full h-full select-none">
                <defs>
                  <pattern id="mapgrid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                  </pattern>
                  <linearGradient id="landSheen" x1="0" y1="0" x2="0.6" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.20" />
                    <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="landShade" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="55%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
                  </linearGradient>
                  <clipPath id="landClip">
                    <path d={geo.landPath} />
                  </clipPath>
                  <filter id="nodeShadow" x="-60%" y="-60%" width="220%" height="220%">
                    <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000000" floodOpacity="0.45" />
                  </filter>
                </defs>
                <rect width="640" height="360" fill="url(#mapgrid)" />

                {/* Continent / Island Mass (sombra embaixo + brilho no topo) */}
                <path d={geo.landPath} fill="#000000" fillOpacity="0.28" transform="translate(0,6)" />
                <path d={geo.landPath} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="7" opacity="0.5" />
                <path
                  d={geo.landPath}
                  fill={geo.landFill}
                  fillOpacity="0.94"
                  stroke={geo.landStroke}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path d={geo.landPath} fill="url(#landSheen)" />
                <path d={geo.landPath} fill="url(#landShade)" />
                {/* Relevo: matas e montanhas recortados na massa de terra */}
                <g clipPath="url(#landClip)">
                  {terrainItems.map((t, i) =>
                    t.kind === 'tree' ? (
                      <circle key={i} cx={t.x} cy={t.y} r={t.r} fill="rgba(4,32,18,0.20)" />
                    ) : (
                      <g key={i}>
                        <polygon
                          points={`${t.x - t.r - 2},${t.y + t.r} ${t.x},${t.y - t.r - 2} ${t.x + t.r + 2},${t.y + t.r}`}
                          fill="rgba(15,23,42,0.30)"
                        />
                        <polygon
                          points={`${t.x - 2},${t.y - t.r + 1} ${t.x},${t.y - t.r - 2} ${t.x + 2},${t.y - t.r + 1}`}
                          fill="rgba(248,250,252,0.75)"
                        />
                      </g>
                    )
                  )}
                </g>
                <path
                  d={geo.landPath}
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1.5"
                  transform="translate(0,-2)"
                />

                {/* Sea Routes (curvas suaves com contorno) */}
                {geo.seaPath && seaSmooth && (
                  <>
                    <path d={seaSmooth} fill="none" stroke="#082f49" strokeWidth="6.5" strokeLinecap="round" opacity="0.45" />
                    <path
                      d={seaSmooth}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="3"
                      strokeDasharray="7 6"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                  </>
                )}

                {/* Land Route Connections (curvas sólidas com contorno escuro) */}
                <path d={accentSmooth} fill="none" stroke="#000000" strokeWidth="7" strokeLinecap="round" opacity="0.18" transform="translate(0,2.5)" />
                <path d={accentSmooth} fill="none" stroke="#451a03" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
                <path
                  d={accentSmooth}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.95"
                />

                {/* Compass Watermark */}
                <g transform="translate(595, 44)" opacity="0.58">
                  <circle cx="0" cy="0" r="19" fill="rgba(15,23,42,0.72)" stroke="#94a3b8" strokeWidth="1.5" />
                  <text x="0" y="-5" textAnchor="middle" fill="#facc15" fontSize="10" fontWeight="bold">N</text>
                  <text x="0" y="12" textAnchor="middle" fill="#94a3b8" fontSize="8">S</text>
                </g>

                {/* Base Map Nodes */}
                {geo.nodes.map((node) => {
                  const z = WORLD_ZONES[node.zoneId];
                  if (!z) return null;
                  const nodeUnlocked = badges.length >= z.requiredBadges && !itemLockLabel(z);
                  const isSelected = selectedZone.id === node.zoneId;
                  const isHere = currentZoneId === node.zoneId;
                  const fill =
                    !nodeUnlocked
                      ? '#475569'
                      : node.kind === 'league'
                      ? '#eab308'
                      : node.kind === 'gym'
                      ? '#0ea5e9'
                      : '#10b981';
                  const radius = node.compact ? 6.8 : 11;

                  return (
                    <g
                      key={node.zoneId}
                      filter="url(#nodeShadow)"
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => {
                        sound.playClick();
                        setSelectedZoneId(node.zoneId);
                      }}
                      onMouseEnter={() => setHoveredZoneId(node.zoneId)}
                      onMouseLeave={() => setHoveredZoneId((prev) => (prev === node.zoneId ? null : prev))}
                      className="cursor-pointer"
                    >
                      {isHere && (
                        <circle cx="0" cy="0" r={radius + 6} fill="none" stroke="#facc15" strokeWidth="2.4" strokeDasharray="4 3" />
                      )}
                      {isSelected && (
                        <circle cx="0" cy="0" r={radius + 4} fill="rgba(255,255,255,0.22)" stroke="#ffffff" strokeWidth="2" />
                      )}
                      <circle cx="0" cy="0" r={radius} fill={fill} stroke="#0f172a" strokeWidth={node.compact ? 2 : 2.5} />
                      {node.compact ? (
                        <circle cx="0" cy="0" r="2.1" fill="#ffffff" opacity="0.9" />
                      ) : (
                        <circle cx="0" cy="0" r={radius - 3} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                      )}
                      {!node.compact && (
                        <text x="0" y="3.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold">
                          {!nodeUnlocked ? '🔒' : node.kind === 'league' ? '♛' : node.kind === 'gym' ? '★' : '•'}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Labels Layer (non-compact permanent labels + hovered/selected/current compact labels on top) */}
                {geo.nodes.map((node) => {
                  const z = WORLD_ZONES[node.zoneId];
                  if (!z) return null;
                  const isSelected = selectedZone.id === node.zoneId;
                  const isHovered = hoveredZoneId === node.zoneId;
                  const isHere = currentZoneId === node.zoneId;
                  const showLabel = !node.compact || isSelected || isHovered || isHere;
                  if (!showLabel) return null;
                  const labelText = node.shortLabel || z.name.split('&')[0].trim();
                  const labelW = Math.max(70, Math.min(142, labelText.length * 6.0 + 14));
                  const labelY = node.labelPos === 'top' ? (node.compact ? -26 : -32) : (node.compact ? 11 : 15);
                  const textY = labelY + 11.5;

                  return (
                    <g key={`lbl_${node.zoneId}`} transform={`translate(${node.x}, ${node.y})`} pointerEvents="none">
                      <rect
                        x={-labelW / 2}
                        y={labelY}
                        width={labelW}
                        height="16"
                        rx="5"
                        fill={isSelected || isHovered ? 'rgba(15,23,42,0.97)' : 'rgba(15,23,42,0.85)'}
                        stroke={isSelected || isHovered ? '#38bdf8' : 'rgba(148,163,184,0.35)'}
                        strokeWidth="1"
                      />
                      <text x="0" y={textY} textAnchor="middle" fill="#f8fafc" fontSize="8.8" fontWeight="bold">
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="absolute top-3 left-3 bg-slate-950/85 border border-slate-700/70 rounded-xl px-3 py-1.5 text-xs font-bold text-sky-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" /> {REGION_LABELS[activeRegion]} ({geo.nodes.length} {uiLang === 'en' ? 'areas' : 'áreas'})
              </div>

              <div className="absolute bottom-3 left-3 flex items-center gap-3 bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-1.5 text-[10px] text-slate-300">
                <span><strong className="text-emerald-400">•</strong> {uiLang === 'en' ? 'Route / Area' : 'Rota / Área'}</span>
                <span><strong className="text-sky-400">★</strong> {uiLang === 'en' ? 'Gym' : 'Ginásio'}</span>
                <span><strong className="text-amber-400">♛</strong> {uiLang === 'en' ? 'E4 League' : 'Liga E4'}</span>
              </div>
            </div>

            {/* Quick Location Strip for easy selection of all routes/caves/cities */}
            {geo.nodes.length > 4 && (
              <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {geo.nodes.map((node) => {
                  const z = WORLD_ZONES[node.zoneId];
                  if (!z) return null;
                  const nodeUnlocked = badges.length >= z.requiredBadges && !itemLockLabel(z);
                  const isSel = selectedZone.id === node.zoneId;
                  const isCur = currentZoneId === node.zoneId;
                  return (
                    <button
                      key={`chip_${node.zoneId}`}
                      onClick={() => {
                        sound.playClick();
                        setSelectedZoneId(node.zoneId);
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 ${
                        isSel
                          ? 'bg-sky-600 text-white'
                          : isCur
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : nodeUnlocked
                          ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                          : 'bg-slate-950 text-slate-500 border border-slate-800/60'
                      }`}
                    >
                      {!nodeUnlocked && <Lock className="w-2.5 h-2.5 text-rose-400" />}
                      <span>{node.shortLabel || z.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Inspector Panel */}
          <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
                  <span>{selectedZone.region.toUpperCase()}</span>
                  {!unlocked ? (
                    <span className="text-rose-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" />{' '}
                      {selectedItemLock
                        ? uiLang === 'en' ? `Requires ${selectedItemLock}` : `Requer ${selectedItemLock}`
                        : uiLang === 'en' ? `Requires ${selectedZone.requiredBadges} Badge(s)` : `Requer ${selectedZone.requiredBadges} Insíg.`}
                    </span>
                  ) : isCurrent ? (
                    <span className="text-sky-300 font-bold">{uiLang === 'en' ? 'You are here' : 'Você está aqui'}</span>
                  ) : (
                    <span className="text-emerald-400">{uiLang === 'en' ? 'Access Unlocked' : 'Acesso Liberado'}</span>
                  )}
                </div>
                <h3 className="font-display font-bold text-lg text-white leading-snug">{selectedZone.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{selectedZone.subtitle}</p>
              </div>

              {zoneBadge && (
                <div
                  className={`text-xs px-3 py-2 rounded-xl border ${
                    earnedBadge
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-amber-300'
                  }`}
                >
                  {zoneBadge.icon} <strong>{zoneBadge.name}</strong> · {uiLang === 'en' ? 'Leader' : 'Líder'} {zoneBadge.leader} {earnedBadge ? (uiLang === 'en' ? '✓ Earned' : '✓ Conquistada') : ''}
                </div>
              )}

              {hl.championName && (
                <div
                  className={`text-xs px-3 py-2 rounded-xl border flex items-center gap-2 ${
                    champDefeated
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-purple-300'
                  }`}
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>{hl.championName} {champDefeated ? (uiLang === 'en' ? '· ✓ Defeated' : '· ✓ Derrotado') : (uiLang === 'en' ? '· Elite Four & Champion' : '· Elite Four & Campeão')}</span>
                </div>
              )}

              {objectiveZoneId === selectedZone.id && (
                <div className="text-xs px-3 py-2 rounded-xl border bg-amber-500/15 border-amber-400/60 text-amber-200 flex items-center gap-2">
                  <span aria-hidden="true">🎯</span>
                  <span>{uiLang === 'en' ? 'Your current objective is here!' : 'Seu objetivo atual é aqui!'}</span>
                </div>
              )}

              {/* Wild Pokemon Preview */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {uiLang === 'en' ? 'Wild Pokémon in Area' : 'Pokémon Selvagens da Área'}
                </div>
                {!hasWildSpecies ? (
                  <p className="text-xs text-slate-500">{uiLang === 'en' ? 'Peaceful urban area.' : 'Área urbana pacífica.'}</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {grassSpecies.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                          🌿 {selectedZone.isInterior ? (uiLang === 'en' ? 'Interior (floor)' : 'Interior (piso)') : (uiLang === 'en' ? 'Grass' : 'Grama')}
                        </div>
                        {renderSpeciesChips(grassSpecies)}
                      </div>
                    )}
                    {waterSpecies.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-slate-300 mb-1.5">🌊 Surf</div>
                        {renderSpeciesChips(waterSpecies)}
                      </div>
                    )}
                    {waterSpecies.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                          🎣 {uiLang === 'en' ? 'Fishing' : 'Pesca'} <span className="font-normal text-slate-500">{uiLang === 'en' ? '(level varies with the rod)' : '(nível varia com a vara)'}</span>
                        </div>
                        {renderSpeciesChips(waterSpecies)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              disabled={!unlocked || isCurrent}
              onClick={() => {
                sound.playShiny();
                onFlyToZone(selectedZone.id);
              }}
              className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                isCurrent
                  ? 'bg-sky-600/35 text-sky-200 cursor-default'
                  : unlocked
                  ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg'
                  : 'bg-slate-900 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Navigation className="w-4 h-4" />
              {objectiveZoneId === selectedZone.id && unlocked && !isCurrent
                ? uiLang === 'en' ? `🎯 Fly to objective: ${selectedZone.name.split('&')[0].trim()}` : `🎯 Voar para o objetivo: ${selectedZone.name.split('&')[0].trim()}`
                : isCurrent
                ? uiLang === 'en' ? 'You Are Already Here' : 'Você Já Está Aqui'
                : unlocked
                ? uiLang === 'en' ? `Fly to ${selectedZone.name.split('&')[0].trim()}` : `Voar para ${selectedZone.name.split('&')[0].trim()}`
                : selectedItemLock
                ? uiLang === 'en' ? `Requires ${selectedItemLock}` : `Requer ${selectedItemLock}`
                : uiLang === 'en' ? `Requires ${selectedZone.requiredBadges} Badge(s)` : `Requer ${selectedZone.requiredBadges} Insígnia(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
