
const CACHE_NAME = 'mypantryqu-v1';

// Instalasi Service Worker
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Aktivasi Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
    })()
  );
});

// Menerima Push Notification
self.addEventListener('push', (event) => {
  let data = {
    title: 'MyPantryQu',
    body: 'Ada pengingat baru untuk bahan makananmu.',
    url: '/',
  };

  if (event.data) {
    try {
      data = {
        ...data,
        ...event.data.json(),
      };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: data.tag || 'mypantryqu-notification',
    data: {
      url: data.url || '/',
    },
    vibrate: [200, 100, 200],
  };

  event.waitUntil(
    self.registration.showNotification(
      data.title,
      options
    )
  );
});

// Ketika pengguna menekan notifikasi
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || '/',
    self.location.origin
  ).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if (
          client.url.startsWith(self.location.origin) &&
          'focus' in client
        ) {
          await client.focus();
          client.navigate(targetUrl);
          return;
        }
      }

      await self.clients.openWindow(targetUrl);
    })()
  );
});
