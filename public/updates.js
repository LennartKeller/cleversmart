let reloadRequested = false;
let registration,
  updateState = "idle",
  changedWorker = false;

function updatePanel(options) {
  const ready = changedWorker || registration?.waiting;
  if (!options && !ready) return "";
  const version = options
    ? "<small>Version " +
      document.querySelector('meta[name="version"]').content +
      "</small>"
    : "";
  const status = {
    checking: t("Checking…", "Suche läuft…"),
    downloading: t("Downloading…", "Download läuft…"),
    current: t("Up to date", "Aktuell"),
    failed: t(
      "Update check failed. Try again online.",
      "Suche fehlgeschlagen. Online erneut versuchen.",
    ),
    applying: t("Updating…", "Aktualisierung läuft…"),
  };
  if (!("serviceWorker" in navigator)) return version;
  const busy = ["checking", "downloading", "applying"].includes(updateState);
  const title =
    ready && updateState !== "applying"
      ? t("Update ready", "Update verfügbar")
      : status[updateState] || "";
  const action = ready
    ? button("reload-app", t("Reload now", "Jetzt neu laden"), "soft")
    : button(
        "check-app",
        t("Check for updates", "Nach Updates suchen"),
        "soft",
      );
  return `<div>${version}<strong>${title}</strong></div>${busy ? "" : action}`;
}

function notifyUpdate(state) {
  updateState = state;
  // Only setup and its Options dialog contain these slots. Leave active games alone.
  for (const slot of document.querySelectorAll(".updates"))
    slot.innerHTML = updatePanel(dialog.contains(slot));
}

function watchInstall(worker) {
  notifyUpdate("downloading");
  worker.addEventListener("statechange", () => {
    if (worker.state === "installed" || worker.state === "activated")
      notifyUpdate("idle");
    if (worker.state === "redundant") notifyUpdate("failed");
  });
}

async function checkUpdate() {
  if (!navigator.onLine) return notifyUpdate("failed");
  if (
    registration?.installing ||
    ["checking", "applying"].includes(updateState)
  )
    return;
  notifyUpdate("checking");
  try {
    if (!registration) {
      registration = await navigator.serviceWorker.register("./sw.js", {
        updateViaCache: "none",
      });
      registration.addEventListener("updatefound", () => {
        if (registration.installing) watchInstall(registration.installing);
      });
      if (registration.installing) return watchInstall(registration.installing);
    }
    if (!registration.waiting) await registration.update();
    if (!registration.installing && updateState === "checking")
      notifyUpdate("current");
  } catch {
    notifyUpdate("failed");
  }
}

function applyUpdate() {
  if (s.phase !== "setup") return;
  if (changedWorker) return location.reload();
  if (!registration?.waiting) return checkUpdate();
  reloadRequested = true;
  notifyUpdate("applying");
  registration.waiting.postMessage("activate-update");
  setTimeout(() => {
    reloadRequested = false;
    if (updateState === "applying") notifyUpdate("failed");
  }, 10000);
}

function startUpdates() {
  const service = navigator.serviceWorker;
  let controller = service.controller;
  service.addEventListener("controllerchange", () => {
    if (controller && service.controller !== controller) {
      changedWorker = true;
      if (reloadRequested && s.phase === "setup") return location.reload();
      notifyUpdate("idle");
    }
    controller = service.controller;
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkUpdate();
  });
  checkUpdate();
}
