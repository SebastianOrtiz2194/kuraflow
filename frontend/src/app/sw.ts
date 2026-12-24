/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist, NetworkFirst, NetworkOnly, CacheFirst, ExpirationPlugin } from "serwist";
import { CONTENT_CACHE, isApi, isSharedContent, OLD_CACHES } from "@/lib/offlineCache";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ request, url }) => request.destination === 'image' || url.pathname.match(/\.(png|jpg|jpeg|svg|webp|gif)$/),
      handler: new CacheFirst({
        cacheName: 'images',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: 60 * 60 * 24 * 30,
          }),
        ],
      }),
    },
    {
      matcher: ({ url }) => isSharedContent(url),
      handler: new NetworkFirst({
        cacheName: CONTENT_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: 60 * 60 * 24 * 7,
          }),
        ],
      }),
    },
    {
      matcher: ({ url }) => isApi(url),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();

self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all(OLD_CACHES.map((name) => caches.delete(name))));
});

self.addEventListener("push", (event) => {
  if (event.data) {
    try {
      const payload = event.data.json();
      
      const lang = self.navigator?.language || "en";
      const isJapanese = lang.startsWith("ja");
      
      let title = payload.title || "KuraFlow";
      const body = payload.body || "You have a new notification!";
      
      if (isJapanese && payload.type === "badge") {
        title = "新しいバッジを獲得しました！ 🏆";
      } else if (isJapanese && payload.type === "streak") {
        title = "ストリーク継続！ 🔥";
      }

      event.waitUntil(
        self.registration.showNotification(title, {
          body: body,
          icon: payload.icon || "/icons/icon-192x192.png",
          badge: "/icons/icon-192x192.png",
          data: { url: payload.url || "/profile" }
        })
      );
    } catch (e) {
      console.error("Error parsing push payload", e);
    }
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || "/";
  
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(urlToOpen) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })
  );
});
