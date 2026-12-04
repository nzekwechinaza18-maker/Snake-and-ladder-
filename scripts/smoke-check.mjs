import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const failures = [];
const checked = [];
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const exists = file => fs.existsSync(path.join(root, file));

function checkSyntax(source, label) {
  const temp = path.join(os.tmpdir(), `royal-arena-${process.pid}-${checked.length}.mjs`);
  fs.writeFileSync(temp, source);
  const result = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
  fs.rmSync(temp, { force: true });
  if (result.status !== 0) failures.push(`${label}: ${result.stderr || result.stdout}`);
  else checked.push(label);
}

for (const file of ["package.json", "capacitor.config.json"]) {
  try { JSON.parse(read(file)); checked.push(`${file} JSON`); }
  catch (error) { failures.push(`${file}: ${error.message}`); }
}

const html = read("index.html");
const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let match, inlineIndex = 0;
while ((match = scriptPattern.exec(html))) {
  const attrs = match[1];
  const body = match[2].trim();
  const src = attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
  if (src) {
    const clean = src.split(/[?#]/)[0];
    if (/^(https?:)?\/\//i.test(clean) || clean.startsWith("data:")) continue;
    const local = clean.replace(/^\.\//, "");
    if (!exists(local)) failures.push(`index.html references missing script: ${src}`);
    else checked.push(`script reference ${src}`);
    continue;
  }
  if (!body) continue;
  if (/\btype=["']importmap["']/i.test(attrs)) {
    try { JSON.parse(body); checked.push("HTML import map JSON"); }
    catch (error) { failures.push(`HTML import map: ${error.message}`); }
  } else {
    checkSyntax(body, `inline script ${++inlineIndex}`);
  }
}

for (const folder of ["js", "games"]) {
  const dir = path.join(root, folder);
  if (!fs.existsSync(dir)) { failures.push(`Missing required directory: ${folder}/`); continue; }
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(folder, name);
    if (fs.statSync(file).isFile() && /\.m?js$/i.test(name)) checkSyntax(fs.readFileSync(file, "utf8"), file);
  }
}

checkSyntax(read("service-worker.js"), "service-worker.js");


// Verify that the shipped native page contains the visual refresh, not just a source file.
const visualTheme = html.match(/<style\s+id=["']royalArcadeTheme["'][^>]*>([\s\S]*?)<\/style>/i);
if (!visualTheme) failures.push("Missing embedded Royal Arcade visual theme.");
else {
  for (const selector of ["#rollBtn", ".scene-frame", ".modal", "#socialHub", "#royalBoardGame"]) {
    if (!visualTheme[1].includes(selector)) failures.push(`Royal Arcade theme is missing required styling: ${selector}`);
    else checked.push(`visual theme selector ${selector}`);
  }
}
if (!/<script\s+src=["']\.\/js\/royal-sparkle\.js["']/.test(html)) failures.push("index.html does not load the Royal Sparkle visual effects script.");
else checked.push("Royal Sparkle visual effects script is loaded");

const sw = read("service-worker.js");
const shell = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
if (!shell) failures.push("Could not locate service-worker APP_SHELL list.");
else {
  for (const [, asset] of shell[1].matchAll(/["']([^"']+)["']/g)) {
    const local = asset.replace(/^\.\//, "");
    if (!exists(local)) failures.push(`Service worker precaches missing file: ${asset}`);
    else checked.push(`precache asset ${asset}`);
  }
}
if (/(?:voiceCalls|voiceCallStatus|friendChats|chatMessages|presence|gameState|roomCodes)(?:\/|["'])/i.test(shell?.[1] || "")) {
  failures.push("Live Firebase/WebRTC data must not be added to the static precache list.");
}


// Verify the dedicated phone-first layer is shipped and cached with the app shell.
const mobileCssPath = "assets/royal-arena-mobile.css";
if (!exists(mobileCssPath)) failures.push("Missing dedicated mobile-first screen stylesheet.");
else {
  const mobileCss = read(mobileCssPath);
  for (const token of ["#introFlow", ".app .scene-frame", "#socialHub", "#royalBoardGame", "safe-area-inset-bottom", "@media(max-width:390px)"]) {
    if (!mobileCss.includes(token)) failures.push(`Mobile screen system is missing required rule: ${token}`);
    else checked.push(`mobile screen rule ${token}`);
  }
  if (!html.includes('./assets/royal-arena-mobile.css')) failures.push("index.html does not load the mobile-first stylesheet.");
  else checked.push("mobile-first stylesheet is linked");
  if (!sw.includes("./assets/royal-arena-mobile.css")) failures.push("Service worker does not precache the mobile-first stylesheet.");
  else checked.push("mobile-first stylesheet is precached");
}

console.log(`Royal Arena smoke checks: ${checked.length} passed, ${failures.length} failed.`);
for (const item of checked) console.log(`PASS  ${item}`);
for (const item of failures) console.error(`FAIL  ${item}`);
if (failures.length) process.exitCode = 1;
