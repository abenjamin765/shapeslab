// Every component's script imports on a server: in Node, with no DOM and no navigator, so that a server render
// (Next.js, React Server Components, Astro, SvelteKit) can import a component without throwing. Importing may
// define functions and constants but must not touch the page; the page is read when a function runs.
// Run by npm test.  node scripts/check-server.mjs
import { readdir } from "node:fs/promises"; import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url"; import { join } from "node:path";
const root = fileURLToPath(new URL("..", import.meta.url));
const dirs = await readdir(join(root, "components"), { withFileTypes: true });
const files = ["components/motion.js", "components/rove.js"];
for (const d of dirs.filter(d => d.isDirectory())) {
  for (const f of await readdir(join(root, "components", d.name))) if (f.endsWith(".js")) files.push(`components/${d.name}/${f}`);
}
let bad = 0;
for (const f of files) {
  // a fresh process each, so one module's import cannot hide another's; Node's own navigator is switched off
  try {
    execFileSync(process.execPath, ["--no-experimental-global-navigator", "--input-type=module", "-e",
      `if (globalThis.document || globalThis.window || globalThis.navigator) throw new Error("not a bare server"); await import(${JSON.stringify(join(root, f))});`],
      { stdio: "pipe" });
    console.log(`  ok   ${f} imports with no DOM`);
  } catch (e) {
    bad++; console.log(`  FAIL ${f}: ${String(e.stderr).split("\n").find(l => /Error/.test(l)) ?? e.message}`);
  }
}
if (files.length < 20) { bad++; console.log(`  FAIL found only ${files.length} scripts`); }
process.exit(bad ? 1 : 0);
