import { item } from '../data/ingredients';
import { at, oval, rod, rr, stamp } from './art';
import { mix, noise } from './draw';
import type { Ctx, Rect } from './draw';
import { drawBit } from './dog';
import { solid } from './solid';

/** A flat steel tray spread with batter, coating or dusting, for rolling the dog in. */
export function drawPan(ctx: Ctx, r: Rect, id: string): void {
  stamp(ctx, `pan:${id}:${Math.round(r.w)}x${Math.round(r.h)}`, r.x + r.w / 2, r.y + r.h / 2, 1, (c) => paintPan(c, id, r.w, r.h), Math.ceil(r.w / 2) + 18, { tall: Math.ceil(r.h / 2) + 22, glow: false, most: 2 });
}

function paintPan(ctx: Ctx, id: string, w: number, h: number): void {
  const { color, category } = item(id);
  const wet = category === 'batter';
  const left = -w / 2, top = -h / 2;
  ctx.save();
  const k = ctx.getTransform().a;
  ctx.shadowColor = 'rgba(16,14,40,.6)'; ctx.shadowBlur = 12 * k; ctx.shadowOffsetY = 8 * k; ctx.shadowOffsetX = 3 * k;
  ctx.fillStyle = '#c3cae4'; ctx.fill(rr(left, top, w, h, 26));
  ctx.restore();
  solid(ctx, rr(left, top, w, h, 26), '#c6cde2', {
    round: 6, gloss: 0.7, tight: 14, line: 2, ink: '#2a2850', dusk: '#1c1c46',
    inside: (c) => { const g = c.createLinearGradient(left, top, -left, -top); for (const [p, q] of [[0, 'rgba(255,255,255,.5)'], [0.3, 'rgba(90,98,150,.25)'], [0.5, 'rgba(255,255,255,.35)'], [0.75, 'rgba(70,78,130,.3)'], [1, 'rgba(255,255,255,.3)']] as const) g.addColorStop(p, q); c.fillStyle = g; c.fillRect(left, top, w, h); },
  });
  // The bed is soft or covered up, so it is painted small and stretched. That keeps it quick.
  const soft = (draw: (c: Ctx) => void) => stamp(ctx, `bed:${id}:${Math.round(w)}`, 0, 0, 1, draw, Math.ceil(w / 2), { tall: Math.ceil(h / 2), glow: false, most: 1 });
  const bed = rr(left + 11, top + 11, w - 22, h - 22, 17);
  const spot = (i: number): [number, number] => [left + 11 + noise(i) * (w - 22), top + 11 + noise(i + 2) * (h - 22)];
  if (wet) {
    const pale = color === item('classic').color;
    const deep = pale ? '#a8662a' : mix(color, '#1a0a2a', 0.7);
    // Slow folds, where it was poured and has nearly settled.
    const folds = (c: Ctx, tone: string, width: number, dy = 0) => { for (let i = 0; i < 9; i++) { const [x, y] = spot(i * 5); const l = 60 + noise(i + 60) * 90; rod(c, `M${x - l / 2} ${y + dy}q${l * 0.25} ${-7 - noise(i) * 7} ${l / 2} 0t${l / 2} 0`, tone, width); } };
    soft((b) => solid(b, bed, color, {
      round: 9, tall: 0.4, bump: 0.55, grain: 0.022, tone: 0.1, gloss: 0.5, tight: 40, line: 0, dusk: deep, depth: 1.5,
      inside: (c) => { // Light shows much more on something as dark as squid ink.
        const k = id === 'squid_ink' ? 0.3 : 1; folds(c, mix(color, '#ffffff', 0.12 * k), 16, -4); folds(c, mix(color, '#ffffff', 0.26 * k), 7, -3); folds(c, mix(color, deep, 0.08), 5, 3); },
      carve: (c) => { folds(c, 'rgba(255,255,255,.14)', 9, 2.5); folds(c, 'rgba(255,255,255,.12)', 4, 2.5); },
    }));
    for (let i = 0; i < 7; i++) { const [x, y] = spot(i * 11 + 3); const s = 1.2 + noise(i) * 1.6; ctx.fillStyle = mix(color, deep, 0.16); ctx.fill(oval(x, y + 0.6, s, s * 0.85)); ctx.fillStyle = mix(color, '#ffffff', 0.3); ctx.fill(oval(x - s * 0.15, y - 0.2, s * 0.72, s * 0.55)); }
  } else {
    const powder = category === 'dusting' || id === 'spicy_chips';
    const base = mix(color, '#9a5a22', powder ? 0.12 : 0.5);
    soft((b) => solid(b, bed, base, { round: 7, tall: 0.5, bump: powder ? 2.4 : 0.8, grain: powder ? 0.11 : 0.09, tone: 0.24, gloss: 0.05, line: 0, dusk: id === 'sugar' ? '#5a5a96' : '#6a2c14' }));
    ctx.save(); ctx.clip(bed);
    // Coatings are packed in, piece over piece.
    const count = powder ? (category === 'coating' ? 1500 : 900) : { panko: 1500, ramen: 620, cornflakes: 520, potato: 420 }[id] ?? 600;
    for (let i = 0; i < count; i++) {
      const [x, y] = spot(i * 7);
      const turn = noise(i * 7 + 4) * 6;
      ctx.save(); ctx.globalAlpha = 0.34; at(ctx, x + 1, y + 2, 1, turn, () => drawBit(ctx, id, i * 19, '#3a1424')); ctx.restore();
      at(ctx, x, y, 1, turn, () => drawBit(ctx, id, i * 19));
      // Light catches the top of each piece.
      if (!powder) { ctx.save(); ctx.globalAlpha = 0.3; at(ctx, x - 0.8, y - 1.2, 0.55, turn, () => drawBit(ctx, id, i * 19, '#ffffff')); ctx.restore(); }
    }
    // A shade darker than what ends up on the dog, so that it stands out.
    if (category === 'coating') { ctx.fillStyle = 'rgba(84,34,20,.27)'; ctx.fill(bed); }
    ctx.restore();
  }
  // The near wall of the tray shades the top edge.
  ctx.save(); ctx.clip(bed);
  const shade = ctx.createLinearGradient(0, top + 11, 0, top + 32);
  shade.addColorStop(0, 'rgba(20,15,46,.42)'); shade.addColorStop(1, 'rgba(20,15,46,0)');
  ctx.fillStyle = shade; ctx.fillRect(left, top, w, 34);
  ctx.restore();
  ctx.strokeStyle = '#2a2850'; ctx.lineWidth = 1.8; ctx.stroke(bed);
}

/** The wooden cutting board. */
export function drawBoard(ctx: Ctx, r: Rect): void {
  const { w, h } = r;
  stamp(ctx, `board:${Math.round(w)}x${Math.round(h)}`, r.x + w / 2, r.y + h / 2, 1, (c) => {
    const left = -w / 2, top = -h / 2;
    const k = c.getTransform().a;
    const edges = rr(left, top, w, h, 22);
    c.save(); c.shadowColor = 'rgba(20,18,45,.6)'; c.shadowBlur = 12 * k; c.shadowOffsetY = 8 * k; c.shadowOffsetX = 3 * k; c.fillStyle = '#a06a34'; c.fill(edges); c.restore();
    // Three planks glued together, each with its own grain.
    const plank = h / 3;
    const grain = (g: Ctx, tone: (n: number) => string, width: number, every: number) => {
      for (let i = 0; i * every < h; i++) { const y = top + i * every + noise(i + 5) * 3; const n = noise(i * 7 + 1); const bend = (noise(Math.floor(i * every / plank) + 40) - 0.5) * 16; rod(g, `M${left} ${y}C${left + w * 0.3} ${y + bend} ${left + w * 0.6} ${y - bend * 0.7} ${-left} ${y + n * 4 - 2}`, tone(n), width * (0.5 + n)); }
    };
    const cuts = (g: Ctx, tone: string, width: number) => { for (let i = 0; i < 15; i++) { const x = (noise(i * 3 + 70) - 0.5) * w * 0.8, y = (noise(i * 3 + 71) - 0.5) * h * 0.76, l = 14 + noise(i + 90) * 40, a = noise(i + 33) * 1.2 - 0.6; rod(g, `M${x} ${y}l${Math.cos(a) * l} ${Math.sin(a) * l}`, tone, width); } };
    solid(c, edges, '#eec88e', {
      round: 7, tall: 0.8, bump: 0.12, grain: 0.05, tone: 0.1, gloss: 0.16, tight: 8, line: 2, ink: '#7c4a22', dusk: '#7a3a1c', depth: 0.7,
      inside: (g) => {
        ['rgba(214,150,84,.2)', 'rgba(255,240,206,.22)', 'rgba(206,140,76,.14)'].forEach((f, i) => { g.fillStyle = f; g.fillRect(left, top + i * plank, w, plank); });
        grain(g, (n) => (n > 0.5 ? 'rgba(164,98,42,.24)' : 'rgba(255,238,200,.34)'), 1.5, 4.4);
        for (const [x, y] of [[left + w * 0.86, top + plank * 0.45], [left + w * 0.1, top + plank * 2.5]]) for (let i = 4; i > 0; i--) { g.fillStyle = i % 2 ? 'rgba(128,70,28,.26)' : 'rgba(214,156,96,.5)'; g.fill(oval(x, y, i * 4.4, i * 1.9)); }
        cuts(g, 'rgba(128,74,32,.3)', 0.9);
      },
      carve: (g) => { for (const i of [1, 2]) rod(g, `M${left} ${top + i * plank}H${-left}`, 'rgba(255,255,255,.8)', 1.4); cuts(g, '#ffffff', 1); },
    });
  }, Math.ceil(w / 2) + 18, { tall: Math.ceil(h / 2) + 22, glow: false, most: 2 });
}
