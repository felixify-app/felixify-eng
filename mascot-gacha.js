import { MASCOT_CATALOG, RARITY_CONFIG } from "./mascot-catalog.js";

export const STORAGE_KEY = "felixify_mascot_v1";
const REWARD_LOG_KEY = "felixify_quiz_rewards_v1";

export function loadMascotState() {
  const defaultOwned = MASCOT_CATALOG.filter((m) => m.unlockedByDefault).map((m) => m.id);
  const fallback = {
    tickets: 0,
    dust: 0,
    pity: 0,
    equipped: "mam-non",
    owned: defaultOwned.length ? defaultOwned : ["co-ban", "mam-non"],
    pos: null,
    lastRewardText: "",
  };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    const owned = Array.from(new Set([...fallback.owned, ...(Array.isArray(raw?.owned) ? raw.owned : [])]));
    const equipped = owned.includes(raw?.equipped) ? raw.equipped : fallback.equipped;
    return {
      ...fallback,
      ...(raw || {}),
      tickets: Math.max(0, Number(raw?.tickets) || 0),
      dust: Math.max(0, Number(raw?.dust) || 0),
      pity: Math.max(0, Number(raw?.pity) || 0),
      owned,
      equipped,
    };
  } catch {
    return fallback;
  }
}

export function saveMascotState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function notifyMascotUpdated(state) {
  window.dispatchEvent(new CustomEvent("felixify:mascot-updated", { detail: state }));
}

export function rewardQuizOnce(sessionId, accuracy = 100) {
  const id = String(sessionId || `quiz-${Date.now()}`);
  if (Number(accuracy) < 50) return null;

  let claimed = [];
  try {
    claimed = JSON.parse(localStorage.getItem(REWARD_LOG_KEY) || "[]");
  } catch {
    claimed = [];
  }
  if (claimed.includes(id)) return null;

  claimed.push(id);
  localStorage.setItem(REWARD_LOG_KEY, JSON.stringify(claimed.slice(-300)));

  const ticketsGain = accuracy >= 90 ? 2 : 1;
  const dustGain = accuracy >= 90 ? 30 : 20;

  const state = loadMascotState();
  state.tickets += ticketsGain;
  state.dust += dustGain;
  state.lastRewardText = `+${ticketsGain} Vé & +${dustGain} Bụi nhận được từ Quiz vừa hoàn thành!`;
  saveMascotState(state);
  notifyMascotUpdated(state);
  return state;
}

function rollWeightedMascot(pool) {
  const total = pool.reduce((sum, item) => sum + (RARITY_CONFIG[item.rarity]?.weight || 10), 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= RARITY_CONFIG[item.rarity]?.weight || 10;
    if (r <= 0) return item;
  }
  return pool[pool.length - 1];
}

export function spinMascotGacha() {
  const state = loadMascotState();
  if (state.tickets < 1) {
    state.lastRewardText = "Hết vé rồi, làm quiz để nhận thêm.";
    saveMascotState(state);
    notifyMascotUpdated(state);
    return { ok: false, state };
  }

  state.tickets -= 1;
  state.pity += 1;

  const locked = MASCOT_CATALOG.filter((m) => !state.owned.includes(m.id));
  const pool = locked.length && state.pity >= 10 ? locked : MASCOT_CATALOG;
  const picked = rollWeightedMascot(pool);

  let isNew = false;
  if (!state.owned.includes(picked.id)) {
    state.owned.push(picked.id);
    state.equipped = picked.id;
    state.pity = 0;
    isNew = true;
    state.lastRewardText = `Mở khoá mới: ${picked.name} (${picked.rarity})!`;
  } else {
    state.dust += 25;
    state.lastRewardText = `Trùng ${picked.name}, hoàn +25 Bụi.`;
  }

  saveMascotState(state);
  notifyMascotUpdated(state);
  return { ok: true, isNew, picked, state };
}

export function exchangeDustToTicket(cost = 50) {
  const state = loadMascotState();
  if (state.dust < cost) {
    state.lastRewardText = `Chưa đủ ${cost} Bụi để đổi vé.`;
    saveMascotState(state);
    notifyMascotUpdated(state);
    return { ok: false, state };
  }

  state.dust -= cost;
  state.tickets += 1;
  state.lastRewardText = `Đã đổi ${cost} Bụi → 1 Vé.`;
  saveMascotState(state);
  notifyMascotUpdated(state);
  return { ok: true, state };
}

export function equipMascot(id) {
  const state = loadMascotState();
  if (!state.owned.includes(id)) return state;
  state.equipped = id;
  saveMascotState(state);
  notifyMascotUpdated(state);
  return state;
}

if (!window.__felixifyQuizBound) {
  window.__felixifyQuizBound = true;
  window.addEventListener("felixify:quiz-complete", (e) => {
    const { sessionId, accuracy = 100 } = e.detail || {};
    rewardQuizOnce(sessionId, accuracy);
  });
}

window.FelixifyMascot = {
  getState: loadMascotState,
  rewardQuizOnce,
  spin: spinMascotGacha,
  exchange: exchangeDustToTicket,
  equip: equipMascot,
};