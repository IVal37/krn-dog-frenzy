import type { Moment } from '../data/cutscenes';
import { at, rr } from '../render/art';
import { clamp, DISPLAY, ellipse, H, noise, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { across, down, mass } from '../render/paint';
import { marketStreet, STALL_EDGES } from '../render/room';
import { once, out } from './home';

/** The street, as Mr. Goh sees it: the lights going out one after another and what he would put there instead. */

/** The market fills the picture, with its feet on this line. */
const ZOOM = 1.62, LEFT = 513, TOP = 50;
const GROUND = 641;
/** Which stall goes dark first, and so on. */
const ORDER = [2, 0, 4, 1, 3];

const view = (scale: number, open: boolean): HTMLCanvasElement => once(`street${open}`, Math.min(2.2, scale * ZOOM), (d, k) => d.drawImage(marketStreet(k, open), 0, 0, W, H));

/** `lit` says how much of the light of each stall there is. */
function street(ctx: Ctx, scale: number, lit: (i: number) => number): void {
  let dark = 0;
  at(ctx, W / 2, 0, ZOOM, 0, () => {
    ctx.translate(-LEFT, -TOP);
    ctx.drawImage(view(scale, false), 0, 0, W, H);
    STALL_EDGES.slice(1).forEach((right, i) => {
      const a = lit(i), left = STALL_EDGES[i];
      dark += (1 - a) / 5;
      if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(left, 240, right - left, 250); ctx.clip(); ctx.drawImage(view(scale, true), 0, 0, W, H); ctx.restore();
    });
  });
  if (dark > 0) { ctx.fillStyle = `rgba(14,14,48,${dark * 0.42})`; ctx.fillRect(-40, -40, W + 80, H + 80); }
  ctx.fillStyle = down(ctx, GROUND + 50, H, '#2c2650', '#171233'); ctx.fillRect(-40, GROUND + 50, W + 80, H);
}

/** Goes from on to off, stuttering on the way. */
const flicker = (t: number): number => (t < 0 ? 1 : t > 0.42 ? 0 : t % 0.14 < 0.07 ? 0.25 : 0.9);

/** Forty floors, and a hall at the bottom that is as wide as the street. */
const tower = (scale: number): HTMLCanvasElement => once('tower', scale, (d) => {
  const pane = (x: number, y: number, w: number, h: number, n: number) => { d.fillStyle = n > 0.5 ? '#d3e6ff' : n > 0.2 ? '#9db4dc' : '#5e6c96'; d.fillRect(x, y, w, h); };
  mass(d, rr(392, -30, 496, 400, 0), '#6a7599', 2, () => { d.fillStyle = across(d, 392, 888, 'rgba(190,206,240,.4)', 'rgba(20,24,60,.4)'); d.fillRect(392, -30, 496, 400); });
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) pane(412 + x * 42, -18 + y * 29, 30, 18, noise(x * 7 + y * 13 + 3));
  mass(d, rr(70, 322, 1140, GROUND - 322, 0), '#666f94', 2, () => { d.fillStyle = across(d, 70, 1210, 'rgba(190,206,240,.32)', 'rgba(20,24,60,.42)'); d.fillRect(70, 322, 1140, GROUND - 322); });
  mass(d, rr(56, 306, 1168, 24, 2), '#a3aecb', 1.6);
  for (let r = 0; r < 2; r++) for (let x = 0; x < 22; x++) if (r || x < 6 || x > 15) pane(94 + x * 50, 350 + r * 96, 36, 66, noise(x * 5 + r * 17 + 40));
  mass(d, rr(566, 548, 148, GROUND - 548, 0), '#2a3052', 1.6); pane(578, 560, 58, 81, 0.3); pane(644, 560, 58, 81, 0.3);
  mass(d, rr(418, 344, 444, 80, 4), '#1b2040', 1.8);
  d.save(); d.shadowColor = '#bcd4ff'; d.shadowBlur = 20; text(d, 'GOH TOWER', 640, 386, 58, '#f2f7ff', { font: DISPLAY, weight: 400 }); d.restore();
});

/** It comes up out of the ground, and the street goes under it. */
function rising(ctx: Ctx, t: number, scale: number): void {
  const k = out((t - 0.35) / 1.9), shake = k > 0 && k < 0.97 ? Math.sin(t * 74) * 3.5 : 0;
  ctx.translate(shake, 0);
  street(ctx, scale, () => 0);
  ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, W + 120, GROUND + 60); ctx.clip();
  ctx.fillStyle = `rgba(30,36,70,${0.5 * k})`; ctx.fillRect(-60, -60, W + 120, H);
  ctx.drawImage(tower(scale), 0, (1 - k) * 690, W, H);
  ctx.restore();
  // Dust along the ground, which settles.
  for (let i = 0; i < 26; i++) {
    const age = (t * 0.8 + noise(i)) % 1, a = Math.sin(age * Math.PI) * clamp((t - 0.3) / 0.4, 0, 1) * (1 - clamp((t - 2) / 1.2, 0, 1) * 0.75);
    ctx.globalAlpha = a * 0.62; ellipse(ctx, 40 + noise(i + 30) * 1200, GROUND + 6 - age * 74, 60 + age * 74, 30 + age * 34, i % 3 ? '#9a93b4' : '#c2bad2');
  }
  ctx.globalAlpha = 1;
}

/** Whether there is a picture of the street for a moment. */
export const ofStreet = (moment: Moment): boolean => moment === 'fading' || moment === 'tower';
export function drawStreet(ctx: Ctx, moment: Moment, t: number, scale: number): void {
  if (moment === 'tower') { rising(ctx, t, scale); return; }
  street(ctx, scale, (i) => flicker(t - 0.7 - ORDER.indexOf(i) * 0.55));
}
