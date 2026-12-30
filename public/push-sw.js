// Notificaciones push: lo importa el service worker generado (vite.config.ts).
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Stability", {
      body: data.body,
      icon: "/pwa-192x192.png",
      data: { url: data.url || "/entrenamiento" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/entrenamiento";
  event.waitUntil(
    (async () => {
      const [client] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (!client) return self.clients.openWindow(url);
      await client.focus();
      // navigate() falla si este worker todavía no controla la ventana.
      return client.navigate(url).catch(() => self.clients.openWindow(url));
    })(),
  );
});
