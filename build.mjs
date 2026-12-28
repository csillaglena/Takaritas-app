import { build } from "esbuild";
import fs from "node:fs";
import { createHash } from "node:crypto";
await build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  minify: true,
  outfile: "docs/app.js",
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
});
const hash = createHash("sha256");
for (const f of fs.readdirSync("docs").filter((f) => f != "sw.js"))
  hash.update(fs.readFileSync("docs/" + f));
fs.writeFileSync(
  "docs/sw.js",
  fs
    .readFileSync("src/sw.js", "utf8")
    .replace("VERSION", hash.digest("hex").slice(0, 12)),
);
