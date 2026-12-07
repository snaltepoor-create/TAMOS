'use strict';
const fs = require('node:fs');
const path = require('node:path');

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://178.255.127.35; media-src 'self' blob: https://178.255.127.35; connect-src 'self' https://178.255.127.35 wss://178.255.127.35; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
const assets = new Map([['/startup-assets.js',['startup-assets.js','text/javascript']],['/tamos-vpn.js',['tamos-vpn.js','text/javascript']],['/agent-ui.js',['agent-ui.js','text/javascript']],['/agent-ui.css',['agent-ui.css','text/css']],['/tamos-interface.css',['tamos-interface.css','text/css']],['/workspace.css',['workspace.css','text/css']],['/workspace-ui.js',['workspace-ui.js','text/javascript']],['/components.css',['components.css','text/css']],['/channel-posts.js',['channel-posts.js','text/javascript']],['/channel-model.js',['channel-model.js','text/javascript']],['/channels-ui.js',['channels-ui.js','text/javascript']],['/channels-ui.css',['channels-ui.css','text/css']],['/channel-live.js',['channel-live.js','text/javascript']],['/local-translation.js',['local-translation.js','text/javascript']],['/group-model.js',['group-model.js','text/javascript']],['/groups-ui.js',['groups-ui.js','text/javascript']],['/groups-ui.css',['groups-ui.css','text/css']],['/community-create.js',['community-create.js','text/javascript']],['/community-create.css',['community-create.css','text/css']],['/discovery-ui.js',['discovery-ui.js','text/javascript']],['/support-ui.js',['support-ui.js','text/javascript']],['/admin-ui.js',['admin-ui.js','text/javascript']],['/support-key.js',['support-key.js','text/javascript']],['/ip-transport.js',['ip-transport.js','text/javascript']],['/support-ui.css',['support-ui.css','text/css']],["/locales-data.js",["locales-data.js","text/javascript"]],["/locales-engine.js",["locales-engine.js","text/javascript"]],["/locales.css",["locales.css","text/css"]],['/devices-ui.js',['devices-ui.js','text/javascript']],['/community-calls.js',['community-calls.js','text/javascript']],['/community-calls.css',['community-calls.css','text/css']],['/communities.js',['communities.js','text/javascript']],['/account-network.js',['account-network.js','text/javascript']],['/network-files.js',['network-files.js','text/javascript']],['/local-network.js',['local-network.js','text/javascript']],['/network-features.js',['network-features.js','text/javascript']], ['/network-router.js',['network-router.js','text/javascript']],['/network-ui.js',['network-ui.js','text/javascript']],['/music-licenses.json',['music-licenses.json','application/json']],['/music.js',['music.js','text/javascript']],['/music.css',['music.css','text/css']],['/music-worker.js',['music-worker.js','text/javascript']],['/navigation-motion.js',['navigation-motion.js','text/javascript']],['/navigation-transitions.js',['navigation-transitions.js','text/javascript']],['/navigation-motion.css',['navigation-motion.css','text/css']],['/mobile-screens.js',['mobile-screens.js','text/javascript']],['/share-edit.css',['share-edit.css','text/css']],['/mobile-screens.css',['mobile-screens.css','text/css']],['/security-ui.js',['security-ui.js','text/javascript']],['/release-key.js',['release-key.js','text/javascript']],['/updates.js',['updates.js','text/javascript']],['/draft-sync.js',['draft-sync.js','text/javascript']],['/call-diagnostics.js',['call-diagnostics.js','text/javascript']],['/conversation-polish.js',['conversation-polish.js','text/javascript']],['/polish.css',['polish.css','text/css']],['/media-viewer.js',['media-viewer.js','text/javascript']],['/sticker-validation.js',['sticker-validation.js','text/javascript']],['/sticker-packs.js',['sticker-packs.js','text/javascript']],['/sticker-rules.json',['sticker-rules.json','application/json']],['/attachment-gallery.js',['attachment-gallery.js','text/javascript']],['/orbita-media.css',['orbita-media.css','text/css']],['/playback.js',['playback.js','text/javascript']],['/call-ui.js',['call-ui.js','text/javascript']],['/refinements.css',['refinements.css','text/css']],['/account-access.js',['account-access.js','text/javascript']],['/orbita.css',['orbita.css','text/css']],['/media-cache.js',['media-cache.js','text/javascript']], ['/message-actions.js',['message-actions.js','text/javascript']], ['/orbita.js',['orbita.js','text/javascript']],['/build-info.js',['build-info.js','text/javascript']],['/call-push.js',['call-push.js','text/javascript']],['/transfers.js',['transfers.js','text/javascript']],['/modern.css',['modern.css','text/css']],['/modern.js',['modern.js','text/javascript']], ['/locales.js',['locales.js','text/javascript']], ['/call-quality.js',['call-quality.js','text/javascript']],['/media-edit-model.js',['media-edit-model.js','text/javascript']],['/media-editor.js',['media-editor.js','text/javascript']],['/sharing-model.js',['sharing-model.js','text/javascript']],['/sharing.js',['sharing.js','text/javascript']],['/forwarding.js',['forwarding.js','text/javascript']],['/vendor/leaflet/leaflet.js',['vendor/leaflet/leaflet.js','text/javascript']],['/vendor/leaflet/leaflet.css',['vendor/leaflet/leaflet.css','text/css']],['/vendor/leaflet/images/marker-icon.png',['vendor/leaflet/images/marker-icon.png','image/png']],['/vendor/leaflet/images/marker-icon-2x.png',['vendor/leaflet/images/marker-icon-2x.png','image/png']],['/vendor/leaflet/images/marker-shadow.png',['vendor/leaflet/images/marker-shadow.png','image/png']],['/media-compose.js',['media-compose.js','text/javascript']],['/media-flow.js',['media-flow.js','text/javascript']],['/user-profile.js',['user-profile.js','text/javascript']],['/background-ui.js',['background-ui.js','text/javascript']],['/upgrades.css',['upgrades.css','text/css']], ['/ux-ui.js',['ux-ui.js','text/javascript']], ['/composer-ui.js',['composer-ui.js','text/javascript']], ['/conversation.css',['conversation.css','text/css']], ['/emoji-groups.json',['data/emoji-groups.json','application/json']], ['/fonts/NotoColorEmoji.ttf',['fonts/NotoColorEmoji.ttf','font/ttf']], ['/android-bridge.js',['android-bridge.js','text/javascript']], ['/media-pack.js',['media-pack.js','text/javascript']], ['/media-pack.css',['media-pack.css','text/css']], ['/emoji-data.json',['data/emoji.json','application/json']],
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/reliable.js', ['reliable.js', 'text/javascript']],
  ['/storage.js', ['storage.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/classic.css', ['classic.css', 'text/css']],
  ['/ui-components.js', ['ui-components.js', 'text/javascript']],
  ['/navigation.js', ['navigation.js', 'text/javascript']],
  ['/settings-panel.js', ['settings-panel.js', 'text/javascript']],
  ['/logo.svg', ['logo.svg', 'image/svg+xml']],
]);

// Preserve the backend origin (and existing IndexedDB) while loading only the
// exact allowlisted UI assets from this installation. API requests and WebSocket
// connections continue to use the real backend; no offline responses are forged.
for (const {code} of require('../public/i18n/languages.json')) {
  const file = 'locale-bundle-' + code + '.js';
  assets.set('/' + file, [file, 'text/javascript']);
}
function installDesktopShell(ses, getOrigin, publicDir, strict=()=>false, media) {
  const bundled = new Map();
  const handler = async request => {
    const url = new URL(request.url);
    const ipOnly=require('../package.json').tamosIpOnly===true;
    if(url.origin===getOrigin()&&url.pathname.startsWith('/_p2p-media/'))return media?media(request):new Response(null,{status:404});
    const asset = url.origin === getOrigin() && assets.get(url.pathname);
    if (asset && ['GET', 'HEAD'].includes(request.method)) {
      const [file, mime] = asset;
      if (!bundled.has(file)) bundled.set(file, fs.promises.readFile(path.join(publicDir, file)));
      let body;
      try { body = await bundled.get(file); } catch { bundled.delete(file); return new Response(null,{status:404}); }
      return new Response(request.method === 'HEAD' ? null : body, { headers: {
        'Content-Type': mime + '; charset=utf-8',
        'Content-Security-Policy': strict()?CSP.replace(' https://tile.openstreetmap.org','').replace("connect-src 'self'", "connect-src "+getOrigin()+"/_p2p-media/"):CSP,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        'X-Sfera-Shell': 'packaged',
      }});
    }
    // Bypass this handler to prevent recursive interception. Use the same
    // Chromium session so TLS verification and request cancellation stay intact.
    if(strict())return new Response(JSON.stringify({error:'Decentralized: central backend disabled'}),{status:503,headers:{'Content-Type':'application/json'}});
    const target=ipOnly?require('./connection-policy.cjs').target(request.url):request.url;
    return ses.fetch(target===request.url?request:new Request(target,request), { bypassCustomProtocolHandlers: true });
  };
  ses.protocol.handle('http', handler);
  ses.protocol.handle('https', handler);
}

module.exports = { installDesktopShell };
