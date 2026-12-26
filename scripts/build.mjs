// Source: https://github.com/github-linguist/linguist (lib/linguist/languages.yml at the latest release)
// Retrieved: 2026-12-26 (first copy; the scheduled job refetches it weekly)
// Terms: MIT licence, "Permission is hereby granted, free of charge, to any person obtaining a copy of this
//   software and associated documentation files (the "Software"), to deal in the Software without restriction",
//   provided the copyright and permission notice is kept. https://github.com/github-linguist/linguist/blob/main/LICENSE
//
//   node scripts/build.mjs             fetch the latest release, archive it, build data/ and the chart text
//   node scripts/build.mjs --offline   build from what is already in archive/
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (p) => join(ROOT, p);
const REPO = "github-linguist/linguist";
const need = (ok, message) => { if (!ok) throw new Error(message); };

async function get(url, headers = {}) {
  const res = await fetch(url, { headers: { "user-agent": "DataHub (datahub.io)", ...headers }, signal: AbortSignal.timeout(60_000) });
  need(res.ok, `fetch failed: ${res.status} ${url}`);
  const text = await res.text();
  console.log(`fetched ${url} (${Buffer.byteLength(text)} bytes)`);
  return text;
}

if (!process.argv.includes("--offline")) {
  // The release, not the main branch: releases are what GitHub.com runs.
  const token = process.env.GH_TOKEN;
  const latest = JSON.parse(await get(`https://api.github.com/repos/${REPO}/releases/latest`, token ? { authorization: `Bearer ${token}` } : {}));
  need(/^v\d+\.\d+\.\d+$/.test(latest.tag_name ?? ""), `unexpected release tag: ${latest.tag_name}`);
  need(/^\d{4}-\d\d-\d\d/.test(latest.published_at ?? ""), `release without a date: ${latest.published_at}`);
  const yaml = await get(`https://raw.githubusercontent.com/${REPO}/${latest.tag_name}/lib/linguist/languages.yml`);
  writeFileSync(at("archive/languages.yml"), yaml);
  writeFileSync(at("archive/release.json"), JSON.stringify({ tag: latest.tag_name, published: latest.published_at.slice(0, 10) }, null, 2) + "\n");
  try { writeFileSync(at("archive/LICENSE"), await get(`https://raw.githubusercontent.com/${REPO}/${latest.tag_name}/LICENSE`)); }
  catch (e) { console.log(`keeping the archived licence: ${e.message}`); }
}

// ---- read and check the source

const source = parse(readFileSync(at("archive/languages.yml"), "utf8"));
need(source && typeof source === "object" && !Array.isArray(source), "languages.yml is not a list of named languages");
const langs = Object.entries(source).map(([name, v]) => ({ name, ...v }));
need(langs.length >= 800, `only ${langs.length} languages; there were 869 in December 2026`);
const TYPES = new Set(["programming", "markup", "data", "prose"]);
const names = new Set(langs.map((l) => l.name)), ids = new Set();
for (const l of langs) {
  need(TYPES.has(l.type), `${l.name}: unknown type ${l.type}`);
  need(Number.isInteger(l.language_id) && !ids.has(l.language_id), `${l.name}: missing or repeated language_id ${l.language_id}`);
  ids.add(l.language_id);
  need(l.color === undefined || /^#[0-9a-f]{6}$/i.test(l.color), `${l.name}: bad color ${l.color}`);
  need(l.group === undefined || names.has(l.group), `${l.name}: unknown parent language ${l.group}`);
  for (const k of ["extensions", "filenames", "aliases"]) {
    l[k] ??= [];
    need(Array.isArray(l[k]) && l[k].every((x) => typeof x === "string" && x.trim() === x && x), `${l.name}: bad ${k}`);
    need(new Set(l[k]).size === l[k].length, `${l.name}: repeats a value in ${k}`);
  }
  need(l.extensions.every((e) => /^\.\S+$/.test(e)), `${l.name}: an extension without a dot, or with a space`);
}
// A field that is renamed at the source would otherwise look like a list of blanks.
const share = (f) => langs.filter(f).length / langs.length;
need(share((l) => l.color) > 0.7, "fewer than 70% of languages have a color: was the field renamed?");
need(share((l) => l.extensions.length) > 0.85, "fewer than 85% of languages have an extension: was the field renamed?");
need(share((l) => l.aliases.length) > 0.2 && share((l) => l.filenames.length) > 0.08 && share((l) => l.group) > 0.06, "aliases, filenames or group are mostly missing: was a field renamed?");
for (const [name, ext] of Object.entries({ Python: ".py", JavaScript: ".js", Java: ".java", C: ".c", Ruby: ".rb", HTML: ".html" })) {
  need(source[name]?.extensions?.[0] === ext, `${name} should have ${ext} as its first extension`);
}

// ---- shape it

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const push = (map, k, v) => (map.get(k)?.push(v) ?? map.set(k, [v]));

/** Colour family by hue in degrees; gray when red, green and blue are less than 30 (of 255) apart. */
function family(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const lightness = r * 0.299 + g * 0.587 + b * 0.114;
  if (d < 30) return { family: "Shades of gray", lightness };
  const hue = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  const bands = [[15, "Red"], [45, "Orange and brown"], [70, "Yellow"], [165, "Green"], [195, "Teal"], [255, "Blue"], [290, "Purple"], [345, "Pink"], [361, "Red"]];
  return { family: bands.find(([end]) => hue < end)[1], lightness };
}

const users = new Map();
for (const l of langs) for (const e of l.extensions) push(users, e, l.name);
langs.sort((a, b) => byText(a.name.toLowerCase(), b.name.toLowerCase()) || byText(a.name, b.name));

const languages = langs.map((l) => ({
  language: l.name, type: l.type, color: l.color, color_family: l.color && family(l.color).family,
  parent_language: l.group === l.name ? undefined : l.group,
  primary_extension: l.extensions[0], extension_count: l.extensions.length, extensions: l.extensions.join(" "), language_id: l.language_id,
}));
const extensions = langs.flatMap((l) => l.extensions.map((e, i) => ({ extension: e, language: l.name, is_primary: i === 0, languages_sharing: users.get(e).length })))
  .sort((a, b) => byText(a.extension, b.extension));
const shared = [...users].filter(([, u]) => u.length > 1)
  .map(([extension, u]) => ({ extension, language_count: u.length, languages: u.sort((a, b) => byText(a.toLowerCase(), b.toLowerCase())).join("; ") }))
  .sort((a, b) => b.language_count - a.language_count || byText(a.extension, b.extension));
// As many whole ranks as fit in the chart's 15 bars.
const cut = [...new Set(shared.map((s) => s.language_count))].sort((a, b) => a - b).find((n) => shared.filter((s) => s.language_count >= n).length <= 15) ?? shared[0].language_count;
const bars = shared.filter((s) => s.language_count >= cut);
const filenames = langs.flatMap((l) => l.filenames.map((filename) => ({ filename, language: l.name }))).sort((a, b) => byText(a.filename, b.filename));
const aliases = langs.flatMap((l) => l.aliases.map((alias) => ({ alias, language: l.name }))).sort((a, b) => byText(a.alias, b.alias));

const families = new Map();
for (const l of langs) if (l.color) push(families, family(l.color).family, { language: l.name, color: l.color, lightness: family(l.color).lightness });
const ranked = [...families].sort((a, b) => b[1].length - a[1].length || byText(a[0], b[0]));
const colors = ranked.flatMap(([color_family, list]) => list.sort((a, b) => a.lightness - b.lightness || byText(a.language, b.language))
  .map((c, i) => ({ color_family, language: c.language, color: c.color, stripe_start: i, stripe_end: i + 1 })));

// ---- write data/

function toCsv(rows) {
  const columns = Object.keys(rows[0]);
  const esc = (v) => { const s = v === undefined || v === null ? "" : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columns.join(","), ...rows.map((r) => columns.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
}
let changed = false;
for (const [file, rows] of Object.entries({ languages, extensions, "most-shared-extensions": bars, "language-colors": colors, filenames, aliases })) {
  const path = at(`data/${file}.csv`), text = toCsv(rows);
  if (!existsSync(path) || readFileSync(path, "utf8") !== text) { writeFileSync(path, text); changed = true; }
  console.log(`data/${file}.csv: ${rows.length} rows`);
}

// ---- write the sentences and labels that quote the newest figures

const pkg = JSON.parse(readFileSync(at("datapackage.json"), "utf8"));
const fetched = JSON.parse(readFileSync(at("archive/release.json"), "utf8"));
// A release that leaves the list as it was changes nothing here, so no issue is opened for it.
const release = changed || !pkg.version ? fetched : { tag: `v${pkg.version}`, published: pkg.versionDate };
pkg.version = release.tag.slice(1);
pkg.versionDate = release.published;
const month = new Date(`${release.published}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const list = (xs) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const top = shared[0].language_count, leaders = shared.filter((s) => s.language_count === top).map((s) => s.extension);
const oneIn = Math.round(users.size / shared.length);
const inWords = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][oneIn] ?? String(oneIn);
pkg.description = `One in ${inWords} of the file extensions GitHub knows belongs to more than one language: ${list(leaders)} ${leaders.length > 1 ? "are" : "is"} shared by ${top}. All ${langs.length} programming, markup, data and prose languages GitHub recognizes, with extensions, colors and aliases, as of ${month}.`;

const second = shared.find((s) => s.language_count < top)?.language_count, runnersUp = shared.filter((s) => s.language_count === second).map((s) => s.extension);
const [v1, v2] = pkg.views;
v1.title = leaders.length > 1 ? `The extensions ${list(leaders)} are each shared by ${top} languages, more than any other` : `The file extension ${leaders[0]} is shared by ${top} languages, more than any other`;
v1.description = `File extensions that GitHub lists under ${cut} or more languages, as of ${month}. ${leaders[0]} can be ${list(shared[0].languages.split("; ").slice(0, 3))}, among others${second && runnersUp.length < 5 ? `; next ${runnersUp.length > 1 ? "come" : "comes"} ${list(runnersUp)}, with ${second}` : ""}. In all, ${shared.length} of ${users.size.toLocaleString("en-US")} extensions belong to more than one language, so for those the extension alone does not say which it is.`;
v1.spec.height = 24 * bars.length + 80;
v1.spec.x.domain = [0, Math.ceil(top * 1.12)];

const [[first, firstList], [runnerUp, runnerUpList]] = ranked;
const lower = (s) => s.toLowerCase();
v2.title = `${first} is the most common language color on GitHub: ${firstList.length} of ${colors.length} languages have a shade of it`;
v2.description = `Every language that has a color on GitHub, as of ${month}. Each stripe is one language in its own color, dark to light, sorted into nine families by hue. ${first} leads with ${firstList.length}, then ${lower(runnerUp)} with ${runnerUpList.length}. The other ${langs.length - colors.length} languages have no color.`;
v2.spec.y.domain = ranked.map(([f]) => f);
v2.spec.x.domain = [0, Math.ceil((firstList.length * 1.15) / 10) * 10];
v2.spec.marks[1].staticData = ranked.map(([f, l]) => ({ family: f, count: l.length, label: String(l.length) }));
writeFileSync(at("datapackage.json"), JSON.stringify(pkg, null, 2) + "\n");
console.log(changed ? `built from Linguist ${release.tag}` : `languages unchanged since Linguist ${release.tag}`);
