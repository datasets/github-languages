// Recomputes the numbers quoted in README.md:  node scripts/facts.mjs
import { readFileSync } from "node:fs";
const read = (f) => { const [h, ...rows] = readFileSync(new URL(`../data/${f}.csv`, import.meta.url), "utf8").trim().split("\n").map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const L = read("languages"), E = read("extensions"), S = Object.values(Object.groupBy(E, (e) => e.extension)).filter((g) => g.length > 1).map((g) => ({ extension: g[0].extension, language_count: g.length, languages: g.map((x) => x.language).join("; ") })).sort((a, b) => b.language_count - a.language_count), C = read("language-colors");
const count = (xs, k) => xs.reduce((m, x) => ((m[x[k]] = (m[x[k]] ?? 0) + 1), m), {});
const exts = new Set(E.map((e) => e.extension)).size, colors = count(C.map((c) => ({ c: c.color.toLowerCase() })), "c");
console.log("languages", L.length, count(L, "type"));
console.log("extensions", exts, "shared", S.length, `1 in ${(exts / S.length).toFixed(2)}`);
console.log("top shared", S.slice(0, 5).map((s) => `${s.extension} ${s.language_count}`).join(", "));
for (const e of [".h", ".ts", ".md", ".rs", ".m", ".json"]) console.log(e, S.find((s) => s.extension === e)?.languages);
console.log("most extensions", [...L].sort((a, b) => b.extension_count - a.extension_count).slice(0, 4).map((l) => `${l.language} ${l.extension_count}`).join(", "));
console.log("data or prose", L.filter((l) => /data|prose/.test(l.type)).length, (L.filter((l) => /data|prose/.test(l.type)).length / L.length).toFixed(3));
console.log("types of", ["SQL", "JSON", "Markdown", "YAML"].map((n) => `${n} ${L.find((l) => l.language === n).type}`).join(", "));
console.log("colored", C.length, "none", L.length - C.length, count(C, "color_family"), `blue ${(count(C, "color_family").Blue / C.length).toFixed(3)}`);
console.log("colors used by several languages", Object.values(colors).filter((n) => n > 1).length);
console.log("with a parent", L.filter((l) => l.parent_language).length, "no extension", L.filter((l) => l.extension_count === "0").length);
console.log("file names", new Set(read("filenames").map((f) => f.filename)).size, "aliases", read("aliases").length);
