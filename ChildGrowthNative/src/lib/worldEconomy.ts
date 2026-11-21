import type { Task } from '../store/useAppStore';
import { isQuestDue, localDateKey } from './questSchedule';

export const STARTER_BUILD_POWER = 5_000;
export const DAILY_BUILD_POWER = 10_000;
export const WORLD_PLOTS = [
  { id: 'home', x: 105, y: 134 }, { id: 'north', x: 199, y: 72 },
  { id: 'north-east', x: 261, y: 162 }, { id: 'west', x: 81, y: 260 },
  { id: 'mid-west', x: 150, y: 163 }, { id: 'mid-east', x: 204, y: 325 },
  { id: 'east', x: 321, y: 268 }, { id: 'south-west', x: 123, y: 374 },
  { id: 'south', x: 202, y: 404 }, { id: 'south-east', x: 286, y: 371 },
] as const;

export const MEADOW_COST = 60;
export const MEADOW_PLOTS = WORLD_PLOTS.filter((_, i) => [0, 1, 2, 3, 6, 8].includes(i))
  .map(plot => ({ ...plot, id: 'meadow-' + plot.id }));

export type WorldBuildingType =
  | 'home'
  | 'park'
  | 'bakery'
  | 'farm'
  | 'mill'
  | 'school'
  | 'library'
  | 'clubhouse'
  | 'cafe'
  | 'utility'
  | 'studio'
  | 'tree'
  | 'bench'
  | 'streetlight';

export type WorldPlacement = {
  plotId: string;
  type: WorldBuildingType;
  level: number;
};

export const WORLD_BUILDINGS: Record<WorldBuildingType, {
  nameKey: string;
  icon: string;
  cost: number;
  upgradeCost: number;
  maxLevel: number;
  category: 'building' | 'nature' | 'decoration';
  color: string;
}> = {
  home: { nameKey: 'world_item_home', icon: '🏠', cost: 5_000, upgradeCost: 8_000, maxLevel: 3, category: 'building', color: '#3270EB' },
  utility: { nameKey: 'town_utility', icon: '⚡', cost: 4500, upgradeCost: 0, maxLevel: 1, category: 'building', color: '#198B85' },
  park: { nameKey: 'world_item_park', icon: '🌳', cost: 4_000, upgradeCost: 7_000, maxLevel: 3, category: 'nature', color: '#8FCB24' },
  bakery: { nameKey: 'world_item_bakery', icon: '🥐', cost: 7_500, upgradeCost: 12_000, maxLevel: 3, category: 'building', color: '#FF806C' },
  farm: { nameKey: 'town_farm', icon: '🌾', cost: 5_500, upgradeCost: 9_000, maxLevel: 3, category: 'building', color: '#75A843' },
  mill: { nameKey: 'town_mill', icon: '🛞', cost: 6_500, upgradeCost: 10_000, maxLevel: 3, category: 'building', color: '#9C7A55' },
  school: { nameKey: 'world_item_school', icon: '🏫', cost: 10_000, upgradeCost: 16_000, maxLevel: 3, category: 'building', color: '#F6B83F' },
  library: { nameKey: 'world_item_library', icon: '📚', cost: 9_000, upgradeCost: 14_000, maxLevel: 3, category: 'building', color: '#8F6DE8' },
  clubhouse: { nameKey: 'world_item_clubhouse', icon: '🏰', cost: 12_000, upgradeCost: 18_000, maxLevel: 3, category: 'building', color: '#36A6A6' },
  cafe: { nameKey: 'world_item_cafe', icon: '☕', cost: 7_000, upgradeCost: 11_000, maxLevel: 3, category: 'building', color: '#D67B45' },
  studio: { nameKey: 'world_item_studio', icon: '🎨', cost: 8_000, upgradeCost: 13_000, maxLevel: 3, category: 'building', color: '#E8689D' },
  tree: { nameKey: 'world_item_tree', icon: '🌲', cost: 1_000, upgradeCost: 0, maxLevel: 1, category: 'nature', color: '#55AE46' },
  bench: { nameKey: 'world_item_bench', icon: '🪑', cost: 750, upgradeCost: 0, maxLevel: 1, category: 'decoration', color: '#A86939' },
  streetlight: { nameKey: 'world_item_light', icon: '💡', cost: 750, upgradeCost: 0, maxLevel: 1, category: 'decoration', color: '#F6B83F' },
};

export function todayBuildPower(tasks: Task[]): number {
  const due = tasks.filter(task => isQuestDue(task));
  if (!due.length) return 0;
  const complete = due.filter(task => task.done && task.date === localDateKey()).length;
  return Math.round((complete / due.length) * DAILY_BUILD_POWER);
}

export function worldPowerBalance(totalEarnedCoins: number, spentPower: number, townPower = 0): number {
  return Math.max(0, STARTER_BUILD_POWER + Math.max(0, totalEarnedCoins) * 100 + Math.max(0, townPower) - Math.max(0, spentPower));
}

export function canPlaceBuilding(
  placements: WorldPlacement[],
  plotId: string,
  type: WorldBuildingType,
  availablePower: number,
): boolean {
  return !placements.some(item => item.plotId === plotId)
    && availablePower >= WORLD_BUILDINGS[type].cost;
}

/** A concrete, newly affordable item, not another currency tally. */
export function newlyAffordableBuilding(before: number, after: number, placements: WorldPlacement[]): WorldBuildingType | null {
  if (!WORLD_PLOTS.some(plot => !placements.some(item => item.plotId === plot.id))) return null;
  return (Object.keys(WORLD_BUILDINGS) as WorldBuildingType[])
    .filter(type => WORLD_BUILDINGS[type].cost > before && WORLD_BUILDINGS[type].cost <= after
      && !placements.some(item => item.type === type))
    .sort((a, b) => WORLD_BUILDINGS[b].cost - WORLD_BUILDINGS[a].cost)[0] || null;
}

export function householdPay(placements: WorldPlacement[]) {
  const homes = placements.filter(p => p.type === 'home').length;
  return { income: homes * 6, bill: homes * 2, local: placements.some(p => p.type === 'utility') };
}
