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
for (const f of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
])
  cpSync("node_modules/pyodide/" + f, "dist/python/" + f);
const numpy = JSON.parse(readFileSync("node_modules/pyodide/pyodide-lock.json"))
  .packages.numpy;
const wheel = readFileSync("vendor/" + numpy.file_name);
if (createHash("sha256").update(wheel).digest("hex") !== numpy.sha256)
  throw new Error(
    "The bundled NumPy wheel does not match the Pyodide lockfile.",
  );
writeFileSync("dist/python/" + numpy.file_name, wheel);
const files = readdirSync("dist").filter(
  (f) => !["python", "sw.js"].includes(f),
);
const hash = createHash("sha256");
hash.update(readFileSync("package-lock.json"));
for (const f of files) hash.update(readFileSync("dist/" + f));
writeFileSync(
  "dist/sw.js",
  `const name='odds-'+${JSON.stringify(hash.digest("hex").slice(0, 12))}
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(['./',...${JSON.stringify(files)}])))
self.onactivate=e=>e.waitUntil(Promise.all([clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('odds-')&&k!==name).map(k=>caches.delete(k))))]))
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin)return
 e.respondWith(caches.open(name).then(async c=>{
 const hit=await c.match(e.request)
 if(hit)return hit
 const r=await fetch(e.request)
 if(url.pathname.includes('/python/')&&r.ok)await c.put(e.request,r.clone())
 return r
 }))
}`,
);
