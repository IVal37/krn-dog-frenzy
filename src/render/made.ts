import { BALANCE } from '../data/balance';
import { item } from '../data/ingredients';
import { newDog, startLayer } from '../logic/dog';
import type { Dog } from '../logic/dog';
import type { Ticket } from '../logic/tickets';

/** A ticket made perfectly. */
export function madeDog(t: Ticket): Dog {
  const dog = newDog(!!t.middle);
  dog.middle = t.middle ?? null;
  dog.top = t.top;
  dog.bottom = t.bottom;
  for (const id of [t.batter, ...(t.coating === 'plain' ? [] : [t.coating]), ...t.finish]) startLayer(dog, id)?.fill(1);
  dog.cook = [BALANCE.fry.target[t.fry], BALANCE.fry.target[t.fry]];
  t.finish.filter((id) => item(id).category === 'sauce').forEach((id, n) => {
    const pts: number[] = [];
    for (let i = 0; i <= 160; i++) pts.push(-170 + i * 2.1, Math.sin(i * 0.3 + n * 2.2) * 27);
    dog.drizzles.push({ item: id, pts });
  });
  return dog;
}
