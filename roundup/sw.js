// Roundup alerts: shows each push and opens its roundup when it is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) { data = { body: e.data.text() }; }
  e.waitUntil(self.registration.showNotification(data.title || "AI roundups",
    { body: data.body || "", icon: "/roundup/icon.png", data: { url: data.url || "/roundup/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url || "/roundup/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((open) => {
    const page = open.find((c) => c.url.startsWith(self.location.origin + "/roundup/"));
    if (!page) return self.clients.openWindow(url);
    return Promise.resolve().then(() => page.navigate(url)).then((c) => (c || page).focus())
      .catch(() => self.clients.openWindow(url));
  }));
});
