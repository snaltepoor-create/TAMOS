// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    tickets = new Map(),
    preparing = new Map(),
    d = C.el('dialog', 'media-viewer');
  d.setAttribute('aria-label', __sferaText("\u041F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u043C\u0435\u0434\u0438\u0430"));
  document.body.append(d);
  const playerText = (id, fallback) => __sferaContext('player.' + id, fallback);
  const nativeLayout = () => !!window.SferaAndroid || matchMedia('(max-width:780px) and (pointer:coarse)').matches;
  const playerIcons = {
    back: '<path d="m14 5-7 7 7 7M7 12h14"/>',
    play: '<path d="M8 5v14l11-7Z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M6.5 5h4v14h-4zm7 0h4v14h-4z" fill="currentColor" stroke="none"/>',
    more: '<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></g>',
    videoSettings: '<path d="m9.4 3-.5 2-1.6.9-2-.5-2 3.3 1.5 1.5v1.9l-1.5 1.5 2 3.3 2-.5 1.6.9.5 2h3.9l.5-2 1.6-.9 2 .5 2-3.3-1.5-1.5v-1.9l1.5-1.5-2-3.3-2 .5-1.6-.9-.5-2Z" transform="translate(.6 1)"/><circle cx="12" cy="12" r="3"/>',
    forwardMedia: '<path d="m13 4 8 7-8 7v-4c-4.8 0-7.6 1.6-10 5 0-7.1 3.3-11 10-11Z"/>',
    share: '<path d="M14 3h7v7m0-7L10 14M10 5H4v16h16v-6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    gallery: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
    openIn: '<path d="M14 3h7v7m0-7L10 14M9 5H3v16h16v-6"/>',
    fullscreen: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
    fullscreenExit: '<path d="M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"/>',
    pip: '<rect x="2.5" y="4" width="19" height="16" rx="1.5"/><rect x="11.5" y="11" width="8" height="6.5" rx=".7" fill="currentColor" stroke="none"/>',
    repeatVideo: '<path d="m16 3 4 4-4 4M4 7h16v5m-12 9-4-4 4-4m12 4H4v-5"/>',
    cast: '<path d="M3 8V4h18v14h-6M3 12a9 9 0 0 1 9 9M3 16a5 5 0 0 1 5 5"/><circle cx="3" cy="21" r="1" fill="currentColor"/>',
    mediaGrid: '<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>',
    reply: '<path d="m10 5-7 6 7 6v-4h3c4.2 0 6.5 2.1 8 5-1-7-4-10-11-10Z"/>',
    chat: '<path d="M4 3h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6 4V4a1 1 0 0 1 1-1Z"/>',
    trash: '<path d="M3 6h18M9 3h6m-9 3 1 15h10l1-15M10 10v7m4-7v7"/>',
    volume: '<path d="M3 9h4l5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    muted: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>'
  };
  function glyph(name) {
    return playerIcons[name] ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + playerIcons[name] + '</svg>' : icon(name);
  }
  const fmt = seconds => {
    const s = Math.max(0, Math.floor(Number(seconds) || 0)), m = Math.floor(s / 60);
    return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const button = (label, ic, fn, cls = 'mv-button') => {
    const b = C.button(label, fn, cls);
    b.title = label;
    if (ic === 'more') b.dataset.mediaMenu = '1';
    if (ic) b.innerHTML = glyph(ic);else b.textContent = label;
    return b;
  };
  async function access(id, variant = 'original') {
    if (sferaNetworkFiles.isFile(id) && sferaNetwork.strict()) return sferaNetworkFiles.load(id);
    const key = state.user?.id + ':' + id;
    let t = tickets.get(key);
    if (!t || t.expires < Date.now() + 30000) {
      t = await post('/files/' + id + '/access');
      tickets.set(key, t);
    }
    return t.base + variant + '?key=' + encodeURIComponent(t.key);
  }
  async function prepare(id, purpose = 'all') {
    if (sferaNetworkFiles.isFile(id) && sferaNetwork.strict()) return {
      id,
      display: true,
      preview: false,
      compatible: false
    };
    const key = state.authEpoch + ':' + id + ':' + purpose;
    if (!preparing.has(key)) preparing.set(key, api('/files/' + id + '/prepare?purpose=' + purpose, {
      method: 'POST',
      body: {},
      signal: AbortSignal.timeout(630000)
    }).then(x => {
      if (x.processingError) preparing.delete(key);
      return x;
    }).catch(e => {
      preparing.delete(key);
      throw e;
    }));
    return preparing.get(key);
  }
  let items = [],
    index = 0,
    options = {},
    session = 0,
    opener,
    originRect,
    host,
    stage,
    header,
    footer,
    strip,
    controls,
    counter,
    active,
    autoPlay = false,
    transitioning = false,
    closing = false,
    hideTimer,
    tapTimer,
    seekTimer,
    resize,
    galleryHistory,
    actions,
    caption,
    scrubbing = false,
    castState = null,
    downloadJob = null;
  let miniature = false;
  let miniPlay;
  let lastNativeMedia = '';
  const playerPrefs = { rate: 1, volume: 1, muted: false, loop: false };
  const pages = new Map(),
    positions = new Map();
  let touching = false,
    pendingHistory;
  let zoom = 1,
    pan = {
      x: 0,
      y: 0
    },
    tapTime = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = () => reduced() ? 0 : 220;
  const isVideo = item => item.mime?.startsWith('video/');
  const entry = x => x.attachment ? {
    ...x.attachment,
    message: x
  } : {
    ...x,
    message: x.message || state.messages.find(m => m.attachment?.id === x.id)
  };
  const positionKey = item => (item.viewerUser || state.user?.id) + ':video:' + item.id;
  const current = () => items[index];
  const historySize = 24;
  const sequence = item => item.message?.seq || 0;
  const validCursor = value => Number.isSafeInteger(value) && value > 0;
  function historyIsCurrent(source) {
    return !!source && source === galleryHistory && !closing && d.open && !source.controller.signal.aborted &&
      source.owner === state.user?.id && source.chat === state.active && source.authEpoch === state.authEpoch &&
      !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic;
  }
  function canLoadHistory(direction) {
    return historyIsCurrent(galleryHistory) && (!galleryHistory.ready || validCursor(galleryHistory[direction]));
  }
  function loadedTotal() {
    return items.length + (galleryHistory?.ready && (galleryHistory.older || galleryHistory.newer) ? '+' : '');
  }
  function savePosition(page) {
    if (!page?.video || !page.media.readyState) return;
    const value = page.media.ended ? 0 : page.media.currentTime;
    positions.set(positionKey(page.item), value);
    void localStore.put(positionKey(page.item), value);
  }
  function release(page) {
    savePosition(page);
    page.previewVideo?.pause();
    if (page.previewVideo) { page.previewVideo.removeAttribute('src'); page.previewVideo.load(); }
    page.controller.abort();
    page.media.pause?.();
    if (page.video) {
      page.media.removeAttribute('src');
      page.media.load();
    }
    for (const url of page.urls) URL.revokeObjectURL(url);
    page.root.remove();
  }
  function pause() {
    if (active?.video) {
      savePosition(active);
      active.media.pause();
    }
  }
  function syncNativeMedia() {
    const video = !closing && (d.open || miniature) && active?.video ? active.media : null;
    const playing = !!(video && !video.paused && !video.ended && !castState);
    const width = video ? video.videoWidth || 16 : 0;
    const height = video ? video.videoHeight || 9 : 0;
    const key = `${playing}:${width}:${height}`;
    if (lastNativeMedia !== key) {
      lastNativeMedia = key;
      window.SferaAndroid?.mediaPlaybackState?.(playing, width, height);
    }
  }
  function minimizeVideo() {
    if (!active?.video || !d.open || closing) return;
    d.querySelector('.mv-menu')?.remove();
    closeLibrary();
    window.SferaAndroid?.videoFullscreenRelease?.();
    miniature = true;
    const miniBar = C.el('div', 'mv-mini-controls');
    miniPlay = button(__sferaText('Воспроизведение / пауза'), 'play', toggleVideo);
    miniBar.append(miniPlay,
      button(__sferaText('Развернуть'), 'fullscreen', restoreVideo),
      button(__sferaText('Закрыть'), 'close', close));
    d.append(miniBar);
    d.classList.add('mv-mini');
    d.close();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    updateVideo();
  }
  function restoreVideo() {
    if (!miniature || closing) return;
    d.showModal();
    miniature = false;
    d.classList.remove('mv-mini');
    d.querySelector('.mv-mini-controls')?.remove();
    miniPlay = null;
    wake();
    updateVideo();
    startGalleryAfterMedia();
  }
  function wake() {
    d.classList.remove('mv-controls-hidden');
    clearTimeout(hideTimer);
    if (active?.video && !active.media.paused && !scrubbing && !d.querySelector('.mv-menu') && !downloadJob) hideTimer = setTimeout(() => {
      if (!d.contains(document.activeElement) || !document.activeElement?.matches('input,button:focus-visible')) d.classList.add('mv-controls-hidden');
    }, 3000);
  }
  function toggleChrome() {
    if (scrubbing || d.querySelector('.mv-menu')) return;
    d.classList.toggle('mv-controls-hidden');
    clearTimeout(hideTimer);
  }
  function preview(item) {
    if (item.thumb) return item.thumb;
    const found = $$('img[data-file],img[data-video-poster]').find(n => (n.dataset.file || n.dataset.videoPoster) === item.id);
    return found?.src || '';
  }
  function originalUrl(page, blob) {
    const url = URL.createObjectURL(blob);
    page.urls.push(url);
    return url;
  }
  function layoutPhoto() {
    if (!stage) return;
    const sw = stage.clientWidth,
      sh = stage.clientHeight;
    for (const page of pages.values()) {
      if (page.video) continue;
      const item = page.item,
        n = page.media,
        w = item.width || n.naturalWidth || sw,
        h = item.height || n.naturalHeight || sh,
        scale = Math.min(sw / w, sh / h);
      page.fit = {
        w: w * scale,
        h: h * scale
      };
      n.style.width = page.fit.w + 'px';
      n.style.height = page.fit.h + 'px';
      if (page !== active) n.style.transform = 'none';
    }
    if (!active || active.video || !active.fit) return;
    const mx = Math.max(0, (active.fit.w * zoom - sw) / 2),
      my = Math.max(0, (active.fit.h * zoom - sh) / 2);
    pan.x = Math.max(-mx, Math.min(mx, pan.x));
    pan.y = Math.max(-my, Math.min(my, pan.y));
    active.media.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom})`;
    const badge = active.root.querySelector('.mv-zoom');
    badge.textContent = Math.round(zoom * 10) / 10 + '×';
    badge.hidden = zoom <= 1.01;
  }
  function layoutVideoButton() {
    const b = stage?.querySelector('.mv-stage-fullscreen'), v = active?.video && active.media;
    if (!b || !v || !stage.clientHeight) return;
    const width = v.videoWidth || active.item.width || stage.clientWidth,
      height = v.videoHeight || active.item.height || stage.clientHeight,
      fitted = Math.min(stage.clientWidth / width, stage.clientHeight / height) * height;
    b.style.top = Math.max(56, (stage.clientHeight + fitted) / 2 - 48) + 'px';
  }
  function fail(page, text, retry) {
    page.status.replaceChildren(C.el('span', null, text), button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), null, retry));
    page.status.classList.add('mv-error');
    page.status.hidden = false;
  }
  function make(item) {
    item.viewerUser = state.user?.id;
    const page = {
      item,
      video: isVideo(item),
      root: C.el('div', 'mv-page'),
      controller: new AbortController(),
      urls: [],
      variant: 'original'
    };
    page.sourceRevision = 0;
    page.media = C.el(page.video ? 'video' : 'img');
    page.status = C.el('div', 'mv-status');
    page.status.hidden = true;
    page.root.append(page.media, page.status);
    page.media.draggable = false;
    page.media.alt = item.name || __sferaText("\u0424\u043E\u0442\u043E");
    const thumb = preview(item);
    if (page.video) {
      page.positionRevision = 0;
      page.savedPosition = Promise.resolve(positions.get(positionKey(item)) ?? localStore.get(positionKey(item))).catch(() => 0);
      page.media.addEventListener('seeking', () => {
        page.positionRevision++;
      });
      page.media.poster = thumb;
      page.media.playsInline = true;
      page.media.preload = 'metadata';
      page.media.muted = true;
      page.media.volume = playerPrefs.volume;
      page.media.playbackRate = playerPrefs.rate;
      page.media.loop = playerPrefs.loop;
      page.media.controls = false;
      page.media.addEventListener('loadedmetadata', async () => {
        const revision = page.positionRevision,
          saved = positions.get(positionKey(item)) ?? (await page.savedPosition) ?? 0;
        if (page.controller.signal.aborted) return;
        if (page.positionRevision === revision && !page.media.seeking && page.media.currentTime === 0) page.media.currentTime = Math.min(saved, Math.max(0, page.media.duration - 1));
        if (active === page && autoPlay) {
          autoPlay = false;
          page.media.muted = playerPrefs.muted;
          page.media.play().catch(wake);
        }
        updateVideo();
      });
      page.media.onplay = () => {
        sferaPlayback.pauseAll(page.media);
        wake();
        updateVideo();
      };
      page.media.onpause = () => {
        savePosition(page);
        if (active === page) {
          wake();
          updateVideo();
        }
      };
      page.media.ontimeupdate = () => {
        if (active === page) updateVideo();
      };
      page.media.onended = () => { savePosition(page); if (active === page) { wake(); updateVideo(); } };
      for (const name of ['progress', 'durationchange', 'volumechange', 'ratechange']) page.media.addEventListener(name, () => { if (active === page) updateVideo(); });
      page.media.addEventListener('enterpictureinpicture', () => { d.classList.add('mv-in-pip'); wake(); });
      page.media.addEventListener('leavepictureinpicture', () => { d.classList.remove('mv-in-pip'); wake(); });
      for (const name of ['waiting', 'stalled', 'loadstart']) page.media.addEventListener(name, () => {
        page.status.textContent = __sferaText("\u0411\u0443\u0444\u0435\u0440\u0438\u0437\u0430\u0446\u0438\u044F");
        page.status.hidden = false;
        page.status.classList.remove('mv-error');
      });
      for (const name of ['canplay', 'playing']) page.media.addEventListener(name, () => page.status.hidden = true);
      page.media.onerror = () => {
        if(page.controller.signal.aborted)return;
        if (!options.local && !page.item.p2p && page.variant === 'original' && !page.compatibilityAttempted && [3, 4].includes(page.media.error?.code)) {
          void loadVideo(page, false, true);
          return;
        }
        fail(page, __sferaText("\u0412\u0438\u0434\u0435\u043E \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043B\u043E\u0441\u044C"), () => loadVideo(page, true, page.compatibilityAttempted));
      };
    } else {
      page.media.src = thumb;
      const badge = C.el('output', 'mv-zoom', '1×');
      badge.hidden = true;
      page.root.append(badge);
      page.media.onload = layoutPhoto;
      void loadPhoto(page);
    }
    return page;
  }
  async function loadPhoto(page) {
    const item = page.item;
    try {
      page.status.classList.remove('mv-error');
      let blob;
      if (options.local) {
        blob = item.file || (await (await fetch(item.src, {
          signal: page.controller.signal
        })).blob());
      } else if (item.p2p) {
        blob = await sferaNetworkFiles.blob(item.id, {
          signal: page.controller.signal
        });
      } else if (item.mime === 'image/heic') {
        blob = await sferaCache.cached(item.id,'display');
        if (!blob) {
          if (!sferaCache.online()) throw Error(__sferaText('Файл ещё не загружен. Подключитесь к сети.'));
          const ready = await prepare(item.id, 'display');
          if (!ready.display) throw Error('Фото не подготовлено');
          blob = await sferaCache.captureVariant(item.id,'display',await access(item.id,'display'),page.controller.signal);
        }
      } else blob = await sferaCache.original(item.id, {
        signal: page.controller.signal,
        expected: item.sha256,
        progress: (loaded, total) => {
          page.status.replaceChildren(C.el('small', null, __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043E\u0440\u0438\u0433\u0438\u043D\u0430\u043B\u0430")));
          const bar = C.el('progress');
          bar.max = 1;
          if (total) bar.value = loaded / total;
          page.status.append(bar);
          page.status.hidden = false;
        }
      });
      if (page.controller.signal.aborted) return;
      const url = originalUrl(page, blob),
        image = new Image();
      image.src = url;
      await image.decode();
      if (page.controller.signal.aborted) return;
      const old = page.media.cloneNode();
      old.removeAttribute('id');
      old.classList.add('mv-old-image');
      page.root.insertBefore(old, page.media);
      page.media.src = url;
      item.width = image.naturalWidth;
      item.height = image.naturalHeight;
      layoutPhoto();
      page.status.hidden = true;
      old.animate([{
        opacity: 1
      }, {
        opacity: 0
      }], {
        duration: duration(),
        fill: 'forwards'
      }).finished.catch(() => {}).finally(() => old.remove());
    } catch (e) {
      if (e.name !== 'AbortError' && !page.controller.signal.aborted) fail(page, __sferaText("\u041E\u0440\u0438\u0433\u0438\u043D\u0430\u043B \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043B\u0441\u044F"), () => loadPhoto(page));
    }
  }
  async function loadVideo(page, retry = false, convert = false) {
    try {
      if (convert) page.compatibilityAttempted = true;
      page.status.hidden = true;
      let src;
      const central = !options.local && !page.item.p2p;
      const compatible = central ? await sferaCache.cached(page.item.id,'compatible') : null;
      const cached = central && !convert ? await sferaCache.cached(page.item.id) : null;
      if (options.local) src = page.item.src || originalUrl(page, page.item.file);else if (page.item.p2p) {
        src = await sferaNetworkFiles.load(page.item.id);
      } else if (compatible || cached) {
        page.variant = compatible ? 'compatible' : 'original';
        src = originalUrl(page,compatible || cached);
      } else {
        if (!sferaCache.online()) throw Error(__sferaText('Файл ещё не загружен. Подключитесь к сети.'));
        const info = await api('/files/' + page.item.id + '/info', {
          signal: page.controller.signal
        });
        page.info = info;
        if (info.compatible && (convert || info.needsConversion)) page.variant = 'compatible';else if (convert || info.needsConversion) {
          page.compatibilityAttempted = true;
          page.status.textContent = __sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u0432\u0438\u0434\u0435\u043E");
          page.status.hidden = false;
          const ready = await prepare(page.item.id, 'compatible');
          if (!ready.compatible) throw Error(ready.processingError || __sferaText("\u0424\u043E\u0440\u043C\u0430\u0442 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F"));
          page.info = ready;
          page.variant = 'compatible';
        } else page.variant = 'original';
        src = await access(page.item.id, page.variant);
        if (sferaUI.device.autoMedia !== false) {
          const item = page.item, variant = page.variant, signal = page.controller.signal;
          page.media.addEventListener('playing', () => {
            if (page.item !== item || page.controller.signal.aborted || page.variant !== variant) return;
            const saving = variant === 'original' ? sferaCache.original(item.id,{expected:item.sha256,signal})
              : sferaCache.captureVariant(item.id,variant,src,signal);
            void saving.catch(() => {});
          }, {once:true, signal});
        }
      }
      if (page.controller.signal.aborted) return;
      page.media.src = src;
      if (active === page) videoControls();
      if (retry && active === page) {
        page.media.muted = playerPrefs.muted;
        autoPlay = true;
      }
    } catch (e) {
      if (e.name !== 'AbortError') fail(page, sferaCache.online() ? __sferaText('Видео не загрузилось')
        : __sferaText('Файл ещё не загружен. Подключитесь к сети.'), () => loadVideo(page, true));
    }
  }
  function mount(preserve = false) {
    const visible = new Set();
    for (let n = Math.max(0, index - 1); n <= Math.min(items.length - 1, index + 1); n++) {
      const item = items[n];
      visible.add(item.id);
      let page = pages.get(item.id);
      if (!page) {
        page = make(item);
        pages.set(item.id, page);
      }
      item.viewerUser = page.item.viewerUser;
      page.item = item;
      page.root.dataset.active = String(n === index);
      page.root.style.left = (n - index) * 100 + '%';
      if (page.root.parentNode !== host) host.append(page.root);
      if (n !== index) {
        savePosition(page);
        page.media.pause?.();
        if (page.video) page.media.muted = true;
      }
    }
    for (const [id, page] of pages) if (!visible.has(id)) {
      release(page);
      pages.delete(id);
    }
    active = pages.get(current().id);
    if (active.video && !active.loadingSource) {
      active.loadingSource = true;
      void loadVideo(active);
    }
    if (!preserve) {
      zoom = 1;
      pan = {
        x: 0,
        y: 0
      };
    }
    d.classList.toggle('mv-video', active.video);
    d.classList.toggle('mv-native-player', active.video && nativeLayout());
    if (active.video && autoPlay && active.media.readyState >= 2) {
      autoPlay = false;
      active.media.muted = playerPrefs.muted;
      active.media.play().catch(wake);
    }
    layoutPhoto();
    renderHeader();
    renderStrip();
    videoControls();
    renderActions();
    renderLibrary();
    wake();
  }
  function renderHeader() {
    header.replaceChildren();
    const item = current(),
      m = item.message,
      who = C.el('div', 'mv-sender');
    who.dir = 'auto';
    who.append(C.el('strong', null, options.title || m?.sender_name || (options.local ? __sferaText("\u041F\u0435\u0440\u0435\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439") : __sferaText("\u041C\u0435\u0434\u0438\u0430"))), C.el('small', null, options.profile ? __sferaText("\u0424\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F") : m?.created ? new Date(m.created).toLocaleString(__sferaLocaleTag(), {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    }) : item.name || ''));
    header.append(button(__sferaText("\u041D\u0430\u0437\u0430\u0434"), 'back', () => close()), who);
    if (options.profile) {
      header.append(button(__sferaText("\u041C\u0435\u043D\u044E \u043C\u0435\u0434\u0438\u0430"), "more", menu));
    } else if (options.local) {
      const pick = button(options.isSelected?.(item.id) ? __sferaText("\u0421\u043D\u044F\u0442\u044C \u0432\u044B\u0431\u043E\u0440") : __sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C"), null, () => {
        options.selection?.(item);
        renderHeader();
      });
      pick.textContent = options.isSelected?.(item.id) ? '✓' : '○';
      header.append(pick, button(__sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), null, async () => {
        await options.favorite?.(item);
        renderHeader();
      }));
      header.lastChild.textContent = options.isFavorite?.(item.id) ? '★' : '☆';
    } else {
      if (active?.video) {
        if (m) header.append(button(playerText('forward', 'Переслать'), 'forwardMedia', () => forward(item), 'mv-button mv-header-forward'));
        header.append(button(__sferaText('Настройки видео'), 'videoSettings', videoMenu, 'mv-button mv-settings-button'));
      }
      else header.append(button(__sferaText("\u041F\u043E\u0434\u0435\u043B\u0438\u0442\u044C\u0441\u044F"), 'share', () => share(item)));
      const more = button(playerText('more', 'Дополнительные параметры'), 'more', menu);
      more.dataset.mediaMenu = '1';
      header.append(more);
    }
    counter.textContent = index + 1 + __sferaText(" \u0438\u0437 ") + loadedTotal();
    counter.hidden = items.length < 2 && !galleryHistory?.older && !galleryHistory?.newer;
  }
  async function save(item) {
    if (item.p2p) return sferaNetworkFiles.save(item.id, item.name);
    if (options.local) {
      const blob = item.file || (await (await fetch(item.src)).blob());
      if (window.SferaAndroid?.saveFile) {
        const data = await new Promise(resolve => {
          const r = new FileReader();
          r.onload = () => resolve(r.result.split(',')[1]);
          r.readAsDataURL(blob);
        });
        return SferaAndroid.saveFile(item.name, blob.type, data);
      }
      const a = document.createElement('a'),
        url = URL.createObjectURL(blob);
      a.href = url;
      a.download = item.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (window.SferaAndroid?.saveToGallery) SferaAndroid.saveToGallery(item.id, item.name);else if (window.SferaAndroid?.downloadFile) SferaAndroid.downloadFile(item.id, item.name);else await download(item.id, item.name);
  }
  async function share(item) {
    if (options.profile && options.local && window.SferaAndroid?.shareImageData) return SferaAndroid.shareImageData(item.src);
    if (window.SferaAndroid?.shareFile && !options.local && !item.p2p) return SferaAndroid.shareFile(item.id, item.name, item.mime);
    const blob = item.file || (item.p2p ? await sferaNetworkFiles.blob(item.id) : options.local ? await (await fetch(item.src)).blob() : await sferaCache.original(item.id, {
        expected: item.sha256
      })),
      file = new File([blob], item.name || __sferaText("\u041C\u0435\u0434\u0438\u0430"), {
        type: blob.type
      });
    if (navigator.canShare?.({
      files: [file]
    })) await navigator.share({
      files: [file]
    });else {
      await save(item);
      toast(__sferaText("\u0424\u0430\u0439\u043B \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0434\u0430\u0447\u0438"));
    }
  }
  async function showInChat(item, reply = false) {
    const m = item.message;
    if (!m) return;
    await close();
    let row = $('[data-message="' + m.id + '"]');
    while (!row && state.hasMore) {
      await loadMessages(false, true);
      row = $('[data-message="' + m.id + '"]');
    }
    row?.scrollIntoView({
      block: 'center',
      behavior: 'smooth'
    });
    row?.classList.add('profile-highlight');
    setTimeout(() => row?.classList.remove('profile-highlight'), 1600);
    if (reply && row) {
      messageMenu({
        clientX: 12,
        clientY: 100
      }, m.id);
      $('#message-menu [data-action=reply]')?.click();
    }
  }
  async function openExternal(item) {
    pause();
    if (!options.local && !item.p2p && window.SferaAndroid?.openMediaFile) { SferaAndroid.openMediaFile(item.id, item.mime); return; }
    if (item.message) await share(item); else await save(item);
  }
  function library() {
    if (d.querySelector('.mv-library')) return;
    d.querySelector('.mv-menu')?.remove(); pause(); wake();
    const overlay = C.el('section', 'mv-library'), head = C.el('header', 'mv-library-header'), grid = C.el('div', 'mv-library-grid');
    overlay.setAttribute('aria-label', playerText('allMedia', 'Показать все медиа'));
    head.append(button(__sferaText('Назад'), 'back', () => { closeLibrary(); wake(); }), C.el('strong', null, __sferaText('Медиа')));
    grid.role = 'list';
    const paging = C.el('footer', 'mv-library-paging');
    paging.append(
      button(__sferaText('Предыдущий'), null, () => loadGalleryHistory('older'), 'mv-library-older'),
      button(__sferaText('Следующий'), null, () => loadGalleryHistory('newer'), 'mv-library-newer'),
      button(__sferaText('Повторить'), null, () => loadGalleryHistory(galleryHistory?.failed), 'mv-library-retry')
    );
    const status = C.el('span', 'mv-library-status');
    status.setAttribute('role', 'status');
    paging.append(status);
    overlay.append(head, grid, paging);
    d.append(overlay);
    renderLibrary();
    head.querySelector('button').focus();
    if (historyIsCurrent(galleryHistory) && !galleryHistory.ready && !galleryHistory.failed) void loadGalleryHistory();
  }
  function updateLibraryPaging() {
    const paging = d.querySelector('.mv-library-paging');
    if (!paging) return;
    const source = galleryHistory;
    const live = historyIsCurrent(source);
    const older = paging.querySelector('.mv-library-older');
    const newer = paging.querySelector('.mv-library-newer');
    const retry = paging.querySelector('.mv-library-retry');
    const status = paging.querySelector('.mv-library-status');
    const busy = live && !!source.request;
    older.hidden = !live || !source.ready || !source.older;
    newer.hidden = !live || !source.ready || !source.newer;
    retry.hidden = !live || !source.failed;
    older.disabled = newer.disabled = retry.disabled = busy;
    status.textContent = busy ? __sferaText('Загрузка…') : live && source.failed ? __sferaText('Не удалось загрузить материалы') : '';
    status.hidden = !status.textContent;
    paging.hidden = older.hidden && newer.hidden && retry.hidden && status.hidden;
  }
  function renderLibrary() {
    const grid = d.querySelector('.mv-library-grid');
    if (!grid) return;
    const overlay = grid.closest('.mv-library'), epoch = session, owner = state.user?.id;
    const top = grid.getBoundingClientRect().top;
    const firstVisible = [...grid.children].find(tile => tile.getBoundingClientRect().bottom > top);
    const anchor = firstVisible && { id: firstVisible.dataset.fileId, offset: firstVisible.getBoundingClientRect().top - top };
    overlay.previewObserver ||= new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        overlay.previewObserver.unobserve(e.target);
        if (epoch !== session || owner !== state.user?.id || !e.target.isConnected) continue;
        const id=e.target.dataset.previewFile;
        void prepare(id,'preview').then(info=>info.preview&&access(id,'preview')).then(url => {
          if (url&&epoch===session&&owner===state.user?.id&&e.target.isConnected)e.target.src=url;
        }).catch(() => {});
      }
    }, { root: grid, rootMargin: '160px' });
    const old=overlay.tiles||new Map(),next=new Map();
    items.forEach((item, n) => {
      const src=preview(item)||pages.get(item.id)?.media.poster||'';
      const key=JSON.stringify([item.name,item.mime,item.duration,src]);
      const previous=old.get(item.id);
      if(previous?.key===key){
        previous.tile.setAttribute('aria-current',String(n===index));next.set(item.id,previous);return;
      }
      const tile = button(item.name || __sferaText('Медиа') + ' ' + (n + 1), null, () => {
        const target=items.findIndex(row=>row.id===item.id);
        closeLibrary();
        if(target>=0&&target!==index)void move(target-index);
        wake();
      }, 'mv-library-item');
      tile.role = 'listitem'; tile.setAttribute('aria-current', String(n === index));
      tile.dataset.fileId = item.id;
      const image = C.el('img'); image.alt = ''; image.loading = 'lazy';
      const placeholder = C.el('span', 'mv-library-placeholder'); placeholder.innerHTML = glyph(isVideo(item) ? 'video' : 'image');
      image.onload = () => placeholder.hidden = true; image.onerror = () => image.hidden = true;
      if (src) image.src = src;
      else if (!options.local && !item.p2p) { image.dataset.previewFile = item.id; overlay.previewObserver.observe(image); }
      tile.replaceChildren(placeholder, image);
      if (isVideo(item)) tile.append(C.el('small', null, fmt(item.duration)));
      next.set(item.id,{key,tile});
    });
    for(const [id,previous] of old)if(next.get(id)!==previous){
      overlay.previewObserver.unobserve(previous.tile.querySelector('img'));previous.tile.remove();
    }
    let position=0;
    for(const {tile} of next.values()){
      if(grid.children[position]!==tile)grid.insertBefore(tile,grid.children[position]||null);
      position++;
    }
    overlay.tiles=next;
    if (anchor) {
      const tile = [...grid.children].find(item => item.dataset.fileId === anchor.id);
      if (tile) grid.scrollTop += tile.getBoundingClientRect().top - top - anchor.offset;
    }
    updateLibraryPaging();
  }
  function closeLibrary() {
    const overlay = d.querySelector('.mv-library');
    overlay?.previewObserver?.disconnect(); overlay?.remove();
  }
  function menu() {
    if (!active?.video || options.profile || options.local) return photoMenu();
    const item = current(), m = item.message, popup = popupMenu('mv-file-menu', header.querySelector('[data-media-menu]'));
    const add = (name, text, ic, run) => {
      const label = playerText(name, text), b = button(label, ic, async () => { popup.remove(); await run(); wake(); }, 'mv-menu-action');
      b.append(C.el('span', null, label)); b.role = 'menuitem'; popup.append(b);
    };
    add('saveGallery', 'Сохранить в галерею', 'gallery', () => save(item));
    add('openIn', 'Открыть в...', 'openIn', () => openExternal(item));
    if (window.SferaAndroid || document.pictureInPictureEnabled) add('pip', 'Свернуть', 'pip', minimizeVideo);
    if (m || items.length > 1) add('allMedia', 'Показать все медиа', 'mediaGrid', library);
    if (m) {
      add('showInChat', 'Показать в чате', 'chat', () => showInChat(item));
      add('reply', 'Ответить', 'reply', () => showInChat(item, true));
    }
    add('share', 'Поделиться', 'share', () => share(item));
    if (m && !item.p2p && (m.sender === state.user.id || state.chats.find(c => c.id === state.active)?.owner === state.user.id)) {
      add('delete', 'Удалить', 'trash', async () => {
        if (!await C.confirmAction(__sferaText('Удалить медиа?'), __sferaText('Сообщение исчезнет у всех участников.'), playerText('delete', 'Удалить'))) return;
        await api('/messages/' + m.id, { method: 'DELETE' }); await close(); await loadMessages();
      });
      popup.lastChild.classList.add('mv-delete-action');
    }
    if (downloadJob) add('stopDownload', 'Остановить загрузку', 'close', () => downloadJob?.controller.abort());
    popup.querySelector('button')?.focus();
  }
  function photoMenu() {
    d.querySelector('.mv-menu')?.remove();
    const item = current(),
      m = item.message,
      popup = C.el('div', 'mv-menu');
    popup.role = 'menu';
    popup.dataset.mediaPopup = '1';
    wake();
    const add = (label, ic, fn) => {
      const b = button(label, ic, async () => {
        popup.remove();
        await fn();
      }, 'mv-menu-action');
      b.append(C.el('span', null, label));
      b.role = 'menuitem';
      popup.append(b);
    };
    if (!options.profile) {
      add(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0432 \u0433\u0430\u043B\u0435\u0440\u0435\u044E"), 'download', () => save(item));
      if (!options.local) add(__sferaText('Скачать файл'), 'download', () => saveOriginal(item));
      add(__sferaText('Поделиться'), 'share', () => share(item));
      if (m) add(__sferaText('Переслать'), 'forwardMedia', () => forward(item));
      if (galleryHistory || items.length > 1) add(playerText('allMedia', 'Показать все медиа'), 'mediaGrid', library);
    } else add(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0446\u0435\u043B\u0438\u043A\u043E\u043C"), 'fullscreen', () => {
      zoom = 1;
      pan = {
        x: 0,
        y: 0
      };
      layoutPhoto();
    });
    if (m) {
      add(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432 \u0447\u0430\u0442\u0435"), 'chat', () => showInChat(item));
      add(__sferaText("\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C"), 'chat', () => showInChat(item, true));
    }
    if (active?.video) {
      const page = active,
        v = page.media;
      if (window.SferaAndroid) add(__sferaText('Свернуть'), 'pip', minimizeVideo);
      else if (document.pictureInPictureEnabled) add(__sferaText('Картинка в картинке'), 'pip', pictureInPicture);
    }
    if (m && !item.p2p && (m.sender === state.user.id || state.chats.find(c => c.id === state.active)?.owner === state.user.id)) add(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443 \u0432\u0441\u0435\u0445"), 'trash', async () => {
      if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043C\u0435\u0434\u0438\u0430?"), __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u0441\u0447\u0435\u0437\u043D\u0435\u0442 \u0443 \u0432\u0441\u0435\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432."), __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C")))) return;
      await api('/messages/' + m.id, {
        method: 'DELETE'
      });
      await close();
      await loadMessages();
    });
    d.append(popup);
    popup.querySelector('button')?.focus();
  }
  function renderStrip() {
    strip.replaceChildren();
    strip.hidden = !!options.profile || items.length < 2;
    if (strip.hidden) return;
    const group = active?.video && nativeLayout() ? current().message?.album || current().album : null;
    if (active?.video && nativeLayout() && (!group || items.filter(item => (item.message?.album || item.album) === group).length < 2)) { strip.hidden = true; return; }
    const start = Math.max(0, index - 12),
      end = Math.min(items.length, index + 13);
    for (let n = start; n < end; n++) {
      if (group && (items[n].message?.album || items[n].album) !== group) continue;
      const item = items[n],
        b = button(__sferaText("\u041C\u0435\u0434\u0438\u0430 ") + (n + 1), null, () => move(n - index), 'mv-thumbnail'),
        img = C.el('img');
      b.textContent = '';
      img.alt = '';
      img.draggable = false;
      const src = preview(item) || pages.get(item.id)?.media.poster || (!isVideo(item) ? pages.get(item.id)?.media.src : '') || '',
        placeholder = C.el('span');
      placeholder.innerHTML = icon(isVideo(item) ? 'video' : 'image');
      img.hidden = true;
      img.onload = () => {
        img.hidden = false;
        placeholder.hidden = true;
      };
      img.onerror = () => {
        img.hidden = true;
        placeholder.hidden = false;
      };
      if (src) img.src = src;
      b.setAttribute('aria-current', String(n === index));
      b.append(placeholder, img);
      if (isVideo(item)) b.append(C.el('small', null, '▶ ' + fmt(item.duration)));
      strip.append(b);
      if (!src && !options.local && !(item.p2p && isVideo(item))) access(item.id, 'preview').then(src => {
        if (b.isConnected) img.src = src;
      }).catch(() => {});
    }
    strip.querySelector('[aria-current=true]')?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: reduced() ? 'instant' : 'smooth'
    });
  }
  async function forward(item) {
    if (!item.message || !window.sferaForward) return;
    const message = item.message;
    await close();
    sferaForward.open([message]);
  }
  function renderActions() {
    if (!actions) return;
    const item = current();
    actions.replaceChildren();
    actions.hidden = !!active?.video || !!options.profile || !!options.local;
    caption.dir = 'auto';
    caption.textContent = item.message?.text || '';
    caption.hidden = !caption.textContent || !!options.profile;
    if (actions.hidden) return;
    const downloadButton = button(__sferaText('Скачать файл'), 'download', () => saveOriginal(item));
    const position = C.el('span', 'mv-bottom-counter', `${index + 1} / ${loadedTotal()}`);
    position.setAttribute('aria-live', 'polite');
    actions.append(downloadButton, position, button(__sferaText('Переслать'), 'forwardMedia', () => item.message ? forward(item) : share(item)));
    strip.hidden = items.length < 2;
  }
  async function saveOriginal(item) {
    if (item.p2p) return sferaNetworkFiles.save(item.id, item.name);
    if (options.local) return save(item);
    if (window.SferaAndroid?.downloadFile) { SferaAndroid.downloadFile(item.id, item.name); return; }
    if (downloadJob) { downloadJob.controller.abort(); return; }
    const job = { controller: new AbortController(), item, session };
    downloadJob = job;
    wake();
    const progress = C.el('div', 'mv-download-progress');
    const label = C.el('output', null, __sferaText('Загрузка'));
    const bar = C.el('progress');
    const cancel = button(__sferaText('Отмена'), 'close', () => job.controller.abort());
    bar.max = 1;
    progress.append(label, bar, cancel);
    footer.append(progress);
    try {
      const blob = await sferaCache.original(item.id, { signal: job.controller.signal, expected: item.sha256, progress: (received, total) => {
        if (total) { bar.value = received / total; label.textContent = `${Math.floor(received / total * 100)}%`; }
      } });
      if (job.controller.signal.aborted || job.session !== session) return;
      const url = URL.createObjectURL(blob), link = C.el('a');
      link.href = url; link.download = item.name || 'video.mp4'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) { if (error.name !== 'AbortError') toast(__sferaError(error.message)); }
    finally { if (downloadJob === job) downloadJob = null; progress.remove(); wake(); }
  }
  async function pictureInPicture() {
    const v = active?.video && active.media;
    if (!v) return;
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (document.pictureInPictureEnabled) await v.requestPictureInPicture();
    wake();
  }
  async function fullscreen() {
    if (nativeLayout() && window.SferaAndroid?.videoFullscreen) { SferaAndroid.videoFullscreen(!matchMedia('(orientation:landscape)').matches); wake(); return; }
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (d.requestFullscreen) await d.requestFullscreen();
    wake();
  }
  function popupMenu(name, anchor) {
    d.querySelector('.mv-menu')?.remove();
    const popup = C.el('div', 'mv-menu ' + name);
    popup.role = 'menu';
    popup.dataset.mediaPopup = '1';
    anchor?.setAttribute('aria-expanded', 'true');
    popup.addEventListener('keydown', e => {
      const rows = [...popup.querySelectorAll('button:not(:disabled),input,select')];
      const n = rows.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(n + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); popup.remove(); anchor?.setAttribute('aria-expanded', 'false'); anchor?.focus(); wake(); }
    });
    d.append(popup);
    wake();
    return popup;
  }
  function videoMenu() {
    if (!active?.video) return;
    const page = active, v = page.media, popup = popupMenu('mv-playback-menu', header.querySelector('.mv-settings-button'));
    const add = (text, ic, run, pressed) => {
      const b = button(text, ic, async () => { await run(); wake(); }, 'mv-menu-action');
      b.append(C.el('span', null, text)); b.role = 'menuitem';
      if (pressed !== undefined) { b.role = 'menuitemcheckbox'; b.setAttribute('aria-checked', String(pressed)); }
      popup.append(b); return b;
    };
    const speedHeading = C.el('label', 'mv-speed-heading', playerText('speed', 'Скорость'));
    const value = C.el('output', null, v.playbackRate + 'x');
    speedHeading.append(value);
    const speed = C.el('input', 'mv-speed-slider');
    speed.type = 'range'; speed.min = .2; speed.max = 2.5; speed.step = .05; speed.value = v.playbackRate;
    speed.setAttribute('aria-label', __sferaText('Скорость воспроизведения'));
    const presets = C.el('div', 'mv-speed-presets');
    function setRate(rate) {
      if (active !== page) return;
      v.playbackRate = playerPrefs.rate = rate; speed.value = rate; value.textContent = Number(rate.toFixed(2)) + 'x';
      if (castState?.connected) SferaAndroid.videoCastControl('rate', rate);
      for (const b of presets.children) b.setAttribute('aria-pressed', String(Number(b.dataset.rate) === rate));
      updateVideo();
    }
    speed.oninput = () => setRate(Number(speed.value));
    for (const rate of [.5, 1, 1.5, 2, 2.5]) { const b = button(rate.toFixed(1) + 'x', null, () => setRate(rate), 'mv-rate-preset'); b.dataset.rate = rate; b.setAttribute('aria-pressed', String(v.playbackRate === rate)); presets.append(b); }
    popup.append(speedHeading, speed, presets);
    if (page.info?.compatible && !page.item.p2p && !options.local) {
      const quality = C.el('div', 'mv-quality-options');
      quality.role = 'group'; quality.setAttribute('aria-label', playerText('quality', 'Качество'));
      async function chooseQuality(selected) {
        const revision = ++page.sourceRevision;
        savePosition(page);
        const playing = castState?.connected ? !castState.paused : !v.paused,
          time = castState?.connected ? castState.position || 0 : v.currentTime;
        stopCast();
        const src = await access(page.item.id, selected);
        if (active !== page || page.controller.signal.aborted || revision !== page.sourceRevision) return;
        page.variant = selected;
        v.addEventListener('loadedmetadata', () => { v.currentTime = Math.min(time, Math.max(0, v.duration - .1)); if (playing) void v.play().catch(wake); }, { once: true, signal: page.controller.signal });
        v.src = src; popup.remove(); wake();
      }
      for (const [variant, text] of [['compatible', playerText('auto', 'Авто')], ['original', page.info.height ? page.info.height + 'p' : __sferaText('Оригинал')]]) {
        const choice = button(text, null, () => chooseQuality(variant), 'mv-quality-choice');
        choice.role = 'menuitemradio'; choice.setAttribute('aria-checked', String(page.variant === variant)); quality.append(choice);
      }
      popup.append(quality);
    }
    const soundMuted=castState?.connected?castState.muted:v.muted;
    add(__sferaText(soundMuted?'Включить звук':'Выключить звук'),soundMuted?'muted':'volume',()=>{if(active===page)controls.querySelector('[data-sound]')?.click();popup.remove();},!soundMuted);
    add(playerText('loop', 'Зациклить'), 'repeatVideo', () => { v.loop = playerPrefs.loop = !v.loop; if (castState?.connected) SferaAndroid.videoCastControl('loop', v.loop ? 1 : 0); popup.remove(); }, v.loop);
    add(playerText('cast', 'Chromecast'), 'cast', () => { popup.remove(); return castVideo(); }, !!castState?.connected);
    if (castState?.connected) add(__sferaText('Отключить трансляцию'), 'cast', stopCast);
    popup.querySelector('input')?.focus();
  }
  async function castVideo() {
    const page = active;
    if (!page?.video) return;
    const v = page.media;
    if (page.item.p2p || options.local || window.sferaNetwork?.strict()) {
      toast(__sferaText('Трансляция на этом устройстве недоступна'));
      return;
    }
    if (window.SferaAndroid?.videoCastSupported?.()) {
      const source = new URL(await access(page.item.id, page.variant), location.href);
      if (active !== page || page.controller.signal.aborted) return;
      const request = crypto.randomUUID();
      castState = { request, page, connected: false, muted: v.muted, localMuted: v.muted };
      syncNativeMedia();
      SferaAndroid.videoCast(JSON.stringify({ request, url: source.href, title: page.item.name || __sferaText('Видео'), mime: page.variant === 'compatible' ? 'video/mp4' : page.item.mime, position: v.currentTime, duration: Number.isFinite(v.duration) ? v.duration : 0, autoplay: !v.paused, rate: v.playbackRate, loop: v.loop }));
    } else if (v.remote?.prompt) {
      try { await v.remote.prompt(); } catch (error) { if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') toast(__sferaText('Трансляция на этом устройстве недоступна')); }
    } else toast(__sferaText('Трансляция на этом устройстве недоступна'));
  }
  function stopCast() {
    if (castState) {
      window.SferaAndroid?.videoCastControl?.('stop', 0);
      if (castState.page?.media) {
        const page = castState.page;
        page.media.muted = castState.localMuted;
        if (castState.connected && Number.isFinite(castState.position)) {
          positions.set(positionKey(page.item), castState.position);
          void localStore.put(positionKey(page.item), castState.position);
          if (page.media.readyState) page.media.currentTime = castState.position;
        }
      }
    }
    castState = null; updateVideo(); wake();
  }
  function setTime(value) {
    if (!active?.video) return;
    const v = active.media, total = Number.isFinite(v.duration) ? v.duration : active.item.duration || 0;
    const time = Math.max(0, Math.min(total || Infinity, value));
    if (castState?.connected) SferaAndroid.videoCastControl('seek', time);
    else if (v.readyState) v.currentTime = time;
    updateVideo();
  }
  async function toggleVideo() {
    if (!active?.video) return;
    autoPlay = false;
    if (castState?.connected) SferaAndroid.videoCastControl(castState.paused ? 'play' : 'pause', 0);
    else { const v = active.media; if (v.paused) { v.muted = playerPrefs.muted; await v.play(); } else v.pause(); }
    wake(); updateVideo();
  }
  function updateVideo() {
    if (!active?.video || !controls?.isConnected) return;
    const v = active.media,
      timeline = controls.querySelector('.mv-timeline'),
      play = stage.querySelector('.mv-play'),
      time = castState?.connected ? castState.position || 0 : v.currentTime,
      total = Number.isFinite(v.duration) ? v.duration : active.item.duration || 0,
      paused = castState?.connected ? castState.paused : v.paused;
    syncNativeMedia();
    if (miniature) {
      const ratio = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 16 / 9;
      d.style.setProperty('--mv-mini-ratio', String(ratio));
      d.style.setProperty('--mv-mini-width', `${Math.min(224, Math.max(132, 220 * ratio))}px`);
      const icon = paused ? 'play' : 'pause';
      if (miniPlay && miniPlay.dataset.icon !== icon) {
        miniPlay.dataset.icon = icon;
        miniPlay.innerHTML = glyph(icon);
        miniPlay.setAttribute('aria-label', __sferaText(paused ? 'Воспроизвести' : 'Пауза'));
      }
    }
    controls.querySelector('.mv-elapsed').textContent = fmt(time);
    controls.querySelector('.mv-duration').textContent = fmt(total);
    layoutVideoButton();
    controls.style.setProperty('--mv-played', (total ? time / total * 100 : 0) + '%');
    const buffered = [];
    if (total) for (let n = 0; n < v.buffered.length; n++) buffered.push(`transparent ${v.buffered.start(n) / total * 100}%, #ffffff65 ${v.buffered.start(n) / total * 100}% ${v.buffered.end(n) / total * 100}%, transparent ${v.buffered.end(n) / total * 100}%`);
    controls.querySelector('.mv-buffered').style.background = buffered.length ? 'linear-gradient(to right,' + buffered.join(',') + ')' : 'none';
    d.classList.toggle('mv-playing', !paused);
    d.classList.toggle('mv-casting', !!castState?.connected);
    if (timeline && !timeline.dataset.seeking) {
      timeline.max = Number.isFinite(v.duration) ? v.duration : active.item.duration || 1;
      timeline.value = time;
      timeline.setAttribute('aria-valuetext', fmt(time) + ' / ' + fmt(total));
    }
    if (play) {
      play.innerHTML = glyph(paused ? 'play' : 'pause');
      play.setAttribute('aria-label', paused ? __sferaText('Воспроизвести') : __sferaText('Пауза'));
    }
    const smallPlay = controls.querySelector('.mv-small-play');
    smallPlay.innerHTML = glyph(paused ? 'play' : 'pause');
    smallPlay.setAttribute('aria-label', paused ? __sferaText('Воспроизвести') : __sferaText('Пауза'));
    const sound = controls.querySelector('[data-sound]');
    if (sound) {
      const muted = castState?.connected ? castState.muted : v.muted;
      sound.innerHTML = glyph(muted ? 'muted' : 'volume');
      sound.setAttribute('aria-pressed', String(!muted));
      sound.setAttribute('aria-label', muted ? __sferaText('Включить звук') : __sferaText('Выключить звук'));
    }
  }
  function videoControls() {
    controls?.remove();
    stage.querySelector('.mv-transport')?.remove();
    stage.querySelector('.mv-stage-fullscreen')?.remove();
    footer.insertBefore(strip, actions || null);
    if (!active?.video) return;
    const page = active, v = page.media;
    controls = C.el('div', 'mv-video-controls');
    const transport = C.el('div', 'mv-transport');
    transport.append(button(__sferaText('Воспроизвести'), 'play', toggleVideo, 'mv-button mv-play'));
    stage.append(transport);
    if (nativeLayout()) stage.append(button(playerText('fullscreen', 'Перейти в полноэкранный режим'), 'fullscreen', fullscreen, 'mv-button mv-stage-fullscreen'));
    const clock = C.el('div', 'mv-clock'),
      timeline = C.el('input', 'mv-timeline'),
      rail = C.el('div', 'mv-seek-rail'),
      buffered = C.el('div', 'mv-buffered'),
      preview = C.el('div', 'mv-seek-preview'),
      previewFrame = C.el('canvas'), previewTime = C.el('output');
    previewFrame.width = 160; previewFrame.height = 90;
    preview.append(previewFrame, previewTime); preview.hidden = true;
    clock.append(C.el('span', 'mv-elapsed'), C.el('span', null, ' / '), C.el('span', 'mv-duration'));
    timeline.type = 'range';
    timeline.min = 0;
    timeline.step = .1;
    timeline.setAttribute('aria-label', __sferaText("\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0432\u0438\u0434\u0435\u043E"));
    let resumeAfterSeek = false, previewTimer;
    function showPreview(time) {
      previewTime.textContent = fmt(time); preview.hidden = false;
      const ratio = Math.max(0, Math.min(1, time / (Number.isFinite(v.duration) ? v.duration : page.item.duration || 1)));
      preview.style.left = `clamp(84px, ${ratio * 100}%, calc(100% - 84px))`;
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        if (active !== page || page.controller.signal.aborted) return;
        if (!page.previewVideo) {
          const probe = C.el('video');
          probe.muted = true; probe.playsInline = true; probe.preload = 'metadata';
          probe.src = v.currentSrc || v.src; page.previewVideo = probe;
          probe.addEventListener('seeked', () => {
            if (active !== page || !scrubbing || !probe.videoWidth) return;
            try { const ctx = previewFrame.getContext('2d'); const scale = Math.min(160 / probe.videoWidth, 90 / probe.videoHeight); ctx.clearRect(0, 0, 160, 90); ctx.drawImage(probe, (160 - probe.videoWidth * scale) / 2, (90 - probe.videoHeight * scale) / 2, probe.videoWidth * scale, probe.videoHeight * scale); } catch {}
          });
        }
        const probe = page.previewVideo;
        if (probe.readyState) probe.currentTime = time;
        else probe.addEventListener('loadedmetadata', () => { if (!page.controller.signal.aborted) probe.currentTime = time; }, { once: true, signal: page.controller.signal });
      }, 100);
    }
    timeline.onpointerdown = e => {
      timeline.setPointerCapture(e.pointerId);
      timeline.dataset.seeking = '1';
      scrubbing = true;
      resumeAfterSeek = !v.paused;
      if (!castState?.connected) v.pause();
      clearTimeout(hideTimer);
    };
    function endSeek(cancelled = false) {
      if (!scrubbing) return;
      delete timeline.dataset.seeking;
      scrubbing = false; preview.hidden = true; clearTimeout(previewTimer);
      if (!cancelled) setTime(Number(timeline.value));
      savePosition(page);
      if (resumeAfterSeek && active === page && !castState?.connected) void v.play().catch(wake);
      resumeAfterSeek = false;
      wake();
      applyHistory();
    }
    timeline.onpointerup = () => endSeek();
    timeline.onpointercancel = () => endSeek(true);
    timeline.onlostpointercapture = () => endSeek();
    timeline.oninput = () => {
      if (scrubbing) showPreview(Number(timeline.value));
      else setTime(Number(timeline.value));
      controls.style.setProperty('--mv-played', (Number(timeline.value) / Number(timeline.max) * 100) + '%');
      controls.querySelector('.mv-elapsed').textContent = fmt(Number(timeline.value));
      clearTimeout(hideTimer);
    };
    timeline.onchange = () => { if (!scrubbing) savePosition(page); wake(); };
    const tools = C.el('div', 'mv-tools');
    const sound = button(__sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A"), 'volume', () => {
      if (castState?.connected) { castState.muted = !castState.muted; SferaAndroid.videoCastControl('mute', castState.muted ? 1 : 0); }
      else v.muted = playerPrefs.muted = !v.muted;
      updateVideo();
      wake();
    });
    sound.dataset.sound = '1';
    const volume = C.el('input', 'mv-volume');
    volume.type = 'range'; volume.min = 0; volume.max = 1; volume.step = .01; volume.value = v.volume;
    volume.setAttribute('aria-label', __sferaText('Громкость'));
    volume.oninput = () => { v.volume = playerPrefs.volume = Number(volume.value); v.muted = playerPrefs.muted = !v.volume; if (castState?.connected) SferaAndroid.videoCastControl('volume', v.volume); wake(); };
    rail.append(buffered, timeline, preview);
    tools.append(sound, volume);
    if (window.SferaAndroid) tools.append(button(__sferaText('Свернуть'), 'pip', minimizeVideo, 'mv-button mv-pip-button'));
    else if (document.pictureInPictureEnabled) tools.append(button(__sferaText('Картинка в картинке'), 'pip', pictureInPicture, 'mv-button mv-pip-button'));
    tools.append(button(playerText('fullscreen', 'Перейти в полноэкранный режим'), 'fullscreen', fullscreen, 'mv-button mv-fullscreen'));
    controls.append(button(__sferaText('Воспроизвести'), 'play', toggleVideo, 'mv-button mv-small-play'), rail, clock, tools);
    if (nativeLayout()) {
      controls.append(button(playerText('exitFullscreen', 'Выйти из полноэкранного режима'), 'fullscreenExit', fullscreen, 'mv-button mv-landscape-exit'));
      footer.append(controls);
    } else footer.insertBefore(controls, caption);
    updateVideo();
  }
  function seekTap(x) {
    const box = stage.getBoundingClientRect(),
      right = x > box.left + box.width * .65,
      left = x < box.left + box.width * .35;
    if (!left && !right) {
      void toggleVideo().catch(wake);
      wake();
      return;
    }
    const v = active.media;
    setTime((castState?.connected ? castState.position || 0 : v.currentTime) + (right ? 10 : -10));
    stage.querySelector('.mv-seek-feedback')?.remove();
    const feedback = C.el('output', 'mv-seek-feedback ' + (right ? 'right' : 'left'), right ? __sferaText("+10 \u0441") : __sferaText("\u221210 \u0441"));
    feedback.setAttribute('aria-live', 'polite');
    stage.append(feedback);
    clearTimeout(seekTimer);
    seekTimer = setTimeout(() => feedback.remove(), 700);
    wake();
    updateVideo();
  }
  async function animateHost(x, y = 0) {
    const animatedHost = host;
    const animation = animatedHost.animate([{
      transform: animatedHost.style.transform || 'translate(0px,0px)'
    }, {
      transform: `translate(${x}px,${y}px)`
    }], {
      duration: duration(),
      easing: 'cubic-bezier(.22,.75,.25,1)',
      fill: 'forwards'
    });
    await animation.finished.catch(() => {});
    animation.cancel();
    animatedHost.style.transform = `translate(${x}px,${y}px)`;
  }
  async function move(delta) {
    if (!delta || transitioning || closing || galleryHistory?.moving) return;
    const epoch = session;
    applyHistory();
    let next = index + delta;
    const direction = next < 0 ? 'older' : 'newer';
    if ((next < 0 || next >= items.length) && canLoadHistory(direction)) {
      const source = galleryHistory;
      source.moving = true;
      try {
        await animateHost(0);
        await loadGalleryHistory(direction);
      } finally { source.moving = false; }
      if (epoch !== session || closing || touching || scrubbing || !historyIsCurrent(source)) return;
      next = index + delta;
    }
    if (next < 0 || next >= items.length) {
      await animateHost(0);
      return;
    }
    transitioning = true;
    stopCast();
    scrubbing = false;
    pause();
    if (Math.abs(delta) === 1) await animateHost(-Math.sign(delta) * stage.clientWidth);else await host.animate([{
      opacity: 1
    }, {
      opacity: .3
    }], {
      duration: duration() / 2
    }).finished.catch(() => {});
    if (epoch !== session) return;
    index = next;
    autoPlay = false;
    mount();
    host.style.transform = 'translate(0px,0px)';
    transitioning = false;
    applyHistory();
  }
  function applyHistory() {
    if (!pendingHistory || touching || scrubbing || transitioning || closing) return;
    const { source, records, base } = pendingHistory;
    pendingHistory = null;
    if (!historyIsCurrent(source) || !active) return;
    const selected = current(), id = selected.id;
    const merged = new Map((base || items).map(item => [item.id, item]));
    const original = new Map((base ? source.initialItems : items).map(item => [item.id, item]));
    for (const row of records) {
      const item = entry(row);
      const previous = original.get(item.id);
      if (previous?.message?.id === row.id) item.message = { ...previous.message, ...row };
      const known = merged.get(item.id);
      // Keep the opened occurrence of a reused attachment and avoid moving other
      // duplicates towards the older edge when prepending a page.
      if ((item.id !== id || row.id === selected.message?.id) && (!known || sequence(item) >= sequence(known))) merged.set(item.id, item);
    }
    if (!merged.has(id)) merged.set(id, selected);
    items = [...merged.values()].sort((a, b) => sequence(a) - sequence(b));
    index = items.findIndex(x => x.id === id);
    mount(true);
  }
  function gestures() {
    const points = new Map();
    let initial,
      mode,
      drag = {
        x: 0,
        y: 0
      },
      moved = false,
      pinched = false;
    stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !touching) wake(); });
    stage.onpointerdown = e => {
      if (transitioning || e.target.closest('button,input,select,.mv-status')) return;
      touching = true;
      points.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });
      stage.setPointerCapture(e.pointerId);
      initial = {
        points: [...points.values()],
        zoom,
        pan: {
          ...pan
        },
        time: performance.now()
      };
      mode = '';
      drag = {
        x: 0,
        y: 0
      };
      moved = false;
      if (points.size === 1) pinched = false;
      if (points.size === 2) {
        pinched = true;
        clearTimeout(tapTimer);
        tapTime = 0;
      }
    };
    stage.onpointermove = e => {
      if (!points.has(e.pointerId) || transitioning) return;
      points.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });
      const now = [...points.values()],
        first = initial.points;
      if (now.length === 2 && first.length === 2 && !active.video) {
        const dist = p => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
          cx = p => (p[0].x + p[1].x) / 2 - stage.getBoundingClientRect().left - stage.clientWidth / 2,
          cy = p => (p[0].y + p[1].y) / 2 - stage.getBoundingClientRect().top - stage.clientHeight / 2;
        zoom = Math.max(1, Math.min(5, initial.zoom * dist(now) / Math.max(1, dist(first))));
        const ratio = zoom / initial.zoom;
        pan = {
          x: cx(now) - (cx(first) - initial.pan.x) * ratio,
          y: cy(now) - (cy(first) - initial.pan.y) * ratio
        };
        layoutPhoto();
        moved = true;
        return;
      }
      if (now.length !== 1 || first.length !== 1) return;
      let dx = now[0].x - first[0].x,
        dy = now[0].y - first[0].y;
      if (Math.hypot(dx, dy) > 8) {
        moved = true;
        clearTimeout(tapTimer);
        tapTime = 0;
      }
      if (zoom > 1 && !active.video) {
        const maxX = Math.max(0, (active.fit.w * zoom - stage.clientWidth) / 2),
          desired = initial.pan.x + dx;
        pan = {
          x: desired,
          y: initial.pan.y + dy
        };
        layoutPhoto();
        const overflow = desired > maxX ? desired - maxX : desired < -maxX ? desired + maxX : 0;
        if (Math.abs(overflow) < 36 || Math.abs(dx) < Math.abs(dy)) return;
        dx = overflow;
        dy = 0;
        mode = 'horizontal';
      } else if (!mode && moved) mode = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
      if (mode === 'horizontal') {
        if ((dx > 0 && index === 0 && !canLoadHistory('older')) ||
            (dx < 0 && index === items.length - 1 && !canLoadHistory('newer'))) dx *= .25;
        drag = {
          x: dx,
          y: 0
        };
        host.style.transform = `translate(${dx}px,0px)`;
      } else if (mode === 'vertical' && !pinched && zoom === 1) {
        drag = {
          x: 0,
          y: dy
        };
        host.style.transform = `translate(0px,${dy}px)`;
        host.style.opacity = String(Math.max(.25, 1 - Math.abs(dy) / stage.clientHeight));
      }
    };
    stage.onpointerup = async e => {
      if (!points.has(e.pointerId)) return;
      points.delete(e.pointerId);
      if (points.size) {
        initial = {
          points: [...points.values()],
          zoom,
          pan: {
            ...pan
          },
          time: performance.now()
        };
        return;
      }
      touching = false;
      host.style.opacity = '';
      const elapsed = performance.now() - initial.time;
      if (mode === 'horizontal' && moved) {
        if (Math.abs(drag.x) > stage.clientWidth * .22 || Math.abs(drag.x) > 35 && Math.abs(drag.x) / elapsed > .5) await move(drag.x < 0 ? 1 : -1);else await animateHost(0);
      } else if (mode === 'vertical' && !pinched && Math.abs(drag.y) > 100) await close();else if (moved) await animateHost(0);else if (!pinched) {
        if (tapTime && performance.now() - tapTime < 300) {
          clearTimeout(tapTimer);
          tapTime = 0;
          if (active.video) seekTap(e.clientX);else {
            zoom = zoom === 1 ? 2.5 : 1;
            pan = {
              x: 0,
              y: 0
            };
            layoutPhoto();
            wake();
          }
        } else {
          tapTime = performance.now();
          tapTimer = setTimeout(() => {
            tapTime = 0;
            toggleChrome();
          }, 300);
        }
      }
      applyHistory();
    };
    stage.onpointercancel = () => {
      touching = false;
      points.clear();
      clearTimeout(tapTimer);
      tapTime = 0;
      applyHistory();
      host.style.opacity = '';
      host.style.transform = 'translate(0px,0px)';
    };
    stage.onwheel = e => {
      if (active.video) return;
      e.preventDefault();
      zoom = Math.max(1, Math.min(5, zoom + (e.deltaY > 0 ? -.2 : .2)));
      layoutPhoto();
    };
  }
  async function close() {
    if (closing || (!d.open && !miniature)) return;
    if (miniature) { cleanup(); return; }
    const epoch = session;
    closing = true;
    galleryHistory?.controller.abort();
    stopCast();
    window.SferaAndroid?.videoFullscreenRelease?.();
    if (document.pictureInPictureElement) await document.exitPictureInPicture().catch(() => {});
    pause();
    const item = current(),
      target = options.opener || $$('img[data-file],[data-open-video]').find(x => (x.dataset.file || x.dataset.openVideo) === item?.id),
      r = target?.getBoundingClientRect();
    if (r && r.width && r.top < innerHeight && r.bottom > 0 && !reduced()) {
      const sr = stage.getBoundingClientRect();
      await host.animate([{
        transform: host.style.transform || 'none',
        opacity: 1
      }, {
        transform: `translate(${r.x + r.width / 2 - (sr.x + sr.width / 2)}px,${r.y + r.height / 2 - (sr.y + sr.height / 2)}px) scale(${r.width / sr.width})`,
        opacity: .2
      }], {
        duration: 220,
        easing: 'ease-in'
      }).finished.catch(() => {});
    }
    if (session === epoch) {
      d.close();
      cleanup();
    }
  }
  function cleanup() {
    if (!active && !pages.size && !miniature) return;
    session++;
    touching = false;
    pendingHistory = null;
    galleryHistory?.controller.abort();
    galleryHistory = null;
    clearTimeout(hideTimer);
    clearTimeout(tapTimer);
    clearTimeout(seekTimer);
    stopCast();
    window.SferaAndroid?.videoFullscreenRelease?.();
    downloadJob?.controller.abort();
    downloadJob = null;
    scrubbing = false;
    closeLibrary();
    tapTime = 0;
    resize?.disconnect();
    for (const p of pages.values()) release(p);
    pages.clear();
    active = null;
    miniature = false;
    miniPlay = null;
    d.classList.remove('mv-mini');
    syncNativeMedia();
    items = [];
    d.replaceChildren();
    closing = false;
    transitioning = false;
    opener?.focus({
      preventScroll: true
    });
    const callback = options.onClose;
    options = {};
    callback?.();
  }
  d.onclose = () => {
    if (!d.open && !miniature) cleanup();
  };
  d.oncancel = e => {
    e.preventDefault();
    if (d.querySelector('.mv-menu')) { d.querySelector('.mv-menu').remove(); wake(); }
    else if (d.querySelector('.mv-library')) { closeLibrary(); wake(); }
    else void close();
  };
  d.onclick = e => {
    if (!e.target.closest('.mv-menu,[data-media-menu],.mv-settings-button')) { d.querySelector('.mv-menu')?.remove(); header?.querySelector('.mv-settings-button')?.setAttribute('aria-expanded', 'false'); }
  };
  d.onkeydown = e => {
    if (e.target.matches('input,select')) return;
    if (e.target.closest('button')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (active?.video) {
        setTime((castState?.connected ? castState.position || 0 : active.media.currentTime) - 10);
        wake();
      } else void move(-1);
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (active?.video) {
        setTime((castState?.connected ? castState.position || 0 : active.media.currentTime) + 10);
        wake();
      } else void move(1);
    }
    if (e.key === ' ' && active?.video) {
      e.preventDefault();
      void toggleVideo().catch(wake);
    }
    if (e.key.toLowerCase() === 'f' && active?.video) { e.preventDefault(); void fullscreen().catch(wake); }
    if (e.key.toLowerCase() === 'm' && active?.video) { e.preventDefault(); controls.querySelector('[data-sound]')?.click(); }
  };
  async function loadGalleryHistory(direction = 'initial') {
    const source = galleryHistory;
    if (!historyIsCurrent(source)) return;
    if (source.request) return source.request;
    applyHistory();
    if (pendingHistory) return;
    const initial = !source.ready;
    if (!initial && !canLoadHistory(direction)) return;
    const query = new URLSearchParams({ limit: String(initial ? historySize / 2 : historySize) });
    if (initial) query.set('around', String(source.anchor));
    else query.set(direction === 'older' ? 'before' : 'after', String(source[direction]));
    const controller = new AbortController();
    const abort = () => controller.abort();
    source.controller.signal.addEventListener('abort', abort, { once: true });
    const timeout = setTimeout(abort, 15000);
    source.failed = null;
    source.request = (async () => {
      try {
        const result = await api('/chats/' + encodeURIComponent(source.chat) + '/media-index?' + query, { signal: controller.signal });
        if (!historyIsCurrent(source)) return;
        if (!Array.isArray(result.messages)) throw Error('Invalid media history');
        if (initial && !Object.hasOwn(result, 'older')) {
          // Older servers ignore the window query. Their latest page could be
          // far from our anchor, so only page backwards from known messages.
          source.older = Math.min(source.anchor, ...source.initialItems.map(sequence).filter(validCursor));
          source.newer = null;
          pendingHistory = { source, records: [], base: source.initialItems };
        } else if (initial) {
          source.older = validCursor(result.older) ? result.older : null;
          source.newer = validCursor(result.newer) ? result.newer : null;
          pendingHistory = { source, records: result.messages, base: source.initialItems.filter(item => item.p2p) };
        } else {
          const next = result.next;
          const advances = direction === 'older' ? next < source.older : next > source.newer;
          source[direction] = validCursor(next) && advances ? next : null;
          pendingHistory = { source, records: result.messages };
        }
        source.ready = true;
        applyHistory();
      } catch (error) {
        if (!historyIsCurrent(source)) return;
        source.failed = initial ? 'initial' : direction;
        if (initial) {
          pendingHistory = { source, records: [], base: source.initialItems };
          applyHistory();
        }
        if (error.name !== 'AbortError' && error.status !== 404) console.warn('TAMOS media history:', error.name);
      } finally {
        clearTimeout(timeout);
        source.controller.signal.removeEventListener('abort', abort);
        source.request = null;
        if (historyIsCurrent(source)) updateLibraryPaging();
      }
    })();
    updateLibraryPaging();
    return source.request;
  }
  function startGalleryAfterMedia() {
    const source = galleryHistory;
    if (!source) return;
    const { media, video } = active;
    const ready = () => {
      if (historyIsCurrent(source) && !source.ready && !source.failed) void loadGalleryHistory();
    };
    if (video ? media.readyState >= 2 : media.complete && media.naturalWidth > 0) ready();
    else media.addEventListener(video ? 'loadeddata' : 'load', ready, { once: true, signal: source.controller.signal });
  }
  window.sferaMediaPip = (value, videoWindow) => {
    document.body.classList.toggle('media-pip', !!(value && videoWindow));
    return !!(value && videoWindow && (d.open || miniature) && active?.video && !state.call);
  };
  window.sferaViewer = {
    access,
    prepare,
    pictureSample() {
      if (!document.body.classList.contains('media-pip') || !active?.video) return null;
      const video = active.media;
      return { playing: !video.paused && !video.ended, positionMs: Math.round(video.currentTime * 1000),
        frames: video.getVideoPlaybackQuality?.().totalVideoFrames ?? null };
    },
    async open(list, id, opts = {}) {
      if (d.open || miniature) {
        if (d.open) d.close();
        cleanup();
      }
      options = opts;
      items = list.filter(Boolean).map(entry).filter(x => !x.sticker && x.presentation !== 'document' && /^(image|video)\//.test(x.mime));
      index = items.findIndex(x => x.id === id);
      if (index < 0) return;
      const selected = current();
      if (opts.chatHistory && !opts.local && !opts.profile && !selected.p2p && validCursor(sequence(selected)) &&
          selected.message.chat_id === state.active && !selected.message.scheduled &&
          state.user?.id && !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic) {
        galleryHistory = {
          owner: state.user.id, chat: state.active, authEpoch: state.authEpoch,
          anchor: sequence(selected), initialItems: items, controller: new AbortController(),
          older: null, newer: null, ready: false
        };
        items = [selected];
        index = 0;
      }
      session++;
      d.classList.toggle('mv-profile', !!opts.profile);
      opener = opts.opener || document.activeElement;
      originRect = ($$('img[data-file],[data-open-video]').find(x => (x.dataset.file || x.dataset.openVideo) === id) || opener)?.getBoundingClientRect();
      autoPlay = !opts.local && isVideo(current());
      sferaPlayback.pauseAll();
      header = C.el('header', 'mv-header');
      counter = C.el('div', 'mv-counter');
      stage = C.el('div', 'mv-stage');
      host = C.el('div', 'mv-pages');
      stage.append(host);
      footer = C.el('footer', 'mv-footer');
      strip = C.el('div', 'mv-filmstrip');
      caption = C.el('div', 'mv-caption');
      actions = C.el('div', 'mv-actions');
      footer.append(caption, strip, actions);
      if (opts.profile) {
        const actions = C.el('div', 'mv-profile-actions');
        actions.append(button(__sferaText("\u041F\u043E\u0434\u0435\u043B\u0438\u0442\u044C\u0441\u044F \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0435\u0439"), 'share', () => share(current())), button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u044E"), 'download', () => save(current())));
        footer.append(actions);
      }
      d.append(header, counter, stage, footer);
      d.showModal();
      mount();
      gestures();
      resize = new ResizeObserver(() => { layoutPhoto(); layoutVideoButton(); });
      resize.observe(stage);
      if (originRect?.width && (!opts.local || opts.profile) && !reduced()) {
        const r = stage.getBoundingClientRect();
        host.animate([{
          transform: `translate(${originRect.x + originRect.width / 2 - r.x - r.width / 2}px,${originRect.y + originRect.height / 2 - r.y - r.height / 2}px) scale(${originRect.width / r.width})`,
          opacity: .4
        }, {
          transform: 'translate(0,0) scale(1)',
          opacity: 1
        }], {
          duration: 220,
          easing: 'ease-out'
        });
      }
      startGalleryAfterMedia();
    },
    control(action) {
      if (action === 'play' && active?.video) void toggleVideo().catch(wake);
      if (action === 'pause-local') pause();
      if (action === 'close') void close();
    },
    castEvent(event) {
      if (!castState || event.request !== castState.request || active !== castState.page) return;
      if (event.error) { toast(__sferaError(event.error)); stopCast(); return; }
      if (event.state === 'connected') {
        castState.connected = true;
        castState.position = event.position || 0;
        castState.paused = !!event.paused;
        active.media.pause(); active.media.muted = true;
      } else if (event.state === 'ended') {
        const position = event.position;
        stopCast();
        if (Number.isFinite(position)) setTime(position);
      }
      updateVideo();
    }
  };
  document.addEventListener('click', e => {
    const target = e.target.closest('#message-list img[data-file],#message-list [data-open-video]');
    if (!target || target.closest('.sticker-message')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    void sferaViewer.open(state.messages, target.dataset.file || target.dataset.openVideo, { chatHistory: true });
  }, true);
  const baseAttachment = attachmentHtml;
  attachmentHtml = a => a && !a.sticker && a.presentation !== 'document' && a.mime?.startsWith('video/') ? __sferaText("<button class=\"media-video-card\" data-open-video=\"{p0}\" aria-label=\"\u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u0432\u0438\u0434\u0435\u043E\"><img data-video-poster=\"{p1}\" alt=\"\u0412\u0438\u0434\u0435\u043E\"><span class=\"media-video-play\">{p2}</span><span class=\"media-video-duration\">{p3}</span></button>", esc(a.id), esc(a.id), icon('play'), fmt(a.duration)) : baseAttachment(a);
  const observed = new WeakSet(),
    observer = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        observer.unobserve(e.target);
        const el = e.target;
        prepare(el.dataset.videoPoster, 'preview').then(async info => {
          if (el.isConnected && info.preview) el.src = await access(el.dataset.videoPoster, 'preview');
          if (info.duration && el.isConnected) el.parentElement.querySelector('.media-video-duration').textContent = fmt(info.duration);
        }).catch(() => el.alt = __sferaText("\u0412\u0438\u0434\u0435\u043E"));
      }
    }, {
      rootMargin: '100px'
    });
  const baseRender = renderMessages;
  renderMessages = function (...args) {
    const result = baseRender(...args);
    for (const el of $$('[data-video-poster]')) if (!observed.has(el)) {
      observed.add(el);
      observer.observe(el);
    }
    return result;
  };
  const baseLoad = loadMessages;
  loadMessages = async function (...args) {
    const result = await baseLoad(...args),
      uid = state.user?.id,
      cid = state.active;
    let changed = false;
    for (const m of state.messages.filter(m => m.attachment && !m.attachment.kind && m.attachment.presentation !== 'document')) try {
      const info = await api('/files/' + m.attachment.id + '/info');
      if (uid !== state.user?.id || cid !== state.active) return result;
      if (info.kind) {
        Object.assign(m.attachment, {
          mime: info.mime,
          kind: m.attachment.sticker ? 'sticker' : m.attachment.voice ? 'voice' : info.kind,
          width: info.width,
          height: info.height,
          duration: info.duration || m.attachment.duration
        });
        changed = true;
      }
    } catch {}
    if (changed) renderMessages();
    return result;
  };
  const baseAuth = showAuth;
  showAuth = function (...args) {
    d.close();
    cleanup();
    tickets.clear();
    preparing.clear();
    positions.clear();
    return baseAuth(...args);
  };
})();
