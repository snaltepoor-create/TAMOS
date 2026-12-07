// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
// JavaScript, public/sharing-model.js, bounded typed shares and display-only forwarding metadata.
'use strict';

(function (root, factory) {
  const value = factory();
  if (typeof module === 'object' && module.exports) module.exports = value;else root.SferaSharing = value;
})(globalThis, () => {
  const SHARE = '@sfera-share-v1:',
    CAPTION = '@sfera-caption-v1:',
    FORWARD = '@sfera-forward-v1:';
  const string = (v, max) => typeof v === 'string' && v.length <= max;
  function share(v) {
    if (!v || v.v !== 1 || Object.keys(v).some(k => !['v', 'type', 'name', 'userId', 'username', 'phone', 'lat', 'lon', 'accuracy', 'label'].includes(k))) return null;
    if (v.type === 'contact' && string(v.name, 100) && v.name.trim() && (!v.userId || /^[A-Za-z0-9_-]{1,80}$/.test(v.userId)) && (!v.username || /^[a-z0-9_]{3,32}$/i.test(v.username)) && (!v.phone || /^\+?[0-9 ()-]{3,32}$/.test(v.phone))) return v;
    if (v.type === 'location' && Number.isFinite(v.lat) && Math.abs(v.lat) <= 90 && Number.isFinite(v.lon) && Math.abs(v.lon) <= 180 && (!v.label || string(v.label, 160)) && (!v.accuracy || Number.isFinite(v.accuracy) && v.accuracy >= 0 && v.accuracy <= 100000)) return v;
    return null;
  }
  function encode(v) {
    v = share({
      v: 1,
      ...v
    });
    if (!v) throw Error('Некорректные данные вложения');
    return SHARE + JSON.stringify(v);
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > 4000 || !text.startsWith(SHARE)) return null;
    try {
      return share(JSON.parse(text.slice(SHARE.length)));
    } catch {
      return null;
    }
  }
  function poster(value) {
    if (!string(value, 12000) || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)) return false;
    try {
      const b = atob(value.split(',')[1]);
      if (b.charCodeAt(0) !== 255 || b.charCodeAt(1) !== 216) return false;
      let at = 2;
      while (at + 9 < b.length) {
        if (b.charCodeAt(at) !== 255) return false;
        const marker = b.charCodeAt(at + 1),
          len = b.charCodeAt(at + 2) * 256 + b.charCodeAt(at + 3);
        if (len < 2) return false;
        if ([192, 193, 194].includes(marker)) {
          const h = b.charCodeAt(at + 5) * 256 + b.charCodeAt(at + 6),
            w = b.charCodeAt(at + 7) * 256 + b.charCodeAt(at + 8);
          return w > 0 && h > 0 && w <= 320 && h <= 320;
        }
        at += 2 + len;
      }
    } catch {}
    return false;
  }
  function readCaption(text) {
    if (typeof text !== 'string' || text.length > 16000 || !text.startsWith(CAPTION)) return null;
    try {
      const v = JSON.parse(text.slice(CAPTION.length));
      if (v.v !== 1 || !string(v.text, 16000) || v.poster && !poster(v.poster) || v.author && !string(v.author, 100) || Object.keys(v).some(k => !['v', 'text', 'poster', 'author'].includes(k))) return null;
      return v;
    } catch {
      return null;
    }
  }
  function caption(text, {
    cover = null,
    author = null,
    limit = 16000
  } = {}) {
    if (!string(text, limit)) throw Error('Слишком длинная подпись');
    if (!cover && !author) return text;
    if (cover && !poster(cover)) throw Error('Некорректная обложка');
    const result = CAPTION + JSON.stringify({
      v: 1,
      text,
      ...(cover ? {
        poster: cover
      } : {}),
      ...(author ? {
        author: String(author).slice(0, 100)
      } : {})
    });
    if (result.length > limit) throw Error('Подпись вместе с обложкой превышает лимит. Сократите подпись.');
    return result;
  }
  function forward(text, author) {
    const result = FORWARD + JSON.stringify({
      v: 1,
      text,
      author: String(author || '').slice(0, 100)
    });
    if (result.length > 16000) throw Error('Слишком длинное сообщение для пересылки');
    return result;
  }
  function readForward(text) {
    if (typeof text !== 'string' || text.length > 16000 || !text.startsWith(FORWARD)) return null;
    try {
      const v = JSON.parse(text.slice(FORWARD.length));
      return v.v === 1 && string(v.text, 16000) && string(v.author, 100) && Object.keys(v).every(k => ['v', 'text', 'author'].includes(k)) ? v : null;
    } catch {
      return null;
    }
  }
  function summary(text) {
    const c = readCaption(text);
    if (c) return c.text;
    const f = readForward(text);
    if (f) return summary(f.text);
    const s = parse(text);
    return s ? s.type === 'contact' ? __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442 \xB7 ") + s.name : __sferaText("\u041C\u0435\u0441\u0442\u043E \xB7 ") + (s.label || s.lat.toFixed(5) + ', ' + s.lon.toFixed(5)) : text;
  }
  return {
    encode,
    parse,
    caption,
    readCaption,
    poster,
    forward,
    readForward,
    summary
  };
});
