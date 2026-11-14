#!/usr/bin/env bash
# Refresh everything under data/ from its upstream sources (see LICENSE-CONTENT.md).
# Downloads into a temp dir, validates, and only then replaces the files.
# Usage: scripts/update-data.sh            (DATA_DIR overrides the target folder)
set -euo pipefail

DATA_DIR="${DATA_DIR:-$(cd "$(dirname "$0")/.." && pwd)/data}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

fetch() { echo "↓ $2"; curl -fsSL --retry 3 -o "$tmp/$1" "$2"; }

fetch countries.json https://raw.githubusercontent.com/mledoze/countries/master/countries.json
fetch ne10.geojson   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson
fetch pt.json        https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/PeriodicTableJSON.json
fetch flags.zip      https://github.com/hampusborgos/country-flags/archive/refs/heads/main.zip

# validate: parseable JSON with the fields the generator reads
node - "$tmp" <<'EOF'
const fs = require("fs"), dir = process.argv[2];
const need = (ok, msg) => { if (!ok) { console.error("✗ " + msg); process.exit(1); } };
const c = JSON.parse(fs.readFileSync(`${dir}/countries.json`, "utf8"));
need(Array.isArray(c) && c.length > 190 && ["cca2", "cca3", "name", "area", "latlng"].every((k) => k in c[0]), "countries.json: unexpected shape");
const g = JSON.parse(fs.readFileSync(`${dir}/ne10.geojson`, "utf8"));
need(g.features?.length > 200 && ["ADM0_A3", "POP_EST", "CONTINENT"].every((k) => k in g.features[0].properties), "ne10.geojson: unexpected shape");
const p = JSON.parse(fs.readFileSync(`${dir}/pt.json`, "utf8"));
need(p.elements?.length >= 118 && ["number", "symbol", "xpos", "ypos", "atomic_mass"].every((k) => k in p.elements[0]), "pt.json: unexpected shape");
console.log(`✓ ${c.length} countries, ${g.features.length} shapes, ${p.elements.length} elements`);
EOF

mkdir "$tmp/flags-src"
unzip -q "$tmp/flags.zip" -d "$tmp/flags-src"
svgdir="$(find "$tmp/flags-src" -maxdepth 2 -type d -name svg | head -n1)"
[ -n "$svgdir" ] && [ "$(find "$svgdir" -name '*.svg' | wc -l)" -gt 190 ] || { echo "✗ flags: svg folder missing or incomplete"; exit 1; }
# every country the generator draws must have a flag
node - "$tmp/countries.json" "$svgdir" <<'EOF'
const fs = require("fs"), [cfile, svg] = process.argv.slice(2);
const missing = JSON.parse(fs.readFileSync(cfile, "utf8"))
  .filter((x) => x.unMember || x.cca2 === "VA" || x.cca2 === "PS")
  .map((x) => x.cca2.toLowerCase()).filter((cc) => !fs.existsSync(`${svg}/${cc}.svg`));
if (missing.length) { console.error("✗ flags missing for: " + missing.join(", ")); process.exit(1); }
console.log("✓ flags present for all countries");
EOF

# replace
mkdir -p "$DATA_DIR/flags"
cp "$tmp/countries.json" "$tmp/ne10.geojson" "$tmp/pt.json" "$DATA_DIR/"
find "$DATA_DIR/flags" -name '*.svg' -delete
cp "$svgdir"/*.svg "$DATA_DIR/flags/"
echo "✓ data updated in $DATA_DIR"
