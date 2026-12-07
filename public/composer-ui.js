// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    input = $('#message-input'),
    picker = $('#emoji-picker'),
    list = $('#message-list'),
    conversation = $('#active-conversation');
  const narrow = () => matchMedia('(max-width:850px), (max-height:500px) and (pointer:coarse)').matches,
    segmenter = new Intl.Segmenter('ru', {
      granularity: 'grapheme'
    });
  let selection = {
      start: 0,
      end: 0,
      direction: 'none'
    },
    catalog,
    mode = 'emoji',
    filter = 'all',
    query = '',
    favoriteMode = false,
    searchOpen = false,
    stickerPreview = null,
    lastSticker = null,
    store,
    storeUid,
    variantPanel,
    observer,
    urls = [],
    renderEpoch = 0,
    openEpoch = 0,
    rememberedHeight = 300;
  let anchor = null,
    lastListHeight = 0,
    lastListWidth = 0,
    applying = false,
    layoutEpoch = 0,
    viewportWidth = innerWidth,
    viewportHeight = window.visualViewport?.height || innerHeight;
  Object.assign(paths, {
    keyboard: 'M2 5h20v14H2Z M5 8h.01 M9 8h.01 M13 8h.01 M17 8h.01 M5 11h.01 M9 11h.01 M13 11h.01 M17 11h.01 M6 16h12',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',
    star: 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    grid: 'M3 3h7v7H3Z M14 3h7v7h-7Z M3 14h7v7H3Z M14 14h7v7h-7Z'
  });
  const groups = {
    'Smileys & Emotion': __sferaText("\u041B\u0438\u0446\u0430 \u0438 \u044D\u043C\u043E\u0446\u0438\u0438"),
    'People & Body': __sferaText("\u041B\u044E\u0434\u0438"),
    'Animals & Nature': __sferaText("\u041F\u0440\u0438\u0440\u043E\u0434\u0430"),
    'Food & Drink': __sferaText("\u0415\u0434\u0430"),
    'Travel & Places': __sferaText("\u041F\u0443\u0442\u0435\u0448\u0435\u0441\u0442\u0432\u0438\u044F"),
    'Activities': __sferaText("\u0417\u0430\u043D\u044F\u0442\u0438\u044F"),
    'Objects': __sferaText("\u041F\u0440\u0435\u0434\u043C\u0435\u0442\u044B"),
    'Symbols': __sferaText("\u0421\u0438\u043C\u0432\u043E\u043B\u044B"),
    'Flags': __sferaText("\u0424\u043B\u0430\u0433\u0438")
  };
  function persist() {
    if (!state.user || !state.active) return;
    selection = {
      start: input.selectionStart,
      end: input.selectionEnd,
      direction: input.selectionDirection
    };
    localStore.put(state.user.id + ':selection:' + state.active, selection).catch(() => {});
    window.sferaUI?.saveDraft(state.active, input.value);
  }
  function capture(force = false) {
    if (!force && (applying || viewportWidth !== innerWidth || viewportHeight !== (window.visualViewport?.height || innerHeight))) return;
    const row = [...list.querySelectorAll('[data-message]')].find(r => r.getBoundingClientRect().bottom > list.getBoundingClientRect().top);
    anchor = {
      bottom: list.scrollHeight - list.clientHeight - list.scrollTop < 32,
      top: list.scrollTop,
      id: row?.dataset.message,
      delta: row ? row.getBoundingClientRect().top - list.getBoundingClientRect().top : 0
    };
  }
  function restore() {
    if (!anchor) return;
    applying = true;
    if (anchor.bottom) list.scrollTop = list.scrollHeight;else {
      const row = [...list.querySelectorAll('[data-message]')].find(r => r.dataset.message === anchor.id);
      list.scrollTop = row ? list.scrollTop + (row.getBoundingClientRect().top - list.getBoundingClientRect().top - anchor.delta) : anchor.top;
    }
    requestAnimationFrame(() => {
      applying = false;
      capture();
    });
  }
  list.addEventListener('scroll', () => {
    if (lastListHeight === list.clientHeight && lastListWidth === list.clientWidth) capture();
  }, {
    passive: true
  });
  new ResizeObserver(() => {
    if (lastListHeight !== list.clientHeight || lastListWidth !== list.clientWidth) {
      lastListHeight = list.clientHeight;
      lastListWidth = list.clientWidth;
      restore();
    }
  }).observe(list);
  function updateComposer() {
    const has = !!input.value.trim() || !!state.attachment || !!window.sferaForward?.pending();
    $('#send-button').hidden = !has;
    $('#record-button').hidden = has && !$('#record-button').classList.contains('recording');
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, Math.max(72, Math.min(160, innerHeight * .22))) + 'px';
    input.style.overflowY = input.scrollHeight > parseFloat(input.style.height) ? 'auto' : 'hidden';
  }
  input.addEventListener('input', () => {
    persist();
    updateComposer();
  });
  input.addEventListener('select', persist);
  input.addEventListener('keyup', persist);
  input.addEventListener('pointerup', persist);
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === input) persist();
  });
  function boundaries() {
    return [...segmenter.segment(input.value)].map(x => ({
      start: x.index,
      end: x.index + x.segment.length
    }));
  }
  function normalizedRange() {
    let {
      start,
      end
    } = selection;
    for (const b of boundaries()) {
      if (start > b.start && start < b.end) start = b.start;
      if (end > b.start && end < b.end) end = b.end;
    }
    return {
      start,
      end
    };
  }
  function insert(value) {
    const {
      start,
      end
    } = normalizedRange();
    if (input.value.length - (end - start) + value.length > input.maxLength) throw Error('Сообщение достигло максимальной длины');
    input.setRangeText(value, start, end, 'end');
    selection = {
      start: start + value.length,
      end: start + value.length,
      direction: 'none'
    };
    input.dispatchEvent(new Event('input'));
    if (!narrow()) {
      input.focus({
        preventScroll: true
      });
      input.setSelectionRange(selection.start, selection.end);
    }
    persist();
    updateComposer();
  }
  input.addEventListener('beforeinput', e => {
    if (e.isComposing || !['deleteContentBackward', 'deleteContentForward'].includes(e.inputType)) return;
    selection = {
      start: input.selectionStart,
      end: input.selectionEnd
    };
    let {
      start,
      end
    } = normalizedRange();
    if (start === end) {
      const b = boundaries().find(b => e.inputType === 'deleteContentBackward' ? b.start < start && b.end >= start : b.start <= start && b.end > start);
      if (!b) return;
      start = b.start;
      end = b.end;
    }
    e.preventDefault();
    input.setRangeText('', start, end, 'end');
    input.dispatchEvent(new Event('input'));
  });
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const left = e.key === 'ArrowLeft',
      start = input.selectionStart,
      end = input.selectionEnd,
      backward = input.selectionDirection === 'backward';
    if (!e.shiftKey && start !== end) {
      const pos = left ? start : end;
      input.setSelectionRange(pos, pos);
      e.preventDefault();
      persist();
      return;
    }
    const focus = backward ? start : end,
      anchor = backward ? end : start;
    const b = boundaries().find(b => left ? b.start < focus && b.end >= focus : b.start <= focus && b.end > focus);
    if (!b) return;
    const pos = left ? b.start : b.end;
    e.preventDefault();
    if (e.shiftKey) input.setSelectionRange(Math.min(anchor, pos), Math.max(anchor, pos), pos < anchor ? 'backward' : 'forward');else input.setSelectionRange(pos, pos);
    persist();
  });
  const oldMore = $('#composer-more').onclick;
  $('#composer-more').hidden = true;
  $('#attach').setAttribute('aria-label', __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F"));
  $('#attach').title = __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F");
  $('#attach').onclick = () => {
    closePicker(false);
    oldMore();
    $('#modal').classList.add('attachment-menu');
    const b = C.button(__sferaText("\u0424\u043E\u0442\u043E \u0438\u043B\u0438 \u0444\u0430\u0439\u043B"), () => {
      $('#modal').close();
      $('#file-input').click();
    }, 'user-result');
    b.textContent = __sferaText("\u0424\u043E\u0442\u043E \u0438\u043B\u0438 \u0444\u0430\u0439\u043B");
    $('#modal-body').prepend(b);
  };
  $('#modal').addEventListener('close', () => $('#modal').classList.remove('attachment-menu'));
  const oldChatMore = $('#chat-more').onclick;
  $('#chat-more').onclick = () => {
    if (!narrow()) {
      oldChatMore();
      return;
    }
    closePicker(false);
    modal(__sferaText("\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430"), '');
    $('#modal').classList.add('attachment-menu');
    for (const [label, run] of [[__sferaText("\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u043E \u0447\u0430\u0442\u0435"), profile], [__sferaText("\u041F\u043E\u0438\u0441\u043A \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439"), () => $('#search-messages-button').click()], ...(current()?.peer ? [[__sferaText("\u041F\u043E\u0437\u0432\u043E\u043D\u0438\u0442\u044C"), () => beginCall(false)], [__sferaText("\u0412\u0438\u0434\u0435\u043E\u0437\u0432\u043E\u043D\u043E\u043A"), () => beginCall(true)]] : [])]) {
      const b = C.button(label, () => {
        $('#modal').close();
        return run();
      }, 'user-result');
      b.textContent = label;
      $('#modal-body').append(b);
    }
  };
  $('#emoji-button').addEventListener('pointerdown', e => {
    persist();
    e.preventDefault();
  });
  $('#emoji-button').onclick = guard(() => picker.hidden ? openPicker() : closePicker(true));
  function layout() {
    if (!picker.hidden) {
      const parent = narrow() ? conversation : $('.composer-wrap');
      if (picker.parentElement !== parent) parent.append(picker);
    }
    const saved = anchor,
      epoch = ++layoutEpoch;
    const height = window.visualViewport?.height || innerHeight;
    document.documentElement.style.setProperty('--usable-height', height + 'px');
    if (document.activeElement === input) {
      const ime = innerHeight - height;
      if (ime > 100) rememberedHeight = ime;
    }
    picker.style.setProperty('--expression-height', Math.max(144, Math.min(rememberedHeight, Math.max(144, height - 132), 380)) + 'px');
    positionVariants();
    requestAnimationFrame(() => {
      if (epoch !== layoutEpoch) return;
      viewportWidth = innerWidth;
      viewportHeight = window.visualViewport?.height || innerHeight;
      if (saved) anchor = saved;
      restore();
    });
  }
  window.visualViewport?.addEventListener('resize', layout);
  window.addEventListener('resize', layout);
  layout();
  async function loadStore() {
    const uid = state.user.id;
    storeUid = uid;
    store = (await localStore.get(uid + ':expressions')) || {
      recent: [],
      favorites: []
    };
    store.gifs = await localStore.list(uid + ':gif:');
    store.packs = (await localStore.get(uid + ':sticker-packs')) || [];
    store.preferred = store.preferred || {};
    if (window.sferaStickers) try {
      const server = await sferaStickers.library();
      store.packs.push(...server.packs.map(p => ({
        id: p.id,
        name: p.name,
        server: true,
        items: p.items.map(x => ({
          ...x,
          e: x.id,
          n: x.emoji,
          server: true
        }))
      })));
      store.favorites = [...store.favorites.filter(x => !x.server), ...server.favorites.map(x => ({
        e: x.id,
        s: true,
        server: true
      }))];
      for (const x of server.favorites) if (!store.packs.some(p => p.items.some(y => y.e === x.id))) store.packs.push({
        id: 'favorite-' + x.id,
        name: __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"),
        items: [{
          ...x,
          e: x.id,
          n: x.emoji,
          server: true
        }]
      });
    } catch (e) {
      if (e.status !== 404) console.warn('Sticker library:', e.name);
    }
  }
  async function saveStore() {
    if (state.user?.id !== storeUid) return;
    await localStore.put(storeUid + ':expressions', {
      recent: store.recent,
      favorites: store.favorites,
      preferred: store.preferred
    });
  }
  async function openPicker() {
    if (!state.user) return;
    capture();
    persist();
    const epoch = ++openEpoch,
      uid = state.user.id;
    if (narrow()) {
      input.blur();
      window.SferaAndroid?.keyboard?.(false);
      conversation.append(picker);
    } else $('.composer-wrap').append(picker);
    picker.hidden = false;
    picker.setAttribute('aria-label', __sferaText("\u0412\u044B\u0431\u043E\u0440 \u044D\u043C\u043E\u0434\u0437\u0438, \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432 \u0438 GIF"));
    picker.setAttribute('role', 'region');
    picker.setAttribute('aria-busy', 'true');
    document.body.classList.add('expressions-open');
    picker.replaceChildren(C.el('p', 'expression-empty', __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026")));
    layout();
    try {
      catalog = catalog || (await fetch('/emoji-groups.json').then(r => {
        if (!r.ok) throw Error('Не удалось загрузить эмодзи');
        return r.json();
      }));
      catalog.items = uniqueEmoji(catalog.items);
      await document.fonts.load('24px SferaEmoji');
      if (state.user?.id !== uid || epoch !== openEpoch) return;
      await loadStore();
      if (state.user?.id !== uid || epoch !== openEpoch) return;
      await render();
      layout();
      requestAnimationFrame(restore);
    } catch (e) {
      if (epoch === openEpoch) {
        const retry = action(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443"), openPicker);
        picker.replaceChildren(C.el('p', 'expression-empty', __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C")), retry);
      }
      console.warn('Sfera expressions:', e.name);
    } finally {
      if (epoch === openEpoch) picker.removeAttribute('aria-busy');
    }
  }
  function clearURLs() {
    urls.forEach(URL.revokeObjectURL);
    urls = [];
  }
  function closeVariants() {
    if (!variantPanel) return false;
    variantPanel.remove();
    variantPanel = null;
    return true;
  }
  function closePicker(keyboard = false) {
    closeStickerPreview();
    openEpoch++;
    if (picker.hidden) return;
    capture();
    closeVariants();
    observer?.disconnect();
    clearURLs();
    picker.hidden = true;
    document.body.classList.remove('expressions-open');
    if (keyboard) {
      input.focus({
        preventScroll: true
      });
      input.setSelectionRange(selection.start, selection.end, selection.direction);
      window.SferaAndroid?.keyboard?.(true);
    }
    return new Promise(resolve => requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(resolve);
    }));
  }
  function back() {
    if (stickerPreview) {
      closeStickerPreview();
      return true;
    }
    if (closeVariants()) return true;
    if (!picker.hidden) {
      closePicker(false);
      return true;
    }
    return false;
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && back()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  function emojiNode(value) {
    return C.el('span', 'emoji-glyph', value);
  }
  function action(label, fn) {
    const b = C.button(label, fn, 'expression-tab');
    b.textContent = label;
    return b;
  }
  function isFavorite(item) {
    return store.favorites.some(x => x.e === item.e && !!x.s === (mode === 'sticker') && !!x.gif === (mode === 'gif'));
  }
  const emojiKey = e => e.normalize('NFC').replace(/\uFE0F/g, '');
  function uniqueEmoji(items) {
    const result = new Map();
    for (const item of items) {
      const key = emojiKey(item.e),
        old = result.get(key);
      if (!old) result.set(key, {
        ...item,
        variants: [...(item.variants || [])]
      });else old.variants.push(...(item.variants || []));
    }
    for (const item of result.values()) {
      const variants = new Map();
      for (const v of item.variants) if (emojiKey(v.e) !== emojiKey(item.e)) variants.set(emojiKey(v.e), v);
      item.variants = [...variants.values()];
    }
    return [...result.values()];
  }
  async function choose(item) {
    const chosenMode = mode,
      uid = state.user?.id,
      cid = state.active,
      entry = {
        e: item.e,
        s: chosenMode === 'sticker',
        ...(chosenMode === 'gif' ? {
          gif: true
        } : {})
      };
    if (chosenMode === 'emoji') insert(item.e);else if (chosenMode === 'gif') {
      const gif = store.gifs.find(x => x.id === item.e);
      if (!gif) return;
      await upload(new File([gif.blob], gif.name, {
        type: 'image/gif'
      }));
      updateComposer();
    } else {
      if (lastSticker?.key === item.e && Date.now() - lastSticker.at < 600) return;
      lastSticker = {
        key: item.e,
        at: Date.now()
      };
      if (item.server) {
        await sferaStickers.send(item);
        store.recent = [entry, ...store.recent.filter(x => x.e !== entry.e)].slice(0, 60);
        await saveStore();
        return;
      }
      let blob = item.blob;
      if (!blob) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext('2d');
        await document.fonts.load('190px SferaEmoji');
        ctx.font = '190px SferaEmoji';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.e, 128, 138);
        blob = await new Promise(resolve => canvas.toBlob(resolve));
      }
      if (state.user?.id !== uid || state.active !== cid) return;
      await sferaMediaFlow.enqueue(new File([blob], item.blob ? item.n : __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440.png"), {
        type: blob.type || 'image/png'
      }), {
        sticker: true
      });
    }
    store.recent = [entry, ...store.recent.filter(x => !(x.e === entry.e && !!x.s === entry.s && !!x.gif === !!entry.gif))].slice(0, 60);
    await saveStore();
    closeVariants();
  }
  async function favorite(item) {
    if (item.server) await sferaStickers.favorite(item.id, !isFavorite(item));
    const entry = {
      e: item.e,
      s: mode === 'sticker',
      ...(mode === 'gif' ? {
        gif: true
      } : {})
    };
    store.favorites = isFavorite(item) ? store.favorites.filter(x => !(x.e === entry.e && !!x.s === entry.s && !!x.gif === !!entry.gif)) : [entry, ...store.favorites].slice(0, 500);
    await saveStore();
    await render();
  }
  function closeStickerPreview() {
    stickerPreview?.remove();
    stickerPreview = null;
  }
  function previewSticker(item, held = false) {
    closeStickerPreview();
    const panel = C.el('div', 'sticker-preview');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', __sferaText("\u041F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0441\u0442\u0438\u043A\u0435\u0440\u0430"));
    if (item.server) {
      const media = C.el(item.file.mime.startsWith('video/') ? 'video' : 'img');
      media.alt = item.n;
      media.draggable = false;
      if (media.tagName === 'VIDEO') {
        media.autoplay = true;
        media.loop = true;
        media.muted = true;
        media.playsInline = true;
      }
      sferaViewer.access(item.file.id).then(url => media.src = url).catch(() => {});
      panel.append(media);
    } else if (item.blob) {
      const image = C.el('img');
      const url = URL.createObjectURL(item.blob);
      urls.push(url);
      image.src = url;
      image.alt = item.n;
      panel.append(image);
    } else panel.append(emojiNode(item.e));
    panel.append(C.el('p', null, item.n));
    if (!held) {
      panel.append(action(isFavorite(item) ? __sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u0438\u0437 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E") : __sferaText("\u0412 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), () => favorite(item)), action(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0438\u043A\u0435\u0440"), async () => {
        await choose(item);
        closeStickerPreview();
      }), action(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440"), closeStickerPreview));
    }
    document.body.append(panel);
    stickerPreview = panel;
  }
  function stickerGesture(button, item) {
    let timer = null,
      point = null,
      suppressed = false,
      held = false;
    button.onclick = guard(() => {
      if (suppressed) {
        suppressed = false;
        return;
      }
      return choose(item);
    });
    button.oncontextmenu = e => {
      e.preventDefault();
      suppressed = true;
      previewSticker(item);
    };
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      point = {
        x: e.clientX,
        y: e.clientY
      };
      suppressed = false;
      held = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!button.isConnected || picker.hidden) return;
        suppressed = held = true;
        previewSticker(item, true);
      }, 450);
    });
    button.addEventListener('pointermove', e => {
      if (point && Math.hypot(e.clientX - point.x, e.clientY - point.y) > 8) {
        clearTimeout(timer);
        suppressed = true;
        closeStickerPreview();
      }
    });
    button.addEventListener('pointerup', () => {
      clearTimeout(timer);
      point = null;
      if (held) closeStickerPreview();
    });
    button.addEventListener('pointercancel', () => {
      clearTimeout(timer);
      point = null;
      suppressed = true;
      closeStickerPreview();
    });
    button.addEventListener('dragstart', e => e.preventDefault());
  }
  function addStickerPack() {
    if (window.sferaStickers) {
      closePicker(false);
      return sferaStickers.edit();
    }
    closePicker(false);
    modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u0430\u0431\u043E\u0440 \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432"), '');
    const name = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043D\u0430\u0431\u043E\u0440\u0430"), __sferaText("\u041C\u043E\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u044B"), 40),
      files = C.el('input');
    files.type = 'file';
    files.multiple = true;
    files.accept = 'image/png,image/webp,image/gif';
    files.setAttribute('aria-label', __sferaText("\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432"));
    const hint = C.el('p', 'ui-group-hint', __sferaText("PNG, WebP \u0438\u043B\u0438 GIF. \u0414\u043E 50 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0439 \u0438 20 \u041C\u0411 \u043D\u0430 \u043D\u0430\u0431\u043E\u0440. \u041F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F."));
    const add = action(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u0430\u0431\u043E\u0440"), async () => {
      const chosen = [...files.files];
      if (!name.input.value.trim() || !chosen.length) throw Error('Введите название и выберите изображения');
      if (chosen.length > 50 || chosen.reduce((n, f) => n + f.size, 0) > 20 * 1024 * 1024) throw Error('Набор: до 50 файлов и 20 МБ');
      if (store.packs.length >= 20) throw Error('Можно установить до 20 собственных наборов');
      const items = [];
      for (const file of chosen) {
        if (!['image/png', 'image/webp', 'image/gif'].includes(file.type)) throw Error('Поддерживаются PNG, WebP и GIF');
        const image = await createImageBitmap(file);
        image.close();
        items.push({
          e: crypto.randomUUID(),
          n: file.name,
          blob: file
        });
      }
      const pack = {
        id: crypto.randomUUID(),
        name: name.input.value.trim(),
        items
      };
      store.packs.push(pack);
      await localStore.put(storeUid + ':sticker-packs', store.packs);
      $('#modal').close();
      mode = 'sticker';
      filter = 'pack:' + pack.id;
      await openPicker();
    });
    $('#modal-body').append(name.wrapper, files, hint, add);
  }
  function positionVariants() {
    if (!variantPanel) return;
    const ref = variantPanel.anchor;
    if (!ref?.isConnected) {
      closeVariants();
      return;
    }
    const box = ref.getBoundingClientRect(),
      pw = variantPanel.offsetWidth,
      ph = variantPanel.offsetHeight,
      vh = window.visualViewport?.height || innerHeight;
    const x = Math.max(8, Math.min(innerWidth - pw - 8, box.left + box.width / 2 - pw / 2));
    const above = box.top - ph - 8;
    const y = above >= 8 ? above : Math.min(vh - ph - 8, box.bottom + 8);
    variantPanel.style.left = x + 'px';
    variantPanel.style.top = Math.max(8, y) + 'px';
  }
  function variants(item, anchorButton) {
    closeVariants();
    const d = C.el('div', 'emoji-variants');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', __sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B ") + item.n);
    d.anchor = anchorButton;
    d.append(C.el('p', 'variant-title', (item.variants || []).length > 5 ? __sferaText("\u041E\u0442\u0442\u0435\u043D\u043A\u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432") : __sferaText("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043E\u0442\u0442\u0435\u043D\u043E\u043A")));
    const grid = C.el('div', 'variant-grid');
    const selected = store.preferred[item.e] || '';
    for (const v of [{
      e: item.e,
      n: __sferaText("\u0418\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442")
    }, ...(item.variants || [])]) {
      const b = C.button(v.n, async () => {
        const tones = [...v.e].filter(x => /[\u{1F3FB}-\u{1F3FF}]/u.test(x)).join('');
        localStorage.setItem('sfera.skin', tones);
        store.preferred[item.e] = v.e;
        await choose(v);
      }, 'variant-option');
      b.append(emojiNode(v.e));
      b.title = v.n;
      if (selected === v.e) b.classList.add('preferred');
      grid.append(b);
    }
    d.append(grid, action(isFavorite(item) ? __sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u0438\u0437 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E") : __sferaText("\u0412 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), () => favorite(item)), action(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B"), closeVariants));
    document.body.append(d);
    variantPanel = d;
    positionVariants();
  }
  async function render() {
    const gen = ++renderEpoch;
    closeVariants();
    closeStickerPreview();
    observer?.disconnect();
    clearURLs();
    picker.replaceChildren();
    const tabs = C.el('div', 'expression-tabs');
    for (const [value, label] of [['emoji', __sferaText("\u042D\u043C\u043E\u0434\u0437\u0438")], ['sticker', __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440\u044B")], ['gif', 'GIF']]) {
      const b = action(label, () => {
        mode = value;
        filter = 'all';
        query = '';
        searchOpen = false;
        render();
      });
      b.setAttribute('aria-pressed', String(mode === value));
      tabs.append(b);
    }
    const searchToggle = action(__sferaText("\u041F\u043E\u0438\u0441\u043A \u0432 \u043F\u0430\u043D\u0435\u043B\u0438"), () => {
      searchOpen = !searchOpen;
      tools.hidden = narrow() && !searchOpen;
      if (searchOpen) search.focus({
        preventScroll: true
      });else {
        query = '';
        search.value = '';
        filterItems();
      }
    });
    searchToggle.classList.add('expression-search-toggle');
    searchToggle.innerHTML = icon('search');
    const keyboard = action(__sferaText("\u041A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u0430"), () => closePicker(true));
    keyboard.classList.add('keyboard-return');
    keyboard.innerHTML = icon('keyboard');
    tabs.append(searchToggle, keyboard);
    picker.append(tabs);
    const tools = C.el('div', 'expression-tools'),
      search = C.el('input');
    tools.hidden = narrow() && !searchOpen;
    search.type = 'search';
    search.value = query;
    search.placeholder = mode === 'sticker' ? __sferaText("\u041F\u043E\u0438\u0441\u043A \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432") : mode === 'gif' ? __sferaText("\u041F\u043E\u0438\u0441\u043A GIF") : __sferaText("\u041F\u043E\u0438\u0441\u043A \u044D\u043C\u043E\u0434\u0437\u0438");
    search.setAttribute('aria-label', __sferaText("\u041F\u043E\u0438\u0441\u043A \u0432 \u043F\u0430\u043D\u0435\u043B\u0438"));
    tools.append(search);
    picker.append(tools);
    const scroller = C.el('div', 'expression-scroll');
    scroller.setAttribute('tabindex', '0');
    const grid = C.el('div', 'expression-grid');
    grid.classList.toggle('sticker-grid', mode === 'sticker');
    grid.classList.toggle('gif-grid', mode === 'gif');
    scroller.append(grid);
    picker.append(scroller);
    scroller.addEventListener('scroll', () => {
      closeStickerPreview();
      positionVariants();
    }, {
      passive: true
    });
    const categories = C.el('div', 'expression-categories');
    categories.setAttribute('aria-label', mode === 'sticker' ? __sferaText("\u041D\u0430\u0431\u043E\u0440\u044B \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432") : __sferaText("\u041A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0438"));
    const covers = {
      'Smileys & Emotion': '😀',
      'People & Body': '👋',
      'Animals & Nature': '🐱',
      'Food & Drink': '🍎',
      'Travel & Places': '🚗',
      'Activities': '⚽',
      'Objects': '💡',
      'Symbols': '❤️',
      'Flags': '🏳️'
    };
    const filters = [['recent', __sferaText("\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435"), 'clock'], ['favorites', __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u044B\u0435"), 'star'], ['all', mode === 'sticker' ? __sferaText("\u0412\u0441\u0435 \u0441\u0442\u0438\u043A\u0435\u0440\u044B") : __sferaText("\u0412\u0441\u0435 \u044D\u043C\u043E\u0434\u0437\u0438"), 'grid'], ...(mode === 'gif' ? [] : Object.entries(groups).filter(([g]) => mode !== 'sticker' || !(sferaUI.device.hiddenStickerSets || []).includes(g)).map(([g, n]) => [g, n, null, covers[g]])), ...(mode === 'sticker' ? store.packs.map(pack => ['pack:' + pack.id, pack.name, null, null, pack.items[0]?.blob]) : [])];
    for (const [value, label, ic, cover, blob] of filters) {
      const b = action(label, () => {
        filter = value;
        for (const n of categories.querySelectorAll('[data-filter]')) n.setAttribute('aria-pressed', String(n.dataset.filter === value));
        filterItems();
      });
      b.dataset.filter = value;
      b.title = label;
      b.textContent = '';
      b.setAttribute('aria-pressed', String(filter === value));
      if (ic) b.innerHTML = icon(ic);else if (blob) {
        const image = C.el('img');
        const src = URL.createObjectURL(blob);
        urls.push(src);
        image.src = src;
        image.alt = label;
        b.append(image);
      } else b.append(emojiNode(cover));
      categories.append(b);
    }
    if (mode === 'sticker') {
      const add = action(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0430\u0431\u043E\u0440"), addStickerPack);
      add.innerHTML = icon('plus');
      categories.append(add);
    }
    picker.append(categories);
    if (mode === 'gif') {
      const file = C.el('input');
      file.type = 'file';
      file.accept = 'image/gif';
      file.hidden = true;
      file.onchange = guard(async () => {
        const f = file.files[0];
        if (!f) return;
        if (f.size > 10 * 1024 * 1024) throw Error('GIF: максимум 10 МБ');
        const header = new TextDecoder().decode(await f.slice(0, 6).arrayBuffer());
        if (!['GIF87a', 'GIF89a'].includes(header)) throw Error('Выберите GIF-файл');
        if (store.gifs.length >= 30) throw Error('В библиотеке уже 30 GIF');
        const gif = {
          id: crypto.randomUUID(),
          name: f.name,
          blob: f
        };
        await localStore.put(storeUid + ':gif:' + gif.id, gif);
        store.gifs.push(gif);
        await render();
      });
      const add = action(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C GIF"), () => file.click());
      scroller.prepend(add, file);
    }
    let matching = [],
      offset = 0;
    const empty = C.el('p', 'expression-empty');
    scroller.append(empty);
    function fill() {
      if (gen !== renderEpoch) return;
      const slice = matching.slice(offset, offset + 80);
      offset += slice.length;
      for (const item of slice) {
        const b = C.button(item.n, () => mode === 'emoji' && item.variants?.length ? variants(item, b) : choose(item), 'expression' + (mode === 'sticker' ? ' sticker' : '') + (isFavorite(item) ? ' favorite' : ''));
        b.dataset.emoji = item.e;
        b.title = item.n;
        if (item.server) {
          const media = C.el(item.file.mime.startsWith('video/') ? 'video' : 'img');
          media.alt = item.n;
          media.draggable = false;
          if (media.tagName === 'VIDEO') {
            media.autoplay = true;
            media.loop = true;
            media.muted = true;
            media.playsInline = true;
          }
          sferaViewer.access(item.file.id).then(url => media.src = url).catch(() => {});
          b.append(media);
        } else if (item.blob) {
          const image = C.el('img');
          image.alt = item.n;
          image.draggable = false;
          image.loading = 'lazy';
          const src = URL.createObjectURL(item.blob);
          urls.push(src);
          image.src = src;
          b.append(image);
        } else b.append(emojiNode(item.e));
        if (mode === 'sticker') stickerGesture(b, item);else {
          b.oncontextmenu = e => {
            e.preventDefault();
            mode === 'gif' ? favorite(item) : variants(item, b);
          };
          if (item.variants?.length) {
            b.classList.add('has-variants');
            b.setAttribute('aria-label', item.n + __sferaText(", \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442"));
            b.setAttribute('aria-haspopup', 'dialog');
          }
        }
        grid.append(b);
      }
      if (offset >= matching.length) observer?.disconnect();
    }
    const sentinel = C.el('div', 'expression-sentinel');
    scroller.append(sentinel);
    function filterItems() {
      closeVariants();
      closeStickerPreview();
      grid.replaceChildren();
      offset = 0;
      const all = mode === 'gif' ? store.gifs.map(x => ({
        ...x,
        e: x.id,
        n: x.name
      })) : mode === 'sticker' ? [...catalog.items.filter(x => !(sferaUI.device.hiddenStickerSets || []).includes(x.g)), ...store.packs.flatMap(pack => pack.items.map(x => ({
        ...x,
        g: 'pack:' + pack.id
      })))] : catalog.items;
      const q = query.toLowerCase();
      if (['recent', 'favorites'].includes(filter)) {
        matching = store[filter === 'recent' ? 'recent' : 'favorites'].filter(x => !!x.s === (mode === 'sticker') && !!x.gif === (mode === 'gif')).map(x => {
          const base = all.find(y => y.e === x.e || y.variants?.some(v => v.e === x.e));
          return base ? {
            ...base,
            e: x.e
          } : null;
        }).filter(Boolean);
      } else matching = all.filter(x => filter === 'all' || x.g === filter);
      matching = matching.filter(x => !q || `${x.e} ${x.n} ${groups[x.g] || ''}`.toLowerCase().includes(q));
      empty.hidden = matching.length > 0;
      empty.textContent = q ? __sferaText("\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E") : filter === 'recent' ? __sferaText("\u0417\u0434\u0435\u0441\u044C \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u043D\u0435\u0434\u0430\u0432\u043D\u043E \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u044B") : filter === 'favorites' ? __sferaText("\u0414\u043E\u0431\u0430\u0432\u043B\u044F\u0439\u0442\u0435 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0447\u0435\u0440\u0435\u0437 \u043C\u0435\u043D\u044E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430") : mode === 'gif' ? __sferaText("\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 GIF \u0441 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430") : __sferaText("\u0412 \u044D\u0442\u043E\u043C \u043D\u0430\u0431\u043E\u0440\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432");
      fill();
      observer?.disconnect();
      observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) fill();
      }, {
        root: scroller,
        rootMargin: '150px'
      });
      observer.observe(sentinel);
      scroller.scrollTop = 0;
    }
    search.oninput = () => {
      query = search.value;
      filterItems();
    };
    filterItems();
  }
  function enhanceMessages() {
    const rows = [...list.querySelectorAll('[data-message]')];
    let previous = null;
    const direct = current()?.kind === 'direct';
    for (const row of rows) {
      const m = state.messages.find(m => m.id === row.dataset.message);
      row.classList.toggle('direct-message', direct);
      const grouped = !!m && !!previous && previous.sender === m.sender && m.created - previous.created < 180000 && new Date(m.created).toDateString() === new Date(previous.created).toDateString();
      row.classList.toggle('grouped-message', grouped);
      previous = m;
    }
    for (const player of list.querySelectorAll('.voice-player')) sferaPlayback.mount(player);
    updateComposer();
  }
  const originalRender = renderMessages;
  renderMessages = function (...args) {
    const result = originalRender(...args);
    enhanceMessages();
    capture();
    return result;
  };
  const originalSelect = selectChat;
  selectChat = async function (cid) {
    persist();
    closePicker(false);
    await document.fonts.load('15px SferaEmojiText');
    const uid = state.user.id,
      saved = await localStore.get(uid + ':selection:' + cid);
    const loading = originalSelect(cid),
      initial = input.value;
    await loading;
    if (state.user?.id !== uid || state.active !== cid) return;
    if (input.value === initial) {
      selection = saved || {
        start: input.value.length,
        end: input.value.length,
        direction: 'none'
      };
      input.setSelectionRange(Math.min(selection.start, input.value.length), Math.min(selection.end, input.value.length), selection.direction);
    } else selection = {
      start: input.selectionStart,
      end: input.selectionEnd,
      direction: input.selectionDirection
    };
    persist();
    updateComposer();
    if (state.unreadSeq) list.querySelector('[data-unread-divider]')?.scrollIntoView({
      block: 'start'
    });else list.scrollTop = list.scrollHeight;
    capture(true);
  };
  new MutationObserver(updateComposer).observe($('#attachment-bar'), {
    attributes: true,
    childList: true
  });
  $('#chat-back').addEventListener('click', () => {
    persist();
    closePicker(false);
  });
  document.addEventListener('pointerdown', e => {
    if (variantPanel && !variantPanel.contains(e.target) && !variantPanel.anchor.contains(e.target)) closeVariants();
  });
  window.sferaComposer = {
    renderText: text => [...segmenter.segment(text)].map(x => /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(x.segment) && !x.segment.includes('\uFE0E') ? '<span class="inline-emoji">' + esc(x.segment) + '</span>' : esc(x.segment)).join(''),
    back,
    persist,
    insert,
    openPicker,
    closePicker,
    enhanceMessages
  };
  updateComposer();
  queueMicrotask(() => window.sferaStickers?.onRefresh(async () => {
    if (!state.user) return;
    await loadStore();
    if (!picker.hidden) await render();
  }));
})();
