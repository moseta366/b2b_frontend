// Small API client with two modes:
//  - "demo": static sample data, works with no server (good for a static site)
//  - "live": talks to the real FastAPI backend
import { DEMO_LEADS, DEMO_SCRAPE } from "./demoData";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createApi({ mode, baseUrl, token }) {
  return mode === "live" ? liveApi(baseUrl, token) : demoApi();
}

function liveApi(baseUrl, token) {
  const root = (baseUrl || "").replace(/\/+$/, "");

  async function request(path, { method = "GET", json, form, raw } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let body;
    if (json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(json);
    }
    if (form) body = new URLSearchParams(form);

    let res;
    try {
      res = await fetch(root + path, { method, headers, body });
    } catch {
      throw new Error("Could not reach the API. Is the backend running, and is the API URL correct?");
    }
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const data = await res.json();
        if (typeof data.detail === "string") detail = data.detail;
        else if (Array.isArray(data.detail)) detail = data.detail.map((d) => d.msg).join("; ");
      } catch {
        /* keep the default message */
      }
      throw new Error(detail);
    }
    return raw ? res : res.json();
  }

  // The free server sleeps after about 15 minutes without visitors. This quietly knocks on its door
  // so it starts waking up. The answer is not read, so it works even without cross-site permission.
  async function wake() {
    try {
      await fetch(root.replace(/\/api\/v1$/, "") + "/health", { mode: "no-cors", cache: "no-store" });
    } catch {
      /* it may still be starting; nothing to do */
    }
  }

  return {
    wake,
    login: async (email, password) =>
      (await request("/auth/login", { method: "POST", form: { username: email, password } })).access_token,
    scrape: (url) => request("/seller-scrape", { method: "POST", json: { url } }),
    startDiscovery: (payload) => request("/dealer-discovery", { method: "POST", json: payload }),
    getJob: (id) => request(`/dealer-discovery/${id}`),
    getLeads: (jobId) => request(`/dealer-leads?job_id=${jobId}&scope=all`),
    setLeadStatus: (id, status) => request(`/dealer-leads/${id}`, { method: "PATCH", json: { status } }),
    exportCsv: async (jobId) => (await request(`/dealer-leads/export.csv?job_id=${jobId}`, { raw: true })).text(),
  };
}

function demoApi() {
  let job = null;
  let leads = [];
  let startedAt = 0;

  return {
    wake: async () => {},
    login: async () => "demo-token",
    scrape: async (url) => {
      await sleep(900);
      let origin = url;
      let domain = url;
      try {
        const u = new URL(url);
        origin = u.origin;
        domain = u.hostname;
      } catch {
        /* keep raw text */
      }
      return {
        id: 1, url, domain, status: "done", created_at: new Date().toISOString(),
        data: { ...DEMO_SCRAPE, website: origin, pages_scraped: [origin + "/", origin + "/contact"] },
      };
    },
    startDiscovery: async (payload) => {
      await sleep(300);
      startedAt = Date.now();
      leads = DEMO_LEADS.slice(0, payload.max_dealers).map((l) => ({ ...l }));
      job = {
        id: 1, source_url: payload.url, category: payload.category || "air conditioner",
        location: payload.location || null, max_dealers: payload.max_dealers,
        status: "running", found: 0, error: null,
      };
      return { ...job };
    },
    getJob: async () => {
      await sleep(300);
      const done = Date.now() - startedAt > 3500;
      return { ...job, status: done ? "done" : "running", found: done ? leads.length : 0 };
    },
    getLeads: async () => {
      await sleep(200);
      return leads.map((l) => ({ ...l }));
    },
    setLeadStatus: async (id, status) => {
      leads = leads.map((l) => (l.id === id ? { ...l, status } : l));
      return leads.find((l) => l.id === id);
    },
    exportCsv: async () => leadsToCsv(leads),
  };
}

// Spreadsheet formulas start with = + - @ ; prefix a quote so scraped text can never run as a formula.
const csvSafe = (value) => {
  const text = String(value ?? "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
};

export function leadsToCsv(leads) {
  const rows = [["name", "website", "emails", "phones", "address", "score", "status", "found_by_search", "read_on"]];
  for (const l of leads) {
    rows.push([l.name, l.website, l.emails.join("; "), l.phones.join("; "), l.address, l.score, l.status,
      l.source_query || "", l.created_at ? String(l.created_at).slice(0, 10) : ""].map(csvSafe));
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
}

export function downloadText(filename, text, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Only allow normal web links from scraped data (blocks javascript: and data: URLs).
export function safeUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value) ? value : "";
}
