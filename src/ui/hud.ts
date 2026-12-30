import type { Sign, StationId } from '../app';
import { BOOSTS } from '../data/boosts';
import { drinkLines, drinkName, servesDrinks } from '../data/drinks';
import { FESTIVALS } from '../data/festivals';
import { fryLevel, item } from '../data/ingredients';
import type { KeepsakeId } from '../data/stories';
import { SECTIONS, STATION_SECTIONS } from '../data/sections';
import type { SectionId } from '../data/sections';
import type { Mark, Marks } from '../logic/checks';
import { TWISTS } from '../data/nights';
import { BONUSES, RECIPES } from '../data/recipes';
import { isLead, leadOf, orderOf, toMake } from '../logic/shift';
import { Run } from '../logic/run';
import type { Order, Result, Shift } from '../logic/shift';
import { hasBoost, specialOf } from '../logic/perks';
import { fillingsOn } from '../logic/tickets';
import { drinkMarks } from '../logic/drinks';
import { HOME } from '../logic/tutorial';
import { customer } from '../data/customers';
import { iconUrl } from '../render/food';
import type { Paper } from '../render/handoff';
import { napkinPicture, scrap } from './napkin';
import { picture, symbol } from '../render/icons';
import { drawKeepsake } from '../render/keepsake';
import type { KeepArt } from '../render/keepsake';
import type { Point } from '../render/draw';
import { drawReceipt, verdict } from '../render/receipt';
import { h, levels, money, statBar } from './h';
import { sketch } from './pictures';
import { portrait } from './screens';

export interface HudActions {
  go(s: StationId): void;
  select(o: Order): void;
  /** The big button: the dog on the board, or the drink, goes on to where it is needed next. */
  send(): void;
  pause(): void;
  help(): void;
  mute(): void;
  /** Something on the counter that there is still something to do about. */
  quest(id: KeepsakeId): void;
}

/** What the frame needs to know besides the state of the stall. */
export interface HudView {
  active: Order | null;
  station: StationId;
  nudge: StationId | null;
  /** The order being written down, and how many of its lines are on the ticket. */
  writing: { o: Order; lines: number } | null;
  /** What has been done of everything on the big ticket. */
  marks: Marks | null;
  /** Where the dog on the board, or the drink being made, goes next, when there is one. */
  send: StationId | null;
  /** The big ticket is being taken along with its order. */
  leaving: boolean;
  /** Somebody is telling a story, so the rest of the stall waits. */
  calling: boolean;
  /** Nothing else is about to be explained, so there is room to say what there is to do. */
  ready: boolean;
  /** Stations with an alarm going. They show a red ! in place of their count. */
  alarms: StationId[];
}

const thing = (id: KeepArt, w: number) => sketch(w, w * 0.84, (ctx) => drawKeepsake(ctx, id, w / 2, w * 0.43, w / 96));

/** Where a receipt lies on the counter. */
export interface Slip { at: Point; tilt: number }

const TABS: [StationId, string][] = [['order', 'Order'], ['prep', 'Build'], ['fry', 'Fry'], ['finish', 'Finish'], ['drinks', 'Drinks']];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How long two tickets take to change places. */
const SWAP = 420;
/** How long a receipt takes to fly up and open out. */
const OPEN = 560;
/** Where an order needs you next. One that is only short of its drink needs you at Drinks. */
export const homeOf = (o: Order): StationId => (o.stage === 'ready' && toMake(o) ? 'drinks' : HOME[o.stage]);

/** Each tab has the colours of its parts of the ticket along its foot. */
const tint = (id: StationId): string => {
  const colors = STATION_SECTIONS[id].map((s) => SECTIONS[s].color);
  if (!colors.length) return '';
  return `--c:${colors[0]};--foot:linear-gradient(90deg,${colors.map((c, i) => `${c} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`).join()})`;
};

/** The special's bonus, for the ribbon on its tickets. */
const specialName = (o: Order): { name: string; text: string } => {
  const bonus = RECIPES[o.recipe!].bonus.map((b) => BONUSES[b]);
  return { name: bonus.map((b) => b.name).join(' + '), text: `${RECIPES[o.recipe!].name}. ${bonus.map((b) => b.text).join('. ')}` };
};

/** Tickets, station tabs and buttons. Rebuilt only when something in them changes. */
export class Hud {
  readonly el: HTMLElement;
  private info = h('div', { class: 'info' });
  private rail = h('div', { class: 'rail', role: 'group', 'aria-label': 'Orders' });
  private ticket = h('div', { class: 'ticket-panel' });
  private actions = h('div', { class: 'actions' });
  private tonight = h('div', { class: 'tonight-icons' });
  /** What there is to do tonight besides cooking. */
  private quests = h('div', { class: 'quests' });
  private flag = h('div', { class: 'notices', role: 'status' });
  private side = h('aside', { class: 'side' }, this.ticket, this.actions);
  private tabs = new Map<StationId, { btn: HTMLButtonElement; badge: HTMLElement }>();
  private toastEl = h('p', { class: 'toast', role: 'status' });
  private cards = h('div', { class: 'cards' });
  private splashEl = h('div', { class: 'splash', role: 'status' });
  private bannerEl = h('div', { class: 'banner', role: 'alert' });
  private muteBtn: HTMLButtonElement;
  private keys: Record<string, string> = {};
  /** What tonight's flags have already said. */
  private said = new Set<KeepsakeId>();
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
      const btn = h('button', { class: `tab ${id}`, onclick: () => act.go(id), title: `${name} (press ${i + 1})`, style: tint(id) }, picture(id, 38), h('span', {}, name), badge);
      this.tabs.set(id, { btn, badge });
      tabRow.append(btn);
    });
    this.el = h('div', { class: 'hud' },
      h('header', { class: 'top' }, this.info, this.rail, this.quests, this.tonight,
        h('div', { class: 'sys' },
          h('button', { class: 'icon', onclick: () => act.pause(), 'aria-label': 'Pause', title: 'Pause (P)' }, symbol('pause')),
          this.muteBtn,
          h('button', { class: 'ask', onclick: () => act.help(), 'aria-label': 'Help', title: 'Help (press ? or H)' }, '?'))),
      this.side,
      h('footer', { class: 'bottom' }, tabRow),
      this.toastEl, this.cards, this.flag, this.splashEl, this.bannerEl);
  }

  private changed(part: string, key: string): boolean {
    if (this.keys[part] === key) return false;
    this.keys[part] = key;
    return true;
  }

  reset(): void {
    this.keys = {};
    this.said.clear();
    this.shown = null;
    this.row = [];
    for (const g of this.el.querySelectorAll('.ghost, .lifted')) g.remove();
    this.cards.replaceChildren();
    this.bannerEl.replaceChildren();
    this.splashEl.replaceChildren();
    this.flag.replaceChildren();
    this.toastEl.classList.remove('show');
  }

  /** Somebody important has just turned up. It sweeps across and is gone again, whichever station you are at. */
  splash(o: Order): void {
    const card = h('div', { class: o.critic ? 'critic' : '' }, portrait(o.who.look, 'happy'), h('p', {}, picture(o.critic ? 'pen' : 'crown', 44), h('b', {}, o.critic ? 'Critic' : 'Closer'), h('span', {}, o.who.name)));
    this.splashEl.replaceChildren(card);
    window.setTimeout(() => card.remove(), 2600);
  }

  /** Says how a run ended, across the stall. */
  banner(message: string): void { this.bannerEl.replaceChildren(h('p', {}, message)); }

  /** The score of a run, with the clock if there is one, and the best score to beat. */
  private tally(run: Run): void {
    const secs = run.left === null ? null : Math.ceil(run.left);
    const big = secs === null ? String(run.points) : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    if (!this.changed('info', `${big}|${run.served}`)) return;
    this.info.className = `info run${secs !== null && secs <= 30 ? ' hurry' : ''}`;
    this.info.replaceChildren(
      h('strong', { role: 'img', 'aria-label': secs === null ? `${big} points` : `${big} left` }, big),
      h('span', { role: 'img', 'aria-label': `${run.served} served`, title: 'Dogs served' }, picture('serve', 28), String(run.served)),
      h('span', { role: 'img', 'aria-label': `Best score ${run.best}`, title: 'Your best' }, picture('crown', 24), run.best ? String(run.best) : '–'));
  }

  setMuted(muted: boolean): void {
    this.muteBtn.replaceChildren(symbol(muted ? 'muted' : 'sound'));
    this.muteBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    this.muteBtn.title = `${muted ? 'Turn sound on' : 'Turn sound off'} (M)`;
  }

  /** Pictures instead of words. */
  show(words: string, signs: Sign[]): void {
    this.toast('', h('span', { class: 'signs', role: 'img', 'aria-label': words }, ...signs.map((s) =>
      'item' in s ? h('img', { src: iconUrl(s.item), alt: '' }) : 'picture' in s ? picture(s.picture, 48) : 'face' in s ? portrait(customer(s.face).look) : h('b', {}, s.text))));
  }

  toast(message: string, signs?: HTMLElement): void {
    this.toastEl.replaceChildren(signs ?? message);
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 2200);
  }

  update(shift: Shift, { active, station, nudge, writing, marks, send, leaving, calling, ready, alarms }: HudView): void {
    const tips = shift.at('served').reduce((s, o) => s + (o.eaten ? o.result!.tip : 0), 0);
    const { save } = shift;
    const run = shift instanceof Run ? shift : null;
    if (run) this.tally(run);
    else if (this.changed('info', `${save.day}|${save.rank}|${tips}|${shift.toCome}`)) {
      this.info.className = 'info';
      this.info.replaceChildren(
        h('strong', {}, `Day ${save.day}`),
        h('span', { role: 'img', 'aria-label': `Rank ${save.rank}`, title: 'Your rank' }, picture('star', 24), String(save.rank)),
        h('strong', { class: 'cash' }, money(tips)),
        h('span', { role: 'img', 'aria-label': `${shift.toCome} customers still to come`, title: 'Customers still to come' }, picture('person', 24), String(shift.toCome)));
    }

    if (this.changed('tonight', `${save.day}`)) {
      const boosts = BOOSTS.filter((b) => hasBoost(save, b.id));
      const night = FESTIVALS.find((f) => f.id === shift.festival) ?? TWISTS.find((t) => t.id === shift.twist);
      const special = specialOf(save);
      const label = (img: HTMLImageElement, name: string, text: string) => { img.alt = name; img.title = `${name}: ${text}`; return img; };
      this.tonight.replaceChildren(
        ...[...(night ? [night] : []), ...boosts].map((x) => label(picture(x.id, 40), x.name, x.text)),
        ...(shift.craving ? [label(h('img', { src: iconUrl(shift.craving), width: 40, height: 40 }), item(shift.craving).name, 'In every order tonight')] : []),
        ...(special ? [label(picture('specials', 40), RECIPES[special].name, RECIPES[special].bonus.map((b) => BONUSES[b].text).join('. '))] : []));
    }

    this.showQuests(shift, ready && !calling && !writing);

    // The rail holds every ticket but the big one. Picking one swaps the two, place for place.
    // Someone's second dog hangs up once they have said it.
    const said = (o: Order) => !writing || leadOf(o) !== leadOf(writing.o) || (o.id < writing.o.id);
    const others = shift.tickets.filter((o) => said(o) && o !== writing?.o && o !== active);
    const swapped = active !== this.shown;
    const back = swapped && this.shown && others.includes(this.shown) ? this.shown : null;
    const before = swapped ? { mini: active && this.mini(active)?.getBoundingClientRect(), big: this.ticket.querySelector<HTMLElement>('.ticket') } : null;
    const bigAt = before?.big?.getBoundingClientRect();
    if (swapped) {
      const place = active ? this.row.indexOf(active.id) : -1;
      if (place >= 0 && back) this.row[place] = back.id;
      this.shown = active;
    }
    const kept = this.row.filter((id) => others.some((o) => o.id === id));
    this.row = [...kept, ...others.map((o) => o.id).filter((id) => !kept.includes(id))];
    if (this.changed('rail', this.row.map((id) => `${id}${shift.orders.find((o) => o.id === id)?.who.name}`).join())) {
      this.rail.replaceChildren(...this.row.map((id) => this.buildMini(others.find((o) => o.id === id)!)));
      if (!this.row.length) this.rail.append(...[0, 1, 2].map(() => h('i', { class: 'slot', 'aria-hidden': 'true' })));
    }

    // Tickets of customers who are about to leave stand out wherever you are.
    const late = run?.late ?? [];
    if (this.changed('late', `${late.map((o) => o.id).join()}|${this.keys.rail}`)) for (const id of this.row) this.rail.querySelector(`[data-order="${id}"]`)?.classList.toggle('late', late.some((o) => o.id === id));
    this.ticket.classList.toggle('late', !!active && late.includes(active));

    const lines = writing && writing.o === active ? writing.lines : null;
    if (this.changed('busy', String(!!writing || calling))) this.el.classList.toggle('busy', !!writing || calling);
    const drink = active && leadOf(active).drink;
    const made = drink ? Number(drink.score !== null) : '';
    if (this.changed('ticket', `${active?.id}|${station}|${lines}|${made}|${active?.secret}|${active?.who.name}`)) this.ticket.replaceChildren(this.buildTicket(active, station, save.stars, lines));
    if (before && !calm) this.swap(before.mini ?? null, back, before.big, bigAt);
    this.check(marks, drink ? drinkMarks(drink) : []);
    if (this.changed('actions', `${active?.id}|${active?.stage}|${station}|${lines}|${made}|${send}|${leaving}`)) this.buildActions(lines === null && !leaving ? active : null, station, lines === null ? send : null);

    const counts: Record<StationId, number> = {
      order: shift.open.filter((o) => isLead(o) && (o.stage === 'queue' || !shift.missing(o))).length, prep: shift.at('prep').length,
      fry: shift.at('rack').length + shift.at('frying').length, finish: shift.at('finish').length,
      drinks: shift.tickets.filter((o) => isLead(o) && toMake(o)).length,
    };
    if (this.changed('open', String(servesDrinks(save.day)))) this.tabs.get('drinks')!.btn.hidden = !servesDrinks(save.day);
    if (this.changed('tabs', `${station}|${nudge}|${alarms.join()}|${Object.values(counts).join()}`)) {
      for (const [id, { btn, badge }] of this.tabs) {
        btn.classList.toggle('on', id === station);
        btn.classList.toggle('nudge', id === nudge && id !== station);
        if (id === station) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
        // Hops when something has just arrived there.
        const alert = alarms.includes(id);
        const fresh = alert ? badge.textContent !== '!' : counts[id] > Number(badge.textContent);
        if (fresh && !calm) badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.75)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
        badge.textContent = alert ? '!' : counts[id] ? String(counts[id]) : '';
        badge.classList.toggle('alert', alert);
      }
    }
    if (this.changed('at', station)) this.el.classList.toggle('at-the-drinks', station === 'drinks');
  }

  /** A ! with whatever it is about, which turns into a tick. The first time, a flag drops down to say what to do. */
  private showQuests(shift: Shift, room: boolean): void {
    const quests = shift.tale?.quests ?? [];
    if (this.changed('quests', quests.map((q) => q.art + q.done + q.count).join())) {
      const had = new Set([...this.quests.querySelectorAll<HTMLElement>('.quest:not(.done)')].map((x) => x.dataset.id));
      this.quests.replaceChildren(...quests.map(({ id, art, task, done, count }) => {
        const words = done ? 'Done' : task;
        const el = h('button', { class: `quest${done ? ' done' : ''}`, 'data-id': id, disabled: done, onclick: () => { this.flag.replaceChildren(); this.act.quest(id); }, title: words, 'aria-label': words }, thing(art, 58), h('b', { class: count && !done ? 'count' : '' }, done ? picture('check', 26) : count ?? '!'));
        if ((done || count) && had.has(id)) this.jump(el, 1.3);
        return el;
      }));
    }
    const left = quests.filter((q) => !q.done);
    if (!room || !left.length || !this.changed('flag', left.map((q) => q.id).join())) return;
    // Only for what is new. Getting something done leaves less, and nothing more to say.
    const fresh = left.filter((q) => !this.said.has(q.id));
    left.forEach((q) => this.said.add(q.id));
    if (!fresh.length) return;
    this.flag.replaceChildren(...fresh.map(({ art, task }) => h('p', {}, h('b', {}, '!'), thing(art, 74), h('span', {}, task))));
    this.flag.getAnimations().forEach((a) => a.cancel());
    const gone = this.flag.animate([{ transform: calm ? 'none' : 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.06 }, { transform: 'none', opacity: 1, offset: 0.93 }, { transform: calm ? 'none' : 'translateY(-60px)', opacity: 0 }], { duration: 6500, easing: 'ease-out' });
    gone.onfinish = () => this.flag.replaceChildren();
    for (const el of this.quests.querySelectorAll<HTMLElement>('.quest:not(.done)')) this.jump(el, 1.3);
  }
  private jump(el: HTMLElement, size: number): void {
    if (!calm) el.animate([{ transform: 'scale(1)' }, { transform: `translateY(4px) scale(${size})` }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
  }
  unflag(): void { this.flag.replaceChildren(); }
  /** Somebody new could be asked. */
  remind(ids: KeepsakeId[]): void { for (const id of ids) { const el = this.quests.querySelector<HTMLElement>(`[data-id="${id}"]`); if (el) this.jump(el, 1.22); } }

  private mini(o: Order): HTMLElement | null { return this.rail.querySelector(`[data-order="${o.id}"]`); }

  /** A small ticket with everything on it as pictures: the skewer and frying above, the finishing steps in order below. */
  private buildMini(o: Order): HTMLElement {
    const t = o.ticket;
    if (o.secret) return h('button', { class: `mini${o.secret === 'read' ? ' scrap' : ''}`, ...(o.secret === 'read' ? { style: scrap(150, 80) } : {}), 'data-order': o.id, onclick: () => this.act.select(o), 'aria-label': `Order ${o.id}, ${o.who.name}: the usual` },
      h('b', {}, `#${o.id}`), h('span', { class: 'who' }, h('span', {}, o.who.name)), h('span', { class: 'usual' }, 'The usual'));
    const icon = (id: string) => h('img', { src: iconUrl(id), alt: '' });
    const all = [...fillingsOn(t), t.batter, t.coating].map((id) => item(id).name).concat(fryLevel(t.fry).name, t.finish.map((id) => item(id).name), o.drink ? drinkName(o.drink.want) : []).join(', ');
    const dogs = orderOf(o);
    return h('button', { class: `mini${o.special ? ' special' : ''}${o.exact ? ' closer' : ''}${dogs.length > 1 ? ' pair' : ''}`, 'data-order': o.id, onclick: () => this.act.select(o), 'aria-label': `Order ${o.id}, ${o.who.name}: ${all}`, title: all },
      h('b', {}, o.exact && picture(o.critic ? 'pen' : 'crown', 20), `#${o.id}`), h('span', { class: 'who' }, h('span', {}, dogs.length > 1 ? `${dogs.indexOf(o) + 1}/2` : o.who.name), ...(o.drink ? [icon(o.drink.want.flavor)] : [])),
      h('span', { class: `list${t.middle ? ' six' : ''}` }, ...[...fillingsOn(t), t.batter, t.coating].map(icon), levels(t.fry)),
      h('span', { class: `list${t.finish.length > 5 ? ' six' : ''}` }, ...(t.finish.length ? t.finish.map(icon) : [h('em', {}, 'Nothing on it')])));
  }

  /** Takes the tickets of a finished order down, to go along with it. What is left behind can't be seen. */
  lift(orders: Order[]): Paper[] {
    const frame = this.el.getBoundingClientRect();
    const fit = frame.width / this.el.offsetWidth;
    return orders.flatMap((o) => {
      const own = o === this.shown ? this.ticket.querySelector<HTMLElement>('.ticket') : this.mini(o);
      if (!own) return [];
      const r = own.getBoundingClientRect();
      const [w, h] = [own.offsetWidth, own.offsetHeight];
      const el = own.cloneNode(true) as HTMLElement;
      el.classList.add('lifted');
      el.setAttribute('aria-hidden', 'true');
      el.removeAttribute('data-order');
      for (const s of el.querySelectorAll('.here')) s.classList.remove('here', 'now');
      el.style.width = `${w}px`; el.style.height = `${h}px`;
      own.style.visibility = 'hidden';
      this.el.append(el);
      return [{ el, w, h, from: { x: (r.left + r.width / 2 - frame.left) / fit, y: (r.top + r.height / 2 - frame.top) / fit }, scale: 1 }];
    });
  }

  /** Something has just arrived at a station. */
  hop(id: StationId): void {
    if (!calm) this.tabs.get(id)!.btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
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
    // Somebody's usual is a mystery until they are shown the napkin, which then does for a ticket.
    if (o.secret) return h('div', { class: `ticket usual ${o.secret}`, ...(o.secret === 'read' ? { style: scrap(239, 445) } : {}) }, h('h2', {}, h('span', {}, `#${o.id} ${o.who.name}`)),
      ...(o.secret === 'read' ? [napkinPicture()] : [h('b', { 'aria-hidden': 'true' }, '?'), h('p', { class: lines === null ? '' : 'said' }, '“The usual”')]));
    // Each line of it, in the order they say them, with a ring that fills up as it is done and turns into a check.
    let n = 0;
    const line = (img: HTMLElement, name: string, kind = '', step?: number) => {
      const i = ++n;
      const fresh = lines === i;
      return h('li', { class: `${kind} ${lines === null || i < lines ? '' : fresh ? 'fresh' : 'blank'}` }, img, h('span', {}, name),
        h('i', { class: 'mark' }, h('em', {}, step ? String(step) : ''), picture('check', 26), symbol('close', 15)), fresh && h('i', { class: 'pen' }, picture('pen', 40)));
    };
    const icon = (id: string) => h('img', { src: iconUrl(id), alt: '', width: 36, height: 36 });
    // The section already says what kind of thing it is.
    const nameOf = (id: string) => item(id).name.replace(/ batter$/, '');
    const section = (id: SectionId, here: boolean, ...rows: HTMLElement[]) =>
      h('section', { class: `sec ${id}${here ? ' here' : ''}`, style: `--c:${SECTIONS[id].color}` }, h('b', {}, SECTIONS[id].name), h('ul', {}, ...rows));
    const t = o.ticket;
    const liked = stars[o.who.id] ?? 0;
    const dogs = orderOf(o);
    const { drink } = o;
    const ribbon = o.special && specialName(o);
    // A long name gets smaller to leave room for the tag beside it.
    const size = t.middle || dogs.length > 1 ? Math.min(21, Math.floor(190 / o.who.name.length)) : 21;
    const raw = station === 'prep' && o.stage === station;
    const rows = t.finish.length + (drink ? 1.5 : 0);
    return h('div', { class: `ticket${rows > 5 ? ' packed' : rows > 3 ? ' full' : ''}${dogs.length > 1 ? ' pair' : ''}${o.critic ? ' critic' : o.closer ? ' closer' : ''}` },
      o.exact && h('p', { class: 'crowned' }, picture(o.critic ? 'pen' : 'crown', 30), o.critic ? 'Critic' : 'Closer', h('span', {}, o.critic ? '★×3' : '$×2')),
      h('h2', {}, h('span', { style: `font-size:${size}px` }, `#${o.id} ${o.who.name}`), t.middle && h('i', { class: 'xl', title: 'Three fillings' }, 'XL'), dogs.length > 1 && h('i', { title: 'One of two dogs for the same customer' }, `${dogs.indexOf(o) + 1} of 2`)),
      ribbon && h('p', { class: 'ribbon', title: ribbon.text }, picture('specials', 22), ribbon.name),
      !o.exact && h('p', { class: 'meta', role: 'img', 'aria-label': `${liked} of 5 stars` }, ...[0, 1, 2, 3, 4].map((i) => picture('star', 20, i < liked ? '' : 'off'))),
      section('filling', raw, ...fillingsOn(t).map((id) => line(icon(id), nameOf(id), 'half'))),
      section('batter', raw, line(icon(t.batter), nameOf(t.batter))),
      section('coating', raw, line(icon(t.coating), nameOf(t.coating))),
      section('fry', station === 'fry', line(levels(t.fry), fryLevel(t.fry).name)),
      section('finish', station === 'finish' && o.stage === station, ...t.finish.map((id, i) => line(icon(id), nameOf(id), '', i + 1)), ...(t.finish.length ? [] : [line(picture('finish', 34), 'Nothing', 'none')])),
      drink && section('drink', station === 'drinks', ...drinkLines(drink.want).map((l) => line(icon(l.id), l.name, 'half'))));
  }

  /** Ticks off what has been done, without building the ticket again. */
  private check(marks: Marks | null, made: Mark[]): void {
    const all: Mark[] = marks ? [...marks.fills, marks.batter, marks.coating, marks.fry, ...(marks.finish.length ? marks.finish : [0]), ...made] : [];
    const steps = all.map((m) => (m === 'wrong' || m === 1 ? m : Math.floor(m * 20) / 20));
    if (!this.changed('marks', `${this.keys.ticket}|${steps.join()}`)) return;
    this.ticket.querySelectorAll<HTMLElement>('.mark').forEach((el, i) => {
      const m = steps[i] ?? 0;
      const was = el.classList.contains('done');
      el.classList.toggle('done', m === 1);
      el.classList.toggle('wrong', m === 'wrong');
      el.style.setProperty('--p', `${m === 'wrong' ? 0 : m * 100}%`);
      el.parentElement!.classList.toggle('ticked', m === 1);
      if (m === 1 && !was && !calm) el.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    });
    // Only the next thing to do at this station stands out.
    const here = [...this.ticket.querySelectorAll('.sec.here')];
    const next = here.find((s) => s.querySelector('li:not(.ticked)'));
    for (const s of here) s.classList.toggle('now', s === next);
  }

  /** The way on for the dog on the board, or a way to the station where the order is. */
  private buildActions(o: Order | null, station: StationId, send: HudView['send']): void {
    if (send) {
      const name = send === 'fry' ? 'To the fryer' : 'To the customer';
      this.actions.replaceChildren(h('button', { class: 'main go send', onclick: () => this.act.send(), 'aria-label': name, title: name }, picture(send === 'fry' ? 'fry' : station === 'drinks' ? 'drinks' : 'serve', 66), symbol('arrow', 44)));
      return;
    }
    const home = o && homeOf(o);
    const to = o && o.stage !== 'served' && home !== station ? home : null;
    if (!to) { this.actions.replaceChildren(); return; }
    const name = `Go to ${TABS.find(([id]) => id === to)![1]}`;
    this.actions.replaceChildren(h('button', { class: 'main go', onclick: () => this.act.go(to), 'aria-label': name, title: name }, symbol('arrow', 34), picture(to, 56)));
  }

  /** Parts of the frame the tutorial points at. */
  part(name: 'ticket' | 'filling' | 'fryLine' | 'card' | 'send' | 'tonight' | StationId): HTMLElement | null {
    if (name === 'filling' || name === 'fryLine') return this.ticket.querySelector(name === 'filling' ? '.sec.filling' : '.sec.fry');
    if (name === 'send') return this.actions.querySelector('.send');
    if (name === 'tonight') return this.tonight;
    if (name === 'ticket') return this.ticket.querySelector('.ticket');
    if (name === 'card') return this.cards.querySelector('.card');
    return this.tabs.get(name)!.btn;
  }

  /** The big ticket is still on its way in. */
  get sliding(): boolean { return this.ticket.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity); }

  closeResult(): void { this.cards.replaceChildren(); }

  /** `stay` keeps the card up until it is closed. With a `slip`, it opens out of the receipt on the counter. It goes on the `left` when its customer is on the right. In a run, `worth` takes the place of the tip. */
  showResult(o: Order, r: Result, { stay = false, slip, left = false, worth }: { stay?: boolean; slip?: Slip; left?: boolean; worth?: string } = {}): void {
    const how = verdict(r.total);
    const card = h('div', { class: `card ${how}`, role: 'status' },
      h('div', { class: 'card-top' },
        portrait(o.who.look, how === 'good' ? 'happy' : how === 'fair' ? 'calm' : 'sad'),
        h('div', {}, h('h3', {}, o.who.name), h('p', { class: 'tip' }, worth ?? (r.tip ? `Tip ${money(r.tip)}` : 'No tip'))),
        h('div', { class: 'dial', style: `--v:${r.total}`, role: 'img', 'aria-label': `Score ${r.total} out of 100` }, h('b', {}, String(r.total))),
        h('button', { class: 'x', 'aria-label': 'Close', onclick: () => card.remove() }, symbol('close', 18))),
      statBar('even', 'Spread', r.spread), statBar('flame', 'Frying', r.fry), statBar('clock', 'Speed', r.speed),
      ...r.mistakes.map((m) => h('p', { class: 'miss' }, h('span', {}, m.label), h('span', {}, `−${m.points}`))));
    this.cards.replaceChildren(card);
    this.cards.classList.toggle('left', left);
    if (slip && !calm) this.unfold(card, o, r, slip);
    if (!stay) window.setTimeout(() => card.remove(), worth ? 4000 : 7000);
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
