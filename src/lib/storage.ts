import type { AppState } from '../types';
import { uid } from './utils';

const KEY = 'dice-rpg-state-v1';

export function defaultState(): AppState {
  const partyId = uid();
  return {
    parties: [{ id: partyId, name: 'Partie 1', createdAt: Date.now(), archivedAt: null }],
    currentPartyId: partyId,
    rolls: [],
    sheet: [],
    settings: {
      bgColor: '#1b1410',
      diceColor: '#c8a24b',
      fontFamily: 'Cinzel, serif',
      bgImage: null,
    },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as AppState;
    const defaults = defaultState();
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...parsed.settings },
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable: keep app running with in-memory state
  }
}
