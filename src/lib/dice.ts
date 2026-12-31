import type { DieType, RollResult } from '../types';

export const DIE_TYPES: DieType[] = [4, 6, 8, 10, 12, 20, 100];

export function rollDie(type: DieType): RollResult {
  if (type === 100) {
    const tensRaw = 1 + Math.floor(Math.random() * 10);
    const units = 1 + Math.floor(Math.random() * 10);
    const tens = tensRaw % 10;
    const value = tens * 10 + units;
    return { type, value, tens, units, detail: `d10:${tensRaw} + d10:${units}` };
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
