import { useEffect, useState } from 'react';
import RollPanel from './components/RollPanel';
import History from './components/History';
import CharacterSheet from './components/CharacterSheet';
import SettingsPanel from './components/SettingsPanel';
import PartyNameInput from './components/PartyNameInput';
import { loadState, saveState } from './lib/storage';
import { uid } from './lib/utils';
import type { AppState, Party, RollResult, Settings, SheetBlock } from './types';

type Tab = 'roll' | 'history' | 'sheet' | 'settings';

const TABS: [Tab, string][] = [
  ['roll', 'Lancer'],
  ['history', 'Historique'],
  ['sheet', 'Personnage'],
  ['settings', 'Réglages'],
];

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [tab, setTab] = useState<Tab>('roll');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentParty =
    state.parties.find((party) => party.id === state.currentPartyId) ?? state.parties[0];

  function newParty() {
    setState((current) => {
      const party: Party = {
        id: uid(),
        name: `Partie ${current.parties.length + 1}`,
        createdAt: Date.now(),
        archivedAt: null,
      };
      return {
        ...current,
        parties: [
          ...current.parties.map((p) =>
            p.id === current.currentPartyId ? { ...p, archivedAt: null } : p,
          ),
          party,
        ],
        currentPartyId: party.id,
      };
    });
  }

  function openParty(id: string) {
    setTab('roll');
    setState((current) => ({
      ...current,
      currentPartyId: id,
      parties: current.parties.map((party) =>
        party.id === id ? { ...party, archivedAt: null } : party,
      ),
    }));
  }

  function renameParty(id: string, name: string) {
    setState((current) => ({
      ...current,
      parties: current.parties.map((party) => (party.id === id ? { ...party, name } : party)),
    }));
  }

  function addRoll(results: RollResult[]) {
    setState((current) => ({
      ...current,
      rolls: [
        ...current.rolls,
        { id: uid(), partyId: current.currentPartyId, timestamp: Date.now(), results },
      ],
    }));
  }

  function updateSettings(patch: Partial<Settings>) {
    setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }

  function updateSheet(blocks: SheetBlock[]) {
    setState((current) => ({ ...current, sheet: blocks }));
  }

  return (
    <div
      className="app"
      style={{
        backgroundColor: state.settings.bgColor,
        backgroundImage: state.settings.bgImage ? `url(${state.settings.bgImage})` : undefined,
        fontFamily: state.settings.fontFamily,
      }}
    >
      <header className="app-header">
        <h1>
          🎲 Dés &amp; Légendes <span className="alpha">alpha</span>
        </h1>
        <div className="party-bar">
          {currentParty && (
            <PartyNameInput
              value={currentParty.name}
              onRename={(name) => renameParty(currentParty.id, name)}
            />
          )}
          <button className="btn" onClick={newParty}>
            + Nouvelle partie
          </button>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'roll' && <RollPanel diceColor={state.settings.diceColor} onRoll={addRoll} />}
        {tab === 'history' && (
          <History
            parties={state.parties}
            rolls={state.rolls}
            currentPartyId={state.currentPartyId}
            onRenameParty={renameParty}
            onOpenParty={openParty}
          />
        )}
        {tab === 'sheet' && <CharacterSheet blocks={state.sheet} onChange={updateSheet} />}
        {tab === 'settings' && <SettingsPanel settings={state.settings} onChange={updateSettings} />}
      </main>
    </div>
  );
}
