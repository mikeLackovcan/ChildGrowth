// Stable per child and local day: returning to the map never rerolls a parcel.
function sample(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export function dailyParcel(owner: string, day: string, earned: number) {
  const key = JSON.stringify([owner, day]);
  const cap = Math.max(0, Math.min(100, Math.floor(earned) || 0));
  return {
    spot: Math.floor(sample(key + 'spot') * 3),
    coins: cap && sample(key + 'draw') >= 0.5 ? 1 + Math.floor(sample(key + 'amount') * cap) : 0,
  };
}
export const goods = ['kite', 'boat', 'bear'] as const;
export function customerOrder(owner: string, day: string, served: number) {
  return goods[(Math.floor(sample(owner + day) * goods.length) + served) % goods.length];
}
