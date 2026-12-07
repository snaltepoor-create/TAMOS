// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
// JavaScript, public/sharing.js, real contact/location cards with explicit review before queueing.
'use strict';

(() => {
  const C = UIComponents,
    S = SferaSharing;
  let dialogs = new Set(),
    pendingContact = null;
  function button(label, run, cls = 'share-button') {
    const b = C.button(label, run, cls);
    b.textContent = label;
    return b;
  }
  function fit(d) {
    const vv = window.visualViewport,
      resize = () => {
        d.style.setProperty('--share-viewport', (vv?.height || innerHeight) + 'px');
        d.style.setProperty('--share-top', (vv?.offsetTop || 0) + 'px');
      };
    resize();
    vv?.addEventListener('resize', resize);
    vv?.addEventListener('scroll', resize);
    d.addEventListener('close', () => {
      vv?.removeEventListener('resize', resize);
      vv?.removeEventListener('scroll', resize);
    }, {
      once: true
    });
  }
  function screen(title) {
    const d = C.el('dialog', 'share-screen'),
      head = C.el('header', 'share-header'),
      body = C.el('div', 'share-body'),
      foot = C.el('footer', 'share-footer'),
      status = C.el('p', 'share-status');
    head.append(button(__sferaText("\u041D\u0430\u0437\u0430\u0434"), () => d.close()), C.el('h2', null, title));
    status.setAttribute('role', 'status');
    foot.append(status);
    d.append(head, body, foot);
    document.body.append(d);
    dialogs.add(d);
    d.onclose = () => {
      dialogs.delete(d);
      if (pendingContact?.parent === d) pendingContact = null;
      d.remove();
    };
    d.showModal();
    fit(d);
    return {
      d,
      body,
      foot,
      status
    };
  }
  async function queue(value, chat = state.active, user = state.user?.id) {
    if (state.user?.id !== user || state.active !== chat) throw Error('Переписка или аккаунт изменились');
    await sferaSendTo(chat, {
      text: S.encode(value)
    });
  }
  function card(value) {
    const box = C.el('section', 'share-card');
    box.dataset.shareType = value.type;
    if (value.type === 'contact') {
      const title = C.el('strong', null, value.name),
        hint = C.el('span', null, value.username ? '@' + value.username : value.phone || __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442 \u0421\u0444\u0435\u0440\u044B"));
      box.append(C.glyph('user'), title, hint);
      if (value.userId) box.append(button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C"), () => sferaProfiles.open(value.userId)));
      if (value.phone) box.append(button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043D\u043E\u043C\u0435\u0440"), async () => {
        await navigator.clipboard.writeText(value.phone);
        toast(__sferaText("\u041D\u043E\u043C\u0435\u0440 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D"));
      }));
      box.append(button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), () => {
        const escape = text => String(text || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, x => '\\' + x),
          body = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + escape(value.name), ...(value.phone ? ['TEL;TYPE=CELL:' + value.phone] : []), ...(value.username ? ['NOTE:' + escape(__sferaText("\u0421\u0444\u0435\u0440\u0430 @") + value.username)] : []), 'END:VCARD'].join('\r\n'),
          url = URL.createObjectURL(new Blob([body], {
            type: 'text/vcard'
          })),
          a = C.el('a');
        a.href = url;
        a.download = 'contact.vcf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }));
    } else {
      const coords = value.lat.toFixed(5) + ', ' + value.lon.toFixed(5),
        pin = C.el('div', 'share-location-pin');
      pin.append(C.glyph('location'));
      box.append(pin, C.el('strong', null, value.label || __sferaText("\u0413\u0435\u043E\u043F\u043E\u0437\u0438\u0446\u0438\u044F")), C.el('span', null, coords));
      if (value.accuracy) box.append(C.el('small', null, __sferaText("\u0422\u043E\u0447\u043D\u043E\u0441\u0442\u044C \u043E\u043A\u043E\u043B\u043E ") + Math.round(value.accuracy) + __sferaText(" \u043C")));
      const a = C.el('a', 'share-button', __sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0430\u0440\u0442\u0443"));
      a.href = 'https://www.openstreetmap.org/?mlat=' + value.lat + '&mlon=' + value.lon + '#map=16/' + value.lat + '/' + value.lon;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      box.append(a, button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B"), async () => {
        await navigator.clipboard.writeText(coords);
        toast(__sferaText("\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u044B"));
      }));
    }
    return box;
  }
  async function reviewContact(value, parent = null) {
    const {
        d,
        body,
        foot,
        status
      } = screen(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442")),
      uid = state.user?.id,
      cid = state.active;
    body.append(card(value));
    foot.append(button(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), async () => {
      try {
        await queue(value, cid, uid);
        d.close();
        parent?.close();
      } catch (e) {
        status.textContent = __sferaError(e.message);
      }
    }, 'share-primary'));
  }
  async function contact() {
    const {
        d,
        body,
        status
      } = screen(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442")),
      uid = state.user?.id,
      cid = state.active,
      search = C.field(__sferaText("\u041F\u043E\u0438\u0441\u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"), '', 60),
      rows = C.el('div', 'share-contact-list');
    search.input.type = 'search';
    body.append(search.wrapper, button(__sferaText("\u0412\u0432\u0435\u0441\u0442\u0438 \u0438\u043C\u044F \u0438 \u043D\u043E\u043C\u0435\u0440"), () => {
      const form = screen(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442")),
        name = C.field(__sferaText("\u0418\u043C\u044F \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"), '', 100),
        phone = C.field(__sferaText("\u041D\u043E\u043C\u0435\u0440 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430"), '', 32);
      phone.input.type = 'tel';
      form.body.append(name.wrapper, phone.wrapper);
      form.foot.append(button(__sferaText("\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C"), () => {
        try {
          const v = {
            type: 'contact',
            name: name.input.value.trim(),
            phone: phone.input.value.trim()
          };
          if (!S.parse(S.encode(v))) return;
          form.d.close();
          return reviewContact(v, d);
        } catch (e) {
          form.status.textContent = __sferaError(e.message);
        }
      }, 'share-primary'));
    }), rows);
    if (window.SferaAndroid?.pickContact) body.insertBefore(button(__sferaText("\u0418\u0437 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u043D\u043E\u0439 \u043A\u043D\u0438\u0433\u0438"), () => {
      pendingContact = {
        parent: d,
        uid,
        cid,
        status
      };
      SferaAndroid.pickContact();
    }), rows);else if (navigator.contacts?.select) body.insertBefore(button(__sferaText("\u0418\u0437 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u043D\u043E\u0439 \u043A\u043D\u0438\u0433\u0438"), async () => {
      try {
        const picked = await navigator.contacts.select(['name', 'tel'], {
            multiple: false
          }),
          v = picked[0];
        if (v && d.open && uid === state.user?.id && cid === state.active) await reviewContact({
          type: 'contact',
          name: v.name?.[0] || v.tel?.[0] || __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442"),
          phone: v.tel?.[0] || ''
        }, d);
      } catch (e) {
        status.textContent = __sferaError(e.message);
      }
    }), rows);
    let users = [];
    try {
      users = await api('/contacts');
      if (!d.open || uid !== state.user?.id || cid !== state.active) return;
    } catch (e) {
      status.textContent = __sferaError(e.message);
    }
    const paint = () => {
      const term = search.input.value.trim().replace(/^@/, '').toLowerCase();
      rows.replaceChildren(...users.filter(u => (u.name + ' ' + u.username).toLowerCase().includes(term)).map(u => C.row({
        label: u.name,
        hint: u.username ? '@' + u.username : '',
        icon: 'user',
        action: () => reviewContact({
          type: 'contact',
          name: u.name,
          userId: u.id,
          ...(u.username ? {
            username: u.username
          } : {})
        }, d)
      })));
      if (!rows.children.length) rows.append(C.el('p', 'share-hint', __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B. \u041C\u043E\u0436\u043D\u043E \u0432\u0432\u0435\u0441\u0442\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u0432\u0440\u0443\u0447\u043D\u0443\u044E.")));
    };
    search.input.oninput = paint;
    paint();
  }
  async function location() {
    const {
        d,
        body,
        foot,
        status
      } = screen(__sferaText("\u0413\u0435\u043E\u043F\u043E\u0437\u0438\u0446\u0438\u044F")),
      uid = state.user?.id,
      cid = state.active,
      mapNode = C.el('div', 'share-map'),
      coords = C.el('div', 'share-coordinate-fields'),
      lat = C.field(__sferaText("\u0428\u0438\u0440\u043E\u0442\u0430"), '', 24),
      lon = C.field(__sferaText("\u0414\u043E\u043B\u0433\u043E\u0442\u0430"), '', 24),
      label = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0435\u0441\u0442\u0430"), '', 160),
      preview = C.el('div'),
      send = button(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E"), async () => {
        try {
          if (!chosen) throw Error('Выберите точку');
          await queue({
            ...chosen,
            label: label.input.value.trim()
          }, cid, uid);
          d.close();
        } catch (e) {
          status.textContent = __sferaError(e.message);
        }
      }, 'share-primary');
    send.disabled = true;
    let chosen = null,
      map,
      marker,
      tiles;
    lat.input.inputMode = lon.input.inputMode = 'decimal';
    coords.append(lat.wrapper, lon.wrapper);
    body.append(mapNode, button(__sferaText("\u041C\u043E\u0451 \u043C\u0435\u0441\u0442\u043E\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435"), () => {
      if (!navigator.geolocation) throw Error('Геолокация недоступна');
      status.textContent = __sferaText("\u041E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u043C \u043C\u0435\u0441\u0442\u043E\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435\u2026");
      navigator.geolocation.getCurrentPosition(p => {
        if (!d.open || uid !== state.user?.id) return;
        select(p.coords.latitude, p.coords.longitude, p.coords.accuracy);
        map?.setView([p.coords.latitude, p.coords.longitude], 15);
        status.textContent = __sferaText("\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0433\u043E\u0442\u043E\u0432\u044B. \u041E\u043D\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u044F\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043D\u0430\u0436\u0430\u0442\u0438\u044F \u043A\u043D\u043E\u043F\u043A\u0438.");
      }, () => {
        if (d.open) status.textContent = __sferaText("\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043A \u0433\u0435\u043E\u043B\u043E\u043A\u0430\u0446\u0438\u0438. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u043E\u0447\u043A\u0443 \u043D\u0430 \u043A\u0430\u0440\u0442\u0435 \u0438\u043B\u0438 \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B.");
      }, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
      });
    }), coords, label.wrapper, preview);
    foot.append(send);
    function select(a, b, accuracy = null) {
      const v = {
        v: 1,
        type: 'location',
        lat: Number(a),
        lon: Number(b),
        ...(accuracy ? {
          accuracy: Math.min(100000, accuracy)
        } : {})
      };
      if (!S.parse(S.encode(v))) return;
      chosen = v;
      lat.input.value = v.lat.toFixed(6);
      lon.input.value = v.lon.toFixed(6);
      send.disabled = false;
      if (map) {
        if (marker) marker.setLatLng([v.lat, v.lon]);else {
          marker = L.marker([v.lat, v.lon], {
            draggable: true
          }).addTo(map);
          marker.on('dragend', () => {
            const p = marker.getLatLng();
            select(p.lat, ((p.lng + 180) % 360 + 360) % 360 - 180);
          });
        }
      }
      preview.replaceChildren(C.el('p', 'share-hint', __sferaText("\u0412\u044B\u0431\u0440\u0430\u043D\u043E: ") + v.lat.toFixed(5) + ', ' + v.lon.toFixed(5)));
    }
    const manual = () => {
      if (!lat.input.value.trim() || !lon.input.value.trim()) return;
      try {
        select(Number(lat.input.value.replace(',', '.')), Number(lon.input.value.replace(',', '.')));
        if (chosen) map?.setView([chosen.lat, chosen.lon], Math.max(10, map.getZoom()));
      } catch (e) {
        chosen = null;
        send.disabled = true;
        status.textContent = __sferaError(e.message);
      }
    };
    lat.input.onchange = lon.input.onchange = manual;
    await window.tamosAssets.map().catch(() => {});
    if (!d.open || state.user?.id !== uid) return;
    if (window.L) {
      map = L.map(mapNode, {
        center: [20, 0],
        zoom: 2,
        minZoom: 2,
        maxZoom: 19,
        zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches
      });
      const gate = () => {
        const allowed = !window.TamosTransport?.ipOnly && !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic;
        if (allowed && !tiles) {
          tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
          }).addTo(map);
        } else if (!allowed && tiles) {
          map.removeLayer(tiles);
          tiles = null;
        }
        if (!allowed) status.textContent = __sferaText("\u0411\u0435\u0437 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u043A\u0430\u0440\u0442\u044B: \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0438\u043B\u0438 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435.");
      };
      gate();
      if (chosen) {
        select(chosen.lat, chosen.lon, chosen.accuracy);
        map.setView([chosen.lat, chosen.lon], 10);
      }
      map.on('click', e => select(e.latlng.lat, ((e.latlng.lng + 180) % 360 + 360) % 360 - 180));
      const resize = new ResizeObserver(() => map.invalidateSize());
      resize.observe(mapNode);
      window.addEventListener('sfera-network-change', gate);
      d.addEventListener('close', () => {
        resize.disconnect();
        window.removeEventListener('sfera-network-change', gate);
        map.remove();
      }, {
        once: true
      });
    } else status.textContent = __sferaText("\u041A\u0430\u0440\u0442\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430. \u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B.");
  }
  function normalize(m) {
    if (!m) return;
    const c = m.attachment ? S.readCaption(m.text) : null;
    if (c) {
      m._captionEnvelope = m.text;
      m.text = c.text;
      m.attachment = {
        ...m.attachment,
        ...(c.poster ? {
          poster: c.poster
        } : {})
      };
      // Typed attribution remains display-only when a local attachment is copied to Centralized.
      if (c.author && !m.forwarded) m.forwarded = c.author;
    }
    const f = S.readForward(m.text);
    if (f) {
      m.text = f.text;
      if (!m.forwarded) m.forwarded = f.author;
    }
  }
  const render = renderMessages;
  renderMessages = function (...args) {
    for (const m of state.messages) normalize(m);
    const result = render(...args);
    for (const m of state.messages) {
      const row = document.querySelector('[data-message="' + m.id + '"]');
      if (!row) continue;
      if (m.attachment?.poster && S.poster(m.attachment.poster)) row.querySelector('video')?.setAttribute('poster', m.attachment.poster);
      const value = S.parse(m.text);
      if (value) {
        const text = row.querySelector('.message-text');
        if (text) {
          text.replaceChildren(card(value));
          text.classList.add('typed-share');
        }
      }
    }
    return result;
  };
  const chats = renderChats;
  renderChats = function (...args) {
    for (const c of state.chats) if (c.latest) {
      normalize(c.latest);
      const typed = S.parse(c.latest.text);
      if (typed) c.latest = {
        ...c.latest,
        text: S.summary(c.latest.text)
      };
    }
    return chats(...args);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-share-action]');
    if (!b) return;
    e.preventDefault();
    if (b.dataset.shareAction === 'contact') guard(contact)();else if (b.dataset.shareAction === 'location') guard(location)();
  });
  const auth = showAuth;
  showAuth = function (...args) {
    window.sferaMediaEditor?.discard();
    for (const d of dialogs) d.close();
    return auth(...args);
  };
  window.sferaShares = {
    fit,
    contact,
    location,
    reviewContact,
    nativeContact: async value => {
      const p = pendingContact;
      pendingContact = null;
      if (!p || !p.parent.open || p.uid !== state.user?.id || p.cid !== state.active) return;
      try {
        if (value?.error) {
          p.status.textContent = value.error;
          return;
        }
        if (value) await reviewContact({
          type: 'contact',
          name: value.name,
          phone: value.phone
        }, p.parent);
      } catch (e) {
        p.status.textContent = __sferaError(e.message);
      }
    },
    card,
    normalize,
    summary: S.summary,
    camera: () => {
      const s = screen(__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"));
      s.body.append(button(__sferaText("\u0421\u043D\u044F\u0442\u044C \u0444\u043E\u0442\u043E"), () => {
        s.d.close();
        sferaMediaFlow.picker('photo', true);
      }), button(__sferaText("\u0421\u043D\u044F\u0442\u044C \u0432\u0438\u0434\u0435\u043E"), () => {
        s.d.close();
        sferaMediaFlow.picker('video', true);
      }));
    }
  };
})();
