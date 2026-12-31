import { useMemo, useState } from 'react';
import DiceTray3D from './DiceTray3D';
import { DIE_TYPES, rollSelection } from '../lib/dice';
import type { DieType, RollResult } from '../types';

interface Props {
  diceColor: string;
  onRoll: (results: RollResult[]) => void;
}

type Selection = Record<DieType, number>;

const MAX_DISPLAY_DICE = 12;

export default function RollPanel({ diceColor, onRoll }: Props) {
  const [selection, setSelection] = useState<Selection>({
    4: 0,
    6: 0,
    8: 0,
    10: 0,
    12: 0,
    20: 1,
    100: 0,
  });
  const [results, setResults] = useState<RollResult[] | null>(null);
  const [rollSignal, setRollSignal] = useState(0);
  const [slide, setSlide] = useState(0);

  const totalDice = DIE_TYPES.reduce((sum, type) => sum + selection[type], 0);

  const trayDice = useMemo(() => {
    const list: DieType[] = [];
    for (const type of DIE_TYPES) {
      for (let i = 0; i < selection[type]; i++) list.push(type);
    }
    return list.slice(0, MAX_DISPLAY_DICE);
  }, [selection]);

  const summary =
    DIE_TYPES.filter((type) => selection[type] > 0)
      .map((type) => `${selection[type]}D${type}`)
      .join(' + ') || 'Aucun dé sélectionné';

  function changeCount(type: DieType, delta: number) {
    setSelection((current) => ({
      ...current,
      [type]: Math.max(0, Math.min(20, current[type] + delta)),
    }));
  }

  function doRoll() {
    if (totalDice === 0) return;
    const rolled = rollSelection(selection);
    setResults(rolled);
    setRollSignal((signal) => signal + 1);
    onRoll(rolled);
  }

  return (
    <section className="panel">
      <div className="dice-grid">
        {DIE_TYPES.map((type) => (
          <div className="die-select" key={type}>
            <span className="die-label">D{type}</span>
            <div className="stepper">
              <button
                onClick={() => changeCount(type, -1)}
                disabled={selection[type] === 0}
                aria-label={`Retirer un D${type}`}
              >
                −
              </button>
              <span>{selection[type]}</span>
              <button onClick={() => changeCount(type, 1)} aria-label={`Ajouter un D${type}`}>
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="tray">
        <DiceTray3D
          dice={trayDice}
          color={diceColor}
          rollSignal={rollSignal}
          results={results}
        />
        {totalDice === 0 && <p className="tray-hint">Sélectionne au moins un dé</p>}
      </div>

      <p className="summary">{summary}</p>

      <div className="roll-controls">
        <button className="btn primary" onClick={doRoll} disabled={totalDice === 0}>
          Lancer les dés
        </button>
        <label className="slide-label">
          ou glisse jusqu'au bout pour lancer
          <input
            type="range"
            min={0}
            max={100}
            value={slide}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (value >= 100) {
                setSlide(0);
                doRoll();
              } else {
                setSlide(value);
              }
            }}
          />
        </label>
      </div>

      {results && (
        <div className="results">
          {results.map((result, index) => (
            <div className="result-chip" key={index} style={{ borderColor: diceColor }}>
              <span className="result-die">D{result.type}</span>
              <span className="result-value">{result.value}</span>
              {result.detail && <span className="result-detail">{result.detail}</span>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
