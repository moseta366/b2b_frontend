const STEPS = [
  ["Paste a company website", "Add the product category (for example air conditioner) and the city or state in India."],
  ["The tool searches the web", "It looks for dealers and distributors of that product in that place."],
  ["It reads each dealer's website", "It picks up the public phone number, email, address and GSTIN, if they are shown."],
  ["It removes the bad ones", "Foreign, directory, blog and dummy-number results are filtered out before you see them."],
  ["You call and mark the result", "Set a call result for each dealer. The page then shows your real hit rate."],
];

const CHECKS = [
  "Phone numbers are Indian and valid. Toll-free and dummy numbers are removed.",
  "A landline's area code has to match the dealer's address.",
  "The dealer has to show proof that it is in India, and its GSTIN state has to match the place you searched.",
  "Only the dealer's own email addresses are kept. Sample and template emails are removed.",
];

const LIMITS = [
  "Numbers are checked for validity, not guaranteed. A valid number can still be switched off or answered by someone else.",
  "A GSTIN is shown only if the dealer prints it on a page the tool reads. Many do not, so \"Not found on site\" is normal.",
  "Strict filters mean fewer dealers than you ask for. The result card says why.",
  "The free server sleeps when idle. The first search after a break can take longer.",
];

export default function Overview({ goTo }) {
  return (
    <div className="stack">
      <section className="card hero">
        <h2>Find dealers for your product, with phone numbers you can call</h2>
        <p>
          Paste a company website, pick a product and a place in India, and get a list of dealers with their public
          contact details. Nothing is emailed or called automatically.
        </p>
        <div className="row wrap">
          <button className="primary" onClick={() => goTo("dealers")}>Find dealers</button>
          <button onClick={() => goTo("scrape")}>Read one website</button>
        </div>
      </section>

      <section>
        <h3 className="section-title">How it works</h3>
        <div className="how">
          {STEPS.map(([title, text]) => (
            <div className="step" key={title}><strong>{title}</strong><span className="muted">{text}</span></div>
          ))}
        </div>
      </section>

      <div className="grid two">
        <section className="card">
          <h3>What is checked for you</h3>
          <ul className="checklist">{CHECKS.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
        <section className="card note">
          <h3>Good to know</h3>
          <ul className="checklist warn">{LIMITS.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      </div>

      <section className="card">
        <h3>Read one website</h3>
        <p className="muted">
          Use <strong>Scrape a website</strong> to read a single company's public details: emails, phones, address,
          GSTIN, social links and products. It does not decide whether the company is a dealer.
        </p>
      </section>
    </div>
  );
}
