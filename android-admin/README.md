# Kraviona Admin for Android

Install [Kraviona-Admin.apk](./Kraviona-Admin.apk) on Android 8.0 or newer. Use an up-to-date Android System WebView and an internet connection. Open the APK from your phone's Files app and allow installation from that source if Android asks. You can turn the permission off after installing.

Sign in using your existing Kraviona username or email, password and the displayed challenge. The backend grants full access to `super_admin`. The app respects existing `admin` and `editor` permissions. No credentials, database copy or admin tokens are packaged.

## How it works

The Java activity opens the deployed Next.js dashboard at https://admin.kraviona.com inside Android WebView. The existing panel and its API at https://api.kraviona.com/api/v1 handle authentication, uploads and data operations. Changes made in the app affect the live site. Updates to the hosted panel apply immediately. Local web changes need deployment before the app can see them.

The native bottom bar provides Home, Posts, Write, Media and More. More shows the role-specific section list, unread counts for super admins, reload and sign out. The web sidebar and account menu also remain available. The system document picker supports multiple uploads and saves lead and subscriber CSV exports up to 4 MiB. The panel's Print action opens Android printing. External links open through Android. Screenshots are blocked to protect dashboard data.

The app uses a WebMessagePort restricted to the admin origin. The bundled script reads the current account and notification summary with session cookies. The backend remains responsible for every access check. The only requested Android permission is internet access.

## Rebuild on Windows

Use JDK 17, Android SDK platform 35 and Build Tools 35.0.0. From this folder on the build machine run

```powershell
$env:JAVA_HOME = 'C:\tools\jdk-17'
$env:ANDROID_HOME = 'C:\tools\android-sdk'
.\gradlew.bat :app:assembleDebug
.\release.ps1
```

The signed output is `Kraviona-Admin.apk`. Increment versionCode and versionName in app/build.gradle for updates. The debug build has its own application ID. The release key is outside Git under `%USERPROFILE%\.android\kraviona-admin\release.p12`. Its password is encrypted with Windows DPAPI for this user and machine. Keep a secure backup of the keystore and its password in a password manager before migrating PCs. The encrypted password file alone is not portable. Never share these with APK recipients. Only use `-InitializeKey` for a first distribution with a new identity. Android requires the original signing key for updates.

## Verification

Run `node --test test/panel.test.mjs` from this folder to compare the Android menu against the web sidebar and check role-based API requests. The Android test below covers simulated sign-in, navigation, counts, CSV and upload picker requests, editor restrictions and the sign-out confirmation. It cancels document requests before any files are saved or uploaded.

Run `.\gradlew.bat :app:assembleDebug :app:assembleDebugAndroidTest` with an Android emulator available. Install both debug APKs from `app/build/outputs/apk` and invoke `adb shell am instrument -w com.kraviona.admin.debug.test/com.kraviona.admin.PanelSmokeTest`. The instrumentation uses an isolated debug package with synthetic data. The release package includes no fixtures. Check the live sign-in screen separately. Use a designated test account for any authenticated production checks.
