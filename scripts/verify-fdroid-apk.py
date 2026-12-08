import re
import subprocess
import sys
import zipfile
from pathlib import Path

if len(sys.argv) != 4 or sys.argv[3] not in {'release', 'debug'}:
    raise SystemExit('Usage: python verify-fdroid-apk.py APK AAPT release|debug')

apk, aapt = map(Path, sys.argv[1:3])
channel = sys.argv[3]
package = 'app.tamos.messenger' + ('.fdroiddebug' if channel == 'debug' else '')


def dump(*args):
    return subprocess.check_output([str(aapt), 'dump', *args], encoding='utf-8', errors='replace')


badging = dump('badging', str(apk))
assert f"package: name='{package}' versionCode='281' versionName='1.15.17'" in badging, 'Unexpected package or version'
assert ('application-debuggable' in badging) == (channel == 'debug'), 'Unexpected debug flag'
manifest = dump('xmltree', str(apk), 'AndroidManifest.xml')
for identifier in ('REQUEST_INSTALL_PACKAGES', 'com.google.android.gms', 'com.google.firebase',
                   'com.google.mlkit', '.UpdateProvider'):
    assert identifier not in manifest, f'Manifest contains {identifier}'
assert 'app.sfera.messenger.IpBackgroundService' in manifest or '.IpBackgroundService' in manifest, 'Missing background service'

with zipfile.ZipFile(apk) as archive:
    assert archive.testzip() is None, 'APK not readable'
    names = archive.namelist()
    dex = [entry for entry in names if re.fullmatch(r'classes\d*\.dex', entry)]
    assert dex, 'APK does not contain DEX'
    for entry in dex:
        contents = archive.read(entry)
        for descriptor in (b'Lcom/google/android/gms/', b'Lcom/google/firebase/', b'Lcom/google/mlkit/',
                           b'Lapp/sfera/messenger/AppUpdate;', b'Lapp/sfera/messenger/UpdateProvider;',
                           b'Lapp/sfera/messenger/PilotVideoCast;', b'Lapp/sfera/messenger/LocalTranslation;',
                           b'Lcom/wireguard/', b'Lapp/sfera/messenger/TamosVpn;'):
            assert descriptor not in contents, f'{entry} contains {descriptor!r}'
    for abi in ('arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'):
        assert f'lib/{abi}/libsfera_network.so' in names, f'No native library for {abi}'
    assert not any('libtranslate_jni.so' in name or name.startswith('firebase-') for name in names)
    root = Path(__file__).resolve().parents[1]
    for document in ('LICENSE', 'NOTICE'):
        assert archive.read(f'assets/licenses/{document}') == (root / document).read_bytes(), document
    assert b'https://2.27.106.110' in archive.read('assets/web/ip-transport.js')
    assert b'"1.15.17"' in archive.read('assets/web/build-info.js')
    for asset in ('updates.js', 'release-key.js', 'release-key.json', 'tamos-vpn.js'):
        assert f'assets/web/{asset}' not in names, f'APK bundles self-updater asset {asset}'
        assert f'src="/{asset}"'.encode() not in archive.read('assets/web/index.html')

print(f'APK verified: {package} {channel}. No Google SDK classes or Android APK installer. Four native ABIs.')
