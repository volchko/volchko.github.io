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
  e.waitUntil((async () => {
    // iOS can bring the app back where it was instead of opening url, so the page also picks url up from here.
    const cache = await caches.open("roundup-alert");
    await cache.put("/roundup/alert-open", new Response(JSON.stringify({ url, at: Date.now() })));
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const page = open.find((c) => c.url.startsWith(self.location.origin + "/roundup/"));
    if (!page) return self.clients.openWindow(url);
    page.postMessage({ open: url });
    return page.focus();
  })());
});
