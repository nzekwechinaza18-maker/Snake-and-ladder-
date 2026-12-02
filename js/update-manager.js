/* Royal Arena automatic APK updater.
   Checks the latest signed GitHub release on launch and when connectivity returns.
   Android always presents its own final installation confirmation. */
(() => {
  const META_URL = "https://github.com/nzekwechinaza18-maker/Snake-and-ladder-/releases/latest/download/latest.json";
  const PLUGIN_NAME = "RoyalUpdater";
  let checking = false;
  let activeDownload = false;
  let pollHandle = null;

  function nativePlugin() {
    return window.Capacitor?.Plugins?.[PLUGIN_NAME] || null;
  }

  function panel() {
    let node = document.getElementById("royalUpdatePanel");
    if (node) return node;
    node = document.createElement("section");
    node.id = "royalUpdatePanel";
    node.setAttribute("role", "status");
    node.setAttribute("aria-live", "polite");
    node.style.cssText = "position:fixed;z-index:2000;left:12px;right:12px;bottom:12px;max-width:520px;margin:auto;padding:14px;border:1px solid #8fb8d8;border-radius:15px;background:#f7fbff;color:#17334b;box-shadow:0 10px 35px #0005;font:14px system-ui;display:none";
    node.innerHTML = '<div style="font-weight:900;margin-bottom:5px">Royal Arena update</div><div id="royalUpdateMessage">Checking for updates…</div><button id="royalUpdateInstall" type="button" style="display:none;margin-top:10px;padding:10px 15px;border:0;border-radius:9px;background:#287fbd;color:white;font-weight:800">Install update</button><button id="royalUpdateClose" type="button" style="float:right;margin-top:8px;padding:7px 10px;border:1px solid #b7c8d6;border-radius:8px;background:white;color:#17334b">Later</button>';
    document.body.appendChild(node);
    node.querySelector("#royalUpdateClose").addEventListener("click", () => { node.style.display = "none"; });
    node.querySelector("#royalUpdateInstall").addEventListener("click", installReadyUpdate);
    return node;
  }

  function message(text, show = true) {
    const box = panel();
    box.querySelector("#royalUpdateMessage").textContent = text;
    if (show) box.style.display = "block";
  }

  async function checkForUpdate() {
    if (checking || !navigator.onLine) return;
    checking = true;
    try {
      const response = await fetch(META_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("Update service returned " + response.status);
      const latest = await response.json();
      const latestCode = Number(latest.versionCode);
      const currentCode = Number(window.RoyalArenaAndroidVersionCode || 0);
      if (!Number.isSafeInteger(latestCode) || !latest.apkUrl || latestCode < 1) throw new Error("Invalid update information.");
      if (currentCode && latestCode <= currentCode) return;
      if (!currentCode) {
        message("A new version is available. Open the update button after the app's native updater is enabled.");
        return;
      }
      const plugin = nativePlugin();
      if (!plugin) {
        message("A new version is available, but this app build does not yet include the secure Android download component.");
        return;
      }
      if (activeDownload) return;
      activeDownload = true;
      message("A new version is available. Downloading it automatically…");
      const started = await plugin.downloadApk({ url: latest.apkUrl, fileName: "royal-arena-update.apk" });
      const downloadId = started.downloadId;
      if (!downloadId) throw new Error("Android did not start the download.");
      pollHandle = window.setInterval(async () => {
        try {
          const state = await plugin.getDownloadStatus({ downloadId });
          if (state.status === "complete") {
            window.clearInterval(pollHandle);
            pollHandle = null;
            window.RoyalArenaPendingApk = state.filePath;
            activeDownload = false;
            message("Update downloaded. Tap Install update; Android will ask you to approve installation.");
            panel().querySelector("#royalUpdateInstall").style.display = "inline-block";
          } else if (state.status === "failed") {
            window.clearInterval(pollHandle);
            pollHandle = null;
            activeDownload = false;
            message("The update download did not finish. It will be checked again when you reconnect.");
          }
        } catch (error) {
          console.warn("[Royal Arena] Update download status:", error);
        }
      }, 1800);
    } catch (error) {
      console.warn("[Royal Arena] Update check skipped:", error);
    } finally {
      checking = false;
    }
  }

  async function installReadyUpdate() {
    const plugin = nativePlugin();
    const filePath = window.RoyalArenaPendingApk;
    if (!plugin || !filePath) return;
    try {
      const permission = await plugin.canInstall();
      if (!permission.granted) {
        message("Allow Royal Arena to install updates in Android settings, then return and tap Install update.");
        await plugin.openInstallSettings();
        return;
      }
      await plugin.installApk({ filePath });
      message("Android's installer is open. Review and approve the update there.");
    } catch (error) {
      message("Android could not open the installer. " + (error?.message || "Please try again."));
    }
  }

  window.addEventListener("online", checkForUpdate);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate(); });
  window.addEventListener("load", () => window.setTimeout(checkForUpdate, 2500), { once: true });
  window.RoyalArenaCheckForUpdates = checkForUpdate;
})();
