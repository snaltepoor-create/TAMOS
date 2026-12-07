// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents;
  let rules,
    editor,
    pack,
    selectedRow = 0,
    rows = [],
    type = 'static',
    urls = [],
    refresh;
  const act = (label, fn, cls = 'secondary') => {
    const b = C.button(label, fn, cls);
    b.textContent = label;
    return b;
  };
  const request = (route, body, method = 'POST') => api(route, {
    method,
    body,
    signal: AbortSignal.timeout(630000)
  });
  async function library() {
    return api('/sticker-packs');
  }
  async function source(file) {
    const img = await createImageBitmap(file);
    return img;
  }
  async function prepareImage(row, {
    crop,
    background = false
  } = {}) {
    crop = crop === undefined ? !!row.crop : crop;
    row.crop = crop;
    row.removeBackground = background || row.removeBackground;
    const bitmap = await source(row.original || row.file),
      canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });
    const scale = (crop ? Math.max : Math.min)(512 / bitmap.width, 512 / bitmap.height),
      w = bitmap.width * scale,
      h = bitmap.height * scale;
    ctx.drawImage(bitmap, (512 - w) / 2, (512 - h) / 2, w, h);
    bitmap.close();
    if (row.removeBackground) {
      const image = ctx.getImageData(0, 0, 512, 512),
        data = image.data,
        visited = new Uint8Array(512 * 512),
        stack = new Int32Array(512 * 512);
      let head = 0,
        tail = 0;
      const corners = [0, 511, 511 * 512, 512 * 512 - 1],
        colors = corners.map(n => Array.from(data.slice(n * 4, n * 4 + 3)));
      for (const n of corners) if (!visited[n]) {
        visited[n] = 1;
        stack[tail++] = n;
      }
      const tolerance = Number(row.tolerance || 42);
      while (head < tail) {
        const n = stack[head++],
          p = n * 4;
        if (data[p + 3] > 0 && !colors.some(c => Math.hypot(data[p] - c[0], data[p + 1] - c[1], data[p + 2] - c[2]) <= tolerance)) continue;
        data[p + 3] = 0;
        for (const next of [n % 512 ? n - 1 : -1, n % 512 < 511 ? n + 1 : -1, n >= 512 ? n - 512 : -1, n < 512 * 511 ? n + 512 : -1]) if (next >= 0 && !visited[next]) {
          visited[next] = 1;
          stack[tail++] = next;
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    const pixels = ctx.getImageData(0, 0, 512, 512).data;
    let transparent = false;
    for (let n = 3; n < pixels.length; n += 4) if (pixels[n] < 255) {
      transparent = true;
      break;
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    row.file = new File([blob], row.original?.name || row.file.name, {
      type: 'image/png'
    });
    row.meta = {
      mime: 'image/png',
      width: 512,
      height: 512,
      size: blob.size,
      transparent
    };
    row.errors = validateSticker('static', row.meta, rules);
    row.fileId = null;
    row.remote = null;
    row.status = row.errors.join(' · ') || __sferaText("\u0413\u043E\u0442\u043E\u0432\u043E");
    return row;
  }
  async function upload(row) {
    if (row.fileId) return row.fileId;
    const transfer = {
      id: row.transferId || crypto.randomUUID(),
      file: row.file
    };
    row.transferId = transfer.id;
    const result = await sferaTransfers.send(transfer, () => {
      row.status = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 ") + Math.round((transfer.progress || 0) * 100) + '%';
      row.output.textContent = row.status;
    });
    row.fileId = result.id;
    return result.id;
  }
  async function ensurePack() {
    if (!pack) {
      const name = editor.querySelector('[name=pack-name]').value.trim();
      if (!name) throw Error('Введите название набора');
      pack = await post('/sticker-packs', {
        name,
        type
      });
    }
    return pack;
  }
  async function storeRow(row) {
    if (row.remote) return;
    await ensurePack();
    const file = await upload(row);
    row.remote = await request('/sticker-packs/' + pack.id + '/items', {
      file,
      emoji: row.emoji || '🙂'
    });
    row.errors = [];
    row.status = __sferaText("\u0413\u043E\u0442\u043E\u0432\u043E");
  }
  async function loadPreview(row, node) {
    const media = C.el((row.file?.type || row.remote?.file?.mime || row.remotePreview?.mime || '').startsWith('video/') ? 'video' : 'img');
    media.alt = __sferaText("\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0441\u0442\u0438\u043A\u0435\u0440\u0430");
    if (media.tagName === 'VIDEO') {
      media.autoplay = true;
      media.loop = true;
      media.muted = true;
      media.playsInline = true;
    }
    media.draggable = false;
    node.replaceChildren(media);
    if (row.file) {
      const url = URL.createObjectURL(row.file);
      urls.push(url);
      media.src = url;
    } else if (row.remote || row.remotePreview) media.src = await sferaViewer.access(row.remote?.file.id || row.remotePreview.id);
  }
  function cleanup() {
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
  }
  function render() {
    if (!editor) return;
    cleanup();
    const body = editor.querySelector('.sticker-editor-body');
    body.replaceChildren();
    const picker = C.el('input', 'editor-files');
    picker.type = 'file';
    picker.multiple = true;
    picker.accept = type === 'video' ? 'video/*' : type === 'animated' ? 'image/webp,video/*,image/gif' : 'image/png,image/webp,image/jpeg';
    picker.hidden = true;
    const add = act(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0438\u043A\u0435\u0440\u044B"), () => picker.click(), 'sticker-add');
    add.prepend(C.glyph('plus'));
    const selected = rules[type];
    const help = C.el('p', 'sticker-rules', __sferaText("{p0}\n512 \xD7 512 px \xB7 \u0434\u043E {p1} \u041A\u0411\n{p2}", selected.formats.map(f => f.split('/')[1].toUpperCase()).join(' / '), selected.maxBytes / 1024, type === 'static' ? __sferaText("\u041F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0439 \u0444\u043E\u043D") : __sferaText("\u0414\u043E 3 \u0441\u0435\u043A\u0443\u043D\u0434 \xB7 \u0434\u043E 30 \u043A\u0430\u0434\u0440\u043E\u0432/\u0441") + (type === 'video' ? __sferaText(" \xB7 \u0431\u0435\u0437 \u0437\u0432\u0443\u043A\u0430") : '')));
    const intro = C.el('div', 'sticker-editor-intro');
    intro.append(add, help, picker);
    body.append(intro);
    picker.onchange = guard(async () => {
      for (const file of [...picker.files]) {
        if (rows.length >= 50) throw Error('До 50 стикеров в наборе');
        if (file.size > 32 * 1024 * 1024) throw Error('Исходник: до 32 МБ');
        const row = {
          original: file,
          file,
          emoji: '🙂',
          status: __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430\u2026"),
          errors: []
        };
        rows.push(row);
        selectedRow = rows.length - 1;
        if (type === 'static') try {
          await prepareImage(row);
        } catch (e) {
          row.status = __sferaError(e.message);
          row.errors = [__sferaError(e.message)];
        }
      }
      render();
    });
    selectedRow = Math.min(selectedRow, Math.max(0, rows.length - 1));
    const panel = C.el('section', 'sticker-item-editor'),
      grid = C.el('div', 'sticker-editor-grid');
    rows.forEach((row, i) => {
      const card = C.el('article', 'sticker-edit-item'),
        preview = C.el('button', 'sticker-edit-preview'),
        output = C.el('small', 'sticker-item-status', row.status || __sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"));
      preview.type = 'button';
      preview.setAttribute('aria-label', __sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0442\u0438\u043A\u0435\u0440 ") + (i + 1));
      preview.setAttribute('aria-pressed', String(i === selectedRow));
      preview.onclick = () => {
        selectedRow = i;
        render();
      };
      const details = C.el('div', 'sticker-item-details');
      row.output = output;
      output.classList.toggle('error', !!row.errors?.length);
      void loadPreview(row, preview);
      const emoji = C.el('input');
      emoji.value = row.emoji;
      emoji.maxLength = 32;
      emoji.setAttribute('aria-label', __sferaText("\u042D\u043C\u043E\u0434\u0437\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u0430 ") + (i + 1));
      emoji.onchange = guard(async () => {
        row.emoji = emoji.value.trim() || '🙂';
        if (row.remote) await api('/stickers/' + row.remote.id, {
          method: 'PATCH',
          body: {
            emoji: row.emoji
          }
        });
      });
      const actions = C.el('div', 'sticker-edit-actions');
      const operation = (label, fn) => act(label, async () => {
        try {
          row.status = __sferaText("\u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430\u2026");
          row.output.textContent = row.status;
          await fn();
        } catch (e) {
          row.errors = [__sferaError(e.message)];
          row.status = __sferaError(e.message);
        }
        render();
      }, 'sticker-edit-action');
      if ((row.file || row.fileId) && !row.remote) {
        if (type === 'static') {
          actions.append(operation(__sferaText("\u041E\u0431\u0440\u0435\u0437\u0430\u0442\u044C"), () => prepareImage(row, {
            crop: true
          })), operation(__sferaText("\u041F\u043E\u043B\u044F"), () => prepareImage(row, {
            crop: false
          })), operation(__sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u0444\u043E\u043D"), () => prepareImage(row, {
            background: true
          })));
          const tolerance = C.el('input');
          tolerance.type = 'range';
          tolerance.min = 10;
          tolerance.max = 120;
          tolerance.value = row.tolerance || 42;
          tolerance.setAttribute('aria-label', __sferaText("\u0427\u0443\u0432\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F \u043E\u0434\u043D\u043E\u0442\u043E\u043D\u043D\u043E\u0433\u043E \u0444\u043E\u043D\u0430"));
          tolerance.oninput = () => row.tolerance = +tolerance.value;
          details.append(C.el('small', 'ui-group-hint', __sferaText("\u0427\u0443\u0432\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F \u0444\u043E\u043D\u0430")), tolerance);
        } else actions.append(operation(__sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \xB7 3 \u0441"), async () => {
          const fid = await upload(row),
            ready = await request('/stickers/prepare', {
              file: fid,
              type,
              fit: 'pad'
            });
          row.fileId = ready.id;
          row.meta = ready;
          row.errors = validateSticker(type, ready, rules);
          row.status = row.errors.join(' · ') || __sferaText("\u0413\u043E\u0442\u043E\u0432\u043E");
          row.file = null;
          row.remotePreview = ready;
        }));
        actions.append(operation(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C"), () => storeRow(row)));
      }
      if (row.remote) actions.append(operation(__sferaText("\u041E\u0431\u043B\u043E\u0436\u043A\u0430"), async () => {
        await api('/sticker-packs/' + pack.id, {
          method: 'PATCH',
          body: {
            cover: row.remote.id
          }
        });
        pack.cover = row.remote.id;
        toast(__sferaText("\u041E\u0431\u043B\u043E\u0436\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430"));
      }));
      for (const [label, delta] of [['←', -1], ['→', 1]]) {
        const b = operation(label, async () => {
          [rows[i], rows[i + delta]] = [rows[i + delta], rows[i]];
          if (pack && rows.every(r => r.remote)) await api('/sticker-packs/' + pack.id, {
            method: 'PATCH',
            body: {
              order: rows.map(r => r.remote.id)
            }
          });
        });
        b.disabled = i + delta < 0 || i + delta >= rows.length;
        actions.append(b);
      }
      actions.append(operation(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C"), async () => {
        if (row.remote) {
          if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0442\u0438\u043A\u0435\u0440?"), __sferaText("\u0412 \u0441\u0442\u0430\u0440\u044B\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u0445 \u043E\u043D \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F.")))) return;
          await api('/stickers/' + row.remote.id, {
            method: 'DELETE'
          });
        }
        rows.splice(i, 1);
      }));
      card.append(preview, output);
      if (i === selectedRow) {
        card.classList.add('is-selected');
        panel.append(C.el('strong', null, __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 ") + (i + 1)), C.el('small', null, __sferaText("\u042D\u043C\u043E\u0434\u0437\u0438")), emoji, details, actions);
      }
      if (row.remote?.id === pack?.cover) card.classList.add('is-cover');
      grid.append(card);
    });
    body.append(grid);
    if (rows.length) body.append(panel);
    if (type === 'static') body.append(C.el('p', 'ui-group-hint', __sferaText("\xAB\u0423\u0431\u0440\u0430\u0442\u044C \u0444\u043E\u043D\xBB \u0443\u0434\u0430\u043B\u044F\u0435\u0442 \u043F\u043E\u0445\u043E\u0436\u0438\u0439 \u0446\u0432\u0435\u0442 \u043E\u0442 \u043A\u0440\u0430\u0451\u0432 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F. \u041F\u043E\u043B\u0437\u0443\u043D\u043E\u043A \u0440\u0435\u0433\u0443\u043B\u0438\u0440\u0443\u0435\u0442 \u0447\u0443\u0432\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C; \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043A\u0440\u0430\u044F \u043F\u0435\u0440\u0435\u0434 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0435\u0439.")));else body.append(C.el('p', 'ui-group-hint', __sferaText("\xAB\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \xB7 3 \u0441\xBB \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442 \u043F\u0435\u0440\u0432\u044B\u0435 3 \u0441\u0435\u043A\u0443\u043D\u0434\u044B, \u0443\u043C\u0435\u043D\u044C\u0448\u0430\u0435\u0442 \u0445\u043E\u043B\u0441\u0442 \u0434\u043E 512 px \u0438 \u0447\u0430\u0441\u0442\u043E\u0442\u0443 \u0434\u043E 30 \u043A\u0430\u0434\u0440\u043E\u0432/\u0441. \u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F.")));
  }
  async function edit(existing = null) {
    selectedRow = 0;
    rules = rules || (await api('/sticker-rules'));
    pack = existing ? await api('/sticker-packs/' + existing) : null;
    type = pack?.type || 'static';
    rows = pack?.items.map(remote => ({
      remote,
      emoji: remote.emoji,
      status: __sferaText("\u0413\u043E\u0442\u043E\u0432\u043E")
    })) || [];
    editor?.close();
    editor = C.el('dialog', 'sticker-editor');
    editor.setAttribute('aria-label', pack ? __sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0430\u0431\u043E\u0440") : __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0430\u0431\u043E\u0440"));
    const header = C.el('header', 'sticker-editor-header');
    header.append(act(__sferaText("\u041D\u0430\u0437\u0430\u0434"), () => editor.close(), 'icon-button'), C.el('strong', null, pack ? __sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0430\u0431\u043E\u0440") : __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0430\u0431\u043E\u0440")));
    const name = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435"), pack?.name || '', 60);
    name.input.name = 'pack-name';
    const tabs = C.el('div', 'sticker-type-tabs');
    for (const [v, label] of [['static', __sferaText("\u0421\u0442\u0430\u0442\u0438\u0447\u043D\u044B\u0435")], ['animated', __sferaText("\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F")], ['video', __sferaText("\u0412\u0438\u0434\u0435\u043E")]]) {
      const b = act(label, async () => {
        if (rows.length && !(await C.confirmAction(__sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0442\u0438\u043F?"), __sferaText("\u041D\u0435\u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0431\u0443\u0434\u0443\u0442 \u0443\u0431\u0440\u0430\u043D\u044B \u0438\u0437 \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430."), __sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C")))) return;
        type = v;
        rows = [];
        for (const x of tabs.children) x.setAttribute('aria-pressed', String(x === b));
        render();
      });
      b.disabled = !!pack;
      b.setAttribute('aria-pressed', String(type === v));
      tabs.append(b);
    }
    const body = C.el('section', 'sticker-editor-body'),
      publish = act(__sferaText("\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C \u043D\u0430\u0431\u043E\u0440"), async () => {
        if (!rows.length) throw Error('Добавьте стикеры');
        await ensurePack();
        await api('/sticker-packs/' + pack.id, {
          method: 'PATCH',
          body: {
            name: name.input.value.trim()
          }
        });
        let bad = false;
        for (const row of rows) try {
          if (row.errors?.length && type === 'static') throw Error(row.errors.join(' · '));
          await storeRow(row);
        } catch (e) {
          row.errors = [__sferaError(e.message)];
          row.status = __sferaError(e.message);
          bad = true;
        }
        render();
        if (bad) throw Error('Исправьте отмеченные стикеры');
        const result = await post('/sticker-packs/' + pack.id + '/publish');
        editor.close();
        await show(result.id);
        refresh?.();
      }, 'primary sticker-publish');
    editor.append(header, name.wrapper, tabs, body, publish);
    document.body.append(editor);
    const currentEditor = editor;
    currentEditor.onclose = () => {
      cleanup();
      currentEditor.remove();
    };
    render();
    editor.showModal();
    name.input.focus();
  }
  async function show(id) {
    const p = await api('/sticker-packs/' + id),
      dialog = C.el('dialog', 'sticker-pack-dialog'),
      head = C.el('header', 'sticker-editor-header'),
      grid = C.el('div', 'sticker-pack-grid');
    head.append(C.el('strong', null, p.name), act(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C"), () => dialog.close(), 'icon-button'));
    for (const s of p.items) {
      const b = act(s.emoji, async () => {
        if (!state.active) throw Error('Сначала выберите переписку');
        await send(s);
        dialog.close();
      }, 'pack-sticker');
      b.textContent = '';
      b.dataset.stickerId = s.id;
      let held = false,
        holdTimer,
        startPoint;
      const sendClick = b.onclick;
      b.onclick = e => {
        if (held) {
          e.preventDefault();
          held = false;
          return;
        }
        return sendClick(e);
      };
      b.onpointerdown = e => {
        held = false;
        startPoint = {
          x: e.clientX,
          y: e.clientY
        };
        holdTimer = setTimeout(() => {
          held = true;
          favorite(s.id, true).then(() => toast(__sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 \u0432 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u043C"))).catch(e => toast(e.message));
        }, 550);
      };
      b.onpointermove = e => {
        if (startPoint && Math.hypot(e.clientX - startPoint.x, e.clientY - startPoint.y) > 10) {
          clearTimeout(holdTimer);
          held = true;
        }
      };
      b.onpointerup = b.onpointercancel = () => clearTimeout(holdTimer);
      const media = C.el(s.file.mime.startsWith('video/') ? 'video' : 'img');
      media.alt = s.emoji;
      media.draggable = false;
      if (media.tagName === 'VIDEO') {
        media.autoplay = true;
        media.loop = true;
        media.muted = true;
        media.playsInline = true;
      }
      b.append(media);
      grid.append(b);
      sferaViewer.access(s.file.id).then(url => media.src = url).catch(() => {});
      b.oncontextmenu = guard(async e => {
        e.preventDefault();
        clearTimeout(holdTimer);
        held = true;
        await favorite(s.id, true);
        toast(__sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 \u0432 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u043C"));
      });
    }
    const actions = C.el('div', 'pack-actions');
    if (p.published) {
      actions.append(act(p.installed ? __sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u043D\u0430\u0431\u043E\u0440") : __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u0430\u0431\u043E\u0440"), async () => {
        await api('/sticker-packs/' + id + '/install', {
          method: p.installed ? 'DELETE' : 'PUT'
        });
        dialog.close();
        refresh?.();
      }, 'primary'));
      actions.append(act(__sferaText("\u041F\u043E\u0434\u0435\u043B\u0438\u0442\u044C\u0441\u044F \u043D\u0430\u0431\u043E\u0440\u043E\u043C"), async () => {
        const link = location.origin + '/?stickers=' + id;
        if (state.active) {
          await post('/chats/' + state.active + '/messages', {
            text: __sferaText("\u041D\u0430\u0431\u043E\u0440 \xAB") + p.name + '»\n' + link,
            client_id: crypto.randomUUID()
          });
          await loadMessages();
          dialog.close();
        } else {
          await navigator.clipboard.writeText(link);
          toast(__sferaText("\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430"));
        }
      }));
    }
    if (p.owner === state.user.id) actions.append(act(__sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C"), () => {
      dialog.close();
      return edit(id);
    }));
    dialog.append(head, C.el('small', 'ui-group-hint', p.items.length + __sferaText(" \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432")), grid, actions);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
  async function send(s) {
    const uid = state.user.id,
      cid = state.active;
    if (!cid) throw Error('Выберите чат');
    const key = uid + ':recent-server-stickers';
    const recent = (await localStore.get(key)) || [];
    const result = await post('/chats/' + cid + '/messages', {
      stickerId: s.id,
      client_id: crypto.randomUUID()
    });
    await localStore.put(key, [s.id, ...recent.filter(x => x !== s.id)].slice(0, 60));
    if (state.user?.id === uid && state.active === cid && !state.messages.some(x => x.id === result.id)) {
      state.messages.push(result);
      renderMessages(true);
    }
    return result;
  }
  async function favorite(id, on) {
    await api('/stickers/' + id + '/favorite', {
      method: on ? 'PUT' : 'DELETE'
    });
    refresh?.();
  }
  const baseAttachment = attachmentHtml;
  attachmentHtml = a => a?.sticker && a.mime?.startsWith('video/') ? `<video class="attachment-sticker" data-file="${esc(a.id)}" data-sticker="${esc(a.stickerId || '')}" autoplay loop muted playsinline></video>` : baseAttachment(a);
  document.addEventListener('click', e => {
    const target = e.target.closest('.sticker-message img,.sticker-message video');
    if (!target) return;
    const m = state.messages.find(x => x.id === target.closest('[data-message]')?.dataset.message);
    if (!m?.attachment?.sticker) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (m.attachment.packId) show(m.attachment.packId).catch(e => toast(e.message));else toast(__sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 \u0438\u0437 \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u043E\u0433\u043E \u0438\u043B\u0438 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043D\u0430\u0431\u043E\u0440\u0430"));
  }, true);
  document.addEventListener('contextmenu', e => {
    const row = e.target.closest('.sticker-message');
    const a = state.messages.find(x => x.id === row?.dataset.message)?.attachment;
    if (!a?.stickerId) return;
    queueMicrotask(() => {
      const menu = $('#message-menu');
      if (menu?.hidden === false) menu.append(act(__sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 \u0432 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), async () => {
        await favorite(a.stickerId, true);
        menu.hidden = true;
        toast(__sferaText("\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E"));
      }));
    });
  });
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    try {
      const url = new URL(link.href);
      if (url.origin === location.origin && url.searchParams.has('stickers')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        show(url.searchParams.get('stickers')).catch(e => toast(e.message));
      }
    } catch {}
  }, true);
  let offered = false;
  const baseStart = start;
  start = async function (...args) {
    const result = await baseStart(...args),
      id = new URL(location.href).searchParams.get('stickers');
    if (id && !offered && state.user) {
      offered = true;
      await show(id);
    }
    return result;
  };
  window.sferaStickers = {
    library,
    edit,
    show,
    send,
    favorite,
    onRefresh(fn) {
      refresh = fn;
    }
  };
})();
