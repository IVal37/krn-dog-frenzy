import type { PictureId } from '../render/icons';
import { BALANCE } from './balance';

export type ModeId = 'time' | 'arcade';

export interface Mode {
  id: ModeId;
  name: string;
  picture: PictureId;
  /** For its button on the title screen, until there is a best score to show there. */
  goal: string;
  rules: string[];
  /** What the score counts. */
  unit: [one: string, many: string];
}

const { time, arcade } = BALANCE.modes;

/** Ways to play with no days, money or stars. Each has a stall of its own, the same for everybody. */
export const MODES: Mode[] = [
  {
    id: 'time', name: 'Time attack', picture: 'clock', goal: `As many as you can in ${time.seconds / 60} minutes`, unit: ['dog served', 'dogs served'],
    rules: [
      `Serve as many dogs as you can in ${time.seconds / 60} minutes.`,
      'Customers never stop coming, and nobody runs out of patience.',
      `A dog counts if it scores ${time.pass} or more. Only spread, frying and getting the order right are scored.`,
    ],
  },
  {
    id: 'arcade', name: 'Arcade', picture: 'flame', goal: `Every dog needs ${arcade.pass} or more`, unit: ['point', 'points'],
    rules: [
      'Every dog earns its review score, up to 100 points.',
      'Customers come faster and the menu grows as you go.',
      `It’s over when a customer runs out of patience, or a dog scores under ${arcade.pass}.`,
    ],
  },
];

/** Whether a mode can be played by someone whose own stall has this rank. */
export const isOpen = (id: ModeId, rank: number): boolean => rank >= BALANCE.modes[id].unlock;

export const modeOf = (id: ModeId): Mode => MODES.find((m) => m.id === id)!;
