import type { StallLook } from '../data/decor';
import { stamp } from './art';
import { AMBER, box, CREAM, DISPLAY, ellipse, INK, mix, noise, PINK, text, W } from './draw';
import type { Ctx } from './draw';
import { edge } from './people/brush';

/** Width of the stall front. The ticket panel covers the rest of the stage. */
export const FRONT = 1010;
export const COUNTER_TOP = 478;
const TOP = 97;

const hexes: Record<string, [string, string]> = { awning_pink: [PINK, CREAM], awning_teal: ['#129c96', '#7df0e6'], awning_gold: ['#e8a01e', '#fff0b8'] };

/** Returns how far down it hangs, so lights and signs can hang below it. */
export function drawAwning(ctx: Ctx, id: string | undefined): number {
  if (!id) return 0;
  if (id === 'awning_hanok') {
    // Curved clay tiles with round end caps.
    box(ctx, { x: -10, y: TOP - 6, w: W + 20, h: 22 }, 0, '#2c3350');
    for (let x = 0; x <= W; x += 34) {
      box(ctx, { x: x - 11, y: TOP - 6, w: 22, h: 34 }, 9, '#434d78', INK, 2);
      ellipse(ctx, x, TOP + 27, 11, 11, INK);
      ellipse(ctx, x, TOP + 27, 9, 9, '#6d79ad');
      ellipse(ctx, x, TOP + 27, 4, 4, AMBER);
    }
    box(ctx, { x: -10, y: TOP + 16, w: W + 20, h: 5 }, 0, '#b5473f');
    return 38;
  }
  const [a, b] = hexes[id];
  const w = 50.5;
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? b : a;
    ctx.beginPath();
    ctx.moveTo(i * w, TOP);
    ctx.lineTo((i + 1) * w, TOP);
    ctx.lineTo((i + 1) * w, TOP + 24);
    if (id === 'awning_teal') ctx.bezierCurveTo((i + 0.75) * w, TOP + 46, (i + 0.25) * w, TOP + 12, i * w, TOP + 34);
    else ctx.arc((i + 0.5) * w, TOP + 24, w / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  }
  if (id === 'awning_gold') {
    // Gold braid along the top, and a star on every other flap.
    box(ctx, { x: -10, y: TOP - 4, w: W + 20, h: 11 }, 0, '#b0402c'); box(ctx, { x: -10, y: TOP + 6, w: W + 20, h: 3 }, 0, '#ffe28a');
    for (let i = 0; i < 26; i++) star(ctx, (i + 0.5) * w, TOP + 27, 11, i % 2 ? '#e8a01e' : '#fff6d0');
  }
  const shade = ctx.createLinearGradient(0, TOP, 0, TOP + 40);
  shade.addColorStop(0, 'rgba(20,15,46,.35)'); shade.addColorStop(0.5, 'rgba(20,15,46,0)');
  ctx.fillStyle = shade; ctx.fillRect(0, TOP, W, 40);
  return id === 'awning_teal' ? 36 : 46;
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function star(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
}

/** `worn` is a string of plain bulbs where half of them have gone. */
export function drawLights(ctx: Ctx, id: string | undefined, y: number, worn = false): void {
  const each = id === 'lights_paper' || id === 'lights_lotus' ? 4 : 8;
  ctx.strokeStyle = '#05061a'; ctx.lineWidth = 3;
  for (let s = 0; s < 4; s++) {
    const x0 = s * 340 - 40;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + 170, y + 34, x0 + 340, y); ctx.stroke();
    for (let i = 1; i < each; i++) {
      const t = i / each;
      const bx = x0 + t * 340;
      const by = y + 68 * t * (1 - t) + 8;
      if (id === 'lights_paper') {
        const color = (s * 3 + i) % 2 ? '#e8452f' : '#f7a823';
        glow(ctx, bx, by + 14, 46, 'rgba(255,150,80,.55)');
        ellipse(ctx, bx, by + 14, 17, 20, color);
        ctx.strokeStyle = mix(color, INK, 0.35); ctx.lineWidth = 1.5;
        for (const w of [6, 12]) { ctx.beginPath(); ctx.ellipse(bx, by + 14, w, 20, 0, 0, 7); ctx.stroke(); }
        box(ctx, { x: bx - 8, y: by - 8, w: 16, h: 5 }, 2, INK);
        box(ctx, { x: bx - 8, y: by + 31, w: 16, h: 5 }, 2, INK);
        ctx.strokeStyle = '#05061a'; ctx.lineWidth = 3;
      } else if (id === 'lights_lotus') {
        glow(ctx, bx, by + 12, 46, 'rgba(255,140,190,.55)');
        for (const [d, tilt, c] of [[-13, -0.7, '#e2558f'], [13, 0.7, '#e2558f'], [-7, -0.35, '#ff8fbc'], [7, 0.35, '#ff8fbc'], [0, 0, '#ffd0e3']] as const)
          ellipse(ctx, bx + d, by + 12 + Math.abs(d) * 0.3, 8, 17, c, tilt);
        box(ctx, { x: bx - 11, y: by + 26, w: 22, h: 6 }, 3, '#3f9a6b');
      } else if (id === 'lights_chilli') {
        const color = (s * 7 + i) % 4 === 3 ? '#4fd06a' : '#ff4a35';
        glow(ctx, bx, by + 12, 34, color === '#4fd06a' ? 'rgba(90,230,120,.5)' : 'rgba(255,90,60,.6)');
        ctx.save(); ctx.translate(bx, by); ctx.rotate(((i * 5) % 3 - 1) * 0.18);
        ctx.beginPath(); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(-8, 22, 5, 32); ctx.quadraticCurveTo(10, 18, 7, 3); ctx.quadraticCurveTo(0, -2, -7, 3); ctx.closePath();
        ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = mix(color, INK, 0.5); ctx.lineWidth = 2; ctx.stroke();
        ellipse(ctx, -2.5, 12, 1.8, 6, 'rgba(255,255,255,.75)', -0.1); box(ctx, { x: -7, y: -2, w: 14, h: 6 }, 3, '#2f8a46');
        ctx.restore(); ctx.strokeStyle = '#05061a'; ctx.lineWidth = 3;
      } else if (id === 'lights_star') {
        const color = ['#ffe9b0', '#9ff5ec', '#ffb3d1'][(s * 7 + i) % 3];
        glow(ctx, bx, by + 2, 28, 'rgba(255,235,170,.6)');
        star(ctx, bx, by + 2, 12, color);
      } else if (worn && noise(s * 11 + i * 3) > 0.45) ellipse(ctx, bx, by, 5, 6.5, '#4a4458');
      else {
        glow(ctx, bx, by, 26, 'rgba(255,207,110,.65)');
        ellipse(ctx, bx, by, 5.5, 7, '#ffe9b0');
      }
    }
  }
}

export function drawCounter(ctx: Ctx, id: string | undefined, right: number, bottom: number): void {
  const y0 = COUNTER_TOP;
  const h = bottom - y0;
  const fade = (top: string, end: string) => {
    const g = ctx.createLinearGradient(0, y0, 0, bottom);
    g.addColorStop(0, top); g.addColorStop(1, end);
    ctx.fillStyle = g; ctx.fillRect(0, y0, right, h);
  };
  if (id === 'counter_checker') {
    ctx.fillStyle = '#f2dfc4'; ctx.fillRect(0, y0, right, h);
    ctx.fillStyle = '#d9577f';
    for (let r = 0; r * 44 < h; r++) for (let c = r % 2; c * 44 < right; c += 2) ctx.fillRect(c * 44, y0 + r * 44, 44, 44);
    fade('rgba(30,12,46,.12)', 'rgba(30,12,46,.72)');
  } else if (id === 'counter_bamboo') {
    fade('#b9c26a', '#4c5a34');
    for (let x = 0; x < right; x += 38) {
      ctx.fillStyle = 'rgba(255,255,220,.2)'; ctx.fillRect(x + 6, y0, 8, h);
      ctx.fillStyle = 'rgba(30,40,20,.45)'; ctx.fillRect(x, y0, 3, h);
      ctx.fillRect(x, y0 + 40 + noise(x) * 90, 38, 4);
    }
  } else if (id === 'counter_starry') {
    fade('#2b2f8f', '#120f3d');
    for (let i = 0; i < 240; i++) {
      const x = noise(i * 3) * right, y = y0 + 12 + noise(i * 3 + 1) * (h - 20), r = 1 + noise(i) * 2.2;
      ellipse(ctx, x, y, r, r, i % 5 ? 'rgba(255,255,255,.75)' : 'rgba(255,214,120,.95)');
    }
    for (let i = 0; i < 18; i++) star(ctx, 40 + i * 71, y0 + 34 + ((i * 53) % 120), 9 + (i % 3) * 2.5, i % 2 ? '#ffd98a' : '#cfd6ff');
  } else if (id === 'counter_news') {
    // Front pages pasted all over it, gone brown.
    fade('#d8c49c', '#5c4560');
    for (let i = 0; i < 30; i++) {
      const x = (i % 10) * 132 - 40 + (Math.floor(i / 10) % 2) * 60, y = y0 + 8 + Math.floor(i / 10) * 74;
      ctx.save(); ctx.translate(x + 60, y + 34); ctx.rotate((noise(i * 5) - 0.5) * 0.3); ctx.globalAlpha = 1 - Math.floor(i / 10) * 0.2;
      box(ctx, { x: -60, y: -44, w: 120, h: 90 }, 1, i % 3 ? '#eadbb8' : '#dfcca2', 'rgba(70,40,50,.45)', 1.5);
      ctx.fillStyle = 'rgba(50,34,58,.72)'; ctx.fillRect(-52, -36, i % 2 ? 104 : 78, 10); ctx.fillStyle = 'rgba(50,34,58,.3)'; ctx.fillRect(i % 2 ? -52 : 4, -20, 46, 38);
      for (let r = 0; r < 6; r++) ctx.fillRect(i % 2 ? 2 : -52, -19 + r * 9, 40 + noise(i + r) * 10, 3);
      ctx.restore();
    }
    fade('rgba(60,20,40,0)', 'rgba(40,16,50,.6)');
  } else if (id === 'counter_marble') {
    fade('#33304a', '#12101f');
    ctx.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const x = i * 104 - 60;
      ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,.2)' : 'rgba(255,205,120,.55)'; ctx.lineWidth = i % 3 ? 2 : 2.5;
      ctx.beginPath(); ctx.moveTo(x, y0);
      ctx.bezierCurveTo(x + 90, y0 + 50, x + 10 + (i % 4) * 30, y0 + 120, x + 150, bottom); ctx.stroke();
    }
  } else {
    const wood = ctx.createLinearGradient(0, y0, 0, bottom);
    wood.addColorStop(0, '#c9813f'); wood.addColorStop(0.35, '#a55f2d'); wood.addColorStop(1, '#4a2430');
    ctx.fillStyle = wood; ctx.fillRect(0, y0, right, h);
    ctx.strokeStyle = 'rgba(60,20,20,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = y0 + 26 + i * 28;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(300, y + 6, 700, y - 7, right, y + 3); ctx.stroke();
    }
  }
  ctx.fillStyle = id === 'counter_marble' ? '#ffd98a' : '#ffd394'; ctx.fillRect(0, y0, right, 5);
}

export const signColor = (look: StallLook): string =>
  ({ sign_mint: '#5dffb0', sign_violet: '#bf8cff', sign_gold: '#ffd257', sign_crown: '#ff8a5c' } as Record<string, string>)[look.sign ?? ''] ?? AMBER;

/** Extra bulbs around the gold sign. */
export function signBulbs(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const dot = (bx: number, by: number) => { glow(ctx, bx, by, 13, 'rgba(255,220,120,.8)'); ellipse(ctx, bx, by, 4, 4, '#fff6cf'); };
  const n = Math.round(w / 26);
  for (let i = 0; i <= n; i++) { dot(x + (w * i) / n, y); dot(x + (w * i) / n, y + h); }
  for (const by of [y + h / 3, y + (h * 2) / 3]) { dot(x, by); dot(x + w, by); }
}

/** The board that hung here before any of the neon: carved wood, on ropes, with a bulb at each end. */
export function oldSign(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const rx of [x + 64, x + w - 64]) { ctx.beginPath(); ctx.moveTo(rx, y - 30); ctx.lineTo(rx, y + 8); ctx.stroke(); }
  for (const bx of [x + 14, x + w - 14]) glow(ctx, bx, y + 36, 74, 'rgba(255,190,100,.55)');
  ctx.beginPath(); ctx.moveTo(x + 14, y + 2); ctx.lineTo(x + w - 20, y - 3); ctx.lineTo(x + w - 8, y + 20); ctx.lineTo(x + w - 15, y + h); ctx.lineTo(x + 20, y + h + 3); ctx.lineTo(x + 7, y + h - 26); ctx.closePath();
  const wood = ctx.createLinearGradient(0, y, 0, y + h); wood.addColorStop(0, '#a8683a'); wood.addColorStop(1, '#6d3c26');
  ctx.fillStyle = wood; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a1d1c'; ctx.lineWidth = 6; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(58,24,20,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + 9 + i * 12); ctx.bezierCurveTo(x + 130, y + 15 + i * 12, x + 280, y + 2 + i * 12, x + w, y + 11 + i * 12); ctx.stroke(); }
  ctx.restore();
  text(ctx, '원조 핫도그', x + w / 2, y + h / 2 + 5, 49, '#3a1d1c', { font: DISPLAY, weight: 400 });
  text(ctx, '원조 핫도그', x + w / 2, y + h / 2 + 1, 49, '#ffe2a6', { font: DISPLAY, weight: 400 });
  for (const bx of [x + 40, x + w - 40]) { glow(ctx, bx, y + h / 2, 34, 'rgba(255,220,140,.9)'); ellipse(ctx, bx, y + h / 2, 9, 9, '#fff3c4'); }
}

/** A lit crown on top of the sign. */
export function signCrown(ctx: Ctx, x: number, y: number): void {
  glow(ctx, x, y - 8, 70, 'rgba(255,200,90,.6)');
  ctx.beginPath(); ctx.moveTo(x - 40, y + 14); ctx.lineTo(x - 48, y - 20); ctx.lineTo(x - 23, y - 5); ctx.lineTo(x, y - 34); ctx.lineTo(x + 23, y - 5); ctx.lineTo(x + 48, y - 20); ctx.lineTo(x + 40, y + 14); ctx.closePath();
  ctx.fillStyle = '#ffc93d'; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#6b3f10'; ctx.lineWidth = 4; ctx.stroke();
  for (const [dx, dy, c] of [[-48, -22, PINK], [0, -36, '#5df0e2'], [48, -22, PINK]] as const) { ellipse(ctx, x + dx, y + dy, 7, 7, '#6b3f10'); ellipse(ctx, x + dx, y + dy, 5, 5, c); }
  for (const dx of [-22, 0, 22]) ellipse(ctx, x + dx, y + 4, 5, 5, '#e0322b');
}

const eyes = (ctx: Ctx, y: number, gap: number, r = 4): void => {
  for (const d of [-1, 1]) { ellipse(ctx, d * gap, y, r, r * 1.15, INK); ellipse(ctx, d * gap + 1.2, y - 1.4, r * 0.35, r * 0.35, '#fff'); }
};

/** A buddy about 100 tall, sitting with its feet at x, y. */
export function drawBuddy(ctx: Ctx, id: string, x: number, y: number, scale = 1): void {
  ellipse(ctx, x, y, 42 * scale, 9 * scale, 'rgba(20,8,30,.35)');
  // Painted round its own middle, 60 above its feet.
  stamp(ctx, `buddy:${id}`, x, y - 60 * scale, scale, (c) => {
    c.save(); c.translate(0, 60); paintBuddy(c, id); c.restore();
    c.globalCompositeOperation = 'source-atop';
    const light = c.createRadialGradient(-20, -28, 8, -4, 0, 82);
    for (const [k, color] of [[0, 'rgba(255,246,225,.3)'], [0.4, 'rgba(255,246,225,0)'], [0.55, 'rgba(60,14,90,.06)'], [1, 'rgba(60,14,90,.5)']] as const) light.addColorStop(k, color);
    c.fillStyle = light; c.fillRect(-76, -76, 152, 152);
    c.globalCompositeOperation = 'source-over';
  }, 76);
}

function paintBuddy(ctx: Ctx, id: string): void {
  const body = (color: string, belly: string) => {
    ellipse(ctx, 0, -26, 33, 29, edge(color)); ellipse(ctx, 0, -26, 30.5, 26.5, color); ellipse(ctx, 0, -20, 18, 17, belly);
  };
  const head = (color: string) => { ellipse(ctx, 0, -66, 31, 27, edge(color)); ellipse(ctx, 0, -66, 28.5, 24.5, color); };
  const feet = (color: string) => { for (const d of [-1, 1]) { ellipse(ctx, d * 17, -5, 11.5, 8, edge(color)); ellipse(ctx, d * 17, -5, 9, 5.8, color); } };
  const mouth = (my: number) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-3.5, my, 3.5, 0, Math.PI); ctx.arc(3.5, my, 3.5, 0, Math.PI); ctx.stroke();
  };
  switch (id) {
    case 'buddy_cat': {
      // The china one that beckons customers in, so that nobody takes it for one of the strays.
      const white = '#fffaf0', red = '#d93a55';
      body(white, '#fff'); feet(white);
      for (const [c, w] of [[INK, 17], [white, 12]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(26, -36); ctx.quadraticCurveTo(44, -48, 39, -84); ctx.stroke(); }
      ellipse(ctx, 38, -88, 11.5, 10, INK); ellipse(ctx, 38, -88, 9, 7.6, white); ellipse(ctx, 37, -87, 4, 3, PINK);
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(d * 27, -74); ctx.lineTo(d * 25, -102); ctx.lineTo(d * 6, -88); ctx.closePath();
        ctx.fillStyle = white; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(d * 23, -80); ctx.lineTo(d * 22.5, -94); ctx.lineTo(d * 12, -87); ctx.closePath(); ctx.fillStyle = red; ctx.fill();
      }
      head(white);
      ellipse(ctx, 0, -61, 3, 2.2, red);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 13, -66, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ellipse(ctx, d * 21, -58, 4, 2.8, '#ffb3c4'); }
      mouth(-57);
      box(ctx, { x: -21, y: -46, w: 42, h: 7 }, 3, red); ellipse(ctx, 0, -40, 5, 5, AMBER);
      // A gold coin to hold.
      ellipse(ctx, -3, -20, 14, 18, INK); ellipse(ctx, -3, -20, 11.5, 15.5, '#ffc93d'); box(ctx, { x: -5, y: -29, w: 4, h: 18 }, 2, '#a86a10');
      break;
    }
    case 'buddy_magpie': {
      // Side on, looking left, with the long tail that makes it a magpie.
      const black = '#2b2c4e', white = '#fdf8f2';
      const shape = (d: string, color: string) => { const p = new Path2D(d); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(p); ctx.fillStyle = color; ctx.fill(p); };
      ctx.translate(-9, 0);
      shape('M12-44L56-96Q64-99 64-90L32-26z', '#2f6f9c');
      ctx.strokeStyle = '#3fb0a4'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(31, -48); ctx.lineTo(58, -89); ctx.stroke();
      for (const x of [-9, 8]) { ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x, -4); ctx.moveTo(x - 9, -3); ctx.lineTo(x + 6, -3); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#6f7194'; ctx.stroke(); }
      shape('M-32-56C-36-26-18-12 2-13C24-14 38-28 36-42C28-58-4-76-32-56z', white);
      // The bib, and a folded wing with a white shoulder.
      shape('M-33-54C-31-42-19-37-7-43C0-54-3-66-10-72L-34-70z', black);
      shape('M-7-50C4-62 26-56 42-34C30-24 6-24-3-34C-8-40-9-45-7-50z', '#2f6f9c');
      ctx.fillStyle = white; ctx.fill(new Path2D('M-3-47C5-55 17-51 21-44C13-39 3-39-3-47z'));
      ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 2; ctx.stroke(new Path2D('M8-33Q22-30 36-34'));
      shape('M-40-84L-64-74L-39-69z', '#6f7194');
      ellipse(ctx, -23, -80, 24.5, 22.5, INK); ellipse(ctx, -23, -80, 22, 20, black); ellipse(ctx, -20, -92, 9, 4.5, 'rgba(120,170,255,.4)', 0.2);
      ellipse(ctx, -29, -82, 6.6, 7, white); ellipse(ctx, -30.5, -81.5, 4, 4.6, INK); ellipse(ctx, -32, -83.5, 1.5, 1.5, '#ffffff');
      break;
    }
    case 'plush_bear':
      body('#a9703f', '#e8c79a'); feet('#e8c79a');
      for (const d of [-1, 1]) { ellipse(ctx, d * 23, -86, 11.5, 11.5, INK); ellipse(ctx, d * 23, -86, 9, 9, '#a9703f'); ellipse(ctx, d * 23, -86, 5, 5, '#e8c79a'); }
      head('#a9703f'); ellipse(ctx, 0, -58, 12, 9, '#e8c79a'); ellipse(ctx, 0, -62, 4, 3, INK); eyes(ctx, -70, 12); mouth(-57);
      break;
    case 'plush_duck':
      body('#ffd84a', '#ffeb9c'); feet('#ff9838'); head('#ffd84a'); eyes(ctx, -71, 11);
      ellipse(ctx, 0, -60, 13, 6.5, INK); ellipse(ctx, 0, -60, 11, 4.8, '#ff9838');
      ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -89); ctx.quadraticCurveTo(3, -101, 11, -100); ctx.stroke();
      break;
    case 'plush_rabbit':
      for (const d of [-1, 1]) { ellipse(ctx, d * 13, -103, 10.5, 25, INK, d * 0.15); ellipse(ctx, d * 13, -103, 8, 22.5, '#f7eef8', d * 0.15); ellipse(ctx, d * 13, -101, 4, 16, '#ffb3d1', d * 0.15); }
      body('#f7eef8', '#ffffff'); feet('#ffb3d1'); head('#f7eef8'); eyes(ctx, -69, 12); ellipse(ctx, 0, -61, 3, 2.2, PINK); mouth(-59);
      for (const d of [-1, 1]) ellipse(ctx, d * 20, -59, 5, 3.5, '#ffc4dc');
      break;
    case 'plush_octopus':
      for (let i = 0; i < 5; i++) { const lx = (i - 2) * 17; ellipse(ctx, lx, -9, 12, 13, INK); ellipse(ctx, lx, -9, 9.5, 10.5, '#b06be0'); ellipse(ctx, lx, -4, 4, 4, '#e3c2ff'); }
      ellipse(ctx, 0, -48, 40, 37, INK); ellipse(ctx, 0, -48, 37.5, 34.5, '#b06be0'); ellipse(ctx, -14, -68, 9, 6, 'rgba(255,255,255,.35)', -0.5);
      eyes(ctx, -48, 14, 5); mouth(-36);
      for (const d of [-1, 1]) ellipse(ctx, d * 24, -38, 5.5, 3.8, '#ff9fd0');
      break;
    case 'plush_dog':
      box(ctx, { x: -4, y: -112, w: 8, h: 30 }, 3, '#f3d9a4', INK, 2);
      box(ctx, { x: -28, y: -92, w: 56, h: 90 }, 28, INK); box(ctx, { x: -25.5, y: -89.5, w: 51, h: 85 }, 25.5, '#d98a2b');
      ctx.strokeStyle = '#d92b2b'; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(i % 2 ? 15 : -15, -80 + i * 6); ctx.stroke();
      eyes(ctx, -40, 11, 4.5); mouth(-32);
      for (const d of [-1, 1]) ellipse(ctx, d * 18, -32, 4.5, 3, '#ff9f7a');
      break;
  }
}

