// 타로 스튜디오 서비스 워커 — 오프라인 사용과 알림 클릭 처리
// 페이지를 고친 뒤 올릴 때는 아래 버전 숫자를 하나 올려 주세요 (예: v2 → v3)
const CACHE = "tarot-studio-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 화면(index.html)은 최신본 우선, 없으면 저장본. 나머지(아이콘·그림)는 저장본 우선.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); return res; })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});

// 알림을 누르면 앱을 앞으로 가져오고, '오늘의 카드' 알림이면 바로 뽑기 화면을 엽니다
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const daily = (e.notification.title || "").includes("오늘의 카드");
  const url = daily ? "./#daily" : "./";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if ("focus" in c) { if (daily && "navigate" in c) c.navigate(url); return c.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});
