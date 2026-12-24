// Adapted from Nexara's architecture guard for IARSA's static modules.
import { readdirSync, readFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import ts from "typescript";

function* sourceFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(path);
    if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name)) yield path;
  }
}

const violations = [];
const moduleLayer = /^src\/modules\/([^/]+)\/(domain|infrastructure)\//;
const cloudflare = /^@cloudflare\//;

for (const path of sourceFiles("src")) {
  const file = relative(".", path).split(sep).join("/");
  const [, name, layer] = moduleLayer.exec(file) ?? [];
  const source = readFileSync(path, "utf8");
  const { importedFiles } = ts.preProcessFile(source, true, true);

  for (const { fileName: specifier } of importedFiles) {
    const target = specifier.startsWith("@/")
      ? posix.normalize(`src/${specifier.slice(2)}`)
      : posix.normalize(`${posix.dirname(file)}/${specifier}`);
    const [, targetName, targetLayer] = moduleLayer.exec(`${target}/`) ?? [];
    const importsModuleFile = specifier.startsWith(".") || specifier.startsWith("@/");

    if (layer === "domain" && (!importsModuleFile || name !== targetName || targetLayer !== "domain")) {
      violations.push(`${file}: domain code may only import its own domain files (${specifier})`);
    }

    if (specifier.startsWith("@supabase/")) {
      violations.push(`${file}: use Cloudflare D1 for shared storage (${specifier})`);
    }

    if (
      cloudflare.test(specifier) &&
      layer !== "infrastructure" &&
      !/^src\/modules\/[^/]+\/services\.ts$/.test(file)
    ) {
      violations.push(`${file}: Cloudflare imports belong in infrastructure or the Worker entry point (${specifier})`);
    }

    if (
      importsModuleFile &&
      targetLayer === "infrastructure" &&
      file !== `src/modules/${targetName}/services.ts` &&
      !(layer === "infrastructure" && name === targetName)
    ) {
      violations.push(`${file}: use the module's services entry point for ${specifier}`);
    }
  }
}

if (violations.length) {
  for (const message of violations) console.error(message);
  process.exitCode = 1;
} else {
  console.log("Architecture check passed.");
}
