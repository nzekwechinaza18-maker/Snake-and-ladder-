import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let checked = 0;
for (let index = 0; index < scripts.length; index += 1) {
  const attrs = scripts[index][1] || "";
  if (/type\s*=\s*["']importmap["']/i.test(attrs)) continue;
  let source = scripts[index][2] || "";
  const isModule = /type\s*=\s*["']module["']/i.test(attrs);
  source = source.replace(/^\s*import[^\n]*;?\s*$/gm, "");
  const executable = isModule ? "(async function(){\n" + source + "\n})()" : source;
  try {
    new vm.Script(executable, { filename: "index.html:inline-script-" + index });
    checked += 1;
  } catch (error) {
    console.error("Inline script " + index + " failed syntax validation:");
    console.error(error.stack || error.message);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log("Validated " + checked + " inline JavaScript blocks.");
