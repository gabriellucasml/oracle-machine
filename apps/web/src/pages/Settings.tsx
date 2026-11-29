import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { MODEL_LINES, OracleLoader } from "../components/loaders/OracleLoader";
import type { Settings } from "../types";

export function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    api.settings().then(setSettings).catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : "Settings did not load.");
    });
  }, []);

  if (!settings) return <p>{error || "Opening settings…"}</p>;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setError("");
    setMessage("");
    try {
      const next = await api.saveSettings({
        llm: {
          enabled: settings.llm.enabled,
          provider: settings.llm.provider,
          baseUrl: settings.llm.baseUrl,
          model: settings.llm.model,
          temperature: settings.llm.temperature,
          apiKey: apiKey || undefined,
        },
        entropy: settings.entropy,
        clearKey,
      });
      setSettings(next);
      setApiKey("");
      setClearKey(false);
      setMessage("Saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Settings were not saved.");
    }
  }

  return (
    <section className="settings">
      <p className="eyebrow">Settings</p>
      <h1>The voice, and the noise</h1>
      <p className="quiet">
        The model is called from this machine, not from the browser. Inside Docker Compose the Ollama host is <code>http://ollama:11434</code>. A key, if you use one, is sealed on disk and is not shown again.
      </p>
      {error && <p className="error">{error}</p>}
      {message && <p className="note">{message}</p>}
      <form className="stack" onSubmit={(event) => void save(event)}>
        <label className="row">
          <input
            type="checkbox"
            checked={settings.llm.enabled}
            onChange={(event) => setSettings({ ...settings, llm: { ...settings.llm, enabled: event.target.checked } })}
          />
          <span>Use a language model for the reading</span>
        </label>
        <label>
          <span>Provider</span>
          <select
            value={settings.llm.provider}
            onChange={(event) => setSettings({ ...settings, llm: { ...settings.llm, provider: event.target.value as Settings["llm"]["provider"] } })}
          >
            <option value="ollama">Ollama, on this machine</option>
            <option value="openai">OpenAI-compatible API</option>
          </select>
        </label>
        <label>
          <span>Base URL</span>
          <input
            value={settings.llm.baseUrl}
            onChange={(event) => setSettings({ ...settings, llm: { ...settings.llm, baseUrl: event.target.value } })}
          />
        </label>
        <label>
          <span>Model</span>
          <input
            value={settings.llm.model}
            onChange={(event) => setSettings({ ...settings, llm: { ...settings.llm, model: event.target.value } })}
          />
        </label>
        <label>
          <span>Temperature {settings.llm.temperature.toFixed(2)}</span>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={settings.llm.temperature}
            onChange={(event) => setSettings({ ...settings, llm: { ...settings.llm, temperature: Number(event.target.value) } })}
          />
        </label>
        <label>
          <span>API key {settings.llm.keyHint ? `(saved ${settings.llm.keyHint})` : ""}</span>
          <input type="password" value={apiKey} autoComplete="off" onChange={(event) => setApiKey(event.target.value)} placeholder={settings.llm.hasKey ? "Leave blank to keep the saved key" : ""} />
        </label>
        {settings.llm.hasKey && (
          <label className="row">
            <input type="checkbox" checked={clearKey} onChange={(event) => setClearKey(event.target.checked)} />
            <span>Remove the saved key</span>
          </label>
        )}
        <h2>Entropy</h2>
        <label>
          <span>Remote source</span>
          <select
            value={settings.entropy.mode}
            onChange={(event) => setSettings({ ...settings, entropy: { ...settings.entropy, mode: event.target.value as Settings["entropy"]["mode"] } })}
          >
            <option value="atmospheric">RANDOM.ORG atmospheric noise</option>
            <option value="custom">Custom URL</option>
            <option value="off">Off — operating system and the gesture only</option>
          </select>
        </label>
        {settings.entropy.mode === "custom" && (
          <label>
            <span>Custom URL</span>
            <input
              value={settings.entropy.customUrl}
              onChange={(event) => setSettings({ ...settings, entropy: { ...settings.entropy, customUrl: event.target.value } })}
            />
          </label>
        )}
        <p className="quiet">A custom source may return JSON <code>{`{"data":[0,1,2]}`}</code>, decimal bytes, or hex. If it fails, the cast still uses the local mix and says so on the receipt.</p>
        <div className="row">
          <button className="primary" type="submit">Save</button>
          <button
            className="ghost"
            type="button"
            disabled={testing}
            onClick={() => {
              setTesting(true);
              setMessage("");
              setError("");
              void api.testModel().then((result) => {
                setMessage(result.ok ? `Model answered: ${result.message}` : result.message);
                setError(result.ok ? "" : result.message);
              }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "The test failed.")).finally(() => setTesting(false));
            }}
          >
            Test the model
          </button>
        </div>
        {testing && <OracleLoader lines={MODEL_LINES} />}
      </form>
    </section>
  );
}
