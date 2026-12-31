import type { Cutscene, Shot } from '../data/cutscenes';
import { customer } from '../data/customers';
import type { StoryId } from '../data/stories';
import { REVIEW, USUAL } from '../data/stories';
import { rowsOf } from '../render/bubble';
import { at, form, halo, oval, rod, rr } from '../render/art';
import { drawCustomer, drawDisguise, mouthAt } from '../render/customer';
import { recipeTicket } from '../logic/tickets';
import { chewing, drawHeld } from '../render/eating';
import { madeDog } from '../render/made';
import { COUNTER_Y } from '../render/scene';
import { AMBER, box, clamp, CREAM, DISPLAY, ellipse, H, INK, noise, PINK, TEAL, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawPicture } from '../render/icons';
import { drawKeepsake, drawNote } from '../render/keepsake';
import { drawHat } from '../render/room';
import { clue, demoTape, drawBand, fiveStars, nibSeal, offer, openLetter, petition, robbedJar, tipJar, tornOffer, tornPhoto, wholePhoto } from '../render/tales';
import { drawTape } from '../render/tapes';
import { drawGiver, drawScenery } from './givers';
import { openEnvelope } from './envelope';
import { drawNapkin } from '../stations/napkin';

/** Where the counter's edge is. */
const EDGE = 492;
const pleased = (mood: Shot['mood']): boolean => mood === 'happy' || mood === 'glad';
const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;
/** Past the end, and back. */
const spring = (k: number): number => { const c = clamp(k, 0, 1) - 1; return 1 + 2.7 * c ** 3 + 1.7 * c ** 2; };

/** Beams of light turning behind everything, in colours to go with how they feel. */
function behind(ctx: Ctx, { mood }: Shot, t: number): void {
  const [dark, light, beam] = mood === 'wow' ? ['#2a0f52', '#8a2f8f', '#ff4f9a'] : pleased(mood) ? ['#3a1550', '#b8486f', '#ffc24b'] : ['#0f0d38', '#33307e', '#2ee6d6'];
  const g = ctx.createRadialGradient(W / 2, 330, 40, W / 2, 330, 760);
  g.addColorStop(0, light); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 330); ctx.rotate(t * 0.12); ctx.globalAlpha = 0.16; ctx.fillStyle = beam;
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-120, -900); ctx.lineTo(120, -900); ctx.fill(); }
  ctx.restore();
  // The lights of the market, out of focus.
  for (let i = 0; i < 16; i++) {
    const r = 16 + noise(i) * 34;
    ctx.globalAlpha = 0.1 + noise(i + 60) * 0.14;
    ellipse(ctx, noise(i + 20) * W, 60 + noise(i + 40) * 420 + Math.sin(t * 0.8 + i) * 8, r, r, [PINK, TEAL, AMBER][i % 3]);
  }
  ctx.globalAlpha = 1;
}

/** Lines rushing in from the edges, as in a comic. */
function rush(ctx: Ctx, t: number, calm: boolean): void {
  const beat = calm ? 0 : Math.floor(t * 12) % 3;
  ctx.fillStyle = 'rgba(255,243,220,.5)';
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + noise(i + beat * 50) * 0.1;
    const from = 390 + noise(i * 3 + beat * 31) * 150;
    const wide = 0.008 + noise(i + 7) * 0.014;
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * from * 1.25, 330 + Math.sin(a) * from * 0.86);
    ctx.lineTo(W / 2 + Math.cos(a - wide) * 900, 330 + Math.sin(a - wide) * 900);
    ctx.lineTo(W / 2 + Math.cos(a + wide) * 900, 330 + Math.sin(a + wide) * 900);
    ctx.fill();
  }
}

/** Dae's beat box, about 34 across, standing on 0, 0. */
function beatBox(ctx: Ctx, beat: number): void {
  rod(ctx, 'M-9-19V-24H9V-19', '#8a93ad', 2.2, INK);
  form(ctx, rr(-17, -20, 34, 20, 3.5), PINK, { line: 1.4 });
  form(ctx, rr(-5.5, -17.5, 11, 6, 1.4), INK, { line: 0, shade: 0 });
  for (let i = 0; i < 4; i++) { const h = 1.4 + 3 * Math.abs(Math.sin(beat * 7 + i * 1.4)); ctx.fillStyle = TEAL; ctx.fillRect(-4.2 + i * 2.3, -12.4 - h, 1.5, h); }
  for (const x of [-10.5, 10.5]) { form(ctx, oval(x, -9, 5.4 + 0.5 * Math.abs(Math.sin(beat * 7))), '#2b2440', { line: 1 }); form(ctx, oval(x, -9, 2.4), AMBER, { line: 0.6 }); }
  for (const [x, c] of [[-2.8, AMBER], [0, CREAM], [2.8, TEAL]] as const) ellipse(ctx, x, -5.5, 1.1, 1.1, c);
}

const OPEN: Record<StoryId, (ctx: Ctx, k: number, t: number) => void> = {
  half: (ctx, k) => at(ctx, 2, -6, 0.9 + 0.12 * out(k), -0.05, () => tornPhoto(ctx)), street: (ctx, k) => at(ctx, 0, -6, 0.96, -0.03, () => offer(ctx, k)), letter: openLetter, band: demoTape, thief: robbedJar,
  shop: openEnvelope,
  // The lid flies off, and up it comes. Drawn like the parcel on the counter, 48 across.
  parcel(ctx, k, t) {
    const up = out((k - 0.3) / 0.7);
    const lid = out((k - 0.18) / 0.55);
    form(ctx, 'M-21-8L-15-18H15L21-8z', '#5a3417', { line: 1.2 });
    if (up > 0) { ctx.save(); ctx.globalAlpha = up; halo(ctx, 0, -16, 34, '255,214,120'); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(-40, -80, 80, 73); ctx.clip(); at(ctx, 0, 12 - up * 21, 0.92, Math.sin(t * 6) * 0.04, () => beatBox(ctx, t)); ctx.restore(); }
    form(ctx, rr(-21, -9, 42, 29, 2.5), '#c98d4f', { warm: true });
    form(ctx, 'M-5-8H5V20H-5z', '#2fc9bd', { line: 1.3 });
    form(ctx, rr(-18, -3, 24, 17, 2), CREAM, { line: 1.4, shade: 0.5 });
    rod(ctx, 'M-9 10C-6 11-6 8-4 6C-1 3-1-1-6-1C-11-1-12 3-11 5M-8 5C-8 2-4 2-5 5', '#c22a6b', 1.7);
    for (const x of [11, 16]) form(ctx, oval(x, 13, 1.6), '#5a3417', { line: 0, shade: 0 });
    at(ctx, lid * 25, -lid * 15 + (lid > 0.5 ? (lid - 0.5) * 6 : 0), 1, lid * 0.7, () => { form(ctx, 'M-21-8L-15-18H15L21-8z', '#e0b077', { warm: true }); form(ctx, 'M-4-18H4L5-8H-5z', '#2fc9bd', { line: 1.3 }); });
  },
  // Unfolds to one side.
  napkin(ctx, k) {
    const wide = 0.5 + 0.5 * out((k - 0.2) / 0.5);
    at(ctx, 0, 0, 0.1, -0.05, () => {
      ctx.shadowColor = 'rgba(8,4,30,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
      ctx.scale(wide, 1); box(ctx, { x: -270, y: -130, w: 540, h: 260 }, 10, '#fbf6ea'); ctx.shadowColor = 'transparent';
      ctx.save(); ctx.beginPath(); ctx.roundRect(-270, -130, 540, 260, 10); ctx.clip(); ctx.translate(-270, -130); drawNapkin(ctx, USUAL, 540, 260, true); ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-270, -130, 540, 260, 10); ctx.stroke();
    });
  },
  // The flap goes up, and out come the money and what it was for.
  bribe(ctx, k) {
    const flap = clamp((k - 0.15) / 0.3, 0, 1);
    const up = out((k - 0.35) / 0.65);
    form(ctx, rr(-23, -15, 46, 32, 3), '#7c1130');
    if (flap >= 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, -(flap - 0.5) * 2 || -0.01); form(ctx, 'M-23 0L0 17L23 0z', '#a81b45', { line: 1.6 }); });
    for (const [x, r] of [[-12, -0.24], [12, 0.24]] as const) at(ctx, x, 2 - up * 19, 1, r * up, () => { form(ctx, rr(-9, -9, 18, 26, 1), '#5fbf7a', { line: 1.2 }); text(ctx, '$', 0, -1, 11, '#1d5a35', { weight: 700 }); });
    at(ctx, 0, 6 - up * 25, 1, -0.05, () => { form(ctx, rr(-11, -12, 22, 30, 1.5), CREAM, { line: 1.3, shade: 0.4 }); drawPicture(ctx, 'crispy', 0, -1, 0.42); rod(ctx, 'M-6 9H6', '#c22a6b', 1.6); });
    form(ctx, 'M-23-13L0 4L23-13V14Q23 17 20 17H-20Q-23 17-23 14z', '#b3173f', { line: 1.6 });
    if (flap < 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, 1 - flap * 2 || 0.01); form(ctx, 'M-23 0L0 19L23 0z', '#d62a55', { line: 1.6 }); });
    form(ctx, oval(0, 6, 6.5), AMBER, { line: 1.3 }); text(ctx, 'R', 0, 6.8, 8.5, '#7c1130', { font: DISPLAY, weight: 400 });
  },
};

/** The same, close up, once more of it is known. The photo goes back together, and the offer is torn up. */
const LATER: Partial<Record<StoryId, (ctx: Ctx, k: number, mood: Shot['mood']) => void>> = {
  half: (ctx, k, mood) => at(ctx, 0, -6, 1.12, -0.02, () => wholePhoto(ctx, mood === 'glad' ? 9 * (1 - out((k - 0.35) / 0.4)) : 4 + 9 * (1 - out(k)))),
  street: (ctx, k) => at(ctx, 0, -6, 1, 0, () => tornOffer(ctx, k)),
};

/** The letter, filling the screen and written a word at a time. */
function letterPage(ctx: Ctx, t: number, calm: boolean, read: boolean): void {
  const k = calm || read ? 1 : spring(t / 0.45), blue = '#33479f';
  halo(ctx, W / 2, 330, 520, '255,214,150');
  at(ctx, W / 2, 332 + (1 - k) * 420, 0.88, -0.025 * k, () => {
    ctx.save(); ctx.shadowColor = 'rgba(8,4,30,.65)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 18; ctx.fillStyle = '#fbf0d6'; ctx.fill(new Path2D(rr(-330, -276, 660, 540, 5))); ctx.restore();
    ctx.save(); ctx.clip(new Path2D(rr(-330, -276, 660, 540, 5)));
    const g = ctx.createLinearGradient(-330, 0, 330, 0); g.addColorStop(0, '#f1deb4'); g.addColorStop(0.08, '#fdf5e0'); g.addColorStop(0.92, '#fbf0d6'); g.addColorStop(1, '#eed9ab'); ctx.fillStyle = g; ctx.fillRect(-330, -276, 660, 540);
    for (const [x, y, r] of [[-270, 200, 60], [286, -214, 74], [230, 236, 44]]) { ctx.strokeStyle = 'rgba(150,98,48,.2)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.9, 0, 0, 7); ctx.stroke(); }
    // It has been folded in three for a very long time.
    for (const y of [-98, 82]) { ctx.fillStyle = 'rgba(120,80,40,.16)'; ctx.fillRect(-330, y, 660, 2.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-330, y + 2.5, 660, 2); }
    ctx.restore();
    const words = calm || read ? 99 : Math.floor((t - 0.9) / 0.2);
    text(ctx, 'To the corn dog shop,', -262, -206, 33, blue, { font: DISPLAY, weight: 400, align: 'left' });
    fiveStars(ctx, 0, -134, 6.4);
    let n = 0;
    rowsOf(REVIEW, 3).forEach((row, i) => { const mine = row.split(' ').filter(() => n++ < words).join(' '); ctx.font = `400 56px ${DISPLAY}`; text(ctx, mine, -ctx.measureText(row).width / 2, -40 + i * 68, 56, INK, { font: DISPLAY, weight: 400, align: 'left' }); });
    if (n < words) { text(ctx, 'O.', 176, 196, 82, blue, { font: DISPLAY, weight: 400 }); nibSeal(ctx, 262, 196, 32); }
  });
}

/** What is on the counter in front of them. */
function onCounter(ctx: Ctx, id: StoryId, open: boolean, t: number, calm: boolean, signed = false): void {
  const x = W / 2;
  if (!open) {
    const shiver = id === 'parcel' && !calm && t % 1 < 0.45 ? Math.sin(t * 60) * 3 : 0;
    ellipse(ctx, x, EDGE + 58, 80, 12, 'rgba(20,6,16,.45)');
    drawKeepsake(ctx, id === 'street' ? 'offer' : id, x + shiver, EDGE + 2, 1.7);
  } else if (id === 'half' || id === 'street') {
    ellipse(ctx, x, EDGE + 58, 90, 12, 'rgba(20,6,16,.45)');
    at(ctx, x, EDGE + 2, 3.3, 0, () => (id === 'street' ? petition(ctx, signed) : wholePhoto(ctx, 4)));
  } else if (id === 'parcel') {
    const hop = calm ? 0 : Math.abs(Math.sin(t * 7)) * 6;
    ellipse(ctx, x, EDGE + 58, 90, 14, 'rgba(20,6,16,.45)');
    at(ctx, x, EDGE + 58 - hop, 4.8, 0, () => beatBox(ctx, calm ? 0.3 : t));
  } else at(ctx, x, EDGE - 2, id === 'napkin' ? 4 : 3.3, 0, () => OPEN[id](ctx, 1, 0));
}

/** Things floating up beside somebody who is pleased. `whose` is for wondering who something belongs to instead. */
function cheer(ctx: Ctx, id: Cutscene['prop'], t: number, calm: boolean, whose = false): void {
  for (let i = 0; i < 6; i++) {
    const k = calm ? 0.2 + i * 0.12 : (t * 0.42 + i / 6) % 1;
    const x = W / 2 + (i % 2 ? 1 : -1) * (270 + noise(i) * 130) + Math.sin(k * 6 + i) * 16;
    const y = 520 - k * 400;
    const a = Math.sin(k * Math.PI);
    ctx.save();
    if (whose) { ctx.globalAlpha = a; if (i % 2) drawHat(ctx, x, y, 1.9); else at(ctx, x, y, 1, Math.sin(k * 5 + i) * 0.2, () => { ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.font = `400 74px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('?', 0, 0); text(ctx, '?', 0, 0, 74, AMBER, { font: DISPLAY, weight: 400 }); }); }
    else if (id === 'parcel' || id === 'band' || id === 'tape') { ctx.translate(x, y); ctx.scale(3, 3); drawNote(ctx, 0, 0, a, i % 2 ? TEAL : PINK); } else { ctx.globalAlpha = a; drawPicture(ctx, id === 'bribe' ? 'coin' : id === 'shop' || id === 'letter' ? 'star' : 'heart', x, y, 1.3); }
    ctx.restore();
  }
}

/** A photo of the thief, filling the screen as it is held up. */
function closeUp(ctx: Ctx, n: number, t: number, still: boolean): void {
  const k = still ? 1 : spring(t / 0.36);
  halo(ctx, W / 2, 330, 460, '255,214,150');
  at(ctx, W / 2, 334 + (1 - k) * 300, 5.1, -0.035 * k, () => { ctx.shadowColor = 'rgba(8,4,30,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14; ctx.fillStyle = INK; ctx.fillRect(-53, -45, 106, 90); ctx.shadowColor = 'transparent'; ctx.translate(-48, -40); clue(ctx, n, true); });
}

/** Whoever brought the photo, thinking of who they are sure it was, caught with a hand in the jar. */
function theory(ctx: Ctx, who: string, suspect: string, t: number, calm: boolean, cat: boolean, blink: boolean, chew: number | null): void {
  const k = calm ? 1 : out((t - 0.12) / 0.4), them = customer(suspect).look, bob = calm ? 0 : Math.sin(t * 2.2) * 5;
  drawCustomer(ctx, customer(who).look, 222, EDGE + 4, 1.12, 'calm', blink, chew);
  counterTop(ctx);
  for (const [x, y, r, from] of [[384, 330, 13, 0], [430, 300, 22, 0.1]]) if (calm || t > from) { ellipse(ctx, x, y + bob, r + 5, r + 5, INK); ellipse(ctx, x, y + bob, r, r, '#fff6e2'); }
  if (k <= 0) return;
  at(ctx, 806, 312 + bob, k * 0.92, 0, () => {
    const puffs = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 278, Math.sin(a) * 176, 66 + noise(i + 3) * 20]; });
    const cloud = (grow: number) => { const p = new Path2D(); p.ellipse(0, 0, 286 + grow, 184 + grow, 0, 0, 7); for (const [x, y, r] of puffs) { p.moveTo(x + r + grow, y); p.arc(x, y, r + grow, 0, 7); } return p; };
    ctx.fillStyle = INK; ctx.fill(cloud(6)); ctx.fillStyle = '#fff6e2'; ctx.fill(cloud(0));
    const inside = cloud(-15);
    ctx.save(); ctx.clip(inside);
    const g = ctx.createRadialGradient(0, -20, 20, 0, -20, 380); g.addColorStop(0, '#d05a86'); g.addColorStop(0.55, '#7a2a63'); g.addColorStop(1, '#2c1140'); ctx.fillStyle = g; ctx.fillRect(-420, -300, 840, 600);
    const sway = calm ? 0 : Math.sin(t * 5) * 4;
    drawCustomer(ctx, them, sway - 20, 168, 1.3, 'happy'); drawDisguise(ctx, them, sway - 20, 168, 1.3, cat);
    ctx.fillStyle = '#4b1f35'; ctx.fillRect(-420, 162, 840, 200); ctx.fillStyle = '#8c4258'; ctx.fillRect(-420, 162, 840, 6);
    at(ctx, 156, 122, 3.4, calm ? 0.12 : 0.12 + Math.sin(t * 9) * 0.05, () => tipJar(ctx, 0.5));
    for (let i = 0; i < 5; i++) { const f = calm ? 0.3 + i * 0.12 : (t * 0.7 + i / 5) % 1; at(ctx, 146 - f * 130, 60 - Math.sin(f * Math.PI) * 74 + f * 70, 1, f * 6, () => { ctx.globalAlpha = Math.sin(f * Math.PI); drawPicture(ctx, 'coin', 0, 0, 0.9); }); }
    // It is only a guess.
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const [x, y, size, tilt] of [[-222, -40, 132, -0.2], [-150, -136, 78, 0.1], [206, -62, 104, 0.2]]) at(ctx, x, y + (calm ? 0 : Math.sin(t * 3 + x) * 6), 1, tilt, () => {
      ctx.font = `400 ${size}px ${DISPLAY}`; ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.strokeText('?', 0, 0); ctx.fillStyle = AMBER; ctx.fillText('?', 0, 0);
    });
    ctx.restore();
  });
}

/** Eating in secret. Then the office rings, and rings. */
function sneaking(ctx: Ctx, who: string, t: number, calm: boolean, blink: boolean, ringing: boolean): void {
  const them = customer(who), p = calm ? 0.3 : clamp(0.04 + (t + (ringing ? 3.8 : 0)) / 9.6, 0, 0.78), size = 1.5, x = 520;
  drawCustomer(ctx, them.look, x, EDGE + 4, size, 'happy', blink, calm ? 0.3 : chewing(p));
  ctx.save(); ctx.translate(0, EDGE - COUNTER_Y); drawHeld(ctx, them.look, madeDog(recipeTicket(who)), x, size, p, 0, calm); ctx.restore();
  counterTop(ctx);
  if (!ringing) return;
  const rings = calm || t % 1.3 < 0.8, shake = rings && !calm ? Math.sin(t * 80) * 4 : 0;
  ellipse(ctx, 900, EDGE + 62, 96, 13, 'rgba(20,6,16,.45)');
  at(ctx, 900 + shake, EDGE - 58, 1, 0.08 + shake * 0.006, () => {
    form(ctx, rr(-74, -122, 148, 244, 22), '#1f2340', { line: 5 });
    const g = ctx.createLinearGradient(0, -106, 0, 106); g.addColorStop(0, '#3e6fd8'); g.addColorStop(1, '#23347e'); ctx.fillStyle = g; ctx.fill(new Path2D(rr(-60, -106, 120, 212, 12)));
    text(ctx, 'OFFICE', 0, -62, 30, CREAM, { font: DISPLAY, weight: 400 });
    ellipse(ctx, 0, 6, 36, 36, '#45c97a'); at(ctx, 0, 6, 1, -0.6, () => rod(ctx, 'M-16-4Q0 12 16-4', CREAM, 10));
    ellipse(ctx, 0, 78, 14, 14, '#e8455f');
  });
  if (rings) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const d = 106 + i * 26; rod(ctx, `M${900 + s * d} ${EDGE - 104 - i * 12}Q${900 + s * (d + 20)} ${EDGE - 58} ${900 + s * d} ${EDGE - 12 + i * 12}`, AMBER, 8, INK); }
}

function counterTop(ctx: Ctx): void {
  const g = ctx.createLinearGradient(0, EDGE, 0, H); g.addColorStop(0, '#8a4a2c'); g.addColorStop(1, '#3c1a20');
  ctx.fillStyle = g; ctx.fillRect(-60, EDGE, W + 120, H); ctx.fillStyle = '#c9794a'; ctx.fillRect(-60, EDGE, W + 120, 7);
}

/** Draws one shot of a cutscene, `t` seconds in. */
export function drawShot(ctx: Ctx, { who, beside, prop, tape, photo, suspect }: Cutscene, shot: Shot, t: number, calm: boolean): void {
  const look = who ? customer(who).look : null;
  const { view, mood, say = '' } = shot;
  if (!tape || !drawScenery(ctx, tape, calm ? 0.6 : t)) behind(ctx, shot, calm ? 0 : t);
  ctx.save();
  // Every shot creeps in a little, and starts with a jolt when it is a surprise.
  const creep = calm ? 1 : 1 + Math.min(t, 4) * 0.014;
  const jolt = calm || mood !== 'wow' ? 0 : Math.max(0, 0.4 - t) * 34 * Math.sin(t * 70);
  ctx.translate(W / 2 + jolt, 340); ctx.scale(creep, creep); ctx.translate(-W / 2, -340);
  const speaks = !calm && say && t > 0.3 && t < 0.3 + say.length * (pleased(mood) ? 0.022 : 0.04);
  const chew = speaks ? 0.1 + 0.4 * Math.abs(Math.sin(t * 10)) : null;
  const blink = !calm && mood !== 'wow' && t % 2.6 > 1.2 && t % 2.6 < 1.32;
  if (tape && look) {
    const still = calm ? 0.6 : t;
    if (view === 'face') drawGiver(ctx, tape, look, mood, t, { calm, close: true, y: 420, pop: calm ? 1 : 0.86 + 0.14 * spring(t / 0.28), blink, chew });
    else if (view === 'tape') {
      halo(ctx, W / 2, 340, 460, '255,232,190');
      if (!calm) cheer(ctx, prop, t, calm);
      at(ctx, W / 2, 350 + (calm ? 0 : Math.sin(t * 2.6) * 6), 12.5 * (calm ? 1 : spring(t / 0.35)), calm ? 0 : Math.sin(t * 1.7) * 0.03, () => drawTape(ctx, tape, still));
    } else {
      drawGiver(ctx, tape, look, mood, t, { calm, close: false, y: EDGE + 4, blink, chew });
      counterTop(ctx);
      // It comes across to our side of the counter, and stops with a little turn.
      const k = calm ? 1 : out((t - 0.5) / 0.75);
      if (calm || t > 0.35) {
        if (k > 0.02 && k < 0.98) { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffe9c2'; for (const dx of [-44, 0, 44]) ctx.fillRect(W / 2 + dx - 3, EDGE - 6, 6, 26 + k * 40); ctx.globalAlpha = 1; }
        ellipse(ctx, W / 2, EDGE + 26 + k * 46, 40 + k * 66, 7 + k * 7, 'rgba(20,6,16,.45)');
        at(ctx, W / 2, EDGE - 6 + k * 22, 1.7 + k * 2.1, (1 - k) * -0.5 + (calm ? 0 : Math.sin(Math.max(0, t - 1.25) * 16) * 0.04 * Math.exp(-Math.max(0, t - 1.25) * 5)), () => drawTape(ctx, tape, 0));
      }
    }
  } else if (view === 'stage') drawBand(ctx, who!, t, calm, EDGE);
  else if (view === 'read') letterPage(ctx, t, calm, !!shot.open);
  else if (view === 'prop' && photo !== undefined) closeUp(ctx, photo, t, calm || !!shot.on);
  else if (view === 'sneak') sneaking(ctx, who!, t, calm, blink, !!shot.on);
  else if (view === 'suspect') theory(ctx, who!, suspect!, t, calm, photo === 2, blink, chew);
  else if (view === 'prop' && prop !== 'tape') {
    // It may be half open already.
    const k = calm ? 1 : (shot.on ? 0.36 : 0) + t / 1.05;
    const pop = calm ? 1 : spring(t / 0.3);
    halo(ctx, W / 2, 350, 420, '255,214,150');
    at(ctx, W / 2, prop === 'napkin' ? 340 : 410, 9.4 * pop, 0, () => (shot.open && LATER[prop] ? LATER[prop](ctx, k, mood) : OPEN[prop](ctx, k, t)));
  } else if (!look) { /* Nobody to show. */ } else if (view === 'two' && beside) {
    const hers = shot.by === customer(beside).name, glad = pleased(mood);
    if (glad) cheer(ctx, 'half', t, calm);
    // Whoever isn't talking listens, and blinks at another time.
    const listens = !calm && t % 3.1 > 2 && t % 3.1 < 2.12;
    drawCustomer(ctx, customer(beside).look, W / 2 - 178, EDGE + 4, 1.44, mood, hers ? blink : listens, hers ? chew : null);
    drawCustomer(ctx, look, W / 2 + 178, EDGE + 4, 1.44, mood, hers ? listens : blink, hers ? null : chew);
    counterTop(ctx);
    if (prop === 'half') { ellipse(ctx, W / 2, EDGE + 54, 88, 12, 'rgba(20,6,16,.45)'); at(ctx, W / 2, EDGE + 2, 3, 0, () => wholePhoto(ctx, glad ? 0 : 4)); }
  } else if (view === 'face') {
    const s = 3 / look.size * (calm ? 1 : 0.86 + 0.14 * spring(t / 0.28));
    // Nothing rushes at somebody who has gone quiet.
    if (mood !== 'sad') rush(ctx, t, calm);
    drawCustomer(ctx, look, W / 2 + 16 * s, 420 - mouthAt(look).y * s, s, mood, blink, chew);
  } else {
    const hop = calm || !pleased(mood) ? 0 : Math.abs(Math.sin(t * 5.5)) * 9 * Math.max(0, 1 - t / 1.6);
    if (pleased(mood)) cheer(ctx, prop, t, calm, prop === 'napkin' && who === 'omar');
    drawCustomer(ctx, look, W / 2, EDGE + 4 - hop, 1.4, mood, blink, chew);
    counterTop(ctx);
    if (photo !== undefined) { ellipse(ctx, W / 2, EDGE + 74, 104, 12, 'rgba(20,6,16,.45)'); at(ctx, W / 2, EDGE + 14, 1.5, -0.06, () => { ctx.translate(-48, -40); clue(ctx, photo, true); }); }
    else if (prop !== 'tape') onCounter(ctx, prop, !!shot.open || (prop === 'letter' && who === 'critic'), t, calm, shot.signed);
  }
  ctx.restore();
}
