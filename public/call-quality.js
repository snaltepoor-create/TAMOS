// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const format = ms => {
    const s = Math.max(0, Math.floor(ms / 1000)),
      h = Math.floor(s / 3600);
    return (h ? String(h).padStart(2, '0') + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };
  const now = () => window.SferaAndroid?.elapsedRealtime ? Number(SferaAndroid.elapsedRealtime()) : performance.now();
  const status = $('#call-status'),
    warning = document.createElement('p');
  warning.id = 'call-warning';
  warning.setAttribute('role', 'status');
  status.after(warning);
  const videoWarning = document.createElement('div');
  videoWarning.id = 'video-warning';
  videoWarning.textContent = __sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u0438\u0434\u0435\u043E\u2026");
  videoWarning.hidden = true;
  $('.video-stage').append(videoWarning);
  const originalMake = makePeer,
    originalEnd = endCall,
    originalSignal = signal;
  function draw(call) {
    if (state.call !== call) return;
    if (call.startedMono != null) status.textContent = (call.recoveryTimer || ['disconnected', 'failed'].includes(call.pc?.connectionState) ? __sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \xB7 ") : __sferaText("\u0420\u0430\u0437\u0433\u043E\u0432\u043E\u0440 \xB7 ")) + format(now() - call.startedMono);
    warning.textContent = call.linkWarning || call.qualityWarning || (call.recoveredUntil > now() ? __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E") : '');
  }
  function recover(call) {
    if (call.recoveryTimer || !call.pc) return;
    call.linkWarning = __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u043F\u043E\u0442\u0435\u0440\u044F\u043D\u043E. \u0412\u043E\u0441\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u043C\u2026");
    draw(call);
    call.recoveryTimer = setTimeout(() => {
      if (state.call === call && call.pc.connectionState !== 'connected') {
        call.endReason = __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D: \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435");
        toast(call.endReason);
        endCall();
      }
    }, 30000);
    // Only the caller initiates ICE restart to avoid competing offers.
    if (!call.offer) restart(call).catch(() => {});
  }
  async function refreshIce(call) {
    const config = window.sferaNetwork?.strict() ? await sferaNetwork.rpc('ice-get') : await api('/me');
    if (state.call !== call || call.pc?.signalingState === 'closed') return false;
    call.pc.setConfiguration({
      iceServers: config.iceServers,
      iceTransportPolicy: config.iceTransportPolicy || 'all'
    });
    scheduleLease(call, config.credentialsExpiresAt);
    return true;
  }
  function scheduleLease(call, expires) {
    clearTimeout(call.iceLeaseTimer);
    call.credentialsExpiresAt = expires || null;
    if (!Number.isSafeInteger(expires) || call.offer) return;
    // Refresh on both endpoints before a new allocation; never persist a TURN secret.
    const renew = async () => {
      if (state.call !== call) return;
      try {
        if (await restart(call)) return;
      } catch {
        call.linkWarning = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F TURN. \u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u043C\u2026");
        draw(call);
      }
      if (state.call === call) call.iceLeaseTimer = setTimeout(renew, 10000);
    };
    call.iceLeaseTimer = setTimeout(renew, Math.max(1000, expires - Date.now() - 45000));
  }
  async function restart(call) {
    if (call.restarting || now() - (call.lastRestart || -15000) < 10000 || state.call !== call || !window.sferaNetwork?.strict() && state.ws?.readyState !== WebSocket.OPEN || call.pc.signalingState !== 'stable') return;
    call.restarting = true;
    call.lastRestart = now();
    try {
      if (!(await refreshIce(call))) return;
      call.p2pDescriptionPending = true;
      await call.pc.setLocalDescription(await call.pc.createOffer({
        iceRestart: true
      }));
      if (state.call !== call) return false;
      sendWS({
        type: 'signal',
        chat: call.chat,
        to: call.peer,
        callId: call.callId,
        action: 'restart',
        payload: call.pc.localDescription
      });
      return true;
    } finally {
      call.restarting = false;
      if (call.p2pDescriptionPending) {
        call.p2pDescriptionPending = false;
        call.p2pEarlyIce = [];
      }
    }
  }
  makePeer = async function (call, video) {
    await originalMake(call, video);
    if (state.call !== call || !call.pc) return;
    window.sfera?.callState?.(true);
    scheduleLease(call, call.credentialsExpiresAt);
    const pc = call.pc;
    call.samples = new Map();
    call.badSamples = 0;
    call.goodSamples = 0;
    call.videoStalledAt = 0;
    pc.onconnectionstatechange = () => {
      if (state.call !== call) return;
      if (pc.connectionState === 'connected') {
        if (call.startedMono == null) call.startedMono = now();
        if (call.recoveryTimer) {
          clearTimeout(call.recoveryTimer);
          call.recoveryTimer = null;
          call.recoveredUntil = now() + 3500;
        }
        clearTimeout(call.disconnectDelay);
        call.disconnectDelay = null;
        call.linkWarning = '';
        window.sferaMedia?.stopSound();
        clearTimeout(call.timeout);
        draw(call);
      } else if (['disconnected', 'failed'].includes(pc.connectionState)) {
        if (!call.disconnectDelay) call.disconnectDelay = setTimeout(() => {
          call.disconnectDelay = null;
          if (state.call === call && ['disconnected', 'failed'].includes(pc.connectionState)) recover(call);
        }, 2000);
      } else if (call.startedMono == null) status.textContent = pc.remoteDescription ? __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435\u2026") : __sferaText("\u0412\u044B\u0437\u043E\u0432\u2026");
    };
    call.clockTimer = setInterval(() => draw(call), 1000);
    call.statsTimer = setInterval(async () => {
      if (state.call !== call || call.statsPending) return;
      call.statsPending = true;
      try {
        const stats = await pc.getStats();
        let loss = 0,
          jitter = 0,
          rtt = 0,
          received = 0,
          videoFrames = 0,
          videoPackets = 0,
          hasVideo = false;
        stats.forEach(s => {
          if (s.type === 'inbound-rtp' && !s.isRemote) {
            const old = call.samples.get(s.id);
            if (old) {
              const n = Math.max(0, (s.packetsReceived || 0) - old.received),
                lost = Math.max(0, (s.packetsLost || 0) - old.lost);
              received += n;
              if (n + lost > 0) loss = Math.max(loss, lost / (n + lost));
              if (s.kind === 'video') {
                hasVideo = true;
                videoPackets += n;
                videoFrames += Math.max(0, (s.framesDecoded || 0) - old.frames);
              }
            }
            jitter = Math.max(jitter, s.jitter || 0);
            call.samples.set(s.id, {
              received: s.packetsReceived || 0,
              lost: s.packetsLost || 0,
              frames: s.framesDecoded || 0
            });
          }
          if (s.type === 'candidate-pair' && s.state === 'succeeded' && s.nominated) rtt = s.currentRoundTripTime || 0;
        });
        call.linkStats = {
          rtt,
          loss,
          jitter
        };
        if (received > 0 && (loss > .08 || jitter > .1 || rtt > 1)) {
          call.badSamples++;
          call.goodSamples = 0;
        } else {
          call.goodSamples++;
          call.badSamples = 0;
        }
        if (call.badSamples >= 3) call.qualityWarning = __sferaText("\u041D\u0435\u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u043E\u0435 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435");
        if (call.goodSamples >= 3) call.qualityWarning = '';
        if (hasVideo && received > 0 && videoFrames === 0 && (videoPackets > 0 || $('#remote-video').readyState < 3)) {
          call.videoStalledAt = call.videoStalledAt || now();
          videoWarning.hidden = now() - call.videoStalledAt < 10000;
        } else {
          call.videoStalledAt = 0;
          videoWarning.hidden = true;
        }
        if (call.recoveryTimer && !call.offer && pc.signalingState === 'stable') await restart(call);
        draw(call);
      } catch {} finally {
        call.statsPending = false;
      }
    }, 3000);
  };
  signal = async function (data) {
    const call = state.call;
    if (data.action === 'answer' && call?.startedMono == null) status.textContent = __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435\u2026");
    if (['restart', 'restart-answer'].includes(data.action)) {
      if (!call?.pc || call.chat !== data.chat || call.peer !== data.from) return;
      if (data.action === 'restart' && !(await refreshIce(call))) return;
      await call.pc.setRemoteDescription(data.payload);
      for (const candidate of call.ice) await call.pc.addIceCandidate(candidate);
      call.ice = [];
      if (data.action === 'restart') {
        call.p2pDescriptionPending = true;
        try {
          await call.pc.setLocalDescription(await call.pc.createAnswer());
          sendWS({
            type: 'signal',
            chat: call.chat,
            to: call.peer,
            callId: call.callId,
            action: 'restart-answer',
            payload: call.pc.localDescription
          });
        } finally {
          if (call.p2pDescriptionPending) {
            call.p2pDescriptionPending = false;
            call.p2pEarlyIce = [];
          }
        }
      }
      return;
    }
    return originalSignal(data);
  };
  endCall = function (...args) {
    const call = state.call;
    if (call) {
      call.durationMs = call.startedMono == null ? 0 : Math.max(0, now() - call.startedMono);
      for (const key of ['clockTimer', 'statsTimer', 'recoveryTimer', 'disconnectDelay', 'iceLeaseTimer']) {
        clearInterval(call[key]);
        clearTimeout(call[key]);
      }
      call.linkWarning = '';
    }
    originalEnd(...args);
    warning.textContent = '';
    videoWarning.hidden = true;
    window.sfera?.callState?.(false);
  };
  const finish = sferaUI.finishCall;
  sferaUI.finishCall = call => {
    finish(call);
    const row = sferaUI.callHistory.find(r => r.id === call.logId);
    if (row) {
      row.durationMs = call.durationMs || 0;
      row.status = call.startedMono != null ? __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0451\u043D \xB7 ") + format(call.durationMs) : call.endReason || __sferaText("\u0411\u0435\u0437 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F");
      localStore.put(state.user.id + ':calls', sferaUI.callHistory).catch(() => {});
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (state.call) draw(state.call);
  });
  window.sferaCall = {
    format,
    now,
    restartIce: () => state.call && !state.call.offer ? restart(state.call) : Promise.resolve()
  };
})();
