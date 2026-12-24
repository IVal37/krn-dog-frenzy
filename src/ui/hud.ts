import type { StationId } from '../app';
import { BOOSTS } from '../data/boosts';
import { FESTIVALS } from '../data/festivals';
import { fryLevel, item } from '../data/ingredients';
import type { Order, Result, Shift } from '../logic/shift';
import { hasBoost } from '../logic/perks';
import { HOME } from '../logic/tutorial';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { Point } from '../render/draw';
import { drawReceipt, verdict } from '../render/receipt';
import { h, levels, money, statBar } from './h';
import { portrait } from './screens';

export interface HudActions {
  go(s: StationId): void;
  select(o: Order): void;
  pause(): void;
  help(): void;
  mute(): void;
}

/** What the frame needs to know besides the state of the stall. */
export interface HudView {
  active: Order | null;
  station: StationId;
  hint: string | null;
  nudge: StationId | null;
  /** The order being written down, and how many of its lines are on the ticket. */
  writing: { o: Order; lines: number } | null;
  /** The fryer alarm is going, so Fry shows a red ! in place of its count. */
  alarm: boolean;
}

/** Where a receipt lies on the counter. */
export interface Slip { at: Point; tilt: number }

const TABS: [StationId, string][] = [['order', 'Order'], ['prep', 'Prep'], ['fry', 'Fry'], ['finish', 'Finish']];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How long two tickets take to change places. */
const SWAP = 420;
/** How long a receipt takes to fly up and open out. */
const OPEN = 560;
export const homeOf = (o: Order): StationId => HOME[o.stage];

/** Tickets, station tabs and buttons. Rebuilt only when something in them changes. */
export class Hud {
  readonly el: HTMLElement;
  private info = h('div', { class: 'info' });
  private rail = h('div', { class: 'rail', role: 'group', 'aria-label': 'Orders' });
  private ticket = h('div', { class: 'ticket-panel' });
  private actions = h('div', { class: 'actions' });
  private tonight = h('div', { class: 'tonight-icons' });
  private side = h('aside', { class: 'side' }, this.ticket, this.actions);
  private tabs = new Map<StationId, { btn: HTMLButtonElement; badge: HTMLElement }>();
  private hintEl = h('p', { class: 'hint', 'aria-live': 'polite' });
  private toastEl = h('p', { class: 'toast', role: 'status' });
  private cards = h('div', { class: 'cards' });
  private muteBtn: HTMLButtonElement;
  private keys: Record<string, string> = {};
  private toastTimer = 0;
  /** The order on the big ticket. */
  private shown: Order | null = null;
  /** Every other order, by number, in the place it hangs on the rail. */
  private row: number[] = [];

  constructor(private act: HudActions) {
    this.muteBtn = h('button', { class: 'icon', onclick: () => act.mute() });
    this.setMuted(false);
    const tabRow = h('nav', { class: 'tabs', 'aria-label': 'Stations' });
    TABS.forEach(([id, name], i) => {
      const badge = h('span', { class: 'badge' });
      const btn = h('button', { class: `tab ${id}`, onclick: () => act.go(id), title: `${name} (press ${i + 1})` }, picture(id, 38), h('span', {}, name), badge);
      this.tabs.set(id, { btn, badge });
      tabRow.append(btn);
    });
    this.el = h('div', { class: 'hud' },
      h('header', { class: 'top' }, this.info, this.rail, this.tonight,
        h('div', { class: 'sys' },
          h('button', { class: 'icon', onclick: () => act.pause(), 'aria-label': 'Pause', title: 'Pause (P)' }, symbol('pause')),
          this.muteBtn,
          h('button', { class: 'ask', onclick: () => act.help(), 'aria-label': 'Help', title: 'Help (press ? or H)' }, '?'))),
      this.side,
      h('footer', { class: 'bottom' }, tabRow, this.hintEl),
      this.toastEl, this.cards);
  }

  private changed(part: string, key: string): boolean {
    if (this.keys[part] === key) return false;
    this.keys[part] = key;
    return true;
  }

  reset(): void {
    this.keys = {};
    this.shown = null;
    this.row = [];
    for (const g of this.el.querySelectorAll('.ghost')) g.remove();
    this.cards.replaceChildren();
    this.toastEl.classList.remove('show');
  }

  setMuted(muted: boolean): void {
    this.muteBtn.replaceChildren(symbol(muted ? 'muted' : 'sound'));
    this.muteBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    this.muteBtn.title = `${muted ? 'Turn sound on' : 'Turn sound off'} (M)`;
  }

  toast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 2200);
  }

  update(shift: Shift, { active, station, hint, nudge, writing, alarm }: HudView): void {
    const tips = shift.at('served').reduce((s, o) => s + (o.eaten ? o.result!.tip : 0), 0);
    const { save } = shift;
    if (this.changed('info', `${save.day}|${save.rank}|${tips}|${shift.toCome}`)) {
      this.info.replaceChildren(
        h('strong', {}, `Day ${save.day}`),
        h('span', { role: 'img', 'aria-label': `Rank ${save.rank}`, title: 'Your rank' }, picture('star', 24), String(save.rank)),
        h('strong', { class: 'cash' }, money(tips)),
        h('span', { role: 'img', 'aria-label': `${shift.toCome} customers still to come`, title: 'Customers still to come' }, picture('person', 24), String(shift.toCome)));
    }

    if (this.changed('tonight', `${save.day}`)) {
      const boosts = BOOSTS.filter((b) => hasBoost(save, b.id));
      const fest = FESTIVALS.find((f) => f.id === shift.festival);
      this.tonight.replaceChildren(...[...(fest ? [fest] : []), ...boosts].map((x) => {
        const img = picture(x.id, 40);
        img.alt = x.name;
        img.title = `${x.name}: ${x.text}`;
        return img;
      }));
    }

    // The rail holds every ticket but the big one. Picking one swaps the two, place for place.
    const others = shift.tickets.filter((o) => o !== writing?.o && o !== active);
    const swapped = active !== this.shown;
    const leaving = swapped && this.shown && others.includes(this.shown) ? this.shown : null;
    const before = swapped ? { mini: active && this.mini(active)?.getBoundingClientRect(), big: this.ticket.querySelector<HTMLElement>('.ticket') } : null;
    const bigAt = before?.big?.getBoundingClientRect();
    if (swapped) {
      const place = active ? this.row.indexOf(active.id) : -1;
      if (place >= 0 && leaving) this.row[place] = leaving.id;
      this.shown = active;
    }
    const kept = this.row.filter((id) => others.some((o) => o.id === id));
    this.row = [...kept, ...others.map((o) => o.id).filter((id) => !kept.includes(id))];
    if (this.changed('rail', this.row.join())) {
      this.rail.replaceChildren(...this.row.map((id) => this.buildMini(others.find((o) => o.id === id)!)));
      if (!this.row.length) this.rail.append(...[0, 1, 2].map(() => h('i', { class: 'slot', 'aria-hidden': 'true' })));
    }

    const lines = writing && writing.o === active ? writing.lines : null;
    if (this.changed('busy', String(!!writing))) this.el.classList.toggle('busy', !!writing);
    if (this.changed('ticket', `${active?.id}|${station}|${lines}`)) this.ticket.replaceChildren(this.buildTicket(active, station, save.stars, lines));
    if (before && !calm) this.swap(before.mini ?? null, leaving, before.big, bigAt);
    if (this.changed('actions', `${active?.id}|${active?.stage}|${station}|${lines}`)) this.buildActions(lines === null ? active : null, station);

    const counts: Record<StationId, number> = {
      order: shift.at('queue').length + shift.at('ready').length, prep: shift.at('prep').length,
      fry: shift.at('rack').length + shift.at('frying').length, finish: shift.at('finish').length,
    };
    if (this.changed('tabs', `${station}|${nudge}|${alarm}|${Object.values(counts).join()}`)) {
      for (const [id, { btn, badge }] of this.tabs) {
        btn.classList.toggle('on', id === station);
        btn.classList.toggle('nudge', id === nudge && id !== station);
        if (id === station) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
        // Hops when something has just arrived there.
        const alert = id === 'fry' && alarm;
        const fresh = alert ? badge.textContent !== '!' : counts[id] > Number(badge.textContent);
        if (fresh && !calm) badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.75)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
        badge.textContent = alert ? '!' : counts[id] ? String(counts[id]) : '';
        badge.classList.toggle('alert', alert);
      }
    }
    if (this.changed('hint', hint ?? '')) this.hintEl.textContent = hint ?? '';
  }

  private mini(o: Order): HTMLElement | null { return this.rail.querySelector(`[data-order="${o.id}"]`); }

  /** A small ticket with everything on it as pictures: the skewer and frying above, the finishing steps in order below. */
  private buildMini(o: Order): HTMLElement {
    const t = o.ticket;
    const icon = (id: string) => h('img', { src: iconUrl(id), alt: '' });
    const all = [t.top, t.bottom, t.batter, t.coating].map((id) => item(id).name).concat(fryLevel(t.fry).name, t.finish.map((id) => item(id).name)).join(', ');
    return h('button', { class: 'mini', 'data-order': o.id, onclick: () => this.act.select(o), 'aria-label': `Order ${o.id}, ${o.who.name}: ${all}`, title: all },
      h('b', {}, `#${o.id}`), h('span', { class: 'who' }, o.who.name),
      h('span', { class: 'list' }, ...[t.top, t.bottom, t.batter, t.coating].map(icon), levels(t.fry)),
      h('span', { class: 'list' }, ...t.finish.map(icon)));
  }

  /** Flies the picked ticket from its place on the rail to the big spot, and the old one the other way. */
  private swap(from: DOMRect | null, leaving: Order | null, old: HTMLElement | null, oldAt?: DOMRect): void {
    const frame = this.el.getBoundingClientRect();
    const fit = frame.width / this.el.offsetWidth;
    /** Puts the top left corner of something `width` wide on a rectangle, at the same width. */
    const onto = (r: DOMRect, base: { left: number; top: number }, width: number, dip = 0) =>
      `translate(${(r.left - base.left) / fit}px, ${(r.top - base.top) / fit + dip}px) scale(${r.width / fit / width})`;
    const big = this.ticket.querySelector<HTMLElement>('.ticket');
    if (from && big) {
      const to = big.getBoundingClientRect();
      big.animate([
        { transform: onto(from, to, big.offsetWidth), opacity: 0.5, transformOrigin: '0 0' },
        { opacity: 1, offset: 0.35 },
        { transform: 'none', transformOrigin: '0 0' },
      ], { duration: SWAP, easing: 'cubic-bezier(.3, .8, .3, 1)' });
    }
    const mini = leaving && this.mini(leaving);
    if (!mini || !old || !oldAt) return;
    const width = big?.offsetWidth ?? oldAt.width / fit;
    old.classList.add('ghost');
    old.setAttribute('aria-hidden', 'true');
    // It may have been swapped out while it was still being written.
    for (const li of old.querySelectorAll('li')) li.className = '';
    old.querySelector('.pen')?.remove();
    old.style.width = `${width}px`;
    this.el.append(old);
    const flight = old.animate([
      { transform: onto(oldAt, frame, width), opacity: 1 },
      { opacity: 1, offset: 0.6 },
      { transform: onto(mini.getBoundingClientRect(), frame, width), opacity: 0 },
    ], { duration: SWAP, easing: 'cubic-bezier(.4, 0, .3, 1)' });
    flight.onfinish = flight.oncancel = () => old.remove();
    mini.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], { duration: SWAP });
  }

  /** `lines` is how much of it has been written so far, or null for all of it. */
  private buildTicket(o: Order | null, station: StationId, stars: Record<string, number>, lines: number | null): HTMLElement {
    if (!o) return h('div', { class: 'ticket blank' }, picture('order', 88), h('p', { class: 'hidden' }, 'No order selected'));
    let n = 0;
    const li = (...inside: HTMLElement[]) => {
      const i = ++n;
      const fresh = lines === i;
      return h('li', { class: lines === null || i < lines ? '' : fresh ? 'fresh' : 'blank' }, ...inside, fresh && h('i', { class: 'pen' }, picture('pen', 40)));
    };
    const row = (id: string, label: string) =>
      li(h('img', { src: iconUrl(id), alt: '', width: 32, height: 32 }), h('span', {}, h('small', {}, label), item(id).name));
    const t = o.ticket;
    const liked = stars[o.who.id] ?? 0;
    const names = { dusting: 'Roll in', sauce: 'Drizzle', topping: 'Shake on' } as Record<string, string>;
    return h('div', { class: 'ticket' },
      h('h2', {}, `#${o.id} ${o.who.name}`),
      h('p', { class: 'meta', role: 'img', 'aria-label': o.exact ? 'Wants exact frying' : `${liked} of 5 stars` },
        ...(o.exact ? [picture(o.critic ? 'pen' : 'crown', 22), picture('clock', 22)] : [0, 1, 2, 3, 4].map((i) => picture('star', 20, i < liked ? '' : 'off')))),
      h('ul', { class: station === 'prep' ? 'now' : '' }, row(t.top, 'Left filling'), row(t.bottom, 'Right filling'), row(t.batter, 'Batter'), row(t.coating, 'Coating')),
      h('ul', { class: station === 'fry' ? 'now' : '' },
        li(levels(t.fry), h('span', {}, h('small', {}, 'Fry both sides evenly'), fryLevel(t.fry).name))),
      h('ol', { class: station === 'finish' ? 'now' : '' }, ...t.finish.map((id, i) => row(id, `${i + 1}. ${names[item(id).category]}`))));
  }

  /** A way to the station where the order is. At Prep and Finish the dog itself is dragged out instead. */
  private buildActions(o: Order | null, station: StationId): void {
    const to = o && o.stage !== 'served' && HOME[o.stage] !== station ? HOME[o.stage] : null;
    this.side.classList.toggle('open', !!o && !to && (station === 'prep' || station === 'finish'));
    if (!to) { this.actions.replaceChildren(); return; }
    const name = `Go to ${TABS.find(([id]) => id === to)![1]}`;
    this.actions.replaceChildren(h('button', { class: 'main go', onclick: () => this.act.go(to), 'aria-label': name, title: name }, symbol('arrow', 34), picture(to, 56)));
  }

  /** Parts of the frame the tutorial points at. */
  part(name: 'ticket' | 'card' | StationId): HTMLElement | null {
    if (name === 'ticket') return this.ticket.querySelector('.ticket');
    if (name === 'card') return this.cards.querySelector('.card');
    return this.tabs.get(name)!.btn;
  }

  closeResult(): void { this.cards.replaceChildren(); }

  /** `stay` keeps the card up until it is closed. With a `slip`, it opens out of the receipt on the counter. */
  showResult(o: Order, r: Result, { stay = false, slip }: { stay?: boolean; slip?: Slip } = {}): void {
    const how = verdict(r.total);
    const card = h('div', { class: `card ${how}`, role: 'status' },
      h('div', { class: 'card-top' },
        portrait(o.who.look, how === 'good' ? 'happy' : how === 'fair' ? 'calm' : 'sad'),
        h('div', {}, h('h3', {}, o.who.name), h('p', { class: 'tip' }, r.tip ? `Tip ${money(r.tip)}` : 'No tip')),
        h('div', { class: 'dial', style: `--v:${r.total}`, role: 'img', 'aria-label': `Score ${r.total} out of 100` }, h('b', {}, String(r.total))),
        h('button', { class: 'x', 'aria-label': 'Close', onclick: () => card.remove() }, symbol('close', 18))),
      statBar('even', 'Spread', r.spread), statBar('flame', 'Frying', r.fry), statBar('clock', 'Speed', r.speed),
      ...r.mistakes.map((m) => h('p', { class: 'miss' }, h('span', {}, m.label), h('span', {}, `−${m.points}`))));
    this.cards.replaceChildren(card);
    if (slip && !calm) this.unfold(card, o, r, slip);
    if (!stay) window.setTimeout(() => card.remove(), 7000);
  }

  /** Flies a receipt from the counter to where the card goes, growing until it becomes the card. */
  private unfold(card: HTMLElement, o: Order, r: Result, { at, tilt }: Slip): void {
    const w = card.offsetWidth;
    const tall = card.offsetHeight;
    const mid = { x: this.cards.offsetLeft + w / 2, y: this.cards.offsetTop + tall / 2 };
    const away = `translate(${at.x - mid.x}px, ${at.y - mid.y}px) rotate(${tilt}rad)`;
    const paper = h('canvas', { class: 'slip', 'aria-hidden': 'true' });
    const size = { w: 72, h: 96 };
    const sharp = 4;
    paper.width = size.w * sharp; paper.height = size.h * sharp;
    const ctx = paper.getContext('2d')!;
    ctx.scale(sharp, sharp);
    drawReceipt(ctx, size.w / 2, size.h / 2, o.id, r.total);
    paper.style.cssText = `width:${size.w}px;height:${size.h}px;left:${(w - size.w) / 2}px;top:${(tall - size.h) / 2}px`;
    card.classList.add('unfolds');
    this.cards.append(paper);
    const how = { duration: OPEN, easing: 'cubic-bezier(.45, .05, .25, 1)' };
    card.animate([
      { transform: `${away} scale(${52 / w}, ${76 / tall})`, opacity: 0 },
      { opacity: 0, offset: 0.45 }, { opacity: 1, offset: 0.75 },
      { transform: 'none', opacity: 1 },
    ], how);
    const flight = paper.animate([
      { transform: away, opacity: 1 },
      { opacity: 1, offset: 0.55 }, { opacity: 0, offset: 0.85 },
      { transform: `scale(${w / 52}, ${tall / 76})`, opacity: 0 },
    ], how);
    flight.onfinish = flight.oncancel = () => paper.remove();
  }
}
