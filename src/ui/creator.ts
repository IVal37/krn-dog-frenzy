import { BEARDS, BROWS, BUILDS, EYES, FACES, garment, HAIRS, MARKS, MOUTHS, NOSES, SKINS, SLOTS, STYLES } from '../data/closet';
import type { MouthId, SlotId } from '../data/closet';
import { anybody, lookOf, wardrobe } from '../logic/me';
import type { Me } from '../logic/me';
import { at, halo, rod, rr } from '../render/art';
import { drawCustomer } from '../render/customer';
import type { Mood } from '../render/customer';
import { AMBER, ellipse, INK, noise, PINK, TEAL } from '../render/draw';
import type { Ctx } from '../render/draw';
import { down, mass, shadow } from '../render/paint';
import { symbol } from '../render/icons';
import { h } from './h';

/** What a small picture of an option shows, in the units that people are drawn in. */
type Crop = [x: number, y: number, size: number];
const HEAD: Crop = [2, -182, 214], CLOSE: Crop = [-10, -168, 112], CHEST: Crop = [0, -72, 176], WHOLE: Crop = [0, -124, 268];
const SIZE = 112, PLATE = ['#3a3480', '#262058'];

interface Option { name: string; on: boolean; pick(): void; me: Me; crop: Crop }
interface Row { name: string; colors?: { color: string; edge?: string; name: string; on(): boolean; pick(): void }[]; options?: () => Option[] }

const M = { x: 56, y: 40, w: 400, h: 500 };
/** The old mirror at home: gold, with a bulb all the way round, and the market in it. */
function paintMirror(ctx: Ctx, behind: boolean): void {
  if (behind) {
    ctx.fillStyle = down(ctx, M.y, M.y + M.h, '#2b1a5e', '#7a3a86', '#e07a72'); ctx.fillRect(M.x, M.y, M.w, M.h);
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.14 + noise(i + 60) * 0.2; const r = 12 + noise(i) * 30; ellipse(ctx, M.x + noise(i + 20) * M.w, M.y + noise(i + 40) * M.h, r, r, [PINK, TEAL, AMBER][i % 3]); }
    ctx.globalAlpha = 1; halo(ctx, 256, 260, 260, '255,214,170');
    return;
  }
  ctx.save(); ctx.beginPath(); ctx.rect(M.x, M.y, M.w, M.h); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill(new Path2D(`M${M.x + 230} ${M.y}h70L${M.x + 60} ${M.y + M.h}h-70zM${M.x + 330} ${M.y}h24L${M.x + 120} ${M.y + M.h}h-24z`)); ctx.restore();
  const frame = rr(M.x - 26, M.y - 26, M.w + 52, M.h + 52, 34); frame.addPath(rr(M.x, M.y, M.w, M.h, 14));
  ctx.save(); ctx.clip(frame, 'evenodd'); mass(ctx, rr(M.x - 26, M.y - 26, M.w + 52, M.h + 52, 34), '#c98a3c', 1.6); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(rr(M.x - 26, M.y - 26, M.w + 52, M.h + 52, 34)); ctx.stroke(rr(M.x, M.y, M.w, M.h, 14));
  const bulbs: [number, number][] = [];
  for (let i = 0; i < 6; i++) bulbs.push([M.x + 10 + i * 76, M.y - 13]);
  for (let i = 0; i < 7; i++) for (const x of [M.x - 13, M.x + M.w + 13]) bulbs.push([x, M.y + 36 + i * 72]);
  for (const [x, y] of bulbs) { halo(ctx, x, y, 34, '255,214,140'); ellipse(ctx, x, y, 9, 9, '#7a4a1c'); ellipse(ctx, x, y, 7.4, 7.4, '#fff3cf'); ellipse(ctx, x - 2, y - 2, 2.6, 2.6, '#ffffff'); }
  // The shelf under it, with a comb and the old keys' hook still empty.
  shadow(ctx, 256, 622, 230, 12, 0.5); mass(ctx, rr(14, 570, 484, 34, 8), '#8a4a34', 1.6); mass(ctx, rr(34, 604, 444, 16, 4), '#6a3626', 1);
  at(ctx, 120, 560, 1, -0.06, () => { mass(ctx, rr(-44, -8, 88, 12, 5), PINK, 1); for (let i = 0; i < 12; i++) rod(ctx, `M${-38 + i * 7} 4V14`, PINK, 3.4); });
  mass(ctx, rr(376, 520, 34, 50, 8), TEAL, 1.2); mass(ctx, rr(384, 504, 18, 18, 4), '#fff3dc', 1);
}

/** Makes whoever runs the stall. `back` is left out when there is nowhere to go back to. Nothing is kept until `done`. */
export function creatorScreen(start: Me, closet: readonly string[], calm: boolean, on: { pick(): void; done(me: Me): void; back?: () => void }): HTMLElement {
  let me = structuredClone(start);
  let tab = 0, slot: SlotId = 'top';
  let look = lookOf(me), mood: Mood = 'calm', since = -9;

  // Whoever is in the mirror. They like whatever they are given.
  const canvas = h('canvas', { width: 1024, height: 1260, role: 'img', 'aria-label': 'You, in the mirror' });
  const ctx = canvas.getContext('2d')!;
  const layer = (behind: boolean) => { const c = h('canvas', { width: 1024, height: 1260 }), d = c.getContext('2d')!; d.scale(2, 2); paintMirror(d, behind); return c; };
  const back = layer(true), front = layer(false);
  const started = performance.now();
  const frame = (now: number) => {
    if (!canvas.isConnected && now - started > 600) return;
    const t = now / 1000, k = t - since;
    mood = k < 0.9 ? 'glad' : 'calm';
    const hop = calm || k > 0.45 ? 0 : Math.sin((k / 0.45) * Math.PI) * 14;
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 512, 630); ctx.drawImage(back, 0, 0, 512, 630);
    ctx.save(); ctx.beginPath(); ctx.rect(M.x, M.y, M.w, M.h); ctx.clip();
    drawCustomer(ctx, look, 256, M.y + M.h + 8 - hop + (calm ? 0 : Math.sin(t * 1.8) * 2), 1.52, mood, !calm && t % 3.4 > 3.26);
    ctx.restore(); ctx.drawImage(front, 0, 0, 512, 630);
    requestAnimationFrame(frame);
  };

  // Small pictures are painted a few at a time, the first ones first.
  let queue: (() => void)[] = [], painting = false;
  const work = () => { const until = performance.now() + 9; while (queue.length && performance.now() < until) queue.shift()!(); if (queue.length) requestAnimationFrame(work); else painting = false; };
  const small = (c: HTMLCanvasElement, who: Me, [x, y, size]: Crop) => queue.push(() => {
    const d = c.getContext('2d')!, s = c.width / size;
    d.setTransform(1, 0, 0, 1, 0, 0); d.fillStyle = down(d, 0, c.height, ...PLATE); d.fillRect(0, 0, c.width, c.height);
    drawCustomer(d, lookOf(who), c.width / 2 - x * s, c.height / 2 - y * s, s, 'calm');
  });

  const set = (change: Partial<Me>) => { me = { ...me, ...change }; look = lookOf(me); since = performance.now() / 1000; on.pick(); refresh(); };
  const wear = (id: SlotId, on: Me['wears'][SlotId]) => { const wears = { ...me.wears }; if (on) wears[id] = on; else delete wears[id]; return { wears }; };
  /** Without a hat, so that all the hair can be seen. */
  const bare = (): Me => ({ ...me, ...wear('hat', undefined) });
  /** Nothing in the way of the face. */
  const plain = (): Me => ({ ...bare(), ...{ wears: { top: me.wears.top } }, style: 'bald' });
  const each = <K extends keyof Me>(key: K, all: readonly Me[K][], name: string, crop: Crop, from: () => Me = () => me) => (): Option[] =>
    all.map((v) => ({ name: `${name}: ${String(v).replace('shortcurls', 'short curls')}`, on: me[key] === v, pick: () => set({ [key]: v } as Partial<Me>), me: { ...from(), [key]: v }, crop }));
  const swatches = (key: 'skin' | 'hair', all: string[], name: string): Row => ({ name, colors: all.map((color, i) => ({ color, name: `${name} ${i + 1}`, on: () => me[key] === color, pick: () => set({ [key]: color }) })) });

  const TABS: { name: string; rows(): Row[] }[] = [
    { name: 'Body', rows: () => [swatches('skin', SKINS, 'Skin'), { name: 'Face', options: each('face', FACES, 'Face', HEAD, bare) }, { name: 'Build', options: each('build', BUILDS, 'Build', WHOLE) },
      { name: 'Marks', options: () => MARKS.map((m) => { const has = me.marks.includes(m), marks = has ? me.marks.filter((x) => x !== m) : [...me.marks, m]; return { name: m, on: has, pick: () => set({ marks }), me: { ...plain(), marks: [m] }, crop: CLOSE }; }) }] },
    { name: 'Face', rows: () => [{ name: 'Eyes', options: each('eyes', EYES, 'Eyes', CLOSE, plain) }, { name: 'Brows', options: each('brows', BROWS, 'Brows', CLOSE, plain) }, { name: 'Nose', options: each('nose', NOSES, 'Nose', CLOSE, plain) }, { name: 'Mouth', options: each('mouth', Object.keys(MOUTHS) as MouthId[], 'Mouth', CLOSE, plain) }] },
    { name: 'Hair', rows: () => [swatches('hair', HAIRS, 'Hair color'), { name: 'Hair', options: each('style', STYLES, 'Hair', HEAD, bare) }, { name: 'Beard', options: each('beard', BEARDS, 'Beard', HEAD, bare) }] },
    { name: 'Clothes', rows: () => {
      const { must } = SLOTS.find((s) => s.id === slot)!, crop = slot === 'top' ? CHEST : slot === 'neck' ? WHOLE : HEAD;
      const now = me.wears[slot], colors = now && garment(now.id)?.colors;
      return [
        { name: SLOTS.find((s) => s.id === slot)!.name, options: () => [...(must ? [] : [{ name: 'Nothing', on: !me.wears[slot], pick: () => set(wear(slot, undefined)), me: { ...me, ...wear(slot, undefined) }, crop }]),
          ...wardrobe(closet, slot).map((g) => { const mine = me.wears[slot], it = { id: g.id, color: mine && g.colors ? Math.min(mine.color, g.colors.length - 1) : 0 }; return { name: g.name, on: mine?.id === g.id, pick: () => set(wear(slot, it)), me: { ...me, ...wear(slot, it) }, crop }; })] },
        ...(colors ? [{ name: 'Color', colors: colors.map(([color, edge], i) => ({ color: slot === 'top' && now!.id === 'apron' ? edge : color, edge: slot === 'top' ? (now!.id === 'apron' ? color : edge) : undefined, name: `Color ${i + 1}`, on: () => me.wears[slot]?.color === i, pick: () => set(wear(slot, { id: now!.id, color: i })) })) }] : []),
      ];
    } },
  ];

  const body = h('div', { class: 'options' });
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const buttons = new Map<string, HTMLElement>();
  let shape = '';
  const refresh = () => {
    const rows = TABS[tab].rows();
    // The same buttons stay for as long as there are the same things to choose from, so that the keyboard keeps its place.
    const key = JSON.stringify([tab, slot, rows.map((r) => [r.name, r.colors?.map((c) => [c.color, c.edge]), r.options?.().map((o) => o.name)])]);
    if (key !== shape) {
      const held = document.activeElement?.getAttribute('data-key');
      shape = key; buttons.clear();
      body.replaceChildren(...(tab === 3 ? [h('div', { class: 'slots', role: 'tablist', 'aria-label': 'Clothes' }, ...SLOTS.map((s) => h('button', { role: 'tab', 'aria-selected': String(s.id === slot), onclick: () => { slot = s.id; refresh(); }, 'data-key': `slot:${s.id}` }, s.name)))] : []),
        ...rows.map((r) => h('div', { class: r.colors ? 'swatches' : 'picks', role: 'group', 'aria-label': r.name },
          ...(r.colors ?? []).map((c) => { const b = h('button', { 'data-key': `${r.name}:${c.name}`, 'aria-label': c.name, title: c.name, style: `--c:${c.color};--e:${c.edge || c.color}` }); buttons.set(`${r.name}:${c.name}`, b); return b; }),
          ...(r.options?.() ?? []).map((o) => { const b = h('button', { 'data-key': `${r.name}:${o.name}`, 'aria-label': o.name, title: o.name }, h('canvas', { width: SIZE * 2, height: SIZE * 2 })); buttons.set(`${r.name}:${o.name}`, b); return b; }))));
      if (held) body.querySelector<HTMLElement>(`[data-key="${held}"]`)?.focus({ preventScroll: true });
    }
    body.classList.toggle('clothes', tab === 3);
    queue = [];
    for (const r of rows) {
      for (const c of r.colors ?? []) { const b = buttons.get(`${r.name}:${c.name}`)!; b.setAttribute('aria-pressed', String(c.on())); b.onclick = c.pick; }
      for (const o of r.options?.() ?? []) { const b = buttons.get(`${r.name}:${o.name}`)!; b.setAttribute('aria-pressed', String(o.on)); b.onclick = o.pick; small(b.querySelector('canvas')!, o.me, o.crop); }
    }
    if (!painting) { painting = true; requestAnimationFrame(work); }
    tabs.replaceChildren(...TABS.map((x, i) => h('button', { role: 'tab', 'aria-selected': String(i === tab), 'data-tab': i, onclick: () => { tab = i; refresh(); tabs.querySelector<HTMLElement>(`[data-tab="${i}"]`)?.focus({ preventScroll: true }); } }, x.name)));
  };
  refresh();
  requestAnimationFrame(frame);
  return h('section', { class: 'screen creator', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Who runs the stall?' }, canvas,
    h('div', { class: 'sheet' }, tabs, body, h('div', { class: 'row' },
      on.back && h('button', { class: 'ghost', onclick: on.back }, 'Back'),
      h('button', { class: 'icon dice', onclick: () => { me = anybody(closet); set({}); }, 'aria-label': 'Surprise me', title: 'Surprise me' }, symbol('dice', 40)),
      h('button', { class: 'main', onclick: () => on.done(me) }, 'That’s me!'))));
}
