// Fictional sample data for Demo mode. No real companies or contact details.
export const DEMO_LEADS = [
  { id: 1, name: "Cool Breeze Traders", domain: "coolbreeze.example", website: "https://coolbreeze.example", emails: ["sales@coolbreeze.example"], phones: ["+919000000001"], gstins: ["27AAPFU0939F1ZV"], address: "Shivaji Nagar, Pune", score: 6, status: "new" },
  { id: 2, name: "Arctic Air Solutions", domain: "arcticair.example", website: "https://arcticair.example", emails: ["info@arcticair.example"], phones: ["+919000000002", "+912040000002"], gstins: [], address: "Hadapsar, Pune", score: 6, status: "new" },
  { id: 3, name: "Pune Cooling Hub", domain: "punecoolinghub.example", website: "https://punecoolinghub.example", emails: [], phones: ["+919000000003"], gstins: [], address: "Kothrud, Pune", score: 5, status: "new" },
  { id: 4, name: "Sunrise HVAC Distributors", domain: "sunrisehvac.example", website: "https://sunrisehvac.example", emails: ["orders@sunrisehvac.example"], phones: ["+919000000004"], gstins: [], address: "Pimpri, Pune", score: 5, status: "new" },
  { id: 5, name: "Metro AC Wholesale", domain: "metroacwholesale.example", website: "https://metroacwholesale.example", emails: ["contact@metroacwholesale.example"], phones: [], gstins: [], address: "Wakad, Pune", score: 4, status: "new" },
  { id: 6, name: "Frost Point Dealers", domain: "frostpoint.example", website: "https://frostpoint.example", emails: [], phones: ["+919000000006"], gstins: [], address: "Baner, Pune", score: 4, status: "new" },
  { id: 7, name: "Zenith Climate Care", domain: "zenithclimate.example", website: "https://zenithclimate.example", emails: ["hello@zenithclimate.example"], phones: ["+919000000007"], gstins: [], address: "Viman Nagar, Pune", score: 3, status: "new" },
  { id: 8, name: "Evergreen Appliances", domain: "evergreenapp.example", website: "https://evergreenapp.example", emails: ["support@evergreenapp.example"], phones: [], gstins: [], address: "Camp, Pune", score: 3, status: "new" },
];

export const DEMO_SCRAPE = {
  name: "Acme Steel Pvt Ltd",
  description: "Manufacturer of industrial fasteners, bolts and nuts.",
  logo_url: "",
  address: "Plot 5, Bhosari MIDC, Pune, Maharashtra, 411026",
  emails: ["sales@acmesteel.example"],
  phones: ["+919000000010"],
  gstins: ["27AAPFU0939F1ZV"],
  social_links: { linkedin: "https://www.linkedin.com/company/acme-steel-example" },
  products: [
    { name: "Steel Bolt M10", sku: "BOLT-10", brand: "Acme", price: "10.50", currency: "INR" },
    { name: "Hex Nut M10", sku: "NUT-10", brand: "Acme", price: "2.25", currency: "INR" },
  ],
};
