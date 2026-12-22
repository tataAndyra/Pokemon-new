import {
  Direction,
  GymThemeId,
  MapBuilding,
  MapNpc,
  NpcRole,
  TrainerCustomization,
  TrainerFaceAccessory,
  TrainerHairDecor,
  TrainerHairStyle,
  TrainerHatStyle,
  TrainerJacketStyle,
} from '../types/game';

export function resolveGymTheme(input?: {
  id?: string;
  label?: string;
  name?: string;
  accentColor?: string;
  gymTheme?: GymThemeId;
}): GymThemeId {
  if (!input) return 'ground';
  if (input.gymTheme) return input.gymTheme;
  const id = (input.id || '').toLowerCase();
  const label = `${input.label || ''} ${input.name || ''}`.toLowerCase();

  if (
    id.includes('league') ||
    label.includes('liga') ||
    label.includes('elite four') ||
    label.includes('monte silver') ||
    label.includes('palácio de unova') ||
    label.includes('câmara radiante')
  ) {
    return 'league';
  }
  if (id.includes('tournament') || label.includes('torneio')) return 'tournament';
  if (id.includes('pew_gym') || label.includes('pewter') || label.includes('brock')) return 'rock';
  if (
    id.includes('cer_gym') ||
    id.includes('hoe_gym') ||
    label.includes('cerulean') ||
    label.includes('misty') ||
    label.includes('sootopolis') ||
    label.includes('wallace')
  ) {
    return 'water';
  }
  if (
    id.includes('ver_gym') ||
    id.includes('sin_gym') ||
    label.includes('vermilion') ||
    label.includes('surge') ||
    label.includes('sunyshore') ||
    label.includes('volkner')
  ) {
    return 'electric';
  }
  if (id.includes('cel_gym') || label.includes('celadon') || label.includes('erika')) return 'grass';
  if (id.includes('fuc_gym') || label.includes('fuchsia') || label.includes('koga')) return 'poison';
  if (
    id.includes('saf_gym') ||
    id.includes('kal_gym') ||
    label.includes('saffron') ||
    label.includes('sabrina') ||
    label.includes('anistar') ||
    label.includes('olympia')
  ) {
    return 'psychic';
  }
  if (id.includes('cin_gym') || label.includes('cinnabar') || label.includes('blaine')) return 'fire';
  if (id.includes('vir_gym') || label.includes('viridian') || label.includes('giovanni')) return 'ground';
  // Johto por líder (antes de cair no genérico 'joh_gym'->ghost, que pegava Whitney por engano)
  if (id.includes('falkner') || label.includes('falkner')) return 'flying';
  if (id.includes('bugsy') || label.includes('bugsy')) return 'bug';
  if (id.includes('whitney') || label.includes('whitney')) return 'normal';
  if (id.includes('pryce') || label.includes('pryce')) return 'ice';
  if (id.includes('clair') || label.includes('clair')) return 'dragon';
  if (id.includes('chuck') || label.includes('chuck')) return 'fighting';
  if (id.includes('joh_gym') || label.includes('ecruteak') || label.includes('morty')) return 'ghost';
  if (id.includes('uno_gym') || label.includes('opelucid') || label.includes('iris')) return 'dragon';
  return 'ground';
}

function shade(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export interface CharacterRenderStyle {
  skin: string;
  hair: string;
  jacket: string;
  pants: string;
  shoes?: string;
  eyeColor?: string;
  backpackColor?: string;
  hairStyle?: TrainerHairStyle;
  jacketStyle?: TrainerJacketStyle;
  faceAccessory?: TrainerFaceAccessory;
  hairDecor?: TrainerHairDecor;
  hatStyle: TrainerHatStyle | 'nurse';
  hatColor?: string;
  role?: NpcRole;
  isPlayer?: boolean;
}

export function styleFromCustomization(c: TrainerCustomization): CharacterRenderStyle {
  const defaultHatColor =
    c.hatStyle === 'alola'
      ? '#0284c7'
      : c.hatStyle === 'visor'
      ? '#f8fafc'
      : c.hatStyle === 'crown'
      ? '#facc15'
      : c.hatStyle === 'straw_hat'
      ? '#fde047'
      : c.jacketColor;
  return {
    skin: c.skinColor || '#f5d0a9',
    hair: c.hairColor || '#1e293b',
    jacket: c.jacketColor || '#dc2626',
    pants: c.pantsColor || '#1e3a8a',
    shoes: c.shoeColor || '#1e293b',
    eyeColor: c.eyeColor || '#0f172a',
    backpackColor: c.backpackColor || '#b45309',
    hairStyle: c.hairStyle || 'spiky',
    jacketStyle: c.jacketStyle || 'sport',
    faceAccessory: c.faceAccessory || 'none',
    hairDecor: c.hairDecor || 'none',
    hatStyle: c.hatStyle || 'classic',
    hatColor: c.hatColor || defaultHatColor,
    isPlayer: true,
  };
}

export function styleFromNpc(
  role: NpcRole,
  jacketColor: string,
  hairColor: string,
  npc?: Partial<Pick<MapNpc, 'hairStyle' | 'jacketStyle' | 'hatStyle' | 'hatColor' | 'pantsColor' | 'hairDecor'>>
): CharacterRenderStyle {
  const defaultHat: TrainerHatStyle | 'nurse' =
    role === 'nurse'
      ? 'nurse'
      : role === 'mart' || role === 'market'
      ? 'classic'
      : role === 'travel_boat' || role === 'travel_train'
      ? 'visor'
      : role === 'fossil_reviver'
      ? 'straw_hat'
      : role === 'move_tutor'
      ? 'bandana'
      : role === 'egg_tutor' || role === 'daycare'
      ? 'beret'
      : 'none';

  return {
    skin: '#f5d0a9',
    hair: hairColor,
    jacket: jacketColor,
    pants:
      npc?.pantsColor ||
      (role === 'nurse'
        ? '#fbcfe8'
        : role === 'professor' || role === 'fossil_reviver'
        ? '#334155'
        : role === 'champion'
        ? '#0f172a'
        : '#1e293b'),
    shoes: '#1e293b',
    eyeColor: '#0f172a',
    hairStyle: npc?.hairStyle || (role === 'nurse' ? 'long' : 'spiky'),
    jacketStyle:
      npc?.jacketStyle ||
      (role === 'professor' || role === 'fossil_reviver' || role === 'move_relearner'
        ? 'coat'
        : role === 'daycare' || role === 'egg_tutor'
        ? 'vest'
        : 'sport'),
    faceAccessory: role === 'move_relearner' || role === 'fossil_reviver' ? 'glasses' : 'none',
    hairDecor: npc?.hairDecor || 'none',
    hatStyle: npc?.hatStyle || defaultHat,
    hatColor: npc?.hatColor || (role === 'nurse' ? '#ffffff' : jacketColor),
    role,
  };
}

/**
 * Draws an expressive, smooth chibi-anime RPG character centered in a 44x44 tile.
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  style: CharacterRenderStyle,
  mountMode: 'walk' | 'bike' | 'surf' = 'walk',
  timeSec = 0
) {
  const cx = px + 22;
  const isSurf = mountMode === 'surf';
  const surfWave = isSurf ? Math.sin(timeSec * 4.4 + walkPhase * 0.4) : 0;
  const stride = moving ? Math.sin(walkPhase) : 0;
  const bob = isSurf
    ? (moving ? Math.abs(Math.sin(walkPhase)) * 1.4 : Math.sin(timeSec * 2.1 + px * 0.11) * 0.6)
    : moving
    ? Math.abs(Math.sin(walkPhase)) * (mountMode === 'bike' ? 1.0 : 2.4)
    : Math.sin(timeSec * 2.1 + px * 0.11 + py * 0.07) * 0.7; // respiração parado
  const yOff = mountMode === 'bike' ? -4 : isSurf ? -4.5 + surfWave * 2.2 : 0;
  const shoeCol = style.shoes || '#1e293b';
  const hairStyle = style.hairStyle || 'spiky';
  const jacketStyle = style.jacketStyle || 'sport';
  const faceAccessory = style.faceAccessory || 'none';
  const eyeCol = style.eyeColor || '#0f172a';
  const isSide = dir === 'left' || dir === 'right';
  const facing = dir === 'left' ? -1 : 1; // +1 right, -1 left
  const backDir = -facing;

  ctx.save();
  if (isSurf) {
    const tilt = isSide
      ? facing * (moving ? 0.065 : 0.025) + surfWave * 0.025
      : surfWave * 0.03;
    ctx.translate(cx, py + 24);
    ctx.rotate(tilt);
    ctx.translate(-cx, -(py + 24));
  }

  // Mount or ground shadow
  if (isSurf) {
    const surfBaseY = py + 36 + surfWave * 2.2;
    const ripplePulse = (timeSec * 1.35) % 1;
    const rippleR = 20 + ripplePulse * 12;
    const rippleAlpha = Math.max(0.08, (1 - ripplePulse) * 0.68);

    // Expanding concentric ocean ripple around the surf mount
    ctx.strokeStyle = `rgba(224, 242, 254, ${rippleAlpha})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, surfBaseY + 3, rippleR, rippleR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary trailing water wake foam when moving
    if (moving) {
      const wakeDirX = dir === 'left' ? 1 : dir === 'right' ? -1 : 0;
      const wakeDirY = dir === 'up' ? 1 : dir === 'down' ? -1 : 0;
      for (let w = 0; w < 3; w++) {
        const wOff = ((timeSec * 22 + w * 7) % 18) + 8;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.75 - w * 0.2})`;
        ctx.beginPath();
        ctx.ellipse(
          cx + wakeDirX * wOff + (w - 1) * wakeDirY * 5,
          surfBaseY + 3 + wakeDirY * wOff * 0.6,
          Math.max(2.4, 7 - w * 1.5),
          Math.max(1.8, 3.6 - w * 0.6),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // Drop shadow under surfboard on the water surface
    ctx.fillStyle = 'rgba(12, 74, 110, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, surfBaseY + 5, isSide ? 25 : 17.5, isSide ? 7.5 : 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isSide) {
      // Larger sleek directional side-profile surfboard with raised bow nose & tail fin
      const noseX = cx + facing * 24.5;
      const tailX = cx - facing * 21.5;

      // Dark outer rim for crisp contrast on blue water
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.moveTo(tailX - facing * 1, surfBaseY - 2);
      ctx.quadraticCurveTo(cx + facing * 1, surfBaseY - 10.5, noseX + facing * 1.5, surfBaseY - 1.5);
      ctx.quadraticCurveTo(cx + facing * 9, surfBaseY + 8.5, tailX - facing * 2, surfBaseY + 6.2);
      ctx.closePath();
      ctx.fill();

      // Main bright surfboard deck
      const deckGrad = ctx.createLinearGradient(tailX, surfBaseY - 8, noseX, surfBaseY + 6);
      deckGrad.addColorStop(0, '#bae6fd');
      deckGrad.addColorStop(0.45, '#f0f9ff');
      deckGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = deckGrad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tailX, surfBaseY - 2);
      ctx.quadraticCurveTo(cx + facing * 1, surfBaseY - 9, noseX, surfBaseY - 1.5);
      ctx.quadraticCurveTo(cx + facing * 8, surfBaseY + 7.2, tailX - facing * 1, surfBaseY + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vibrant coral-gold center racing stripe
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(cx + facing * 2, surfBaseY - 1.2, 13.5, 2.7, facing * -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(cx + facing * 2.5, surfBaseY - 1.4, 9.5, 1.4, facing * -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Tail stabilizer fin + bow splash crest
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.moveTo(cx - facing * 8, surfBaseY + 3);
      ctx.lineTo(cx - facing * 13, surfBaseY + 9);
      ctx.lineTo(cx - facing * 3, surfBaseY + 5.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(noseX - facing * 1.5, surfBaseY + 1, 3 + Math.sin(timeSec * 10) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Larger vertical/isometric surfboard extending visibly around and in front/back of boots
      const pointingDown = dir === 'down';
      const noseY = pointingDown ? surfBaseY + 13.5 : surfBaseY - 12;
      const tailY = pointingDown ? surfBaseY - 10.5 : surfBaseY + 12;

      // Dark contrast hull outline
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.ellipse(cx, surfBaseY + 1.5, 16.8, 12.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tapered wider surfboard silhouette
      const vGrad = ctx.createLinearGradient(cx - 15, tailY, cx + 15, noseY);
      vGrad.addColorStop(0, '#38bdf8');
      vGrad.addColorStop(0.5, '#f0f9ff');
      vGrad.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = vGrad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, noseY);
      ctx.bezierCurveTo(cx + 18, noseY + (pointingDown ? -4 : 4), cx + 18, tailY, cx + 8, tailY);
      ctx.lineTo(cx - 8, tailY);
      ctx.bezierCurveTo(cx - 18, tailY, cx - 18, noseY + (pointingDown ? -4 : 4), cx, noseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Central bold racing stripe & traction grip
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(cx, surfBaseY + 0.5, 5.2, 8.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(cx, surfBaseY + 0.5, 2.6, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // White spray foam at leading tip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(cx, noseY + (pointingDown ? 1 : -1), 9.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mountMode === 'bike') {
    // Ground shadow matched to bike orientation (narrow front/back, wide side profile)
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    if (isSide) {
      ctx.ellipse(cx, py + 41, 17, 4.5, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(cx, py + 41, 9.5, 4.2, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    if (isSide) {
      // Side profile bicycle: front wheel faces `facing` (+1 right, -1 left)
      const frontX = cx + facing * 10;
      const rearX = cx - facing * 10;
      const wheelY = py + 35.5;
      const crankX = cx - facing * 1;
      const seatClusterX = cx - facing * 4;
      const headTubeX = cx + facing * 6.5;

      // Tires (separate subpaths so no stray line connects wheels)
      for (const wx of [rearX, frontX]) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(wx, wheelY, 5.6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(wx, wheelY, 4.1, 0, Math.PI * 2);
        ctx.stroke();

        // Spinning wheel spokes
        const spokeAng = (moving ? walkPhase * facing : 0.4);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(spokeAng) * 3.8, wheelY + Math.sin(spokeAng) * 3.8);
        ctx.lineTo(wx - Math.cos(spokeAng) * 3.8, wheelY - Math.sin(spokeAng) * 3.8);
        ctx.moveTo(wx - Math.sin(spokeAng) * 3.8, wheelY + Math.cos(spokeAng) * 3.8);
        ctx.lineTo(wx + Math.sin(spokeAng) * 3.8, wheelY - Math.cos(spokeAng) * 3.8);
        ctx.stroke();
      }

      // Frame outline & red tubes
      const drawFrameLines = (color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        // Rear triangle + seat tube
        ctx.moveTo(rearX, wheelY);
        ctx.lineTo(crankX, wheelY);
        ctx.lineTo(seatClusterX, py + 26.5);
        ctx.lineTo(rearX, wheelY);
        // Main triangle + front fork + stem
        ctx.moveTo(crankX, wheelY);
        ctx.lineTo(headTubeX, py + 26.5);
        ctx.lineTo(seatClusterX, py + 26.5);
        ctx.moveTo(frontX, wheelY);
        ctx.lineTo(headTubeX, py + 26.5);
        ctx.lineTo(cx + facing * 7.5, py + 21.5);
        ctx.stroke();
      };
      drawFrameLines('#0f172a', 4);
      drawFrameLines('#dc2626', 2.2);

      // Handlebar grip & front headlight facing direction of travel
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + facing * 7.5, py + 21.5);
      ctx.lineTo(cx + facing * 9.5, py + 21.5);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + facing * 8.8, py + 24.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Saddle on rear side
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(seatClusterX - 3.5, py + 24.5, 7, 2.8, 1.4);
      ctx.fill();
      ctx.stroke();
    } else if (dir === 'up') {
      // Back view: handlebar tips peek behind torso before character body is drawn
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 11, py + 21.5);
      ctx.lineTo(cx - 6, py + 22);
      ctx.moveTo(cx + 6, py + 22);
      ctx.lineTo(cx + 11, py + 21.5);
      ctx.stroke();
    } else {
      // Front view ('down'): subtle saddle/frame hint behind legs
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(cx - 3.5, py + 27.5, 7, 3, 1.5);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, py + 40, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cape for Gym Leaders, Elite Four, and Champions
  if (style.role === 'gym_leader' || style.role === 'elite_four' || style.role === 'champion') {
    ctx.fillStyle = style.role === 'champion' ? '#b45309' : style.role === 'elite_four' ? '#581c87' : shade(style.jacket, -40);
    ctx.beginPath();
    ctx.moveTo(cx - 8, py + 20 - bob);
    ctx.lineTo(cx + 8, py + 20 - bob);
    ctx.lineTo(cx + 13, py + 38 - bob * 0.5);
    ctx.lineTo(cx - 13, py + 38 - bob * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Long/Twin/Bob/Braids hair back silhouette (properly oriented for front vs side profile!)
  const headY = py + 11 - bob + yOff;

  if ((hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'buns' || hairStyle === 'wavy') && dir !== 'up') {
    ctx.fillStyle = style.hair;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isSide) {
      const backLeft = dir === 'left' ? cx - 3 : cx - 11.2;
      ctx.roundRect(backLeft, headY - 2, 14.2, hairStyle === 'bob' || hairStyle === 'buns' ? 12.5 : 18.5, 5.5);
    } else {
      ctx.roundRect(cx - 10.5, headY - 2, 21, hairStyle === 'bob' || hairStyle === 'buns' ? 12 : 18, 6);
    }
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'twin_tails') {
    ctx.fillStyle = style.hair;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    if (isSide) {
      // Back twin-tail tucked slightly behind, main side twin-tail swept backward (never over the face)
      ctx.beginPath();
      ctx.ellipse(cx + backDir * 5.2, headY + 5.5, 2.8, 7, backDir * -0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + backDir * 8.8, headY + 4.5, 3.4, 8.2, backDir * -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(cx + backDir * 6.5 - 1.5, headY - 1.5, 3, 2);
    } else {
      ctx.beginPath();
      ctx.ellipse(cx - 10.5, headY + 4, 3.3, 8, 0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 10.5, headY + 4, 3.3, 8, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(cx - 11.5, headY - 1.5, 3, 2);
      ctx.fillRect(cx + 8.5, headY - 1.5, 3, 2);
    }
  } else if (hairStyle === 'braids' && dir !== 'up') {
    ctx.fillStyle = style.hair;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    if (isSide) {
      const backBraidX = cx + backDir * 8.4 - 1.7;
      const nearBraidX = cx + backDir * 4.2 - 1.7;
      ctx.beginPath();
      ctx.roundRect(backBraidX, headY + 1.5, 3.4, 14.5, 2);
      ctx.roundRect(nearBraidX, headY + 2, 3.6, 15, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(backBraidX + 0.2, headY + 12.2, 3, 2);
      ctx.fillRect(nearBraidX + 0.2, headY + 13, 3.2, 2);
    } else {
      ctx.beginPath();
      ctx.roundRect(cx - 11, headY + 1, 3.6, 15, 2);
      ctx.roundRect(cx + 7.4, headY + 1, 3.6, 15, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 10.8, headY + 12, 3.2, 2);
      ctx.fillRect(cx + 7.6, headY + 12, 3.2, 2);
    }
  }

  // Legs & Custom Shoes
  if (mountMode === 'walk') {
    if (isSide) {
      // Perfil: pernas viradas pro lado do rosto (longe escura atrás, perto na frente)
      const stepX = stride * 4;
      const lift = Math.abs(stride) * 1.5;
      const drawSideLeg = (footX: number, footY: number, pantsCol: string, shoe: string) => {
        ctx.fillStyle = pantsCol;
        ctx.beginPath();
        ctx.roundRect(footX - 2.2, footY, 4.4, 8, 2);
        ctx.fill();
        ctx.fillStyle = shoe;
        ctx.beginPath();
        // Sapato apontando para o lado do rosto
        ctx.roundRect(facing > 0 ? footX - 2.4 : footX - 4.4, footY + 5.5, 6.6, 4, 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(facing > 0 ? footX - 1.4 : footX - 3.4, footY + 8.3, 4, 1);
      };
      drawSideLeg(cx - facing * stepX - 1.5, py + 30 - lift, shade(style.pants, -30), shade(shoeCol, -25));
      drawSideLeg(cx + facing * stepX + 0.5, py + 30 - lift, style.pants, shoeCol);
    } else {
      const leftLegY = py + 30 + stride * 3;
      const rightLegY = py + 30 - stride * 3;
      // Left leg
      ctx.fillStyle = style.pants;
      ctx.beginPath();
      ctx.roundRect(cx - 6, leftLegY, 5, 8, 2);
      ctx.fill();
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.roundRect(cx - 6.5, leftLegY + 5.5, 6, 4.2, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(cx - 5.5, leftLegY + 8.3, 4, 1);
      // Right leg
      ctx.fillStyle = style.pants;
      ctx.beginPath();
      ctx.roundRect(cx + 1, rightLegY, 5, 8, 2);
      ctx.fill();
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.roundRect(cx + 0.5, rightLegY + 5.5, 6, 4.2, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(cx + 1.5, rightLegY + 8.3, 4, 1);
    }
  } else if (mountMode === 'bike') {
    if (isSide) {
      // Rider's near leg pedaling the crank
      const pedalAng = moving ? walkPhase * facing : 0.6;
      const footX = cx - facing * 1 + Math.cos(pedalAng) * 3.2;
      const footY = py + 34.5 + Math.sin(pedalAng) * 2.5;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - facing * 2.5, py + 26.5);
      ctx.lineTo(cx + facing * 1.5, py + 30.5);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = style.pants;
      ctx.lineWidth = 3.6;
      ctx.stroke();

      ctx.fillStyle = shoeCol;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(footX - 2.6, footY - 1.2, 5.4, 3.4, 1.5);
      ctx.fill();
      ctx.stroke();
    } else {
      // Front/Back view: legs straddling the bicycle frame on left & right
      const pedalShift = moving ? Math.sin(walkPhase) * 2.2 : 0;
      const leftFootY = py + 31.5 + pedalShift;
      const rightFootY = py + 31.5 - pedalShift;
      ctx.fillStyle = style.pants;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - 7.5, py + 26, 4.5, Math.max(4, leftFootY - (py + 26)), 2);
      ctx.roundRect(cx + 3, py + 26, 4.5, Math.max(4, rightFootY - (py + 26)), 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.roundRect(cx - 8, leftFootY - 1, 5.4, 3.6, 1.5);
      ctx.roundRect(cx + 2.6, rightFootY - 1, 5.4, 3.6, 1.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (mountMode === 'surf') {
    // Athletic balanced surfing stance with feet planted cleanly on top of the surfboard
    const stanceY = py + 27.5 + surfWave * 2.2;
    ctx.fillStyle = style.pants;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    if (isSide) {
      ctx.beginPath();
      ctx.roundRect(cx - 7.5, stanceY, 5.2, 6.2, 2);
      ctx.roundRect(cx + 2, stanceY - 0.5, 5.2, 6.5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.roundRect(cx - 8.2, stanceY + 4.2, 6.5, 3.6, 1.5);
      ctx.roundRect(cx + 1.5, stanceY + 4.2, 6.5, 3.6, 1.5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(cx - 7.5, stanceY, 5.2, 6.5, 2);
      ctx.roundRect(cx + 2.3, stanceY, 5.2, 6.5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.roundRect(cx - 8, stanceY + 4.5, 6.2, 3.6, 1.5);
      ctx.roundRect(cx + 1.8, stanceY + 4.5, 6.2, 3.6, 1.5);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Torso / Jacket / Dress / Outfit Style
  const bodyTop = py + 19 - bob + yOff;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = style.jacket;
  ctx.beginPath();
  if (style.role === 'nurse') {
    ctx.moveTo(cx - 7, bodyTop);
    ctx.lineTo(cx + 7, bodyTop);
    ctx.lineTo(cx + 10, bodyTop + 14);
    ctx.lineTo(cx - 10, bodyTop + 14);
    ctx.closePath();
  } else if (jacketStyle === 'coat') {
    ctx.moveTo(cx - 8, bodyTop);
    ctx.lineTo(cx + 8, bodyTop);
    ctx.lineTo(cx + 10, bodyTop + 14.5);
    ctx.lineTo(cx - 10, bodyTop + 14.5);
    ctx.closePath();
  } else if (jacketStyle === 'kimono') {
    ctx.moveTo(cx - 8.5, bodyTop);
    ctx.lineTo(cx + 8.5, bodyTop);
    ctx.lineTo(cx + 9.5, bodyTop + 15);
    ctx.lineTo(cx - 9.5, bodyTop + 15);
    ctx.closePath();
  } else {
    ctx.roundRect(cx - 8, bodyTop, 16, 13, 5);
  }
  ctx.fill();
  ctx.stroke();

  // Saia do uniforme marinheiro (sobre a calça)
  if (jacketStyle === 'sailor') {
    ctx.fillStyle = shade(style.jacket, -30);
    ctx.beginPath();
    ctx.moveTo(cx - 9, bodyTop + 11);
    ctx.lineTo(cx + 9, bodyTop + 11);
    ctx.lineTo(cx + 12.5, bodyTop + 16.5);
    ctx.lineTo(cx - 12.5, bodyTop + 16.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, bodyTop + 15);
    ctx.lineTo(cx + 12, bodyTop + 15);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
  }

  // Outfit inner details & backpack
  if (dir !== 'up') {
    ctx.fillStyle = '#f8fafc';
    if (style.role === 'professor') {
      ctx.fillRect(cx - 3, bodyTop + 1, 6, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 1, bodyTop + 2, 2, 5);
    } else if (style.role === 'nurse') {
      ctx.fillRect(cx - 5, bodyTop + 4, 10, 9);
    } else if (jacketStyle === 'kimono') {
      // Overlapping kimono collar & gold obi sash
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 4, bodyTop + 1);
      ctx.lineTo(cx + 2, bodyTop + 7);
      ctx.moveTo(cx + 4, bodyTop + 1);
      ctx.lineTo(cx - 1, bodyTop + 6);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 8.5, bodyTop + 7.5, 17, 3);
      ctx.strokeStyle = '#0f172a';
    } else if (jacketStyle === 'hoodie') {
      // Hoodie front pocket & drawstrings
      ctx.fillStyle = shade(style.jacket, -22);
      ctx.beginPath();
      ctx.roundRect(cx - 5.5, bodyTop + 6.5, 11, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 2.5, bodyTop + 1, 1.3, 4.5);
      ctx.fillRect(cx + 1.2, bodyTop + 1, 1.3, 4.5);
    } else if (jacketStyle === 'coat') {
      ctx.fillRect(cx - 2.6, bodyTop + 1, 5.2, 13);
      ctx.fillStyle = shade(style.jacket, 28);
      ctx.fillRect(cx - 5.5, bodyTop + 1, 2.5, 6);
      ctx.fillRect(cx + 3, bodyTop + 1, 2.5, 6);
    } else if (jacketStyle === 'vest') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 3.5, bodyTop + 1, 7, 11);
      ctx.fillStyle = shade(style.jacket, -18);
      ctx.fillRect(cx - 7.5, bodyTop + 1.5, 4, 10);
      ctx.fillRect(cx + 3.5, bodyTop + 1.5, 4, 10);
    } else if (jacketStyle === 'denim') {
      // Painel interno creme + botões dourados + bolsos
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 3, bodyTop + 1, 6, 11);
      ctx.fillStyle = '#facc15';
      for (let bi = 0; bi < 3; bi++) {
        ctx.beginPath();
        ctx.arc(cx, bodyTop + 3 + bi * 3.4, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = shade(style.jacket, -18);
      ctx.fillRect(cx - 7, bodyTop + 5, 3.4, 3.4);
      ctx.fillRect(cx + 3.6, bodyTop + 5, 3.4, 3.4);
    } else if (jacketStyle === 'sailor') {
      // Gola marinheiro branca + laço vermelho
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx - 6, bodyTop);
      ctx.lineTo(cx, bodyTop + 7);
      ctx.lineTo(cx - 1.8, bodyTop);
      ctx.closePath();
      ctx.moveTo(cx + 6, bodyTop);
      ctx.lineTo(cx, bodyTop + 7);
      ctx.lineTo(cx + 1.8, bodyTop);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(cx, bodyTop + 5);
      ctx.lineTo(cx - 4, bodyTop + 3);
      ctx.lineTo(cx - 4, bodyTop + 8);
      ctx.closePath();
      ctx.moveTo(cx, bodyTop + 5);
      ctx.lineTo(cx + 4, bodyTop + 3);
      ctx.lineTo(cx + 4, bodyTop + 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, bodyTop + 5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(cx - 2.5, bodyTop + 1, 5, 10);
    }
    if (style.isPlayer && (dir === 'left' || dir === 'right')) {
      const packX = dir === 'left' ? cx + 5.5 : cx - 10.5;
      ctx.fillStyle = style.backpackColor || '#b45309';
      ctx.beginPath();
      ctx.roundRect(packX, bodyTop + 1.5, 5, 9.5, 2.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.isPlayer) {
    if (jacketStyle === 'hoodie') {
      ctx.fillStyle = shade(style.jacket, -15);
      ctx.beginPath();
      ctx.roundRect(cx - 6.5, bodyTop - 1.5, 13, 5, 2.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = style.backpackColor || '#b45309';
    ctx.beginPath();
    ctx.roundRect(cx - 6.5, bodyTop + 1, 13, 10.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx - 4, bodyTop + 3, 8, 2);
  }

  // Front/Back Bicycle foreground parts (wheel + fork + handlebars in front of torso for 'down', rear wheel & fender behind rider for 'up')
  if (mountMode === 'bike' && !isSide) {
    const treadShift = moving ? Math.sin(walkPhase * 2) * 1.5 : 0;
    if (dir === 'down') {
      // Front vertical wheel centered under handlebars
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(cx - 2.7, py + 29, 5.4, 13, 2.6);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(cx - 1.0, py + 31.5 + treadShift * 0.4, 2.0, 8, 1);
      ctx.fill();

      // Red front fork & stem
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(cx - 2.2, py + 22.5, 4.4, 10, 1.8);
      ctx.fill();
      ctx.stroke();

      // Wide front handlebars + grips + center headlight
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 9.5, py + 22);
      ctx.lineTo(cx + 9.5, py + 22);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 7, py + 22);
      ctx.lineTo(cx + 7, py + 22);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, py + 24.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (dir === 'up') {
      // Saddle + red rear fender + reflector + centered vertical rear tire
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - 3.8, py + 26.5, 7.6, 3.2, 1.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(cx - 2.8, py + 28.5, 5.6, 4.5, 2);
      ctx.fill();
      ctx.stroke();

      // Rear vertical tire
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(cx - 2.8, py + 30, 5.6, 12, 2.6);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(cx - 1.0, py + 32.5 + treadShift * 0.4, 2.0, 7, 1);
      ctx.fill();

      // Bright red rear tail reflector
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, py + 30.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Arms swinging gently (or gripping bike handlebars!)
  const armSwing = moving ? stride * 2.5 : 0;
  const sleeveCol = jacketStyle === 'vest' ? '#f8fafc' : style.jacket;
  ctx.fillStyle = sleeveCol;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  if (mountMode === 'bike') {
    if (isSide) {
      // Near arm reaching forward to handlebar grip
      const handX = cx + facing * 8.2;
      const handY = py + 21.8;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + facing * 1, bodyTop + 3);
      ctx.lineTo(handX, handY);
      ctx.stroke();
      ctx.strokeStyle = sleeveCol;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = style.skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      // Both arms gripping the left & right handlebar grips
      for (const sideSign of [-1, 1]) {
        const shoulíderX = cx + sideSign * 8;
        const gripX = cx + sideSign * 8.5;
        const gripY = py + 22;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoulíderX, bodyTop + 2.5);
        ctx.lineTo(gripX, gripY);
        ctx.stroke();
        ctx.strokeStyle = sleeveCol;
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.fillStyle = style.skin;
        ctx.beginPath();
        ctx.arc(gripX, gripY, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
  } else if (dir === 'down' || dir === 'up') {
    ctx.beginPath();
    ctx.roundRect(cx - 11, bodyTop + 1 + armSwing, 4, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx + 7, bodyTop + 1 - armSwing, 4, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = style.skin;
    ctx.beginPath();
    ctx.arc(cx - 9, bodyTop + 10 + armSwing, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 9, bodyTop + 10 - armSwing, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const armX = cx - 2;
    ctx.beginPath();
    ctx.roundRect(armX, bodyTop + 2 + armSwing * 0.5, 4.5, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = style.skin;
    ctx.beginPath();
    ctx.arc(armX + 2.2, bodyTop + 11 + armSwing * 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head (smooth rounded anime head)
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(cx, headY, 9.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair Base & Styles
  ctx.fillStyle = style.hair;
  if (dir === 'up') {
    ctx.beginPath();
    ctx.arc(cx, headY - 0.5, 9.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'wavy') {
      ctx.beginPath();
      ctx.roundRect(cx - 9.2, headY + 2, 18.4, hairStyle === 'bob' ? 8 : 13, 5);
      ctx.fill();
      ctx.stroke();
      if (hairStyle === 'wavy') {
        for (let sx = cx - 7; sx <= cx + 7; sx += 3.6) {
          ctx.beginPath();
          ctx.arc(sx, headY + 15, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (hairStyle === 'buns') {
      for (const bunSide of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + bunSide * 8, headY - 5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (hairStyle === 'side_ponytail') {
      ctx.beginPath();
      ctx.ellipse(cx + 8.2, headY + 5, 3.4, 7.6, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + 5.4, headY - 1, 3.6, 2);
    } else if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(cx, headY + 7, 4.2, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 3, headY + 1, 6, 2);
    } else if (hairStyle === 'braids') {
      ctx.beginPath();
      ctx.roundRect(cx - 8, headY + 3, 4, 12, 2);
      ctx.roundRect(cx + 4, headY + 3, 4, 12, 2);
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.roundRect(cx - 2.8, headY - 12, 5.6, 14, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'curly') {
      for (const ox of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.arc(cx + ox, headY - 7, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (hairStyle === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(cx - 8, headY - 4);
      ctx.lineTo(cx - 10, headY - 9);
      ctx.lineTo(cx - 4, headY - 8);
      ctx.lineTo(cx, headY - 12);
      ctx.lineTo(cx + 4, headY - 8);
      ctx.lineTo(cx + 10, headY - 9);
      ctx.lineTo(cx + 8, headY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (style.role === 'nurse') {
      ctx.beginPath();
      ctx.arc(cx - 9, headY + 3, 3.3, 0, Math.PI * 2);
      ctx.arc(cx + 9, headY + 3, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (isSide) {
    // True side-profile hair covering the back/nape of the skull cleanly and sweeping bangs forward
    const drawSideHairShell = (bangStyle: 'smooth' | 'spiky') => {
      ctx.beginPath();
      if (dir === 'left') {
        ctx.arc(cx, headY - 1.2, 9.6, Math.PI * 1.04, Math.PI * 0.24);
        ctx.lineTo(cx + 2.8, headY + 3.2);
        ctx.lineTo(cx + 1.4, headY - 1.2);
        if (bangStyle === 'spiky') {
          ctx.lineTo(cx - 2.4, headY - 3.6);
          ctx.lineTo(cx - 4.4, headY - 1.2);
          ctx.lineTo(cx - 6.8, headY - 3.4);
        } else {
          ctx.quadraticCurveTo(cx - 3.2, headY - 4.2, cx - 8.6, headY - 2);
        }
      } else {
        ctx.arc(cx, headY - 1.2, 9.6, Math.PI * 0.76, Math.PI * 1.96);
        if (bangStyle === 'spiky') {
          ctx.lineTo(cx + 6.8, headY - 3.4);
          ctx.lineTo(cx + 4.4, headY - 1.2);
          ctx.lineTo(cx + 2.4, headY - 3.6);
          ctx.lineTo(cx - 1.4, headY - 1.2);
        } else {
          ctx.quadraticCurveTo(cx + 3.2, headY - 4.2, cx - 1.4, headY - 1.2);
        }
        ctx.lineTo(cx - 2.8, headY + 3.2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (bangStyle === 'spiky') {
        ctx.beginPath();
        ctx.moveTo(cx + backDir * 5.5, headY - 8.5);
        ctx.lineTo(cx + backDir * 11.2, headY - 9.5);
        ctx.lineTo(cx + backDir * 8.2, headY - 4.5);
        ctx.lineTo(cx + backDir * 11.5, headY - 3.2);
        ctx.lineTo(cx + backDir * 7.8, headY + 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    if (hairStyle === 'short' || hairStyle === 'bob' || hairStyle === 'long' || hairStyle === 'ponytail' || hairStyle === 'twin_tails' || hairStyle === 'braids' || hairStyle === 'buns' || hairStyle === 'side_ponytail' || hairStyle === 'wavy') {
      drawSideHairShell('smooth');
    } else if (hairStyle === 'mohawk') {
      drawSideHairShell('smooth');
      ctx.beginPath();
      ctx.moveTo(cx + facing * 3.5, headY - 8.5);
      ctx.lineTo(cx + facing * 1.5, headY - 14.5);
      ctx.lineTo(cx + backDir * 2.5, headY - 13.8);
      ctx.lineTo(cx + backDir * 7.5, headY - 12);
      ctx.lineTo(cx + backDir * 9.5, headY - 4.5);
      ctx.lineTo(cx + backDir * 3, headY - 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'curly') {
      drawSideHairShell('smooth');
      for (const [ox, oy] of [
        [facing * 4.5, -6.4],
        [0, -8.2],
        [backDir * 5.2, -6.5],
        [backDir * 7.8, -1.5],
        [backDir * 6.8, 3.5],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox, headY + oy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      drawSideHairShell('spiky');
    }

    if (hairStyle === 'ponytail') {
      const tailX = cx + backDir * 9.4;
      ctx.beginPath();
      ctx.ellipse(tailX, headY + 3, 3.6, 7.6, backDir * -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + backDir * 7.4 - 1.5, headY - 1.2, 3, 2);
    }

    if (hairStyle === 'buns') {
      ctx.beginPath();
      ctx.arc(cx + facing * 5, headY - 7.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(cx + facing * 5 - 2, headY - 4);
      ctx.lineTo(cx + facing * 5 + 2, headY - 4);
      ctx.lineTo(cx + facing * 5, headY - 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = style.hair;
    }

    if (hairStyle === 'side_ponytail') {
      ctx.beginPath();
      ctx.ellipse(cx + backDir * 7.8, headY + 4.5, 3.4, 7.6, backDir * -0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx + backDir * 6.2 - 1.5, headY - 1.8, 3, 2.2);
      ctx.fillStyle = style.hair;
    }

    if (style.role === 'nurse') {
      ctx.fillStyle = style.hair;
      ctx.beginPath();
      ctx.arc(cx + backDir * 7.6, headY + 3.4, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Front hair crown by hairStyle (dir === 'down')
    if (hairStyle === 'short' || hairStyle === 'bob') {
      ctx.beginPath();
      ctx.arc(cx, headY - 1.5, 9.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.lineTo(cx + 8.5, headY - 1);
      ctx.quadraticCurveTo(cx, headY - 4.5, cx - 8.5, headY - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.arc(cx, headY - 2, 9.4, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 3.5, headY - 6);
      ctx.lineTo(cx - 2, headY - 14.5);
      ctx.lineTo(cx + 0.5, headY - 11.5);
      ctx.lineTo(cx + 2.5, headY - 15);
      ctx.lineTo(cx + 4, headY - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'curly') {
      ctx.beginPath();
      ctx.arc(cx, headY - 2, 9.8, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();
      for (const [ox, oy] of [
        [-7.5, -4],
        [-3, -7.5],
        [3, -7.5],
        [7.5, -4],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox, headY + oy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (hairStyle === 'buns') {
      // Coques duplos com lacinhos + franja lisa
      ctx.beginPath();
      ctx.arc(cx, headY - 1.5, 9.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.lineTo(cx + 8.5, headY - 1);
      ctx.quadraticCurveTo(cx, headY - 4.5, cx - 8.5, headY - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const bunSide of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + bunSide * 8.8, headY - 6.5, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(cx + bunSide * 8.8 - 2.2, headY - 3);
        ctx.lineTo(cx + bunSide * 8.8 + 2.2, headY - 3);
        ctx.lineTo(cx + bunSide * 8.8, headY - 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = style.hair;
      }
    } else if (hairStyle === 'side_ponytail') {
      // Franja lisa + rabo lateral alto (estilo Maya)
      ctx.beginPath();
      ctx.arc(cx, headY - 1.5, 9.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.lineTo(cx + 8.5, headY - 1);
      ctx.quadraticCurveTo(cx, headY - 4.5, cx - 8.5, headY - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + 8.6, headY + 4.5, 3.4, 8, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx + 5.6, headY - 2.2, 3.6, 2.2);
      ctx.fillStyle = style.hair;
    } else {
      ctx.beginPath();
      ctx.arc(cx, headY - 1.5, 9.5, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(cx + 9.5, headY + 3);
      ctx.lineTo(cx + 6.5, headY - 1);
      ctx.lineTo(cx + 2, headY - 3.5);
      ctx.lineTo(cx - 2, headY - 1);
      ctx.lineTo(cx - 6.5, headY - 3);
      ctx.lineTo(cx - 9.5, headY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Nurse hair loops (front)
    if (style.role === 'nurse') {
      ctx.beginPath();
      ctx.arc(cx - 9, headY + 3, 3.5, 0, Math.PI * 2);
      ctx.arc(cx + 9, headY + 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (dir !== 'up') {

    // Brilho no cabelo (faixa de luz estilo fofo/clay)
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + (isSide ? backDir * 1.2 : -1), headY - 2, isSide ? 8.2 : 7, Math.PI * 1.12, Math.PI * 1.5);
    ctx.stroke();

    // Expressive Anime Eyes (with white glint + custom iris color)
    const eyeShift = dir === 'left' ? -3.2 : dir === 'right' ? 3.2 : 0;
    const drawEye = (ex: number, ey: number) => {
      // Piscada ocasional (ritmo próprio por posição do personagem)
      const blinkSeed = Math.abs(Math.sin(px * 0.37 + py * 0.91)) * 3;
      const blinking = timeSec > 0 && (timeSec + blinkSeed) % 3.4 < 0.13;
      if (blinking) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ex - 2.2, ey + 0.4);
        ctx.lineTo(ex + 2.2, ey + 0.4);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.5, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.ellipse(ex + (dir === 'left' ? -0.4 : dir === 'right' ? 0.4 : 0), ey + 0.3, 1.7, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 1.3, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.9, ey + 1.3, 0.6, 0, Math.PI * 2);
      ctx.fill();
      // Cílio superior
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.5, 3.0, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    };

    if (dir === 'down') {
      drawEye(cx - 3.6, headY + 1.5);
      drawEye(cx + 3.6, headY + 1.5);
      // Bochechas redondas + sorrisinho
      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - 6, headY + 3.8, 2.3, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 6, headY + 3.8, 2.3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, headY + 3.4, 2.0, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    } else {
      drawEye(cx + eyeShift, headY + 1.5);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx + eyeShift - facing * 0.8, headY + 3.9, 1.9, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx + eyeShift + facing * 1.2, headY + 3.6, 1.5, Math.PI * 0.15, Math.PI * 0.8);
      ctx.stroke();
    }

    // Face accessories (front/side views)
    if (faceAccessory === 'glasses' || faceAccessory === 'sunglasses') {
      ctx.strokeStyle = faceAccessory === 'sunglasses' ? '#0f172a' : '#e2e8f0';
      ctx.fillStyle = faceAccessory === 'sunglasses' ? 'rgba(15, 23, 42, 0.85)' : 'rgba(186, 230, 253, 0.32)';
      ctx.lineWidth = 1.2;
      if (dir === 'down') {
        ctx.beginPath();
        ctx.roundRect(cx - 7, headY - 0.8, 5.8, 4.4, 1.4);
        ctx.roundRect(cx + 1.2, headY - 0.8, 5.8, 4.4, 1.4);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 1.2, headY + 1);
        ctx.lineTo(cx + 1.2, headY + 1);
        ctx.stroke();
      } else {
        const gx = dir === 'left' ? cx - 6 : cx + 0.2;
        ctx.beginPath();
        ctx.roundRect(gx, headY - 0.8, 5.8, 4.4, 1.4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
    } else if (faceAccessory === 'goggles') {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      if (dir === 'down') {
        ctx.beginPath();
        ctx.roundRect(cx - 7.5, headY - 5, 6.2, 3.8, 1.8);
        ctx.roundRect(cx + 1.3, headY - 5, 6.2, 3.8, 1.8);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(dir === 'left' ? cx - 6 : cx + 0.5, headY - 5, 5.5, 3.8, 1.8);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#0f172a';
    } else if (faceAccessory === 'bandaid' && dir === 'down') {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 0.8;
      ctx.fillRect(cx + 3.2, headY + 3.2, 4.2, 2);
      ctx.strokeRect(cx + 3.2, headY + 3.2, 4.2, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
    }
  }

  // Scarf (neck accessory visible from all 4 directions)
  if (faceAccessory === 'scarf') {
    ctx.fillStyle = shade(style.jacket, 35);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(cx - 7.5, bodyTop - 2, 15, 4.5, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(dir === 'up' ? cx - 2 : cx + 2, bodyTop + 1.5, 4.2, 7.5, 1.8);
    ctx.fill();
    ctx.stroke();
  }

  // Presilhas/decorações de cabelo (decor)
  const hairDecor = style.hairDecor || 'none';
  if (hairDecor !== 'none' && dir !== 'up') {
    const decorX = isSide ? cx + facing * 6.5 : cx + 7.5;
    const decorY = headY - 4;
    if (hairDecor === 'star') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(decorX, decorY - 3.4);
      ctx.lineTo(decorX + 1.1, decorY - 1.1);
      ctx.lineTo(decorX + 3.4, decorY);
      ctx.lineTo(decorX + 1.1, decorY + 1.1);
      ctx.lineTo(decorX, decorY + 3.4);
      ctx.lineTo(decorX - 1.1, decorY + 1.1);
      ctx.lineTo(decorX - 3.4, decorY);
      ctx.lineTo(decorX - 1.1, decorY - 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    } else if (hairDecor === 'pokeball') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(decorX, decorY, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(decorX, decorY, 3.1, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(decorX, decorY, 3.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(decorX, decorY, 1.1, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hairDecor === 'flower') {
      ctx.fillStyle = '#f9a8d4';
      for (let pi = 0; pi < 5; pi++) {
        const ang = (pi / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(decorX + Math.cos(ang) * 2.2, decorY + Math.sin(ang) * 2.2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(decorX, decorY, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairDecor === 'bow') {
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.moveTo(decorX, decorY);
      ctx.lineTo(decorX - 4.4, decorY - 2.6);
      ctx.lineTo(decorX - 4.4, decorY + 2.6);
      ctx.closePath();
      ctx.moveTo(decorX, decorY);
      ctx.lineTo(decorX + 4.4, decorY - 2.6);
      ctx.lineTo(decorX + 4.4, decorY + 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(decorX, decorY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hats & Headgear
  const capCol = style.hatColor || style.jacket;
  if (style.hatStyle === 'classic' || style.hatStyle === 'alola') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.arc(cx, headY - 3, 9.6, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (dir === 'down') {
      ctx.fillStyle = style.hatStyle === 'alola' ? '#facc15' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, headY - 4.5, 3.6, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade(capCol, -25);
      ctx.beginPath();
      ctx.ellipse(cx, headY - 2.5, 8.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (dir === 'left' || dir === 'right') {
      const vx = dir === 'left' ? cx - 8 : cx + 8;
      ctx.fillStyle = shade(capCol, -25);
      ctx.beginPath();
      ctx.ellipse(vx, headY - 2.5, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.hatStyle === 'visor') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.roundRect(cx - 9, headY - 6, 18, 4, 2);
    ctx.fill();
    ctx.stroke();
    if (dir === 'down') {
      ctx.fillStyle = shade(capCol, -28);
      ctx.beginPath();
      ctx.ellipse(cx, headY - 2.5, 8.2, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isSide) {
      const vx = cx + facing * 8;
      ctx.fillStyle = shade(capCol, -28);
      ctx.beginPath();
      ctx.ellipse(vx, headY - 2.5, 5, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.hatStyle === 'beanie') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.arc(cx, headY - 3.5, 9.7, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Folded ribbed cuff
    ctx.fillStyle = shade(capCol, -20);
    ctx.beginPath();
    ctx.roundRect(cx - 9.8, headY - 5.5, 19.6, 3.6, 1.8);
    ctx.fill();
    ctx.stroke();
    // Pom-pom
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, headY - 13.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style.hatStyle === 'bandana') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.roundRect(cx - 9.6, headY - 6.8, 19.2, 4.2, 2);
    ctx.fill();
    ctx.stroke();
    // Bandana emblem or knot
    if (dir === 'down') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, headY - 4.7, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (dir === 'up') {
      ctx.fillStyle = shade(capCol, -18);
      ctx.beginPath();
      ctx.moveTo(cx, headY - 4.5);
      ctx.lineTo(cx - 4.5, headY + 0.5);
      ctx.lineTo(cx + 4.5, headY + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = shade(capCol, -18);
      ctx.beginPath();
      ctx.moveTo(cx + backDir * 8, headY - 4.5);
      ctx.lineTo(cx + backDir * 13, headY - 2);
      ctx.lineTo(cx + backDir * 12, headY + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.hatStyle === 'fedora') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.roundRect(cx - 6.5, headY - 11.5, 13, 7, 3);
    ctx.fill();
    ctx.stroke();
    // Hat ribbon band
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 6.2, headY - 6.5, 12.4, 2);
    // Wide brim
    ctx.fillStyle = shade(capCol, -20);
    ctx.beginPath();
    ctx.ellipse(cx, headY - 4.2, 12.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style.hatStyle === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx - 7, headY - 6.5);
    ctx.lineTo(cx - 7.5, headY - 13);
    ctx.lineTo(cx - 3, headY - 9.5);
    ctx.lineTo(cx, headY - 15);
    ctx.lineTo(cx + 3, headY - 9.5);
    ctx.lineTo(cx + 7.5, headY - 13);
    ctx.lineTo(cx + 7, headY - 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, headY - 9, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hatStyle === 'beret') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    const beretShift = isSide ? backDir * 1.6 : 1.5;
    const beretTilt = isSide ? backDir * 0.18 : -0.18;
    ctx.ellipse(cx + beretShift, headY - 8.5, 10.5, 4.5, beretTilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 0.8, headY - 14, 1.6, 2);
  } else if (style.hatStyle === 'headphones') {
    ctx.strokeStyle = shade(capCol, -10);
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, headY - 1, 10.6, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = capCol;
    ctx.beginPath();
    if (isSide) {
      ctx.roundRect(cx + backDir * 1.2 - 2.4, headY - 2.5, 4.8, 7.2, 2.2);
    } else {
      ctx.roundRect(cx - 12, headY - 3, 3.6, 7, 1.8);
      ctx.roundRect(cx + 8.4, headY - 3, 3.6, 7, 1.8);
    }
    ctx.fill();
    ctx.stroke();
  } else if (style.hatStyle === 'straw_hat') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(cx, headY - 5, 13.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, headY - 6, 8, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = capCol;
    ctx.fillRect(cx - 7.8, headY - 7.8, 15.6, 2.2);
  } else if (style.hatStyle === 'helmet') {
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.arc(cx, headY - 2.5, 10.4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 1.5, headY - 12.5, 3, 7);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.roundRect(cx - 8, headY - 4.2, 16, 3.2, 1.4);
    ctx.fill();
  } else if (style.hatStyle === 'cat_cap') {
    // Boné fofo com orelhinhas de gato
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.arc(cx, headY - 3, 9.8, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const earSide of [-1, 1]) {
      const earX = cx + earSide * 7;
      ctx.beginPath();
      ctx.moveTo(earX - 3.4, headY - 9.5);
      ctx.lineTo(earX, headY - 15);
      ctx.lineTo(earX + 3.4, headY - 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(earX - 1.6, headY - 10.2);
      ctx.lineTo(earX, headY - 12.8);
      ctx.lineTo(earX + 1.6, headY - 10.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = capCol;
    }
    if (dir === 'down' || isSide) {
      ctx.fillStyle = shade(capCol, -18);
      ctx.beginPath();
      ctx.ellipse(cx + (isSide ? facing * 8 : 0), headY - 3.5, isSide ? 5 : 8.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.hatStyle === 'nurse') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 6, headY - 12, 12, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(cx - 1, headY - 11, 2, 4);
    ctx.fillRect(cx - 2, headY - 10, 4, 2);
  }

  ctx.restore();
}

/**
 * Draws cohesive, multi-tile illustrated Pokémon RPG buildings.
 */
export function drawBuilding(
  ctx: CanvasRenderingContext2D,
  b: MapBuilding,
  tileSize: number,
  timeSec: number
) {
  const bx = b.x * tileSize;
  const by = b.y * tileSize;
  const bw = b.w * tileSize;
  const bh = b.h * tileSize;

  ctx.save();

  // Largura real da zona de entrada aceita pelo motor (tiles centrais da última linha)
  const entryDoorW = Math.max(26, Math.min(bw - 24, ((Math.floor(b.w / 2) - Math.floor((b.w - 1) / 2) + 1) * tileSize) - 8));

  const roofH = Math.floor(bh * 0.48);
  const wallY = by + roofH;
  const wallH = bh - roofH;

  // Profundidade 2.5D (Fase 1): faces laterais dentro do footprint, topo do
  // telhado como faixa plana no alto e sombra diagonal de contato. Desenhado
  // ANTES da fachada de cada kind (a fachada cobre o centro; as laterais
  // ficam visíveis só nas bordas, sem furar tile vizinho).
  if (b.kind !== 'ship') {
    const depth = Math.min(14, Math.max(6, tileSize * 0.3));
    // esquerda (mais escura) e direita (mais clara)
    ctx.fillStyle = 'rgba(15,23,42,0.34)';
    ctx.beginPath();
    ctx.moveTo(bx + 4, wallY - 4);
    ctx.lineTo(bx + 4 + depth, wallY - 4 - depth);
    ctx.lineTo(bx + bw - 4 - depth, wallY - 4 - depth);
    ctx.lineTo(bx + bw - 4, by + bh - 4);
    ctx.lineTo(bx + 4, by + bh - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.moveTo(bx + bw - 4 - depth, wallY - 4 - depth);
    ctx.lineTo(bx + bw - 4, wallY - 4 - depth + depth);
    ctx.lineTo(bx + bw - 4, by + bh - 4);
    ctx.closePath();
    ctx.fill();
    // topo do telhado (plano superior visível)
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(bx + 4 + depth, wallY - 4 - depth);
    ctx.lineTo(bx + bw - 4 - depth, wallY - 4 - depth);
    ctx.lineTo(bx + bw - 4, wallY - 4);
    ctx.lineTo(bx + 4, wallY - 4);
    ctx.closePath();
    ctx.fill();
    // sombra diagonal de contato (SE, dentro da base)
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.45, by + bh - 2);
    ctx.lineTo(bx + bw + 2, by + bh - 2);
    ctx.lineTo(bx + bw + 4, by + bh + 2);
    ctx.lineTo(bx + bw * 0.62, by + bh + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.20)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 4, wallY - 4, bw - 8, wallH + 2);
  }

  if (b.kind === 'pokecenter') {
    // Pearl-white stone base com gradiente + juntas de painel
    const pcWallGrad = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
    pcWallGrad.addColorStop(0, '#ffffff');
    pcWallGrad.addColorStop(0.65, '#f1f5f9');
    pcWallGrad.addColorStop(1, '#dbe4ee');
    ctx.fillStyle = pcWallGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(100,116,139,0.20)';
    ctx.lineWidth = 1.1;
    for (let sx = bx + 24; sx < bx + bw - 12; sx += 30) {
      ctx.beginPath();
      ctx.moveTo(sx, wallY - 4);
      ctx.lineTo(sx, by + bh - 8);
      ctx.stroke();
    }
    ctx.restore();

    // Bottom red trim stripe
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx + 6, by + bh - 10, bw - 12, 6);

    // Glowing cyan-lit windows com moldura + brilho diagonal
    for (const wx of [bx + 16, bx + bw - 38]) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(wx - 2, wallY + 8, 26, 22, 3);
      ctx.fill();
      const winGrad = ctx.createLinearGradient(wx, wallY + 10, wx + 22, wallY + 28);
      winGrad.addColorStop(0, '#7dd3fc');
      winGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = winGrad;
      ctx.fillRect(wx, wallY + 10, 22, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(wx + 3, wallY + 28);
      ctx.lineTo(wx + 9, wallY + 10);
      ctx.lineTo(wx + 13, wallY + 10);
      ctx.lineTo(wx + 7, wallY + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx + 10, wallY + 10, 2, 18);
    }

    // Sliding glass doors com moldura escura (largura = zona de entrada real)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - entryDoorW / 2, wallY + 9, entryDoorW, wallH - 11, 6);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - (entryDoorW - 6) / 2, wallY + 12, entryDoorW - 6, wallH - 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(bx + bw / 2 - entryDoorW / 2 + 4, wallY + 16, 10, wallH - 22);

    // Rounded Crimson Dome Roof with metallic sheen
    const pcRoofGrad = ctx.createLinearGradient(0, by + 4, 0, by + roofH);
    pcRoofGrad.addColorStop(0, '#f87171');
    pcRoofGrad.addColorStop(0.45, '#dc2626');
    pcRoofGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = pcRoofGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, bw, roofH, [24, 24, 8, 8]);
    ctx.fill();
    // Fileiras de telha acompanhando a cúpula
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, bw, roofH, [24, 24, 8, 8]);
    ctx.clip();
    ctx.strokeStyle = 'rgba(69, 10, 10, 0.30)';
    ctx.lineWidth = 1.4;
    for (let rr = 1; rr < 5; rr++) {
      const yy = by + 4 + (roofH * rr) / 5;
      ctx.beginPath();
      ctx.moveTo(bx, yy);
      ctx.lineTo(bx + bw, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(69, 10, 10, 0.16)';
    for (let k = 1; k < 10; k++) {
      const xx = bx + (bw * k) / 10;
      ctx.beginPath();
      ctx.moveTo(xx, by + 4);
      ctx.lineTo(xx, by + 4 + roofH);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, bw, roofH, [24, 24, 8, 8]);
    ctx.stroke();
    // Brilho da cúpula + sombra do beiral
    ctx.fillStyle = 'rgba(254, 202, 202, 0.55)';
    ctx.beginPath();
    ctx.roundRect(bx + 14, by + 10, bw * 0.34, 7, 4);
    ctx.fill();
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(bx, by + roofH + 1, bw, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(bx + 4, by + roofH + 5, bw - 8, 7);

    // Placa POKÉCENTER sob o beiral + floreiras na base
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 62, wallY - 10, 124, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POKÉCENTER', bx + bw / 2, wallY + 2);
    for (const planterX of [bx + 12, bx + bw - 44]) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(planterX, by + bh - 18, 32, 7);
      ctx.fillStyle = '#16a34a';
      for (let fi = 0; fi < 4; fi++) {
        ctx.beginPath();
        ctx.arc(planterX + 5 + fi * 8, by + bh - 18, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const pCols = ['#ef4444', '#f59e0b', '#ec4899', '#38bdf8'];
      for (let fi = 0; fi < 4; fi++) {
        ctx.fillStyle = pCols[fi];
        ctx.beginPath();
        ctx.arc(planterX + 5 + fi * 8, by + bh - 20, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Centered Glowing Poké Ball Crest
    const pcx = bx + bw / 2;
    const pcy = by + roofH / 2 + 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pcx, pcy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(pcx, pcy, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(pcx, pcy, 16, 0, Math.PI * 2);
    ctx.moveTo(pcx - 16, pcy);
    ctx.lineTo(pcx + 16, pcy);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pcx, pcy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Props do entorno: banco, quadro de avisos, lixeiras, tapete e placa de cruz (todos fora da fachada)
    const centerBaseY = by + bh;
    // Banco de jardim detalhado à esquerda do prédio (estrados, encosto, braços, sombra)
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(bx - 24, centerBaseY - 1, 21, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pernas de ferro dos dois lados
    ctx.fillStyle = '#44403c';
    ctx.fillRect(bx - 40, centerBaseY - 11, 3.4, 10);
    ctx.fillRect(bx - 11, centerBaseY - 11, 3.4, 10);
    ctx.fillRect(bx - 42, centerBaseY - 2.5, 8, 2.4);
    ctx.fillRect(bx - 14, centerBaseY - 2.5, 8, 2.4);
    // Assento em dois estrados com brilho no topo
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bx - 42, centerBaseY - 14, 36, 3.4);
    ctx.fillRect(bx - 42, centerBaseY - 9.6, 36, 3.4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(bx - 42, centerBaseY - 14, 36, 1.2);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx - 42, centerBaseY - 14, 36, 3.4);
    ctx.strokeRect(bx - 42, centerBaseY - 9.6, 36, 3.4);
    // Suportes do encosto + estrados do encosto
    ctx.fillStyle = '#57534e';
    ctx.fillRect(bx - 41, centerBaseY - 26, 3, 13);
    ctx.fillRect(bx - 10, centerBaseY - 26, 3, 13);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bx - 42, centerBaseY - 26, 36, 3.4);
    ctx.fillRect(bx - 42, centerBaseY - 20.5, 36, 3.4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(bx - 42, centerBaseY - 26, 36, 1.2);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx - 42, centerBaseY - 26, 36, 3.4);
    ctx.strokeRect(bx - 42, centerBaseY - 20.5, 36, 3.4);
    // Braços laterais
    ctx.fillStyle = '#92400e';
    ctx.fillRect(bx - 43, centerBaseY - 19, 5, 2.6);
    ctx.fillRect(bx - 8, centerBaseY - 19, 5, 2.6);
    ctx.strokeRect(bx - 43, centerBaseY - 19, 5, 2.6);
    ctx.strokeRect(bx - 8, centerBaseY - 19, 5, 2.6);
    // (Quadro de avisos removido: detalhe poluía a cena — banco sozinho já marca o ponto)
    // Lixeiras ao lado da porta
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 30, centerBaseY - 12, 9, 12, 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 20, centerBaseY - 12, 9, 12, 2);
    ctx.fill();
    ctx.strokeStyle = '#166534';
    ctx.stroke();
    // Tapete vermelho na entrada
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 16, centerBaseY - 1);
    ctx.lineTo(bx + bw / 2 + 16, centerBaseY - 1);
    ctx.lineTo(bx + bw / 2 + 21, centerBaseY + 5);
    ctx.lineTo(bx + bw / 2 - 11, centerBaseY + 5);
    ctx.closePath();
    ctx.fill();
    // Placa com cruz médica na parede, entre a janela e a porta
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(bx + 46, wallY + 16, 18, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(bx + 53, wallY + 19, 4, 8);
    ctx.fillRect(bx + 50, wallY + 21, 10, 3.4);
  } else if (b.kind === 'pokemart') {
    // Light blue-gray walls com gradiente
    const martWallGrad = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
    martWallGrad.addColorStop(0, '#f0f9ff');
    martWallGrad.addColorStop(0.65, '#e0f2fe');
    martWallGrad.addColorStop(1, '#bcd9f2');
    ctx.fillStyle = martWallGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.fill();
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Storefront glass display com montantes + brilho
    const storeGrad = ctx.createLinearGradient(0, wallY + 12, 0, wallY + 32);
    storeGrad.addColorStop(0, '#d9f2ff');
    storeGrad.addColorStop(1, '#8ecdf5');
    ctx.fillStyle = storeGrad;
    ctx.fillRect(bx + 14, wallY + 12, bw - 28, 20);
    // Prateleiras com produtos dentro da vitrine
    ctx.fillStyle = 'rgba(7,89,133,0.55)';
    ctx.fillRect(bx + 16, wallY + 24, bw - 32, 2);
    const shelfCols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
    for (let bi = 0; bi < 6; bi++) {
      ctx.fillStyle = shelfCols[bi % shelfCols.length];
      ctx.fillRect(bx + 19 + bi * ((bw - 38) / 6), wallY + 18, 9, 6);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(bx + 20, wallY + 32);
    ctx.lineTo(bx + 30, wallY + 12);
    ctx.lineTo(bx + 38, wallY + 12);
    ctx.lineTo(bx + 28, wallY + 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 14, wallY + 12, bw - 28, 20);
    ctx.lineWidth = 1.4;
    for (let mx = bx + 14 + (bw - 28) / 3; mx < bx + bw - 20; mx += (bw - 28) / 3) {
      ctx.beginPath();
      ctx.moveTo(mx, wallY + 12);
      ctx.lineTo(mx, wallY + 32);
      ctx.stroke();
    }

    // Store door com moldura (largura = zona de entrada real)
    ctx.fillStyle = '#075985';
    ctx.fillRect(bx + bw / 2 - entryDoorW / 2 - 3, wallY + 11, entryDoorW + 6, wallH - 13);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(bx + bw / 2 - entryDoorW / 2, wallY + 14, entryDoorW, wallH - 16);
    ctx.strokeRect(bx + bw / 2 - entryDoorW / 2, wallY + 14, entryDoorW, wallH - 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2, wallY + 16);
    ctx.lineTo(bx + bw / 2, by + bh - 4);
    ctx.stroke();

    // Electric Blue Roof
    const mRoofGrad = ctx.createLinearGradient(0, by + 6, 0, by + roofH);
    mRoofGrad.addColorStop(0, '#60a5fa');
    mRoofGrad.addColorStop(0.5, '#2563eb');
    mRoofGrad.addColorStop(1, '#1e40af');
    ctx.fillStyle = mRoofGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by + 6, bw, roofH - 2, [16, 16, 6, 6]);
    ctx.fill();
    // Fileiras de telha + emendas
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by + 6, bw, roofH - 2, [16, 16, 6, 6]);
    ctx.clip();
    ctx.strokeStyle = 'rgba(13, 30, 74, 0.32)';
    ctx.lineWidth = 1.4;
    for (let rr = 1; rr < 5; rr++) {
      const yy = by + 6 + ((roofH - 2) * rr) / 5;
      ctx.beginPath();
      ctx.moveTo(bx, yy);
      ctx.lineTo(bx + bw, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(13, 30, 74, 0.16)';
    for (let k = 1; k < 11; k++) {
      const xx = bx + (bw * k) / 11;
      ctx.beginPath();
      ctx.moveTo(xx, by + 6);
      ctx.lineTo(xx, by + 6 + roofH - 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by + 6, bw, roofH - 2, [16, 16, 6, 6]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(219, 234, 254, 0.5)';
    ctx.beginPath();
    ctx.roundRect(bx + 12, by + 11, bw * 0.30, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(bx, by + roofH + 1, bw, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(bx + 4, by + roofH + 5, bw - 8, 7);

    // Placa POKÉMART sob o beiral
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 56, wallY - 15, 112, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POKÉMART', bx + bw / 2, wallY - 3);

    // Toldo listrado sobre a porta
    const awnX = bx + bw / 2 - 26;
    const awnY = wallY + 7;
    for (let si = 0; si < 7; si++) {
      ctx.fillStyle = si % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(awnX + si * 8, awnY, 8, 7);
    }
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(awnX, awnY, 56, 7);

    // Illustrated PokéMart Shopping Bag Emblem (replaces duplicate roof text)
    const mcx = bx + bw / 2;
    const mcy = by + 27;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(mcx - 18, mcy - 14, 36, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Bag handle & body
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mcx, mcy - 5, 5, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(mcx - 9, mcy - 5, 18, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mcx, mcy + 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(mcx, mcy + 2, 3.5, Math.PI, Math.PI * 2);
    ctx.fill();

    // Props do entorno: vending machine, caixas, barril, cavalete, ar-condicionado, poste e tapete
    const martBaseY = by + bh;
    // Ar-condicionado no telhado
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.roundRect(bx + bw - 58, by + 8, 27, 13, 3);
    ctx.fill();
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = '#374151';
    ctx.beginPath();
    ctx.arc(bx + bw - 44, by + 14.5, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + bw - 48.4, by + 14.5);
    ctx.lineTo(bx + bw - 39.6, by + 14.5);
    ctx.moveTo(bx + bw - 44, by + 10.1);
    ctx.lineTo(bx + bw - 44, by + 18.9);
    ctx.stroke();
    // Vending machine à direita
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(bx + bw - 34, martBaseY - 36, 22, 34, 3);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(bx + bw - 31, martBaseY - 32, 11, 17);
    const vendCols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let vi = 0; vi < 4; vi++) {
      ctx.fillStyle = vendCols[vi];
      ctx.fillRect(bx + bw - 29 + (vi % 2) * 6, martBaseY - 30 + Math.floor(vi / 2) * 7, 4, 5);
    }
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(bx + bw - 31, martBaseY - 10, 16, 6);
    // Caixas empilhadas à esquerda
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bx + 4, martBaseY - 14, 17, 12);
    ctx.fillRect(bx + 7, martBaseY - 25, 14, 11);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(bx + 4, martBaseY - 14, 17, 12);
    ctx.strokeRect(bx + 7, martBaseY - 25, 14, 11);
    ctx.beginPath();
    ctx.moveTo(bx + 4, martBaseY - 8);
    ctx.lineTo(bx + 21, martBaseY - 8);
    ctx.stroke();
    // Barril à direita da vending
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(bx + bw - 10, martBaseY - 18, 16, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + bw - 10, martBaseY - 13);
    ctx.lineTo(bx + bw + 6, martBaseY - 13);
    ctx.stroke();
    // Cavalete (placa A) na frente esquerda
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.moveTo(bx - 16, martBaseY - 2);
    ctx.lineTo(bx - 8, martBaseY - 24);
    ctx.lineTo(bx + 2, martBaseY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 12, martBaseY - 18, 10, 3);
    ctx.fillRect(bx - 12, martBaseY - 13, 10, 3);
    // Poste de luz à esquerda do prédio (no canto da base)
    ctx.fillStyle = '#374151';
    ctx.fillRect(bx - 14, martBaseY - 30, 3, 28);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(bx - 17, martBaseY - 38, 9, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(bx - 15, martBaseY - 36, 5, 5);
    // Tapete azul na entrada
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 16, martBaseY - 1);
    ctx.lineTo(bx + bw / 2 + 16, martBaseY - 1);
    ctx.lineTo(bx + bw / 2 + 21, martBaseY + 5);
    ctx.lineTo(bx + bw / 2 - 11, martBaseY + 5);
    ctx.closePath();
    ctx.fill();
  } else if (b.kind === 'gym' || b.kind === 'league') {
    const theme = resolveGymTheme(b);
    const isLeague = b.kind === 'league' || theme === 'league';
    const cx = bx + bw / 2;

    const paletteMap: Record<
      GymThemeId,
      {
        wall: string;
        wallDark: string;
        trim: string;
        roof: string;
        roofDark: string;
        glow: string;
        pillar: string;
        door: string;
        emblemBg: string;
      }
    > = {
      rock: {
        wall: '#d6cbb9',
        wallDark: '#9c8c74',
        trim: '#78350f',
        roof: '#a16207',
        roofDark: '#713f12',
        glow: '#fbbf24',
        pillar: '#b8a992',
        door: '#451a03',
        emblemBg: '#422006',
      },
      water: {
        wall: '#e0f2fe',
        wallDark: '#7dd3fc',
        trim: '#0369a1',
        roof: '#0284c7',
        roofDark: '#0c4a6e',
        glow: '#38bdf8',
        pillar: '#bae6fd',
        door: '#082f49',
        emblemBg: '#0c4a6e',
      },
      electric: {
        wall: '#334155',
        wallDark: '#1e293b',
        trim: '#facc15',
        roof: '#eab308',
        roofDark: '#a16207',
        glow: '#fde047',
        pillar: '#64748b',
        door: '#0f172a',
        emblemBg: '#1e293b',
      },
      grass: {
        wall: '#f0fdf4',
        wallDark: '#bbf7d0',
        trim: '#15803d',
        roof: '#16a34a',
        roofDark: '#14532d',
        glow: '#4ade80',
        pillar: '#dcfce7',
        door: '#14532d',
        emblemBg: '#052e16',
      },
      poison: {
        wall: '#312e81',
        wallDark: '#1e1b4b',
        trim: '#c084fc',
        roof: '#7e22ce',
        roofDark: '#4c1d95',
        glow: '#d8b4fe',
        pillar: '#4338ca',
        door: '#0f0720',
        emblemBg: '#2e1065',
      },
      psychic: {
        wall: '#2e1065',
        wallDark: '#1e1b4b',
        trim: '#e879f9',
        roof: '#9333ea',
        roofDark: '#581c87',
        glow: '#f0abfc',
        pillar: '#6d28d9',
        door: '#170a33',
        emblemBg: '#3b0764',
      },
      fire: {
        wall: '#450a0a',
        wallDark: '#270707',
        trim: '#f97316',
        roof: '#dc2626',
        roofDark: '#7f1d1d',
        glow: '#fb923c',
        pillar: '#7f1d1d',
        door: '#1c0505',
        emblemBg: '#450a0a',
      },
      ground: {
        wall: '#27272a',
        wallDark: '#18181b',
        trim: '#d97706',
        roof: '#92400e',
        roofDark: '#451a03',
        glow: '#f59e0b',
        pillar: '#52525b',
        door: '#09090b',
        emblemBg: '#27272a',
      },
      ghost: {
        wall: '#1e1b4b',
        wallDark: '#0f0c29',
        trim: '#a78bfa',
        roof: '#5b21b6',
        roofDark: '#2e1065',
        glow: '#c4b5fd',
        pillar: '#3730a3',
        door: '#09071a',
        emblemBg: '#1e1b4b',
      },
      dragon: {
        wall: '#1e293b',
        wallDark: '#0f172a',
        trim: '#f43f5e',
        roof: '#be185d',
        roofDark: '#831843',
        glow: '#fb7185',
        pillar: '#475569',
        door: '#090d16',
        emblemBg: '#500724',
      },
      steel: {
        wall: '#e2e8f0',
        wallDark: '#94a3b8',
        trim: '#475569',
        roof: '#64748b',
        roofDark: '#334155',
        glow: '#f8fafc',
        pillar: '#cbd5e1',
        door: '#1e293b',
        emblemBg: '#334155',
      },
      ice: {
        wall: '#f0f9ff',
        wallDark: '#bae6fd',
        trim: '#0284c7',
        roof: '#38bdf8',
        roofDark: '#0c4a6e',
        glow: '#e0f2fe',
        pillar: '#7dd3fc',
        door: '#082f49',
        emblemBg: '#0c4a6e',
      },
      bug: {
        wall: '#f7fee7',
        wallDark: '#d9f99d',
        trim: '#4d7c0f',
        roof: '#65a30d',
        roofDark: '#365314',
        glow: '#bef264',
        pillar: '#bbf7d0',
        door: '#14532d',
        emblemBg: '#365314',
      },
      flying: {
        wall: '#f0f9ff',
        wallDark: '#bae6fd',
        trim: '#0369a1',
        roof: '#0ea5e9',
        roofDark: '#0c4a6e',
        glow: '#7dd3fc',
        pillar: '#e0f2fe',
        door: '#082f49',
        emblemBg: '#0c4a6e',
      },
      normal: {
        wall: '#fef9c3',
        wallDark: '#fde68a',
        trim: '#92400e',
        roof: '#d97706',
        roofDark: '#78350f',
        glow: '#fbbf24',
        pillar: '#fcd34d',
        door: '#451a03',
        emblemBg: '#78350f',
      },
      fighting: {
        wall: '#f5f5f4',
        wallDark: '#d6d3d1',
        trim: '#9a3412',
        roof: '#c2410c',
        roofDark: '#7c2d12',
        glow: '#fb923c',
        pillar: '#a8a29e',
        door: '#1c1917',
        emblemBg: '#7c2d12',
      },
      dark: {
        wall: '#292524',
        wallDark: '#1c1917',
        trim: '#78716c',
        roof: '#44403c',
        roofDark: '#1c1917',
        glow: '#a8a29e',
        pillar: '#57534e',
        door: '#0c0a09',
        emblemBg: '#1c1917',
      },
      fairy: {
        wall: '#fdf2f8',
        wallDark: '#fbcfe8',
        trim: '#be185d',
        roof: '#ec4899',
        roofDark: '#9d174d',
        glow: '#f9a8d4',
        pillar: '#fce7f3',
        door: '#831843',
        emblemBg: '#9d174d',
      },
      tournament: {
        wall: '#f8fafc',
        wallDark: '#cbd5e1',
        trim: '#ef4444',
        roof: '#dc2626',
        roofDark: '#991b1b',
        glow: '#fde047',
        pillar: '#e2e8f0',
        door: '#1e293b',
        emblemBg: '#7f1d1d',
      },
      league: {
        wall: '#fefce8',
        wallDark: '#fde68a',
        trim: '#eab308',
        roof: b.accentColor || '#b91c1c',
        roofDark: '#450a0a',
        glow: '#fde047',
        pillar: '#fcd34d',
        door: '#1e1b4b',
        emblemBg: '#451a03',
      },
    };
    const pal = paletteMap[theme];

    // 1. Stone / Marble Entrance Plinth & Steps
    ctx.fillStyle = pal.wallDark;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + bh - 12, bw - 4, 14, 5);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Central stairs leading up to grand doors
    const doorW = entryDoorW;
    const stepH = 10;
    ctx.fillStyle = pal.pillar;
    ctx.fillRect(cx - doorW / 2 - 4, by + bh - stepH, doorW + 8, stepH);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - doorW / 2 - 4, by + bh - stepH, doorW + 8, stepH);
    ctx.strokeRect(cx - doorW / 2 - 2, by + bh - stepH + 4, doorW + 4, 3);

    // 2. Main Facade Body with depth bevel & masonry/paneling
    const facadeTop = wallY - 6;
    const facadeH = wallH + 1;
    const wallGrad = ctx.createLinearGradient(bx, facadeTop, bx, facadeTop + facadeH);
    wallGrad.addColorStop(0, pal.wall);
    wallGrad.addColorStop(1, pal.wallDark);
    // Paredes laterais em perspectiva (volume 3D)
    const sideCol = shade(pal.wallDark, -44);
    for (const sideSign of [-1, 1] as const) {
      const frontX = sideSign < 0 ? bx + 6 : bx + bw - 6;
      const backX = frontX + sideSign * 22;
      ctx.fillStyle = sideCol;
      ctx.beginPath();
      ctx.moveTo(frontX, facadeTop);
      ctx.lineTo(backX, facadeTop + 14);
      ctx.lineTo(backX, by + bh - 13);
      ctx.lineTo(frontX, facadeTop + facadeH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Fiadas em perspectiva nas laterais
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.1;
      for (let li = 1; li <= 3; li++) {
        const fy = facadeTop + (facadeH * li) / 4;
        ctx.beginPath();
        ctx.moveTo(backX, fy + 22);
        ctx.lineTo(frontX, fy);
        ctx.stroke();
      }
    }
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 6, facadeTop, bw - 12, facadeH, [6, 6, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Sombra do beiral no topo + luz lateral (volume da fachada)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx + 6, facadeTop, bw - 12, facadeH, [6, 6, 4, 4]);
    ctx.clip();
    const topShadow = ctx.createLinearGradient(0, facadeTop, 0, facadeTop + 18);
    topShadow.addColorStop(0, 'rgba(0,0,0,0.30)');
    topShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topShadow;
    ctx.fillRect(bx + 6, facadeTop, bw - 12, 18);
    const botShade = ctx.createLinearGradient(0, facadeTop + facadeH - 16, 0, facadeTop + facadeH);
    botShade.addColorStop(0, 'rgba(0,0,0,0)');
    botShade.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = botShade;
    ctx.fillRect(bx + 6, facadeTop + facadeH - 16, bw - 12, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(bx + 6, facadeTop, 10, facadeH);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(bx + bw - 16, facadeTop, 10, facadeH);
    ctx.restore();

    // Theme-specific wall texture & architectural side wings
    if (theme === 'rock') {
      // Rugged carved stone blocks
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.3)';
      ctx.lineWidth = 1.3;
      for (let ry = facadeTop + 12; ry < facadeTop + facadeH - 10; ry += 14) {
        ctx.beginPath();
        ctx.moveTo(bx + 10, ry);
        ctx.lineTo(bx + bw - 10, ry);
        ctx.stroke();
      }
      // Side monolith boulíders
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.arc(bx + 12, by + bh - 18, 12, 0, Math.PI * 2);
      ctx.arc(bx + bw - 12, by + bh - 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (theme === 'water') {
      // Animated cascading twin water fountains flanking the doors
      const flowShift = (timeSec * 28) % 14;
      for (const sideX of [bx + 26, bx + bw - 48]) {
        ctx.fillStyle = '#0c4a6e';
        ctx.beginPath();
        ctx.roundRect(sideX, facadeTop + 10, 22, facadeH - 16, 6);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sideX + 4, facadeTop + 13, 14, facadeH - 22);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
        for (let wy = facadeTop + 14 + (flowShift % 10); wy < facadeTop + facadeH - 12; wy += 11) {
          ctx.fillRect(sideX + 6, wy, 10, 3.5);
        }
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(sideX, facadeTop + 10, 22, facadeH - 16);
      }
    } else if (theme === 'electric') {
      // Twin Copper Tesla Pylons with animated lightning arcs
      const sparkAlpha = 0.55 + 0.45 * Math.sin(timeSec * 14);
      for (const pxPos of [bx + 18, bx + bw - 18]) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(pxPos - 6, facadeTop - 16, 12, facadeH + 10);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(pxPos - 6, facadeTop - 16, 12, facadeH + 10);
        // Copper rings
        ctx.fillStyle = '#facc15';
        ctx.fillRect(pxPos - 8, facadeTop - 6, 16, 4);
        ctx.fillRect(pxPos - 8, facadeTop + 8, 16, 4);
        // Glowing coil orb
        ctx.fillStyle = `rgba(253, 224, 71, ${sparkAlpha})`;
        ctx.beginPath();
        ctx.arc(pxPos, facadeTop - 19, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
      }
      // Stained yellow-blue windows
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bx + 36, facadeTop + 14, 20, 20);
      ctx.fillRect(bx + bw - 56, facadeTop + 14, 20, 20);
    } else if (theme === 'grass') {
      // Conservatory glass arches + flowering vines
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.roundRect(bx + 20, facadeTop + 10, 32, 34, [14, 14, 2, 2]);
      ctx.roundRect(bx + bw - 52, facadeTop + 10, 32, 34, [14, 14, 2, 2]);
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Hanging blossoms
      const blossomCols = ['#f472b6', '#fb7185', '#fde047'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(bx + 18 + i * ((bw - 36) / 5), facadeTop + 4, 8, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = blossomCols[i % blossomCols.length];
        ctx.beginPath();
        ctx.arc(bx + 18 + i * ((bw - 36) / 5), facadeTop + 7, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'poison') {
      // Ninja dojo shoji screens & glowing toxic violet lanterns
      ctx.fillStyle = '#ddd6fe';
      ctx.fillRect(bx + 24, facadeTop + 12, 26, 28);
      ctx.fillRect(bx + bw - 50, facadeTop + 12, 26, 28);
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx + 24, facadeTop + 12, 26, 28);
      ctx.strokeRect(bx + bw - 50, facadeTop + 12, 26, 28);
      // Shoji lattice lines
      ctx.beginPath();
      ctx.moveTo(bx + 37, facadeTop + 12);
      ctx.lineTo(bx + 37, facadeTop + 40);
      ctx.moveTo(bx + bw - 37, facadeTop + 12);
      ctx.lineTo(bx + bw - 37, facadeTop + 40);
      ctx.stroke();
      const lGlow = 0.7 + 0.3 * Math.sin(timeSec * 3.5);
      for (const lx of [bx + 14, bx + bw - 14]) {
        ctx.fillStyle = `rgba(192, 132, 252, ${lGlow})`;
        ctx.beginPath();
        ctx.ellipse(lx, facadeTop + 18, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
      }
    } else if (theme === 'psychic') {
      // Floating levitating arcane crystals flanking entrance
      const floatOff = Math.sin(timeSec * 3) * 3.5;
      for (const kx of [bx + 34, bx + bw - 34]) {
        ctx.fillStyle = '#0f0720';
        ctx.beginPath();
        ctx.arc(kx, facadeTop + 26, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.moveTo(kx, facadeTop + 12 + floatOff);
        ctx.lineTo(kx + 8, facadeTop + 25 + floatOff);
        ctx.lineTo(kx, facadeTop + 37 + floatOff);
        ctx.lineTo(kx - 8, facadeTop + 25 + floatOff);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fdf4ff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else if (theme === 'fire') {
      // Twin Volcanic Flame Braziers with flickering fire
      for (const fx of [bx + 32, bx + bw - 32]) {
        ctx.fillStyle = '#292524';
        ctx.fillRect(fx - 10, facadeTop + 28, 20, facadeH - 34);
        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(fx - 10, facadeTop + 28, 20, facadeH - 34);
        const flicker = Math.sin(timeSec * 12 + fx) * 3;
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(fx - 9, facadeTop + 28);
        ctx.quadraticCurveTo(fx - 6, facadeTop + 4, fx + flicker * 0.4, facadeTop + 2);
        ctx.quadraticCurveTo(fx + 6, facadeTop + 4, fx + 9, facadeTop + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(fx - 5, facadeTop + 28);
        ctx.quadraticCurveTo(fx, facadeTop + 10, fx + flicker * 0.25, facadeTop + 10);
        ctx.quadraticCurveTo(fx + 5, facadeTop + 12, fx + 5, facadeTop + 28);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'ground') {
      // Sleek obsidian headquarters with golden armor-plate windows & 'G' insignia
      ctx.fillStyle = '#d97706';
      ctx.fillRect(bx + 12, facadeTop + 4, bw - 24, 5);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx + 24, facadeTop + 18, 28, 16);
      ctx.fillRect(bx + bw - 52, facadeTop + 18, 28, 16);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(bx + 24, facadeTop + 18, 28, 16);
      ctx.strokeRect(bx + bw - 52, facadeTop + 18, 28, 16);
    } else if (theme === 'ghost') {
      // Gothic cathedral arched stained-glass windows + floating spectral wisps
      for (const gx of [bx + 24, bx + bw - 50]) {
        ctx.fillStyle = '#6d28d9';
        ctx.beginPath();
        ctx.roundRect(gx, facadeTop + 10, 26, 32, [13, 13, 2, 2]);
        ctx.fill();
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      const wispY = Math.sin(timeSec * 2.5) * 4;
      for (const wx of [bx + 14, bx + bw - 14]) {
        ctx.fillStyle = 'rgba(167, 139, 250, 0.78)';
        ctx.beginPath();
        ctx.arc(wx, facadeTop + 16 + wispY, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'dragon') {
      // Twin Dragon-scale pillars & crimson stained eyes
      for (const dx of [bx + 22, bx + bw - 48]) {
        ctx.fillStyle = '#9f1239';
        ctx.beginPath();
        ctx.moveTo(dx, facadeTop + 34);
        ctx.lineTo(dx + 13, facadeTop + 10);
        ctx.lineTo(dx + 26, facadeTop + 34);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (theme === 'ice') {
      // Gelo de verdade: pilastras azul-gelo nos cantos, faixas/juntas de
      // pedra fria, pingentes longos azul-escuro sob o beiral e neve com
      // sombra no topo (nada de branco-sobre-branco invisível).
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(bx + 6, facadeTop, 12, facadeH);
      ctx.fillRect(bx + bw - 18, facadeTop, 12, facadeH);
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx + 6, facadeTop, 12, facadeH);
      ctx.strokeRect(bx + bw - 18, facadeTop, 12, facadeH);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx + 4, facadeTop - 4, 16, 7);
      ctx.fillRect(bx + bw - 20, facadeTop - 4, 16, 7);
      ctx.strokeStyle = 'rgba(3,105,161,0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 8, facadeTop + facadeH * 0.45);
      ctx.lineTo(bx + bw - 8, facadeTop + facadeH * 0.45);
      ctx.stroke();
      for (let sx = bx + 30; sx < bx + bw - 24; sx += 34) {
        ctx.beginPath();
        ctx.moveTo(sx, facadeTop + 4);
        ctx.lineTo(sx, facadeTop + facadeH - 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.1;
      for (let ix = bx + 22; ix < bx + bw - 26; ix += 17) {
        const icLen = 16 + ((ix * 7) % 18);
        ctx.beginPath();
        ctx.moveTo(ix, facadeTop + 2);
        ctx.lineTo(ix + 8, facadeTop + 2);
        ctx.lineTo(ix + 4, facadeTop + 2 + icLen);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(bx + 8, facadeTop - 3, bw - 16, 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(125,211,252,0.9)';
      ctx.fillRect(bx + 8, facadeTop + 5, bw - 16, 2);
    } else if (!isLeague && theme !== 'tournament') {
      // Fallback genérico p/ temas sem textura própria: faixa de trim + hatch sutil
      ctx.fillStyle = pal.trim;
      ctx.fillRect(bx + 6, facadeTop + facadeH - 14, bw - 12, 5);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 1.1;
      for (let hx = bx + 16; hx < bx + bw - 12; hx += 22) {
        ctx.beginPath();
        ctx.moveTo(hx, facadeTop + 8);
        ctx.lineTo(hx + 10, facadeTop + facadeH - 18);
        ctx.stroke();
      }
    }
    if (isLeague || theme === 'tournament') {
      // Royal championship vertical tapestries & golden fluted marble columns
      for (const bxPos of [bx + 22, bx + bw - 42]) {
        ctx.fillStyle = pal.roof;
        ctx.fillRect(bxPos, facadeTop + 8, 20, facadeH - 16);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bxPos, facadeTop + 8, 20, facadeH - 16);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(bxPos + 10, facadeTop + 22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Structural Corner Pillars with Capitals
    const pW = bw >= 220 ? 14 : 10;
    for (const pxPos of [bx + 8, bx + bw - 8 - pW]) {
      ctx.fillStyle = pal.pillar;
      ctx.fillRect(pxPos, facadeTop, pW, facadeH);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(pxPos, facadeTop, pW, facadeH);
      // Sombra lateral + brilho no pilar (volume cilíndrico)
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(pxPos + pW * 0.62, facadeTop + 2, pW * 0.38, facadeH - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(pxPos + 1, facadeTop + 2, 2, facadeH - 4);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(pxPos - 2, facadeTop, pW + 4, 6);
      ctx.fillRect(pxPos - 2, facadeTop + facadeH - 6, pW + 4, 6);
    }

    // 4. Entrance Portal — porta única (painel + maçaneta)
    const doorX = cx - doorW / 2;
    const doorY = facadeTop + 10;
    const doorH = facadeH - 10;
    ctx.fillStyle = pal.door;
    ctx.beginPath();
    ctx.roundRect(doorX, doorY, doorW, doorH, [16, 16, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(doorX + 5, doorY + 7, doorW - 10, doorH - 12);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(doorX + doorW - 7, doorY + doorH * 0.56, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Estandartes do ginásio ladeando a porta
    for (const bannerX of [doorX - 19, cx + doorW / 2 + 8]) {
      const bannerY = facadeTop + 2;
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(bannerX, bannerY);
      ctx.lineTo(bannerX + 11, bannerY);
      ctx.lineTo(bannerX + 11, bannerY + 26);
      ctx.lineTo(bannerX + 5.5, bannerY + 20);
      ctx.lineTo(bannerX, bannerY + 26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(bannerX + 5.5, bannerY + 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Thematic Multi-Tiered Roof Silhouette
    const roofGrad = ctx.createLinearGradient(bx, by, bx, wallY);
    roofGrad.addColorStop(0, pal.roof);
    roofGrad.addColorStop(1, pal.roofDark);
    ctx.fillStyle = roofGrad;

    if (theme === 'poison' || theme === 'ghost') {
      // Sweeping Japanese Pagoda / Gothic Eaves
      ctx.beginPath();
      ctx.moveTo(bx - 6, wallY + 2);
      ctx.quadraticCurveTo(bx + 18, by + 26, cx, by + 2);
      ctx.quadraticCurveTo(bx + bw - 18, by + 26, bx + bw + 6, wallY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Upper second-tier spire cap
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(cx - 26, by + 20);
      ctx.lineTo(cx, by - 2);
      ctx.lineTo(cx + 26, by + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (theme === 'dragon') {
      // Flared Horned Dragon Wings Roof
      ctx.beginPath();
      ctx.moveTo(bx - 10, wallY - 12);
      ctx.lineTo(bx + 16, by + 16);
      ctx.lineTo(cx, by + 2);
      ctx.lineTo(bx + bw - 16, by + 16);
      ctx.lineTo(bx + bw + 10, wallY - 12);
      ctx.lineTo(bx + bw + 2, wallY + 2);
      ctx.lineTo(bx - 2, wallY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else if (isLeague || theme === 'water' || theme === 'psychic') {
      // Royal Observatory / Palatial Dome + Gable Arch
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 16, bw - 4, roofH - 14, [24, 24, 6, 6]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Glowing upper cupola dome
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.arc(cx, by + 22, bw >= 220 ? 34 : 24, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (theme === 'grass') {
      // Botanical Arched Glasshouse Dome Roof
      ctx.beginPath();
      ctx.roundRect(bx - 2, by + 8, bw + 4, roofH - 6, [34, 34, 6, 6]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 24, by + 10);
      ctx.lineTo(bx + 24, wallY - 2);
      ctx.moveTo(bx + bw - 24, by + 10);
      ctx.lineTo(bx + bw - 24, wallY - 2);
      ctx.stroke();
    } else {
      // Grand Stepped Pediment Roof (Rock, Electric, Fire, Ground, Tournament)
      ctx.beginPath();
      ctx.moveTo(bx - 6, wallY + 2);
      ctx.lineTo(bx + 22, by + 14);
      ctx.lineTo(cx, by + 2);
      ctx.lineTo(bx + bw - 22, by + 14);
      ctx.lineTo(bx + bw + 6, wallY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Fileiras de telha acompanhando o frontão + emendas verticais
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx - 6, wallY + 2);
      ctx.lineTo(bx + 22, by + 14);
      ctx.lineTo(cx, by + 2);
      ctx.lineTo(bx + bw - 22, by + 14);
      ctx.lineTo(bx + bw + 6, wallY + 2);
      ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = 'rgba(0,0,0,0.20)';
      ctx.lineWidth = 1.4;
      for (const tt of [0.3, 0.55, 0.8]) {
        const yy = wallY + 2 - (wallY - by) * tt;
        let lx: number;
        let rx: number;
        if (yy >= by + 14) {
          const k = (yy - (by + 14)) / Math.max(1, wallY + 2 - (by + 14));
          lx = bx + 22 + (bx - 6 - (bx + 22)) * k;
          rx = bx + bw - 22 + (bx + bw + 6 - (bx + bw - 22)) * k;
        } else {
          const k = (yy - (by + 2)) / 12;
          lx = cx + (bx + 22 - cx) * k;
          rx = cx + (bx + bw - 22 - cx) * k;
        }
        ctx.beginPath();
        ctx.moveTo(lx, yy);
        ctx.lineTo(rx, yy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let vx = bx + 30; vx < bx + bw - 24; vx += 34) {
        ctx.beginPath();
        ctx.moveTo(vx, by + 6);
        ctx.lineTo(vx, wallY + 2);
        ctx.stroke();
      }
      ctx.restore();
      // Profundidade do frontão: faces laterais sombreadas + brilho no topo
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.beginPath();
      ctx.moveTo(bx - 6, wallY + 2);
      ctx.lineTo(bx + 22, by + 14);
      ctx.lineTo(bx + 46, by + 14);
      ctx.lineTo(bx + 18, wallY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + bw + 6, wallY + 2);
      ctx.lineTo(bx + bw - 22, by + 14);
      ctx.lineTo(bx + bw - 46, by + 14);
      ctx.lineTo(bx + bw - 18, wallY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 22, by + 14);
      ctx.lineTo(cx, by + 2);
      ctx.lineTo(bx + bw - 22, by + 14);
      ctx.stroke();
      // Golden / Colored Roof Ridge Trim
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx + 6, wallY - 2);
      ctx.lineTo(bx + bw - 6, wallY - 2);
      ctx.stroke();
    }

    // 6. Central Glowing Theme Crest Medallion (clean iconic badge symbol)
    const crestY = by + roofH * 0.56;
    const crestR = bw >= 220 ? 18 : 14;
    ctx.fillStyle = pal.emblemBg;
    ctx.beginPath();
    ctx.arc(cx, crestY, crestR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Draw vector type symbol inside crest medallion
    ctx.save();
    ctx.translate(cx, crestY);
    ctx.fillStyle = pal.glow;
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 2;
    if (theme === 'rock') {
      // Octagon Boulíder Badge
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(6, -9);
      ctx.lineTo(10, 0);
      ctx.lineTo(6, 9);
      ctx.lineTo(-6, 9);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'water') {
      // Cascade Water Droplet
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.bezierCurveTo(9, 0, 8, 9, 0, 9);
      ctx.bezierCurveTo(-8, 9, -9, 0, 0, -10);
      ctx.fill();
    } else if (theme === 'electric') {
      // Lightning Bolt
      ctx.beginPath();
      ctx.moveTo(2, -10);
      ctx.lineTo(-6, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-2, 10);
      ctx.lineTo(6, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'grass') {
      // Rainbow Flower Petals
      for (let a = 0; a < 6; a++) {
        const ang = (Math.PI * 2 * a) / 6;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 5.5, Math.sin(ang) * 5.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'poison') {
      // Ninja Shuriken / Soul Heart
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? 9 : 3.5;
        const ang = (Math.PI * i) / 4;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'psychic') {
      // All-Seeing Psychic Ring + Core
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'fire') {
      // Volcano Flame
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(9, -1, 6, 8);
      ctx.lineTo(0, 5);
      ctx.lineTo(-6, 8);
      ctx.quadraticCurveTo(-9, -1, 0, -10);
      ctx.fill();
    } else if (theme === 'ground') {
      // Earth Diamond
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'ghost') {
      // Crescent Spectral Moon
      ctx.beginPath();
      ctx.arc(-1, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.emblemBg;
      ctx.beginPath();
      ctx.arc(3, -2, 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'dragon') {
      // Twin Dragon Fang Emblem
      ctx.beginPath();
      ctx.moveTo(-7, -7);
      ctx.lineTo(0, 9);
      ctx.lineTo(7, -7);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'ice') {
      // Snowflake
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) {
        const ang = (Math.PI * a) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * -9, Math.sin(ang) * -9);
        ctx.lineTo(Math.cos(ang) * 9, Math.sin(ang) * 9);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'flying') {
      // Wing + diamond
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(10, -8, 11, 0);
      ctx.quadraticCurveTo(5, 1, 0, 4);
      ctx.quadraticCurveTo(-5, 1, -11, 0);
      ctx.quadraticCurveTo(-10, -8, 0, -2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.lineTo(3, 8);
      ctx.lineTo(0, 11);
      ctx.lineTo(-3, 8);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'bug') {
      // Beetle: body + wings + antennae
      ctx.beginPath();
      ctx.ellipse(0, 1, 6, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-8, -3, 5, 2.6, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(8, -3, 5, 2.6, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -5);
      ctx.quadraticCurveTo(-6, -10, -9, -10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, -5);
      ctx.quadraticCurveTo(6, -10, 9, -10);
      ctx.stroke();
    } else if (theme === 'steel') {
      // Hex nut + inner circle
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * i) / 3;
        const hx = Math.cos(ang) * 9;
        const hy = Math.sin(ang) * 9;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.emblemBg;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'normal') {
      // 5-point star
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 10 : 4.2;
        const ang = -Math.PI / 2 + (Math.PI * i) / 5;
        const sx2 = Math.cos(ang) * rad;
        const sy2 = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx2, sy2);
        else ctx.lineTo(sx2, sy2);
      }
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'fighting') {
      // Fist
      ctx.beginPath();
      ctx.roundRect(-6, -8, 12, 13, 5);
      ctx.fill();
      ctx.strokeStyle = pal.emblemBg;
      ctx.lineWidth = 1.4;
      for (const fx of [-3, 0, 3]) {
        ctx.beginPath();
        ctx.moveTo(fx, -8);
        ctx.lineTo(fx, -2);
        ctx.stroke();
      }
    } else if (theme === 'dark') {
      // Fang crescent
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.quadraticCurveTo(8, -4, 5, 9);
      ctx.quadraticCurveTo(0, 2, -8, -7);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'fairy') {
      // Bow
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-10, -6);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -6);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Championship Crown (League / Tournament)
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(-8, -4);
      ctx.lineTo(-3, 1);
      ctx.lineTo(0, -7);
      ctx.lineTo(3, 1);
      ctx.lineTo(8, -4);
      ctx.lineTo(8, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Brilho biselado no medalhão do emblema
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, crestY, crestR - 1.5, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();

    // ===== Extras temáticos por tipo: silhueta + fachada de cada ginásio =====
    if (theme === 'rock') {
      // Picos de pedra no topo + rachaduras na fachada
      ctx.fillStyle = '#78716c';
      for (const [pxOff, ph] of [[0.18, 15], [0.5, 21], [0.82, 14]] as const) {
        const peakX = bx + bw * pxOff;
        ctx.beginPath();
        ctx.moveTo(peakX - 13, by + 17);
        ctx.lineTo(peakX, by + 17 - ph);
        ctx.lineTo(peakX + 13, by + 17);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(69,26,3,0.5)';
      ctx.lineWidth = 1.4;
      for (const crackX of [bx + 30, bx + bw - 44]) {
        ctx.beginPath();
        ctx.moveTo(crackX, facadeTop + 8);
        ctx.lineTo(crackX + 5, facadeTop + 18);
        ctx.lineTo(crackX - 3, facadeTop + 27);
        ctx.lineTo(crackX + 4, facadeTop + 38);
        ctx.stroke();
      }
    } else if (theme === 'water') {
      // Espuma de ondas na base + spray animado
      ctx.fillStyle = pal.glow;
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
        ctx.beginPath();
        ctx.arc(wx, by + bh - 13, 7, Math.PI, 0);
        ctx.fill();
      }
      const sprayPhase = (timeSec * 0.9) % 1;
      ctx.fillStyle = `rgba(224,242,254,${0.75 * (1 - sprayPhase)})`;
      for (const sxOff of [bx + 37, bx + bw - 37]) {
        ctx.beginPath();
        ctx.arc(sxOff + Math.sin(timeSec * 5 + sxOff) * 3, facadeTop + 6 - sprayPhase * 14, 3 + sprayPhase * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'electric') {
      // Zigzag de raios sob o beiral
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let zx = bx + 14;
      ctx.moveTo(zx, facadeTop + 6);
      while (zx < bx + bw - 24) {
        zx += 10;
        ctx.lineTo(zx, facadeTop + 6);
        zx += 6;
        ctx.lineTo(zx, facadeTop + 13);
        zx += 10;
        ctx.lineTo(zx, facadeTop + 6);
      }
      ctx.stroke();
    } else if (theme === 'grass') {
      // Bem-te-vi de folhas e flores sob o beiral
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx + 16, facadeTop + 18);
      ctx.quadraticCurveTo(cx, facadeTop + 38, bx + bw - 16, facadeTop + 18);
      ctx.stroke();
      const vineCols = ['#22c55e', '#4ade80', '#16a34a'];
      for (let li = 0; li < 9; li++) {
        const lt = li / 8;
        const lx2 = bx + 18 + (bw - 36) * lt;
        const sag = Math.sin(lt * Math.PI) * 15;
        const ly2 = facadeTop + 19 + sag;
        ctx.fillStyle = vineCols[li % 3];
        ctx.beginPath();
        ctx.ellipse(lx2, ly2, 6, 3.4, lt * 1.2 - 0.6, 0, Math.PI * 2);
        ctx.fill();
        if (li % 3 === 1) {
          ctx.fillStyle = ['#f472b6', '#facc15', '#fb7185'][li % 3];
          ctx.beginPath();
          ctx.arc(lx2, ly2 + 5, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Folha-finial no topo da cúpula
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(cx, by + 4, 10, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (theme === 'poison') {
      // Bolhas tóxicas subindo nos cantos
      for (let bi = 0; bi < 6; bi++) {
        const phase = (timeSec * 0.32 + bi / 6) % 1;
        const bxOff = bi % 2 === 0 ? bx + 20 + (bi % 3) * 5 : bx + bw - 26 - (bi % 3) * 5;
        const byOff = facadeTop + facadeH - 4 - phase * (facadeH * 0.75);
        ctx.fillStyle = `rgba(192,132,252,${(1 - phase) * 0.75})`;
        ctx.beginPath();
        ctx.arc(bxOff, byOff, 2.5 + phase * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'psychic') {
      // Anéis hipnóticos girando sobre a porta
      for (let ri = 0; ri < 3; ri++) {
        const rr2 = 10 + ri * 8;
        ctx.strokeStyle = `rgba(232,121,249,${0.75 - ri * 0.2})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, facadeTop + 16, rr2, rr2 * 0.42, Math.sin(timeSec * 2.2 + ri) * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (theme === 'fire') {
      // Chamas tremulantes nos cantos do telhado + brasas subindo
      for (const fxOff of [bx + 10, bx + bw - 22]) {
        const flick = Math.sin(timeSec * 11 + fxOff) * 4;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(fxOff, wallY + 2);
        ctx.quadraticCurveTo(fxOff + 6 + flick, wallY - 12, fxOff + 6, wallY - 24 - flick);
        ctx.quadraticCurveTo(fxOff + 13, wallY - 10, fxOff + 12, wallY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.moveTo(fxOff + 4, wallY + 1);
        ctx.quadraticCurveTo(fxOff + 6, wallY - 8, fxOff + 7, wallY - 14 - flick * 0.6);
        ctx.quadraticCurveTo(fxOff + 9, wallY - 6, fxOff + 8, wallY + 1);
        ctx.closePath();
        ctx.fill();
      }
      for (let ei = 0; ei < 5; ei++) {
        const phase = (timeSec * 0.45 + ei / 5) % 1;
        ctx.fillStyle = `rgba(251,146,60,${(1 - phase) * 0.9})`;
        ctx.beginPath();
        ctx.arc(bx + 26 + ei * ((bw - 52) / 4) + Math.sin(timeSec * 3 + ei * 2) * 3, by + bh - 8 - phase * facadeH * 0.7, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'ground') {
      // Rachaduras de terra seca + montes de areia na base
      ctx.strokeStyle = 'rgba(214,180,120,0.8)';
      ctx.lineWidth = 1.6;
      for (const crackX of [bx + 28, bx + bw - 40, bx + 60]) {
        ctx.beginPath();
        ctx.moveTo(crackX, facadeTop + 6);
        ctx.lineTo(crackX + 7, facadeTop + 16);
        ctx.lineTo(crackX + 1, facadeTop + 25);
        ctx.lineTo(crackX + 8, facadeTop + 34);
        ctx.stroke();
      }
      ctx.fillStyle = pal.wallDark;
      ctx.beginPath();
      ctx.ellipse(bx + 24, by + bh - 8, 20, 7, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bx + bw - 24, by + bh - 8, 20, 7, 0, Math.PI, 0);
      ctx.fill();
    } else if (theme === 'ghost') {
      // Espíritos-fumaça flutuando + velas tremulantes na porta
      for (let gi = 0; gi < 4; gi++) {
        const gx = bx + 30 + gi * ((bw - 60) / 3) + Math.sin(timeSec * 1.3 + gi * 1.7) * 6;
        const gy = facadeTop + 16 + Math.sin(timeSec * 1.8 + gi * 2.1) * 7;
        ctx.fillStyle = 'rgba(196,181,253,0.4)';
        ctx.beginPath();
        ctx.arc(gx, gy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(237,233,254,0.55)';
        ctx.beginPath();
        ctx.arc(gx - 2, gy - 2, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const candleX of [doorX - 12, cx + doorW / 2 + 5]) {
        ctx.fillStyle = '#e7e5e4';
        ctx.fillRect(candleX, facadeTop + 24, 4, 12);
        const flick2 = Math.sin(timeSec * 13 + candleX) * 1.6;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(candleX + 2, facadeTop + 20, 2.2, 4 + flick2 * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'dragon') {
      // Presas/chifres no topo + escamas na base
      ctx.fillStyle = pal.trim;
      for (const hornX of [bx + 8, bx + bw - 20]) {
        ctx.beginPath();
        ctx.moveTo(hornX, wallY + 4);
        ctx.quadraticCurveTo(hornX + 4, wallY - 18, hornX + 12, wallY - 24);
        ctx.quadraticCurveTo(hornX + 6, wallY - 10, hornX + 12, wallY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = pal.wallDark;
      for (let sxOff = bx + 14; sxOff < bx + bw - 16; sxOff += 16) {
        ctx.beginPath();
        ctx.arc(sxOff, by + bh - 10, 8, Math.PI, 0);
        ctx.fill();
      }
    } else if (theme === 'tournament') {
      // Bandeirolas de festa atravessando a fachada
      const sway = Math.sin(timeSec * 3) * 2;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx + 12, facadeTop + 3);
      ctx.quadraticCurveTo(cx, facadeTop + 17 + sway, bx + bw - 12, facadeTop + 3);
      ctx.stroke();
      const buntCols = ['#ef4444', '#facc15', '#38bdf8', '#f8fafc'];
      for (let bi = 0; bi < 9; bi++) {
        const bt = bi / 8;
        const sagY = Math.sin(bt * Math.PI) * 13 + sway * Math.sin(bt * Math.PI);
        const bx2 = bx + 16 + (bw - 32) * bt;
        const by2 = facadeTop + 5 + sagY;
        ctx.fillStyle = buntCols[bi % buntCols.length];
        ctx.beginPath();
        ctx.moveTo(bx2 - 6, by2);
        ctx.lineTo(bx2 + 6, by2);
        ctx.lineTo(bx2, by2 + 11);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'league') {
      // Coroa dourada no ápice + estrelas brilhando
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(cx - 14, by + 14);
      ctx.lineTo(cx - 14, by + 2);
      ctx.lineTo(cx - 7, by + 9);
      ctx.lineTo(cx, by);
      ctx.lineTo(cx + 7, by + 9);
      ctx.lineTo(cx + 14, by + 2);
      ctx.lineTo(cx + 14, by + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const sparkA = 0.5 + 0.5 * Math.sin(timeSec * 5);
      ctx.fillStyle = `rgba(253,224,71,${sparkA})`;
      for (const [sxOff, syOff] of [[bx + 26, by + 22], [bx + bw - 26, by + 22], [cx - 40, by + 8], [cx + 40, by + 8]] as const) {
        ctx.beginPath();
        ctx.moveTo(sxOff, syOff - 6);
        ctx.lineTo(sxOff + 2, syOff - 2);
        ctx.lineTo(sxOff + 6, syOff);
        ctx.lineTo(sxOff + 2, syOff + 2);
        ctx.lineTo(sxOff, syOff + 6);
        ctx.lineTo(sxOff - 2, syOff + 2);
        ctx.lineTo(sxOff - 6, syOff);
        ctx.lineTo(sxOff - 2, syOff - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // ===== Props temáticos na base (diorama) =====
    const propBaseY = by + bh;
    if (theme === 'fire') {
      // Chaminé com fumaça + extintores + barris + listras de perigo
      ctx.fillStyle = '#78716c';
      ctx.fillRect(bx + bw - 42, by - 6, 13, 30);
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx + bw - 42, by - 6, 13, 30);
      ctx.fillRect(bx + bw - 44, by - 9, 17, 5);
      for (let pi = 0; pi < 3; pi++) {
        const phase = (timeSec * 0.3 + pi / 3) % 1;
        ctx.fillStyle = `rgba(255,255,255,${(1 - phase) * 0.5})`;
        ctx.beginPath();
        ctx.arc(bx + bw - 36 + phase * 8, by - 12 - phase * 18, 3 + phase * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const extX of [bx + 14, bx + 24]) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(extX, propBaseY - 12, 6, 11);
        ctx.fillStyle = '#111827';
        ctx.fillRect(extX + 2, propBaseY - 14, 2, 3);
      }
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx + bw - 26, propBaseY - 16, 15, 15);
      ctx.fillRect(bx + bw - 22, propBaseY - 26, 12, 11);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx + bw - 26, propBaseY - 16, 15, 15);
      ctx.strokeRect(bx + bw - 22, propBaseY - 26, 12, 11);
      for (const hzX of [doorX - 16, cx + doorW / 2 + 6]) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(hzX, propBaseY - 8, 10, 6);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.moveTo(hzX, propBaseY - 8);
        ctx.lineTo(hzX + 5, propBaseY - 8);
        ctx.lineTo(hzX, propBaseY - 2);
        ctx.closePath();
        ctx.moveTo(hzX + 10, propBaseY - 8);
        ctx.lineTo(hzX + 5, propBaseY - 8);
        ctx.lineTo(hzX + 10, propBaseY - 2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'water') {
      // Déxis de madeira + piscina + salva-vidas + catavento
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx + 10, propBaseY - 5, bw - 20, 6);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.2;
      for (let px3 = bx + 22; px3 < bx + bw - 14; px3 += 16) {
        ctx.beginPath();
        ctx.moveTo(px3, propBaseY - 5);
        ctx.lineTo(px3, propBaseY + 1);
        ctx.stroke();
      }
      // Piscina à direita
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(bx + bw - 62, propBaseY - 15, 36, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + bw - 59, propBaseY - 12, 30, 8);
      ctx.strokeStyle = '#0369a1';
      ctx.strokeRect(bx + bw - 62, propBaseY - 15, 36, 13);
      // Salva-vidas na parede
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(bx + bw - 30, facadeTop + 22, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Catavento no ápice
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, by + 2);
      ctx.lineTo(cx, by - 12);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(cx - 7, by - 12);
      ctx.lineTo(cx + 7, by - 12);
      ctx.lineTo(cx + 3, by - 8);
      ctx.lineTo(cx - 3, by - 8);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'grass') {
      // Vasos, caixas e regador na base
      for (const [potX, potCol] of [[bx + 14, '#b45309'], [bx + bw - 30, '#92400e']] as const) {
        ctx.fillStyle = potCol;
        ctx.beginPath();
        ctx.roundRect(potX, propBaseY - 11, 14, 10, 2);
        ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(potX + 7, propBaseY - 13, 7, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(potX + 5, propBaseY - 16, 2, 0, Math.PI * 2);
        ctx.arc(potX + 10, propBaseY - 18, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(bx + bw - 52, propBaseY - 10, 12, 9);
      ctx.beginPath();
      ctx.moveTo(bx + bw - 40, propBaseY - 8);
      ctx.lineTo(bx + bw - 34, propBaseY - 4);
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (theme === 'electric') {
      // Cerca de arame + transformador + placa de aviso
      ctx.strokeStyle = 'rgba(148,163,184,0.85)';
      ctx.lineWidth = 1.2;
      for (const [fx0, fx1] of [[bx + 8, cx - doorW / 2 - 24], [cx + doorW / 2 + 24, bx + bw - 8]] as const) {
        ctx.strokeRect(fx0, propBaseY - 16, fx1 - fx0, 14);
        ctx.beginPath();
        for (let dx2 = fx0; dx2 < fx1; dx2 += 9) {
          ctx.moveTo(dx2, propBaseY - 16);
          ctx.lineTo(dx2 + 9, propBaseY - 2);
          ctx.moveTo(dx2 + 9, propBaseY - 16);
          ctx.lineTo(dx2, propBaseY - 2);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + bw - 44, propBaseY - 18, 18, 16);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx + bw - 44, propBaseY - 18, 18, 16);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(bx + bw - 33, propBaseY - 15);
      ctx.lineTo(bx + bw - 38, propBaseY - 8);
      ctx.lineTo(bx + bw - 34, propBaseY - 8);
      ctx.lineTo(bx + bw - 36, propBaseY - 4);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'rock') {
      // Pilhas de pedra + pergolado de madeira
      for (const stackX of [bx + 16, bx + bw - 30]) {
        ctx.strokeStyle = '#44403c';
        ctx.lineWidth = 1.3;
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.ellipse(stackX, propBaseY - 5, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8a8378';
        ctx.beginPath();
        ctx.ellipse(stackX + 2, propBaseY - 11, 7.5, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9c9484';
        ctx.beginPath();
        ctx.ellipse(stackX, propBaseY - 16, 5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Pergolado sobre a lateral direita da entrada
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx + bw - 62, propBaseY - 26, 4, 24);
      ctx.fillRect(bx + bw - 24, propBaseY - 26, 4, 24);
      ctx.fillRect(bx + bw - 66, propBaseY - 29, 46, 4);
      for (let sl = 0; sl < 4; sl++) ctx.fillRect(bx + bw - 64 + sl * 12, propBaseY - 31, 5, 3);
    } else if (theme === 'ghost') {
      // Cerca de ferro + abóboras + árvore morta
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      for (let fx3 = bx + 10; fx3 < doorX - 6; fx3 += 7) {
        ctx.beginPath();
        ctx.moveTo(fx3, propBaseY - 2);
        ctx.lineTo(fx3, propBaseY - 15);
        ctx.stroke();
      }
      for (let fx3 = cx + doorW / 2 + 8; fx3 < bx + bw - 10; fx3 += 7) {
        ctx.beginPath();
        ctx.moveTo(fx3, propBaseY - 2);
        ctx.lineTo(fx3, propBaseY - 15);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(bx + 10, propBaseY - 10);
      ctx.lineTo(bx + bw - 10, propBaseY - 10);
      ctx.stroke();
      for (const pumpX of [doorX - 14, cx + doorW / 2 + 8]) {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(pumpX, propBaseY - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#166534';
        ctx.fillRect(pumpX - 1, propBaseY - 14, 2, 4);
      }
      // Árvore morta à esquerda
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 18, propBaseY - 2);
      ctx.quadraticCurveTo(bx + 20, propBaseY - 18, bx + 16, propBaseY - 30);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 18, propBaseY - 22);
      ctx.lineTo(bx + 8, propBaseY - 32);
      ctx.moveTo(bx + 19, propBaseY - 26);
      ctx.lineTo(bx + 28, propBaseY - 34);
      ctx.stroke();
    } else if (theme === 'poison') {
      // Barris tóxicos brilhantes na base
      for (const barX of [bx + 16, bx + bw - 32]) {
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.roundRect(barX, propBaseY - 17, 15, 16, 3);
        ctx.fill();
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(barX + 7.5, propBaseY - 10, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'psychic') {
      // Cachos de cristal na base
      for (const clX of [bx + 14, bx + bw - 26]) {
        ctx.fillStyle = pal.trim;
        ctx.beginPath();
        ctx.moveTo(clX, propBaseY - 1);
        ctx.lineTo(clX + 5, propBaseY - 16);
        ctx.lineTo(clX + 10, propBaseY - 1);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(clX + 8, propBaseY - 1);
        ctx.lineTo(clX + 12, propBaseY - 10);
        ctx.lineTo(clX + 16, propBaseY - 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    } else if (theme === 'dragon') {
      // Ninho com ovo na base
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(bx + bw - 28, propBaseY - 3, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(bx + bw - 28, propBaseY - 9, 6, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(bx + bw - 30, propBaseY - 11, 1.8, 0, Math.PI * 2);
      ctx.arc(bx + bw - 25, propBaseY - 7, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'league') {
      // Castelo da Liga: torretas com cone, ameias, bandeiras e braseiros
      for (const turretX of [bx + 2, bx + bw - 20]) {
        ctx.fillStyle = shade(pal.wall, -14);
        ctx.fillRect(turretX, facadeTop - 20, 18, facadeH + 14);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(turretX, facadeTop - 20, 18, facadeH + 14);
        ctx.fillStyle = pal.roof;
        ctx.beginPath();
        ctx.moveTo(turretX - 3, facadeTop - 18);
        ctx.lineTo(turretX + 9, facadeTop - 36);
        ctx.lineTo(turretX + 21, facadeTop - 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Bandeira tremulante
        const flagWave = Math.sin(timeSec * 6 + turretX) * 2;
        ctx.fillStyle = pal.trim;
        ctx.beginPath();
        ctx.moveTo(turretX + 9, facadeTop - 36);
        ctx.lineTo(turretX + 22, facadeTop - 33 + flagWave);
        ctx.lineTo(turretX + 9, facadeTop - 30);
        ctx.closePath();
        ctx.fill();
      }
      // Ameias ao longo do topo da fachada (exceto onde ficam o medalhão)
      ctx.fillStyle = shade(pal.wall, -20);
      for (let merX = bx + 26; merX < bx + bw - 30; merX += 22) {
        if (Math.abs(merX + 8 - cx) < 34) continue;
        ctx.fillRect(merX, facadeTop - 8, 12, 9);
      }
      // Braseiros com chama viva ladeando a porta
      for (const brazX of [doorX - 20, cx + doorW / 2 + 12]) {
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.moveTo(brazX, propBaseY - 2);
        ctx.lineTo(brazX + 3, propBaseY - 14);
        ctx.lineTo(brazX + 11, propBaseY - 14);
        ctx.lineTo(brazX + 14, propBaseY - 2);
        ctx.closePath();
        ctx.fill();
        const bFlame = Math.sin(timeSec * 10 + brazX) * 2;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(brazX + 3, propBaseY - 13);
        ctx.quadraticCurveTo(brazX + 7, propBaseY - 24 - bFlame, brazX + 11, propBaseY - 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.moveTo(brazX + 5.5, propBaseY - 13);
        ctx.quadraticCurveTo(brazX + 7, propBaseY - 19 - bFlame * 0.6, brazX + 8.5, propBaseY - 13);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Compact architectural nameplate beneath roof trim
    const plaqueW = Math.min(bw - 44, isLeague ? 98 : 88);
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(cx - plaqueW / 2, wallY - 12, plaqueW, 16, 5);
    ctx.fill();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = pal.glow;
    ctx.font = 'bold 9.5px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isLeague ? '♛ LIGA POKÉMON ♛' : theme === 'tournament' ? '⚔️ TORNEIO ⚔️' : '★ GINÁSIO ★',
      cx,
      wallY - 1
    );
  } else if (b.kind === 'casino') {
    // Cassino — fachada vinho e dourada com letreiro luminoso
    const casinoGrad = ctx.createLinearGradient(0, by + 4, 0, by + bh);
    casinoGrad.addColorStop(0, '#8a2432');
    casinoGrad.addColorStop(0.55, '#651626');
    casinoGrad.addColorStop(1, '#40060f');
    ctx.fillStyle = casinoGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 4, bw - 8, bh - 6, 12);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250,204,21,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx + 10, by + 10, bw - 20, bh - 18, 9);
    ctx.stroke();

    // Pilastras douradas laterais
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bx + 9, by + 34, 7, bh - 44);
    ctx.fillRect(bx + bw - 16, by + 34, 7, bh - 44);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx + 7, by + 32, 11, 5);
    ctx.fillRect(bx + bw - 18, by + 32, 11, 5);

    // Letreiro CASINO com lâmpadas piscando
    ctx.fillStyle = '#20030c';
    ctx.beginPath();
    ctx.roundRect(bx + 14, by + 10, bw - 28, 30, 7);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    const bulbCount = 9;
    for (let i = 0; i < bulbCount; i++) {
      const lit = (Math.floor(timeSec * 4) + i) % 2 === 0;
      const bulbX = bx + 20 + i * ((bw - 40) / (bulbCount - 1));
      ctx.fillStyle = lit ? '#fde047' : '#92600a';
      ctx.beginPath();
      ctx.arc(bulbX, by + 15, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = 'rgba(253,224,71,0.30)';
        ctx.beginPath();
        ctx.arc(bulbX, by + 15, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 19px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CASINO', bx + bw / 2, by + 35);

    // Janelas altas quentes com silhueta de caça-níqueis
    for (const sxOff of [bx + 22, bx + bw / 2 - 17, bx + bw - 60]) {
      const winY = by + bh * 0.42;
      ctx.fillStyle = '#2a0a0f';
      ctx.beginPath();
      ctx.roundRect(sxOff - 2, winY - 2, 38, 34, 8);
      ctx.fill();
      const winGrad = ctx.createLinearGradient(0, winY, 0, winY + 30);
      winGrad.addColorStop(0, '#fde68a');
      winGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = winGrad;
      ctx.fillRect(sxOff, winY, 34, 30);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(sxOff + 6, winY + 8, 22, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sxOff + 9, winY + 11, 6, 6);
      ctx.fillRect(sxOff + 19, winY + 11, 6, 6);
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(sxOff + 17, winY, 2, 30);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(sxOff + 3, winY + 30);
      ctx.lineTo(sxOff + 9, winY);
      ctx.lineTo(sxOff + 13, winY);
      ctx.lineTo(sxOff + 7, winY + 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sxOff - 2, winY - 2, 38, 34);
    }

    // Porta única com moldura dourada + tapete vermelho + cordão de veludo
    const casinoDoorX = bx + bw / 2 - 20;
    const casinoDoorY = by + bh - 36;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(casinoDoorX - 3, casinoDoorY - 3, 46, 36, [10, 10, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#450a14';
    ctx.beginPath();
    ctx.roundRect(casinoDoorX, casinoDoorY, 40, 33, [8, 8, 1, 1]);
    ctx.fill();
    // Painel dourado único + maçaneta
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(casinoDoorX + 5, casinoDoorY + 6, 30, 21);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(casinoDoorX + 29, casinoDoorY + 17, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Tapete vermelho estendido + degrau
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(casinoDoorX - 4, by + bh - 4, 48, 5);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(casinoDoorX - 8, by + bh - 1, 56, 3);
    // Postes dourados com corda de veludo
    for (const postX of [casinoDoorX - 16, casinoDoorX + 44]) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(postX - 1, by + bh - 16, 3, 14);
      ctx.beginPath();
      ctx.arc(postX, by + bh - 17, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(casinoDoorX - 16, by + bh - 16);
    ctx.quadraticCurveTo(bx + bw / 2, by + bh - 4, casinoDoorX + 44, by + bh - 16);
    ctx.stroke();
  } else if (b.kind === 'lab') {
    // High-tech Regional Research Laboratory (Elm, Birch, Rowan, Juniper, Sycamore, Kukui, Oak)
    const cx = bx + bw / 2;
    const labWallGrad = ctx.createLinearGradient(0, wallY - 6, 0, by + bh);
    labWallGrad.addColorStop(0, '#ffffff');
    labWallGrad.addColorStop(0.65, '#eef2f7');
    labWallGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = labWallGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 6, bw - 8, wallH + 4, 7);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 6, bw - 8, wallH + 4, 7);
    ctx.clip();
    ctx.strokeStyle = 'rgba(100,116,139,0.18)';
    ctx.lineWidth = 1.1;
    for (let sx = bx + 26; sx < bx + bw - 14; sx += 34) {
      ctx.beginPath();
      ctx.moveTo(sx, wallY - 6);
      ctx.lineTo(sx, by + bh - 4);
      ctx.stroke();
    }
    ctx.restore();

    // Lab emerald/teal accent plinth
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(bx + 6, by + bh - 10, bw - 12, 6);

    // Panoramic laboratory glass windows
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + 14, wallY + 8, Math.max(18, bw * 0.2), 18);
    ctx.fillRect(bx + bw - Math.max(32, bw * 0.2 + 14), wallY + 8, Math.max(18, bw * 0.2), 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx + 14, wallY + 8, Math.max(18, bw * 0.2), 18);
    ctx.strokeRect(bx + bw - Math.max(32, bw * 0.2 + 14), wallY + 8, Math.max(18, bw * 0.2), 18);
    // Brilho diagonal nos vidros do laboratório
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const wx of [bx + 14, bx + bw - Math.max(32, bw * 0.2 + 14)]) {
      const wWid = Math.max(18, bw * 0.2);
      ctx.beginPath();
      ctx.moveTo(wx + 2, wallY + 26);
      ctx.lineTo(wx + 8, wallY + 8);
      ctx.lineTo(wx + 12, wallY + 8);
      ctx.lineTo(wx + 6, wallY + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + wWid / 2 - 1, wallY + 8, 2, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
    }

    // Automatic sliding glass lab entrance — porta única de vidro
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 15, wallY + 11, 30, wallH - 15);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx - 12, wallY + 13, 24, wallH - 19);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(cx - 8, wallY + wallH - 9);
    ctx.lineTo(cx - 2, wallY + 15);
    ctx.lineTo(cx + 2, wallY + 15);
    ctx.lineTo(cx - 4, wallY + wallH - 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 7, wallY + 18, 2, wallH - 27);

    // Flat metallic pitched lab roof + solar array + spinning wind/radar vane
    const labRoofGrad = ctx.createLinearGradient(bx, by, bx, wallY);
    labRoofGrad.addColorStop(0, '#0d9488');
    labRoofGrad.addColorStop(1, '#115e59');
    ctx.fillStyle = labRoofGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 2, wallY - 2);
    ctx.lineTo(bx + 12, by + 8);
    ctx.lineTo(bx + bw - 12, by + 8);
    ctx.lineTo(bx + bw + 2, wallY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Rooftop solar panel skylight (grade de células + segundo painel)
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(bx + 22, by + 15, bw * 0.34, 14);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 22, by + 15, bw * 0.34, 14);
    for (let gx = bx + 22 + bw * 0.085; gx < bx + 22 + bw * 0.34; gx += bw * 0.085) {
      ctx.beginPath();
      ctx.moveTo(gx, by + 15);
      ctx.lineTo(gx, by + 29);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(bx + 22, by + 22);
    ctx.lineTo(bx + 22 + bw * 0.34, by + 22);
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(bx + 22 + bw * 0.38, by + 15, Math.max(16, bw * 0.16), 14);
    ctx.strokeRect(bx + 22 + bw * 0.38, by + 15, Math.max(16, bw * 0.16), 14);

    // Spinning sensor dish on right wing
    const dishX = bx + bw - 26;
    const dishY = by + 12;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(dishX, dishY + 10);
    ctx.lineTo(dishX, dishY - 6);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(dishX + Math.sin(timeSec * 3) * 4, dishY - 7, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (b.kind === 'station') {
    // Estação ferroviária (Magnet Train de Saffron): tijolos, relógio, trem na plataforma
    const scx = bx + bw / 2;
    const stWall = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
    stWall.addColorStop(0, '#fef3c7');
    stWall.addColorStop(0.7, '#fde68a');
    stWall.addColorStop(1, '#fcd34d');
    ctx.fillStyle = stWall;
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 6, bw - 8, wallH + 4, 7);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Plinto de tijolos com juntas
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(bx + 5, by + bh - 13, bw - 10, 9);
    ctx.strokeStyle = 'rgba(69,26,3,0.45)';
    ctx.lineWidth = 1;
    for (let tx2 = bx + 16; tx2 < bx + bw - 8; tx2 += 16) {
      ctx.beginPath();
      ctx.moveTo(tx2, by + bh - 13);
      ctx.lineTo(tx2, by + bh - 4);
      ctx.stroke();
    }
    // Telhado inclinado ardósia com cumeeira
    const stRoof = ctx.createLinearGradient(bx, by, bx, wallY);
    stRoof.addColorStop(0, '#475569');
    stRoof.addColorStop(1, '#1e293b');
    ctx.fillStyle = stRoof;
    ctx.beginPath();
    ctx.moveTo(bx - 2, wallY - 2);
    ctx.lineTo(bx + 12, by + 8);
    ctx.lineTo(bx + bw - 12, by + 8);
    ctx.lineTo(bx + bw + 2, wallY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(bx + 12, by + 6, bw - 24, 4);
    // Relógio da estação no frontão (ponteiro varre com o tempo)
    const clockX = scx;
    const clockY = by + 20;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(clockX, clockY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Marcas de hora
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.4;
    for (let ti = 0; ti < 12; ti++) {
      const ta = (Math.PI * ti) / 6 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(clockX + Math.cos(ta) * 11.5, clockY + Math.sin(ta) * 11.5);
      ctx.lineTo(clockX + Math.cos(ta) * 13.5, clockY + Math.sin(ta) * 13.5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    const hourAng = -Math.PI / 2 + (timeSec % 43200) / 43200 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(hourAng) * 8, clockY + Math.sin(hourAng) * 8);
    ctx.stroke();
    const minAng = -Math.PI / 2 + ((timeSec % 3600) / 3600) * Math.PI * 2;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(minAng) * 11, clockY + Math.sin(minAng) * 11);
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.2;
    const secAng = -Math.PI / 2 + (timeSec % 60) / 60 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(secAng) * 13, clockY + Math.sin(secAng) * 13);
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(clockX, clockY, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Janelas arqueadas laterais
    for (const wx of [bx + 18, bx + bw - 52]) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(wx, wallY + 34);
      ctx.lineTo(wx, wallY + 22);
      ctx.arc(wx + 13, wallY + 22, 13, Math.PI, 0);
      ctx.lineTo(wx + 26, wallY + 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + 13, wallY + 9);
      ctx.lineTo(wx + 13, wallY + 34);
      ctx.stroke();
    }
    // Porta arqueada única de madeira/vidro (largura = zona de entrada real)
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(scx - entryDoorW / 2, by + bh - 4);
    ctx.lineTo(scx - entryDoorW / 2, wallY + 36);
    ctx.ellipse(scx, wallY + 36, entryDoorW / 2, 18, 0, Math.PI, 0);
    ctx.lineTo(scx + entryDoorW / 2, by + bh - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Janela única arqueada + maçaneta
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(scx - 7, wallY + 28, 14, 17, [7, 7, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(scx + 9, by + bh - 22, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Letreiro POR CIMA da porta (sem toldo cobrindo: era o toldo+caixas
    // que faziam a estação parecer uma caixa cagada)
    const signW = Math.min(bw * 0.66, 158);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(scx - signW / 2, wallY + 2, signW, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((b.label || 'ESTAÇÃO').toUpperCase().slice(0, 24), scx, wallY + 13.5);
    // Banco da plataforma no canto esquerdo da fachada
    ctx.fillStyle = '#78350f';
    ctx.fillRect(bx + 12, by + bh - 26, 30, 5);
    ctx.fillRect(bx + 12, by + bh - 21, 30, 3);
    ctx.fillRect(bx + 16, by + bh - 18, 4, 6);
    ctx.fillRect(bx + 36, by + bh - 18, 4, 6);
    // Plataforma elevada (topo claro + face escura) — Magnet Train é maglev, sem trilhos/rodas
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(bx + 6, by + bh - 16, bw - 12, 5);
    ctx.fillStyle = '#57534e';
    ctx.fillRect(bx + 6, by + bh - 11, bw - 12, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx + 6, by + bh - 16, bw - 12, 2);
    ctx.fillStyle = '#854d0e';
    for (let tx3 = bx + 14; tx3 < bx + bw - 10; tx3 += 12) ctx.fillRect(tx3, by + bh - 15, 3, 1.6);
    // Viga-guia do maglev + pilares em V
    const guideY = by + bh - 20;
    ctx.fillStyle = '#44403c';
    ctx.fillRect(bx + bw * 0.55, guideY, bw * 0.42, 5);
    ctx.fillStyle = '#78716c';
    for (const pillarX of [bx + bw * 0.62, bx + bw * 0.88]) {
      ctx.beginPath();
      ctx.moveTo(pillarX - 7, guideY + 5);
      ctx.lineTo(pillarX + 7, guideY + 5);
      ctx.lineTo(pillarX + 2, by + bh - 2);
      ctx.lineTo(pillarX - 2, by + bh - 2);
      ctx.closePath();
      ctx.fill();
    }
    // Trem maglev sobre a guia (direita), saia afunilada sem rodas
    const trainX = bx + bw * 0.58;
    const trainW = bw * 0.38;
    const trainH = 38;
    const trainY = guideY - trainH;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(trainX + trainW / 2, guideY + 5, trainW * 0.52, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const trainGrad = ctx.createLinearGradient(0, trainY, 0, trainY + trainH);
    trainGrad.addColorStop(0, '#e2e8f0');
    trainGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = trainGrad;
    ctx.beginPath();
    ctx.roundRect(trainX, trainY, trainW, trainH, 10);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(trainX + 6, trainY + trainH);
    ctx.lineTo(trainX + trainW - 6, trainY + trainH);
    ctx.lineTo(trainX + trainW - 14, guideY);
    ctx.lineTo(trainX + 14, guideY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(trainX + 2, trainY + 27, trainW - 4, 6);
    ctx.fillStyle = '#7dd3fc';
    for (let wx3 = trainX + 10; wx3 < trainX + trainW - 22; wx3 += 22) {
      ctx.beginPath();
      ctx.roundRect(wx3, trainY + 6, 14, 10, 3);
      ctx.fill();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(trainX + trainW - 18, trainY + 5, 12, 11, 3);
    ctx.stroke();
    // Anel magnético recuado da borda
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(trainX + trainW - 12, trainY + 31, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(trainX + trainW - 12, trainY + 31, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Catenária sobre a estação
    ctx.strokeStyle = 'rgba(69,26,3,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx + 10, wallY - 4);
    ctx.quadraticCurveTo(scx, wallY - 24, bx + bw - 10, wallY - 4);
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(bx + 8, wallY - 6, 4, 16);
    ctx.fillRect(bx + bw - 12, wallY - 6, 4, 16);
  } else if (b.kind !== 'ship') {
    const lbl = (b.label || '').toLowerCase();
    const cx = bx + bw / 2;

    if (lbl.includes('farol')) {
      // Coastal Lighthouse with animated sweeping golden searchlight beam
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(bx + 8, wallY - 12, bw - 16, wallH + 10, 6);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Maritime navy stripe
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(bx + 10, wallY + 4, bw - 20, 12);
      // Warm brass doorway
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 12, wallY + 16, 24, wallH - 18);
      ctx.strokeRect(cx - 12, wallY + 16, 24, wallH - 18);
      // Lighthouse tower & lantern room
      const tw = 38;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, by + 10, tw, wallY - by - 10, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(cx - tw / 2 - 4, by + 12);
      ctx.lineTo(cx, by - 8);
      ctx.lineTo(cx + tw / 2 + 4, by + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sweeping golden beacon glow
      const sweep = Math.sin(timeSec * 2.1);
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
      ctx.beginPath();
      ctx.moveTo(cx, by + 16);
      ctx.lineTo(cx + sweep * 85 - 18, by + 48);
      ctx.lineTo(cx + sweep * 85 + 18, by + 48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, by + 16, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (
      lbl.includes('torre') ||
      lbl.includes('santuário') ||
      lbl.includes('covil') ||
      lbl.includes('altar') ||
      lbl.includes('templo')
    ) {
      // Sacred Eastern Pagoda / Shrine / Dragon Tower / Celestial Altar
      const isIce = lbl.includes('templo') || lbl.includes('nevado');
      const isDragon = lbl.includes('covil') || lbl.includes('dragão') || lbl.includes('dragonspiral');
      const isGhost = lbl.includes('pyre') || lbl.includes('santuário');
      const isSunMoon = lbl.includes('altar');
      const roofCol = isIce
        ? '#0284c7'
        : isDragon
        ? '#be123c'
        : isGhost
        ? '#6d28d9'
        : isSunMoon
        ? '#d97706'
        : '#b45309';
      const wallCol = isIce ? '#e0f2fe' : isDragon ? '#1e293b' : '#fef3c7';

      ctx.fillStyle = wallCol;
      ctx.beginPath();
      ctx.roundRect(bx + 8, wallY - 6, bw - 16, wallH + 4, 6);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Glowing shrine lanterns & sacred doors
      ctx.fillStyle = isIce ? '#38bdf8' : '#f59e0b';
      ctx.fillRect(bx + 18, wallY + 10, 12, 16);
      ctx.fillRect(bx + bw - 30, wallY + 10, 12, 16);
      ctx.strokeRect(bx + 18, wallY + 10, 12, 16);
      ctx.strokeRect(bx + bw - 30, wallY + 10, 12, 16);

      ctx.fillStyle = '#451a03';
      ctx.fillRect(cx - 14, wallY + 12, 28, wallH - 14);
      ctx.strokeRect(cx - 14, wallY + 12, 28, wallH - 14);

      // Two-tiered sweeping pagoda eaves
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(bx - 6, wallY);
      ctx.quadraticCurveTo(cx, wallY - 12, bx + bw + 6, wallY);
      ctx.lineTo(bx + bw - 14, by + 16);
      ctx.lineTo(bx + 14, by + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper pagoda spire crown
      ctx.beginPath();
      ctx.moveTo(bx + 14, by + 18);
      ctx.lineTo(cx, by - 4);
      ctx.lineTo(bx + bw - 14, by + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, by - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (lbl.includes('observatório') || lbl.includes('conservatório')) {
      // Geodesic Astronomical Observatory / Aether Bio-Conservatory
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(bx + 6, wallY - 4, bw - 12, wallH + 2, 8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Cyan glass dome arch
      const domeGrad = ctx.createRadialGradient(cx - 10, by + 16, 4, cx, wallY, bw * 0.48);
      domeGrad.addColorStop(0, '#bae6fd');
      domeGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(cx, wallY + 2, bw * 0.42, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 13, wallY + 12, 26, wallH - 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 10, wallY + 14, 20, wallH - 18);
    } else if (lbl.includes('mansão') || lbl.includes('boneca')) {
      // Gothic Haunted Mansion / Mystic Dollhouse
      const isDoll = lbl.includes('boneca');
      const mansionGrad = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
      if (isDoll) {
        mansionGrad.addColorStop(0, '#fbcfe8');
        mansionGrad.addColorStop(1, '#f472b6');
      } else {
        mansionGrad.addColorStop(0, '#4c4470');
        mansionGrad.addColorStop(1, '#2b2748');
      }
      ctx.fillStyle = mansionGrad;
      ctx.beginPath();
      ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 6);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Juntas de pedra da fachada
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 6);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 1.1;
      for (let ly = wallY + 8; ly < by + bh - 4; ly += 12) {
        ctx.beginPath(); ctx.moveTo(bx + 4, ly); ctx.lineTo(bx + bw - 4, ly); ctx.stroke();
      }
      ctx.restore();
      // Pilastras de canto
      ctx.fillStyle = isDoll ? '#f9a8d4' : '#57506e';
      ctx.fillRect(bx + 8, wallY - 2, 10, wallH - 2);
      ctx.fillRect(bx + bw - 18, wallY - 2, 10, wallH - 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx + 8, wallY - 2, 10, wallH - 2);
      ctx.strokeRect(bx + bw - 18, wallY - 2, 10, wallH - 2);

      // Janelas em arco acesas (com travessas; uma tábua na mansão abandonada)
      const winPos: [number, number][] = [[bx + 16, wallY + 10], [bx + bw - 34, wallY + 10]];
      if (wallH > 62 && bw > 260) winPos.push([bx + bw * 0.28, wallY + 36], [bx + bw * 0.64, wallY + 36]);
      winPos.forEach(([wx, wy], wi) => {
        ctx.fillStyle = '#171321';
        ctx.beginPath(); ctx.roundRect(wx - 2, wy - 2, 22, 24, [10, 10, 3, 3]); ctx.fill();
        ctx.fillStyle = isDoll ? '#f472b6' : '#fbbf24';
        ctx.beginPath(); ctx.roundRect(wx, wy, 18, 20, [9, 9, 2, 2]); ctx.fill();
        ctx.strokeStyle = '#171321'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wx + 9, wy); ctx.lineTo(wx + 9, wy + 20);
        ctx.moveTo(wx, wy + 11); ctx.lineTo(wx + 18, wy + 11);
        ctx.stroke();
        if (!isDoll && wi === winPos.length - 1) {
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(wx - 2, wy + 5); ctx.lineTo(wx + 20, wy + 12);
          ctx.moveTo(wx - 2, wy + 15); ctx.lineTo(wx + 20, wy + 9);
          ctx.stroke();
        }
      });

      // Porta dupla com bandeira, maçanetas e degraus de pedra
      const doorH = Math.max(24, wallH - 22);
      ctx.fillStyle = '#171321';
      ctx.fillRect(cx - 20, by + bh - doorH - 8, 40, doorH + 8);
      ctx.fillStyle = isDoll ? '#831843' : '#4a3421';
      ctx.fillRect(cx - 17, by + bh - doorH - 4, 16, doorH + 4);
      ctx.fillRect(cx + 1, by + bh - doorH - 4, 16, doorH + 4);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 17, by + bh - doorH - 4, 16, doorH + 4);
      ctx.strokeRect(cx + 1, by + bh - doorH - 4, 16, doorH + 4);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(cx - 4, by + bh - 8, 2.2, 0, Math.PI * 2); ctx.arc(cx + 4, by + bh - 8, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isDoll ? '#f9a8d4' : '#fcd34d';
      ctx.beginPath(); ctx.roundRect(cx - 12, by + bh - doorH - 6, 24, 8, [4, 4, 1, 1]); ctx.fill();
      ctx.fillStyle = '#8a847c';
      ctx.fillRect(cx - 28, by + bh - 3, 56, 4);
      ctx.fillRect(cx - 34, by + bh + 1, 68, 4);
      ctx.strokeStyle = '#57534e'; ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - 28, by + bh - 3, 56, 4);
      ctx.strokeRect(cx - 34, by + bh + 1, 68, 4);

      // Placa da mansão + heras nos cantos
      if (!isDoll && bw >= 240) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.roundRect(cx - 58, wallY + 1, 116, 15, 4); ctx.fill();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 9px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MANSÃO POKÉMON', cx, wallY + 12);
      }
      if (!isDoll) {
        ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 12, wallY); ctx.quadraticCurveTo(bx + 22, wallY + 16, bx + 14, wallY + 30);
        ctx.moveTo(bx + bw - 12, wallY + 2); ctx.quadraticCurveTo(bx + bw - 22, wallY + 18, bx + bw - 14, wallY + 34);
        ctx.stroke();
      }

      // Telhado gótico íngreme com telhas, chaminés e remate
      ctx.fillStyle = isDoll ? '#be185d' : '#232038';
      ctx.beginPath();
      ctx.moveTo(bx - 2, wallY);
      ctx.lineTo(cx, by + 2);
      ctx.lineTo(bx + bw + 2, wallY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx - 2, wallY); ctx.lineTo(cx, by + 2); ctx.lineTo(bx + bw + 2, wallY); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2;
      for (let ly = by + 10; ly < wallY; ly += 9) { ctx.beginPath(); ctx.moveTo(bx - 2, ly); ctx.lineTo(bx + bw + 2, ly); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#57534e';
      ctx.fillRect(bx + bw * 0.16, by + roofH * 0.3, 10, 18);
      ctx.fillRect(bx + bw * 0.78, by + roofH * 0.3, 10, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(cx, by + 2, 4, 0, Math.PI * 2); ctx.fill();
    } else if (
      lbl.includes('museu') ||
      lbl.includes('biblioteca') ||
      lbl.includes('estaleiro') ||
      lbl.includes('guilda') ||
      lbl.includes('dojo') ||
      lbl.includes('estúdio') ||
      lbl.includes('batalha') ||
      lbl.includes('bazar') ||
      lbl.includes('estação')
    ) {
      // Civic Guild Hall / Museum / Dojo / Battle Studio
      const accent = lbl.includes('dojo')
        ? '#dc2626'
        : lbl.includes('estaleiro') || lbl.includes('biblioteca') || lbl.includes('estação')
        ? '#0369a1'
        : lbl.includes('estúdio')
        ? '#7c3aed'
        : '#d97706';
      const civicGrad = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
      civicGrad.addColorStop(0, '#ffffff');
      civicGrad.addColorStop(1, '#dbe4ee');
      ctx.fillStyle = civicGrad;
      ctx.beginPath();
      ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 6);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Pillars & wide gallery windows
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(bx + 14, wallY + 10, 22, 18);
      ctx.fillRect(bx + bw - 36, wallY + 10, 22, 18);
      ctx.strokeRect(bx + 14, wallY + 10, 22, 18);
      ctx.strokeRect(bx + bw - 36, wallY + 10, 22, 18);

      ctx.fillStyle = '#451a03';
      ctx.fillRect(cx - 14, wallY + 13, 28, wallH - 15);
      ctx.strokeRect(cx - 14, wallY + 13, 28, wallH - 15);

      // Flat cornice roof with colored banner pennant
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(bx - 2, wallY);
      ctx.lineTo(bx + 14, by + 6);
      ctx.lineTo(bx + bw - 14, by + 6);
      ctx.lineTo(bx + bw + 2, wallY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(cx - 16, by + 11, 32, 10, 3);
      ctx.fill();
      ctx.stroke();

      // Relógio da estação
      if (lbl.includes('estação')) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(cx, by + 26, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, by + 26);
        ctx.lineTo(cx, by + 21);
        ctx.moveTo(cx, by + 26);
        ctx.lineTo(cx + 4.5, by + 28);
        ctx.stroke();
      }
    } else {
      // Cozy Residential House / Cottage / Cabin — redesenho completo da fachada
      const houseWallGrad = ctx.createLinearGradient(0, wallY - 4, 0, by + bh);
      houseWallGrad.addColorStop(0, '#fffbeb');
      houseWallGrad.addColorStop(0.6, '#fef3c7');
      houseWallGrad.addColorStop(1, '#fde3b8');
      ctx.fillStyle = houseWallGrad;
      ctx.beginPath();
      ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Ripas horizontais da parede + fundação de pedra
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
      ctx.clip();
      ctx.strokeStyle = 'rgba(146, 90, 32, 0.16)';
      ctx.lineWidth = 1.2;
      for (let sy = wallY + 4; sy < by + bh - 10; sy += 9) {
        ctx.beginPath();
        ctx.moveTo(bx + 4, sy);
        ctx.lineTo(bx + bw - 4, sy);
        ctx.stroke();
      }
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(bx + 2, by + bh - 11, bw - 4, 11);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(bx + 2, by + bh - 11, bw - 4, 2);
      ctx.strokeStyle = 'rgba(68,64,60,0.55)';
      ctx.lineWidth = 1.2;
      for (let sx = bx + 18; sx < bx + bw - 10; sx += 26) {
        ctx.beginPath();
        ctx.moveTo(sx, by + bh - 9);
        ctx.lineTo(sx, by + bh - 1);
        ctx.stroke();
      }
      ctx.restore();

      // Cantoneiras claras nos cantos
      ctx.fillStyle = '#fff7e6';
      ctx.fillRect(bx + 4, wallY - 2, 5, wallH - 8);
      ctx.fillRect(bx + bw - 9, wallY - 2, 5, wallH - 8);
      ctx.strokeStyle = 'rgba(120,72,20,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 4, wallY - 2, 5, wallH - 8);
      ctx.strokeRect(bx + bw - 9, wallY - 2, 5, wallH - 8);

      const drawHouseWindow = (wx: number, wy: number) => {
        const ww = 22;
        const wh = 20;
        // Venezianas laterais
        ctx.fillStyle = '#0f766e';
        for (const shx of [wx - 8, wx + ww + 2]) {
          ctx.fillRect(shx, wy - 1, 6, wh + 2);
          ctx.strokeStyle = '#134e4a';
          ctx.lineWidth = 1;
          ctx.strokeRect(shx, wy - 1, 6, wh + 2);
          ctx.beginPath();
          ctx.moveTo(shx, wy + 5);
          ctx.lineTo(shx + 6, wy + 5);
          ctx.moveTo(shx, wy + wh - 4);
          ctx.lineTo(shx + 6, wy + wh - 4);
          ctx.stroke();
        }
        // Moldura de madeira
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.roundRect(wx - 2, wy - 2, ww + 4, wh + 4, 2);
        ctx.fill();
        // Vidro com gradiente + brilho diagonal
        const glassGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        glassGrad.addColorStop(0, '#bae6fd');
        glassGrad.addColorStop(0.55, '#7dd3fc');
        glassGrad.addColorStop(1, '#38bdf8');
        ctx.fillStyle = glassGrad;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(wx + 3, wy + wh);
        ctx.lineTo(wx + 10, wy);
        ctx.lineTo(wx + 15, wy);
        ctx.lineTo(wx + 8, wy + wh);
        ctx.closePath();
        ctx.fill();
        // Caixilho em cruz
        ctx.fillStyle = '#78350f';
        ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        ctx.fillRect(wx, wy + wh / 2 - 1, ww, 2);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(wx - 2, wy - 2, ww + 4, wh + 4);
        // Peitoril + floreira com flores
        ctx.fillStyle = '#92400e';
        ctx.fillRect(wx - 4, wy + wh + 2, ww + 8, 3);
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(wx - 3, wy + wh + 5, ww + 6, 5);
        ctx.fillStyle = '#16a34a';
        for (let fi = 0; fi < 4; fi++) {
          ctx.beginPath();
          ctx.arc(wx + 2 + fi * ((ww - 2) / 3), wy + wh + 5, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const flowerCols = ['#ef4444', '#f59e0b', '#ec4899'];
        for (let fi = 0; fi < 3; fi++) {
          ctx.fillStyle = flowerCols[fi];
          ctx.beginPath();
          ctx.arc(wx + 4 + fi * ((ww - 6) / 2), wy + wh + 3, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawHouseWindow(bx + 16, wallY + 12);
      drawHouseWindow(bx + bw - 38, wallY + 12);
      if (bw >= 220) {
        drawHouseWindow(bx + 52, wallY + 12);
        drawHouseWindow(bx + bw - 74, wallY + 12);
      }

      // Porta de tábuas: moldura, janelinha, dobradiças, maçaneta, degrau, lanterna (largura = zona de entrada real)
      const doorW = entryDoorW;
      const doorX = bx + bw / 2 - doorW / 2;
      const doorY = wallY + 14;
      const doorH = wallH - 16;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(doorX - 3, doorY - 3, doorW + 6, doorH + 3);
      const doorGrad = ctx.createLinearGradient(0, doorY, 0, doorY + doorH);
      doorGrad.addColorStop(0, '#92400e');
      doorGrad.addColorStop(1, '#6b3410');
      ctx.fillStyle = doorGrad;
      ctx.fillRect(doorX, doorY, doorW, doorH);
      ctx.strokeStyle = 'rgba(69,26,3,0.55)';
      ctx.lineWidth = 1.2;
      for (let px = doorX + 6; px < doorX + doorW; px += 6) {
        ctx.beginPath();
        ctx.moveTo(px, doorY + 2);
        ctx.lineTo(px, doorY + doorH - 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(doorX + 6, doorY + 5, doorW - 12, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(doorX + doorW / 2 - 1, doorY + 5, 2, 12);
      ctx.fillStyle = '#27272a';
      ctx.fillRect(doorX + 1, doorY + 10, 5, 3);
      ctx.fillRect(doorX + 1, doorY + doorH - 14, 5, 3);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(doorX + doorW - 5, doorY + doorH / 2 + 3, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Degrau de pedra + capacho vermelho
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(doorX - 7, by + bh - 4, doorW + 14, 4);
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(doorX - 7, by + bh - 4, doorW + 14, 4);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(doorX - 2, by + bh - 4, doorW + 4, 3);
      // Lanterna da varanda com brilho pulsante
      const lampGlow = 0.75 + 0.25 * Math.sin(timeSec * 4);
      ctx.fillStyle = '#27272a';
      ctx.fillRect(doorX + doorW + 4, doorY + 2, 3, 6);
      ctx.fillStyle = `rgba(253, 224, 71, ${lampGlow})`;
      ctx.beginPath();
      ctx.arc(doorX + doorW + 8, doorY + 10, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Telhado 3D em duas águas: plano frontal em perspectiva, cumeeira, telhas e beiral.
      const eaveL = bx - 2;
      const eaveR = bx + bw + 2;
      const eaveY = wallY;
      const ridgeY = bw >= 220 ? Math.max(by + 10, eaveY - 46) : by + 8;
      const ridgeL = bx + bw * 0.24;
      const ridgeR = bx + bw * 0.76;

      const roofGrad = ctx.createLinearGradient(0, ridgeY, 0, eaveY);
      roofGrad.addColorStop(0, '#fb7185');
      roofGrad.addColorStop(0.45, '#e11d48');
      roofGrad.addColorStop(1, '#9f1239');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(eaveL, eaveY);
      ctx.lineTo(eaveR, eaveY);
      ctx.lineTo(ridgeR, ridgeY);
      ctx.lineTo(ridgeL, ridgeY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Fileiras de telha convergentes (perspectiva) + emendas escalonadas
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(eaveL, eaveY);
      ctx.lineTo(eaveR, eaveY);
      ctx.lineTo(ridgeR, ridgeY);
      ctx.lineTo(ridgeL, ridgeY);
      ctx.closePath();
      ctx.clip();
      for (let rr = 1; rr < 6; rr++) {
        const tt = rr / 6;
        const yy = eaveY - (eaveY - ridgeY) * tt;
        const xl = eaveL + (ridgeL - eaveL) * tt;
        const xr = eaveR + (ridgeR - eaveR) * tt;
        ctx.strokeStyle = 'rgba(69, 26, 3, 0.30)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xl, yy);
        ctx.lineTo(xr, yy);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(69, 26, 3, 0.16)';
        ctx.lineWidth = 1;
        const segs = 8;
        for (let k = 0; k < segs; k++) {
          const off = (rr % 2) * 0.5;
          const sx = xl + ((xr - xl) * (k + off)) / segs;
          if (sx < xl + 1 || sx > xr - 1) continue;
          ctx.beginPath();
          ctx.moveTo(sx, yy);
          ctx.lineTo(sx, yy + (eaveY - ridgeY) / 6);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Cumeeira arredondada
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.roundRect(ridgeL - 2, ridgeY - 3, ridgeR - ridgeL + 4, 6, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.beginPath();
      ctx.roundRect(ridgeL, ridgeY - 2, ridgeR - ridgeL, 2, 1);
      ctx.fill();

      // Beiral com espessura (fascia) + sombra projetada na parede
      ctx.fillStyle = '#451a03';
      ctx.fillRect(eaveL, eaveY, eaveR - eaveL, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(bx + 4, eaveY + 4, bw - 8, 5);

      // Chaminé de tijolos plantada no telhado + fumaça animada
      const chimX = bx + bw - 34;
      const chimY = by - 4;
      const chimW = 15;
      const chimH = 44;
      const brickGrad = ctx.createLinearGradient(0, chimY, 0, chimY + chimH);
      brickGrad.addColorStop(0, '#c2410c');
      brickGrad.addColorStop(1, '#9a3412');
      ctx.fillStyle = brickGrad;
      ctx.beginPath();
      ctx.roundRect(chimX, chimY, chimW, chimH, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(69,26,3,0.55)';
      ctx.lineWidth = 1.1;
      for (let ry = chimY + 5; ry < chimY + chimH; ry += 5) {
        ctx.beginPath();
        ctx.moveTo(chimX + 1, ry);
        ctx.lineTo(chimX + chimW - 1, ry);
        ctx.stroke();
      }
      for (let rowI = 0; rowI < Math.floor(chimH / 5); rowI++) {
        const off = rowI % 2 === 0 ? 4 : 8;
        for (let tx = chimX + off; tx < chimX + chimW - 2; tx += 8) {
          ctx.beginPath();
          ctx.moveTo(tx, chimY + 5 + rowI * 5);
          ctx.lineTo(tx, chimY + 10 + rowI * 5);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#78716c';
      ctx.fillRect(chimX - 2, chimY - 3, chimW + 4, 5);
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(chimX - 2, chimY - 3, chimW + 4, 5);
      ctx.fillStyle = '#292524';
      ctx.fillRect(chimX + 3, chimY - 2, chimW - 6, 3);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(chimX, chimY, chimW, chimH);
      for (let pi = 0; pi < 3; pi++) {
        const phase = (timeSec * 0.28 + pi / 3) % 1;
        const smokeX = chimX + chimW / 2 + Math.sin(timeSec * 1.7 + pi * 2) * 2 + phase * 9;
        const smokeY = chimY - 4 - phase * 24;
        const smokeR = 3 + phase * 5.5;
        ctx.fillStyle = `rgba(255,255,255,${(1 - phase) * 0.55})`;
        ctx.beginPath();
        ctx.arc(smokeX, smokeY, smokeR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Claraboia (dormer) em casas grandes
      if (bw >= 220) {
        const dormX = bx + bw / 2 - 17;
        const dormY = ridgeY + 10;
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(dormX, dormY, 34, 26);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(dormX, dormY, 34, 26);
        ctx.fillStyle = '#9f1239';
        ctx.beginPath();
        ctx.moveTo(dormX - 4, dormY);
        ctx.lineTo(dormX + 17, dormY - 12);
        ctx.lineTo(dormX + 38, dormY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(dormX + 9, dormY + 6, 16, 14);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(dormX + 16, dormY + 6, 2, 14);
        ctx.fillRect(dormX + 9, dormY + 12, 16, 2);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(dormX + 9, dormY + 6, 16, 14);
      }
    }
  } else {
    // Luxurious Ocean Liner / Ferry Ship (S.S. Anne, S.S. Aqua, S.S. Tidal, Royal Unova)
    const cx = bx + bw / 2;
    const shipBob = Math.sin(timeSec * 1.9) * 1.8;
    const hullAccent = b.accentColor || '#dc2626';

    // Gentle harbor ripples around ship waterline
    const wavePulse = (timeSec * 1.2) % 1;
    ctx.strokeStyle = `rgba(224, 242, 254, ${0.45 * (1 - wavePulse)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, by + bh - 8, bw * (0.48 + wavePulse * 0.06), 14 + wavePulse * 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(0, shipBob);

    // Tapered ocean-liner lower crimson/navy keel & white upper hull
    const hullBottom = by + bh - 12;
    const hullTop = by + bh * 0.48;
    ctx.fillStyle = hullAccent;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx + 18, hullBottom);
    ctx.lineTo(bx + bw - 18, hullBottom);
    ctx.lineTo(bx + bw - 4, hullTop + 14);
    ctx.lineTo(bx + 4, hullTop + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(bx + 4, hullTop + 14);
    ctx.lineTo(bx + bw - 4, hullTop + 14);
    ctx.lineTo(bx + bw + 4, hullTop - 10);
    ctx.lineTo(bx - 4, hullTop - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold luxury hull trim line
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx + 4, hullTop + 10, bw - 8, 4);

    // Glowing brass porthole windows along the hull
    const portCount = Math.max(5, Math.floor((bw - 40) / 28));
    for (let i = 0; i < portCount; i++) {
      const pxPort = bx + 24 + i * ((bw - 48) / Math.max(1, portCount - 1));
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(pxPort, hullTop + 1, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(pxPort, hullTop + 1, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper wooden promenade & white passenger cabin deck
    const cabinX = bx + 22;
    const cabinW = bw - 44;
    const cabinY = by + 22;
    const cabinH = hullTop - cabinY - 8;
    ctx.fillStyle = '#d97706';
    ctx.fillRect(bx + 10, hullTop - 14, bw - 20, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(cabinX, cabinY, cabinW, Math.max(18, cabinH), 6);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cabin blue panoramic bridge windows
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(cabinX + 10, cabinY + 6, cabinW - 20, 9);
    ctx.strokeRect(cabinX + 10, cabinY + 6, cabinW - 20, 9);

    // Twin iconic ocean-liner smokestacks with drifting steam puffs
    const stackPositions = [cx - cabinW * 0.22, cx + cabinW * 0.22];
    for (let sIdx = 0; sIdx < stackPositions.length; sIdx++) {
      const sx = stackPositions[sIdx];
      ctx.fillStyle = hullAccent;
      ctx.beginPath();
      ctx.roundRect(sx - 9, by + 4, 18, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - 9, by + 4, 18, 6);

      // Animated rising steam puffs
      for (let p = 0; p < 3; p++) {
        const prog = ((timeSec * 0.75 + p * 0.33 + sIdx * 0.17) % 1);
        ctx.fillStyle = `rgba(248, 250, 252, ${0.62 * (1 - prog)})`;
        ctx.beginPath();
        ctx.arc(sx - prog * 14, by + 2 - prog * 22, 4 + prog * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center Captain's Mast & Maritime Pennant
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, by + 22);
    ctx.lineTo(cx, by - 4);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx, by - 4);
    ctx.lineTo(cx + 18, by + 2 + Math.sin(timeSec * 5) * 1.5);
    ctx.lineTo(cx, by + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Boarding Gangplank / Door centered at bottom edge matching player door tile
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(cx - 16, by + bh - 16, 32, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx - 11, by + bh - 12, 22, 3);
    ctx.fillRect(cx - 11, by + bh - 6, 22, 3);

    ctx.restore();
  }

  // Optional label ribbon
  if (b.label) {
    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    const w = ctx.measureText(b.label).width + 14;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - w / 2, by - 16, w, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, bx + bw / 2, by - 4);
  }

  ctx.restore();
}
