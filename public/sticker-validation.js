// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(root => {
  function validate(type, m, rules) {
    const r = rules[type],
      errors = [];
    if (!r) return [__sferaText("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0442\u0438\u043F \u043D\u0430\u0431\u043E\u0440\u0430")];
    if (!r.formats.includes(m.mime)) errors.push(__sferaText("\u041D\u0443\u0436\u0435\u043D ") + r.formats.map(x => x.split('/')[1].toUpperCase()).join(__sferaText(" \u0438\u043B\u0438 ")));
    if (m.width !== r.width || m.height !== r.height) errors.push(__sferaText("\u041D\u0443\u0436\u0435\u043D \u0445\u043E\u043B\u0441\u0442 {p0} \xD7 {p1} px", r.width, r.height));
    if (m.size > r.maxBytes) errors.push(__sferaText("\u0420\u0430\u0437\u043C\u0435\u0440: \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ") + r.maxBytes / 1024 + __sferaText(" \u041A\u0411"));
    if (type === 'static' && m.animated) errors.push(__sferaText("\u0414\u043B\u044F \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0430\u043D\u0438\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0431\u043E\u0440"));
    if (type === 'static' && !m.transparent) errors.push(__sferaText("\u041D\u0443\u0436\u0435\u043D \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0439 \u0444\u043E\u043D"));
    if (type === 'animated' && !m.animated) errors.push(__sferaText("\u0424\u0430\u0439\u043B \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u044E"));
    if (r.maxDuration && (!(m.duration > 0) || m.duration > r.maxDuration + .001)) errors.push(__sferaText("\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C: \u0434\u043E ") + r.maxDuration + __sferaText(" \u0441\u0435\u043A\u0443\u043D\u0434"));
    if (r.maxFps && (!(m.fps > 0) || m.fps > r.maxFps + .05)) errors.push(__sferaText("\u0427\u0430\u0441\u0442\u043E\u0442\u0430: \u0434\u043E ") + r.maxFps + __sferaText(" \u043A\u0430\u0434\u0440\u043E\u0432/\u0441"));
    if (r.codec && m.codec !== r.codec) errors.push(__sferaText("\u041D\u0443\u0436\u0435\u043D \u043A\u043E\u0434\u0435\u043A ") + r.codec.toUpperCase());
    if (r.audio === false && m.audio) errors.push(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u0435 \u0437\u0432\u0443\u043A\u043E\u0432\u0443\u044E \u0434\u043E\u0440\u043E\u0436\u043A\u0443"));
    return errors;
  }
  if (typeof module !== 'undefined') module.exports = validate;else root.validateSticker = validate;
})(globalThis);
