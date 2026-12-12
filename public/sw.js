self.addEventListener("push", (event) => {
  let payload = {};

  if (event.data) {
    try {
      payload = event.data.json();
    } catch (error) {
      console.error("Invalid push notification payload:", error);
    }
  }

  const title =
    typeof payload.title === "string" && payload.title
      ? payload.title
      : "FluxJour";
  const options = {
    body: typeof payload.body === "string" ? payload.body : "",
    icon: "/icon.svg",
    badge: "/icon.svg",
    tag:
      typeof payload.tag === "string"
        ? payload.tag
        : "fluxjour-notification",
    data: {
      url: typeof payload.url === "string" ? payload.url : "/dashboard",
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const requestedUrl = event.notification.data?.url || "/dashboard";
  const destination = new URL(requestedUrl, self.location.origin);
  const targetUrl =
    destination.origin === self.location.origin
      ? destination.href
      : new URL("/dashboard", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (windowClients) => {
        const existingClient = windowClients.find(
          (client) => new URL(client.url).origin === self.location.origin
        );

        if (existingClient) {
          return existingClient.navigate(targetUrl).then(() =>
            existingClient.focus()
          );
        }

        return self.clients.openWindow(targetUrl);
      }
    )
  );
});
