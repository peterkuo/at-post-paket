# Austrian Post Size & Rate

Calculate Austrian Post (**Österreichische Post AG**) domestic **Brief S/M**, **Päckchen S/M** (including domestic Brief L note), and **Paketmarke PM 45 / PM 70 / PM 120** tariffs using the official **longest + shortest side** rule, and compare online Paketmarke rates against branch counter (**Filiale**) prices.

- **Region**: Austria (`AT`, domestic tariffs 2025–2026)
- **Languages**: German (`de`) and English (`en`) during Beta (auto-fallback to `en`)
- **Privacy**: 100% local and offline — zero uploads, zero external runtime CDNs, integer-unit calculation (`mm`, `g`, EUR cents)

## Features

- **Instant Size & Rate Verdict**: Enter length, width, height (`cm` or `mm`) and weight (`kg` or `g`) — orientation is sorted automatically.
- **Longest + Shortest Side Visualizer**: Proportional isometric box/tube SVG diagram with live PM 45 / PM 70 / PM 120 meter bar and remaining margin.
- **Online vs. Branch Comparison**: Automatically shows how much an online Paketmarke saves compared to weight-based counter pricing at a post office (`Filiale`).
- **Optional Add-ons & Print**: Toggle Standard vs. Express (up to 31.5 kg), tube shape, Brief/Päckchen Premium (`E+1`), or Registered Mail (`Einschreiben`), copy a formatted summary, or print/save a clean A4 sheet.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/at-post-paket/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a self-contained single HTML file.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written under the pen name **TaiOne**, which sounds like Taiwan.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
