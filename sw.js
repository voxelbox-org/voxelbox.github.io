/* VOXELBOX service worker — receives site notifications (web push). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  const show = (d) => self.registration.showNotification(d.title || "Voxelbox", {
    body: typeof d.body === "string" ? d.body : "",
    icon: "/logo.png",
    badge: "/logo.png",
    data: { url: d.url || "https://voxelbox.org/" },
  });
  e.waitUntil((e.data ? e.data.text() : Promise.resolve("")).then((text) => {
    let d = null;
    try { const p = JSON.parse(text); if (p && typeof p === "object") d = p; } catch {}
    return show(d || (text ? { body: text } : {}));
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "https://voxelbox.org/";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
    for (const t of tabs) { if (t.url === url && "focus" in t) return t.focus(); }
    return clients.openWindow(url);
  }));
});
