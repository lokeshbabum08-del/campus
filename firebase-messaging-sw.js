importScripts("https://www.gstatic.com/firebasejs/11.4.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.4.0/firebase-messaging-compat.js");

self.addEventListener("push", function (event) {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const notificationTitle = payload.notification?.title || "CampusMate Alert";
    const notificationOptions = {
      body: payload.notification?.body || "You have a new academic update.",
      icon: "/favicon.ico",
      data: payload.data || {},
    };
    event.waitUntil(self.registration.showNotification(notificationTitle, notificationOptions));
  } catch {
    // Ignore malformed push payloads
  }
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const targetUrl = event.notification?.data?.link || "/dashboard";
  event.waitUntil(clients.openWindow(targetUrl));
});
