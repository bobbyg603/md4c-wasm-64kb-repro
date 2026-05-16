const fs = require("fs"); const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "node_modules/react-native-enriched-markdown/lib/module/web/wasm/md4c.js"), "utf8");
async function makeParser() {
  const s = { exports: {} };
  new Function("module","exports",src)(s, s.exports);
  return (await s.exports()).cwrap("parseMarkdown","string",["string","number","number"]);
}
(async () => {
  // Use a fresh module per call — no cross-call corruption
  let p = await makeParser();
  console.log('65259:', p("a".repeat(65259), 0, 0).slice(0, 100));
})().catch(e => console.log('threw:', e.message.slice(0,100)));
