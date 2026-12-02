import { registerPlugin } from "@capacitor/core";

const RoyalUpdaterProxy = registerPlugin("RoyalUpdater");
/* Royal Arena mandatory APK updater.
   Critical releases block gameplay until the newer APK is installed.
   Android always owns the final installation approval. */
(() => {
  const META_URL = "https://github.com/nzekwechinaza18-maker/Snake-and-ladder-/releases/latest/download/latest.json";
  const PLUGIN_NAME = "RoyalUpdater";
  let checking = false, activeDownload = false, pollHandle = null;
  let currentManifest = null, isMandatory = false;

  function nativePlugin() { return window.Capacitor?.isNativePlatform?.() ? RoyalUpdaterProxy : null; }

  function panel() {
    let node = document.getElementById("royalUpdatePanel");
    if (node) return node;
    node = document.createElement("section");
    node.id = "royalUpdatePanel";
    node.setAttribute("role", "dialog");
    node.setAttribute("aria-modal", "true");
    node.setAttribute("aria-live", "assertive");
    node.style.cssText = "position:fixed;z-index:2147483000;inset:0;display:none;align-items:center;justify-content:center;padding:20px;background:#07111fee;color:#17334b;font:15px system-ui";
    node.innerHTML = '<div style="width:min(460px,100%);padding:24px;border:2px solid #8fb8d8;border-radius:20px;background:#f7fbff;box-shadow:0 18px 60px #0009;text-align:center"><div style="font-size:25px;font-weight:950;margin-bottom:10px">Royal Arena update required</div><div id="royalUpdateMessage" style="line-height:1.55">Checking for updates…</div><button id="royalUpdateInstall" type="button" style="display:none;margin:14px 6px 0;padding:12px 18px;border:0;border-radius:10px;background:#287fbd;color:white;font-weight:900">Install update</button><button id="royalUpdateDownload" type="button" style="display:none;margin:14px 6px 0;padding:12px 18px;border:0;border-radius:10px;background:#287fbd;color:white;font-weight:900">Download latest APK</button><button id="royalUpdateRetry" type="button" style="display:none;margin:14px 6px 0;padding:12px 18px;border:1px solid #7892a7;border-radius:10px;background:white;color:#17334b;font-weight:800">Check again</button><div style="margin-top:12px;font-size:11px;color:#52697c">This release is required to continue playing.</div></div>';
    document.body.appendChild(node);
    node.querySelector("#royalUpdateInstall").addEventListener("click", installReadyUpdate);
    node.querySelector("#royalUpdateDownload").addEventListener("click", () => {
      if (currentManifest?.apkUrl) window.location.href = currentManifest.apkUrl;
    });
    node.querySelector("#royalUpdateRetry").addEventListener("click", checkForUpdate);
    return node;
  }

  function message(text) {
    const box = panel();
    box.querySelector("#royalUpdateMessage").textContent = text;
    box.style.display = "flex";
  }
  function showAction(id, visible) { panel().querySelector(id).style.display = visible ? "inline-block" : "none"; }
  function releaseLock() {
    if (isMandatory) return;
    const box = document.getElementById("royalUpdatePanel");
    if (box) box.style.display = "none";
  }

  async function checkForUpdate() {
    if (checking) return;
    if (!navigator.onLine) {
      if (isMandatory) message("Connect to the internet to download the required Royal Arena update.");
      return;
    }
    checking = true;
    try {
      const response = await fetch(META_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("Update service returned " + response.status);
      const latest = await response.json();
      const latestCode = Number(latest.versionCode);
      const officialPrefix = "https://github.com/nzekwechinaza18-maker/Snake-and-ladder-/releases/download/";
      if (!Number.isSafeInteger(latestCode) || latestCode < 1 ||
          typeof latest.apkUrl !== "string" || !latest.apkUrl.startsWith(officialPrefix)) {
        throw new Error("The published update information is invalid or not from the official Royal Arena release.");
      }
      currentManifest = latest;
      const plugin = nativePlugin();
      if (!plugin) {
        isMandatory = latest.critical === true;
        if (isMandatory) {
          message("A required update is available. This installation cannot install updates automatically. Download the latest APK and install it to continue.");
          showAction("#royalUpdateDownload", true);
          showAction("#royalUpdateRetry", true);
        }
        return;
      }

      const installed = await plugin.getAppVersion();
      const currentCode = Number(installed.versionCode);
      if (!Number.isSafeInteger(currentCode) || currentCode < 1) throw new Error("Could not identify this installed app version.");
      if (latestCode <= currentCode) {
        isMandatory = false;
        releaseLock();
        return;
      }

      const minimumCode = Number(latest.minSupportedVersionCode || latestCode);
      isMandatory = latest.critical === true && currentCode < minimumCode;
      if (activeDownload) return;
      activeDownload = true;
      message(isMandatory
        ? "A critical update is required. Downloading it automatically. Please keep Royal Arena open."
        : "A new Royal Arena version is available. Downloading it automatically…");
      showAction("#royalUpdateInstall", false);
      showAction("#royalUpdateDownload", false);
      showAction("#royalUpdateRetry", false);

      const started = await plugin.downloadApk({ url: latest.apkUrl, fileName: "royal-arena-update.apk" });
      const downloadId = started.downloadId;
      if (downloadId === undefined || downloadId === null) throw new Error("Android did not start the download.");
      if (pollHandle) window.clearInterval(pollHandle);
      pollHandle = window.setInterval(async () => {
        try {
          const state = await plugin.getDownloadStatus({ downloadId });
          if (state.status === "complete") {
            window.clearInterval(pollHandle); pollHandle = null;
            window.RoyalArenaPendingApk = state.filePath;
            activeDownload = false;
            message("The update has downloaded. Tap Install update; Android will ask you to approve installation.");
            showAction("#royalUpdateInstall", true);
            showAction("#royalUpdateRetry", true);
          } else if (state.status === "failed") {
            window.clearInterval(pollHandle); pollHandle = null;
            activeDownload = false;
            message("The update download failed. Check your connection and try again.");
            showAction("#royalUpdateRetry", true);
          }
        } catch (error) { console.warn("[Royal Arena] Update download status:", error); }
      }, 1800);
    } catch (error) {
      console.warn("[Royal Arena] Update check failed:", error);
      if (isMandatory) {
        message("Royal Arena needs a required update, but the update service could not be reached. Check your connection and try again.");
        showAction("#royalUpdateRetry", true);
      }
    } finally { checking = false; }
  }

  async function installReadyUpdate() {
    const plugin = nativePlugin(), filePath = window.RoyalArenaPendingApk;
    if (!plugin || !filePath) return;
    try {
      const permission = await plugin.canInstall();
      if (!permission.granted) {
        message("Allow Royal Arena to install updates in Android settings. Return here after granting permission, then tap Install update.");
        await plugin.openInstallSettings();
        showAction("#royalUpdateInstall", true);
        return;
      }
      await plugin.installApk({ filePath });
      message("Android's installer is open. Review and approve the update there. Royal Arena will remain on this required-update screen until the new version is installed.");
    } catch (error) {
      message("Android could not open the installer. " + (error?.message || "Please try again."));
      showAction("#royalUpdateRetry", true);
    }
  }

  window.addEventListener("online", checkForUpdate);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate(); });
  window.addEventListener("load", () => window.setTimeout(checkForUpdate, 1800), { once: true });
  window.RoyalArenaCheckForUpdates = checkForUpdate;
})();