/* 英语智能学习系统 · Service Worker
   首次打开后把整站缓存到本机，之后断网也能做题、看讲义。 */
const CACHE = 'yinyu-v3';

// 需要预缓存的页面（相对本文件所在目录）
const PRECACHE = [
  "./index.html",
  "./manifest.webmanifest",
  "./tts-bridge.js",
  "./safe-area.js",
  "./app-update.js",
  "./更新.html",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./icons/favicon-32.png",
  "./start.html",
  "./%E4%B8%AD%E8%80%83%E6%80%BB%E5%A4%8D%E4%B9%A0.html",
  "./%E5%88%9D%E4%B8%89%E5%86%99%E4%BD%9C.html",
  "./%E5%88%9D%E4%B8%89%E8%AF%8D%E6%B1%87.html",
  "./%E5%88%9D%E4%B8%89%E8%AF%AD%E6%B3%95.html",
  "./%E5%88%9D%E4%BA%8C%E5%86%99%E4%BD%9C.html",
  "./%E5%88%9D%E4%BA%8C%E8%AF%8D%E6%B1%87.html",
  "./%E5%88%9D%E4%BA%8C%E8%AF%AD%E6%B3%95.html",
  "./%E8%8B%B1%E8%AF%AD.HTML",
  "./%E8%8B%B1%E8%AF%AD%E5%86%99%E4%BD%9C%E5%85%A5%E9%97%A8.HTML",
  "./%E8%AF%AD%E6%B3%95%E5%85%A5%E9%97%A8.HTML",
  "./%E9%9F%B3%E6%A0%87%E5%9B%BE%E8%B0%B1.HTML",
  "./%E9%9F%B3%E6%A0%87%E7%BB%83%E4%B9%A0.HTML",
  "./%E9%AB%98%E4%B8%AD/index.html",
  "./%E9%AB%98%E4%B8%AD/%E5%86%99%E4%BD%9C%E8%A1%A8%E8%BE%BE.html",
  "./%E9%AB%98%E4%B8%AD/%E5%8E%86%E5%B9%B4%E8%80%83%E9%A2%98.html",
  "./%E9%AB%98%E4%B8%AD/%E5%90%AC%E5%8A%9B%E8%AE%AD%E7%BB%83.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/BJ_DX_2023.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/BJ_HD_2022.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/BJ_SS_2024.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/BJ_XC_2018.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_91_2411.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_HZ4_2310.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_HZ4_2404.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_HZJX_2601.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_HZ_2501.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_JC_2403.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_JC_2503.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_MX_2402.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_MX_2409.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_NB5_2311.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_SX_2401.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_WZ10_2405.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_WZ_2401.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_ZDB_2511.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/HS2_ZJ4_2603.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/NK1_2023_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/NK1_2024_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/NK1_2025_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2018_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2018_11.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2019_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2020_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2021_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2021_06.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2022_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2022_07.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2023_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2024_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2025_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_2026_01.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_LISTEN_2023.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_LISTEN_2024.html",
  "./%E9%AB%98%E4%B8%AD/%E7%9C%9F%E9%A2%98/ZJ_LISTEN_2026.html",
  "./%E9%AB%98%E4%B8%AD/%E8%AF%8D%E6%B1%87%E8%BF%9B%E9%98%B6.html",
  "./%E9%AB%98%E4%B8%AD/%E9%98%85%E8%AF%BB%E7%90%86%E8%A7%A3.html",
  "./%E9%AB%98%E4%B8%AD/%E9%AB%98%E7%BA%A7%E8%AF%AD%E6%B3%95.html"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 逐个加入：个别文件失败不影响整体
    await Promise.all(PRECACHE.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  // 更新清单必须实时获取，不能走缓存
  if (/\/update\.json$/.test(url.pathname)) return;
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) {
      // 后台顺带更新，保证内容不过期
      fetch(req).then(res => {
        if (res && res.ok) caches.open(CACHE).then(c => c.put(req, res.clone())).catch(() => {});
      }).catch(() => {});
      return cached;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (e) {
      // 断网时：导航请求回退到首页
      if (req.mode === 'navigate') {
        const home = await caches.match('./index.html', { ignoreSearch: true });
        if (home) return home;
      }
      return new Response('离线中，且该页面尚未缓存', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
