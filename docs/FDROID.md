# TAMOS для F-Droid

TAMOS 1.15.17 (281) выпускается под [GNU AGPLv3](../LICENSE). Условия сторонних компонентов указаны в [NOTICE](../NOTICE). Оба файла включены в APK.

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

## Официальный каталог F-Droid

[Метаданные для fdroiddata](fdroid/app.tamos.messenger.yml) указывают на тег v1.15.17. После открытия исходников выполните проверку рецепта в рабочей копии fdroiddata и отправьте merge request. У F-Droid есть собственная проверка исходников, зависимостей и сборки. Пакет сохраняет ID app.tamos.messenger. При стандартной подписи каталога Android сможет обновлять APK с той же подписью. Для обновления поверх APK TAMOS из GitHub или Uptodown понадобится подтверждённая воспроизводимая сборка с подписью TAMOS.

[Подача заявки](https://f-droid.org/en/docs/Submitting_to_F-Droid_Quick_Start_Guide/) · [Подпись и воспроизводимость](https://f-droid.org/en/docs/Reproducible_Builds/)

## Собственный каталог TAMOS

1. Подпишите релизный APK официальным ключом TAMOS. Для обновления установленного приложения Android проверяет пакет, код версии и подпись.
2. Поместите подписанный APK в repo/ рабочего каталога отдельного репозитория TAMOS. Для индекса используется отдельный ключ репозитория.
3. Запустите fdroid update, проверьте подписанный индекс и загрузите содержимое repo/ на HTTPS-хост. Пользователи добавляют репозиторий по HTTPS-адресу и отпечатку его ключа.

[Инструкция F-Droid по собственным репозиториям](https://f-droid.org/docs/Setup_an_F-Droid_App_Repo/)
