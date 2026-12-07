// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    ui = window.sferaUI;
  let audioContext,
    audio,
    timer,
    epoch = 0,
    previewTimer;
  const options = () => {
    try {
      return JSON.parse(localStorage.getItem('sfera.calls') || '{}');
    } catch {
      return {};
    }
  };
  const save = (key, value) => localStorage.setItem('sfera.calls', JSON.stringify({
    ...options(),
    [key]: value
  }));
  function stopSound() {
    epoch++;
    clearInterval(timer);
    clearTimeout(previewTimer);
    audio?.pause();
    audio = null;
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
  }
  async function callSound(type) {
    stopSound();
    const generation = epoch,
      o = options();
    if (o.enabled === false) return;
    const volume = (o.volume ?? 70) / 100;
    if (type === 'incoming' && o.tone === 'custom') {
      const blob = await localStore.get('device:ringtone');
      if (generation !== epoch) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        audio = new Audio(url);
        audio.loop = true;
        audio.volume = volume;
        audio.onloadeddata = () => URL.revokeObjectURL(url);
        try {
          await audio.play();
          return;
        } catch {
          URL.revokeObjectURL(url);
        }
      }
    }
    if (generation !== epoch) return;
    audioContext = new AudioContext();
    await audioContext.resume().catch(() => {});
    if (generation !== epoch) return;
    const ctx = audioContext;
    function tone(freq, at, duration) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t = ctx.currentTime + at;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume * .12, t + .02);
      gain.gain.setValueAtTime(volume * .12, t + duration - .03);
      gain.gain.linearRampToValueAtTime(0, t + duration);
      osc.start(t);
      osc.stop(t + duration);
    }
    function cycle() {
      if (type === 'outgoing') {
        tone(425, 0, 1);
        return;
      }
      const notes = o.tone === 'soft' ? [523, 659, 784] : o.tone === 'bell' ? [880, 1175, 880] : [660, 880, 660, 880];
      notes.forEach((f, i) => tone(f, i * .22, .2));
    }
    cycle();
    timer = setInterval(cycle, type === 'outgoing' ? 4000 : 2800);
  }
  function soundSettings() {
    const o = options();
    const select = C.el('select');
    select.setAttribute('aria-label', __sferaText("\u0420\u0438\u043D\u0433\u0442\u043E\u043D"));
    for (const [v, n] of [['classic', __sferaText("\u041A\u043B\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043A\u0438\u0439")], ['soft', __sferaText("\u041C\u0435\u043B\u043E\u0434\u0438\u044F")], ['bell', __sferaText("\u041A\u043E\u043B\u043E\u043A\u043E\u043B\u044C\u0447\u0438\u043A")], ['custom', o.name || __sferaText("\u0421\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0444\u0430\u0439\u043B")]]) {
      const opt = new Option(n, v);
      opt.selected = (o.tone || 'classic') === v;
      select.add(opt);
    }
    select.onchange = () => {
      stopSound();
      save('tone', select.value);
    };
    const picker = C.el('input');
    picker.type = 'file';
    picker.accept = 'audio/*';
    picker.hidden = true;
    picker.onchange = guard(async () => {
      const f = picker.files[0];
      if (!f) return;
      if (f.size > 10 * 1024 * 1024) throw Error('Рингтон: не больше 10 МБ');
      const url = URL.createObjectURL(f);
      try {
        const test = new Audio(url);
        await new Promise((ok, no) => {
          test.onloadedmetadata = ok;
          test.onerror = () => no(Error('Этот аудиоформат не поддерживается'));
        });
      } finally {
        URL.revokeObjectURL(url);
      }
      await localStore.put('device:ringtone', f);
      save('tone', 'custom');
      save('name', f.name);
      select.options[3].text = f.name;
      select.value = 'custom';
      toast(__sferaText("\u0420\u0438\u043D\u0433\u0442\u043E\u043D \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"));
    });
    return C.group(__sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"), [C.toggle(__sferaText("\u0417\u0432\u0443\u043A \u0432\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E \u0432\u044B\u0437\u043E\u0432\u0430 \u0438 \u0433\u0443\u0434\u043A\u0438"), o.enabled !== false, v => {
      save('enabled', v);
      if (!v) stopSound();
    }), C.slider(__sferaText("\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0437\u0432\u043E\u043D\u043A\u0430"), o.volume ?? 70, 0, 100, 5, v => save('volume', v), v => v + '%'), select, picker, C.row({
      label: __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0440\u0438\u043D\u0433\u0442\u043E\u043D"),
      icon: 'plus',
      action: () => picker.click()
    }), C.row({
      label: __sferaText("\u041F\u0440\u043E\u0441\u043B\u0443\u0448\u0430\u0442\u044C \u0440\u0438\u043D\u0433\u0442\u043E\u043D"),
      icon: 'volume',
      action: async () => {
        await callSound('incoming');
        previewTimer = setTimeout(stopSound, 6000);
      }
    }), C.row({
      label: __sferaText("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0437\u0432\u0443\u043A"),
      icon: 'close',
      action: stopSound
    }), C.row({
      label: __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0440\u0438\u043D\u0433\u0442\u043E\u043D"),
      icon: 'trash',
      action: async () => {
        if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0440\u0438\u043D\u0433\u0442\u043E\u043D?"), __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0441\u044F \u043A\u043B\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0437\u0432\u0443\u043A.")))) return;
        stopSound();
        await localStore.remove('device:ringtone');
        save('tone', 'classic');
        save('name', '');
        select.value = 'classic';
      }
    })], __sferaText("\u041C\u0435\u043B\u043E\u0434\u0438\u044F \u0438 \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E \u043D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435."));
  }
  function avatarSettings() {
    const photo = C.el('div', 'avatar-editor');
    photo.innerHTML = avatar(state.user.name, null, false, state.user.avatar);
    const input = C.el('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.hidden = true;
    input.onchange = guard(async () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 15 * 1024 * 1024) throw Error('Выберите изображение до 15 МБ');
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const side = Math.min(bmp.width, bmp.height);
      ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 256, 256);
      bmp.close();
      const value = canvas.toDataURL('image/jpeg', .8);
      const uid = state.user.id;
      photo.setAttribute('aria-busy', 'true');
      const progress = C.el('progress');
      progress.max = 1;
      photo.append(progress);
      let original, user;
      try {
        const upload = {
          id: crypto.randomUUID(),
          file
        };
        original = await sferaTransfers.send(upload, () => {
          progress.value = upload.progress || 0;
        });
        if (state.user?.id !== uid) return;
        user = await api('/me/avatar', {
          method: 'PUT',
          body: {
            avatar: value,
            original: original.id
          }
        });
      } finally {
        photo.removeAttribute('aria-busy');
        progress.remove();
      }
      if (state.user?.id !== uid) return;
      state.user = user;
      await localStore.put(uid + ':profile', user);
      photo.innerHTML = avatar(user.name, null, false, user.avatar);
      await refreshChats();
      toast(__sferaText("\u0410\u0432\u0430\u0442\u0430\u0440\u043A\u0430 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0430"));
    });
    return C.group(__sferaText("\u0410\u0432\u0430\u0442\u0430\u0440\u043A\u0430"), [photo, input, C.row({
      label: __sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u044E"),
      icon: 'user',
      action: () => input.click()
    }), C.row({
      label: __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0430\u0432\u0430\u0442\u0430\u0440\u043A\u0443"),
      icon: 'trash',
      action: async () => {
        if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0430\u0432\u0430\u0442\u0430\u0440\u043A\u0443?"), __sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u044F \u0438\u0441\u0447\u0435\u0437\u043D\u0435\u0442 \u043D\u0430 \u0432\u0441\u0435\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u0445.")))) return;
        state.user = await api('/me/avatar', {
          method: 'PUT',
          body: {
            avatar: ''
          }
        });
        await localStore.put(state.user.id + ':profile', state.user);
        photo.innerHTML = avatar(state.user.name);
        await refreshChats();
      }
    })], __sferaText("\u0412 \u0441\u043F\u0438\u0441\u043A\u0435 \u2014 \u043A\u0440\u0443\u0433\u043B\u0430\u044F \u043C\u0438\u043D\u0438\u0430\u0442\u044E\u0440\u0430. \u0418\u0441\u0445\u043E\u0434\u043D\u043E\u0435 \u0444\u043E\u0442\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u0434\u043B\u044F \u043F\u043E\u043B\u043D\u043E\u044D\u043A\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430 \u0438 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0438\u0440\u0443\u0435\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \u0441\u0435\u0440\u0432\u0435\u0440."));
  }
  window.sferaMedia = {
    avatarSettings,
    soundSettings,
    callSound,
    stopSound
  };
  window.addEventListener('pagehide', stopSound);
})();
