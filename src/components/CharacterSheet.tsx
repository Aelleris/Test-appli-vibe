import type { SheetBlock } from '../types';
import { uid } from '../lib/utils';

interface Props {
  blocks: SheetBlock[];
  onChange: (blocks: SheetBlock[]) => void;
}

export default function CharacterSheet({ blocks, onChange }: Props) {
  function update(id: string, patch: Partial<SheetBlock>) {
    onChange(blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)));
  }

  function remove(id: string) {
    onChange(blocks.filter((block) => block.id !== id));
  }

  function add() {
    onChange([...blocks, { id: uid(), title: 'Nouveau', content: '' }]);
  }

  return (
    <section className="panel">
      <h2>Fiche de personnage</h2>
      {blocks.length === 0 && (
        <p className="muted">
          Aucune note pour le moment. Ajoute des blocs pour tes PV, ta défense, ton inventaire…
        </p>
      )}
      {blocks.map((block) => (
        <div className="sheet-block" key={block.id}>
          <div className="sheet-block-head">
            <input
              value={block.title}
              onChange={(event) => update(block.id, { title: event.target.value })}
              placeholder="Titre (ex: PV, Défense…)"
            />
            <button className="btn danger" onClick={() => remove(block.id)}>
              Suppr.
            </button>
          </div>
          <textarea
            value={block.content}
            onChange={(event) => update(block.id, { content: event.target.value })}
            placeholder="Notes…"
            rows={3}
          />
        </div>
      ))}
      <button className="btn" onClick={add}>
        + Ajouter un bloc
      </button>
    </section>
  );
}
