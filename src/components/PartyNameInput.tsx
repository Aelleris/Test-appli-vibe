import { useEffect, useRef, useState } from 'react';

interface Props {
  value: string;
  onRename: (name: string) => void;
  className?: string;
}

export default function PartyNameInput({ value, onRename, className = 'party-name-input' }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEditing() {
    setDraft(value);
    setEditing(true);
  }

  function validate() {
    onRename(draft.trim() || 'Partie sans nom');
    setEditing(false);
  }

  function cancel() {
    setDraft(value);
    setEditing(false);
  }

  if (!editing) {
    return (
      <span className="party-name-display">
        <span className="party-name-text">{value}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={startEditing}
          aria-label="Renommer la partie"
          title="Renommer la partie"
        >
          ✎
        </button>
      </span>
    );
  }

  return (
    <span className="party-name-edit">
      <input
        ref={inputRef}
        className={className}
        value={draft}
        aria-label="Nouveau nom de la partie"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') validate();
          if (event.key === 'Escape') cancel();
        }}
      />
      <button
        type="button"
        className="icon-btn validate"
        onClick={validate}
        aria-label="Valider le nom"
        title="Valider"
      >
        ✓
      </button>
      <button
        type="button"
        className="icon-btn cancel"
        onClick={cancel}
        aria-label="Annuler le renommage"
        title="Annuler"
      >
        ✕
      </button>
    </span>
  );
}
