/* 练与吃 PWA 生命周期：缓存就绪提示、离线状态、更新前保存草稿与刷新。 */
(() => {
  'use strict';

  if (!/^https?:$/.test(location.protocol)) {
    // file:// 不参与 PWA 安装/离线缓存；移除 manifest 链接避免无意义的 CORS 报错。
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) manifestLink.remove();
    return;
  }

  const host = document.getElementById('pwaStatusHost');
  const bridge = window.LYC_PWA_BRIDGE;
  if (!host || !bridge) return;
  if (!('serviceWorker' in navigator)) return;

  let registration = null;
  let readyInfo = null;
  let offlineReady = false;
  let startedUncontrolled = !navigator.serviceWorker.controller;
  let controllerSeen = !!navigator.serviceWorker.controller;
  let announcedReady = false;
  let waitingWorker = null;
  let promptOpen = false;
  let refreshing = false;
  let hideTimer = 0;

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function notify(message, type) {
    if (bridge && typeof bridge.notify === 'function') bridge.notify(message, type === 'error' ? 'error' : 'default');
  }

  function clearHideTimer() { if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; } }

  function renderStatus(kind, text, opts = {}) {
    clearHideTimer();
    const action = opts.action ? ` <button type="button" data-pwa-action="${esc(opts.action)}">${esc(opts.label || '')}</button>` : '';
    host.innerHTML = `<div class="pwa-status ${esc(kind)}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="pwa-status-dot"></span><span class="pwa-status-copy">${esc(text)}</span>${action}</div>`;
    if (opts.hideAfter) {
      hideTimer = setTimeout(() => {
        hideTimer = 0;
        if (!waitingWorker && host.querySelector('.pwa-status.ready')) host.innerHTML = '';
      }, opts.hideAfter);
    }
  }

  function renderPending(text, error = false) {
    clearHideTimer();
    host.innerHTML = `<div class="pwa-status ${error ? 'error' : 'update'}" role="${error ? 'alert' : 'status'}"><span class="pwa-status-dot"></span><span class="pwa-status-copy">${esc(text)}</span><button type="button" data-pwa-action="update">重试更新</button></div>`;
  }

  function showReady(info, opts = {}) {
    readyInfo = info || readyInfo;
    offlineReady = true;
    if (waitingWorker) {
      renderPending('新版本已下载。当前离线缓存仍可用，完成草稿保存后即可刷新更新。');
      return;
    }
    if (!navigator.onLine) {
      renderStatus('offline', '当前离线 · 应用已由本机缓存加载，记录会保存在本设备');
      return;
    }
    const version = readyInfo && readyInfo.version ? `（版本 ${readyInfo.version}）` : '';
    renderStatus('ready', `离线已就绪 · 应用资源已缓存${version}，可断网使用`, { hideAfter: 10000 });
    if (opts.announce && !announcedReady) {
      announcedReady = true;
      notify('离线已就绪：应用资源已缓存，可以断网使用', 'default');
    }
  }

  function askStatus(worker) {
    if (!worker) return Promise.resolve(null);
    return new Promise(resolve => {
      let done = false;
      const mc = new MessageChannel();
      const finish = value => { if (done) return; done = true; clearTimeout(timer); resolve(value); };
      const timer = setTimeout(() => finish(null), 1800);
      mc.port1.onmessage = event => finish(event.data || null);
      try { worker.postMessage({ type: 'GET_STATUS' }, [mc.port2]); }
      catch (err) { finish(null); }
    });
  }

  async function refreshReady(announce = false) {
    if (!registration) return;
    const reg = registration.active ? registration : await navigator.serviceWorker.ready;
    const info = await askStatus(reg.active);
    if (info && info.type === 'PWA_STATUS' && info.ready) showReady(info, { announce });
  }

  async function requestUpdatePrompt() {
    if (!waitingWorker || promptOpen) return;
    if (typeof bridge.hasOpenModal === 'function' && bridge.hasOpenModal()) {
      renderPending('新版本已下载。请先完成或关闭当前弹窗，保存草稿后再刷新更新。');
      setTimeout(requestUpdatePrompt, 700);
      return;
    }
    promptOpen = true;
    let result = null;
    try { result = await bridge.promptUpdate(); }
    catch (err) { result = { ok: false, reason: 'error' }; }
    promptOpen = false;
    if (!result || !result.ok) {
      if (result && result.reason === 'modal-open') {
        renderPending('新版本已下载。请先完成或关闭当前弹窗，保存草稿后再刷新更新。');
        setTimeout(requestUpdatePrompt, 700);
        return;
      }
      const reason = result && result.reason === 'storage-blocked' ? '浏览器禁止本地存储' : '草稿写入本机失败';
      renderPending(`新版本已下载，但${reason}，暂不刷新。请先到设置导出 JSON 备份并检查存储空间。`, true);
      return;
    }
    if (result.confirmed) {
      clearHideTimer();
      renderStatus('ready', '草稿已保存，正在刷新加载新版本…');
      try { waitingWorker.postMessage({ type: 'SKIP_WAITING' }); }
      catch (err) { renderPending('无法通知新版本激活，请关闭页面后重新打开。', true); }
    } else {
      renderPending('新版本已下载，草稿已保存；可随时点「立即更新」。', false);
    }
  }

  function noteWaiting(worker) {
    if (!worker) return;
    waitingWorker = worker;
    if (offlineReady) showReady(readyInfo);
    else refreshReady(false);
    renderPending('新版本已下载，正在先保存草稿…');
    requestUpdatePrompt();
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controllerSeen) { controllerSeen = true; return; }
    if (refreshing) return;
    refreshing = true;
    location.reload();
  });

  host.addEventListener('click', event => {
    const btn = event.target.closest('[data-pwa-action="update"]');
    if (!btn || !waitingWorker || promptOpen) return;
    requestUpdatePrompt();
  });

  window.addEventListener('offline', () => {
    if (waitingWorker) return;
    if (offlineReady) renderStatus('offline', '当前离线 · 应用已由本机缓存加载，记录会保存在本设备');
  });
  window.addEventListener('online', () => {
    if (waitingWorker) return;
    if (offlineReady) renderStatus('ready', '网络已恢复 · 离线缓存仍可用', { hideAfter: 6000 });
  });

  async function initPwa() {
    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed') {
            if (navigator.serviceWorker.controller) noteWaiting(worker);
          } else if (worker.state === 'activated') {
            if (!waitingWorker) refreshReady(startedUncontrolled);
          } else if (worker.state === 'redundant') {
            if (waitingWorker === worker) waitingWorker = null;
          }
        });
      });
      await navigator.serviceWorker.ready;
      await refreshReady(startedUncontrolled);
      if (registration.waiting && navigator.serviceWorker.controller) noteWaiting(registration.waiting);
      const checkForUpdate = () => {
        if (!registration || !navigator.onLine) return;
        registration.update().catch(() => { /* offline or server unavailable; keep current cache */ });
      };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
      window.addEventListener('online', checkForUpdate);
      setInterval(checkForUpdate, 30 * 60 * 1000);
      window.LYC_PWA = {
        checkForUpdate: () => registration ? registration.update() : Promise.reject(new Error('PWA registration unavailable')),
        refreshReady: () => refreshReady(false),
        getStatus: () => ({
          offlineReady, online: navigator.onLine, waiting: !!waitingWorker,
          version: readyInfo && readyInfo.version ? readyInfo.version : null,
          cacheName: readyInfo && readyInfo.cacheName ? readyInfo.cacheName : null,
          controlled: !!navigator.serviceWorker.controller
        })
      };
    } catch (err) {
      renderStatus('error', '离线缓存尚未就绪：请确认通过 HTTPS 或电脑 localhost 打开，并保持联网后重试。本次仍可本机记账。');
    }
  }

  initPwa();
})();
