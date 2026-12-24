// Usage: node check-html.mjs <build-dir> [expected-origin]
// Reports what a crawler that doesn't run JavaScript finds in built HTML.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const [dir, expected] = process.argv.slice(2);
if (!dir || !existsSync(dir)) {
  console.error("Usage: node check-html.mjs <build-dir> [expected-origin]");
  process.exit(2);
}

function* htmlFiles(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html") && !/^(_not-found|404|500)\.html$/.test(entry.name)) yield path;
  }
}

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const attr = (tag, name) => {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag ?? "");
  return match?.[1] ?? match?.[2];
};
const types = (node) => {
  if (Array.isArray(node)) return node.flatMap(types);
  if (!node || typeof node !== "object") return [];
  return [node["@type"], ...types(node["@graph"])].flat().filter(Boolean);
};

const origins = new Set();
const addOrigin = (url) => {
  try {
    origins.add(new URL(url).origin);
  } catch {
    console.log(`! invalid absolute URL: ${url}`);
  }
};

const files = [...htmlFiles(dir)].sort();
for (const file of files) {
  const html = readFileSync(file, "utf8");
  const metas = tags(html, "meta");
  const description = attr(metas.find((tag) => attr(tag, "name") === "description"), "content");
  const robots = metas
    .filter((tag) => /^(robots|googlebot)$/i.test(attr(tag, "name") ?? ""))
    .map((tag) => attr(tag, "content"))
    .join(", ");
  const canonical = attr(tags(html, "link").find((tag) => attr(tag, "rel") === "canonical"), "href");
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1];
  const words = (main ?? html)
    .replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const h1 = tags(html, "h1").length;
  const noAlt = tags(html, "img").filter((tag) => !/\salt(?:\s|=|>|\/)/i.test(tag)).length;

  const flags = [];
  const schema = [];
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/application\/ld\+json/i.test(attributes)) continue;
    try {
      schema.push(...types(JSON.parse(body)));
    } catch {
      flags.push("invalid JSON-LD");
    }
  }
  if (!/<title>[^<]+<\/title>/i.test(html)) flags.push("no title");
  if (!description) flags.push("no description");
  if (!canonical) flags.push("no canonical");
  else addOrigin(canonical);
  if (h1 !== 1) flags.push(`${h1} h1`);
  if (/noindex|nosnippet|none|max-snippet:\s*0/i.test(robots)) flags.push(`robots: ${robots}`);
  if (words < 100) flags.push("little text in raw HTML");
  if (noAlt) flags.push(`${noAlt} img without alt`);

  console.log(`${relative(dir, file)}  words=${words}  schema=${schema.join(",") || "none"}  ${flags.length ? `! ${flags.join("; ")}` : "ok"}`);
}

console.log(`\nPages: ${files.length}`);
if (files.length) {
  console.log(`Newest page built: ${new Date(Math.max(...files.map((file) => statSync(file).mtimeMs))).toISOString()}`);
}
for (const name of ["robots.txt", "sitemap.xml"]) {
  const path = join(dir, name);
  if (!existsSync(path)) {
    console.log(`! ${name} missing`);
    continue;
  }
  const text = readFileSync(path, "utf8");
  if (name === "robots.txt") console.log(`robots.txt:\n${text.trim()}`);
  else {
    const urls = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
    urls.forEach(addOrigin);
    console.log(`sitemap.xml: ${urls.length} URLs`);
  }
}
console.log(`Origins: ${[...origins].join(", ") || "none"}`);
if (expected) {
  const wanted = new URL(expected).origin;
  for (const origin of origins) if (origin !== wanted) console.log(`! ${origin} is not ${wanted}`);
}
