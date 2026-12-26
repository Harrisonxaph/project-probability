import {
  cpSync,
  mkdirSync,
  writeFileSync,
  readdirSync,
  readFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
cpSync("src", "dist", { recursive: true });
mkdirSync("dist/python", { recursive: true });
const runtimeFiles = [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];
for (const f of runtimeFiles)
  cpSync("node_modules/pyodide/" + f, "dist/python/" + f);
const pythonPackages = JSON.parse(
  readFileSync("node_modules/pyodide/pyodide-lock.json"),
).packages;
for (const name of [
  "numpy",
  "scikit-learn",
  "scipy",
  "openblas",
  "joblib",
  "threadpoolctl",
]) {
  const { file_name, sha256 } = pythonPackages[name];
  const asset = readFileSync("vendor/" + file_name);
  if (createHash("sha256").update(asset).digest("hex") !== sha256)
    throw new Error(
      `The bundled ${name} asset does not match the Pyodide lockfile.`,
    );
  writeFileSync("dist/python/" + file_name, asset);
  runtimeFiles.push(file_name);
}
cpSync("vendor/LICENSE-OpenBLAS.txt", "dist/python/LICENSE-OpenBLAS.txt");
const files = readdirSync("src").sort();

function version(directory, names) {
  const hash = createHash("sha256");
  for (const name of names) {
    hash.update(name + "\0");
    hash.update(
      createHash("sha256")
        .update(readFileSync(directory + "/" + name))
        .digest(),
    );
  }
  return hash.digest("hex").slice(0, 12);
}

const configuration = {
  coreFiles: ["./", ...files],
  coreVersion: version("dist", files),
  runtimeFiles,
  runtimeVersion: version("dist/python", runtimeFiles),
};
const declarations = Object.entries(configuration)
  .map(([name, value]) => `const ${name} = ${JSON.stringify(value)};`)
  .join("\n");
writeFileSync(
  "dist/sw.js",
  readFileSync("service-worker.js", "utf8").replace(
    "/* build-config */",
    declarations,
  ),
);
