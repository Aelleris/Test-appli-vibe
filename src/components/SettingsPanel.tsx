import type { Settings } from '../types';

const FONTS = [
  { label: 'Cinzel (médiéval)', value: 'Cinzel, serif' },
  { label: 'Georgia (serif)', value: 'Georgia, serif' },
  { label: 'Courier New (machine à écrire)', value: '"Courier New", monospace' },
  { label: 'System UI (sans serif)', value: 'system-ui, sans-serif' },
];

interface Props {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export default function SettingsPanel({ settings, onChange }: Props) {
  return (
    <section className="panel">
      <h2>Personnalisation</h2>

      <label className="setting">
        Couleur de fond
        <input
          type="color"
          value={settings.bgColor}
          onChange={(event) => onChange({ bgColor: event.target.value })}
        />
      </label>

      <label className="setting">
        Couleur des dés
        <input
          type="color"
          value={settings.diceColor}
          onChange={(event) => onChange({ diceColor: event.target.value })}
        />
      </label>

      <label className="setting">
        Police de base
        <select
          value={settings.fontFamily}
          onChange={(event) => onChange({ fontFamily: event.target.value })}
        >
          {FONTS.map((font) => (
            <option key={font.label} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </label>

      <div className="setting">
        <span>Image de fond / texture</span>
        <input
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => onChange({ bgImage: reader.result as string });
            reader.readAsDataURL(file);
          }}
        />
        {settings.bgImage && (
          <button className="btn danger" onClick={() => onChange({ bgImage: null })}>
            Retirer l'image
          </button>
        )}
      </div>

      <p className="muted">
        Les réglages, parties et notes sont stockés localement (localStorage) sur cet appareil.
      </p>
    </section>
  );
}
