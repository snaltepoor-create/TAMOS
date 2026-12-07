// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaPlayback = (() => {
  const localSources = new WeakMap(),
    intents = new WeakMap(),
    mounted = new WeakSet();
  let active = null, waveformEpoch;
  const waveforms=new Map();
  Object.assign(paths, {
    stop: 'M6 6h12v12H6Z',
    play: 'm8 5 11 7-11 7Z',
    pause: 'M8 5v14 M16 5v14'
  });
  const diagnostics = [];
  const intent = audio => {
    if (!intents.has(audio)) intents.set(audio, {
      version: 0,
      wanted: false
    });
    return intents.get(audio);
  };
  function pause(audio) {
    if (!audio) return;
    const s = intent(audio);
    s.version++;
    s.wanted = false;
    audio.pause();
    audio.closest('.voice-player')?.classList.remove('audio-loading');
    if (active === audio) active = null;
    audio.dispatchEvent(new Event('intentchange'));
  }
  function pauseAll(except) {
    for (const audio of document.querySelectorAll('.voice-player audio,.media-preview-item audio,#message-list video')) if (audio !== except) pause(audio);
  }
  function report(audio, error) {
    diagnostics.push({
      at: Date.now(),
      name: error.name,
      message: error.message,
      file: audio.dataset.file || 'local-preview'
    });
    if (diagnostics.length > 30) diagnostics.shift();
    console.warn('Sfera playback:', error.name, error.message);
    const player = audio.closest('.voice-player');
    if (player) {
      player.dataset.error = '1';
      player.querySelector('.voice-error').hidden = false;
    } else toast(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u0430\u0443\u0434\u0438\u043E. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437."));
  }
  async function play(audio) {
    const s = intent(audio),
      version = ++s.version;
    s.wanted = true;
    pauseAll(audio);
    active = audio;
    const player = audio.closest('.voice-player');
    if (player) {
      delete player.dataset.error;
      player.querySelector('.voice-error').hidden = true;
      player.classList.add('audio-loading');
    }
    audio.dispatchEvent(new Event('intentchange'));
    try {
      if (!audio.getAttribute('src') && audio.dataset.file) {
        const src = await loadBlob(audio.dataset.file);
        if (s.version !== version || !s.wanted || !audio.isConnected) return;
        if (audio.getAttribute('src') !== src) audio.src = src;
      }
      if (s.version !== version || !s.wanted) return;
      await audio.play();
    } catch (error) {
      if (s.version === version && s.wanted) {
        s.wanted = false;
        if (active === audio) active = null;
        report(audio, error);
      }
    } finally {
      if (s.version === version) {
        player?.classList.remove('audio-loading');
        audio.dispatchEvent(new Event('intentchange'));
      }
    }
  }
  function toggle(audio) {
    const s = intent(audio);
    if (s.wanted || !audio.paused) pause(audio);else void play(audio);
  }
  const fmt = n => Number.isFinite(n) && n >= 0 ? String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0') : '00:00';
  function markup(a) {
    const voice = a.voice === true,
      title = voice ? __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435") : a.name || __sferaText("\u0410\u0443\u0434\u0438\u043E\u0437\u0430\u043F\u0438\u0441\u044C");
    return __sferaText("<div class=\"voice-player\" data-voice=\"{p0}\" data-title=\"{p1}\"><audio data-file=\"{p2}\" data-duration=\"{p3}\" preload=\"metadata\"></audio><span class=\"voice-label\">{p4}</span><button type=\"button\" class=\"voice-play\" aria-label=\"\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 {p5}\">{p6}</button><div class=\"voice-track\"><canvas width=\"240\" height=\"40\" aria-hidden=\"true\"></canvas><input type=\"range\" min=\"0\" max=\"100\" value=\"0\" step=\"0.1\" aria-label=\"\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0430\u0443\u0434\u0438\u043E\u0437\u0430\u043F\u0438\u0441\u0438\"></div><output class=\"voice-time\">{p7}</output><button type=\"button\" class=\"voice-speed\" aria-label=\"\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0434\u0435\u043D\u0438\u044F 1\xD7\">1\xD7</button><button type=\"button\" class=\"voice-error\" hidden>\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \xB7 \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C</button></div>", esc(a.id || 'preview'), esc(title), esc(a.id || ''), Number(a.duration) || 0, esc(title), esc(title), icon('play'), fmt(a.duration));
  }
  function mount(player) {
    if (mounted.has(player)) return;
    mounted.add(player);
    const audio = player.querySelector('audio'),
      button = player.querySelector('.voice-play'),
      slider = player.querySelector('input'),
      time = player.querySelector('output'),
      canvas = player.querySelector('canvas'),
      speed = player.querySelector('.voice-speed');
    intent(audio);
    function refresh() {
      const total = Number.isFinite(audio.duration) ? audio.duration : Number(audio.dataset.duration) || 0;
      time.textContent = audio.currentTime > 0 || !audio.paused ? fmt(audio.currentTime) + ' / ' + fmt(total) : fmt(total);
      slider.value = total ? audio.currentTime / total * 100 : 0;
      slider.setAttribute('aria-valuetext', fmt(audio.currentTime) + __sferaText(" \u0438\u0437 ") + fmt(total));
      const wants = intent(audio).wanted;
      button.innerHTML = icon(wants ? 'pause' : 'play');
      button.setAttribute('aria-label', (wants ? __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C ") : __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 ")) + player.dataset.title);
      button.setAttribute('aria-pressed', String(!audio.paused));
      player.classList.toggle('is-playing', !audio.paused);
    }
    button.onclick = () => toggle(audio);
    slider.oninput = () => {
      const total = Number.isFinite(audio.duration) ? audio.duration : Number(audio.dataset.duration) || 0;
      if (total && audio.readyState) audio.currentTime = Number(slider.value) * total / 100;
      refresh();
    };
    speed.onclick = () => {
      const rates = [1, 1.25, 1.5, 2],
        rate = rates[(rates.indexOf(audio.playbackRate) + 1) % rates.length];
      audio.playbackRate = rate;
      speed.textContent = rate + '×';
      speed.setAttribute('aria-label', __sferaText("\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0434\u0435\u043D\u0438\u044F ") + rate + '×');
    };
    player.querySelector('.voice-error').onclick = () => {
      audio.load();
      void play(audio);
    };
    for (const event of ['loadedmetadata', 'timeupdate', 'play', 'playing', 'pause', 'intentchange']) audio.addEventListener(event, refresh);
    audio.addEventListener('error', () => {
      if (!audio.error) return;
      const s = intent(audio);
      s.wanted = false;
      s.version++;
      if (active === audio) active = null;
      player.classList.remove('audio-loading');
      report(audio, new Error('MediaError ' + audio.error.code + ': ' + audio.error.message));
      refresh();
    });
    audio.addEventListener('ended', () => {
      intent(audio).wanted = false;
      if (active === audio) active = null;
      player.classList.add('heard');
      if (state.user && audio.dataset.file) localStore.put(state.user.id + ':heard:' + audio.dataset.file, true);
      refresh();
    });
    async function waveform() {
      if (window.sferaNetworkFiles?.isFile(audio.dataset.file)) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 240, 40);
        return;
      }
      if (audio.dataset.waveReady) return;
      audio.dataset.waveReady = '1';
      const epoch=state.authEpoch;
      if(waveformEpoch!==epoch){waveformEpoch=epoch;waveforms.clear();}
      const key=audio.dataset.file;
      let context;
      try {
        let sample=waveforms.get(key);
        if(!sample){
          const bytes = key ? await sferaCache.buffer(key) : localSources.has(audio) ? await localSources.get(audio).arrayBuffer() : await fetch(audio.src).then(r => r.arrayBuffer());
          context = new AudioContext();
          const buffer=await context.decodeAudioData(bytes),data=buffer.getChannelData(0);
          const heights=[];
          for(let i=0;i<48;i++){
            const start=Math.floor(i*data.length/48),end=Math.floor((i+1)*data.length/48);
            const step=Math.max(1,Math.ceil((end-start)/1024));
            let sum=0,count=0;
            for(let j=start;j<end;j+=step){sum+=data[j]*data[j];count++;}
            heights.push(Math.max(2,Math.min(38,Math.sqrt(sum/Math.max(1,count))*100)));
          }
          sample={duration:buffer.duration,heights};
          if(key&&state.authEpoch===epoch){
            waveforms.set(key,sample);
            if(waveforms.size>64)waveforms.delete(waveforms.keys().next().value);
          }
        }
        if(state.authEpoch!==epoch||!audio.isConnected){delete audio.dataset.waveReady;return;}
        const ctx=canvas.getContext('2d');
        audio.dataset.duration = sample.duration;
        ctx.clearRect(0, 0, 240, 40);
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent');
        sample.heights.forEach((height,i)=>ctx.fillRect(i*5,20-height/2,3,height));
        refresh();
      } catch (error) {
        console.warn('Sfera waveform:', error.name);
        delete audio.dataset.waveReady;
      } finally {
        context?.close().catch(() => {});
      }
    }
    audio.addEventListener('playing',waveform);
    if(localSources.has(audio))audio.addEventListener('loadeddata',waveform);
    refresh();
  }
  function create(file, duration) {
    const template = document.createElement('template');
    template.innerHTML = markup({
      voice: true,
      duration
    });
    const player = template.content.firstElementChild;
    localSources.set(player.querySelector('audio'), file);
    player.querySelector('audio').removeAttribute('data-file');
    player.querySelector('audio').src = URL.createObjectURL(file);
    mount(player);
    return player;
  }
  function dispose(player) {
    const audio = player?.querySelector('audio');
    if (!audio) return;
    pause(audio);
    if (!audio.dataset.file && audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src);
    player.remove();
  }
  // Managed players stop their predecessor synchronously, before play(). A queued
  // play event from an older player must never pause the user's newer selection.
  document.addEventListener('play', e => {
    if (e.target instanceof HTMLMediaElement && !intents.has(e.target) && e.target.closest('#message-list,.media-preview-item')) {
      pauseAll(e.target);
      active = e.target;
    }
  }, true);
  return {
    markup,
    mount,
    create,
    dispose,
    toggle,
    play,
    pause,
    pauseAll,
    diagnostics
  };
})();
