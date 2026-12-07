// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents;
  window.sfera?.onResume?.(() => window.sferaResume?.());
  Object.assign(paths, {
    pause: 'M8 5v14 M16 5v14',
    play: 'm8 5 11 7-11 7Z',
    camera: 'M4 6h4l2-3h4l2 3h4v15H4Z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
  });
  const materialObserver = new MutationObserver(() => enhance());
  function enhance() {
    for (const panel of document.querySelectorAll('.media-preview-item')) {
      const audio = panel.querySelector('audio');
      if (!audio || audio.closest('.voice-player')) continue;
      const template = document.createElement('template');
      template.innerHTML = sferaPlayback.markup({
        name: __sferaText("\u0410\u0443\u0434\u0438\u043E\u0437\u0430\u043F\u0438\u0441\u044C")
      });
      const player = template.content.firstElementChild;
      audio.before(player);
      player.querySelector('audio').replaceWith(audio);
      audio.controls = false;
      sferaPlayback.mount(player);
    }
    for (const player of document.querySelectorAll('.voice-player')) {
      const audio = player.querySelector('audio');
      if (!audio || audio.dataset.modern) return;
      audio.dataset.modern = '1';
      audio.addEventListener('play', () => player.classList.add('is-playing'));
      audio.addEventListener('pause', () => player.classList.remove('is-playing'));
      audio.addEventListener('ended', () => player.classList.remove('is-playing'));
    }
    for (const b of document.querySelectorAll('.profile-screen>.media-actions button')) {
      if (b.dataset.modern) continue;
      const name = b.textContent,
        ic = {
          [__sferaText("\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C")]: 'chat',
          [__sferaText("\u041F\u043E\u0437\u0432\u043E\u043D\u0438\u0442\u044C")]: 'phone',
          [__sferaText("\u0412\u0438\u0434\u0435\u043E\u0437\u0432\u043E\u043D\u043E\u043A")]: 'video',
          [__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C")]: 'compose'
        }[name];
      if (ic) {
        b.prepend(C.glyph(ic));
        b.dataset.modern = '1';
      }
    }
  }
  materialObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
  enhance();
  let hold = null,
    start = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e.target.closest('button,input,textarea,a,video,audio')) return;
    const row = e.target.closest('[data-message]');
    if (!row) return;
    start = {
      x: e.clientX,
      y: e.clientY
    };
    hold = setTimeout(() => {
      messageMenu({
        clientX: start.x,
        clientY: start.y
      }, row.dataset.message);
      navigator.vibrate?.(20);
      hold = null;
    }, 550);
  });
  document.addEventListener('pointermove', e => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) clearTimeout(hold);
  });
  for (const event of ['pointerup', 'pointercancel', 'contextmenu']) document.addEventListener(event, () => clearTimeout(hold));
  const baseMake = makePeer;
  makePeer = async function (call, video) {
    await baseMake(call, video);
    if (state.call !== call || !call.pc) return;
    document.querySelector('.call-device-controls')?.remove();
    const devices = await navigator.mediaDevices.enumerateDevices();
    if (state.call !== call) return;
    const box = C.el('div', 'call-device-controls');
    for (const [kind, label, trackKind] of [['audioinput', __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D"), 'audio'], ['videoinput', __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), 'video'], ['audiooutput', __sferaText("\u0414\u0438\u043D\u0430\u043C\u0438\u043A"), 'output']]) {
      if (kind === 'videoinput' && !video || kind === 'audiooutput' && !$('#remote-video').setSinkId) continue;
      const options = devices.filter(d => d.kind === kind);
      if (options.length < 2 || kind === 'audiooutput') continue;
      const field = C.el('label', null, label),
        select = C.el('select');
      select.setAttribute('aria-label', label);
      for (const [i, d] of options.entries()) {
        const opt = C.el('option', null, /facing front/i.test(d.label) ? __sferaText("\u0424\u0440\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u0430\u044F \u043A\u0430\u043C\u0435\u0440\u0430") : /facing back|facing rear/i.test(d.label) ? __sferaText("\u041E\u0441\u043D\u043E\u0432\u043D\u0430\u044F \u043A\u0430\u043C\u0435\u0440\u0430") : d.label?.replace(/^(Default|Communications) - /i, '').replace(/\b(camera|microphone) \d+,?\s*/gi, '') || label);
        opt.value = d.deviceId;
        select.append(opt);
      }
      const track = call.stream.getTracks().find(t => t.kind === trackKind);
      select.value = track?.getSettings().deviceId || options[0].deviceId;
      select.onchange = guard(async () => {
        select.disabled = true;
        try {
          if (trackKind === 'output') {
            await $('#remote-video').setSinkId(select.value);
            return;
          }
          const replacement = await navigator.mediaDevices.getUserMedia({
            audio: trackKind === 'audio' ? {
              deviceId: {
                exact: select.value
              }
            } : false,
            video: trackKind === 'video' ? {
              deviceId: {
                exact: select.value
              }
            } : false
          });
          if (state.call !== call) {
            replacement.getTracks().forEach(t => t.stop());
            return;
          }
          const next = replacement.getTracks()[0],
            sender = call.pc.getSenders().find(s => s.track?.kind === trackKind),
            old = sender?.track;
          if (!sender) {
            next.stop();
            return;
          }
          next.enabled = old.enabled;
          await sender.replaceTrack(next);
          call.stream.removeTrack(old);
          call.stream.addTrack(next);
          old.stop();
          $('#local-video').srcObject = call.stream;
        } finally {
          select.disabled = false;
        }
      });
      field.append(select);
      box.append(field);
    }
    const qualityLabel = C.el('label', null, __sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0438\u0434\u0435\u043E")),
      quality = C.el('select');
    quality.setAttribute('aria-label', __sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0438\u0434\u0435\u043E"));
    for (const [value, title] of [['auto', __sferaText("\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438")], ['low', __sferaText("\u042D\u043A\u043E\u043D\u043E\u043C\u0438\u044F \u0442\u0440\u0430\u0444\u0438\u043A\u0430")], ['high', __sferaText("\u0412\u044B\u0441\u043E\u043A\u043E\u0435")]]) {
      const opt = C.el('option', null, title);
      opt.value = value;
      quality.append(opt);
    }
    quality.onchange = guard(async () => {
      const sender = call.pc.getSenders().find(s => s.track?.kind === 'video');
      if (!sender) return;
      const p = sender.getParameters();
      if (!p.encodings?.length) return;
      for (const e of p.encodings) {
        if (quality.value === 'auto') {
          delete e.maxBitrate;
          delete e.scaleResolutionDownBy;
        } else {
          e.maxBitrate = quality.value === 'low' ? 350000 : 2000000;
          e.scaleResolutionDownBy = quality.value === 'low' ? 2 : 1;
        }
      }
      await sender.setParameters(p);
    });
    if (video) {
      qualityLabel.append(quality);
      box.append(qualityLabel);
    }
    $('#call-dialog').append(box);
  };
})();
