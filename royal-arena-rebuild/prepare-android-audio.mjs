import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const manifestPath = resolve("android/app/src/main/AndroidManifest.xml");
let xml = await readFile(manifestPath, "utf8");
const permissions = [
  '<uses-permission android:name="android.permission.RECORD_AUDIO" />',
  '<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />',
  '<uses-feature android:name="android.hardware.microphone" android:required="false" />'
];
for (const permission of permissions) {
  const name = permission.match(/android:name="([^"]+)"/)?.[1];
  if (name && !xml.includes(`android:name="${name}"`)) {
    xml = xml.replace("<application", permission + "\n    <application");
  }
}
await writeFile(manifestPath, xml);
console.log("Added Android microphone and audio permissions for WebRTC calling.");

/* Install a compact, purpose-built Royal Arena adaptive launcher icon. */
const { mkdir } = await import("node:fs/promises");
const drawableDir = resolve("android/app/src/main/res/drawable");
const mipmapDir = resolve("android/app/src/main/res/mipmap-anydpi-v26");
await mkdir(drawableDir, { recursive: true });
await mkdir(mipmapDir, { recursive: true });
await writeFile(resolve(drawableDir, "ic_launcher_foreground.xml"), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
 android:width="108dp" android:height="108dp" android:viewportWidth="512" android:viewportHeight="512">
 <group android:scaleX="0.72" android:scaleY="0.72" android:pivotX="256" android:pivotY="256">
 <path android:fillColor="#F2C45E" android:strokeColor="#8C5109" android:strokeWidth="9" android:strokeLineJoin="round" android:pathData="M185,112 L169,65 L214,89 L256,40 L294,89 L343,64 L326,118 Z"/>
 <path android:fillColor="#FFDB67" android:strokeColor="#8C5109" android:strokeWidth="8" android:pathData="M186,111 L326,111 L316,137 L197,137 Z"/>
 <path android:fillColor="#F2C45E" android:strokeColor="#7B430B" android:strokeWidth="12" android:strokeLineJoin="round" android:pathData="M150,381 Q164,346 182,320 L170,274 Q151,230 177,187 L206,137 Q219,113 249,117 L283,128 L304,105 L333,130 L326,166 Q355,187 360,228 L348,279 Q341,313 365,348 L379,381 Z"/>
 <path android:fillColor="#FFF0A2" android:pathData="M204,177 Q228,152 268,158 L288,184 L267,205 L229,202 L218,229 Q248,224 273,241 L290,272 L252,292 L211,273 L190,245 Z"/>
 <path android:fillColor="#143D79" android:pathData="M286,158 L311,137 L318,169 L297,190 Z"/>
 <path android:fillColor="#092E70" android:strokeColor="#F2C45E" android:strokeWidth="10" android:pathData="M170,376 Q256,353 373,376 L397,407 Q266,430 133,407 Z"/>
 <path android:fillColor="#087D42" android:strokeColor="#075D35" android:strokeWidth="9" android:strokeLineCap="round" android:pathData="M93,320 C115,253 177,265 215,306 C257,351 312,355 351,316 C382,285 420,295 427,329 C435,366 385,389 341,377 C286,362 255,409 197,409 C141,409 95,382 93,320 Z"/>
 <path android:fillColor="#A7F34B" android:pathData="M99,320 C120,267 177,278 215,314 C257,359 312,365 351,325 C382,294 412,301 419,330 C425,359 382,377 341,365 C286,350 255,397 197,397 C147,397 105,375 99,320 Z"/>
 <path android:fillColor="#A7F34B" android:strokeColor="#075D35" android:strokeWidth="8" android:pathData="M82,312 Q56,283 70,257 Q85,231 118,244 Q145,254 143,284 Q140,315 111,326 Z"/>
 <path android:fillColor="#FFFFFF" android:pathData="M83,259 A8,12 0 1 0 99,259 A8,12 0 1 0 83,259 M113,263 A8,12 0 1 0 129,263 A8,12 0 1 0 113,263"/>
 <path android:fillColor="#102C57" android:pathData="M89,266 A4,4 0 1 0 97,266 A4,4 0 1 0 89,266 M119,270 A4,4 0 1 0 127,270 A4,4 0 1 0 119,270"/>
 <path android:fillColor="#BD2036" android:pathData="M99,302 Q115,309 131,297" />
 <path android:fillColor="#F2C45E" android:pathData="M355,365 L423,115 L438,119 L370,369 Z M415,380 L482,130 L497,134 L430,384 Z M374,296 L440,314 L444,300 L378,282 Z M386,247 L453,265 L457,251 L390,233 Z M400,197 L466,214 L470,200 L404,183 Z M413,151 L477,167 L481,153 L417,137 Z"/>
</group>
</vector>`);
await writeFile(resolve(mipmapDir, "ic_launcher.xml"), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
 <background android:drawable="@color/ra_launcher_background"/>
 <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>`);
await writeFile(resolve(mipmapDir, "ic_launcher_round.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n <background android:drawable="@color/ra_launcher_background"/>\n <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n</adaptive-icon>`);
const colorsPath = resolve("android/app/src/main/res/values/ra_launcher_colors.xml");
await mkdir(resolve("android/app/src/main/res/values"), { recursive: true });
await writeFile(colorsPath, `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ra_launcher_background">#171015</color></resources>`);
console.log("Installed the Royal Arena adaptive launcher icon.");
