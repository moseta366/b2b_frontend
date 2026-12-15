import { useState } from "react";
import { createApi } from "../api";

export default function Settings({ settings, onChange }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const token = await createApi({ mode: "live", baseUrl: settings.baseUrl }).login(email, password);
      onChange({ ...settings, token });
      setPassword("");
      setMessage("Logged in.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack narrow">
      <section className="card">
        <h3>Mode</h3>
        <label className="radio">
          <input type="radio" name="mode" checked={settings.mode === "demo"}
                 onChange={() => onChange({ ...settings, mode: "demo" })} />
          <span><strong>Demo</strong> - static sample data, no server needed.</span>
        </label>
        <label className="radio">
          <input type="radio" name="mode" checked={settings.mode === "live"}
                 onChange={() => onChange({ ...settings, mode: "live" })} />
          <span><strong>Live</strong> - connects to the real backend API.</span>
        </label>
      </section>

      {settings.mode === "live" && (
        <section className="card">
          <h3>Backend connection</h3>
          <label className="field">
            <span>API URL</span>
            <input value={settings.baseUrl} onChange={(e) => onChange({ ...settings, baseUrl: e.target.value, token: "" })} />
          </label>

          {settings.token ? (
            <div className="row">
              <span className="badge live">Logged in</span>
              <button onClick={() => onChange({ ...settings, token: "" })}>Log out</button>
            </div>
          ) : (
            <form onSubmit={login} className="stack">
              <label className="field">
                <span>Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </label>
              <label className="field">
                <span>Password</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </label>
              <button className="primary" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
            </form>
          )}
          {message && <p className="hint">{message}</p>}
          <p className="hint">
            The login token is kept only for this browser tab (session storage) and is never written to the page.
          </p>
        </section>
      )}
    </div>
  );
}
