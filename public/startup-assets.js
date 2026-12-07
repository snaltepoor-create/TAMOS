'use strict';
(() => {
  let code;
  try {
    code = localStorage.getItem('sfera.language') || window.SferaAndroid?.language?.() || window.sfera?.languageCode?.();
  } catch {}
  const languages = new Set('ru en de fr es it pt tr pl uk kk uz zh ja ko ar fa hi'.split(' '));
  const file = '/locale-bundle-' + (languages.has(code) ? code : 'ru') + '.js';
  // Insert before the deferred locale engine so other deferred scripts can translate during setup.
  document.write('<script defer src="' + file + '"><\/script>');

  const loads = new Map();
  function load(url) {
    if (!loads.has(url)) {
      const sheet = url.endsWith('.css');
      const element = document.createElement(sheet ? 'link' : 'script');
      if (sheet) {
        element.rel = 'stylesheet';
        element.href = url;
      } else element.src = url;
      loads.set(url, new Promise((resolve, reject) => {
        element.onload = resolve;
        element.onerror = () => {
          loads.delete(url);
          element.remove();
          reject(new Error(url));
        };
        document.head.append(element);
      }));
    }
    return loads.get(url);
  }
  window.tamosAssets = {
    map: () => Promise.all([load('/vendor/leaflet/leaflet.css'), load('/vendor/leaflet/leaflet.js')]),
  };
  const editor = {
    async open(...args) {
      await load('/media-edit-model.js');
      await load('/media-editor.js');
      return window.sferaMediaEditor.open(...args);
    },
    close() {},
    discard() {},
  };
  const administration = {
    async open(...args) {
      await load('/admin-ui.js');
      return window.tamosAdmin.open(...args);
    },
    close() {},
  };
  window.sferaMediaEditor = editor;
  window.tamosAdmin = administration;
})();
