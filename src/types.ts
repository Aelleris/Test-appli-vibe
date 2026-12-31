export type DieType = 4 | 6 | 8 | 10 | 12 | 20 | 100;

export interface RollResult {
  type: DieType;
  value: number;
  tens?: number;
  units?: number;
  detail?: string;
}

export interface RollEntry {
  id: string;
  partyId: string;
  timestamp: number;
  results: RollResult[];
}

export interface Party {
  id: string;
  name: string;
  createdAt: number;
  archivedAt: number | null;
}

export interface SheetBlock {
  id: string;
  title: string;
  content: string;
}

export interface Settings {
  bgColor: string;
  diceColor: string;
  fontFamily: string;
  bgImage: string | null;
}

export interface AppState {
  parties: Party[];
  currentPartyId: string;
  rolls: RollEntry[];
  sheet: SheetBlock[];
  settings: Settings;
}
