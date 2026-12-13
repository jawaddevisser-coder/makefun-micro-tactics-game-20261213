// Campaign progress in localStorage: stars per mission, best endless wave.
// Guarded so the game still runs where storage is unavailable.

const SAVE_KEY = 'the-ninth-bell-save-v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage unavailable: play without saving */ }
  return { stars: {}, unlocked: 1, bestWave: 0 };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch (err) { /* storage unavailable */ }
}

export function recordMissionResult(progress, missionIndex, missionId, stars) {
  progress.stars[missionId] = Math.max(progress.stars[missionId] || 0, stars);
  progress.unlocked = Math.max(progress.unlocked, Math.min(8, missionIndex + 2));
  saveProgress(progress);
  return progress;
}

export function recordEndlessWave(progress, wave) {
  progress.bestWave = Math.max(progress.bestWave || 0, wave);
  saveProgress(progress);
  return progress;
}
