import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const android = path.join(root, "android");
const applicationId = "com.royalarena.game"; // Must match capacitor.config.json and the APK package name.
if (!fs.existsSync(android)) throw new Error("Capacitor Android project was not generated.");

function findFile(dir, filename) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findFile(full, filename);
      if (found) return found;
    } else if (entry.name === filename) return full;
  }
  return null;
}

const mainActivity = findFile(path.join(android, "app", "src", "main"), "MainActivity.java");
if (!mainActivity) throw new Error("Could not find generated MainActivity.java.");
let main = fs.readFileSync(mainActivity, "utf8");
if (!main.includes("RoyalUpdaterPlugin.class")) {
  const packageLine = main.match(/^package [^;]+;/m)?.[0];
  if (!packageLine) throw new Error("Could not identify MainActivity package.");
  main = main.replace(packageLine, packageLine + "\n\nimport android.os.Bundle;\nimport com.royalarena.game.updater.RoyalUpdaterPlugin;");
  const classMatch = main.match(/public class MainActivity extends BridgeActivity\s*\{/);
  if (!classMatch) throw new Error("Unexpected MainActivity structure; refusing unsafe patch.");
  main = main.replace(classMatch[0], classMatch[0] + "\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(RoyalUpdaterPlugin.class);\n        super.onCreate(savedInstanceState);\n    }");
  fs.writeFileSync(mainActivity, main);
}

const javaDir = path.join(android, "app", "src", "main", "java", "com", "royalarena", "game", "updater");
fs.mkdirSync(javaDir, { recursive: true });
const javaSource = `package com.royalarena.game.updater;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;
import java.io.File;

@CapacitorPlugin(name = "RoyalUpdater")
public class RoyalUpdaterPlugin extends Plugin {
    private static final String PREFS = "royal_arena_updater";
    private static final String DOWNLOAD_ID = "download_id";

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            android.content.pm.PackageInfo info;
            if (Build.VERSION.SDK_INT >= 33) {
                info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), android.content.pm.PackageManager.PackageInfoFlags.of(0));
            } else {
                info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            }
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            JSObject result = new JSObject();
            result.put("versionCode", code);
            result.put("versionName", info.versionName);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read the installed app version.", error);
        }
    }

    @PluginMethod
    public void downloadApk(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName", "royal-arena-update.apk");
        Uri parsed;
        try { parsed = Uri.parse(url); } catch (Exception invalid) { parsed = null; }
        if (parsed == null || !"https".equals(parsed.getScheme()) ||
            !"github.com".equals(parsed.getHost()) ||
            parsed.getUserInfo() != null || parsed.getPort() != -1 ||
            parsed.getQuery() != null || parsed.getFragment() != null ||
            parsed.getPath() == null ||
            !parsed.getPath().startsWith("/nzekwechinaza18-maker/Snake-and-ladder-/releases/download/") ||
            fileName == null || !fileName.matches("[A-Za-z0-9._-]{1,80}\\.apk")) {
            call.reject("Only a versioned Royal Arena APK release URL and a safe APK filename are accepted.");
            return;
        }
        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setTitle("Royal Arena update");
            request.setDescription("Downloading the latest Royal Arena version");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_DOWNLOADS, fileName);
            long id = manager.enqueue(request);
            getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(DOWNLOAD_ID, id).apply();
            JSObject result = new JSObject();
            result.put("downloadId", id);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not start the APK download.", error);
        }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        long id = call.getLong("downloadId", -1L);
        if (id < 0) {
            call.reject("Invalid download ID.");
            return;
        }
        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id));
        try {
            if (cursor == null || !cursor.moveToFirst()) {
                call.reject("Download not found.");
                return;
            }
            int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            JSObject result = new JSObject();
            if (status == DownloadManager.STATUS_SUCCESSFUL) {
                String localUri = cursor.getString(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI));
                result.put("status", "complete");
                result.put("filePath", Uri.parse(localUri).getPath());
            } else if (status == DownloadManager.STATUS_FAILED) {
                result.put("status", "failed");
                result.put("reason", cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)));
            } else {
                result.put("status", "downloading");
            }
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read download status.", error);
        } finally {
            if (cursor != null) cursor.close();
        }
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject result = new JSObject();
        result.put("granted", granted);
        call.resolve(result);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        String filePath = call.getString("filePath");
        if (filePath == null) {
            call.reject("APK file path is missing.");
            return;
        }
        try {
            File apk = new File(filePath).getCanonicalFile();
            File downloadDir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (downloadDir == null) {
                call.reject("The app download folder is unavailable.");
                return;
            }
            String allowedRoot = downloadDir.getCanonicalPath() + File.separator;
            if (!apk.getPath().startsWith(allowedRoot) || !apk.getName().endsWith(".apk") || !apk.isFile()) {
                call.reject("The APK is missing or outside Royal Arena's private download folder.");
                return;
            }
            Uri contentUri = FileProvider.getUriForFile(getContext(),
                getContext().getPackageName() + ".fileprovider", apk);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Android could not open the APK installer.", error);
        }
    }
}
`;
fs.writeFileSync(path.join(javaDir, "RoyalUpdaterPlugin.java"), javaSource);

const manifestPath = path.join(android, "app", "src", "main", "AndroidManifest.xml");
let manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes("android.permission.REQUEST_INSTALL_PACKAGES")) {
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <application');
}
if (!manifest.includes("androidx.core.content.FileProvider")) {
  const provider = `
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/royal_arena_file_paths" />
        </provider>
`;
  manifest = manifest.replace("</application>", provider + "    </application>");
}
fs.writeFileSync(manifestPath, manifest);

const xmlDir = path.join(android, "app", "src", "main", "res", "xml");
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(path.join(xmlDir, "royal_arena_file_paths.xml"),
  '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <external-files-path name="external_downloads" path="Download/" />\n</paths>\n');

console.log("Prepared RoyalUpdater native plugin, FileProvider and Android install approval flow.");
