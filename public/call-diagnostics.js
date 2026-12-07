// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents;
  let dispose = null,
    lastError = '';
  function explain(error) {
    const names = {
      NotAllowedError: __sferaText("\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443 \u0438\u043B\u0438 \u043A\u0430\u043C\u0435\u0440\u0435. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0434\u043E\u0441\u0442\u0443\u043F \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435."),
      PermissionDeniedError: __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443 \u0438 \u043A\u0430\u043C\u0435\u0440\u0435 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F."),
      NotFoundError: __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0438\u043B\u0438 \u043A\u0430\u043C\u0435\u0440\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B. \u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435."),
      NotReadableError: __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0438\u043B\u0438 \u043A\u0430\u043C\u0435\u0440\u0430 \u0437\u0430\u043D\u044F\u0442\u044B \u0434\u0440\u0443\u0433\u043E\u0439 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u043E\u0439. \u0417\u0430\u043A\u0440\u043E\u0439\u0442\u0435 \u0435\u0451 \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435."),
      OverconstrainedError: __sferaText("\u0412\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0440\u0443\u0433\u043E\u0435."),
      AbortError: __sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u043E. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u043E\u043F\u044B\u0442\u043A\u0443.")
    };
    return names[error?.name] || (!navigator.onLine ? __sferaText("\u041D\u0435\u0442 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u043A \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0441\u0435\u0442\u044C.") : error?.message || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043D\u0430\u0447\u0430\u0442\u044C \u0437\u0432\u043E\u043D\u043E\u043A"));
  }
  function cleanup() {
    dispose?.();
    dispose = null;
  }
  function open() {
    cleanup();
    const d = C.el('dialog', 'diagnostics-dialog'),
      header = C.el('header', 'compact-panel-header'),
      title = C.el('h2', null, __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0437\u0432\u043E\u043D\u043A\u0430")),
      close = C.button(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443"), () => cleanup(), 'icon-button');
    close.append(C.glyph('close'));
    header.append(title, close);
    d.append(header);
    const body = C.el('div', 'diagnostics-body'),
      hint = C.el('p', 'ui-group-hint', __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0438 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435. \u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0443 \u043C\u043E\u0436\u043D\u043E \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0432 \u043B\u044E\u0431\u043E\u0439 \u043C\u043E\u043C\u0435\u043D\u0442.")),
      result = C.el('p', 'diagnostics-result');
    result.setAttribute('role', 'status');
    body.append(hint);
    if (lastError) body.append(C.group(__sferaText("\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u043E\u0448\u0438\u0431\u043A\u0430"), [C.el('p', 'ui-group-hint', lastError)]));
    const meter = C.el('meter', 'microphone-meter');
    meter.min = 0;
    meter.max = 100;
    meter.value = 0;
    meter.setAttribute('aria-label', __sferaText("\u0423\u0440\u043E\u0432\u0435\u043D\u044C \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0430"));
    const video = C.el('video', 'diagnostics-video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.hidden = true;
    const micSelect = C.el('select'),
      cameraSelect = C.el('select');
    micSelect.setAttribute('aria-label', __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438"));
    cameraSelect.setAttribute('aria-label', __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438"));
    let audio,
      media,
      context,
      frame,
      epoch = 0,
      stopped = false;
    function stop() {
      epoch++;
      audio?.getTracks().forEach(t => t.stop());
      media?.getTracks().forEach(t => t.stop());
      audio = media = null;
      void context?.close();
      context = null;
      cancelAnimationFrame(frame);
      meter.value = 0;
      video.srcObject = null;
      video.hidden = true;
    }
    const finish = () => {
      if (stopped) return;
      stopped = true;
      stop();
      if (dispose === finish) dispose = null;
      if (d.open) d.close();
      d.remove();
      document.removeEventListener('visibilitychange', visibility);
    };
    dispose = finish;
    const visibility = () => {
      if (document.hidden) {
        stop();
        result.textContent = __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u043F\u0440\u0438 \u0441\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u043D\u0438\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F.");
      }
    };
    document.addEventListener('visibilitychange', visibility);
    async function devices() {
      const all = await navigator.mediaDevices.enumerateDevices();
      for (const [select, kind] of [[micSelect, 'audioinput'], [cameraSelect, 'videoinput']]) {
        const selected = select.value;
        select.replaceChildren(new Option(__sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), ''));
        all.filter(x => x.kind === kind).forEach((x, i) => select.add(new Option(x.label || __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E ") + (i + 1), x.deviceId)));
        select.value = selected;
      }
    }
    async function test(kind) {
      if (state.call) throw Error('Проверка доступна после завершения звонка');
      stop();
      const generation = epoch;
      result.textContent = __sferaText("\u041E\u0436\u0438\u0434\u0430\u0435\u043C \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u2026");
      try {
        const selected = kind === 'audio' ? micSelect.value : cameraSelect.value;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: kind === 'audio' ? selected ? {
            deviceId: {
              exact: selected
            }
          } : true : false,
          video: kind === 'video' ? selected ? {
            deviceId: {
              exact: selected
            }
          } : {
            facingMode: 'user'
          } : false
        });
        if (stopped || generation !== epoch) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        if (kind === 'video') media = stream;else audio = stream;
        await devices();
        if (stopped || generation !== epoch) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        if (kind === 'video') {
          media = stream;
          video.srcObject = stream;
          video.hidden = false;
          await video.play();
          result.textContent = __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442. \u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u043D\u0438\u043A\u0443\u0434\u0430 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F.");
        } else {
          audio = stream;
          context = new AudioContext();
          await context.resume();
          const source = context.createMediaStreamSource(stream),
            analyser = context.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const data = new Uint8Array(analyser.fftSize);
          let peak = 0;
          const draw = () => {
            if (stopped || generation !== epoch) return;
            analyser.getByteTimeDomainData(data);
            const rms = Math.sqrt(data.reduce((sum, x) => sum + ((x - 128) / 128) ** 2, 0) / data.length);
            meter.value = Math.min(100, Math.round(rms * 350));
            peak = Math.max(peak, meter.value);
            result.textContent = peak > 3 ? __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0437\u0432\u0443\u043A. \u0413\u043E\u0432\u043E\u0440\u0438\u0442\u0435 \u2014 \u0438\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0443\u0440\u043E\u0432\u0435\u043D\u044C.") : __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D. \u041F\u0440\u043E\u0438\u0437\u043D\u0435\u0441\u0438\u0442\u0435 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0441\u043B\u043E\u0432.");
            frame = requestAnimationFrame(draw);
          };
          draw();
        }
      } catch (e) {
        if (generation === epoch && !stopped) {
          stop();
          result.textContent = explain(e);
        }
      }
    }
    function button(label, fn) {
      const b = C.button(label, fn, 'secondary');
      b.textContent = label;
      return b;
    }
    body.append(C.group(__sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D"), [micSelect, meter, button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D"), () => test('audio'))]), C.group(__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), [cameraSelect, video, button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043A\u0430\u043C\u0435\u0440\u0443"), () => test('video'))]));
    body.append(C.group(__sferaText("\u0414\u0438\u043D\u0430\u043C\u0438\u043A"), [button(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u0442\u0435\u0441\u0442\u043E\u0432\u044B\u0439 \u0437\u0432\u0443\u043A"), async () => {
      stop();
      if (state.call) throw Error('Завершите звонок перед проверкой');
      context = new AudioContext();
      await context.resume();
      const tone = context.createOscillator(),
        gain = context.createGain();
      tone.frequency.value = 660;
      gain.gain.setValueAtTime(.12, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .65);
      tone.connect(gain).connect(context.destination);
      tone.start();
      tone.stop(context.currentTime + .7);
      result.textContent = __sferaText("\u0415\u0441\u043B\u0438 \u0432\u044B \u0441\u043B\u044B\u0448\u0438\u0442\u0435 \u0441\u0438\u0433\u043D\u0430\u043B, \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0439 \u0432\u044B\u0445\u043E\u0434 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442. \u041F\u0440\u0438 \u0442\u0438\u0448\u0438\u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u0443\u044E \u0433\u0430\u0440\u043D\u0438\u0442\u0443\u0440\u0443.");
    })]));
    const network = C.el('p', 'ui-group-hint', __sferaText("\u0421\u0432\u044F\u0437\u044C \u0435\u0449\u0451 \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u0430"));
    body.append(C.group(__sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435"), [network, button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0432\u044F\u0437\u044C"), async () => {
      network.textContent = __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u0441\u0432\u044F\u0437\u044C\u2026");
      const started = performance.now();
      try {
        const response = await fetch('/api/health', {
            cache: 'no-store',
            signal: AbortSignal.timeout(8000)
          }),
          data = await response.json();
        if (!response.ok || !data.ok) throw Error();
        network.textContent = __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \xB7 ") + Math.round(performance.now() - started) + __sferaText(" \u043C\u0441. ") + (state.ws?.readyState === WebSocket.OPEN ? __sferaText("\u041A\u0430\u043D\u0430\u043B \u0437\u0432\u043E\u043D\u043A\u043E\u0432 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D.") : __sferaText("\u041A\u0430\u043D\u0430\u043B \u0437\u0432\u043E\u043D\u043A\u043E\u0432 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F."));
      } catch {
        network.textContent = __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0438 \u0430\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430.");
      }
    })], __sferaText("\u042D\u0442\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C. \u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0437\u0432\u0443\u043A\u0430 \u0438 \u0432\u0438\u0434\u0435\u043E \u043E\u0446\u0435\u043D\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440\u0430.")));
    body.append(result, button(__sferaText("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443"), () => {
      stop();
      result.textContent = __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0438 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043E\u0441\u0432\u043E\u0431\u043E\u0436\u0434\u0435\u043D\u044B.");
    }));
    d.append(body);
    document.body.append(d);
    d.onclose = finish;
    d.oncancel = e => {
      e.preventDefault();
      finish();
    };
    d.showModal();
    close.focus();
    void devices().catch(() => {});
  }
  const showCall = callUI;
  callUI = function (...args) {
    cleanup();
    return showCall(...args);
  };
  const make = makePeer;
  makePeer = async function (...args) {
    cleanup();
    try {
      return await make(...args);
    } catch (e) {
      lastError = explain(e);
      throw Object.assign(new Error(lastError), {
        name: e.name
      });
    }
  };
  const call = beginCall;
  beginCall = async function (...args) {
    cleanup();
    try {
      return await call(...args);
    } catch (e) {
      lastError = explain(e);
      throw new Error(lastError);
    }
  };
  window.sferaDiagnostics = {
    open,
    explain,
    cleanup
  };
  const info = C.button(__sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F"), () => {
    const c = state.call,
      s = c?.linkStats;
    toast(s ? __sferaText("\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 ") + Math.round(s.rtt * 1000) + __sferaText(" \u043C\u0441 \xB7 \u043F\u043E\u0442\u0435\u0440\u0438 ") + (s.loss * 100).toFixed(1) + __sferaText("% \xB7 \u043A\u043E\u043B\u0435\u0431\u0430\u043D\u0438\u044F ") + Math.round(s.jitter * 1000) + __sferaText(" \u043C\u0441") : __sferaText("\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0441\u0432\u044F\u0437\u0438"));
  }, 'call-quality-info');
  info.append(C.glyph('info'), C.el('span', null, __sferaText("\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F")));
  $('.call-options').append(info);
})();
