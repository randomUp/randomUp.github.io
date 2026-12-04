var CACHE_VERSION = "1.0";
var CACHE_NAME = "AGI会员数据库" + CACHE_VERSION;
var PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/scripts.js",
  "./data/data.json",
  "./data/i18n.json",
  "./manifest.json",
  "./img/icon-192.svg",
  "./img/icon-512.svg",
];
var NETWORK_FIRST_PATHS = [];
function isNetworkFirst(url) {
  var path = url.pathname;
  return NETWORK_FIRST_PATHS.some(function (p) {
    return path.indexOf(p.replace("./", "")) !== -1;
  });
}
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(PRECACHE_URLS);
      })
      .then(function () {
        return self.skipWaiting();
      })
      .catch(function (err) {
        console.warn("[SW] 预缓存失败：", err);
      }),
  );
});
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (names) {
        return Promise.all(
          names.map(function (n) {
            if (n !== CACHE_NAME) return caches.delete(n);
          }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (isNetworkFirst(url)) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return caches.match(req);
        }),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req)
        .then(function (res) {
          if (res && (res.status === 200 || res.type === "opaque")) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    }),
  );
});