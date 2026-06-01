// Service worker for ReplyOS web push notifications.
self.addEventListener("push", (event) => {
  let data = { title: "ReplyOS", body: "New reply opportunity", url: "/inbox" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    /* keep defaults */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      data: { url: data.url },
      icon: "/icon.png",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/inbox";
  event.waitUntil(clients.openWindow(url));
});
