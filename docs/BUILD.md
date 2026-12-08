# Сборка и запуск TAMOS

## Сервер и клиент Windows

Установите Node.js версии 22.15 или новее и npm. В корне репозитория выполните:

```sh
npm ci
npm run server
```

Сервер откроется на `http://127.0.0.1:4310`. Убедитесь, что `/api/health` возвращает версию `1.15.9`. Для запуска клиента Windows откройте второй терминал и выполните `npm start`. При самостоятельном запуске клиента он запустит локальный сервер, если порт 4310 свободен. Для сервера без Electron можно установить зависимости командой `npm ci --omit=dev`.

Для проверок выполните `npm test`. Тесты создают отдельные базы и аккаунты в папке `work`.

### Настройка адреса

Пример локальных параметров сервера находится в `.env.example`. Скопируйте его в `.env` для настройки хоста, порта, каталога данных или включения Agent API. При разработке для отдельного профиля клиента укажите `SFERA_PROFILE`. Адрес удалённого сервера для нового профиля клиента можно задать переменной `SFERA_SERVER_URL` с адресом HTTPS.

### Установщик Windows x64

Для сборки нужны Python 3.12 или новее, NSIS 3, ZIP Electron `44.2.0` для Windows x64 и архив npm-пакета `ws` версии из `package-lock.json`. Выполните `npm ci --prefix core/network/native` для подготовки DPAPI. Скрипт проверяет контрольную сумму архива `ws` по lock-файлу.

```powershell
python scripts/build-windows-release.py `
  --electron C:/tools/electron-v44.2.0-win32-x64.zip `
  --ws-package C:/tools/ws-8.21.3.tgz `
  --native-modules core/network/native/node_modules `
  --makensis C:/tools/nsis/makensis.exe `
  --build-dir ./work/windows-release `
  --output ./output/TAMOS-Windows-x64-1.15.17-Setup.exe `
  --version 1.15.17 --origin https://2.27.106.110
```

Для каждой сборки задайте новую рабочую папку. `--origin` задаёт HTTPS-адрес для первого запуска установочной версии. Профиль установочной версии хранится отдельно от программы в `%LOCALAPPDATA%\TAMOS\desktop-data`.

### Экспериментальный P2P в Windows

Обычная серверная переписка доступна после шагов выше. Для отдельной проверки P2P соберите нативный модуль из Rust:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.129 --locked
cargo build --locked --release --target wasm32-unknown-unknown --manifest-path core/network/olm/Cargo.toml
wasm-bindgen --target nodejs --out-dir core/network/olm/pkg core/network/olm/target/wasm32-unknown-unknown/release/sfera_olm.wasm
npm ci --prefix core/network/native
```

Запускайте Windows-клиент с `SFERA_NETWORK_EXPERIMENT=1` и отдельным `SFERA_PROFILE`. Для связи через свои узлы требуется настроенная сеть и добавленные контакты. Схема конфигурации и протокол находятся в модулях [core/network](../core/network/).

## Android

Нужны JDK 17, Gradle 8.14, Node.js, Python 3, Rust с поддержкой Android, Android SDK Platform 36 и NDK 28.2.13676358. Установите SDK и NDK через Android SDK Manager. Укажите `ANDROID_SDK_ROOT` или `ANDROID_HOME` с путём к SDK.

Из корня репозитория выполните:

```sh
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
gradle -p android :app:assembleFdroidDebug :app:testFdroidDebugUnitTest
```

Готовый APK для разработки появится в `android/app/build/outputs/apk/fdroid/debug/`. У него отдельный идентификатор `app.tamos.messenger.fdroiddebug` и локальная debug-подпись Android. Нативный JNI собирается из исходников Rust и C для четырёх ABI. Gradle копирует общие ресурсы `public/` и Android-версии отдельных файлов из `android/web-overrides/`. Если Python доступен под другим именем, задайте `TAMOS_PYTHON`.

Android-версия 1.15.17 для F-Droid по умолчанию подключается к https://2.27.106.110. Проверяйте сетевые сценарии через доступный HTTPS-сервер. При смене адреса для собственной сборки сверяйте настройки в [Gradle](../android/app/build.gradle), [ConnectionPolicy.java](../android/app/src/main/java/app/sfera/messenger/ConnectionPolicy.java), [MainActivity.java](../android/app/src/main/java/app/sfera/messenger/MainActivity.java) и [адаптере сетевых запросов](../public/ip-transport.js).

Неподписанный APK для репозитория TAMOS собирается через `gradle -p android :app:assembleFdroidRelease`. Подробности и порядок проверки описаны в [FDROID.md](FDROID.md).
