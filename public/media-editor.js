// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
// JavaScript, public/media-editor.js, direct media gestures and local original-preserving export.
'use strict';

(() => {
  const C = UIComponents,
    M = SferaEditModel;
  let active = null;
  Object.assign(paths, {
    editCrop: 'M6 2v16h16 M2 6h16v16 M18 2v4 M2 18h4',
    editPen: 'm4 16-1 5 5-1L21 7l-6-6Z M13 3l6 6',
    editText: 'M4 5V3h16v2 M12 3v18 M8 21h8',
    editFace: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M8 9h.01 M16 9h.01 M8 14q4 5 8 0',
    editTune: 'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M10 15v6',
    editRotate: 'M20 8a8 8 0 1 0 1 7 M20 3v5h-5',
    editMirror: 'M12 2v20 M8 5 2 19h6Z M16 5l6 14h-6Z',
    editPlay: 'm9 5 11 7-11 7Z',
    editPause: 'M8 4v16 M16 4v16',
    editUndo: 'M4 10h10a6 6 0 0 1 0 12 M4 10l6-6 M4 10l6 6',
    editRedo: 'M20 10H10a6 6 0 0 0 0 12 M20 10l-6-6 M20 10l-6 6',
    editCover: 'M3 4h18v16H3Z M3 15l6-6 5 5 3-3 4 4 M16 8h.01',
    editQuality: 'M3 5h18v14H3Z M7 9v6 M11 9v6 M7 12h4 M15 9h2l2 3-2 3h-2Z',
    editDone: 'm5 12 4 4L19 6',
    editPlus: 'M12 4v16 M4 12h16'
  });
  const clone = value => structuredClone(value),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seconds = t => {
    t = Math.max(0, Number(t) || 0);
    return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  };
  const iconButton = (label, glyph, fn, cls = 'me-icon') => {
    const b = C.button(label, fn, cls);
    b.title = label;
    b.append(C.glyph(glyph));
    return b;
  };
  const textButton = (label, fn, cls = 'me-button') => {
    const b = C.button(label, fn, cls);
    b.textContent = label;
    return b;
  };
  function close(result = null) {
    const s = active;
    if (!s) return;
    if (s.exporting) {
      s.abort?.abort();
      return;
    }
    active = null;
    s.closed = true;
    cancelAnimationFrame(s.frame);
    s.node.pause?.();
    s.node.removeAttribute('src');
    s.node.load?.();
    s.thumbNode?.pause();
    s.thumbNode?.removeAttribute('src');
    s.thumbNode?.load();
    s.resizeOff?.();
    s.observer?.disconnect();
    s.dialog.close();
    s.dialog.remove();
    URL.revokeObjectURL(s.url);
    for (const url of s.assetURLs) URL.revokeObjectURL(url);
    s.resolve(result);
    s.opener?.isConnected && s.opener.focus({
      preventScroll: true
    });
  }
  function snapshot(s) {
    s.undo.push(clone(s.edit));
    if (s.undo.length > 40) s.undo.shift();
    s.redo = [];
  }
  function change(s, fn) {
    snapshot(s);
    fn(s.edit);
    s.edit = M.clean(s.edit, s.duration);
    draw(s);
    controls(s);
  }
  function previewEdit(s) {
    return s.tool === 'crop' ? {
      ...s.edit,
      crop: {
        x: 0,
        y: 0,
        w: 1,
        h: 1
      }
    } : s.edit;
  }
  function point(s, event) {
    const r = s.plane.getBoundingClientRect();
    return M.toSource((event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height, s.width, s.height, previewEdit(s));
  }
  function draw(s) {
    if (active !== s || !s.ready) return;
    const edit = previewEdit(s),
      d = M.dimensions(s.width, s.height, edit, 1600000),
      scale = Math.min(1, 1080 / Math.max(d.width, d.height));
    M.render(s.canvas, s.node, s.width, s.height, edit, {
      size: {
        width: Math.max(2, Math.round(d.width * scale)),
        height: Math.max(2, Math.round(d.height * scale))
      },
      images: s.images,
      draft: s.draft
    });
    const fit = Math.min((s.stage.clientWidth - 24) / d.width, (s.stage.clientHeight - 16) / d.height);
    s.plane.style.width = Math.max(2, Math.floor(d.width * fit)) + 'px';
    s.plane.style.height = Math.max(2, Math.floor(d.height * fit)) + 'px';
    s.plane.style.transform = `translate(${s.view.x}px,${s.view.y}px) scale(${s.view.scale})`;
    s.resolution.textContent = M.dimensions(s.width, s.height, s.edit).width + ' × ' + M.dimensions(s.width, s.height, s.edit).height;
    s.cropFrame.hidden = s.tool !== 'crop';
    if (s.tool === 'crop') {
      const c = s.edit.crop,
        points = [{
          x: c.x,
          y: c.y
        }, {
          x: c.x + c.w,
          y: c.y
        }, {
          x: c.x,
          y: c.y + c.h
        }, {
          x: c.x + c.w,
          y: c.y + c.h
        }].map(p => M.fromSource(p, s.width, s.height, edit)),
        xs = points.map(p => p.x),
        ys = points.map(p => p.y);
      s.cropBox = {
        x: Math.min(...xs),
        y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys)
      };
      Object.assign(s.cropFrame.style, {
        left: s.cropBox.x * 100 + '%',
        top: s.cropBox.y * 100 + '%',
        width: s.cropBox.w * 100 + '%',
        height: s.cropBox.h * 100 + '%'
      });
    }
    const layer = s.edit.layers[s.selected];
    s.layerFrame.hidden = !layer || s.tool === 'crop' || s.tool === 'draw';
    if (layer) {
      const p = M.fromSource(layer, s.width, s.height, edit),
        size = (layer.size || .08) * Math.min(s.width, s.height),
        ratio = s.plane.clientWidth / (edit.rotation % 180 ? s.height * edit.crop.h : s.width * edit.crop.w);
      Object.assign(s.layerFrame.style, {
        left: p.x * 100 + '%',
        top: p.y * 100 + '%',
        width: Math.max(24, size * ratio * (layer.type === 'text' ? Math.max(1, String(layer.text).length * .55) : 1)) + 'px',
        height: Math.max(24, size * ratio * 1.3) + 'px',
        transform: `translate(-50%,-50%) rotate(${(layer.angle || 0) + edit.rotation}deg)`
      });
    }
  }
  function controls(s) {
    if (!s.ready) return;
    s.undoButton.disabled = !s.undo.length || s.exporting;
    s.redoButton.disabled = !s.redo.length || s.exporting;
    s.apply.disabled = s.exporting;
    for (const b of s.tabs.children) b.disabled = s.exporting;
    s.dialog.dataset.busy = String(!!s.exporting);
    if (s.video) {
      const duration = s.duration || 1,
        start = s.edit.start / duration,
        end = s.edit.end / duration;
      s.track.style.setProperty('--trim-start', start * 100 + '%');
      s.track.style.setProperty('--trim-end', end * 100 + '%');
      s.trim.style.left = start * 100 + '%';
      s.trim.style.width = (end - start) * 100 + '%';
      s.leftHandle.style.left = start * 100 + '%';
      s.rightHandle.style.left = end * 100 + '%';
      const current = s.coverMode ? s.edit.coverTime : s.node.currentTime || 0;
      s.playhead.style.left = clamp(current / duration, 0, 1) * 100 + '%';
      s.clock.textContent = seconds(current) + ' / ' + seconds(s.edit.end - s.edit.start);
      s.play.replaceChildren(C.glyph(s.node.paused ? 'editPlay' : 'editPause'));
      s.play.setAttribute('aria-label', s.node.paused ? __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440") : __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440"));
      s.playhead.setAttribute('aria-label', s.coverMode ? __sferaText("\u041A\u0430\u0434\u0440 \u043E\u0431\u043B\u043E\u0436\u043A\u0438") : __sferaText("\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430"));
      for (const [el, value] of [[s.leftHandle, s.edit.start], [s.rightHandle, s.edit.end], [s.playhead, current]]) {
        el.setAttribute('aria-valuenow', value.toFixed(2));
        el.setAttribute('aria-valuetext', seconds(value));
        el.setAttribute('aria-valuemax', String(duration));
      }
      s.coverButton.classList.toggle('selected', s.coverMode);
      s.muteButton.setAttribute('aria-pressed', String(s.edit.mute));
      s.muteButton.setAttribute('aria-checked', String(s.edit.mute));
      s.muteButton.replaceChildren(C.glyph(s.edit.mute ? 'muted' : 'volume'));
      s.node.muted = s.edit.mute;
      s.qualityButton.dataset.value = s.edit.maxSide >= 1920 ? 'HD' : String(s.edit.maxSide);
    }
  }
  async function seek(node, time) {
    if (Math.abs(node.currentTime - time) < .03 && node.readyState >= 2) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Не удалось перейти к кадру')), 10000);
      node.addEventListener('seeked', () => {
        clearTimeout(timer);
        resolve();
      }, {
        once: true
      });
      node.currentTime = time;
    });
  }
  async function photo(s) {
    const output = document.createElement('canvas');
    M.render(output, s.node, s.width, s.height, s.edit, {
      images: s.images
    });
    const mime = s.file.type === 'image/png' ? 'image/png' : 'image/jpeg',
      blob = await new Promise(resolve => output.toBlob(resolve, mime, .93));
    if (!blob) throw Error('Не удалось создать отредактированное фото');
    return new File([blob], s.file.name.replace(/\.[^.]+$/, '') + '-edited.' + (mime === 'image/png' ? 'png' : 'jpg'), {
      type: mime
    });
  }
  async function video(s, signal) {
    const node = document.createElement('video'),
      output = document.createElement('canvas'),
      d = M.dimensions(s.width, s.height, s.edit);
    output.width = d.width;
    output.height = d.height;
    if (!output.captureStream || typeof MediaRecorder === 'undefined') throw Error('Эта версия WebView не поддерживает экспорт видео');
    const mime = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
    if (!mime) throw Error('Нет доступного кодировщика видео');
    node.playsInline = true;
    node.preload = 'auto';
    const audio = s.edit.mute ? null : new AudioContext(),
      chunks = [];
    let stream, recorder, animation, timer, source;
    try {
      if (audio) await audio.resume();
      await new Promise((r, j) => {
        const timeout = setTimeout(() => j(Error('Не удалось открыть видео для экспорта')), 15000);
        node.onloadeddata = () => {
          clearTimeout(timeout);
          r();
        };
        node.onerror = () => {
          clearTimeout(timeout);
          j(Error('Не удалось декодировать видео'));
        };
        node.src = s.url;
      });
      if (audio) {
        source = audio.createMediaElementSource(node);
        const dest = audio.createMediaStreamDestination();
        source.connect(dest);
        s.audioDestination = dest;
      }
      await seek(node, s.edit.start);
      node.muted = false;
      node.playbackRate = 1;
      M.render(output, node, s.width, s.height, s.edit, {
        images: s.images
      });
      stream = output.captureStream(30);
      if (audio) for (const track of s.audioDestination.stream.getAudioTracks()) stream.addTrack(track);
      recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: Math.min(16000000, Math.max(600000, d.width * d.height * 4)),
        audioBitsPerSecond: 128000
      });
      await new Promise(async (resolve, reject) => {
        let finished = false;
        const stop = error => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          cancelAnimationFrame(animation);
          node.pause();
          if (recorder.state !== 'inactive') {
            recorder.addEventListener('stop', () => error ? reject(error) : resolve(), {
              once: true
            });
            recorder.stop();
          } else error ? reject(error) : resolve();
        };
        const cancel = () => stop(Object.assign(Error('Экспорт отменён'), {
          name: 'AbortError'
        }));
        signal.addEventListener('abort', cancel, {
          once: true
        });
        recorder.ondataavailable = e => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onerror = e => stop(e.error || Error('Ошибка кодирования'));
        node.onended = () => stop();
        function frame() {
          if (finished) return;
          M.render(output, node, s.width, s.height, s.edit, {
            images: s.images
          });
          const progress = Math.max(0, Math.min(1, (node.currentTime - s.edit.start) / (s.edit.end - s.edit.start)));
          s.progress.value = progress;
          s.status.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u043D\u0438\u0435 \u0432\u0438\u0434\u0435\u043E \xB7 ") + Math.round(progress * 100) + '%';
          if (node.currentTime >= s.edit.end - .035) {
            stop();
            return;
          }
          animation = requestAnimationFrame(frame);
        }
        timer = setTimeout(() => stop(Error('Экспорт остановлен: воспроизведение не завершилось')), Math.max(30000, (s.edit.end - s.edit.start) * 1800 + 15000));
        recorder.start(250);
        try {
          await node.play();
          frame();
        } catch (e) {
          stop(e);
        }
        if (signal.aborted) cancel();
      });
      const blob = new Blob(chunks, {
        type: recorder.mimeType
      });
      if (blob.size < 100) throw Error('Кодировщик создал пустой файл');
      return new File([blob], s.file.name.replace(/\.[^.]+$/, '') + '-edited.' + (mime.startsWith('video/mp4') ? 'mp4' : 'webm'), {
        type: mime.split(';')[0]
      });
    } finally {
      clearTimeout(timer);
      cancelAnimationFrame(animation);
      node.onended = null;
      node.pause();
      if (recorder?.state !== 'inactive') recorder?.stop();
      stream?.getTracks().forEach(t => t.stop());
      source?.disconnect();
      node.removeAttribute('src');
      node.load();
      if (audio) {
        await audio.close();
        s.audioDestination = null;
      }
    }
  }
  async function apply(s) {
    if (!s.ready || s.exporting) return;
    s.exporting = true;
    s.dialog.dataset.busy = 'true';
    s.pendingSeek = null;
    s.node.pause?.();
    s.abort = new AbortController();
    s.progress.hidden = false;
    s.progress.value = 0;
    s.status.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u043D\u0438\u0435 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0444\u0430\u0439\u043B\u0430\u2026");
    s.apply.disabled = true;
    s.dialog.setAttribute('aria-busy', 'true');
    for (const control of s.dialog.querySelectorAll('button,input,textarea,select')) if (control !== s.dialog.querySelector('.me-header button')) control.disabled = true;
    try {
      let cover = null;
      if (s.video) {
        await seek(s.node, s.edit.coverTime);
        const canvas = document.createElement('canvas'),
          d = M.dimensions(s.width, s.height, s.edit),
          scale = 160 / Math.max(d.width, d.height);
        M.render(canvas, s.node, s.width, s.height, s.edit, {
          size: {
            width: Math.max(2, Math.round(d.width * scale)),
            height: Math.max(2, Math.round(d.height * scale))
          },
          images: s.images
        });
        cover = canvas.toDataURL('image/jpeg', .65);
      }
      const file = s.video ? await video(s, s.abort.signal) : await photo(s);
      if (s.abort.signal.aborted) throw Error('Экспорт отменён');
      file.sferaDuration = s.video ? s.edit.end - s.edit.start : undefined;
      s.exporting = false;
      close({
        file,
        caption: s.caption.value,
        edit: clone(s.edit),
        assets: [...s.images.entries()].map(([id, img]) => ({
          id,
          src: img.src
        })),
        cover
      });
    } catch (e) {
      if (s.discard) {
        s.exporting = false;
        close();
        return;
      }
      s.status.textContent = e.name === 'AbortError' ? __sferaText("\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \u043E\u0442\u043C\u0435\u043D\u0451\u043D; \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D") : __sferaError(e.message);
      s.exporting = false;
      s.dialog.dataset.busy = 'false';
      s.dialog.removeAttribute('aria-busy');
      s.progress.hidden = true;
      for (const control of s.dialog.querySelectorAll('button,input,textarea,select')) control.disabled = false;
      controls(s);
    }
  }
  function previewSeek(s, time) {
    if (!s.ready || s.exporting) return;
    time = clamp(time, 0, s.duration);
    if (s.node.seeking) {
      s.pendingSeek = time;
      return;
    }
    s.node.currentTime = time;
  }
  function range(s, body, label, value, min, max, step, fn) {
    const wrap = C.el('label', 'me-control'),
      input = C.el('input'),
      out = C.el('output', null, String(value));
    input.type = 'range';
    Object.assign(input, {
      min,
      max,
      step,
      value
    });
    input.setAttribute('aria-label', label);
    let saved = false;
    input.oninput = () => {
      if (!saved) {
        snapshot(s);
        saved = true;
      }
      fn(Number(input.value));
      out.textContent = input.value;
      draw(s);
      controls(s);
    };
    input.onchange = input.onpointerup = input.onpointercancel = () => {
      saved = false;
      s.edit = M.clean(s.edit, s.duration);
      controls(s);
    };
    wrap.append(C.el('span', null, label), input, out);
    body.append(wrap);
    return input;
  }
  function palette(s, body, onChange) {
    const colors = C.el('div', 'me-palette');
    for (const color of ['#ffffff', '#141414', '#ff453a', '#ffb340', '#ffd60a', '#30d158', '#64d2ff', '#bf5af2']) {
      const b = C.button(__sferaText("\u0426\u0432\u0435\u0442 ") + color, () => {
        s.color = color;
        onChange?.(color);
        for (const item of colors.children) item.setAttribute('aria-pressed', String(item === b));
      }, 'me-swatch');
      b.style.setProperty('--swatch', color);
      b.setAttribute('aria-pressed', String(s.color === color));
      colors.append(b);
    }
    body.append(colors);
  }
  function tools(s) {
    const body = s.toolBody;
    body.replaceChildren();
    s.toolPanel.hidden = s.tool === 'preview';
    s.dialog.dataset.tool = s.tool;
    for (const b of s.tabs.children) b.setAttribute('aria-pressed', String(b.dataset.tool === s.tool));
    s.panelTitle.textContent = {
      crop: __sferaText("\u041A\u0430\u0434\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435"),
      adjust: __sferaText("\u0426\u0432\u0435\u0442 \u0438 \u0444\u0438\u043B\u044C\u0442\u0440\u044B"),
      draw: __sferaText("\u0420\u0438\u0441\u0443\u043D\u043E\u043A"),
      text: __sferaText("\u0422\u0435\u043A\u0441\u0442"),
      stickers: __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440\u044B"),
      quality: __sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0438\u0434\u0435\u043E")
    }[s.tool] || '';
    if (s.tool === 'preview') {
      draw(s);
      return;
    }
    if (s.tool === 'crop') {
      const presets = C.el('div', 'me-ratios');
      for (const [label, ratio] of [[__sferaText("\u0426\u0435\u043B\u0438\u043A\u043E\u043C"), 0], ['1:1', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['9:16', 9 / 16]]) {
        const b = textButton(label, () => change(s, e => {
          s.cropRatio = ratio ? e.rotation % 180 ? 1 / ratio : ratio : 0;
          if (!ratio) e.crop = {
            x: 0,
            y: 0,
            w: 1,
            h: 1
          };else {
            const w = Math.min(1, s.height * s.cropRatio / s.width),
              h = Math.min(1, s.width / s.cropRatio / s.height);
            e.crop = {
              x: (1 - w) / 2,
              y: (1 - h) / 2,
              w,
              h
            };
          }
          for (const item of presets.children) item.setAttribute('aria-pressed', String(item === b));
        }));
        b.setAttribute('aria-pressed', String(ratio === 0 && !s.cropRatio));
        presets.append(b);
      }
      const buttons = C.el('div', 'me-crop-actions');
      buttons.append(iconButton(__sferaText("\u041F\u043E\u0432\u043E\u0440\u043E\u0442 90\xB0"), 'editRotate', () => change(s, e => {
        e.rotation = (e.rotation + 90) % 360;
        s.cropRatio = 0;
      })), iconButton(__sferaText("\u041E\u0442\u0440\u0430\u0437\u0438\u0442\u044C \u2194"), 'editMirror', () => change(s, e => e.flipX = !e.flipX)), textButton(__sferaText("\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C"), () => change(s, e => {
        e.crop = {
          x: 0,
          y: 0,
          w: 1,
          h: 1
        };
        e.rotation = 0;
        e.flipX = e.flipY = false;
        s.cropRatio = 0;
      })));
      body.append(presets, buttons);
    }
    if (s.tool === 'adjust') {
      const options = C.el('div', 'me-adjust-choices');
      s.adjust = s.adjust || 'brightness';
      const settings = [['brightness', __sferaText("\u042F\u0440\u043A\u043E\u0441\u0442\u044C"), -.5, .5], ['contrast', __sferaText("\u041A\u043E\u043D\u0442\u0440\u0430\u0441\u0442"), .5, 1.5], ['saturation', __sferaText("\u041D\u0430\u0441\u044B\u0449\u0435\u043D\u043D\u043E\u0441\u0442\u044C"), 0, 2]],
        sliders = C.el('div', 'me-adjust-slider');
      for (const [key, label, min, max] of settings) {
        const b = textButton(label, () => {
          s.adjust = key;
          tools(s);
        });
        b.setAttribute('aria-pressed', String(key === s.adjust));
        options.append(b);
        if (key === s.adjust) range(s, sliders, label, s.edit[key], min, max, .01, v => s.edit[key] = v);
      }
      const filters = C.el('div', 'me-filters');
      for (const [id, label] of [['none', __sferaText("\u041E\u0440\u0438\u0433\u0438\u043D\u0430\u043B")], ['mono', __sferaText("\u0427/\u0411")], ['sepia', __sferaText("\u0421\u0435\u043F\u0438\u044F")], ['warm', __sferaText("\u0422\u0451\u043F\u043B\u044B\u0439")], ['cool', __sferaText("\u0425\u043E\u043B\u043E\u0434\u043D\u044B\u0439")]]) {
        const b = C.button(label, () => {
            change(s, e => e.filter = id);
            for (const item of filters.children) item.setAttribute('aria-pressed', String(item === b));
          }, 'me-filter'),
          preview = C.el('canvas');
        preview.width = 64;
        preview.height = 64;
        const ctx = preview.getContext('2d');
        ctx.filter = M.filter({
          ...s.edit,
          filter: id
        });
        const size = Math.min(s.width, s.height);
        ctx.drawImage(s.node, (s.width - size) / 2, (s.height - size) / 2, size, size, 0, 0, 64, 64);
        b.append(preview, C.el('span', null, label));
        b.setAttribute('aria-pressed', String(s.edit.filter === id));
        filters.append(b);
      }
      body.append(filters, options, sliders);
    }
    if (s.tool === 'draw') {
      palette(s, body);
      range(s, body, __sferaText("\u0422\u043E\u043B\u0449\u0438\u043D\u0430"), s.pen, 1, 40, 1, v => s.pen = v);
    }
    if (s.tool === 'text') {
      const existing = s.edit.layers[s.selected],
        field = C.field(__sferaText("\u0422\u0435\u043A\u0441\u0442 \u043D\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0438"), existing?.type === 'text' ? existing.text : '', 500, true);
      field.input.placeholder = __sferaText("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442");
      field.input.rows = 1;
      field.input.setAttribute('aria-label', __sferaText("\u0422\u0435\u043A\u0441\u0442 \u043D\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0438"));
      const row = C.el('div', 'me-text-row'),
        add = iconButton(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0442\u0435\u043A\u0441\u0442"), 'editDone', () => {
          if (!field.input.value.trim()) return;
          change(s, e => {
            if (existing?.type === 'text') existing.text = field.input.value;else {
              e.layers.push({
                type: 'text',
                text: field.input.value,
                color: s.color,
                x: .5,
                y: .5,
                size: .08,
                bold: true
              });
              s.selected = e.layers.length - 1;
            }
          });
          field.input.blur();
          tools(s);
        });
      row.append(field.input, add);
      body.append(row);
      palette(s, body, color => {
        const l = s.edit.layers[s.selected];
        if (l?.type === 'text') change(s, () => l.color = color);
      });
      const style = C.el('div', 'me-text-styles');
      style.append(textButton(__sferaText("\u0416\u0438\u0440\u043D\u044B\u0439"), () => {
        const l = s.edit.layers[s.selected];
        if (l?.type === 'text') change(s, () => l.bold = !l.bold);
      }), textButton(__sferaText("\u041E\u0431\u0432\u043E\u0434\u043A\u0430"), () => {
        const l = s.edit.layers[s.selected];
        if (l?.type === 'text') change(s, () => l.outline = l.outline === false);
      }));
      body.append(style);
    }
    if (s.tool === 'stickers') {
      const emojis = C.el('div', 'me-emojis');
      for (const text of ['❤️', '🔥', '👍', '😂', '⭐', '🎉', '😎', '💜', '🐱', '🚀', '❗', '✅']) emojis.append(textButton(text, () => {
        change(s, e => {
          e.layers.push({
            type: 'text',
            text,
            color: '#ffffff',
            x: .5,
            y: .5,
            size: .14,
            outline: false
          });
          s.selected = e.layers.length - 1;
        });
        choose(s, 'preview');
      }));
      const input = C.el('input');
      input.type = 'file';
      input.accept = 'image/png,image/webp,image/jpeg';
      input.hidden = true;
      input.setAttribute('aria-label', __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0438\u043A\u0435\u0440 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430"));
      input.onchange = guard(async () => {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) throw Error('Стикер: до 4 МБ');
        const url = URL.createObjectURL(file),
          img = new Image();
        try {
          await new Promise((r, j) => {
            img.onload = r;
            img.onerror = j;
            img.src = url;
          });
          if (active !== s) return;
          const canvas = C.el('canvas'),
            scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          const saved = new Image();
          await new Promise(r => {
            saved.onload = r;
            saved.src = canvas.toDataURL('image/png');
          });
          if (active !== s) return;
          const id = crypto.randomUUID();
          s.images.set(id, saved);
          change(s, e => {
            e.layers.push({
              type: 'sticker',
              asset: id,
              x: .5,
              y: .5,
              size: .3
            });
            s.selected = e.layers.length - 1;
          });
          choose(s, 'preview');
        } finally {
          URL.revokeObjectURL(url);
        }
      });
      emojis.append(iconButton(__sferaText("\u0421\u0442\u0438\u043A\u0435\u0440 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430"), 'editPlus', () => input.click()));
      body.append(emojis, input);
    }
    if (s.tool === 'quality') {
      const options = C.el('div', 'me-quality-choices');
      for (const size of [480, 720, 1080, 1920, 4096]) {
        const b = textButton(size === 4096 ? __sferaText("\u0418\u0441\u0445\u043E\u0434\u043D\u043E\u0435") : String(size), () => {
          change(s, e => e.maxSide = size);
          tools(s);
        });
        b.setAttribute('aria-pressed', String(s.edit.maxSide === size));
        options.append(b);
      }
      body.append(options, s.resolution, C.el('p', 'me-hint', __sferaText("\u0420\u0430\u0437\u043C\u0435\u0440 \u043F\u043E \u0434\u043B\u0438\u043D\u043D\u043E\u0439 \u0441\u0442\u043E\u0440\u043E\u043D\u0435. \u0418\u0437\u043C\u0435\u043D\u0451\u043D\u043D\u0430\u044F \u043A\u043E\u043F\u0438\u044F \u0441\u043E\u0437\u0434\u0430\u0451\u0442\u0441\u044F \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435.")));
    }
    if (s.selected >= 0 && s.edit.layers[s.selected] && ['text', 'stickers'].includes(s.tool)) {
      body.append(iconButton(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0441\u043B\u043E\u0439"), 'trash', () => {
        change(s, e => e.layers.splice(s.selected, 1));
        s.selected = -1;
        tools(s);
      }));
    }
    draw(s);
  }
  function choose(s, tool) {
    if (s.exporting || !s.ready) return;
    s.node.pause?.();
    s.pendingSeek = null;
    s.view = {
      scale: 1,
      x: 0,
      y: 0
    };
    if (tool !== 'preview' && tool !== s.tool) {
      s.toolBase = clone(s.edit);
      s.toolUndo = s.undo.length;
      s.toolRedo = s.redo.length;
    }
    s.tool = tool;
    s.coverMode = false;
    s.selected = tool === 'text' ? s.selected : -1;
    tools(s);
    controls(s);
  }
  function timeline(s) {
    const box = C.el('section', 'me-filmstrip'),
      meta = C.el('div', 'me-filmstrip-meta'),
      track = C.el('div', 'me-track'),
      frames = C.el('div', 'me-frames'),
      selection = C.el('div', 'me-trim-selection'),
      left = C.el('div', 'me-trim-handle me-trim-left'),
      right = C.el('div', 'me-trim-handle me-trim-right'),
      playhead = C.el('div', 'me-playhead');
    s.track = track;
    s.frames = frames;
    s.trim = selection;
    s.leftHandle = left;
    s.rightHandle = right;
    s.playhead = playhead;
    s.clock = C.el('output', 'me-clock');
    s.play = iconButton(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440"), 'editPlay', async () => {
      if (s.node.paused) {
        if (s.node.currentTime >= s.edit.end - .05) await seek(s.node, s.edit.start);
        await s.node.play();
      } else s.node.pause();
      controls(s);
    });
    s.coverButton = textButton(__sferaText("\u041E\u0431\u043B\u043E\u0436\u043A\u0430"), () => {
      if (s.tool !== 'preview') choose(s, 'preview');
      s.coverMode = !s.coverMode;
      previewSeek(s, s.edit.coverTime);
      controls(s);
    }, 'me-cover-button');
    meta.append(s.play, s.clock, s.coverButton);
    for (const [el, label] of [[left, __sferaText("\u041D\u0430\u0447\u0430\u043B\u043E")], [right, __sferaText("\u041A\u043E\u043D\u0435\u0446")], [playhead, __sferaText("\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430")]]) {
      el.tabIndex = 0;
      el.role = 'slider';
      el.setAttribute('aria-label', label);
      el.setAttribute('aria-valuemin', '0');
      el.setAttribute('aria-orientation', 'horizontal');
      el.onkeydown = e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || s.exporting) return;
        e.preventDefault();
        const key = el === left ? 'start' : el === right ? 'end' : s.coverMode ? 'coverTime' : 'position',
          old = key === 'position' ? s.node.currentTime : s.edit[key],
          value = e.key === 'Home' ? 0 : e.key === 'End' ? s.duration : old + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : .1);
        if (key === 'start' || key === 'end') {
          snapshot(s);
          s.edit[key] = key === 'start' ? clamp(value, 0, s.edit.end - .1) : clamp(value, s.edit.start + .1, s.duration);
          s.edit.coverTime = clamp(s.edit.coverTime, s.edit.start, s.edit.end);
        } else if (key === 'coverTime') {
          snapshot(s);
          s.edit.coverTime = clamp(value, s.edit.start, s.edit.end);
        }
        previewSeek(s, key === 'position' ? clamp(value, s.edit.start, s.edit.end) : s.edit[key]);
        controls(s);
      };
    }
    track.append(frames, selection, left, right, playhead);
    box.append(meta, track);
    s.filmstrip = box;
    let drag = null;
    track.onpointerdown = e => {
      if (!s.ready || s.exporting) return;
      e.preventDefault();
      track.setPointerCapture(e.pointerId);
      s.node.pause();
      const rect = track.getBoundingClientRect(),
        time = clamp((e.clientX - rect.left) / rect.width, 0, 1) * s.duration,
        which = e.target.closest('.me-trim-left') ? 'start' : e.target.closest('.me-trim-right') ? 'end' : s.coverMode ? 'coverTime' : 'position';
      if (which !== 'position') snapshot(s);
      drag = {
        which
      };
      move(e);
    };
    function move(e) {
      if (!drag) return;
      const r = track.getBoundingClientRect(),
        time = clamp((e.clientX - r.left) / r.width, 0, 1) * s.duration,
        key = drag.which;
      if (key === 'start') s.edit.start = clamp(time, 0, s.edit.end - .1);else if (key === 'end') s.edit.end = clamp(time, s.edit.start + .1, s.duration);else if (key === 'coverTime') s.edit.coverTime = clamp(time, s.edit.start, s.edit.end);
      s.edit.coverTime = clamp(s.edit.coverTime, s.edit.start, s.edit.end);
      previewSeek(s, key === 'position' ? clamp(time, s.edit.start, s.edit.end) : s.edit[key]);
      controls(s);
    }
    track.onpointermove = move;
    track.onpointerup = track.onpointercancel = () => {
      drag = null;
      controls(s);
    };
    return box;
  }
  async function thumbnails(s) {
    const node = C.el('video');
    s.thumbNode = node;
    node.muted = true;
    node.playsInline = true;
    node.preload = 'auto';
    try {
      await new Promise((r, j) => {
        const timer = setTimeout(() => j(Error('Кадры недоступны')), 15000);
        node.onloadeddata = () => {
          clearTimeout(timer);
          r();
        };
        node.onerror = () => {
          clearTimeout(timer);
          j(Error('Кадры недоступны'));
        };
        node.src = s.url;
      });
      const count = clamp(Math.ceil(s.track.clientWidth / 38), 8, 16);
      for (let i = 0; i < count; i++) {
        if (active !== s) return;
        await seek(node, Math.min(s.duration - .02, s.duration * (i + .5) / count));
        if (active !== s) return;
        const canvas = C.el('canvas');
        canvas.width = 48;
        canvas.height = 56;
        const ctx = canvas.getContext('2d'),
          sw = node.videoWidth,
          sh = node.videoHeight,
          scale = Math.max(48 / sw, 56 / sh);
        ctx.drawImage(node, (48 - sw * scale) / 2, (56 - sh * scale) / 2, sw * scale, sh * scale);
        const img = C.el('img');
        img.alt = '';
        img.src = canvas.toDataURL('image/jpeg', .65);
        s.frames.append(img);
      }
    } catch {
      if (active === s) s.frames.dataset.unavailable = 'true';
    } finally {
      node.pause();
      node.removeAttribute('src');
      node.load();
    }
  }
  function gestures(s) {
    const pointers = new Map();
    let drag = null,
      pinch = null;
    const distance = points => Math.hypot(points[0].clientX - points[1].clientX, points[0].clientY - points[1].clientY),
      angle = points => Math.atan2(points[1].clientY - points[0].clientY, points[1].clientX - points[0].clientX) * 180 / Math.PI;
    s.plane.onpointerdown = e => {
      if (!s.ready || s.exporting) return;
      e.preventDefault();
      s.plane.setPointerCapture(e.pointerId);
      s.node.pause?.();
      pointers.set(e.pointerId, {
        clientX: e.clientX,
        clientY: e.clientY
      });
      const p = point(s, e);
      if (pointers.size === 2) {
        if (s.draft) {
          s.draft = null;
          drag = null;
        }
        const pts = [...pointers.values()];
        snapshot(s);
        pinch = {
          distance: distance(pts),
          angle: angle(pts),
          edit: clone(s.edit),
          view: {
            ...s.view
          },
          center: {
            x: (pts[0].clientX + pts[1].clientX) / 2,
            y: (pts[0].clientY + pts[1].clientY) / 2
          }
        };
        return;
      }
      if (s.tool === 'crop') {
        const handle = e.target.closest('[data-crop-handle]');
        if (!handle && !e.target.closest('.me-crop-frame')) return;
        snapshot(s);
        let edges = [];
        if (handle) {
          const b = s.cropBox,
            q = M.toSource(b.x + Number(handle.dataset.x) * b.w, b.y + Number(handle.dataset.y) * b.h, s.width, s.height, previewEdit(s)),
            c = s.edit.crop;
          for (const [a, start, end] of [['x', 'w', 'e'], ['y', 'n', 's']]) {
            const span = a === 'x' ? c.w : c.h;
            if (Math.abs(q[a] - c[a]) < span * .1) edges.push(start);else if (Math.abs(q[a] - c[a] - span) < span * .1) edges.push(end);
          }
        }
        drag = {
          kind: handle ? 'crop-size' : 'crop-move',
          p,
          crop: {
            ...s.edit.crop
          },
          edges
        };
      } else if (s.tool === 'draw') {
        s.draft = {
          type: 'path',
          color: s.color,
          width: s.pen / Math.min(s.width, s.height),
          points: [p]
        };
        drag = {
          kind: 'path'
        };
      } else {
        let best = -1,
          dist = .14;
        for (const [i, l] of s.edit.layers.entries()) if (l.type !== 'path') {
          const d = Math.hypot(l.x - p.x, l.y - p.y);
          if (d < dist) {
            dist = d;
            best = i;
          }
        }
        s.selected = best;
        if (best >= 0) {
          snapshot(s);
          drag = {
            kind: 'layer',
            index: best,
            dx: s.edit.layers[best].x - p.x,
            dy: s.edit.layers[best].y - p.y
          };
        } else if (s.view.scale > 1) drag = {
          kind: 'pan',
          x: e.clientX,
          y: e.clientY,
          view: {
            ...s.view
          }
        };
        draw(s);
      }
    };
    s.plane.onpointermove = e => {
      if (!pointers.has(e.pointerId) || s.exporting) return;
      pointers.set(e.pointerId, {
        clientX: e.clientX,
        clientY: e.clientY
      });
      if (pinch && pointers.size === 2) {
        const pts = [...pointers.values()],
          scale = distance(pts) / Math.max(1, pinch.distance),
          turn = angle(pts) - pinch.angle;
        if (s.tool === 'crop') {
          const c = pinch.edit.crop,
            w = clamp(c.w / scale, .05, 1),
            h = clamp(c.h / scale, .05, 1);
          s.edit.crop = {
            x: clamp(c.x + (c.w - w) / 2, 0, 1 - w),
            y: clamp(c.y + (c.h - h) / 2, 0, 1 - h),
            w,
            h
          };
        } else if (s.selected >= 0) {
          const l = s.edit.layers[s.selected],
            before = pinch.edit.layers[s.selected];
          l.size = clamp(before.size * scale, .02, 1);
          l.angle = (before.angle || 0) + turn;
        } else {
          s.view.scale = clamp(pinch.view.scale * scale, 1, 4);
          s.view.x = pinch.view.x + (pts[0].clientX + pts[1].clientX) / 2 - pinch.center.x;
          s.view.y = pinch.view.y + (pts[0].clientY + pts[1].clientY) / 2 - pinch.center.y;
        }
        draw(s);
        return;
      }
      if (!drag) return;
      const p = point(s, e);
      if (drag.kind === 'path') {
        if (s.draft.points.length < 5000) s.draft.points.push(p);
      } else if (drag.kind === 'layer') {
        const l = s.edit.layers[drag.index];
        l.x = clamp(p.x + drag.dx, 0, 1);
        l.y = clamp(p.y + drag.dy, 0, 1);
      } else if (drag.kind === 'crop-move') {
        s.edit.crop = {
          ...drag.crop,
          x: clamp(drag.crop.x + p.x - drag.p.x, 0, 1 - drag.crop.w),
          y: clamp(drag.crop.y + p.y - drag.p.y, 0, 1 - drag.crop.h)
        };
      } else if (drag.kind === 'crop-size') s.edit.crop = M.resizeCrop(drag.crop, p.x - drag.p.x, p.y - drag.p.y, drag.edges, s.cropRatio, s.width, s.height);else {
        s.view.x = drag.view.x + e.clientX - drag.x;
        s.view.y = drag.view.y + e.clientY - drag.y;
      }
      draw(s);
    };
    const finish = e => {
      pointers.delete(e.pointerId);
      if (drag?.kind === 'path' && s.draft) {
        snapshot(s);
        s.edit.layers.push(s.draft);
        s.draft = null;
      }
      drag = null;
      pinch = null;
      draw(s);
      controls(s);
    };
    s.plane.onpointerup = s.plane.onpointercancel = finish;
    s.canvas.ondblclick = () => {
      if (s.tool !== 'preview' || s.selected >= 0) return;
      s.view = {
        scale: s.view.scale > 1 ? 1 : 2,
        x: 0,
        y: 0
      };
      draw(s);
    };
  }
  async function open({
    file,
    edit = null,
    assets = [],
    caption = ''
  }) {
    if (active) throw Error('Редактор уже открыт');
    const video = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name),
      dialog = C.el('dialog', 'media-editor'),
      head = C.el('header', 'me-header'),
      stage = C.el('div', 'me-stage'),
      plane = C.el('div', 'me-media-plane'),
      canvas = C.el('canvas', 'me-canvas'),
      cropFrame = C.el('div', 'me-crop-frame'),
      layerFrame = C.el('div', 'me-layer-frame'),
      tabs = C.el('nav', 'me-tabs'),
      toolPanel = C.el('section', 'me-tool-panel'),
      panelHeader = C.el('header', 'me-panel-header'),
      toolBody = C.el('div', 'me-tool-body'),
      foot = C.el('footer', 'me-footer'),
      status = C.el('p', 'me-status'),
      progress = C.el('progress'),
      applyButton = iconButton(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), 'editDone', () => apply(s), 'me-apply'),
      node = C.el(video ? 'video' : 'img');
    let resolve;
    const promise = new Promise(r => resolve = r);
    const s = {
      dialog,
      node,
      stage,
      plane,
      canvas,
      cropFrame,
      layerFrame,
      tabs,
      toolPanel,
      video,
      file,
      url: URL.createObjectURL(file),
      edit: null,
      tool: 'preview',
      toolBody,
      status,
      progress,
      apply: applyButton,
      resolve,
      undo: [],
      redo: [],
      images: new Map(),
      assetURLs: [],
      ready: false,
      selected: -1,
      color: '#ffffff',
      pen: 8,
      cropRatio: 0,
      view: {
        scale: 1,
        x: 0,
        y: 0
      },
      opener: document.activeElement,
      resolution: C.el('output', 'me-resolution')
    };
    active = s;
    applyButton.disabled = true;
    dialog.setAttribute('aria-label', video ? __sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u043E\u0440 \u0432\u0438\u0434\u0435\u043E") : __sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u043E\u0440 \u0444\u043E\u0442\u043E"));
    const title = C.el('div', 'me-title');
    title.append(C.el('strong', null, video ? __sferaText("\u0412\u0438\u0434\u0435\u043E") : __sferaText("\u0424\u043E\u0442\u043E")), C.el('small', null, file.name));
    s.undoButton = iconButton(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435"), 'editUndo', () => {
      if (!s.undo.length) return;
      s.redo.push(clone(s.edit));
      s.edit = s.undo.pop();
      s.selected = -1;
      draw(s);
      tools(s);
      controls(s);
    });
    s.redoButton = iconButton(__sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435"), 'editRedo', () => {
      if (!s.redo.length) return;
      s.undo.push(clone(s.edit));
      s.edit = s.redo.pop();
      draw(s);
      tools(s);
      controls(s);
    });
    head.append(iconButton(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440"), 'close', () => close()), title, s.undoButton, s.redoButton);
    cropFrame.hidden = true;
    for (const [x, y] of [[0, 0], [.5, 0], [1, 0], [0, .5], [1, .5], [0, 1], [.5, 1], [1, 1]]) {
      const h = C.el('span', 'me-crop-handle');
      h.dataset.cropHandle = 'true';
      h.dataset.x = x;
      h.dataset.y = y;
      h.style.left = x * 100 + '%';
      h.style.top = y * 100 + '%';
      cropFrame.append(h);
    }
    for (const axis of ['x', 'y']) for (const pos of [1 / 3, 2 / 3]) {
      const line = C.el('span', 'me-grid-line ' + axis);
      line.style[axis === 'x' ? 'left' : 'top'] = pos * 100 + '%';
      cropFrame.append(line);
    }
    layerFrame.hidden = true;
    plane.append(canvas, cropFrame, layerFrame);
    stage.append(plane);
    status.setAttribute('role', 'status');
    progress.max = 1;
    progress.hidden = true;
    s.panelTitle = C.el('h2');
    panelHeader.append(iconButton(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442"), 'close', () => {
      s.edit = clone(s.toolBase);
      s.undo = s.undo.slice(0, s.toolUndo);
      s.redo = [];
      choose(s, 'preview');
    }), s.panelTitle, iconButton(__sferaText("\u041F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442"), 'editDone', () => choose(s, 'preview')));
    toolPanel.append(panelHeader, toolBody);
    toolPanel.hidden = true;
    const toolbar = [['crop', __sferaText("\u041A\u0430\u0434\u0440"), 'editCrop'], ['draw', __sferaText("\u0420\u0438\u0441\u0443\u043D\u043E\u043A"), 'editPen'], ['text', __sferaText("\u0422\u0435\u043A\u0441\u0442"), 'editText'], ['stickers', __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440\u044B"), 'editFace'], ['adjust', __sferaText("\u0426\u0432\u0435\u0442"), 'editTune']];
    for (const [id, label, glyph] of toolbar) {
      const b = iconButton(label, glyph, () => choose(s, s.tool === id ? 'preview' : id));
      b.dataset.tool = id;
      tabs.append(b);
    }
    if (video) {
      s.qualityButton = iconButton(__sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E"), 'editQuality', () => choose(s, s.tool === 'quality' ? 'preview' : 'quality'));
      s.qualityButton.classList.add('me-quality-button');
      s.qualityButton.dataset.tool = 'quality';
      s.muteButton = iconButton(__sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u0437\u0432\u0443\u043A \u0438\u0437 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u043C\u043E\u0433\u043E \u0432\u0438\u0434\u0435\u043E"), 'volume', () => change(s, e => e.mute = !e.mute));
      s.muteButton.setAttribute('role', 'switch');
      tabs.append(s.qualityButton, s.muteButton);
      node.playsInline = true;
      node.preload = 'auto';
      node.muted = true;
      node.ontimeupdate = () => {
        if (!s.exporting && node.currentTime >= s.edit.end - .02) node.pause();
        draw(s);
        controls(s);
      };
      node.onseeked = () => {
        if (s.pendingSeek !== null && s.pendingSeek !== undefined) {
          const time = s.pendingSeek;
          s.pendingSeek = null;
          if (Math.abs(node.currentTime - time) > .03) {
            node.currentTime = time;
            return;
          }
        }
        draw(s);
        controls(s);
      };
    }
    s.caption = C.el('textarea', 'me-caption');
    s.caption.placeholder = __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u044C\u2026");
    s.caption.setAttribute('aria-label', __sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u044C \u043A \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044E"));
    s.caption.maxLength = 16000;
    s.caption.rows = 1;
    s.caption.value = caption;
    foot.append(s.caption, applyButton, progress, status);
    dialog.append(head, stage, toolPanel, ...(video ? [timeline(s)] : []), tabs, foot);
    document.body.append(dialog);
    dialog.oncancel = e => {
      e.preventDefault();
      if (s.tool !== 'preview' && !s.exporting) choose(s, 'preview');else close();
    };
    dialog.onclose = () => {
      if (active === s) close();
    };
    dialog.tabIndex = -1;
    dialog.showModal();
    dialog.focus({
      preventScroll: true
    });
    gestures(s);
    const resize = () => {
      dialog.style.setProperty('--me-viewport', Math.floor(window.visualViewport?.height || innerHeight) + 'px');
      dialog.style.setProperty('--me-top', Math.floor(window.visualViewport?.offsetTop || 0) + 'px');
      requestAnimationFrame(() => draw(s));
    };
    window.visualViewport?.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('scroll', resize);
    window.addEventListener('resize', resize);
    s.resizeOff = () => {
      window.visualViewport?.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('scroll', resize);
      window.removeEventListener('resize', resize);
    };
    s.observer = new ResizeObserver(() => draw(s));
    s.observer.observe(stage);
    resize();
    try {
      await new Promise((r, j) => {
        const timer = setTimeout(() => j(Error('Не удалось открыть медиа')), 15000);
        node[video ? 'onloadeddata' : 'onload'] = () => {
          clearTimeout(timer);
          r();
        };
        node.onerror = () => {
          clearTimeout(timer);
          j(Error('Формат не поддерживается редактором'));
        };
        node.src = s.url;
      });
      if (active !== s) return promise;
      s.width = node.videoWidth || node.naturalWidth;
      s.height = node.videoHeight || node.naturalHeight;
      s.duration = video && Number.isFinite(node.duration) ? node.duration : 0;
      if (!s.width || !s.height || s.width > 16384 || s.height > 16384) throw Error('Недопустимый размер изображения');
      s.edit = M.clean(edit || M.initial(s.duration), s.duration);
      for (const asset of assets) {
        const img = new Image();
        await new Promise((r, j) => {
          img.onload = r;
          img.onerror = j;
          img.src = asset.src;
        });
        s.images.set(asset.id, img);
      }
      s.ready = true;
      s.pendingSeek = null;
      if (video) node.currentTime = s.edit.start;
      choose(s, 'preview');
      draw(s);
      controls(s);
      if (video) {
        void thumbnails(s);
        const animate = () => {
          if (active !== s) return;
          if (!node.paused && !s.exporting) {
            draw(s);
            controls(s);
          }
          s.frame = requestAnimationFrame(animate);
        };
        animate();
      }
    } catch (e) {
      status.textContent = __sferaError(e.message);
      applyButton.disabled = true;
    }
    return promise;
  }
  window.sferaMediaEditor = {
    open,
    close,
    discard: () => {
      if (!active) return;
      active.discard = true;
      if (active.exporting) active.dialog.style.visibility = 'hidden';
      close();
    }
  };
})();
