import { useEffect, useRef, useState } from "react";
import { downloadText, leadsToCsv, safeUrl } from "../api";

// value sent to the server, label shown on screen
const STATUSES = [
  ["new", "New (not called)"],
  ["called", "Answered the call"],
  ["interested", "Interested"],
  ["not_interested", "Not interested"],
  ["not_reachable", "Number not reachable"],
  ["wrong_number", "Wrong number"],
  ["contacted", "Contacted"],
  ["ignored", "Ignore"],
];
const REACHED = new Set(["called", "interested", "not_interested", "contacted"]);
const FAILED = new Set(["not_reachable", "wrong_number"]);
const STORE = "b2b-last-search";

const mobileForWhatsApp = (phone) => {
  const digits = String(phone).replace(/\D/g, "");
  return /^91[6-9]\d{9}$/.test(digits) ? digits : "";
};

function mmss(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function DealerFinder({ api, locked, goTo, demo }) {
  const [form, setForm] = useState({ url: "https://example.com", category: "air conditioner", location: "Pune", max_dealers: 10 });
  const [job, setJob] = useState(null);
  const [leads, setLeads] = useState([]);
  const [error, setError] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all"); // all saved dealers | not called yet | this search only
  const [stopped, setStopped] = useState(false); // status checks failed, so we stopped waiting
  const [notice, setNotice] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState("");
  const timer = useRef(null);
  const startedAt = useRef(0);

  // Start fresh when the mode or login changes, and stop polling when leaving the page.
  useEffect(() => {
    clearTimeout(timer.current);
    setJob(null);
    setLeads([]);
    setError("");
    setStopped(false);
    setNotice("");
    // After a page refresh, bring back the last search of this browser tab (live mode only).
    if (!demo && !locked) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) || "null");
        if (saved && saved.jobId) {
          setForm((f) => ({ ...f, ...saved.form }));
          restore(saved.jobId);
        }
      } catch {
        /* storage can be blocked; the page still works */
      }
    }
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  const running = Boolean(job) && !stopped && (job.status === "queued" || job.status === "running");

  // Show how long the search has been running.
  useEffect(() => {
    if (!running) return undefined;
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(tick);
  }, [running]);

  async function restore(id) {
    try {
      const j = await api.getJob(id);
      setJob(j);
      startedAt.current = Date.now();
      if (j.status === "done") setLeads(await api.getLeads(id));
      else if (j.status !== "failed") poll(id);
    } catch {
      try {
        sessionStorage.removeItem(STORE);
      } catch {
        /* ignore */
      }
    }
  }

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
      if (fails < 15) {
        setNotice(`Connection problem (the free server may be waking up), trying again (${fails + 1} of 15)...`);
        timer.current = setTimeout(() => poll(id, fails + 1), 6000);
      } else {
        setNotice("");
        setStopped(true);
        setError(`Lost contact with the server: ${err.message}. The search may still be running there. Click "Check again" in a minute. If it still fails, the server restarted and you should search again.`);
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
    setQuery("");
    setElapsed(0);
    startedAt.current = Date.now();
    const count = Math.min(50, Math.max(1, Number(form.max_dealers) || 1));
    const payload = {
      url: form.url,
      category: form.category.trim() || null,
      location: form.location.trim() || null,
      max_dealers: count,
    };
    try {
      // The free server may be asleep: wake it and try again for up to about 2 minutes.
      let j;
      for (let attempt = 0; ; attempt += 1) {
        try {
          j = await api.startDiscovery(payload);
          break;
        } catch (err) {
          if (!String(err.message).startsWith("Could not reach the API") || attempt >= 11) throw err;
          setNotice(`The free server was asleep and is starting up (about 1 minute). Trying again (${attempt + 1} of 11)...`);
          api.wake();
          await new Promise((resolve) => setTimeout(resolve, 10000));
        }
      }
      setNotice("");
      setJob(j);
      if (!demo) {
        try {
          sessionStorage.setItem(STORE, JSON.stringify({ jobId: j.id, form: { ...form, max_dealers: count } }));
        } catch {
          /* ignore */
        }
      }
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

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? "" : c)), 1500);
    } catch {
      /* clipboard can be blocked; nothing to do */
    }
  }

  if (locked) {
    return (
      <div className="card narrow">
        <p>Live mode needs a login first.</p>
        <button className="primary" onClick={() => goTo("settings")}>Open Settings</button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const shown = leads
    .filter((l) => l.score >= minScore)
    .filter((l) => view === "all" || (view === "new" ? l.status === "new" : !job || l.job_id === undefined || l.job_id === job.id))
    .filter((l) => !q || [l.name, l.domain, l.address, ...l.emails, ...l.phones].join(" ").toLowerCase().includes(q))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const reached = leads.filter((l) => REACHED.has(l.status)).length;
  const failed = leads.filter((l) => FAILED.has(l.status)).length;
  const tested = reached + failed;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Export exactly the rows you can see (the filters are respected).
  const exportCsv = () => downloadText("dealer-leads.csv", leadsToCsv(shown));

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
            <span>Product keywords (recommended)</span>
            <input value={form.category} onChange={set("category")} placeholder="e.g. air conditioner, cooler" maxLength={80} />
          </label>
          <label className="field">
            <span>City or state in India</span>
            <input value={form.location} onChange={set("location")} placeholder="e.g. Pune or Haryana" maxLength={100} />
          </label>
          <label className="field">
            <span>No. of dealers (1-50)</span>
            <input type="number" min="1" max="50" value={form.max_dealers} onChange={set("max_dealers")} required />
          </label>
        </div>
        <div className="row wrap">
          <button className="primary" disabled={running}>{running ? "Searching..." : "Search dealers"}</button>
          <span className="hint">Type one or more keywords separated by commas, for example: air conditioner, cooler. Leave empty to guess from the website. Smaller numbers finish faster.</span>
        </div>
      </form>

      {error && <div className="alert error" role="alert">{error}</div>}
      {!job && notice && <div className="alert" role="note">{notice}</div>}

      {job && (
        <div className="card row wrap" aria-live="polite">
          <span className={`badge status-${stopped ? "failed" : job.status}`}>{stopped ? "no contact" : job.status}</span>
          <span>Category: <strong>{job.category || "working it out..."}</strong></span>
          {job.location && <span>Place: <strong>{job.location}</strong></span>}
          {job.status === "done" && <span>Dealers saved: <strong>{job.found}</strong></span>}
          {running && (
            <span className="muted">
              {notice || "Reading dealer websites. This takes 1 to 3 minutes, please keep this page open."}
              {!notice && elapsed > 0 && <strong className="timer"> {mmss(elapsed)}</strong>}
            </span>
          )}
          {stopped && <button type="button" onClick={() => { setError(""); setStopped(false); poll(job.id); }}>Check again</button>}
          {job.status === "failed" && <span className="error-text">{job.error}</span>}
          {job.status === "done" && job.error && (
            <div className="hint grow-full">Why fewer than requested: {job.error}</div>
          )}
        </div>
      )}

      {job && job.status === "done" && (
        <section className="card">
          {leads.length > 0 && (
            <div className="stats">
              <div className="stat"><strong>{leads.length}</strong><span>dealers</span></div>
              <div className="stat"><strong>{leads.filter((l) => l.phones.length).length}</strong><span>with phone</span></div>
              <div className="stat"><strong>{leads.filter((l) => l.emails.length).length}</strong><span>with email</span></div>
              <div className="stat hit">
                <strong>{tested ? `${Math.round((reached / tested) * 100)}%` : "-"}</strong>
                <span>{tested ? `reached (${reached} of ${tested} called)` : "call hit rate: set a status after each call"}</span>
              </div>
            </div>
          )}

          <div className="row wrap between toolbar">
            <h3>Dealers found</h3>
            <div className="row wrap">
              <input
                type="search" className="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, city, phone..." aria-label="Search the results"
              />
              <label className="inline">
                Show
                <select value={view} onChange={(e) => setView(e.target.value)} aria-label="Which dealers to show">
                  <option value="all">All saved dealers (every search)</option>
                  <option value="new">Not called yet</option>
                  <option value="this">This search only</option>
                </select>
              </label>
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
              {leads.length
                ? "No dealer matches the search or the minimum score."
                : "No dealers to show. Not every dealer publishes a phone number on a page the scraper can read. Try another keyword or a bigger city."}
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Dealer</th><th>Phones</th><th>Emails</th><th>Score</th><th>Call result</th></tr>
                </thead>
                <tbody>
                  {shown.map((l) => (
                    <tr key={l.id} className={`lead-${l.status}`}>
                      <td>
                        <strong>{l.name}</strong>
                        {job && l.job_id !== job.id && <span className="badge demo" title="Saved by an earlier search. It stays here until you pick a call result.">Earlier search</span>}
                        <div>
                          {safeUrl(l.website)
                            ? <a href={safeUrl(l.website)} target="_blank" rel="noopener noreferrer nofollow">{l.domain}</a>
                            : l.domain}
                        </div>
                        {l.address && <div className="muted small">{l.address}</div>}
                        {l.source_query && (
                          <div className="muted small">
                            Found by search: &ldquo;{l.source_query}&rdquo;
                            {l.created_at && ` \u00b7 read on ${new Date(l.created_at).toLocaleDateString()}`}
                          </div>
                        )}
                      </td>
                      <td>
                        {l.phones.length ? l.phones.map((x) => (
                          <div key={x} className="contact">
                            <a href={`tel:${x}`}>{x}</a>
                            <button type="button" className="mini" onClick={() => copy(x)} aria-label={`Copy ${x}`}>{copied === x ? "Copied" : "Copy"}</button>
                            {mobileForWhatsApp(x) && (
                              <a className="mini link" href={`https://wa.me/${mobileForWhatsApp(x)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                            )}
                          </div>
                        )) : <span className="muted">-</span>}
                      </td>
                      <td>
                        {l.emails.length ? l.emails.map((x) => (
                          <div key={x} className="contact">
                            <a href={`mailto:${x}`}>{x}</a>
                            <button type="button" className="mini" onClick={() => copy(x)} aria-label={`Copy ${x}`}>{copied === x ? "Copied" : "Copy"}</button>
                          </div>
                        )) : <span className="muted">-</span>}
                      </td>
                      <td><span className="score">{l.score}</span></td>
                      <td>
                        <select value={l.status} onChange={(e) => changeStatus(l.id, e.target.value)} aria-label={`Call result for ${l.name}`}>
                          {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint">
            Public business contacts only, shown for review. Nobody is emailed or called automatically. Numbers are checked
            for validity but not guaranteed: set the call result after each call to see your real hit rate.
          </p>
        </section>
      )}
    </div>
  );
}
