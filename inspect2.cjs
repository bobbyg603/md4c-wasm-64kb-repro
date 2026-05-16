const fs = require("fs"); const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "node_modules/react-native-enriched-markdown/lib/module/web/wasm/md4c.js"), "utf8");
async function makeParser() {
  const s = { exports: {} };
  new Function("module","exports",src)(s, s.exports);
  return (await s.exports()).cwrap("parseMarkdown","string",["string","number","number"]);
}
(async () => {
  let p = await makeParser();
  console.log('65260 (fresh):', p("a".repeat(65260), 0, 0).slice(0, 100));
})().catch(e => console.log('threw:', e.message.slice(0,100)));
