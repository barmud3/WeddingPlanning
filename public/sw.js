// Network-only service worker: enables "install as app" without caching,
// so every deploy shows up immediately and Supabase data is always fresh.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
