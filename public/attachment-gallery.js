// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    originalAttach = $('#attach').onclick;
  const sections = [['recent', __sferaText("\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435")], ['camera', __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430")], ['photos', __sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438")], ['videos', __sferaText("\u0412\u0438\u0434\u0435\u043E")], ['screenshots', __sferaText("\u0421\u043A\u0440\u0438\u043D\u0448\u043E\u0442\u044B")], ['downloads', __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0438")], ['favorites', __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435")], ['albums', __sferaText("\u0412\u0441\u0435 \u0430\u043B\u044C\u0431\u043E\u043C\u044B")]];
  let dialog,
    viewport,
    grid,
    items = [],
    catalog = new Map(),
    selected = new Map(),
    favorites = new Set(),
    albums = [],
    urls = [],
    owner,
    chat,
    generation = 0,
    requestId = 0,
    album = 'recent',
    filter = 'all',
    next = 0,
    loading = false,
    resize,
    frame,
    tiles = new Map();
  const act = (label, ic, fn, cls = 'gallery-action') => {
    const b = C.button(label, fn, cls);
    b.append(C.glyph(ic), C.el('span', null, label));
    return b;
  };
  const fmt = s => Math.floor((s || 0) / 60) + ':' + String(Math.floor((s || 0) % 60)).padStart(2, '0');
  const own = () => dialog?.open && state.user?.id === owner && state.active === chat;
  function oldAction(label) {
    dialog?.close();
    originalAttach();
    $$('.ux-menu-item').find(b => b.textContent.trim() === label)?.click();
  }
  function toggle(item) {
    if (selected.has(item.id)) selected.delete(item.id);else {
      if (selected.size >= 10) throw Error('До 10 вложений за один раз');
      selected.set(item.id, item);
    }
    update();
  }
  function update() {
    if (!dialog?.open) return;
    const ids = [...selected.keys()];
    for (const [id, b] of tiles) {
      const n = ids.indexOf(id);
      b.dataset.selected = String(n >= 0);
      b.querySelector('.gallery-choose').setAttribute('aria-pressed', String(n >= 0));
      const check = b.querySelector('.gallery-check');
      check.textContent = n >= 0 ? n + 1 : '';
      check.setAttribute('aria-label', n >= 0 ? __sferaText("\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438: ") + (n + 1) : __sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C"));
    }
    const send = dialog.querySelector('.gallery-send');
    send.textContent = selected.size ? __sferaText("\u0414\u0430\u043B\u0435\u0435 \xB7 ") + selected.size : __sferaText("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u043E\u0442\u043E \u0438\u043B\u0438 \u0432\u0438\u0434\u0435\u043E");
    send.disabled = !selected.size;
    dialog.querySelector('.gallery-selection-options').hidden = !selected.size;
  }
  function shown() {
    return items.filter(x => !(filter === 'photo' && !x.mime.startsWith('image/')) && !(filter === 'video' && !x.mime.startsWith('video/')) && (window.SferaAndroid?.galleryPage || album === 'recent' || album === 'albums' || album === 'photos' && x.mime.startsWith('image/') || album === 'videos' && x.mime.startsWith('video/') || album === 'favorites' && (favorites.has(x.id) || x.favorite) || x.albumId === album || album === 'screenshots' && /screenshot|скриншот/i.test(x.name) || album === 'camera' && /^(img|dsc|vid|pxl)/i.test(x.name) || album === 'downloads' && x.albumId === 'downloads'));
  }
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }
  function draw() {
    if (!own() || !viewport.clientWidth) return;
    const list = shown(),
      gap = 5,
      size = Math.floor((viewport.clientWidth - gap * 2) / 3),
      pitch = size + gap,
      total = Math.ceil(list.length / 3);
    grid.style.height = Math.max(190, total * pitch - gap) + 'px';
    const start = Math.max(0, Math.floor(viewport.scrollTop / pitch) - 2) * 3,
      end = Math.min(list.length, (Math.ceil((viewport.scrollTop + viewport.clientHeight) / pitch) + 2) * 3),
      visible = new Set();
    for (let i = start; i < end; i++) {
      const item = list[i];
      visible.add(item.id);
      let b = tiles.get(item.id);
      if (!b) {
        b = C.el('div', 'gallery-tile');
        const choose = C.button(item.name, () => toggle(item), 'gallery-choose');
        b.dataset.mediaId = item.id;
        const image = C.el('img');
        image.alt = item.name;
        image.draggable = false;
        image.decoding = 'async';
        image.src = item.thumb || item.src;
        const check = C.el('span', 'gallery-check'),
          duration = C.el('small', 'gallery-duration', (item.mime.startsWith('video/') ? '▶ ' : '') + fmt(item.duration));
        duration.hidden = !item.mime.startsWith('video/');
        const preview = act(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439"), 'fullscreen', () => {}, 'gallery-preview');
        preview.onclick = guard(e => {
          e.stopPropagation();
          return openPreview(item);
        });
        choose.append(image, check, duration);
        b.append(choose, preview);
        b.oncontextmenu = guard(e => {
          e.preventDefault();
          return openPreview(item);
        });
        tiles.set(item.id, b);
        grid.append(b);
      }
      Object.assign(b.style, {
        width: size + 'px',
        height: size + 'px',
        left: i % 3 * pitch + 'px',
        top: Math.floor(i / 3) * pitch + 'px'
      });
    }
    for (const [id, b] of tiles) if (!visible.has(id)) {
      b.remove();
      tiles.delete(id);
    }
    grid.querySelector('.gallery-empty')?.remove();
    if (!list.length) grid.append(C.el('p', 'gallery-empty', loading ? __sferaText("\u0427\u0438\u0442\u0430\u0435\u043C \u0430\u043B\u044C\u0431\u043E\u043C\u2026") : __sferaText("\u0412 \u044D\u0442\u043E\u043C \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \u043D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0445 \u0444\u0430\u0439\u043B\u043E\u0432. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0440\u0443\u0433\u043E\u0439 \u0430\u043B\u044C\u0431\u043E\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0433\u0430\u043B\u0435\u0440\u0435\u044E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430.")));
    update();
    if (next && !loading && viewport.scrollTop + viewport.clientHeight >= grid.offsetHeight - pitch * 3) loadPage(false);
  }
  async function openPreview(item) {
    const at = viewport.scrollTop;
    await sferaViewer.open(shown(), item.id, {
      local: true,
      selection: toggle,
      isSelected: id => selected.has(id),
      favorite: async x => {
        favorites.has(x.id) ? favorites.delete(x.id) : favorites.add(x.id);
        await localStore.put(owner + ':gallery-favorites', [...favorites]);
      },
      isFavorite: id => favorites.has(id),
      onClose: () => {
        viewport.scrollTop = at;
        schedule();
      }
    });
  }
  async function thumbnail(file, src) {
    let bitmap, video;
    try {
      if (file.type.startsWith('image/')) bitmap = await createImageBitmap(file);else {
        video = document.createElement('video');
        video.muted = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.src = src;
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('Не удалось прочитать видео')), 10000);
          video.onloadeddata = () => {
            clearTimeout(timer);
            resolve();
          };
          video.onerror = () => {
            clearTimeout(timer);
            reject(Error('Не удалось прочитать видео'));
          };
        });
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('Не удалось получить кадр')), 5000);
          video.onseeked = () => {
            clearTimeout(timer);
            resolve();
          };
          video.currentTime = Math.min(.1, video.duration / 2);
        });
        bitmap = video;
      }
      const width = bitmap.width || bitmap.videoWidth,
        height = bitmap.height || bitmap.videoHeight,
        c = document.createElement('canvas');
      c.width = 320;
      c.height = 320;
      const x = c.getContext('2d'),
        scale = Math.max(320 / width, 320 / height);
      x.drawImage(bitmap, (320 - width * scale) / 2, (320 - height * scale) / 2, width * scale, height * scale);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)),
        thumb = URL.createObjectURL(blob);
      urls.push(thumb);
      return {
        thumb,
        width,
        height,
        duration: video?.duration || 0
      };
    } finally {
      bitmap?.close?.();
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    }
  }
  async function addFiles(files) {
    const gen = generation;
    for (const file of files) {
      if (!/^(image|video)\//.test(file.type)) continue;
      if (file.size > 256 * 1024 * 1024) throw Error('Файл: до 256 МБ');
      const id = crypto.randomUUID(),
        src = URL.createObjectURL(file);
      urls.push(src);
      let preview = {};
      try {
        preview = await thumbnail(file, src);
      } catch {}
      if (gen !== generation) return;
      const item = {
        id,
        file,
        src,
        name: file.name,
        mime: file.type,
        albumId: 'downloads',
        ...preview
      };
      items.unshift(item);
      catalog.set(id, item);
      if (selected.size < 10) selected.set(id, item);
    }
    schedule();
    if (!window.SferaAndroid && !window.sferaNetwork?.strict()) await localStore.put(owner + ':recent-device-media', items.filter(x => x.file && x.file.size <= 12 * 1024 * 1024).slice(0, 12).map(({
      file,
      name,
      mime,
      id,
      albumId
    }) => ({
      file,
      name,
      mime,
      id,
      albumId
    })));
  }
  function loadPage(reset = true) {
    if (!own()) return;
    if (reset) {
      requestId++;
      items = [];
      next = 0;
      viewport.scrollTop = 0;
      for (const b of tiles.values()) b.remove();
      tiles.clear();
    }
    if (window.SferaAndroid?.galleryPage) {
      loading = true;
      SferaAndroid.galleryPage(JSON.stringify({
        request: requestId,
        session: generation,
        album: album === 'albums' ? 'recent' : album,
        filter,
        before: reset ? 0 : next,
        favorites: [...favorites]
      }));
    } else if (window.SferaAndroid?.gallery && reset) {
      loading = true;
      SferaAndroid.gallery();
    } else items = [...catalog.values()];
    schedule();
  }
  function albumMenu() {
    const old = dialog.querySelector('.gallery-albums');
    if (old) {
      old.remove();
      return;
    }
    const menu = C.el('div', 'gallery-albums');
    menu.setAttribute('role', 'menu');
    for (const [id, name] of [...sections, ...albums.map(a => [a.id, a.name + ' · ' + a.count])]) {
      const b = C.button(name, () => {
        album = id;
        dialog.querySelector('.gallery-album-title').textContent = name + ' ⌄';
        menu.remove();
        loadPage();
      }, 'gallery-album');
      b.textContent = name;
      b.role = 'menuitem';
      b.setAttribute('aria-current', String(album === id));
      menu.append(b);
    }
    dialog.append(menu);
    menu.querySelector('button')?.focus();
  }
  async function open() {
    if (!state.active) throw Error('Выберите чат');
    generation++;
    requestId++;
    owner = state.user.id;
    chat = state.active;
    selected = new Map();
    catalog = new Map();
    items = [];
    albums = [];
    album = 'recent';
    filter = 'all';
    next = 0;
    loading = false;
    tiles = new Map();
    favorites = new Set((await localStore.get(owner + ':gallery-favorites')) || []);
    sferaUX.closeMenu();
    sferaComposer.closePicker(false);
    window.SferaAndroid?.keyboard?.(false);
    dialog = C.el('dialog', 'attachment-gallery');
    dialog.setAttribute('aria-label', __sferaText("\u0424\u043E\u0442\u043E \u0438 \u0432\u0438\u0434\u0435\u043E"));
    const handle = C.el('div', 'gallery-handle'),
      header = C.el('header', 'gallery-header'),
      title = C.button(__sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0430\u043B\u044C\u0431\u043E\u043C"), albumMenu, 'gallery-album-title');
    title.textContent = __sferaText("\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435 \u2304");
    header.append(title, act(__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), 'camera', () => {
      dialog.close();
      sferaShares.camera();
    }, 'icon-button'), act(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C"), 'close', () => dialog.close(), 'icon-button'));
    const filters = C.el('nav', 'gallery-filters');
    for (const [value, label] of [['all', __sferaText("\u0412\u0441\u0435")], ['photo', __sferaText("\u0424\u043E\u0442\u043E")], ['video', __sferaText("\u0412\u0438\u0434\u0435\u043E")]]) {
      const b = C.button(label, () => {
        filter = value;
        for (const x of filters.children) x.setAttribute('aria-pressed', String(x === b));
        loadPage();
      }, 'gallery-filter');
      b.textContent = label;
      b.setAttribute('aria-pressed', String(value === filter));
      filters.append(b);
    }
    viewport = C.el('div', 'gallery-scroll');
    grid = C.el('div', 'gallery-grid');
    viewport.append(grid);
    viewport.onscroll = schedule;
    const input = C.el('input', 'gallery-files');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*,video/*';
    input.hidden = true;
    input.onchange = guard(() => addFiles([...input.files]));
    const tabs = C.el('nav', 'gallery-tabs');
    for (const [label, ic, fn] of [[__sferaText("\u0413\u0430\u043B\u0435\u0440\u0435\u044F"), 'image', () => input.click()], [__sferaText("\u0424\u0430\u0439\u043B"), 'file', () => {
      dialog.close();
      sferaMediaFlow.picker('document');
    }], [__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), 'camera', () => {
      dialog.close();
      sferaShares.camera();
    }], [__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430"), 'volume', () => {
      dialog.close();
      sferaMediaFlow.picker('music');
    }], [__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442"), 'user', () => oldAction(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442"))], [__sferaText("\u041C\u0435\u0441\u0442\u043E"), 'location', () => oldAction(__sferaText("\u0413\u0435\u043E\u043F\u043E\u0437\u0438\u0446\u0438\u044F"))], [__sferaText("\u041E\u043F\u0440\u043E\u0441"), 'poll', () => oldAction(__sferaText("\u041E\u043F\u0440\u043E\u0441"))]]) tabs.append(act(label, ic, fn));
    const options = C.el('p', 'gallery-selection-options ui-group-hint', __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0438 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u044C \u043D\u0430 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u044D\u043A\u0440\u0430\u043D\u0435."));
    const send = C.button(__sferaText("\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C \u0441 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u043C\u0438 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F\u043C\u0438"), async () => {
      if (!own()) throw Error('Переписка изменилась');
      const chosen = [...selected.values()],
        gen = generation,
        files = [];
      for (const item of chosen) {
        let file = item.file;
        if (!file) {
          const r = await fetch(item.src);
          if (!r.ok) throw Error('Нет доступа к выбранному файлу');
          file = new File([await r.blob()], item.name, {
            type: item.mime
          });
        }
        if (gen !== generation || !own()) return;
        if (file.size > 256 * 1024 * 1024) throw Error('Файл: до 256 МБ');
        files.push(file);
      }
      dialog.close();
      await sferaMediaFlow.select(files, 'media', {
        metadata: chosen
      });
    }, 'primary gallery-send');
    dialog.append(handle, header, filters, viewport, input, options, tabs, send);
    document.body.append(dialog);
    const current = dialog;
    current.onclose = () => {
      generation++;
      resize?.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      urls.forEach(URL.revokeObjectURL);
      urls = [];
      current.remove();
    };
    current.oncancel = e => {
      if (current.querySelector('.gallery-albums')) {
        e.preventDefault();
        current.querySelector('.gallery-albums').remove();
      }
    };
    let drag;
    handle.onpointerdown = e => {
      drag = e.clientY;
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointerup = e => {
      if (drag - e.clientY > 25) current.classList.add('gallery-full');else if (e.clientY - drag > 25) current.classList.remove('gallery-full');
      drag = null;
    };
    current.showModal();
    resize = new ResizeObserver(schedule);
    resize.observe(viewport);
    if (window.SferaAndroid) loadPage();else {
      const gen = generation;
      loading = true;
      schedule();
      const recent = (await localStore.get(owner + ':recent-device-media')) || [];
      for (const item of recent) {
        if (gen !== generation) return;
        const src = URL.createObjectURL(item.file);
        urls.push(src);
        let preview = {};
        try {
          preview = await thumbnail(item.file, src);
        } catch {}
        catalog.set(item.id, {
          ...item,
          src,
          ...preview
        });
      }
      if (gen !== generation) return;
      loading = false;
      items = [...catalog.values()];
      schedule();
    }
  }
  window.sferaGalleryLoaded = data => {
    if (!own() || data.request !== undefined && data.request !== requestId) return;
    loading = false;
    for (const item of data.items || []) {
      catalog.set(item.id, item);
      if (!items.some(x => x.id === item.id)) items.push(item);
    }
    if (data.albums?.length) albums = data.albums;
    next = data.next || 0;
    schedule();
    if (data.error) toast(data.error);
  };
  $('#attach').onclick = guard(() => innerWidth >= 900 ? originalAttach() : open());
  $('#record-button').oncontextmenu = e => {
    e.preventDefault();
    originalAttach();
    for (const b of $$('.ux-menu-item')) if (b.textContent.trim() !== __sferaText("\u0412\u0438\u0434\u0435\u043E\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435")) b.remove();
  };
  const baseAuth = showAuth;
  showAuth = function (...args) {
    dialog?.close();
    return baseAuth(...args);
  };
  window.sferaGallery = {
    open
  };
})();
