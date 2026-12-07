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
 android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
 <path android:fillColor="#F1C45E" android:strokeColor="#81521F" android:strokeWidth="2"
  android:pathData="M22,47 L16,25 L34,38 L54,14 L74,38 L92,25 L86,47 Z"/>
 <path android:fillColor="#FFF0B5" android:pathData="M24,50 L84,50 L79,61 L29,61 Z"/>
 <path android:fillColor="#9D2638" android:pathData="M28,64 L80,64 L74,88 L34,88 Z"/>
 <path android:fillColor="#F5D77D" android:pathData="M43,72 L54,67 L65,72 L65,82 L54,87 L43,82 Z"/>
 <path android:fillColor="#70202D" android:pathData="M50,73 L58,73 L58,81 L50,81 Z"/>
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
