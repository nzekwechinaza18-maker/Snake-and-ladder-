import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const webRoot = join(process.cwd(), "www");
const requiredFiles = [
  "index.html",
  "app.js",
  "firebase.js",
  "engines.js",
  "audio.js",
  "voice-calls.js",
  "styles.css",
  "service-worker.js"
];
const missing = requiredFiles.filter(file => !existsSync(join(webRoot, file)));
if (missing.length) {
  console.error("[Android bundle] Missing required web assets:", missing.join(", "));
  process.exit(1);
}
const appSource = readFileSync(join(webRoot, "app.js"), "utf8");
if (!appSource.includes("./firebase.js") && !appSource.includes("'./firebase.js'")) {
  console.error("[Android bundle] app.js no longer references the expected Firebase module.");
  process.exit(1);
}
const firebaseSource = readFileSync(join(webRoot, "firebase.js"), "utf8");
if (!firebaseSource.includes("firebase-auth.js") || !firebaseSource.includes("firebase-database.js")) {
  console.error("[Android bundle] firebase.js is missing the Auth or Realtime Database SDK imports.");
  process.exit(1);
}
console.log("[Android bundle] Required app assets and Firebase Auth/Database module are present.");
