// Minimal reproduction: `react-native-enriched-markdown` web parser
// silently truncates or crashes on inputs around ~64 KB regardless of
// content.
//
// Setup:
//   mkdir repro && cd repro
//   npm init -y && npm install react-native-enriched-markdown@0.5.0
//   # save this file as repro.cjs
//   node repro.cjs
//
// The package ships an Emscripten module at
// lib/module/web/wasm/md4c.js with the WASM binary inlined
// (SINGLE_FILE=1). It exports the factory via CommonJS at the bottom of
// the file, so it can be loaded directly with a small require shim.
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(
  path.join(__dirname, "node_modules/react-native-enriched-markdown/lib/module/web/wasm/md4c.js"),
  "utf8",
);

async function makeParser() {
  // Fresh module per call — the WASM heap is unrecoverable after the
  // assertion / out-of-bounds aborts, so each test gets its own.
  const shim = { exports: {} };
  new Function("module", "exports", src)(shim, shim.exports);
  const mod = await shim.exports();
  return mod.cwrap("parseMarkdown", "string", ["string", "number", "number"]);
}

(async () => {
  for (const [size, label] of [
    [64000, "64,000"],
    [65000, "65,000"],
    [65260, "65,260"],
    [70000, "70,000"],
    [128000, "128,000"],
  ]) {
    const parse = await makeParser();
    const input = "a".repeat(size);
    try {
      const json = parse(input, 0, 0); // underline=0, latexMath=0
      const ast = JSON.parse(json);
      const kids = ast.children?.length ?? 0;
      console.log(
        `${label.padStart(8)} bytes -> JSON ${String(json.length).padStart(6)} bytes, ` +
          `Document.children=${kids}  ${kids === 0 ? "(SILENTLY EMPTY)" : ""}`,
      );
    } catch (e) {
      console.log(`${label.padStart(8)} bytes -> CRASH: ${String(e).split("\n")[0]}`);
    }
  }
})();
