import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import {
  preferences,
  savePreferences,
} from "../utils/readerPreferences";

export default function SettingsPage({ onBack }) {
  const [settings, setSettings] = useState(preferences);
  const [error, setError] = useState("");

  function choose(field, value) {
    setSettings((s) => ({
      ...s,
      [field]: value,
    }));
  }

  function options(field, values) {
    return (
      <div
        className="reader-choices"
        role="group"
        aria-label={
          field === "gender"
            ? "Child avatar gender"
            : "Text size"
        }
      >
        {values.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={settings[field] === value}
            onClick={() => choose(field, value)}
          >
            {value}
          </button>
        ))}
      </div>
    );
  }

  function done() {
    try {
      savePreferences(settings);
      onBack();
    } catch {
      setError("Could not save settings. Please try again.");
    }
  }

  return (
    <main className="app reader-options">
      <header className="reader-header">
        <button onClick={onBack}>
          <ArrowLeft size={22} />
          Back
        </button>

        <h1>Settings</h1>
        <p>Personalise your reading experience.</p>
      </header>

      <div className="reader-body">
        <section className="reader-card">
          <h2>Child avatar gender</h2>
          <p>Choose your reading companion.</p>

          {options("gender", ["Boy", "Girl"])}
        </section>

        <section className="reader-card">
          <h2>Text size</h2>
          <p>
            Adjust the size of the reading text and questions.
          </p>

          {options("size", [
            "Standard",
            "Large",
            "Extra large",
          ])}

          <div className="reader-preview">
            <small>Text preview</small>

            <p
              style={{
                fontSize: {
                  Standard: 20,
                  Large: 25,
                  "Extra large": 30,
                }[settings.size],
              }}
            >
              How do you think the boy is feeling right now?
            </p>
          </div>
        </section>

        {error && <p role="alert">{error}</p>}

        <button className="reader-done" onClick={done}>
          Done
        </button>
      </div>
    </main>
  );
}