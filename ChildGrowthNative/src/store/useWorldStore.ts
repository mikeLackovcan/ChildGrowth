import { create } from 'zustand';
import projectStorage from '../lib/projectStorage';
import { auth } from '../lib/firebase';
import { loadOwnCloudData, saveOwnCloudData } from '../lib/familyCloud';
import { useAppStore } from './useAppStore';
import {
  canPlaceBuilding, householdPay, WORLD_PLOTS, MEADOW_PLOTS, MEADOW_COST,
  WORLD_BUILDINGS,
  type WorldBuildingType,
  type WorldPlacement,
} from '../lib/worldEconomy';

import { dailyParcel, customerOrder } from '../lib/townMarket';
import { localDateKey } from '../lib/questSchedule';

type Market = { wheat: boolean; flour: boolean; loaf: boolean; meadow: boolean; payday: string; till: number; receipt: { income: number; bill: number } | null; coins: number; power: number; parcelDay: string; parcelCoins: number; orderDay: string; served: number };
const freshMarket = (): Market => ({ wheat: false, flour: false, loaf: false, meadow: false, payday: '', till: 0, receipt: null, coins: 0, power: 0, parcelDay: '', parcelCoins: 0, orderDay: '', served: 0 });
type SavedWorld = {
  market: Market;
  spentPower: number;
  placements: WorldPlacement[];
  updatedAt: number;
};

type WorldStore = SavedWorld & {
  ownerKey: string | null;
  hydrated: boolean;
  trade: (owner: string, day: string, action: string) => boolean;
  hydrate: (ownerKey: string) => Promise<void>;
  placeBuilding: (plotId: string, type: WorldBuildingType, availablePower: number) => boolean;
  upgradeBuilding: (plotId: string, availablePower: number) => boolean;
};

const starterWorld = (): SavedWorld => ({
  market: freshMarket(),
  spentPower: 0,
  placements: [{ plotId: 'home', type: 'home', level: 1 }],
  updatedAt: 0,
});

const validWorld = (value: any): value is SavedWorld => Boolean(
  value
  && Number.isFinite(value.spentPower)
  && Array.isArray(value.placements)
  && value.placements.every((item: any) => item?.plotId && WORLD_BUILDINGS[item.type as WorldBuildingType]),
);

export const useWorldStore = create<WorldStore>((set, get) => {
  let hydrationVersion = 0;
  const persist = async (ownerKey: string) => {
    const snapshot: SavedWorld = {
      market: get().market,
      spentPower: get().spentPower,
      placements: get().placements,
      updatedAt: Date.now(),
    };
    set({ updatedAt: snapshot.updatedAt });
    await projectStorage.setItem(`world_${ownerKey}`, JSON.stringify(snapshot));
    if (auth.currentUser && ownerKey !== 'guest-local' && useAppStore.getState().deviceConnection !== 'local') {
      await saveOwnCloudData({ world: snapshot }, auth.currentUser.isAnonymous ? ownerKey : undefined);
    }
  };

  return {
    ...starterWorld(),
    ownerKey: null,
    hydrated: false,
    hydrate: async (ownerKey) => {
      if (get().ownerKey === ownerKey && get().hydrated) return;
      const version = ++hydrationVersion;
      set({ ...starterWorld(), ownerKey, hydrated: false });
      let best = starterWorld();
      try {
        const localRaw = await projectStorage.getItem(`world_${ownerKey}`);
        const local = localRaw ? JSON.parse(localRaw) : null;
        if (validWorld(local)) best = local;
        if (auth.currentUser && ownerKey !== 'guest-local' && useAppStore.getState().deviceConnection !== 'local') {
          const cloud = (await loadOwnCloudData(auth.currentUser.isAnonymous ? ownerKey : undefined))?.world;
          if (validWorld(cloud) && (cloud.updatedAt || 0) > (best.updatedAt || 0)) best = cloud;
        }
      } catch (_) {
        // The starter world remains a complete offline fallback.
      }
      if (version === hydrationVersion) set({ ...best, market: { ...freshMarket(), ...best.market }, ownerKey, hydrated: true });
    },
    trade: (owner, day, action) => {
      const { ownerKey, hydrated, market } = get();
      if (!hydrated || ownerKey !== owner || day !== localDateKey()) return false;
      const next = { ...market };
      const owns = (type: WorldBuildingType) => get().placements.some(item => item.type === type);
      if (action === 'harvest') {
        if (next.wheat || !owns('farm')) return false;
        next.wheat = true;
      } else if (action === 'mill') {
        if (!next.wheat || next.flour || !owns('mill')) return false;
        next.wheat = false;
        next.flour = true;
      } else if (action === 'bake') {
        if (next.loaf || !next.flour || !owns('bakery')) return false;
        next.flour = false;
        next.loaf = true;
      } else if (action === 'sellBread' || action === 'breakfast') {
        const breakfast = action === 'breakfast';
        if (!next.loaf || !owns(breakfast ? 'cafe' : 'bakery')) return false;
        next.loaf = false;
        next.coins += breakfast ? 10 : 6;
      } else if (action === 'openMeadow') {
        if (next.meadow || next.coins < MEADOW_COST) return false;
        next.coins -= MEADOW_COST;
        next.meadow = true;
      } else if (action === 'payday') {
        if (day <= market.payday) return false;
        const { income, bill, local } = householdPay(get().placements);
        if (!income) return false;
        next.payday = day; next.receipt = { income, bill };
        next.coins += income - bill;
        if (local) next.till += bill;
      } else if (action === 'utility') {
        if (!next.till || !householdPay(get().placements).local) return false;
        next.coins += next.till; next.till = 0;
      } else if (action === 'parcel') {
        const ledger = useAppStore.getState().dailyEarnings;
        if (day <= market.parcelDay || ledger.date !== day || ledger.coins < 1) return false;
        next.parcelDay = day;
        next.parcelCoins = dailyParcel(owner, day, ledger.coins).coins;
        next.coins += next.parcelCoins;
      } else if (action === 'power') {
        if (next.coins < 5) return false;
        next.coins -= 5; next.power += 500;
      } else {
        const served = market.orderDay === day ? market.served : 0;
        if (market.orderDay > day || served >= 3 || action !== customerOrder(owner, day, served)) return false;
        next.served = served + 1; next.orderDay = day; next.coins += 3;
      }
      set({ market: next });
      void persist(owner).catch(() => undefined);
      return true;
    },
    placeBuilding: (plotId, type, availablePower) => {
      const plots = get().market.meadow ? [...WORLD_PLOTS, ...MEADOW_PLOTS] : WORLD_PLOTS;
      if (!get().hydrated || !plots.some(plot => plot.id === plotId)) return false;
      if (!canPlaceBuilding(get().placements, plotId, type, availablePower)) return false;
      set(state => ({
        spentPower: state.spentPower + WORLD_BUILDINGS[type].cost,
        placements: [...state.placements, { plotId, type, level: 1 }],
      }));
      void persist(get().ownerKey || 'guest-local').catch(() => undefined);
      return true;
    },
    upgradeBuilding: (plotId, availablePower) => {
      const building = get().placements.find(item => item.plotId === plotId);
      if (!building || building.level >= WORLD_BUILDINGS[building.type].maxLevel) return false;
      const cost = WORLD_BUILDINGS[building.type].upgradeCost * building.level;
      if (availablePower < cost) return false;
      set(state => ({
        spentPower: state.spentPower + cost,
        placements: state.placements.map(item => item.plotId === plotId ? { ...item, level: item.level + 1 } : item),
      }));
      void persist(get().ownerKey || 'guest-local').catch(() => undefined);
      return true;
    },
  };
});
