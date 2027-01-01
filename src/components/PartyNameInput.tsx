interface Props {
  value: string;
  onRename: (name: string) => void;
  className?: string;
}

export default function PartyNameInput({ value, onRename, className = 'party-name-input' }: Props) {
  return (
    <input
      className={className}
      value={value}
      aria-label="Nom de la partie"
      title="Nom de la partie"
      onChange={(event) => onRename(event.target.value)}
      onBlur={(event) => onRename(event.target.value.trim() || 'Partie sans nom')}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}
