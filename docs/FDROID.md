# Репозиторий TAMOS в клиенте F-Droid

TAMOS 1.15.16 (280) распространяется через отдельный репозиторий. Лицензия проекта PolyForm Noncommercial 1.0.0 описана в [LICENSE](../LICENSE). Сторонние лицензии указаны в [NOTICE](../NOTICE). Сборка включает обе эти копии в ресурсах APK.

## Сборка

Нужны OpenJDK 17, Gradle 8.14, Python 3, Node.js, Rust 1.100.0 с Android-таргетами, SDK Platform 36, Build Tools 36.0.0 и NDK 28.2.13676358. Укажите ANDROID_SDK_ROOT на каталог Android SDK. Из корня репозитория выполните:

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
gradle -p android :app:assembleFdroidRelease :app:testFdroidDebugUnitTest
python3 scripts/verify-fdroid-apk.py \
  android/app/build/outputs/apk/fdroid/release/app-fdroid-release-unsigned.apk \
  "$ANDROID_SDK_ROOT/build-tools/36.0.0/aapt" release
```

Для проверки на устройстве используйте assembleFdroidDebug. Тестовый пакет app.tamos.messenger.fdroiddebug можно установить рядом с релизным app.tamos.messenger.

## Выпуск

1. Подпишите релизный APK официальным ключом TAMOS. Для обновления установленного приложения Android проверяет пакет, код версии и подпись.
2. Поместите подписанный APK в repo/ рабочего каталога отдельного репозитория TAMOS. Для индекса используется отдельный ключ репозитория.
3. Запустите fdroid update, проверьте подписанный индекс и загрузите содержимое repo/ на HTTPS-хост. Пользователи добавляют репозиторий по HTTPS-адресу и отпечатку его ключа.

[Инструкция F-Droid по собственным репозиториям](https://f-droid.org/docs/Setup_an_F-Droid_App_Repo/)
