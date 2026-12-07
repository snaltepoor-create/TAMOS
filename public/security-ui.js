// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    ui = window.sferaUI;
  const labels = {
    login_new: __sferaText("\u0412\u0445\u043E\u0434 \u0441 \u043D\u043E\u0432\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"),
    login_unusual: __sferaText("\u041D\u0435\u043E\u0431\u044B\u0447\u043D\u044B\u0439 \u0432\u0445\u043E\u0434"),
    login_request: __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0430 \u0432\u0445\u043E\u0434"),
    login_request_approved: __sferaText("\u0412\u0445\u043E\u0434 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D"),
    login_request_denied: __sferaText("\u0412\u0445\u043E\u0434 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D"),
    password_changed: __sferaText("\u041F\u0430\u0440\u043E\u043B\u044C \u0438\u0437\u043C\u0435\u043D\u0451\u043D"),
    recovery_enabled: __sferaText("\u0417\u0430\u0449\u0438\u0442\u0430 \u0432\u0445\u043E\u0434\u0430 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0430"),
    recovery_completed: __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D"),
    session_revoked: __sferaText("\u0421\u0435\u0430\u043D\u0441 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"),
    session_logout: __sferaText("\u0412\u044B\u0445\u043E\u0434 \u0438\u0437 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"),
    login_failures: __sferaText("\u041F\u043E\u0434\u043E\u0437\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043F\u043E\u043F\u044B\u0442\u043A\u0438 \u0432\u0445\u043E\u0434\u0430")
  };
  const text = value => C.el('p', 'ui-group-hint', value);
  const action = (label, fn, kind = 'secondary') => {
    const b = C.button(label, fn, kind);
    b.textContent = label;
    return b;
  };
  const date = at => new Date(at).toLocaleString(__sferaLocaleTag());
  const place = e => e.location && e.location !== __sferaText("\u041D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043E") ? __sferaText("\u041F\u0440\u0438\u043C\u0435\u0440\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E: ") + e.location : __sferaText("\u041C\u0435\u0441\u0442\u043E \u0432\u0445\u043E\u0434\u0430 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043E");
  function delivery(e) {
    const rows = e.delivery || [];
    if (rows.some(r => r.client_status === 'posted' || r.client_status === 'acted')) return __sferaText("Push \u043F\u043E\u043A\u0430\u0437\u0430\u043D \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435");
    if (rows.some(r => r.status === 'provider-accepted')) return __sferaText("Push \u043F\u0435\u0440\u0435\u0434\u0430\u043D \u043F\u0440\u043E\u0432\u0430\u0439\u0434\u0435\u0440\u0443; \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E");
    if (rows.some(r => r.status === 'failed')) return __sferaText("\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438 push. \u0421\u043E\u0431\u044B\u0442\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0437\u0434\u0435\u0441\u044C.");
    if (rows.some(r => r.client_status === 'blocked')) return __sferaText("Push \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u043C\u0438 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430");
    return __sferaText("\u0421\u043E\u0431\u044B\u0442\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0435");
  }
  async function badge(){document.querySelector('.security-hint')?.remove();window.tamosSupport?.decorate();}
  async function details(e) {
    await post('/security/events/read', {
      ids: [e.id]
    });
    await badge();
    await ui.refreshSecuritySettings();
    modal(labels[e.kind] || __sferaText("\u0421\u043E\u0431\u044B\u0442\u0438\u0435 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438"), '');
    const body = $('#modal-body');
    body.append(text(date(e.created)), text([e.device, e.platform, e.os].filter(Boolean).join(' · ')), text(place(e)), text(delivery(e)));
    if (['login_new', 'login_unusual'].includes(e.kind) && !e.response) {
      const yes = action(__sferaText("\u042D\u0442\u043E \u0431\u044B\u043B \u044F"), async () => {
        await post('/security/events/' + e.id + '/confirm');
        $('#modal').close();
        await ui.refreshSecuritySettings();
      }, 'primary');
      const no = action(__sferaText("\u042D\u0442\u043E \u043D\u0435 \u044F"), async () => {
        if (!(await C.confirmAction(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043F\u043E\u0434\u043E\u0437\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u0435\u0430\u043D\u0441?"), __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043F\u043E\u0442\u0435\u0440\u044F\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0443. \u0417\u0430\u0442\u0435\u043C \u0441\u043C\u0435\u043D\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C."), __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C")))) return;
        await post('/security/events/' + e.id + '/reject');
        toast(__sferaText("\u041F\u043E\u0434\u043E\u0437\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u0435\u0430\u043D\u0441 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"));
        await guidance();
      });
      const actions = C.el('div', 'ui-actions');
      actions.append(yes, no);
      body.append(actions);
    } else if (e.response) body.append(text(e.response === 'confirm' ? __sferaText("\u0412\u044B \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B\u0438 \u044D\u0442\u043E\u0442 \u0432\u0445\u043E\u0434") : __sferaText("\u0412\u044B \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B\u0438 \u044D\u0442\u043E\u0442 \u0432\u0445\u043E\u0434")));
    if (e.kind === 'login_request') body.append(action(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441\u044B \u0432\u0445\u043E\u0434\u0430"), () => sferaAccess.requests(), 'primary'));
    if (e.kind === 'login_failures' || e.response === 'reject') body.append(action(__sferaText("\u0417\u0430\u0449\u0438\u0442\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442"), guidance, 'primary'));
  }
  async function guidance() {
    modal(__sferaText("\u0417\u0430\u0449\u0438\u0442\u0438\u0442\u0435 \u0430\u043A\u043A\u0430\u0443\u043D\u0442"), '');
    $('#modal-body').append(text(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430, \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0438 \u0441\u043C\u0435\u043D\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C.")), C.row({
      label: __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0438 \u0441\u0435\u0430\u043D\u0441\u044B"),
      icon: 'screen',
      action: () => {
        $('#modal').close();
        ui.openSettings('devices');
      }
    }), C.row({
      label: __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B"),
      icon: 'logout',
      danger: true,
      action: async () => {
        if (!(await C.confirmAction(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B?"), __sferaText("\u0422\u0435\u043A\u0443\u0449\u0438\u0439 \u0441\u0435\u0430\u043D\u0441 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F."), __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C")))) return;
        await api('/sessions?others=1', {
          method: 'DELETE'
        });
        toast(__sferaText("\u041E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u044B"));
      }
    }), C.row({
      label: __sferaText("\u0421\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"),
      icon: 'shield',
      action: () => sferaAccess.password()
    }));
  }
  async function page() {
    const owner = state.user.id;
    let first, status, push, prefs;
    try {
      [first, status, push, prefs] = await Promise.all([api('/security/events'), api('/security/status'), api('/push/device'), api('/preferences')]);
    } catch (e) {
      if (e.status) throw e;
      return [C.group(__sferaText("\u041D\u0435\u0442 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F"), [text(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0441\u043E\u0431\u044B\u0442\u0438\u044F. \u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u0438 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0441\u0432\u044F\u0437\u0438.")), action(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), () => ui.refreshSecuritySettings())])];
    }
    if (state.user?.id !== owner) return [];
    const history = C.el('div', 'security-history'),
      loaded = [...first];
    let lastPage = first;
    const draw = () => {
      const groups = new Map();
      for (const e of loaded) {
        const day = new Date(e.created).toLocaleDateString(__sferaLocaleTag(), {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
        if (!groups.has(day)) groups.set(day, []);
        const row = C.row({
          label: labels[e.kind] || __sferaText("\u0421\u043E\u0431\u044B\u0442\u0438\u0435 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438"),
          icon: 'shield',
          value: e.read_at ? __sferaText("\u041F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u043E") : __sferaText("\u041D\u043E\u0432\u043E\u0435"),
          hint: date(e.created) + ' · ' + e.device,
          action: () => details(e)
        });
        row.classList.add('security-event');
        row.dataset.unread = String(!e.read_at);
        groups.get(day).push(row);
      }
      history.replaceChildren(...[...groups].map(([day, rows]) => C.group(day, rows)));
      if (!loaded.length) history.append(C.group(__sferaText("\u0416\u0443\u0440\u043D\u0430\u043B"), [text(__sferaText("\u0421\u043E\u0431\u044B\u0442\u0438\u0439 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442."))]));
    };
    draw();
    const more = action(__sferaText("\u0420\u0430\u043D\u0435\u0435"), async () => {
      const last = lastPage.at(-1);
      if (!last) return;
      more.disabled = true;
      try {
        lastPage = await api('/security/events?before=' + last.created + '&beforeId=' + last.id);
        loaded.push(...lastPage);
        draw();
        more.hidden = lastPage.length < 100;
      } finally {
        more.disabled = false;
      }
    });
    more.hidden = first.length < 100;
    const mark = action(__sferaText("\u041E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u0431\u044B\u0442\u0438\u044F \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u043D\u044B\u043C\u0438"), async () => {
      for (let i = 0; i < loaded.length; i += 100) await post('/security/events/read', {
        ids: loaded.slice(i, i + 100).map(e => e.id)
      });
      for (const e of loaded) e.read_at = Date.now();
      draw();
      await badge();
    });
    return [C.group(__sferaText("\u0417\u0430\u0449\u0438\u0442\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), [C.row({
      label: __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441\u044B \u0432\u0445\u043E\u0434\u0430"),
      icon: 'screen',
      action: () => sferaAccess.requests()
    }), C.row({
      label: __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0438 \u0441\u0435\u0430\u043D\u0441\u044B"),
      icon: 'screen',
      action: () => ui.openSettings('devices')
    }), C.row({
      label: __sferaText("\u0421\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"),
      icon: 'shield',
      action: () => sferaAccess.password()
    }), C.row({
      label: __sferaText("Фраза восстановления"),
      hint: __sferaText("Восстановление аккаунта и подтверждение новых устройств"),
      icon: 'shield',
      value: status.recovery ? __sferaText("\u0412\u043A\u043B\u044E\u0447\u0435\u043D\u043E") : __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C"),
      action: () => sferaAccess.setup()
    })], __sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u043D\u043E\u0432\u044B\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u0444\u0440\u0430\u0437\u043E\u0439 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F. \u0423\u0436\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F.")), C.group(__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"), [C.toggle(__sferaText("Push \u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438"), prefs.securityPush !== false, v => ui.setPref('securityPush', v)), text(push.configured ? __sferaText("Firebase \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D. \u041F\u043E\u043A\u0430\u0437 push \u0437\u0430\u0432\u0438\u0441\u0438\u0442 \u043E\u0442 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0439 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430; \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u043E\u0442 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438.") : __sferaText("Firebase \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435. \u0421\u043E\u0431\u044B\u0442\u0438\u044F \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0432 \u044D\u0442\u043E\u043C \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \u0438 \u043F\u0440\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F.")), C.row({
      label: __sferaText("Уведомления и звуки"),
      icon: 'bell',
      action: () => ui.openSettings('notifications')
    }), text(__sferaText("\u041F\u043E\u0447\u0442\u0430 \u0438 SMS \u043D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u044B. \u041C\u0435\u0441\u0442\u043E\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u0442\u0441\u044F: \u0441\u0435\u0440\u0432\u0438\u0441 \u0433\u0435\u043E\u043B\u043E\u043A\u0430\u0446\u0438\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D."))]), C.group(__sferaText("\u0416\u0443\u0440\u043D\u0430\u043B \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), [mark, action(__sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C"), () => ui.refreshSecuritySettings())]), history, more];
  }
  const seen = new Set();
  async function receive(data){await badge();await window.tamosSupport?.refresh();}
  window.sferaSecurity = {
    page,
    details,
    guidance,
    badge,
    receive
  };
})();
