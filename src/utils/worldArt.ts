import {
  Direction,
  MapBuilding,
  MapNpc,
  NpcRole,
  TrainerCustomization,
  TrainerFaceAccessory,
  TrainerHairStyle,
  TrainerHatStyle,
  TrainerJacketStyle,
} from '../types/game';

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
    hatStyle: c.hatStyle || 'classic',
    hatColor: c.hatColor || defaultHatColor,
    isPlayer: true,
  };
}

export function styleFromNpc(
  role: NpcRole,
  jacketColor: string,
  hairColor: string,
  npc?: Partial<Pick<MapNpc, 'hairStyle' | 'jacketStyle' | 'hatStyle' | 'hatColor' | 'pantsColor'>>
): CharacterRenderStyle {
  return {
    skin: '#f5d0a9',
    hair: hairColor,
    jacket: jacketColor,
    pants:
      npc?.pantsColor ||
      (role === 'nurse'
        ? '#fbcfe8'
        : role === 'professor'
        ? '#334155'
        : role === 'champion'
        ? '#0f172a'
        : '#1e293b'),
    shoes: '#1e293b',
    eyeColor: '#0f172a',
    hairStyle: npc?.hairStyle || (role === 'nurse' ? 'long' : 'spiky'),
    jacketStyle: npc?.jacketStyle || (role === 'professor' ? 'coat' : 'sport'),
    faceAccessory: 'none',
    hatStyle:
      npc?.hatStyle || (role === 'nurse' ? 'nurse' : role === 'mart' || role === 'market' ? 'classic' : 'none'),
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
  mountMode: 'walk' | 'bike' | 'surf' = 'walk'
) {
  const cx = px + 22;
  const stride = moving ? Math.sin(walkPhase) : 0;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * (mountMode === 'bike' ? 1.0 : 2.4) : 0;
  const yOff = mountMode === 'bike' ? -4 : mountMode === 'surf' ? -2 : 0;
  const shoeCol = style.shoes || '#1e293b';
  const hairStyle = style.hairStyle || 'spiky';
  const jacketStyle = style.jacketStyle || 'sport';
  const faceAccessory = style.faceAccessory || 'none';
  const eyeCol = style.eyeColor || '#0f172a';
  const isSide = dir === 'left' || dir === 'right';
  const facing = dir === 'left' ? -1 : 1; // +1 right, -1 left
  const backDir = -facing;

  ctx.save();

  // Mount or ground shadow
  if (mountMode === 'surf') {
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(cx, py + 37, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Surfboard stripe
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(cx, py + 37, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();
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

  if ((hairStyle === 'long' || hairStyle === 'bob') && dir !== 'up') {
    ctx.fillStyle = style.hair;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isSide) {
      const backLeft = dir === 'left' ? cx - 3 : cx - 11.2;
      ctx.roundRect(backLeft, headY - 2, 14.2, hairStyle === 'bob' ? 12.5 : 18.5, 5.5);
    } else {
      ctx.roundRect(cx - 10.5, headY - 2, 21, hairStyle === 'bob' ? 12 : 18, 6);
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
    ctx.lineTo(cx + 10, bodyTop + 16.5);
    ctx.lineTo(cx - 10, bodyTop + 16.5);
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
        const shoulderX = cx + sideSign * 8;
        const gripX = cx + sideSign * 8.5;
        const gripY = py + 22;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoulderX, bodyTop + 2.5);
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
    if (hairStyle === 'long' || hairStyle === 'bob') {
      ctx.beginPath();
      ctx.roundRect(cx - 9.2, headY + 2, 18.4, hairStyle === 'bob' ? 8 : 13, 5);
      ctx.fill();
      ctx.stroke();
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

    if (hairStyle === 'short' || hairStyle === 'bob' || hairStyle === 'long' || hairStyle === 'ponytail' || hairStyle === 'twin_tails' || hairStyle === 'braids') {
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

    // Expressive Anime Eyes (with white glint + custom iris color)
    const eyeShift = dir === 'left' ? -3.2 : dir === 'right' ? 3.2 : 0;
    const drawEye = (ex: number, ey: number) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.1, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.ellipse(ex + (dir === 'left' ? -0.4 : dir === 'right' ? 0.4 : 0), ey + 0.3, 1.4, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 0.7, ey - 1.1, 1, 1);
    };

    if (dir === 'down') {
      drawEye(cx - 3.6, headY + 1.5);
      drawEye(cx + 3.6, headY + 1.5);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.fillRect(cx - 6.5, headY + 3.5, 2.5, 1.5);
      ctx.fillRect(cx + 4, headY + 3.5, 2.5, 1.5);
    } else {
      drawEye(cx + eyeShift, headY + 1.5);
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

  // Building drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.roundRect(bx + 6, by + 12, bw - 4, bh - 4, 14);
  ctx.fill();

  const roofH = Math.floor(bh * 0.48);
  const wallY = by + roofH;
  const wallH = bh - roofH;

  if (b.kind === 'pokecenter') {
    // Pearl-white stone base
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Bottom red trim stripe
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx + 6, by + bh - 10, bw - 12, 6);

    // Glowing cyan-lit windows
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + 16, wallY + 10, 22, 18);
    ctx.fillRect(bx + bw - 38, wallY + 10, 22, 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx + 16, wallY + 10, 22, 18);
    ctx.strokeRect(bx + bw - 38, wallY + 10, 22, 18);

    // Sliding glass doors
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 16, wallY + 12, 32, wallH - 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(bx + bw / 2 - 11, wallY + 16, 10, wallH - 22);

    // Rounded Crimson Dome Roof with metallic sheen
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, bw, roofH, [24, 24, 8, 8]);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#fecaca';
    ctx.fillRect(bx + 16, by + 12, bw - 32, 6);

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
  } else if (b.kind === 'pokemart') {
    // Light blue-gray walls
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.fill();
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Storefront glass display
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(bx + 14, wallY + 12, bw - 28, 20);
    ctx.strokeRect(bx + 14, wallY + 12, bw - 28, 20);

    // Store door
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(bx + bw / 2 - 14, wallY + 14, 28, wallH - 16);
    ctx.strokeRect(bx + bw / 2 - 14, wallY + 14, 28, wallH - 16);

    // Electric Blue Roof
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(bx, by + 6, bw, roofH - 2, [16, 16, 6, 6]);
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Awning stripes
    ctx.fillStyle = '#f8fafc';
    for (let sx = bx + 8; sx < bx + bw - 12; sx += 20) {
      ctx.fillRect(sx, wallY - 6, 10, 9);
    }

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
  } else if (b.kind === 'gym' || b.kind === 'league') {
    const isLeague = b.kind === 'league';
    const accent = b.accentColor || (isLeague ? '#f59e0b' : '#d97706');

    // Grand temple marble pillars & facade
    ctx.fillStyle = isLeague ? '#fef3c7' : '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 6, bw - 8, wallH + 4, 8);
    ctx.fill();
    ctx.strokeStyle = isLeague ? '#78350f' : '#334155';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Stone / Gold architectural pillars
    ctx.fillStyle = isLeague ? '#fde68a' : '#cbd5e1';
    ctx.fillRect(bx + 12, wallY, 14, wallH - 2);
    ctx.fillRect(bx + bw - 26, wallY, 14, wallH - 2);
    ctx.strokeRect(bx + 12, wallY, 14, wallH - 2);
    ctx.strokeRect(bx + bw - 26, wallY, 14, wallH - 2);

    // Grand Double Doors
    ctx.fillStyle = isLeague ? '#312e81' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 18, wallY + 8, 36, wallH - 10, [14, 14, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = isLeague ? '#fbbf24' : '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + bw / 2 - 14, wallY + 12, 12, wallH - 16);
    ctx.strokeRect(bx + bw / 2 + 2, wallY + 12, 12, wallH - 16);

    // Majestic Triangular Pediment Roof
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(bx - 4, wallY);
    ctx.lineTo(bx + bw / 2, by + 2);
    ctx.lineTo(bx + bw + 4, wallY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glowing Crest / Plaque
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 42, wallY - 26, 84, 22, 6);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isLeague ? '#fde047' : '#facc15';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isLeague ? '♛ LIGA SUPREMA ♛' : '★ GINÁSIO OFICIAL ★', bx + bw / 2, wallY - 11);
  } else if (b.kind === 'casino') {
    // Neon purple & gold Game Corner
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 4, bw - 8, bh - 6, 12);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Flashing marquee light bulbs
    for (let i = 0; i < 8; i++) {
      const lit = (Math.floor(timeSec * 5) + i) % 2 === 0;
      ctx.fillStyle = lit ? '#fde047' : '#c084fc';
      ctx.beginPath();
      ctx.arc(bx + 16 + i * ((bw - 32) / 7), by + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 13px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAME CORNER', bx + bw / 2, by + 44);

    // Velvet entrance
    ctx.fillStyle = '#be123c';
    ctx.fillRect(bx + bw / 2 - 16, by + bh - 32, 32, 30);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + bw / 2 - 16, by + bh - 32, 32, 30);
  } else {
    // Cozy House / Lab
    const roofCol = b.kind === 'lab' ? '#b45309' : '#e11d48';
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(bx + 4, wallY - 4, bw - 8, wallH + 2, 8);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Warm lit windows & wooden door
    ctx.fillStyle = '#fde047';
    ctx.fillRect(bx + 16, wallY + 12, 22, 18);
    ctx.fillRect(bx + bw - 38, wallY + 12, 22, 18);
    ctx.strokeRect(bx + 16, wallY + 12, 22, 18);
    ctx.strokeRect(bx + bw - 38, wallY + 12, 22, 18);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(bx + bw / 2 - 13, wallY + 14, 26, wallH - 16);
    ctx.strokeRect(bx + bw / 2 - 13, wallY + 14, 26, wallH - 16);

    // Brick Chimney
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(bx + bw - 32, by + 2, 14, 24);
    ctx.strokeRect(bx + bw - 32, by + 2, 14, 24);

    // Shingled Gabled Roof
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.moveTo(bx - 2, wallY);
    ctx.lineTo(bx + 16, by + 6);
    ctx.lineTo(bx + bw - 16, by + 6);
    ctx.lineTo(bx + bw + 2, wallY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.stroke();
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
