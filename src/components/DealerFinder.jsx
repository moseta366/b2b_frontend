import { useEffect, useRef, useState } from "react";
import { downloadText, leadsToCsv, safeUrl } from "../api";

const STATUSES = ["new", "contacted", "ignored"];

export default function DealerFinder({ api, locked, goTo, demo }) {
  const [form, setForm] = useState({ url: "https://example.com", category: "air conditioner", location: "Pune", max_dealers: 5 });
  const [job, setJob] = useState(null);
  const [leads, setLeads] = useState([]);
  const [error, setError] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [stopped, setStopped] = useState(false); // status checks failed, so we stopped waiting
  const [notice, setNotice] = useState("");
  const timer = useRef(null);

  // Start fresh when the mode or login changes, and stop polling when leaving the page.
  useEffect(() => {
    clearTimeout(timer.current);
    setJob(null);
    setLeads([]);
    setError("");
    setStopped(false);
    setNotice("");
    return () => clearTimeout(timer.current);
  }, [api]);

  async function poll(id, fails = 0) {
    try {
      const j = await api.getJob(id);
      setJob(j);
      setStopped(false);
      setNotice("");
      setError("");
      if (j.status === "done") {
        setLeads(await api.getLeads(id));
      } else if (j.status !== "failed") {
        timer.current = setTimeout(() => poll(id), 2500);
      }
    } catch (err) {
      // A short network blip or a sleeping server: try a few more times, then stop clearly.
      if (fails < 3) {
        setNotice(`Connection problem, trying again (${fails + 1} of 3)...`);
        timer.current = setTimeout(() => poll(id, fails + 1), 4000);
      } else {
        setNotice("");
        setStopped(true);
        setError(`Lost contact with the server: ${err.message}. The search may still be running there. Click "Check again" in a minute.`);
      }
    }
  }

  async function start(e) {
    e.preventDefault();
    clearTimeout(timer.current);
    setError("");
    setNotice("");
    setStopped(false);
    setJob(null);
    setLeads([]);
    try {
      const j = await api.startDiscovery({
        url: form.url,
        category: form.category.trim() || null,
        location: form.location.trim() || null,
        max_dealers: Number(form.max_dealers),
      });
      setJob(j);
      poll(j.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(id, status) {
    try {
      await api.setLeadStatus(id, status);
      setLeads((all) => all.map((l) => (l.id === id ? { ...l, status } : l)));
    } catch (err) {
      setError(err.message);
    }
  }

  // Exports exactly the rows you can see (the "Minimum score" filter is respected).
  function exportCsv() {
    downloadText("dealer-leads.csv", leadsToCsv(shown));
  }

  if (locked) {
    return (
      <div className="card narrow">
        <p>Live mode needs a login first.</p>
        <button className="primary" onClick={() => goTo("settings")}>Open Settings</button>
      </div>
    );
  }

  const running = job && !stopped && (job.status === "queued" || job.status === "running");
  const shown = leads.filter((l) => l.score >= minScore);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="stack">
      {demo && (
        <div className="alert" role="note">
          <strong>Sample data.</strong> Demo mode always shows the same fictional businesses, whatever you type. Switch to Live mode in Settings for real results.
        </div>
      )}
      <form className="card" onSubmit={start}>
        <div className="grid two">
          <label className="field">
            <span>Company website</span>
            <input type="url" value={form.url} onChange={set("url")} placeholder="https://company.com" required />
          </label>
          <label className="field">
            <span>Product category (recommended)</span>
            <input value={form.category} onChange={set("category")} placeholder="e.g. air conditioner" maxLength={80} />
          </label>
          <label className="field">
            <span>City or state</span>
            <input value={form.location} onChange={set("location")} placeholder="e.g. Pune" maxLength={100} />
          </label>
          <label className="field">
            <span>No. of dealers (1-50)</span>
            <input type="number" min="1" max="50" value={form.max_dealers} onChange={set("max_dealers")} required />
          </label>
        </div>
        <div className="row">
          <button className="primary" disabled={running}>{running ? "Searching..." : "Search dealers"}</button>
          <span className="hint">Leave the category empty to let the backend guess it from the website.</span>
        </div>
      </form>

      {error && <div className="alert error" role="alert">{error}</div>}

      {job && (
        <div className="card row wrap">
          <span className={`badge status-${stopped ? "failed" : job.status}`}>{stopped ? "no contact" : job.status}</span>
          <span>Category: <strong>{job.category || "working it out..."}</strong></span>
          {job.location && <span>City: <strong>{job.location}</strong></span>}
          {job.status === "done" && <span>Dealers saved: <strong>{job.found}</strong></span>}
          {running && <span className="muted">{notice || "This can take 1 to 3 minutes. Please keep this page open."}</span>}
          {stopped && <button type="button" onClick={() => { setError(""); setStopped(false); poll(job.id); }}>Check again</button>}
          {job.status === "failed" && <span className="error-text">{job.error}</span>}
        </div>
      )}

      {job && job.status === "done" && (
        <section className="card">
          <div className="row wrap between">
            <h3>Dealers found</h3>
            <div className="row">
              <label className="inline">
                Minimum score
                <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>
                  {[0, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <button onClick={exportCsv} disabled={!shown.length}>Export CSV ({shown.length} shown)</button>
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="muted">
              No dealers to show. Not every dealer publishes an email or phone number on a page the scraper can read.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Dealer</th><th>Emails</th><th>Phones</th><th>GSTIN</th><th>Score</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {shown.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.name}</strong>
                        <div>
                          {safeUrl(l.website)
                            ? <a href={safeUrl(l.website)} target="_blank" rel="noopener noreferrer nofollow">{l.domain}</a>
                            : l.domain}
                        </div>
                        {l.address && <div className="muted small">{l.address}</div>}
                      </td>
                      <td>{l.emails.length ? l.emails.map((x) => <div key={x}>{x}</div>) : <span className="muted">-</span>}</td>
                      <td>{l.phones.length ? l.phones.map((x) => <div key={x}>{x}</div>) : <span className="muted">-</span>}</td>
                      <td>{l.gstins.length ? l.gstins.join(", ") : <span className="muted">Not found on site</span>}</td>
                      <td><span className="score">{l.score}</span></td>
                      <td>
                        <select value={l.status} onChange={(e) => changeStatus(l.id, e.target.value)} aria-label={`Status of ${l.name}`}>
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint">
            Public business contacts only, shown for review. Nobody is emailed or called automatically.
          </p>
        </section>
      )}
    </div>
  );
}
