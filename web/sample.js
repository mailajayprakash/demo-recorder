// A small built-in demo made of drawn mock screens, so the player works before you record anything.

(function () {
  const W = 1200, H = 750;

  function screen(title, body) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui, sans-serif">
      <rect width="${W}" height="${H}" fill="#f8fafc"/>
      <rect width="${W}" height="64" fill="#ffffff"/>
      <rect y="64" width="${W}" height="1" fill="#e5e7eb"/>
      <circle cx="40" cy="32" r="14" fill="#4f46e5"/>
      <text x="66" y="39" font-size="20" font-weight="700" fill="#111827">Acme CRM</text>
      <rect y="65" width="220" height="${H - 65}" fill="#ffffff"/>
      <rect x="220" y="65" width="1" height="${H - 65}" fill="#e5e7eb"/>
      <text x="32" y="120" font-size="16" fill="#374151">Dashboard</text>
      <text x="32" y="160" font-size="16" fill="#374151">Contacts</text>
      <text x="32" y="200" font-size="16" fill="#374151">Deals</text>
      <text x="32" y="240" font-size="16" fill="#374151">Reports</text>
      <text x="260" y="125" font-size="28" font-weight="700" fill="#111827">${title}</text>
      ${body}
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const card = (x, y, w, h, label, value) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#fff" stroke="#e5e7eb"/>
    <text x="${x + 20}" y="${y + 36}" font-size="15" fill="#6b7280">${label}</text>
    <text x="${x + 20}" y="${y + 80}" font-size="32" font-weight="700" fill="#111827">${value}</text>`;

  const button = (x, y, w, label) => `
    <rect x="${x}" y="${y}" width="${w}" height="44" rx="10" fill="#4f46e5"/>
    <text x="${x + w / 2}" y="${y + 28}" font-size="16" font-weight="600" fill="#fff" text-anchor="middle">${label}</text>`;

  const row = (y, name, stage) => `
    <rect x="260" y="${y}" width="900" height="54" fill="#fff" stroke="#e5e7eb"/>
    <text x="284" y="${y + 33}" font-size="16" fill="#111827">${name}</text>
    <text x="760" y="${y + 33}" font-size="16" fill="#6b7280">${stage}</text>`;

  const pct = (px, total) => (px / total) * 100;

  window.SAMPLE_DEMO = {
    version: 1,
    title: "Acme CRM: create a deal",
    steps: [
      {
        id: "s1",
        image: screen("Dashboard",
          card(260, 160, 280, 120, "Open deals", "42") +
          card(560, 160, 280, 120, "Won this month", "$128k") +
          card(860, 160, 280, 120, "Win rate", "31%")),
        x: pct(70, W), y: pct(200, H),
        caption: "Welcome to Acme CRM. Start by opening Deals in the sidebar.",
      },
      {
        id: "s2",
        image: screen("Deals",
          button(1000, 95, 160, "+ New deal") +
          row(170, "Globex renewal", "Negotiation") +
          row(224, "Initech expansion", "Proposal") +
          row(278, "Umbrella pilot", "Qualified")),
        x: pct(1080, W), y: pct(117, H),
        caption: "Every open deal lives here. Click New deal to add one.",
      },
      {
        id: "s3",
        image: screen("New deal",
          `<text x="260" y="190" font-size="15" fill="#374151">Deal name</text>
           <rect x="260" y="200" width="500" height="44" rx="8" fill="#fff" stroke="#c7d2fe" stroke-width="2"/>
           <text x="276" y="228" font-size="16" fill="#111827">Hooli onboarding</text>
           <text x="260" y="290" font-size="15" fill="#374151">Value</text>
           <rect x="260" y="300" width="500" height="44" rx="8" fill="#fff" stroke="#e5e7eb"/>
           <text x="276" y="328" font-size="16" fill="#111827">$24,000</text>` +
          button(260, 380, 160, "Save deal")),
        x: pct(340, W), y: pct(402, H),
        caption: "Fill in the name and value, then save.",
      },
      {
        id: "s4",
        image: screen("Deals",
          button(1000, 95, 160, "+ New deal") +
          `<rect x="260" y="170" width="900" height="54" fill="#eef2ff" stroke="#c7d2fe"/>
           <text x="284" y="203" font-size="16" font-weight="600" fill="#111827">Hooli onboarding</text>
           <text x="760" y="203" font-size="16" fill="#4f46e5">New</text>` +
          row(224, "Globex renewal", "Negotiation") +
          row(278, "Initech expansion", "Proposal")),
        x: pct(330, W), y: pct(197, H),
        caption: "Done! Your new deal is at the top of the pipeline.",
      },
    ],
  };
})();
