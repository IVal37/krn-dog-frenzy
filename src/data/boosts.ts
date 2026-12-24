export type BoostId = 'samples' | 'jar' | 'oil' | 'flyers' | 'smooth';

/** Cheap extras that last for one night. */
export const BOOSTS: { id: BoostId; name: string; text: string; price: number }[] = [
  { id: 'samples', name: 'Free samples', text: 'Customers wait twice as long to order.', price: 5 },
  { id: 'jar', name: 'Tip jar', text: 'Tips are 20% bigger.', price: 5 },
  { id: 'oil', name: 'Fresh oil', text: 'The green frying zone is 50% wider.', price: 6 },
  { id: 'flyers', name: 'Flyers', text: 'One extra customer comes.', price: 6 },
  { id: 'smooth', name: 'Smooth batter', text: 'Batter evens itself out as you swirl.', price: 4 },
];

export const boost = (id: BoostId) => BOOSTS.find((b) => b.id === id)!;
