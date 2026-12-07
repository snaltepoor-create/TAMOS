import os
import platform
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sdk = os.environ.get('ANDROID_SDK_ROOT') or os.environ.get('ANDROID_HOME')
if not sdk:
    raise SystemExit('Set ANDROID_SDK_ROOT to your Android SDK directory.')

host_tags = {'Windows': 'windows-x86_64', 'Linux': 'linux-x86_64', 'Darwin': 'darwin-x86_64'}
host = host_tags.get(platform.system())
if not host:
    raise SystemExit('Unsupported build host for the Android NDK.')
bin_dir = Path(sdk) / 'ndk/28.2.13676358/toolchains/llvm/prebuilt' / host / 'bin'
if not bin_dir.is_dir():
    raise SystemExit(f'Android NDK 28.2.13676358 is required: {bin_dir}')

crate = root / 'core/network/olm'
build = root / 'android/app/build'
target_dir = build / 'network-cargo'
flags = ['--locked', '--manifest-path', str(crate / 'Cargo.toml')]
if os.environ.get('TAMOS_CARGO_OFFLINE') == '1':
    flags.append('--offline')
targets = (
    ('aarch64-linux-android', 'aarch64-linux-android', 'arm64-v8a'),
    ('armv7-linux-androideabi', 'armv7a-linux-androideabi', 'armeabi-v7a'),
    ('i686-linux-android', 'i686-linux-android', 'x86'),
    ('x86_64-linux-android', 'x86_64-linux-android', 'x86_64'),
)

for target, compiler, abi in targets:
    suffix = '.cmd' if os.name == 'nt' else ''
    clang = bin_dir / f'{compiler}28-clang{suffix}'
    env = dict(os.environ, CARGO_TARGET_DIR=str(target_dir))
    env['CARGO_TARGET_' + target.replace('-', '_').upper() + '_LINKER'] = str(clang)
    subprocess.run(['cargo', 'build', '--release', '--target', target, *flags], env=env, check=True)
    output = build / 'network-jni' / abi / 'libsfera_network.so'
    output.parent.mkdir(parents=True, exist_ok=True)
    library = target_dir / target / 'release/libsfera_olm.a'
    subprocess.run([str(clang), '-shared', '-fPIC', str(root / 'android/app/src/main/cpp/olm-jni.c'),
                    str(library), '-llog', '-landroid', '-ldl', '-lm',
                    '-Wl,-z,max-page-size=16384', '-o', str(output)], check=True)

metadata = build / 'network-cargo-metadata.json'
with metadata.open('wb') as file:
    subprocess.run(['cargo', 'metadata', '--filter-platform', targets[0][0], '--format-version', '1',
                    *flags], stdout=file, check=True)
subprocess.run(['node', 'scripts/network-android-licenses.cjs', str(metadata)], cwd=root, check=True)
