import type { GameId } from '../data/minigames';
import type { Save } from '../logic/save';
import { Catch } from './catch';
import { Claw } from './claw';
import type { Kit, Minigame } from './common';
import { Dalgona } from './dalgona';
import { Darts } from './darts';

export type { Minigame } from './common';

export function startGame(id: GameId, kit: Kit, save: Save): Minigame {
  switch (id) {
    case 'catch': return new Catch(kit, save);
    case 'darts': return new Darts(kit);
    case 'dalgona': return new Dalgona(kit, save);
    case 'claw': return new Claw(kit, save);
  }
}
