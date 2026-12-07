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

/* Install the clean Royal Arena launcher emblem on every Android build. */
const { mkdir } = await import("node:fs/promises");
const drawableDir = resolve("android/app/src/main/res/drawable");
const mipmapDir = resolve("android/app/src/main/res/mipmap-anydpi-v26");
const valuesDir = resolve("android/app/src/main/res/values");
await Promise.all([mkdir(drawableDir,{recursive:true}),mkdir(mipmapDir,{recursive:true}),mkdir(valuesDir,{recursive:true})]);

const foreground = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
 android:width="108dp" android:height="108dp" android:viewportWidth="512" android:viewportHeight="512">
 <path android:fillColor="#00000000" android:strokeColor="#E8BD69" android:strokeWidth="13"
  android:pathData="M256,42 A214,214 0,1 1,255.9 42 Z"/>
 <path android:fillColor="#F2C45E" android:strokeColor="#80531C" android:strokeWidth="7" android:strokeLineJoin="round"
  android:pathData="M158,157 L137,85 L211,124 L256,57 L301,124 L375,85 L354,157 Z"/>
 <path android:fillColor="#FFE29A" android:strokeColor="#80531C" android:strokeWidth="6"
  android:pathData="M163,158 L349,158 L336,188 L176,188 Z"/>
 <path android:fillColor="#E7D9B8" android:strokeColor="#293B50" android:strokeWidth="12" android:strokeLineJoin="round"
  android:pathData="M173,395 C187,365 209,341 220,309 C196,287 181,260 185,230 C190,194 221,174 260,177 L291,181 L317,153 L346,181 L330,215 C354,242 359,274 343,307 L321,344 L359,382 L359,405 L153,405 Z"/>
 <path android:fillColor="#F2C45E" android:pathData="M211,222 C228,202 252,198 279,204 L300,224 L276,244 L244,240 L232,260 C258,253 285,265 299,288 L270,307 L230,291 L204,265 Z"/>
 <path android:fillColor="#173A68" android:pathData="M292,206 L316,184 L322,216 L301,235 Z"/>
 <path android:fillColor="#172B45" android:pathData="M277,250 A8,8 0 1,0 293,250 A8,8 0 1,0 277,250 Z"/>
 <path android:fillColor="#B27A2A" android:strokeColor="#F2C45E" android:strokeWidth="8"
  android:pathData="M147,393 Q256,365 365,393 L381,425 Q256,449 131,425 Z"/>
</vector>`;
await writeFile(resolve(drawableDir,"ic_launcher_foreground.xml"),foreground);
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
 <background android:drawable="@color/ra_launcher_background"/>
 <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>`;
await writeFile(resolve(mipmapDir,"ic_launcher.xml"),adaptive);
await writeFile(resolve(mipmapDir,"ic_launcher_round.xml"),adaptive);
await writeFile(resolve(valuesDir,"ra_launcher_colors.xml"),`<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ra_launcher_background">#10213D</color></resources>`);

/* Ensure the Android manifest actually selects the adaptive artwork. */
xml = xml.replace(/<application\\b([^>]*)>/,(_tag,attributes)=>{
 const clean=attributes.replace(/\\s+android:icon="[^"]*"/g,"").replace(/\\s+android:roundIcon="[^"]*"/g,"");
 return '<application'+clean+' android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round">';
});
await writeFile(manifestPath,xml);
console.log("Installed the Royal Arena crown-and-knight adaptive launcher icon.");
