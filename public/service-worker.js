/* eslint-disable no-restricted-globals */

// Service Worker for ChildConnect PWA - Offline Functionality
const CACHE_NAME = 'childsafety-v1';
const OFFLINE_URL = '/offline.html';

// Assets to cache for offline functionality
const ASSETS_TO_CACHE = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json',
  '/offline.html'
];

// Install event - cache assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching app shell');
        return cache.addAll(ASSETS_TO_CACHE)
          .catch((err) => {
            console.log('[Service Worker] Cache addAll failed:', err);
            // Cache what we can, continue even if some fail
            return Promise.allSettled(
              ASSETS_TO_CACHE.map((url) =>
                cache.add(url).catch((err) => {
                  console.log(`[Service Worker] Failed to cache ${url}:`, err);
                })
              )
            );
          });
      })
      .then(() => {
        // Skip waiting to activate immediately
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
      .then(() => {
        // Take control of all pages
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other protocols
  if (!event.request.url.startsWith('http')) {
    return;
  }

  // Skip Supabase API calls - let them go through directly
  if (event.request.url.includes('supabase.co') || 
      event.request.url.includes('/rest/v1/') ||
      event.request.url.includes('/auth/v1/') ||
      event.request.url.includes('/storage/v1/')) {
    return; // Don't intercept, let the browser handle it
  }

  // Skip external API calls - only intercept same-origin requests
  // Check if request URL is from same origin by comparing URL patterns
  const requestUrl = new URL(event.request.url);
  const registrationScope = self.registration.scope;
  const scopeUrl = new URL(registrationScope);
  
  // If different origin, skip interception
  if (requestUrl.origin !== scopeUrl.origin) {
    return; // Let browser handle external requests
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Return cached version if available
        if (cachedResponse) {
          return cachedResponse;
        }

        // Try network first with timeout
        return Promise.race([
          fetch(event.request),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Network timeout')), 5000)
          )
        ])
          .then((response) => {
            // Don't cache if not a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Only cache same-origin requests
            try {
              const responseUrl = new URL(response.url);
              const scopeUrl = new URL(self.registration.scope);
              if (responseUrl.origin === scopeUrl.origin) {
                // Clone the response for caching
                const responseToCache = response.clone();

                // Cache the response
                caches.open(CACHE_NAME)
                  .then((cache) => {
                    cache.put(event.request, responseToCache);
                  });
              }
            } catch (e) {
              // If URL parsing fails, don't cache
              console.log('[Service Worker] Could not parse response URL for caching');
            }

            return response;
          })
          .catch((error) => {
            console.log('[Service Worker] Fetch failed:', error);
            
            // If navigating to a page, show offline page
            if (event.request.mode === 'navigate') {
              return caches.match(OFFLINE_URL) || fetch(event.request);
            }
            
            // For static assets, try to return a basic error instead of 503
            if (event.request.url.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/)) {
              // Return the original request if it fails - let browser handle it
              return fetch(event.request).catch(() => {
                // Only return 503 for critical app resources
                if (event.request.url.includes('/logo192.png') ||
                    event.request.url.includes('/logo512.png') || 
                    event.request.url.includes('index.html') ||
                    event.request.url.includes('/static/')) {
                  return new Response('Resource not available offline', {
                    status: 503,
                    statusText: 'Service Unavailable'
                  });
                }
                // For other resources, just let it fail naturally
                throw error;
              });
            }
            
            // For other requests, let browser handle it
            return fetch(event.request);
          });
      })
  );
});

// Handle push notifications (for future use)
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push notification received');
  
  const options = {
    body: event.data ? event.data.text() : 'New update available',
    icon: '/logo192.png',
    badge: '/logo192.png',
    vibrate: [200, 100, 200],
    tag: 'childsafety-notification',
    requireInteraction: false
  };

  event.waitUntil(
    self.registration.showNotification('ChildConnect Alert', {
      ...options,
      icon: '/logo.png',
      badge: '/logo.png'
    })
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked');
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow('/')
  );
});

