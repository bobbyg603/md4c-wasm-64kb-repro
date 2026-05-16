# md4c WASM ~64 KB input limit repro

Minimal reproduction for [`react-native-enriched-markdown`](https://github.com/software-mansion-labs/react-native-enriched-markdown) when its web (md4c WASM) parser is given inputs around or above ~64 KB.

## Run

```sh
npm install
node repro.cjs
```

## Output on `react-native-enriched-markdown@0.5.0`

```
  64,000 bytes -> JSON  64095 bytes, Document.children=1
  65,000 bytes -> JSON     19 bytes, Document.children=0  (SILENTLY EMPTY)
  65,260 bytes -> JSON     19 bytes, Document.children=0  (SILENTLY EMPTY)
  70,000 bytes -> CRASH: RuntimeError: memory access out of bounds
 128,000 bytes -> CRASH: RuntimeError: memory access out of bounds
```

Plain ASCII input (`'a'.repeat(N)`), `underline=0`, `latexMath=0`.

## Failure modes observed

1. **Silent truncation** (~65,000 – ~69,000 bytes): the WASM parser returns
   `{"type":"Document"}` with no `children`, as if the input were empty. No exception is thrown — the caller has no way to know the parse dropped data.
2. **Memory access out of bounds** (≳70,000 bytes): the WASM module aborts.
3. (Without reloading the module between calls, a third failure mode also
   surfaces: `Aborted(Assertion failed: false && "unhandled NodeType in nodeTypeToString" at ASTSerializer.cpp,62)`.)

The repro uses a fresh module per call (the WASM heap is unrecoverable
after the aborts), so the output above is deterministic.

## How the repro loads the WASM

The package ships an Emscripten module at
`lib/module/web/wasm/md4c.js` with the binary inlined (`SINGLE_FILE=1`)
and exports the factory via CommonJS at the bottom of the file. A small
`new Function('module','exports', src)(...)` shim is used so the file
can be loaded directly without invoking the rest of the package
(react-native-web, etc.). The same WASM code path runs in the browser.
