import type { DieType, RollResult } from '../types';

export const DIE_TYPES: DieType[] = [4, 6, 8, 10, 12, 20, 100];

export function rollDie(type: DieType): RollResult {
  if (type === 100) {
    const tensRaw = 1 + Math.floor(Math.random() * 10);
    const unitsRaw = 1 + Math.floor(Math.random() * 10);
    const tens = tensRaw % 10;
    const value = tens * 10 + unitsRaw;
    return { type, value, detail: `d10:${tensRaw} + d10:${unitsRaw}` };
  }
  return { type, value: 1 + Math.floor(Math.random() * type) };
}

export function rollSelection(selection: Partial<Record<DieType, number>>): RollResult[] {
  const results: RollResult[] = [];
  for (const type of DIE_TYPES) {
    const count = selection[type] ?? 0;
    for (let i = 0; i < count; i++) {
      results.push(rollDie(type));
    }
  }
  return results;
}
