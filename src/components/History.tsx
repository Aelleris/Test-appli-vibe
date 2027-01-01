import type { Party, RollEntry } from '../types';
import PartyNameInput from './PartyNameInput';

interface Props {
  parties: Party[];
  rolls: RollEntry[];
  currentPartyId: string;
  onRenameParty: (id: string, name: string) => void;
}

export default function History({ parties, rolls, currentPartyId, onRenameParty }: Props) {
  const sortedParties = [...parties].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <section className="panel">
      <h2>Historique des lancers</h2>
      {sortedParties.map((party) => {
        const partyRolls = rolls
          .filter((roll) => roll.partyId === party.id)
          .sort((a, b) => b.timestamp - a.timestamp);
        const isCurrent = party.id === currentPartyId;
        return (
          <details key={party.id} className="party" open={isCurrent}>
            <summary>
              <strong>{party.name}</strong>
              {isCurrent ? (
                <span className="badge">En cours</span>
              ) : (
                <span className="badge muted">Archivée</span>
              )}
              <span className="muted">
                {partyRolls.length} lancer(s) — {new Date(party.createdAt).toLocaleDateString()}
              </span>
            </summary>
            <label className="party-name-field">
              Nom de la partie
              <PartyNameInput
                value={party.name}
                onRename={(name) => onRenameParty(party.id, name)}
              />
            </label>
            {partyRolls.length === 0 ? (
              <p className="muted">Aucun lancer pour le moment.</p>
            ) : (
              <ul className="roll-list">
                {partyRolls.map((roll) => (
                  <li key={roll.id}>
                    <span className="muted">{new Date(roll.timestamp).toLocaleTimeString()}</span>
                    <span className="chips">
                      {roll.results.map((result, index) => (
                        <span className="chip" key={index}>
                          D{result.type}: <strong>{result.value}</strong>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </details>
        );
      })}
    </section>
  );
}
