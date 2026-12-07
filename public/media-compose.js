// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
// JavaScript, public/media-compose.js, shared attachment review for file picker, camera and gallery.
'use strict';

(() => {
  const C = UIComponents;
  Object.assign(paths, {
    composePlay: 'm9 5 11 7-11 7Z',
    composePause: 'M8 5v14 M16 5v14',
    composeSend: 'm22 2-7 20-4-9L2 9Z M11 13 22 2'
  });
  const time = s => {
    s = Math.max(0, Math.floor(Number(s) || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const kind = file => file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name) ? 'video' : file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|heic)$/i.test(file.name) ? 'image' : file.type.startsWith('audio/') ? 'audio' : 'file';
  let current = null;
  function action(label, glyph, run, cls = 'mc-icon') {
    const b = C.button(label, run, cls);
    b.title = label;
    b.append(C.glyph(glyph));
    return b;
  }
  function destroy(view) {
    if (current !== view) return;
    current = null;
    view.generation++;
    view.cleanupMedia?.();
    view.resizeOff?.();
    view.dialog.close();
    view.dialog.remove();
    for (const value of view.urls.values()) URL.revokeObjectURL(value);
    view.urls.clear();
    if (view.opener?.isConnected) view.opener.focus({
      preventScroll: true
    });
  }
  function close({
    force = false
  } = {}) {
    if (!current) return true;
    if (current.busy && !force) {
      current.status.textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u043C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u044C\u2026");
      return false;
    }
    destroy(current);
    return true;
  }
  function objectURL(view, item) {
    if (!view.urls.has(item.id)) view.urls.set(item.id, URL.createObjectURL(item.file));
    return view.urls.get(item.id);
  }
  function selected(view) {
    return view.items.find(x => x.id === view.active) || view.items[0];
  }
  function sameOwner(view) {
    return current === view && state.user?.id === view.user && state.active === view.chat;
  }
  function nameOf(view) {
    const item = selected(view),
      n = view.items.length;
    return n > 1 ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C ") + n + ' ' + (n < 5 ? __sferaText("\u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F") : __sferaText("\u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0439")) : item?.presentation === 'document' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B") : kind(item.file) === 'video' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u0438\u0434\u0435\u043E") : kind(item.file) === 'image' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0444\u043E\u0442\u043E") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B");
  }
  function update(view) {
    if (current !== view || !view.items.length) return;
    const item = selected(view),
      index = view.items.indexOf(item),
      visual = ['video', 'image'].includes(kind(item.file));
    view.heading.textContent = nameOf(view);
    view.editButton.hidden = !visual;
    view.restoreButton.hidden = !item.originalFile;
    view.subtitle.textContent = (state.chats.find(c => c.id === view.chat)?.title || __sferaText("\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430")) + (view.items.length > 1 ? ' · ' + (index + 1) + __sferaText(" \u0438\u0437 ") + view.items.length : '');
    view.filename.textContent = item.file.name;
    view.filename.title = item.file.name;
    view.details.textContent = [bytes(item.file.size), item.width && item.height ? item.width + ' × ' + item.height : null, item.duration ? time(item.duration) : null, item.edit ? __sferaText("\u0418\u0437\u043C\u0435\u043D\u0451\u043D\u043D\u0430\u044F \u043A\u043E\u043F\u0438\u044F") : item.presentation === 'document' ? __sferaText("\u041A\u0430\u043A \u0444\u0430\u0439\u043B \xB7 \u043E\u0440\u0438\u0433\u0438\u043D\u0430\u043B") : __sferaText("\u041E\u0440\u0438\u0433\u0438\u043D\u0430\u043B")].filter(Boolean).join(' · ');
    view.fileMode.hidden = !visual;
    view.fileMode.setAttribute('aria-label', item.presentation === 'document' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043A\u0430\u043A \u043C\u0435\u0434\u0438\u0430") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043A\u0430\u043A \u0444\u0430\u0439\u043B"));
    view.fileMode.title = item.presentation === 'document' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043A\u0430\u043A \u043C\u0435\u0434\u0438\u0430") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043A\u0430\u043A \u0444\u0430\u0439\u043B");
    view.fileMode.setAttribute('aria-pressed', String(item.presentation === 'document'));
    view.fileMode.querySelector('span:last-child').textContent = item.presentation === 'document' ? __sferaText("\u041A\u0430\u043A \u0444\u0430\u0439\u043B") : __sferaText("\u041A\u0430\u043A \u043C\u0435\u0434\u0438\u0430");
    view.compressLabel.hidden = !(item.presentation === 'media' && ['image/jpeg', 'image/png', 'image/webp'].includes(item.file.type));
    view.albumLabel.hidden = view.items.length < 2;
    view.previous.disabled = view.busy || index === 0;
    view.next.disabled = view.busy || index === view.items.length - 1;
    view.order.hidden = view.items.length < 2;
    view.strip.hidden = view.items.length < 2;
    view.send.title = __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C ") + view.items.length + __sferaText(" \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F");
    view.send.setAttribute('aria-label', view.items.length === 1 ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C ") + view.items.length + __sferaText(" \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F"));
    for (const node of view.dialog.querySelectorAll('button,input,textarea')) if (node !== view.previous && node !== view.next) node.disabled = view.busy || node.classList.contains('mc-seek') && Number(node.max) <= 0;
  }
  function drawStrip(view) {
    view.strip.replaceChildren();
    for (const [i, item] of view.items.entries()) {
      const b = C.button(__sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435 ") + (i + 1) + ': ' + item.file.name, () => activate(view, item.id), 'mc-thumb');
      b.dataset.itemId = item.id;
      b.setAttribute('aria-pressed', String(item.id === view.active));
      b.draggable = true;
      if (kind(item.file) === 'image') {
        const img = C.el('img');
        img.alt = '';
        img.src = objectURL(view, item);
        img.draggable = false;
        b.append(img);
      } else if (item.poster) {
        const img = C.el('img');
        img.alt = '';
        img.src = item.poster;
        img.draggable = false;
        b.append(img);
      } else b.append(C.glyph(kind(item.file) === 'video' ? 'video' : 'file'));
      b.append(C.el('span', 'mc-thumb-number', i + 1));
      b.ondragstart = e => {
        if (view.busy) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('application/x-sfera-attachment', item.id);
        e.dataTransfer.effectAllowed = 'move';
      };
      b.ondragover = e => {
        if ([...e.dataTransfer.types].includes('application/x-sfera-attachment')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }
      };
      b.ondrop = e => {
        e.preventDefault();
        const from = view.items.findIndex(x => x.id === e.dataTransfer.getData('application/x-sfera-attachment'));
        if (view.busy || from < 0 || from === i) return;
        view.items.splice(i, 0, view.items.splice(from, 1)[0]);
        drawStrip(view);
        update(view);
      };
      view.strip.append(b);
    }
    update(view);
  }
  function reorder(view, delta) {
    const at = view.items.findIndex(x => x.id === view.active),
      to = at + delta;
    if (view.busy || to < 0 || to >= view.items.length) return;
    [view.items[at], view.items[to]] = [view.items[to], view.items[at]];
    drawStrip(view);
    view.strip.querySelector('[data-item-id="' + view.active + '"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest'
    });
  }
  function remove(view) {
    if (view.busy) return;
    const item = selected(view),
      at = view.items.indexOf(item);
    view.items.splice(at, 1);
    if (view.urls.has(item.id)) {
      URL.revokeObjectURL(view.urls.get(item.id));
      view.urls.delete(item.id);
    }
    if (!view.items.length) {
      close();
      return;
    }
    view.active = view.items[Math.min(at, view.items.length - 1)].id;
    activate(view, view.active);
  }
  function activate(view, id) {
    if (current !== view || view.busy) return;
    view.cleanupMedia?.();
    view.cleanupMedia = null;
    view.active = id;
    const item = selected(view),
      type = kind(item.file),
      generation = ++view.generation;
    view.stage.replaceChildren();
    view.player.replaceChildren();
    view.player.hidden = true;
    view.stage.dataset.kind = type;
    if (type === 'file') {
      const info = C.el('div', 'mc-document');
      info.append(C.glyph('file'), C.el('strong', null, item.file.name), C.el('span', null, bytes(item.file.size)));
      view.stage.append(info);
    } else if (type === 'image') {
      const img = C.el('img', 'mc-image');
      img.alt = item.file.name;
      img.src = objectURL(view, item);
      img.onload = () => {
        if (current !== view || generation !== view.generation) return;
        item.width = img.naturalWidth;
        item.height = img.naturalHeight;
        update(view);
      };
      img.onerror = () => {
        if (current === view && generation === view.generation) view.status.textContent = __sferaText("\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0444\u043E\u0442\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u0418\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0444\u0430\u0439\u043B \u043C\u043E\u0436\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C.");
      };
      view.stage.append(img);
    } else {
      const video = type === 'video',
        node = C.el(video ? 'video' : 'audio', 'mc-media');
      node.preload = 'metadata';
      node.playsInline = true;
      node.controls = false;
      node.muted = !!item.previewMuted;
      const play = action(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438"), 'composePlay', toggle),
        range = C.el('input', 'mc-seek'),
        clock = C.el('output', 'mc-time', '0:00 / —'),
        sound = action(__sferaText("\u0417\u0432\u0443\u043A \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430"), 'volume', () => {
          node.muted = !node.muted;
          item.previewMuted = node.muted;
          sync();
        });
      range.type = 'range';
      range.min = '0';
      range.max = '0';
      range.step = '.1';
      range.value = '0';
      range.disabled = true;
      range.setAttribute('aria-label', __sferaText("\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430"));
      range.setAttribute('aria-valuetext', '0:00');
      const center = action(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u0432\u0438\u0434\u0435\u043E"), 'composePlay', toggle, 'mc-center-play');
      async function toggle() {
        if (view.busy) return;
        if (node.paused) {
          try {
            await node.play();
          } catch {
            if (current === view && generation === view.generation) view.status.textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u044D\u0442\u043E\u0442 \u0444\u043E\u0440\u043C\u0430\u0442. \u041C\u043E\u0436\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0444\u0430\u0439\u043B.");
          }
        } else node.pause();
      }
      function sync() {
        if (current !== view || generation !== view.generation) return;
        const duration = Number.isFinite(node.duration) ? node.duration : 0;
        if (duration > 0) {
          range.max = String(duration);
          range.disabled = view.busy;
          item.duration = duration;
        }
        if (!view.seeking) range.value = String(node.currentTime || 0);
        item.position = node.currentTime || 0;
        clock.textContent = time(node.currentTime) + ' / ' + (duration ? time(duration) : '—');
        range.setAttribute('aria-valuetext', clock.textContent);
        play.replaceChildren(C.glyph(node.paused ? 'composePlay' : 'composePause'));
        play.setAttribute('aria-label', node.paused ? __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438") : __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C"));
        play.title = node.paused ? __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438") : __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C");
        center.hidden = !node.paused;
        sound.replaceChildren(C.glyph(node.muted ? 'muted' : 'volume'));
        sound.setAttribute('aria-pressed', String(!node.muted));
        sound.title = node.muted ? __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430") : __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430");
      }
      range.oninput = () => {
        if (!Number.isFinite(node.duration)) return;
        view.seeking = true;
        node.currentTime = Math.min(node.duration, Math.max(0, Number(range.value)));
        clock.textContent = time(node.currentTime) + ' / ' + time(node.duration);
      };
      range.onchange = range.onpointerup = range.onpointercancel = () => {
        view.seeking = false;
        sync();
      };
      node.onloadedmetadata = () => {
        if (current !== view || generation !== view.generation) return;
        item.width = node.videoWidth || item.width;
        item.height = node.videoHeight || item.height;
        if (item.position && Number.isFinite(node.duration)) node.currentTime = Math.min(item.position, node.duration);
        sync();
        update(view);
      };
      function capturePoster() {
        if (!video || item.coverChosen || current !== view || generation !== view.generation || node.readyState < 2) return;
        try {
          const canvas = document.createElement('canvas'),
            scale = 96 / Math.max(node.videoWidth, node.videoHeight);
          canvas.width = Math.max(1, Math.round(node.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(node.videoHeight * scale));
          canvas.getContext('2d').drawImage(node, 0, 0, canvas.width, canvas.height);
          item.poster = canvas.toDataURL('image/jpeg', .7);
          drawStrip(view);
        } catch {}
      }
      node.onloadeddata = () => {
        if (node.requestVideoFrameCallback) node.requestVideoFrameCallback(capturePoster);else capturePoster();
      };
      node.onseeked = capturePoster;
      node.ontimeupdate = node.onplay = node.onpause = node.onended = node.onvolumechange = sync;
      node.onerror = () => {
        if (current !== view || generation !== view.generation) return;
        view.status.textContent = __sferaText("\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u044D\u0442\u043E\u0433\u043E \u0444\u043E\u0440\u043C\u0430\u0442\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u043E\u0440\u0438\u0433\u0438\u043D\u0430\u043B\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430.");
      };
      if (video) {
        view.stage.append(node, center);
        node.onclick = toggle;
      } else {
        const info = C.el('div', 'mc-document');
        info.append(C.glyph('volume'), C.el('strong', null, item.file.name));
        view.stage.append(info, node);
      }
      view.player.append(play, range, clock, sound);
      view.player.hidden = false;
      node.src = objectURL(view, item);
      view.cleanupMedia = () => {
        item.position = node.currentTime || 0;
        node.pause();
        node.onloadedmetadata = node.onloadeddata = node.onseeked = node.ontimeupdate = node.onplay = node.onpause = node.onended = node.onvolumechange = node.onerror = null;
        node.removeAttribute('src');
        node.load();
        view.seeking = false;
      };
    }
    drawStrip(view);
    update(view);
  }
  async function send(view) {
    if (!sameOwner(view)) {
      view.status.textContent = __sferaText("\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430 \u0438\u043B\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0432 \u043D\u0443\u0436\u043D\u043E\u043C \u0447\u0430\u0442\u0435.");
      return;
    }
    if (view.busy) return;
    view.busy = true;
    view.dialog.setAttribute('aria-busy', 'true');
    view.status.textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u043C \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u044C\u2026");
    view.stage.querySelector('video,audio')?.pause();
    update(view);
    const accepted = new Set(),
      first = view.items[0]?.id;
    try {
      if (view.album.checked && view.items.length > 1) view.albumId ??= crypto.randomUUID();
      await view.onSend({
        items: [...view.items],
        caption: view.caption.value,
        album: view.album.checked,
        albumId: view.albumId,
        compress: view.compress.checked,
        user: view.user,
        chat: view.chat,
        accepted: id => accepted.add(id)
      });
      if (current !== view) return;
      destroy(view);
      toast(__sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u044C"));
    } catch (e) {
      if (current !== view) return;
      view.busy = false;
      view.dialog.removeAttribute('aria-busy');
      for (const id of accepted) {
        if (view.urls.has(id)) {
          URL.revokeObjectURL(view.urls.get(id));
          view.urls.delete(id);
        }
      }
      view.items = view.items.filter(x => !accepted.has(x.id));
      if (accepted.has(first)) view.caption.value = '';
      if (!view.items.length) {
        destroy(view);
        toast(__sferaError(e.message));
        return;
      }
      if (!view.items.some(x => x.id === view.active)) view.active = view.items[0].id;
      activate(view, view.active);
      view.status.textContent = __sferaError(e.message) || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443.");
      update(view);
    }
  }
  function open({
    files,
    presentation = 'media',
    user,
    chat,
    onSend,
    caption = '',
    album = true,
    compress = false,
    metadata = []
  }) {
    if (!files?.length) return;
    files = [...files];
    if (files.some(f => !(f instanceof Blob) || f.size > 256 * 1024 * 1024)) throw Error('Максимальный размер одного файла — 256 МБ');
    if (current && (current.user !== user || current.chat !== chat)) close({
      force: true
    });
    if (current?.busy) throw Error('Дождитесь сохранения предыдущих вложений');
    if ((current?.items.length || 0) + files.length > 10) throw Error('Можно выбрать до 10 вложений');
    let view = current;
    if (!view) {
      const dialog = C.el('dialog', 'media-compose');
      dialog.id = 'media-compose';
      dialog.setAttribute('aria-label', __sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0439"));
      const header = C.el('header', 'mc-header'),
        titles = C.el('div', 'mc-titles'),
        heading = C.el('h2'),
        subtitle = C.el('span', 'mc-subtitle'),
        body = C.el('div', 'mc-body'),
        stage = C.el('div', 'mc-stage'),
        player = C.el('div', 'mc-player'),
        info = C.el('div', 'mc-info'),
        filename = C.el('div', 'mc-filename'),
        details = C.el('div', 'mc-details'),
        strip = C.el('div', 'mc-strip'),
        tools = C.el('div', 'mc-tools'),
        order = C.el('div', 'mc-order'),
        footer = C.el('footer', 'mc-footer'),
        captionInput = C.el('textarea', 'mc-caption'),
        status = C.el('p', 'mc-status');
      view = {
        dialog,
        heading,
        subtitle,
        stage,
        player,
        filename,
        details,
        strip,
        order,
        status,
        items: [],
        urls: new Map(),
        user,
        chat,
        onSend,
        generation: 0,
        busy: false,
        caption: captionInput,
        opener: document.activeElement
      };
      current = view;
      heading.id = 'mc-title';
      dialog.setAttribute('aria-labelledby', heading.id);
      titles.append(heading, subtitle);
      const cancel = action(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438"), 'close', () => close()),
        add = action(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F"), 'plus', () => sferaMediaFlow.picker());
      header.append(cancel, titles, add);
      view.previous = action(__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043B\u0435\u0432\u0435\u0435"), 'back', () => reorder(view, -1));
      view.next = action(__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043F\u0440\u0430\u0432\u0435\u0435"), 'back', () => reorder(view, 1), 'mc-icon mc-move-next');
      order.append(view.previous, view.next);
      view.fileMode = action(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043A\u0430\u043A \u0444\u0430\u0439\u043B"), 'file', () => {
        const item = selected(view);
        item.presentation = item.presentation === 'document' ? 'media' : 'document';
        update(view);
      }, 'mc-mode');
      view.fileMode.append(C.el('span', null, __sferaText("\u041A\u0430\u043A \u043C\u0435\u0434\u0438\u0430")));
      view.compress = C.el('input');
      view.compress.type = 'checkbox';
      view.compress.id = 'media-compress';
      view.compress.checked = compress;
      view.compressLabel = C.el('label', 'mc-choice');
      view.compressLabel.append(view.compress, document.createTextNode(__sferaText("\u0421\u0436\u0430\u0442\u044C \u0444\u043E\u0442\u043E")));
      view.compress.title = __sferaText("JPEG \u0434\u043E 1600 px; \u0432\u0438\u0434\u0435\u043E \u0438 \u0444\u0430\u0439\u043B\u044B \u043D\u0435 \u043F\u0435\u0440\u0435\u043A\u043E\u0434\u0438\u0440\u0443\u044E\u0442\u0441\u044F");
      view.album = C.el('input');
      view.album.type = 'checkbox';
      view.album.id = 'media-album';
      view.album.checked = album;
      view.albumLabel = C.el('label', 'mc-choice');
      view.albumLabel.append(view.album, document.createTextNode(__sferaText("\u0410\u043B\u044C\u0431\u043E\u043C")));
      view.editButton = action(__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0444\u043E\u0442\u043E \u0438\u043B\u0438 \u0432\u0438\u0434\u0435\u043E"), 'compose', async () => {
        const item = selected(view);
        view.stage.querySelector('video,audio')?.pause();
        const result = await sferaMediaEditor.open({
          file: item.originalFile || item.file,
          edit: item.edit,
          assets: item.editorAssets || [],
          caption: view.caption.value
        });
        if (!result || current !== view) return;
        if (view.urls.has(item.id)) {
          URL.revokeObjectURL(view.urls.get(item.id));
          view.urls.delete(item.id);
        }
        if (result.caption !== undefined) view.caption.value = result.caption;
        item.originalFile ??= item.file;
        item.file = result.file;
        item.edit = result.edit;
        item.editorAssets = result.assets;
        item.cover = result.cover;
        item.poster = result.cover || null;
        item.coverChosen = !!result.cover;
        item.position = 0;
        item.duration = result.file.sferaDuration || null;
        item.width = 0;
        item.height = 0;
        activate(view, item.id);
      }, 'mc-mode');
      view.editButton.append(C.el('span', null, __sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C")));
      view.restoreButton = action(__sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0444\u0430\u0439\u043B"), 'back', () => {
        const item = selected(view);
        if (!item.originalFile) return;
        if (view.urls.has(item.id)) {
          URL.revokeObjectURL(view.urls.get(item.id));
          view.urls.delete(item.id);
        }
        item.file = item.originalFile;
        delete item.originalFile;
        item.edit = null;
        item.editorAssets = [];
        item.cover = null;
        item.poster = null;
        item.coverChosen = false;
        item.position = 0;
        activate(view, item.id);
      });
      tools.append(view.editButton, view.restoreButton, view.fileMode, view.compressLabel, view.albumLabel, order, action(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435"), 'trash', () => remove(view)));
      captionInput.id = 'media-caption';
      captionInput.rows = 1;
      captionInput.maxLength = 16000;
      captionInput.placeholder = __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u044C\u2026");
      captionInput.setAttribute('aria-label', __sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u044C \u043A \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F\u043C"));
      captionInput.value = caption;
      captionInput.oninput = () => {
        captionInput.style.height = 'auto';
        captionInput.style.height = Math.min(104, captionInput.scrollHeight) + 'px';
      };
      captionInput.onkeydown = e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          void send(view);
        }
      };
      view.send = action(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435"), 'composeSend', () => send(view), 'mc-send');
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      info.append(filename, details);
      body.append(stage, player, info, strip, tools);
      footer.append(captionInput, view.send, status);
      dialog.append(header, body, footer);
      document.body.append(dialog);
      dialog.oncancel = e => {
        e.preventDefault();
        close();
      };
      dialog.onclose = () => {
        if (current === view) destroy(view);
      };
      const resize = () => {
        if (current !== view) return;
        const vv = window.visualViewport;
        dialog.style.setProperty('--mc-viewport', Math.floor(vv?.height || innerHeight) + 'px');
        dialog.style.setProperty('--mc-top', Math.floor(vv?.offsetTop || 0) + 'px');
      };
      window.visualViewport?.addEventListener('resize', resize);
      window.visualViewport?.addEventListener('scroll', resize);
      window.addEventListener('resize', resize);
      view.resizeOff = () => {
        window.visualViewport?.removeEventListener('resize', resize);
        window.visualViewport?.removeEventListener('scroll', resize);
        window.removeEventListener('resize', resize);
      };
      resize();
      dialog.showModal();
    }
    for (const [i, file] of files.entries()) {
      const m = metadata[i] || {};
      view.items.push({
        id: crypto.randomUUID(),
        file,
        presentation,
        duration: m.duration || file.sferaDuration || null,
        width: m.width || 0,
        height: m.height || 0,
        voice: file.sferaVoice === true,
        position: 0,
        previewMuted: false
      });
    }
    if (!view.active) view.active = view.items[0].id;
    activate(view, view.active);
    return view.dialog;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) current?.stage.querySelector('video,audio')?.pause();
  });
  window.sferaMediaCompose = {
    open,
    close
  };
})();
