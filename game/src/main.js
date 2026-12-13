// THE NINTH BELL — entry point. Owns the screen state (campaign / battle),
// selection, targeting, the enemy-phase playback and every button action.

import { MISSIONS, makeSkirmishMission, makeEndlessMission } from './data-missions.js';
import { abilityById } from './data-heroes.js';
import { createBattle, moveUnit, undoMove, basicAttack, useAbility, abilityReady,
  enemyPhaseSteps, startPlayerRound, checkBattleEnd, heroCanAct, logLine } from './engine.js';
import { reachableTiles, attackTilesFrom, abilityAreaTiles, pathTo, unitAt } from './pathfinding.js';
import { previewAttack, effectiveRange } from './combat.js';
import { terrainIdAt, manhattan } from './terrain.js';
import { drawBackdrop, drawBoard, tileAtPixel } from './render-board.js';
import { drawTopBar, drawUnitCard, drawPreviewCard, drawTerrainCard, drawBattleLog,
  drawAbilityBar, drawCampaign, drawHelpOverlay, drawEndOverlay, missionNodePos } from './render-ui.js';
import { attachPointer, attachKeyboard } from './input.js';
import { loadProgress, recordMissionResult, recordEndlessWave } from './save.js';
import { ensureAudio, toggleMute, isMuted, playBell, playStrike, playSplash, playHeal, playSelect, playMiss } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'campaign',
  progress: loadProgress(),
  battle: null,
  missionIndex: 0,
  buttons: [],
  view: freshView(),
  undo: null,
  enemyTimer: null,
};

function freshView() {
  return { selectedId: null, cursor: { x: 1, y: 4 }, hoverTile: null, armedAbility: null,
    aimTile: null, moveTiles: null, attackTiles: null, abilityTiles: null, path: null,
    canUndo: false, showIntents: true, help: false, hoverMission: 0, muted: false,
    previewTargetId: null };
}

function selectedUnit() {
  if (!state.battle) return null;
  return state.battle.units.find((u) => u.id === state.view.selectedId && u.hp > 0) || null;
}

function refreshOverlays() {
  const view = state.view;
  view.moveTiles = null; view.attackTiles = null; view.abilityTiles = null; view.path = null;
  const unit = selectedUnit();
  if (!unit || unit.side !== 'hero' || state.battle.phase !== 'player' || state.battle.result) return;
  if (view.armedAbility) {
    const ability = abilityById(view.armedAbility);
    const aim = view.aimTile || view.cursor;
    view.abilityTiles = abilityAreaTiles(state.battle, ability.shape, unit.x, unit.y, aim.x, aim.y);
    return;
  }
  if (!unit.moved && !unit.acted) view.moveTiles = reachableTiles(state.battle, unit);
  if (!unit.acted) view.attackTiles = attackTilesFrom(state.battle, unit, effectiveRange(state.battle, unit) - unit.range);
  if (view.moveTiles && view.hoverTile) {
    view.path = pathTo(view.moveTiles, view.hoverTile.x, view.hoverTile.y);
  }
}

function selectUnit(unit) {
  state.view.selectedId = unit ? unit.id : null;
  state.view.armedAbility = null;
  state.view.aimTile = null;
  if (unit) state.view.cursor = { x: unit.x, y: unit.y };
  refreshOverlays();
  render();
}

function startBattle(mission, mode, missionIndex = 0) {
  const seed = mode === 'campaign' ? 100 + missionIndex : (Date.now() % 100000);
  state.battle = createBattle(mission, seed, mode);
  state.missionIndex = missionIndex;
  state.screen = 'battle';
  state.view = freshView();
  state.undo = null;
  const first = state.battle.units.find((u) => u.side === 'hero');
  selectUnit(first);
  playBell();
}

function afterAction() {
  const battle = state.battle;
  checkBattleEnd(battle);
  if (battle.result === 'won' && battle.mode === 'campaign') {
    recordMissionResult(state.progress, state.missionIndex, battle.mission.id, battle.stars);
  }
  if (battle.mode === 'endless') recordEndlessWave(state.progress, battle.wave);
  const unit = selectedUnit();
  if (unit && unit.acted) {
    const next = battle.units.find((u) => heroCanAct(u));
    if (next && battle.phase === 'player' && !battle.result) { selectUnit(next); return; }
  }
  refreshOverlays();
  render();
}

function tryMoveOrAttack(tile) {
  const battle = state.battle;
  const unit = selectedUnit();
  if (!unit || battle.phase !== 'player' || battle.result) return;
  const occupant = unitAt(battle, tile.x, tile.y);
  if (state.view.armedAbility) {
    const ability = abilityById(state.view.armedAbility);
    const dist = manhattan(unit.x, unit.y, tile.x, tile.y);
    const inRange = ability.target === 'self' || dist <= ability.range;
    if (inRange && abilityReady(unit, ability.id)) {
      useAbility(battle, unit, ability.id, tile.x, tile.y);
      state.view.armedAbility = null;
      state.undo = null; state.view.canUndo = false;
      if (ability.power < 0 || ability.status === 'shielded') playHeal(); else playStrike();
      afterAction();
    }
    return;
  }
  if (occupant && occupant.side === 'enemy' && !unit.acted
      && manhattan(unit.x, unit.y, occupant.x, occupant.y) <= effectiveRange(battle, unit)) {
    const before = occupant.hp;
    const result = basicAttack(battle, unit, occupant);
    if (result.hit) playStrike(); else playMiss();
    if (occupant.hp < before) playSplash();
    state.undo = null; state.view.canUndo = false;
    afterAction();
    return;
  }
  if (occupant && occupant.side === 'hero') { selectUnit(occupant); playSelect(); return; }
  if (!unit.moved && !unit.acted) {
    const result = moveUnit(battle, unit, tile.x, tile.y);
    if (result.ok) {
      state.undo = { unitId: unit.id, undo: result.undo };
      state.view.canUndo = true;
      state.view.cursor = { x: tile.x, y: tile.y };
      playSplash();
      afterAction();
    }
  }
}

function endTurn() {
  const battle = state.battle;
  if (!battle || battle.phase !== 'player' || battle.result) return;
  battle.phase = 'enemy';
  state.view.armedAbility = null;
  state.undo = null; state.view.canUndo = false;
  logLine(battle, 'The revenants move — intents resolve.');
  render();
  const steps = enemyPhaseSteps(battle);
  let i = 0;
  const playStep = () => {
    if (i < steps.length && !battle.result) {
      steps[i]();
      i += 1;
      playStrike();
      render();
      state.enemyTimer = setTimeout(playStep, 520);
    } else {
      checkBattleEnd(battle);
      if (!battle.result) {
        startPlayerRound(battle);
        const first = battle.units.find((u) => heroCanAct(u));
        if (first) selectUnit(first);
        playBell();
      }
      afterAction();
    }
  };
  state.enemyTimer = setTimeout(playStep, 420);
}

function doAction(action) {
  ensureAudio();
  if (action.startsWith('mission:')) {
    const i = Number(action.split(':')[1]);
    startBattle(MISSIONS[i], 'campaign', i);
  } else if (action === 'skirmish') {
    startBattle(makeSkirmishMission(Math.random), 'skirmish');
  } else if (action === 'endless') {
    startBattle(makeEndlessMission(), 'endless');
  } else if (action === 'campaign' || action === 'retreat') {
    if (state.enemyTimer) clearTimeout(state.enemyTimer);
    state.screen = 'campaign';
    state.view = freshView();
    render();
  } else if (action === 'again') {
    const b = state.battle;
    if (b.mode === 'campaign') startBattle(MISSIONS[state.missionIndex], 'campaign', state.missionIndex);
    else if (b.mode === 'skirmish') startBattle(makeSkirmishMission(Math.random), 'skirmish');
    else startBattle(makeEndlessMission(), 'endless');
  } else if (action === 'endTurn') endTurn();
  else if (action === 'undo') {
    if (state.undo) {
      const unit = state.battle.units.find((u) => u.id === state.undo.unitId);
      if (unit) undoMove(state.battle, unit, state.undo.undo);
      state.undo = null; state.view.canUndo = false;
      refreshOverlays(); render();
    }
  } else if (action === 'help') { state.view.help = !state.view.help; render(); }
  else if (action === 'mute') { state.view.muted = toggleMute(); render(); }
  else if (action.startsWith('ability:')) {
    const abilityId = action.split(':')[1];
    const unit = selectedUnit();
    if (unit && abilityReady(unit, abilityId) && !unit.acted) {
      const ability = abilityById(abilityId);
      if (ability.target === 'self') {
        useAbility(state.battle, unit, abilityId, unit.x, unit.y);
        state.undo = null; state.view.canUndo = false;
        playBell();
        afterAction();
      } else {
        state.view.armedAbility = state.view.armedAbility === abilityId ? null : abilityId;
        state.view.aimTile = { ...state.view.cursor };
        refreshOverlays(); render();
      }
    }
  }
}

function onPress(point) {
  ensureAudio();
  for (const button of state.buttons) {
    if (!button.disabled && point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
      doAction(button.action);
      return;
    }
  }
  if (state.screen !== 'battle' || state.view.help) return;
  const tile = tileAtPixel(point.x, point.y);
  if (tile.x < 0 || tile.y < 0 || tile.x >= state.battle.width || tile.y >= state.battle.height) return;
  state.view.cursor = tile;
  state.view.aimTile = tile;
  const occupant = unitAt(state.battle, tile.x, tile.y);
  const unit = selectedUnit();
  if (occupant && occupant.side === 'hero' && !state.view.armedAbility
      && (!unit || occupant.id !== unit.id)) {
    selectUnit(occupant);
    playSelect();
    return;
  }
  if (occupant && occupant.side === 'enemy' && (!unit || unit.acted)) {
    selectUnit(occupant);
    return;
  }
  tryMoveOrAttack(tile);
  refreshOverlays();
  render();
}

function onHover(point) {
  if (state.screen === 'campaign') {
    let hover = state.view.hoverMission;
    MISSIONS.forEach((m, i) => {
      const p = missionNodePos(i);
      if (Math.hypot(point.x - p.x, point.y - p.y) < 36) hover = i;
    });
    if (hover !== state.view.hoverMission) { state.view.hoverMission = hover; render(); }
    return;
  }
  if (!state.battle) return;
  const tile = tileAtPixel(point.x, point.y);
  if (tile.x < 0 || tile.y < 0 || tile.x >= state.battle.width || tile.y >= state.battle.height) return;
  state.view.hoverTile = tile;
  state.view.aimTile = tile;
  const occupant = unitAt(state.battle, tile.x, tile.y);
  state.view.previewTargetId = occupant && occupant.side === 'enemy' ? occupant.id : null;
  refreshOverlays();
  render();
}

function onKey(action) {
  ensureAudio();
  if (action === 'help') { doAction('help'); return; }
  if (action === 'mute') { doAction('mute'); return; }
  if (state.screen !== 'battle') return;
  const view = state.view;
  const battle = state.battle;
  if (action.startsWith('cursor')) {
    const d = { cursorUp: [0, -1], cursorDown: [0, 1], cursorLeft: [-1, 0], cursorRight: [1, 0] }[action];
    view.cursor.x = Math.max(0, Math.min(battle.width - 1, view.cursor.x + d[0]));
    view.cursor.y = Math.max(0, Math.min(battle.height - 1, view.cursor.y + d[1]));
    view.hoverTile = { ...view.cursor };
    view.aimTile = { ...view.cursor };
    const occupant = unitAt(battle, view.cursor.x, view.cursor.y);
    view.previewTargetId = occupant && occupant.side === 'enemy' ? occupant.id : null;
    refreshOverlays(); render();
  } else if (action === 'confirm') {
    const occupant = unitAt(battle, view.cursor.x, view.cursor.y);
    const unit = selectedUnit();
    if (occupant && occupant.side === 'hero' && !view.armedAbility && (!unit || occupant.id !== unit.id)) selectUnit(occupant);
    else { tryMoveOrAttack({ ...view.cursor }); refreshOverlays(); render(); }
  } else if (action === 'nextKeeper') {
    const heroes = battle.units.filter((u) => heroCanAct(u));
    if (heroes.length) {
      const idx = heroes.findIndex((u) => u.id === view.selectedId);
      selectUnit(heroes[(idx + 1) % heroes.length]);
    }
  } else if (action === 'abilitySlot1' || action === 'abilitySlot2') {
    const unit = selectedUnit();
    if (unit && unit.side === 'hero') {
      const abilityId = unit.abilities[action === 'abilitySlot1' ? 0 : 1];
      if (abilityId) doAction('ability:' + abilityId);
    }
  } else if (action === 'endTurn') endTurn();
  else if (action === 'undo') doAction('undo');
  else if (action === 'cancel') {
    view.armedAbility = null;
    refreshOverlays(); render();
  }
}

function render() {
  state.buttons = [];
  drawBackdrop(ctx);
  if (state.screen === 'campaign') {
    drawCampaign(ctx, state.progress, state.buttons, state.view);
    if (state.view.help) drawHelpOverlay(ctx, state.buttons);
    return;
  }
  const battle = state.battle;
  const view = state.view;
  drawTopBar(ctx, battle, view);
  drawBoard(ctx, battle, view);
  const inspected = unitAt(battle, view.cursor.x, view.cursor.y) || selectedUnit();
  drawUnitCard(ctx, battle, inspected, view);
  const unit = selectedUnit();
  const previewTarget = view.previewTargetId
    ? battle.units.find((u) => u.id === view.previewTargetId && u.hp > 0) : null;
  if (unit && unit.side === 'hero' && previewTarget
      && manhattan(unit.x, unit.y, previewTarget.x, previewTarget.y) <= effectiveRange(battle, unit) + 3) {
    const ability = view.armedAbility ? abilityById(view.armedAbility) : null;
    const power = ability && ability.power > 0 ? ability.power : null;
    drawPreviewCard(ctx, previewAttack(battle, unit, previewTarget, power), unit, previewTarget);
  } else {
    drawTerrainCard(ctx, terrainIdAt(battle, view.cursor.x, view.cursor.y) || 'stone');
  }
  drawBattleLog(ctx, battle);
  drawAbilityBar(ctx, battle, view, state.buttons);
  if (view.help) drawHelpOverlay(ctx, state.buttons);
  else if (battle.result) drawEndOverlay(ctx, battle, state.buttons);
}

// Boot: a ?shot= scene for screenshots, otherwise the campaign map.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const scene = setupShot(shot, Number(params.get('seed') || 7));
  state.screen = scene.screen;
  if (scene.progress) state.progress = scene.progress;
  if (scene.hoverMission !== undefined) state.view.hoverMission = scene.hoverMission;
  if (scene.battle) {
    state.battle = scene.battle;
    state.view.selectedId = scene.selectedId;
    state.view.armedAbility = scene.armedAbility || null;
    state.view.aimTile = scene.aimTile || null;
    state.view.cursor = scene.cursor || { x: 1, y: 4 };
    state.view.hoverTile = state.view.cursor;
    state.view.previewTargetId = scene.previewTargetId || null;
    refreshOverlays();
  }
} else {
  const tutorialSeen = state.progress.unlocked > 1;
  if (!tutorialSeen) state.view.help = false;
}

attachPointer(canvas, { onPress, onHover });
attachKeyboard({ onKey });
render();
