// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    N = sferaNetwork,
    rpc = v => N.rpc('devices', v),
    hint = t => {
      const p = C.el('p', 'ui-group-hint', t);
      p.style.overflowWrap = 'anywhere';
      return p;
    };
  const button = (label, fn, cls = 'secondary') => {
    const b = C.button(label, fn, cls);
    b.textContent = label;
    return b;
  };
  const field = (label, max = 16384) => {
    const f = C.field(label, '', max, true);
    f.input.rows = 5;
    return f;
  };
  async function card(title, value) {
    modal(title, '');
    const f = field(__sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430"));
    f.input.value = JSON.stringify(value);
    f.input.readOnly = true;
    $('#modal-body').append(f.wrapper, button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C"), async () => {
      await navigator.clipboard.writeText(f.input.value);
      toast(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E"));
    }), button(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), () => $('#modal').close()));
  }
  async function approve() {
    modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), '');
    const request = field(__sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u043E\u0432\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430")),
      fp = C.field(__sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043D\u043E\u0432\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"), '', 64);
    request.input.id = 'device-approval-request';
    fp.input.id = 'device-approval-fingerprint';
    const submit = button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), async () => {
      const value = JSON.parse(request.input.value),
        bundle = await rpc({
          op: 'approve',
          request: value,
          fingerprint: fp.input.value.trim()
        });
      await card(__sferaText("\u041E\u0442\u0432\u0435\u0442 \u043D\u043E\u0432\u043E\u043C\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0443"), bundle);
    }, 'primary');
    submit.id = 'device-approve';
    $('#modal-body').append(hint(__sferaText("\u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043D\u043E\u0432\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u043E \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u043C\u0443 \u043A\u0430\u043D\u0430\u043B\u0443. \u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u0435\u043C\u0443 \u043E\u0442\u0432\u0435\u0442\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F.")), request.wrapper, fp.wrapper, submit);
  }
  async function request() {
    modal(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), '');
    const user = C.field(__sferaText("ID \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u043D\u0430 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"), '', 80),
      make = button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441"), async () => {
        await card(__sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u043C\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0443"), await rpc({
          op: 'request',
          user: user.input.value.trim()
        }));
      }, 'primary');
    user.input.id = 'device-request-user';
    make.id = 'device-request-create';
    $('#modal-body').append(hint(__sferaText("\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u043F\u0443\u0441\u0442\u0443\u044E \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0443\u044E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443. ID \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u0432\u0438\u0434\u0435\u043D \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0433\u043E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F.")), user.wrapper, make, button(__sferaText("\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442 \u0438 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C"), install));
  }
  async function install() {
    modal(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), '');
    const bundle = field(__sferaText("\u041E\u0442\u0432\u0435\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430")),
      fp = C.field(__sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u043A\u043E\u0440\u043D\u0435\u0432\u043E\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), '', 64),
      authorityFp = C.field(__sferaText("\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u2014 \u043F\u043E\u0441\u043B\u0435 \u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0430\u0446\u0438\u0438"), '', 64);
    bundle.input.id = 'device-install-bundle';
    fp.input.id = 'device-install-fingerprint';
    const submit = button(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C"), async () => {
      await rpc({
        op: 'install',
        bundle: JSON.parse(bundle.input.value),
        fingerprint: fp.input.value.trim(),
        authorityFingerprint: authorityFp.input.value.trim()
      });
      location.reload();
    }, 'primary');
    submit.id = 'device-install';
    $('#modal-body').append(hint(__sferaText("\u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u043A\u043E\u0440\u043D\u0435\u0432\u043E\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u0441 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E\u043C. \u041F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 \u0438 \u0441\u0435\u0441\u0441\u0438\u0438 \u0441 \u043D\u0435\u0433\u043E \u043D\u0435 \u043A\u043E\u043F\u0438\u0440\u0443\u044E\u0442\u0441\u044F.")), bundle.wrapper, fp.wrapper, authorityFp.wrapper, submit);
  }
  async function peerCertificate() {
    modal(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"), '');
    const certificate = field(__sferaText("\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430")),
      fp = C.field(__sferaText("\u0418\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u043A\u043E\u0440\u043D\u0435\u0432\u043E\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"), '', 64);
    $('#modal-body').append(hint(__sferaText("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043E\u0431\u044B\u0447\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430. \u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u043F\u0440\u0438\u043D\u0438\u043C\u0430\u0435\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0443\u0436\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u0433\u043E \u043A\u043E\u0440\u043D\u0435\u0432\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430.")), certificate.wrapper, fp.wrapper, button(__sferaText("\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u0441\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442"), async () => {
      await rpc({
        op: 'peer-registry',
        registry: JSON.parse(certificate.input.value),
        fingerprint: fp.input.value.trim()
      });
      toast(__sferaText("\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u043F\u0440\u0438\u043D\u044F\u0442"));
      $('#modal').close();
    }, 'primary'));
  }
  async function rotate() {
    const s = await rpc({
      op: 'state'
    });
    modal(__sferaText("\u041A\u043B\u044E\u0447 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u043E\u043C"), '');
    const body = $('#modal-body');
    body.append(hint(__sferaText("\u0412\u0435\u0440\u0441\u0438\u044F \u043A\u043B\u044E\u0447\u0430: ") + s.authorityEpoch), hint(__sferaText("\u0422\u0435\u043A\u0443\u0449\u0438\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + s.authorityFingerprint), hint(__sferaText("\u041F\u043B\u0430\u043D\u043E\u0432\u0430\u044F \u0441\u043C\u0435\u043D\u0430 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442, \u043F\u043E\u043A\u0430 \u0441\u0442\u0430\u0440\u043E\u043C\u0443 \u043A\u043B\u044E\u0447\u0443 \u0434\u043E\u0432\u0435\u0440\u044F\u044E\u0442. \u041F\u043E\u0441\u043B\u0435 \u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0430\u0446\u0438\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u0438 \u0434\u0440\u0443\u0433\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0434\u043E\u043B\u0436\u043D\u044B \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C \u043D\u043E\u0432\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A. \u0421\u0442\u0430\u0440\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u043D\u0435 \u0443\u0434\u0430\u043B\u044F\u044E\u0442\u0441\u044F. \u041F\u043E\u0441\u043B\u0435 \u0441\u043C\u0435\u043D\u044B \u043D\u0443\u0436\u0435\u043D \u043D\u043E\u0432\u044B\u0439 \u0430\u0440\u0445\u0438\u0432 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F.")));
    const run = async mode => {
      if (state.call) throw Error('Завершите звонок перед сменой ключа');
      const result = await rpc({
        op: 'authority-rotate',
        mode
      });
      await card(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043A\u043B\u044E\u0447 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \xB7 \u0432\u0435\u0440\u0441\u0438\u044F ") + result.authorityEpoch, result.registry);
      $('#modal-body').prepend(hint(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + result.authorityFingerprint), hint(result.independentVerificationRequired ? __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0438 \u0441\u0432\u0435\u0440\u044F\u0439\u0442\u0435 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043F\u043E \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u043C\u0443 \u043A\u0430\u043D\u0430\u043B\u0443. \u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043F\u0440\u0438\u043D\u0438\u043C\u0430\u044E\u0442 \u0435\u0451 \u0447\u0435\u0440\u0435\u0437 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\u043D\u0430\u044F \u0441\u0432\u0435\u0440\u043A\u0430 \u043A\u043B\u044E\u0447\u0430\xBB. \u042D\u0442\u043E \u043D\u0435 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0437\u0430\u0449\u0438\u0442\u0430 \u043F\u043E\u0441\u043B\u0435 \u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0430\u0446\u0438\u0438.") : __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u0441\u043C\u043E\u0433\u0443\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0431\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0430. \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u0430\u0440\u0445\u0438\u0432 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F.")));
    };
    const planned = button(__sferaText("\u041F\u043B\u0430\u043D\u043E\u0432\u0430\u044F \u0441\u043C\u0435\u043D\u0430"), () => run('planned'), 'primary');
    planned.id = 'authority-rotate-planned';
    planned.disabled = !s.canManage;
    const compromised = button(__sferaText("\u0421\u043C\u0435\u043D\u0430 \u043F\u043E\u0441\u043B\u0435 \u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0430\u0446\u0438\u0438"), () => run('reverify'), 'danger');
    compromised.id = 'authority-rotate-reverify';
    compromised.disabled = s.device === 'd-' + s.rootFingerprint;
    body.append(planned, compromised);
    if (compromised.disabled) body.append(hint(__sferaText("\u0414\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u0441\u0446\u0435\u043D\u0430\u0440\u0438\u044F \u0441\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0435 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0432 \u043F\u0443\u0441\u0442\u0443\u044E \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0443\u044E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043D\u043E\u0432\u0430\u044F identity \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430, \u043E\u0442\u043B\u0438\u0447\u043D\u0430\u044F \u043E\u0442 \u0441\u0442\u0430\u0440\u043E\u0433\u043E \u043A\u043E\u0440\u043D\u0435\u0432\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430.")));
  }
  async function authorityReview() {
    modal(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u043D\u0430\u044F \u0441\u0432\u0435\u0440\u043A\u0430 \u043A\u043B\u044E\u0447\u0430"), '');
    const certificate = field(__sferaText("\u041D\u043E\u0432\u0430\u044F \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430")),
      fingerprint = C.field(__sferaText("\u041D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430"), '', 64),
      info = hint(__sferaText("\u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u043A\u043B\u044E\u0447 \u0441 \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0435\u043C \u043F\u043E \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u043C\u0443 \u043A\u0430\u043D\u0430\u043B\u0443. \u0421\u0442\u0430\u0440\u0430\u044F \u043F\u043E\u0434\u043F\u0438\u0441\u044C \u043F\u043E\u0441\u043B\u0435 \u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0430\u0446\u0438\u0438 \u043D\u0435 \u0434\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u043B\u0438\u0447\u043D\u043E\u0441\u0442\u044C."));
    certificate.input.id = 'authority-review-card';
    fingerprint.input.id = 'authority-review-fingerprint';
    let reviewed, registry;
    const confirm = button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043D\u043E\u0432\u044B\u0439 \u043A\u043B\u044E\u0447"), async () => {
      const latest = JSON.parse(certificate.input.value);
      if (JSON.stringify(latest) !== JSON.stringify(registry)) throw Error('Карточка изменилась — проверьте её заново');
      await rpc({
        op: 'authority-confirm',
        registry,
        fingerprint: fingerprint.input.value.trim(),
        digest: reviewed.digest
      });
      fingerprint.input.value = '';
      toast(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043A\u043B\u044E\u0447 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D"));
      await settings();
    }, 'primary');
    confirm.id = 'authority-confirm';
    confirm.disabled = true;
    const check = button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443"), async () => {
      registry = JSON.parse(certificate.input.value);
      reviewed = await rpc({
        op: 'authority-inspect',
        registry
      });
      info.textContent = __sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442: ") + reviewed.user + __sferaText(" \xB7 \u0432\u0435\u0440\u0441\u0438\u044F ") + reviewed.epoch + __sferaText(" \xB7 \u043D\u043E\u0432\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + reviewed.fingerprint + __sferaText(" \xB7 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432: ") + reviewed.devices.length + __sferaText(". \u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u0439 \u0441\u0432\u0435\u0440\u043A\u0438.");
      confirm.disabled = !/^[a-f0-9]{64}$/.test(fingerprint.input.value.trim());
    });
    check.id = 'authority-inspect';
    fingerprint.input.addEventListener('input', () => confirm.disabled = !reviewed || !/^[a-f0-9]{64}$/.test(fingerprint.input.value.trim()));
    certificate.input.addEventListener('input', () => {
      reviewed = null;
      confirm.disabled = true;
    });
    $('#modal-body').append(info, certificate.wrapper, check, fingerprint.wrapper, confirm);
  }
  async function saveArchive(archive) {
    if (window.sfera?.saveRecovery) {
      const result = await sfera.saveRecovery(archive);
      toast(__sferaText("\u0410\u0440\u0445\u0438\u0432 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D: ") + result.path);
      return;
    }
    const text = JSON.stringify(archive);
    if (window.SferaAndroid?.saveFile) {
      SferaAndroid.saveFile('Sfera-recovery.json', 'application/json', btoa(unescape(encodeURIComponent(text))));
      return;
    }
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([text], {
        type: 'application/json'
      }));
    a.href = url;
    a.download = 'Sfera-recovery.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function backup() {
    modal(__sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435"), '');
    const withHistory = C.el('input');
    withHistory.type = 'checkbox';
    withHistory.id = 'device-backup-history';
    const label = C.el('label');
    label.append(withHistory, C.el('span', null, __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0443\u044E \u0438\u0441\u0442\u043E\u0440\u0438\u044E")));
    const body = $('#modal-body');
    body.append(hint(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u0430\u0440\u0445\u0438\u0432 \u0438 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043A\u043B\u044E\u0447. \u0411\u0435\u0437 \u043A\u043B\u044E\u0447\u0430 \u0430\u0440\u0445\u0438\u0432 \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u0442\u044C. \u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0441\u043B\u0438 \u043E\u043D\u0430 \u0431\u044B\u043B\u0430 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u042D\u0442\u043E \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0442\u0435\u0440\u0438, \u0430 \u043D\u0435 \u0440\u043E\u0442\u0430\u0446\u0438\u044F \u0441\u043A\u043E\u043C\u043F\u0440\u043E\u043C\u0435\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u0439 authority.")), label, button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u044B\u0439 \u0430\u0440\u0445\u0438\u0432"), async () => {
      const value = await rpc({
        op: 'export-begin',
        history: withHistory.checked
      });
      let archive = '';
      try {
        for (let offset = 0; offset < value.size; offset += 65536) archive += (await rpc({
          op: 'export-part',
          id: value.id,
          offset
        })).data;
      } finally {
        await rpc({
          op: 'export-close',
          id: value.id
        });
      }
      body.replaceChildren(hint(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u043E\u0431\u0430 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E. \u041A\u043B\u044E\u0447 \u043D\u0435 \u0432\u0445\u043E\u0434\u0438\u0442 \u0432 \u0444\u0430\u0439\u043B \u0430\u0440\u0445\u0438\u0432\u0430.")), button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0430\u0440\u0445\u0438\u0432"), () => saveArchive({
        v: 1,
        archive,
        includesHistory: value.includesHistory
      })));
      const key = C.field(__sferaText("\u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"), '', 64);
      key.input.type = 'password';
      key.input.value = value.key;
      key.input.readOnly = true;
      key.input.id = 'device-recovery-key';
      body.append(key.wrapper, button(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C / \u0441\u043A\u0440\u044B\u0442\u044C"), () => key.input.type = key.input.type === 'password' ? 'text' : 'password'), button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u043B\u044E\u0447"), () => navigator.clipboard.writeText(key.input.value)), button(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), () => {
        key.input.value = '';
        $('#modal').close();
      }));
    }, 'primary'));
  }
  async function recover() {
    modal(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442"), '');
    const file = C.el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.id = 'device-recovery-file';
    const key = C.field(__sferaText("\u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"), '', 64);
    key.input.type = 'password';
    key.input.id = 'device-import-key';
    const status = hint(__sferaText("\u0418\u043C\u043F\u043E\u0440\u0442 \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C. \u0421\u0442\u0430\u0440\u044B\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F."));
    const submit = button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C"), async () => {
      if (!file.files[0] || file.files[0].size > 16 * 1024 * 1024) throw Error('Нужен архив до 16 МиБ');
      const value = JSON.parse(await file.files[0].text());
      if (value.v !== 1 || typeof value.archive !== 'string' || value.archive.length > 12 * 1024 * 1024) throw Error('Неверный архив');
      submit.disabled = true;
      try {
        const transfer = await rpc({
          op: 'import-begin',
          size: value.archive.length,
          key: key.input.value.trim()
        });
        for (let offset = 0; offset < value.archive.length; offset += 65536) await rpc({
          op: 'import-part',
          id: transfer.id,
          offset,
          data: value.archive.slice(offset, offset + 65536)
        });
        await rpc({
          op: 'import-finish',
          id: transfer.id
        });
        key.input.value = '';
        location.reload();
      } finally {
        submit.disabled = false;
      }
    }, 'primary');
    submit.id = 'device-recover';
    $('#modal-body').append(status, file, key.wrapper, submit);
  }
  function deviceRow(d, s) {
    const row = C.el('div', 'ui-row'),
      text = C.el('div', null, (d.device === s.device ? __sferaText("\u042D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E") : __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E")) + ' · ' + (d.status === 'active' ? __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E") : __sferaText("\u041E\u0442\u043E\u0437\u0432\u0430\u043D\u043E"))),
      fp = C.el('small', null, d.fingerprint);
    row.style.display = 'grid';
    row.style.gap = '8px';
    text.style.minWidth = '0';
    text.style.overflowWrap = 'anywhere';
    fp.style.display = 'block';
    fp.style.marginTop = '6px';
    text.append(fp);
    row.append(text);
    if (d.status === 'active' && d.device !== s.device) {
      const actions = C.el('div');
      actions.style.display = 'flex';
      actions.style.flexWrap = 'wrap';
      actions.style.gap = '8px';
      actions.append(button(__sferaText("\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u044E"), () => rpc({
        op: 'sync',
        device: d.device
      })));
      if (s.canManage) actions.append(button(__sferaText("\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C"), async () => {
        await rpc({
          op: 'revoke',
          device: d.device
        });
        await settings();
      }, 'danger'));
      row.append(actions);
    }
    return row;
  }
  async function settings() {
    const s = await rpc({
      op: 'state'
    });
    modal(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), '');
    const body = $('#modal-body');
    if (!s.ready) {
      body.append(hint(__sferaText("\u041A\u0430\u0436\u0434\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 \u0438 \u0441\u0435\u0441\u0441\u0438\u0438. \u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0430\u043A\u0442\u0438\u0432\u0438\u0440\u0443\u0435\u0442 \u043D\u043E\u0432\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u043F\u0440\u043E\u0444\u0438\u043B\u044F; \u043F\u0440\u0435\u0436\u043D\u0438\u0435 \u043F\u0430\u043A\u0435\u0442\u044B \u0435\u0433\u043E \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u044E\u0442.")), button(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u043C\u0438"), async () => {
        await rpc({
          op: 'initialize'
        });
        await settings();
      }, 'primary'));
      return;
    }
    body.append(hint(__sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442: ") + s.user), hint(__sferaText("\u041A\u043E\u0440\u043D\u0435\u0432\u043E\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + s.rootFingerprint), hint(__sferaText("\u041A\u043B\u044E\u0447 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F: \u0432\u0435\u0440\u0441\u0438\u044F ") + s.authorityEpoch + ' · ' + s.authorityFingerprint));
    if (s.authorityStale) body.append(hint(__sferaText("\u0412 \u044D\u0442\u043E\u0439 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u043F\u0440\u0435\u0436\u043D\u0438\u0439 signing key. \u041E\u043D \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u043C \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u043E\u043C; \u043D\u0443\u0436\u0435\u043D \u0441\u0432\u0435\u0436\u0438\u0439 \u0430\u0440\u0445\u0438\u0432 \u0438\u043B\u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u043D\u043E\u0432\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430.")));
    for (const d of s.devices) body.append(deviceRow(d, s));
    if (s.canManage) body.append(button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), approve), button(__sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435"), backup));
    body.append(button(__sferaText("\u041A\u043B\u044E\u0447 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u043E\u043C"), rotate), button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u043D\u0430\u044F \u0441\u0432\u0435\u0440\u043A\u0430 \u043A\u043B\u044E\u0447\u0430"), authorityReview), button(__sferaText("\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u043C\u043E\u0435\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), async () => card(__sferaText("\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), await rpc({
      op: 'certificate'
    }))), button(__sferaText("\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"), peerCertificate));
  }
  const prior = sferaNetworkFeatures.settings;
  sferaNetworkFeatures.settings = async () => {
    const groups = await prior();
    groups.push(C.group(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0438 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435"), [button(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), settings), button(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), request), button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0438\u0437 \u0430\u0440\u0445\u0438\u0432\u0430"), recover)]));
    return groups;
  };
  function authActions() {
    if (!N.available || $('#device-auth-actions')) return;
    const box = C.el('div');
    box.id = 'device-auth-actions';
    box.append(button(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), request), button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442"), recover));
    $('.auth-form')?.append(box);
  }
  N.ready.then(authActions).catch(() => {});
  window.sferaDevices = {
    settings,
    request,
    install,
    approve,
    backup,
    recover,
    peerCertificate,
    rotate,
    authorityReview
  };
})();
