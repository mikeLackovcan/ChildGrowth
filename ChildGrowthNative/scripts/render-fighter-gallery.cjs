// Offline visual QA of the actual FighterRig component. The small SVG adapter
// emits standard SVG tags; this does NOT replace native/web runtime testing.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const output = process.argv[2];
if (!output || !path.isAbsolute(output)) throw new Error('Pass an absolute, dedicated QA output directory.');
fs.mkdirSync(path.join(output, 'assets'), { recursive: true });
const tags = { default: 'svg', Svg: 'svg', G: 'g', Path: 'path', Rect: 'rect', Circle: 'circle', Ellipse: 'ellipse', Line: 'line', Polygon: 'polygon', Defs: 'defs', LinearGradient: 'linearGradient', RadialGradient: 'radialGradient', Stop: 'stop', ClipPath: 'clipPath', Image: 'image' };
const svg = { __esModule: true };
for (const [name, tag] of Object.entries(tags)) svg[name] = ({ children, accessible, ...props }) => React.createElement(tag, props, children);
const cache = new Map();
function load(file) {
  file = path.resolve(__dirname, '../src', file);
  if (file.endsWith('.png')) {
    // Copy, do not transform, project assets into the isolated gallery.
    const name = path.basename(file);
    fs.copyFileSync(file, path.join(output, 'assets', name));
    return `assets/${name}`;
  }
  if (!/\.tsx?$/.test(file)) file += fs.existsSync(`${file}.tsx`) ? '.tsx' : '.ts';
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} }; cache.set(file, module);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInThisContext(`(function(require,module,exports){${code}\n})`, { filename: file })(name => name === 'react-native-svg' ? svg : name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name), module, module.exports);
  return module.exports;
}
const { FighterRig } = load('components/questblox/FighterRig');
const { FIGHTER_ATLASES } = load('constants/fighterAtlases');
const { sampleFighterPose, attackSpec, RIG_SCALE } = load('utils/fighterRigging');
const actions = ['idle', 'block', 'jab', 'kick', 'special', 'jump', 'walk', 'hit', 'takeoff', 'land', 'ko', 'victory'];
const cards = [];
const facingCards = Object.keys(FIGHTER_ATLASES).map(id => {
  const pair = [1, -1].map(facing => renderToStaticMarkup(React.createElement(FighterRig, {
    fighter: { id, action: 'idle', actionElapsed: 0.2, facing, x: 50, y: 0, velocityY: 0 },
    reduceMotion: true, pixelsPerWorldUnit: 1 / RIG_SCALE,
  }), { identifierPrefix: `${id}-facing-${facing}` })).join('');
  return `<article><h2>${id.replace('roblox_', '')}</h2><div class="pair">${pair}</div></article>`;
});
fs.writeFileSync(path.join(output, 'facing.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Opponent-facing rig QA</title><style>body{background:#111827;color:#eee;font:14px system-ui;margin:20px}.grid{display:grid;grid-template-columns:repeat(3,280px);gap:12px}article{background:#233146;border-radius:12px}h2{margin:12px;font-size:14px}.pair{display:flex}.pair>svg{width:140px;height:190px}</style><h1>Opponent-facing heads</h1><p>Diagnostic render of the actual rig, not a live match.</p><section class="grid">${facingCards.join('')}</section></html>`);
for (const id of Object.keys(FIGHTER_ATLASES)) for (const action of actions) {
  const elapsed = ['jab', 'kick', 'special'].includes(action) ? (attackSpec(id, action).startup + 2) / 60 : action === 'jump' ? 0.4 : action === 'ko' || action === 'victory' ? 0.8 : action === 'takeoff' || action === 'land' ? 0.06 : 0.2;
  const fighter = { id, action, actionElapsed: elapsed, facing: 1, x: 50, y: action === 'jump' ? 7 : 0, velocityY: action === 'jump' ? 6 : 0 };
  const p = sampleFighterPose(id, action, elapsed);
  const source = renderToStaticMarkup(React.createElement(FighterRig, { fighter, reduceMotion: false, pixelsPerWorldUnit: 1 / RIG_SCALE }), { identifierPrefix: `${id}-${action}` });
  if (!Number.isFinite(p.head.x)) throw new Error('Invalid pose');
  cards.push(`<article><h2>${id.replace('roblox_', '')} · ${action}</h2>${source}</article>`);
}
fs.writeFileSync(path.join(output, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Fighter skin QA</title><style>body{margin:24px;background:#111827;color:#e5e7eb;font:14px system-ui}h1{font-size:22px}p{color:#aab4c6}.grid{display:grid;grid-template-columns:repeat(6,280px);gap:12px}article{background:radial-gradient(ellipse at 50% 80%,#32445c,#172132 70%);border:1px solid #43516b;border-radius:12px;overflow:hidden}h2{margin:10px;font-size:13px}svg{display:block}</style><h1>Articulated texture QA — source-component poses</h1><p>Diagnostic SVG renderer, not a game screenshot. Native clipping and frame rate require separate checks.</p><section class="grid">${cards.join('')}</section></html>`);
console.log(`Rendered ${cards.length} source-component poses in ${output}`);

// Exercise real foot planting and jump height, not isolated pose samples.
const { newRealTimeFight, stepRealTimeFight, resetFighterFootwork } = load('utils/fightingGame');
// A single continuous exchange through the same fixed-step engine as Battle.
const { ContactSpark } = load('components/questblox/ContactSpark');
const { fighterDrawOrder } = load('utils/fighterPresentation');
const scenarios = ['exchange', 'miss', 'block', 'hit', 'kick-hit', 'kick-miss'];
for (const scenario of scenarios) {
  const full = scenario === 'exchange';
  const kick = scenario.startsWith('kick-');
  let fight = newRealTimeFight('roblox_noob', 'roblox_ninja');
  fight.phase = 'fighting';
  fight.fighters[0].x = 42;
  fight.fighters[1].x = full ? 65 : scenario.endsWith('miss') ? 69 : 58;
  fight.fighters.forEach(resetFighterFootwork);
  const frames = [], contacts = [];
  for (let tick = 0; tick < (full ? 260 : 54); tick++) {
    const rookie = { move: full && ((tick >= 27 && tick < 52) || (tick >= 131 && tick < 143)) ? 1 : 0, block: false };
    const ninja = { move: 0, block: full ? tick >= 45 && tick < 79 : scenario === 'block' };
    if (full ? [2, 54, 145].includes(tick) : !kick && tick === 10) rookie.attack = 'jab';
    if ((full && tick === 86) || (kick && tick === 10)) ninja.attack = 'kick';
    if (full && tick === 182) rookie.jump = true;
    const serial = fight.eventSerial;
    fight = stepRealTimeFight(fight, [rookie, ninja], 1 / 60);
    if (serial !== fight.eventSerial) contacts.push([tick, fight.event.action, fight.event.blocked]);
    const images = fighterDrawOrder(fight.fighters).map(side => {
      const fighter = fight.fighters[side];
      const image = renderToStaticMarkup(React.createElement(FighterRig, {
        fighter, reduceMotion: false, pixelsPerWorldUnit: 1 / RIG_SCALE,
      }), { identifierPrefix: `exchange-${side}-${tick}` });
      return `<div class="actor" style="left:${(fighter.x - 50) / RIG_SCALE + 180}px">${image}</div>`;
    });
    const event = fight.event;
    if (event && tick - contacts[contacts.length - 1][0] < 8) {
      const spark = renderToStaticMarkup(React.createElement(ContactSpark, { blocked: event.blocked, heavy: false, color: '#ffc960' }));
      images.push(`<div class="spark" style="left:${(event.x - 50) / RIG_SCALE + 180}px;bottom:${36 - event.y / RIG_SCALE}px">${spark}</div>`);
    }
    frames.push(`<template>${images.join('')}</template>`);
  }
  const actual = contacts.map(c => c[2] ? 'block' : c[1]).join(',');
  const expected = full ? 'block,kick,jab' : scenario === 'kick-hit' ? 'kick' : scenario === 'hit' ? 'jab' : scenario === 'block' ? 'block' : '';
  if (actual !== expected || fight.fighters.some(f => f.y > 0)) throw new Error(`${scenario} produced ${actual}, expected ${expected}`);
  console.log(scenario, contacts);
  const contactFrame = contacts[0]?.[0] ?? (kick ? 22 : 15);
  fs.writeFileSync(path.join(output, scenario + '.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rookie vs Ninja</title>
<style>*{box-sizing:border-box}body{background:#101927;font:16px system-ui;color:#eee;margin:16px}main{max-width:420px}.stage{position:relative;overflow:hidden;width:100%;height:250px;background:linear-gradient(#192939,#354b60 85%,#4b5c67 86%,#27384a)}.world{position:absolute;left:calc(50% - 180px);width:360px;height:100%}.actor{position:absolute;bottom:16px;transform:translateX(-50%);width:280px;height:280px}.spark{position:absolute;height:74px;transform:translate(-50%,50%) scale(.5)}.plain .spark,.plain .actor polygon[opacity]{display:none}button,select{padding:6px}button,label,input,select{margin:4px 0}input[type=range]{width:100%}</style>
<main><h1>Rookie vs Ninja</h1><select aria-label="Scene">${scenarios.map((s,i)=>`<option value="${s}" ${s===scenario?'selected':''}>${['Full exchange','Jab · Miss','Jab · Block','Jab · Hit','Ninja kick · Hit','Ninja kick · Miss'][i]}</option>`).join('')}</select>
<div class="stage plain"><div class="world"></div></div><input type="range" aria-label="Replay tick" min="0" max="${frames.length-1}" value="0">
<button id="play">Pause</button> <button id="prev" aria-label="Previous tick">−1</button> <button id="next" aria-label="Next tick">+1</button> <button id="contact">Strike frame</button> <label><input id="fx" type="checkbox"> Effects</label></main>
${frames.join('')}
<script>const frames=[...document.querySelectorAll('template')],world=document.querySelector('.world'),slider=document.querySelector('[type=range]'),play=document.querySelector('#play');
let current=-1,paused=false,start=performance.now();
function draw(i){if(i===current)return;current=i;world.replaceChildren(frames[i].content.cloneNode(true));slider.value=i}
function seek(i){paused=true;play.textContent='Play';draw(Math.max(0,Math.min(frames.length-1,i)))}
function loop(time){if(!paused)draw(Math.floor(Math.max(0,time-start)*60/1000)%frames.length);requestAnimationFrame(loop)}
slider.oninput=()=>seek(Number(slider.value));
document.querySelector('#prev').onclick=()=>seek(current-1);
document.querySelector('#next').onclick=()=>seek(current+1);
document.querySelector('#contact').onclick=()=>seek(${contactFrame});
document.querySelector('#fx').onchange=e=>world.parentElement.classList.toggle('plain',!e.target.checked);
document.querySelector('select').onchange=e=>location.href=e.target.value+'.html';
play.onclick=()=>{paused=!paused;play.textContent=paused?'Play':'Pause';start=performance.now()-current*1000/60};
draw(0);requestAnimationFrame(loop)</script></html>`);
}
for (const fighterId of Object.keys(FIGHTER_ATLASES)) {
const motionCards = ['walk', 'kick', 'jump', 'jab', 'special'].map(action => {
  let state = newRealTimeFight(fighterId, 'roblox_ninja');
  state.phase = 'fighting'; state.phaseTime = 0;
  state.fighters[0].x = 25; state.fighters[1].x = 90;
  state.fighters[0].energy = 100;
  state.fighters.forEach(resetFighterFootwork);
  const frames = [];
  for (let tick = 0; tick < 96; tick++) {
    const input = { move: action === 'walk' && tick < 60 ? 1 : 0, block: false,
      ...(tick === 8 && ['kick', 'jab', 'special'].includes(action) ? { attack: action } : {}),
      ...(tick === 8 && action === 'jump' ? { jump: true } : {}) };
    state = stepRealTimeFight(state, [input, { move: 0, block: false }], 1 / 60);
    if (tick % 2 === 0) frames.push(`<div class="frame" ${tick ? 'hidden' : ''}>${renderToStaticMarkup(React.createElement(FighterRig, {
      fighter: state.fighters[0], reduceMotion: false, pixelsPerWorldUnit: 1 / RIG_SCALE,
    }), { identifierPrefix: `${action}-${tick}` })}</div>`);
  }
  return `<article><h2>${action}</h2>${frames.join('')}</article>`;
});
const motionPage = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Roster rig motion QA</title>
<style>body{background:#111827;color:#eee;font:16px system-ui;margin:24px}.clips{display:flex;gap:16px;flex-wrap:wrap}article{background:#233146;border-radius:12px;padding:12px}svg{width:340px;height:340px}.frame[hidden]{display:none}button,select,input{padding:12px;margin-bottom:16px}input{width:60px}</style>
<h1>Original ${fighterId.replace('roblox_', '')} — rig movement</h1>
<p>Diagnostic replay of the real simulation and renderer: walking, kicking, jumping, punching and weapon attacks. Not a live match.</p>
<label>Character <select id="fighter">${Object.keys(FIGHTER_ATLASES).map(id => `<option value="motion-${id}.html" ${id === fighterId ? 'selected' : ''}>${id.replace('roblox_', '')}</option>`).join('')}</select></label>
<button id="pause">Pause / resume</button> <label>Frame <input id="frame" type="number" min="0" max="47" value="0"></label>
<button id="next">Next frame</button><div class="clips">${motionCards.join('')}</div>
<script>
let frame=0, paused=false;
const frameInput=document.getElementById('frame');
const clips=Array.from(document.querySelectorAll('article')).map(card=>Array.from(card.querySelectorAll('.frame')));
function showFrame(){clips.forEach(frames=>frames.forEach((el,i)=>{el.hidden=i!==frame}));frameInput.value=frame;}
document.getElementById('fighter').onchange=e=>{location.href=e.target.value};
document.getElementById('pause').onclick=()=>{paused=!paused};
frameInput.oninput=()=>{paused=true;frame=Math.max(0,Math.min(47,Math.round(Number(frameInput.value)||0)));showFrame()};
document.getElementById('next').onclick=()=>{paused=true;frame=(frame+1)%48;showFrame()};
setInterval(()=>{if(paused)return;frame=(frame+1)%48;showFrame()},1000/30);
</script></html>`;
fs.writeFileSync(path.join(output, `motion-${fighterId}.html`), motionPage);
if (fighterId === 'roblox_noob') fs.writeFileSync(path.join(output, 'motion.html'), motionPage);
}
