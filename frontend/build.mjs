import { build } from "esbuild";

await build({
  entryPoints: ["src/card.ts"],
  outfile: "../custom_components/transit_commute/frontend/transit-commute-card.js",
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2021",
  tsconfig: "tsconfig.json",
  legalComments: "none",
});
