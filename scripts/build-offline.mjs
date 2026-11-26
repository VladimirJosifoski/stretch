// Offline build used while developing in a sandbox with no npm registry access.
// It does what `vite build` does for this project: bundle with esbuild, compile Tailwind v4,
// copy /public. With normal internet access, use `npm install && npm run build` instead.
import { build } from "esbuild";
import { compile } from "tailwindcss";
import { readFile, writeFile, mkdir, cp, readdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, process.argv[2] ?? "dist");
const NODE_PATHS = (process.env.NODE_PATH ?? "").split(":").filter(Boolean);
const require = createRequire(import.meta.url);
const twDir = path.dirname(require.resolve("tailwindcss/package.json", { paths: NODE_PATHS }));

await mkdir(path.join(out, "assets"), { recursive: true });

const js = await build({
  entryPoints: [path.join(root, "src/main.tsx")],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  nodePaths: NODE_PATHS,
  loader: { ".css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: path.join(out, "assets/app.js"),
  metafile: true,
});

// Tailwind: collect candidate class names from the source, like the Vite plugin's scanner.
const files = [];
const walk = async (dir) => {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (/\.(tsx?|html)$/.test(e.name)) files.push(p);
  }
};
await walk(path.join(root, "src"));
const candidates = new Set();
for (const f of files) for (const m of (await readFile(f, "utf8")).matchAll(/[^\s"'`{}<>]+/g)) candidates.add(m[0]);

const cssSource = await readFile(path.join(root, "src/index.css"), "utf8");
const compiler = await compile(cssSource, {
  base: path.join(root, "src"),
  loadStylesheet: async (id, base) => {
    const file = id === "tailwindcss" ? path.join(twDir, "index.css") : id.startsWith("tailwindcss/") ? path.join(twDir, id.slice(12)) : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: await readFile(file, "utf8") };
  },
});
const css = compiler.build([...candidates]);
const minCss = (await build({ stdin: { contents: css, loader: "css" }, minify: true, write: false })).outputFiles[0].text;
await writeFile(path.join(out, "assets/app.css"), minCss);

await cp(path.join(root, "public"), out, { recursive: true });
const html = (await readFile(path.join(root, "index.html"), "utf8"))
  .replace('<script type="module" src="/src/main.tsx"></script>', '<script type="module" src="/assets/app.js"></script>')
  .replace("</head>", '  <link rel="stylesheet" href="/assets/app.css" />\n  </head>');
await writeFile(path.join(out, "index.html"), html);

const kb = (n) => `${(n / 1024).toFixed(0)} kB`;
console.log(`built → ${path.relative(root, out)}  js ${kb(Object.values(js.metafile.outputs)[0].bytes)}  css ${kb(minCss.length)}`);
