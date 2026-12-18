// Roundup alerts: shows each push and opens its roundup when it is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// Pages come from the network, checked against the server: Cloudflare tells browsers to keep them for hours.
self.addEventListener("fetch", (e) => {
  const path = new URL(e.request.url).pathname;
  if (e.request.mode !== "navigate" || !path.startsWith("/roundup/") || !path.endsWith("/")) return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" })
    .then((r) => (r.redirected ? fetch(e.request) : r)).catch(() => fetch(e.request)));
});
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) { data = { body: e.data.text() }; }
  const url = data.url || "/roundup/";
  e.waitUntil(self.registration.showNotification(data.title || "AI roundups",
    { body: data.body || "", icon: "/roundup/icon.png", tag: url, data: { url } }));
});
// A short record of what each tap did; the list page sends it to learn with the subscription.
const trail = async (line) => {
  const cache = await caches.open("roundup-alert");
  const old = await cache.match("/roundup/alert-log");
  const text = ((old ? await old.text() : "") + new Date().toISOString().slice(11, 19) + " " + line + "\n").slice(-1500);
  await cache.put("/roundup/alert-log", new Response(text));
};
self.addEventListener("notificationclick", (e) => {
  const n = e.notification;
  n.close();
  e.waitUntil((async () => {
    const url = new URL((n.data && n.data.url) || n.tag || "/roundup/", self.location.origin).href;
    // iOS can bring the app back where it was instead of opening url, so the page also picks url up from here.
    const cache = await caches.open("roundup-alert");
    await cache.put("/roundup/alert-open", new Response(JSON.stringify({ url, at: Date.now() })));
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const page = open.find((c) => c.url.startsWith(self.location.origin + "/roundup/"));
    await trail(`tap data=${n.data && n.data.url ? "yes" : "no"} tag=${n.tag ? "yes" : "no"} windows=${open.length} ` +
      `${page ? "message to " + new URL(page.url).pathname : "openWindow"} for ${new URL(url).pathname}`);
    if (!page) return self.clients.openWindow(url);
    page.postMessage({ open: url });
    return page.focus().catch(() => {});
  })().catch((err) => trail("tap failed: " + err.message)));
});
