// Run against the real store with isolated storage and no Firebase connection.
const assert = require('node:assert/strict');
const ts = require('typescript'), fs = require('node:fs'), Module = require('node:module');
require.extensions['.ts'] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true }
}).outputText, file);
const { dailyParcel, customerOrder } = require('../src/lib/townMarket.ts');
const { localDateKey } = require('../src/lib/questSchedule.ts');
const day = localDateKey(), memory = new Map(), ledger = { date: day, coins: 0 };
const original = Module._load;
Module._load = function(id, ...args) {
  if (id === '../lib/firebase') return { auth: { currentUser: null } };
  if (id === '../lib/familyCloud') return {};
  if (id === './useAppStore') return { useAppStore: { getState: () => ({ dailyEarnings: ledger }) } };
  if (id === '../lib/projectStorage') return { setItem: async (k,v) => memory.set(k,v), getItem: async k => memory.get(k) };
  return original.call(this, id, ...args);
};
const store = require('../src/store/useWorldStore.ts').useWorldStore;
Module._load = original;
(async () => {
  let wins = 0;
  for (let i=0; i<10000; i++) {
    const {coins} = dailyParcel(String(i), day, 34);
    assert(coins >= 0 && coins <= 34); if (coins) wins++;
    assert(dailyParcel(String(i), day, 200).coins <= 100);
  }
  assert(wins > 4800 && wins < 5200);
  for (const target of [false, true]) {
    let i=0; while (Boolean(dailyParcel(String(i), day, 34).coins) !== target) i++;
    const owner=String(i);
    await store.getState().hydrate(owner);
    const act = action => store.getState().trade(owner, day, action);
    ledger.coins=0; assert(!act('parcel')); ledger.coins=34;
    assert(act('parcel')); assert(!act('parcel'));
    const award = dailyParcel(owner, day, 34).coins;
    assert.equal(store.getState().market.coins, award);
    assert(!act('wrong'));
    for (let j=0;j<3;j++) assert(act(customerOrder(owner,day,j)));
    assert(!act(customerOrder(owner,day,3)));
    assert(act('power')); assert.equal(store.getState().market.power,500);
    await store.getState().hydrate('other'); assert(!act('parcel'));
    await store.getState().hydrate(owner);
    assert(!act('parcel')); assert.equal(store.getState().market.coins, award+4);
  }
  await store.getState().hydrate('electricity');
  const trade = action => store.getState().trade('electricity', day, action);
  assert(store.getState().placeBuilding('west','utility',5000));
  assert(store.getState().placeBuilding('north','home',5000));
  assert(trade('payday')); assert(!trade('payday'));
  assert.deepEqual(store.getState().market.receipt,{income:12,bill:4});
  assert.equal(store.getState().market.coins,8);
  assert.equal(store.getState().market.till,4);
  await store.getState().hydrate('other'); assert(!trade('utility'));
  await store.getState().hydrate('electricity');
  assert(trade('utility')); assert(!trade('utility')); assert.equal(store.getState().market.coins,12);
  await store.getState().hydrate('no-utility');
  assert(store.getState().trade('no-utility',day,'payday'));
  assert.equal(store.getState().market.coins,4); assert.equal(store.getState().market.till,0);
  await store.getState().hydrate('baker');
  const bakery = action => store.getState().trade('baker', day, action);
  assert(!bakery('bake')); assert(!bakery('openMeadow'));
  assert(!store.getState().placeBuilding('meadow-home','home',5000));
  assert(store.getState().placeBuilding('north','farm',6000));
  assert(store.getState().placeBuilding('north-east','mill',7000));
  assert(store.getState().placeBuilding('west','bakery',8000));
  assert(bakery('harvest')); assert(bakery('mill')); assert(bakery('bake')); assert(!bakery('bake')); assert(!bakery('breakfast'));
  await store.getState().hydrate('other'); await store.getState().hydrate('baker');
  assert(bakery('sellBread')); assert(!bakery('sellBread'));
  assert(store.getState().placeBuilding('east','cafe',7000));
  for(let i=0;i<6;i++) { assert(bakery('harvest')); assert(bakery('mill')); assert(bakery('bake')); assert(bakery('breakfast')); assert(!bakery('breakfast')); }
  assert(bakery('openMeadow')); assert(!bakery('openMeadow'));
  assert.equal(store.getState().market.coins,6);
  assert(store.getState().placeBuilding('meadow-home','home',5000));
  await store.getState().hydrate('other'); await store.getState().hydrate('baker');
  assert(store.getState().market.meadow && store.getState().placements.some(p => p.plotId === 'meadow-home'));
  console.log('PASS: farm, mill, bread basket, breakfast, meadow purchase and placement');
  console.log('PASS: household settlement, local and external electricity, till persistence');
  console.log('PASS: empty and paying parcels, ceiling, odds, orders, trade, reload and owner isolation');
})().catch(e => {console.error(e);process.exitCode=1});
