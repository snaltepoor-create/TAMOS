// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    button = (text, fn, kind = 'primary') => {
      const b = C.button(text, fn, kind);
      b.textContent = text;
      return b;
    };
  const R = (id, fallback, ...args) => __sferaContext('registration.' + id, fallback, ...args);
  let registrationInfo = null, registrationEpoch = 0, recoveryVersion = 0, authBusy = false, recoveryCleanup = null;
  const registrationNote = C.el('p', 'registration-note'); registrationNote.setAttribute('role', 'status');
  registrationNote.hidden = true;
  const registrationRetry = button(__sferaText('Повторить'), () => registrationStatus(), 'secondary'); registrationRetry.hidden = true;
  $('#auth-form').append(registrationNote, registrationRetry);
  function centralAvailable() { return !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic; }
  function registrationControls() {
    $('.auth-submit').disabled = authBusy || register && (!registrationInfo?.enabled || registrationInfo.remaining <= 0);
    $('#login-tab').disabled = $('#register-tab').disabled = authBusy;
    registrationNote.hidden = !register;
    if (!register) registrationRetry.hidden = true;
  }
  async function registrationStatus() {
    const epoch = ++registrationEpoch;
    registrationInfo = null; registrationRetry.hidden = true;
    if (!register) return registrationControls();
    registrationNote.textContent = R('loading', 'Получаем условия регистрации…'); registrationControls();
    if (!centralAvailable()) {
      registrationNote.textContent = R('central', 'Для регистрации серверного аккаунта выберите Centralized или Automatic с доступным сервером.');
      return;
    }
    try {
      const value = await api('/registration');
      if (epoch !== registrationEpoch || !register) return;
      if (!Number.isInteger(value.remaining) || value.remaining < 0 || value.limit !== 3 || typeof value.enabled !== 'boolean') throw Error(__sferaText('Некорректный ответ сервера'));
      registrationInfo = value;
      registrationNote.textContent = !value.enabled ? __sferaText('Регистрация закрыта. Получите аккаунт у администратора сервера.')
        : !value.remaining ? __sferaText('На этом распознанном устройстве уже создано три аккаунта')
        : R('slots', 'На этом устройстве осталось регистраций: {p0} из {p1}. После создания аккаунта сохраните фразу из 24 слов.', value.remaining, value.limit);
    } catch (error) {
      if (epoch !== registrationEpoch || !register) return;
      registrationNote.textContent = ['SERVER_UNREACHABLE', 'SERVER_TRUST_FAILED'].includes(error.code)
        ? error.message
        : R('unavailable', 'Не удалось получить условия регистрации. Проверьте соединение и повторите.');
      registrationRetry.hidden = false;
    } finally { if (epoch === registrationEpoch) registrationControls(); }
  }
  function recoveryReminder() { document.querySelector('.recovery-setup-hint')?.remove(); }
  async function finish(result) {
    state.token = result.token;
    state.user = result.user;
    await storeCredentials(result.token, result.user.id);
    $('#auth-password').value = '';
    $('#modal').close();
    await start();
  }
  async function setup(password) {
    const uid = state.user?.id, session = state.token;
    if (!uid || !centralAvailable()) return;
    recoveryCleanup?.();
    if (password === undefined) {
      modal(__sferaText('Фраза восстановления'), '');
      const field = C.field(__sferaText('Текущий пароль'), '', 128);
      field.input.type = 'password'; field.input.autocomplete = 'current-password';
      $('#modal-body').append(field.wrapper, button(__sferaText('Создать фразу'), () => {
        const value = field.input.value; field.input.value = ''; return setup(value);
      }));
      return;
    }
    const result = await post('/security/recovery', { password });
    if (state.user?.id !== uid || state.token !== session) { result.phrase = ''; return; }
    const words = String(result.phrase || '').split(' ');
    if (words.length !== 24) { result.phrase = ''; throw Error(__sferaText('Некорректный ответ сервера')); }
    modal(__sferaText('Сохраните фразу восстановления'), '');
    const dialog = $('#modal'), content = C.el('section', 'recovery-onboarding');
    const grid = C.el('ol', 'recovery-words'); grid.dir = 'ltr';
    words.forEach(word => grid.append(C.el('li', null, word)));
    const error = C.el('p', 'error'); error.setAttribute('role', 'alert');
    let phase = 'save', closed = false, confirmed = false, fields = [];
    const checks = C.el('div', 'recovery-word-checks'); checks.hidden = true;
    const note = C.el('p', 'ui-group-hint', R('verifyHint', 'После сохранения попросим ввести три слова из фразы.'));
    const saved = C.check(__sferaText('Я сохранил(а) все 24 слова'), false, () => controls());
    const valid = () => !closed && dialog.open && content.isConnected && state.user?.id === uid && state.token === session;
    const back = button(__sferaText('Назад'), () => {
      phase = 'save'; grid.hidden = saved.hidden = false; checks.hidden = back.hidden = true; error.textContent = ''; controls();
    }, 'secondary'); back.hidden = true;
    const confirm = button(__sferaText('Продолжить'), async () => {
      if (!valid()) return;
      error.textContent = '';
      if (phase === 'save') {
        phase = 'confirm';
        if (!fields.length) {
          const positions = new Set();
          while (positions.size < 3) positions.add(crypto.getRandomValues(new Uint8Array(1))[0] % 24);
          fields = [...positions].sort((a,b) => a-b).map(position => {
            const field = C.field(R('word', 'Слово №{p0}', position + 1), '', 32);
            field.position = position; field.input.dir = 'ltr'; field.input.autocomplete = 'off'; field.input.spellcheck = false;
            field.input.autocapitalize = 'none'; field.input.oninput = controls; checks.append(field.wrapper); return field;
          });
        }
        grid.hidden = saved.hidden = true; checks.hidden = back.hidden = false; controls(); fields[0].input.focus(); return;
      }
      if (!fields.every(field => field.input.value.trim().toLowerCase() === words[field.position])) {
        error.textContent = R('wordsWrong', 'Слова не совпадают. Проверьте номера и сохранённую фразу.'); return;
      }
      try {
        await post('/security/recovery/confirm', { phrase: result.phrase });
        if (!valid()) return;
        confirmed = true; recoveryVersion++; recoveryReminder(false); dialog.close();
        toast(__sferaText('Восстановление и подтверждение новых устройств включены'));
      } catch (e) { if (valid()) { error.textContent = __sferaError(e.message); controls(); } }
    });
    function controls() {
      confirm.textContent = phase === 'save' ? __sferaText('Продолжить') : __sferaText('Подтвердить');
      confirm.disabled = phase === 'save' ? !saved.querySelector('input').checked : !fields.every(field => field.input.value.trim());
    }
    function cleanup() {
      if (closed) return; closed = true;
      result.phrase = ''; words.fill(''); fields.forEach(field => field.input.value = ''); grid.replaceChildren(); content.replaceChildren();
      observer.disconnect();
      dialog.removeEventListener('close', cleanup);
      if (recoveryCleanup === cleanup) recoveryCleanup = null;
      if (!confirmed && state.user?.id === uid) recoveryReminder(true);
    }
    const observer = new MutationObserver(() => { if (!content.isConnected) cleanup(); });
    recoveryCleanup = cleanup; dialog.addEventListener('close', cleanup, { once: true });
    content.append(C.el('p', 'ui-group-hint', __sferaText('Храните фразу отдельно от устройства. Она восстанавливает доступ к этому аккаунту. При замене прежняя фраза перестанет действовать после подтверждения.')), grid, note, saved, checks, error, back, confirm);
    $('#modal-body').append(content); observer.observe($('#modal-body'), { childList: true }); controls();
  }
  async function challenge(result) {
    modal(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043D\u043E\u0432\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), '');
    const status = C.el('p', 'ui-group-hint');
    status.setAttribute('aria-live', 'polite');
    status.textContent = __sferaText("\u041D\u0430 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0411\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C \u2192 \u0417\u0430\u043F\u0440\u043E\u0441\u044B \u0432\u0445\u043E\u0434\u0430 \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0432\u0445\u043E\u0434.");
    let stopped = false,
      busy = false,
      timer;
    const check = async () => {
      if (stopped || busy || !status.isConnected || !$('#modal').open) return;
      clearTimeout(timer);
      busy = true;
      try {
        const answer = await post('/access/status', {
          challenge: result.challenge
        });
        if (!status.isConnected || !$('#modal').open) {
          stopped = true;
          return;
        }
        if (answer.status === 'approved') {
          stopped = true;
          status.textContent = __sferaText("\u0412\u0445\u043E\u0434 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u2026");
          await finish(answer);
          return;
        }
        if (answer.status === 'denied') {
          stopped = true;
          status.textContent = __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0432\u0445\u043E\u0434 \u0438\u043B\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0444\u0440\u0430\u0437\u0443 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F.");
          return;
        }
        if (answer.status === 'expired') {
          stopped = true;
          status.textContent = __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u0438\u0441\u0442\u0451\u043A. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0432\u0445\u043E\u0434.");
          return;
        }
        status.textContent = __sferaText("\u041E\u0436\u0438\u0434\u0430\u0435\u043C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u043D\u0430 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435\u2026");
      } catch (e) {
        status.textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u043C \u0437\u0430\u043F\u0440\u043E\u0441 \u043F\u0440\u0438 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0438 \u0441\u0432\u044F\u0437\u0438.");
      } finally {
        busy = false;
      }
      if (Date.now() >= result.expires) {
        stopped = true;
        status.textContent = __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u0438\u0441\u0442\u0451\u043A. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0432\u0445\u043E\u0434.");
      }
      if (!stopped) timer = setTimeout(check, 3000);
    };
    $('#modal-body').append(status, C.el('p', 'ui-group-hint', __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0434\u043E ") + new Date(result.expires).toLocaleTimeString(__sferaLocaleTag(), {
      hour: '2-digit',
      minute: '2-digit'
    })), button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435"), check), button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u043E \u0444\u0440\u0430\u0437\u0435"), recover, 'secondary'));
    timer = setTimeout(check, 1000);
  }
  async function recover() {
    recoveryCleanup?.();
    modal(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u0430"), '');
    const name = C.field(__sferaText("\u0418\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F"), $('#auth-username').value, 32),
      words = C.field(__sferaText("\u0424\u0440\u0430\u0437\u0430 \u0438\u0437 24 \u0441\u043B\u043E\u0432"), '', 1000, true),
      pass = C.field(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C"), '', 128);
    words.input.autocomplete = 'off';
    words.input.spellcheck = false;
    pass.input.type = 'password';
    pass.input.autocomplete = 'new-password';
    const error = C.el('p', 'error');
    error.role = 'alert';
    const submit = button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C"), async () => {
      submit.disabled = true;
      try {
        const result = await post('/access/recover', {
          username: name.input.value,
          phrase: words.input.value,
          password: pass.input.value
        });
        words.input.value = '';
        pass.input.value = '';
        await finish(result);
      } catch (e) {
        error.textContent = __sferaError(e.message);
      } finally {
        submit.disabled = false;
      }
    });
    $('#modal-body').append(name.wrapper, words.wrapper, pass.wrapper, C.el('p', 'ui-group-hint', __sferaText("\u0421\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0431\u0443\u0434\u0443\u0442 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u044B \u043F\u043E\u0441\u043B\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F.")), error, submit);
    const dialog = $('#modal');
    const cleanup = () => {
      words.input.value = pass.input.value = ''; observer.disconnect(); dialog.removeEventListener('close', cleanup);
      if (recoveryCleanup === cleanup) recoveryCleanup = null;
    };
    const observer = new MutationObserver(() => { if (!words.wrapper.isConnected) cleanup(); });
    observer.observe($('#modal-body'), { childList: true }); dialog.addEventListener('close', cleanup, { once: true }); recoveryCleanup = cleanup;
  }
  async function requests() {
    modal(__sferaText("\u0417\u0430\u043F\u0440\u043E\u0441\u044B \u0432\u0445\u043E\u0434\u0430"), '');
    const rows = await api('/security/requests');
    if (!rows.length) $('#modal-body').append(C.el('p', 'ui-group-hint', __sferaText("\u041D\u043E\u0432\u044B\u0445 \u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432 \u043D\u0435\u0442")));
    for (const row of rows) {
      const group = C.group(__sferaText("\u041D\u043E\u0432\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), [C.el('p', 'ui-group-hint', row.device_name + __sferaText(" \xB7 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0434\u043E ") + new Date(row.expires).toLocaleTimeString(__sferaLocaleTag(), {
        hour: '2-digit',
        minute: '2-digit'
      }))]);
      if (row.status === 'approved') {
        group.append(C.el('p', 'ui-group-hint', __sferaText("\u0412\u0445\u043E\u0434 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D; \u043D\u043E\u0432\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442 \u0432\u0445\u043E\u0434 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438.")));
      } else {
        const approve = button(__sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0432\u0445\u043E\u0434"), async () => {
          approve.disabled = deny.disabled = true;
          try {
            await post('/security/requests/' + row.id + '/approve');
            toast(__sferaText("\u0412\u0445\u043E\u0434 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D"));
            await requests();
          } catch (e) {
            toast(__sferaError(e.message));
            approve.disabled = deny.disabled = false;
          }
        });
        const deny = button(__sferaText("\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C"), async () => {
          if (!(await C.confirmAction(__sferaText("\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C \u0432\u0445\u043E\u0434?"), __sferaText("\u041D\u043E\u0432\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u0442 \u0434\u043E\u0441\u0442\u0443\u043F."), __sferaText("\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C")))) return;
          approve.disabled = deny.disabled = true;
          try {
            await post('/security/requests/' + row.id + '/deny');
            if (await C.confirmAction(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B?"), __sferaText("\u042D\u0442\u043E \u043E\u0442\u043A\u043B\u044E\u0447\u0438\u0442 \u0434\u0440\u0443\u0433\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430, \u043A\u0440\u043E\u043C\u0435 \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E."), __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C"))) await api('/sessions?others=1', {
              method: 'DELETE'
            });
            toast(__sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D"));
            await requests();
          } catch (e) {
            toast(__sferaError(e.message));
            approve.disabled = deny.disabled = false;
          }
        });
        const actions = C.el('div', 'ui-actions');
        actions.append(approve, deny);
        group.append(actions);
      }
      $('#modal-body').append(group);
    }
  }
  async function password() {
    modal(__sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"), '');
    const current = C.field(__sferaText("\u0422\u0435\u043A\u0443\u0449\u0438\u0439 \u043F\u0430\u0440\u043E\u043B\u044C"), '', 128),
      next = C.field(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C"), '', 128);
    current.input.type = next.input.type = 'password';
    current.input.autocomplete = 'current-password';
    next.input.autocomplete = 'new-password';
    $('#modal-body').append(current.wrapper, next.wrapper, button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"), async () => {
      await post('/security/password', {
        current: current.input.value,
        password: next.input.value
      });
      current.input.value = next.input.value = '';
      $('#modal').close();
      toast(__sferaText("\u041F\u0430\u0440\u043E\u043B\u044C \u0438\u0437\u043C\u0435\u043D\u0451\u043D, \u0434\u0440\u0443\u0433\u0438\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u044B"));
    }));
  }
  const recovery = button(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u0451\u0442\u0441\u044F \u0432\u043E\u0439\u0442\u0438?"), recover, 'secondary');
  $('#auth-form').after(recovery);
  $('#auth-form').onsubmit = async e => {
    e.preventDefault();
    if (authBusy) return;
    if (register && (!registrationInfo?.enabled || !registrationInfo.remaining)) {
      await registrationStatus();
      if (!registrationInfo?.enabled || !registrationInfo.remaining) return;
    }
    if (authBusy) return;
    authBusy = true;
    const submit = $('.auth-submit');
    registrationControls();
    $('#auth-error').textContent = '';
    const creating = register;
    let password = $('#auth-password').value, created = false;
    try {
      const result = await post(creating ? '/register' : '/login', {
        username: creating ? $('#auth-username').value.trim() : $('#auth-username').value.trim().replace(/^@/, ''),
        name: $('#auth-name').value,
        password
      });
      if (result.pending) {
        await challenge(result);
        return;
      }
      created = creating;
      await finish(result);
      if (creating) {
        try { await setup(password); }
        catch (error) { recoveryReminder(true); toast(R('phraseRetry', 'Аккаунт создан. Создайте фразу восстановления в разделе безопасности.') + ' ' + __sferaError(error.message)); }
      }
    } catch (e) {
      $('#auth-error').textContent = (created ? R('createdRetry', 'Аккаунт уже создан. Повторите вход с указанными логином и паролем.') + ' ' : '') + __sferaError(e.message);
      if (creating && !$('#auth').hidden) void registrationStatus();
    } finally {
      password = ''; authBusy = false; registrationControls();
    }
  };
  const previousAuthMode = authMode;
  authMode = function (...args) { const result = previousAuthMode(...args); void registrationStatus(); return result; };
  const previousAuth = showAuth;
  showAuth = function (...args) {
    recoveryCleanup?.(); recoveryReminder(false); registrationEpoch++; recoveryVersion++;
    const result = previousAuth(...args); queueMicrotask(() => { void registrationStatus(); }); return result;
  };
  registrationControls();
  window.addEventListener('sfera-network-change', () => { if (!$('#auth').hidden && register) void registrationStatus(); });
  window.sferaAccess = {
    setup,
    recover,
    requests,
    password,
    registrationStatus
  };
})();
