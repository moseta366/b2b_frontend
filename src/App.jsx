import { useEffect, useMemo, useState } from "react";
import { createApi } from "./api";
import Overview from "./components/Overview";
import DealerFinder from "./components/DealerFinder";
import Scraper from "./components/Scraper";
import Settings from "./components/Settings";

const TABS = [
  ["overview", "Overview"],
  ["dealers", "Find dealers"],
  ["scrape", "Scrape a website"],
  ["settings", "Settings"],
];

const DEFAULTS = { mode: "live", baseUrl: "https://dealer-finder-api.onrender.com/api/v1", token: "" };
const KEY = "b2b-ui-settings";

function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(sessionStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export default function App() {
  const [tab, setTab] = useState("overview");
  const [settings, setSettings] = useState(loadSettings);

  const api = useMemo(() => createApi(settings), [settings]);
  const locked = settings.mode === "live" && !settings.token;

  // Start waking the free server as soon as the page opens, so it is ready by the time someone searches.
  useEffect(() => {
    api.wake();
  }, [api]);

  function updateSettings(next) {
    setSettings(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage can be blocked; the app still works */
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">B2B</span>
          <div>
            <h1>Commerce Dealer Finder</h1>
            <p>Find dealers for a product category from a company website</p>
          </div>
        </div>
        <span className={`badge ${settings.mode}`}>{settings.mode === "demo" ? "Demo mode (sample data)" : "Live mode"}</span>
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "tab active" : "tab"} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <main>
        {/* All tabs stay mounted and are only hidden, so a search or scrape result is not lost when you switch tabs. */}
        <div hidden={tab !== "overview"}><Overview goTo={setTab} /></div>
        <div hidden={tab !== "dealers"}><DealerFinder api={api} locked={locked} goTo={setTab} demo={settings.mode === "demo"} /></div>
        <div hidden={tab !== "scrape"}><Scraper api={api} locked={locked} goTo={setTab} demo={settings.mode === "demo"} /></div>
        <div hidden={tab !== "settings"}><Settings settings={settings} onChange={updateSettings} /></div>
      </main>

      <footer>
        Public business details only, shown for review. Always check a contact before you use it. Demo mode uses fictional sample data.
      </footer>
    </div>
  );
}
