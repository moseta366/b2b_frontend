import { useState } from "react";
import { safeUrl } from "../api";

function List({ items }) {
  return items && items.length ? <ul className="plain">{items.map((x) => <li key={x}>{x}</li>)}</ul> : <span className="muted">Not found</span>;
}

export default function Scraper({ api, locked, goTo, demo }) {
  const [url, setUrl] = useState("https://example.com");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await api.scrape(url));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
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

  const d = result && result.data;
  const logo = d && safeUrl(d.logo_url);

  return (
    <div className="stack">
      {demo && (
        <div className="alert" role="note">
          <strong>Sample data.</strong> Demo mode does not read the real website. Switch to Live mode in Settings.
        </div>
      )}
      <form className="card row wrap" onSubmit={submit}>
        <label className="field grow">
          <span>Seller website</span>
          <input type="url" value={url} onChange={(e) => { setUrl(e.target.value); setResult(null); setError(""); }} placeholder="https://company.com" required />
        </label>
        <button className="primary" disabled={busy}>{busy ? "Reading website (up to 30 seconds)..." : "Extract details"}</button>
      </form>

      {error && <div className="alert error" role="alert">{error}</div>}

      {d && (
        <section className="card">
          <div className="row">
            {logo && <img className="logo-img" src={logo} alt="" referrerPolicy="no-referrer" />}
            <div>
              <h3>{d.name || result.domain}</h3>
              {safeUrl(d.website) && <a href={safeUrl(d.website)} target="_blank" rel="noopener noreferrer nofollow">{d.website}</a>}
            </div>
          </div>
          {d.description && <p>{d.description}</p>}
          <div className="grid three">
            <div><h4>Emails</h4><List items={d.emails} /></div>
            <div><h4>Phones</h4><List items={d.phones} /></div>
            <div><h4>GSTIN</h4><List items={d.gstins} /></div>
          </div>
          <h4>Address</h4>
          <p>{d.address || <span className="muted">Not found on the pages read</span>}</p>

          <h4>Social links</h4>
          {d.social_links && Object.keys(d.social_links).length ? (
            <ul className="plain">
              {Object.entries(d.social_links).map(([name, link]) => (
                <li key={name}>
                  {safeUrl(link) ? <a href={safeUrl(link)} target="_blank" rel="noopener noreferrer nofollow">{name}</a> : name}
                </li>
              ))}
            </ul>
          ) : <span className="muted">Not found on the pages read</span>}

          {d.products && d.products.length > 0 && (
            <>
              <h4>Products</h4>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Name</th><th>SKU</th><th>Brand</th><th>Price</th></tr></thead>
                  <tbody>
                    {d.products.map((p) => (
                      <tr key={p.sku || p.name}>
                        <td>{p.name}</td><td>{p.sku}</td><td>{p.brand}</td>
                        <td>{p.price ? `${p.price} ${p.currency}` : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className="hint">Source pages read: {(d.pages_scraped || []).join(", ")}. Data is unverified; check it against the website before use. "Not found" means the tool could not extract it, not that it does not exist.</p>
        </section>
      )}
    </div>
  );
}
