const FEATURES = [
  ["Companies and logins", "Buyers and sellers register, each user belongs to a company, and companies only see their own data."],
  ["Catalog", "Products with minimum order quantity and bulk (tier) pricing, with stock tracking."],
  ["Orders", "Orders with stock reservation and a clear status flow: pending, confirmed, shipped, delivered."],
  ["Request for quote", "A buyer asks for a price, the seller quotes, and accepting the quote creates the order."],
  ["Seller scraping", "Paste a seller's website and get its public business details: contacts, GSTIN, social links, products."],
  ["Dealer discovery", "Paste a company website and find dealers for its product category, with their public contacts."],
];

const STEPS = [
  "You paste a company website and (optionally) a category and city.",
  "The backend works out the product category, for example air conditioners.",
  "It searches the web for dealers and distributors in that city.",
  "It opens each dealer's own website and reads the public email and phone number.",
  "Dealers are scored, saved as leads, and shown here. You can export them as CSV.",
];

export default function Overview({ goTo }) {
  return (
    <div className="stack">
      <section className="card hero">
        <h2>From a company website to a list of dealers</h2>
        <p>
          This is the front end of a B2B commerce backend built with FastAPI. It finds dealers for a product
          category automatically and stores their public business contacts. It does not email or call anyone.
        </p>
        <div className="row">
          <button className="primary" onClick={() => goTo("dealers")}>Try dealer discovery</button>
          <button onClick={() => goTo("scrape")}>Scrape a website</button>
        </div>
      </section>

      <section className="card">
        <h3>How dealer discovery works</h3>
        <ol className="steps">
          {STEPS.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>

      <section>
        <h3 className="section-title">What the backend does</h3>
        <div className="grid">
          {FEATURES.map(([title, text]) => (
            <article className="card" key={title}>
              <h4>{title}</h4>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card note">
        <h3>Safety built in</h3>
        <ul>
          <li>Internal and private addresses are blocked, so the server cannot be tricked into opening them.</li>
          <li>A website's robots.txt is respected, and marketplaces that block bots are skipped.</li>
          <li>Only public business contact details are read. Results are unverified and stored for review.</li>
          <li>Each company has a daily limit, and exports are protected against spreadsheet formula injection.</li>
        </ul>
      </section>
    </div>
  );
}
