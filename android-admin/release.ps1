param([switch]$InitializeKey, [switch]$SkipBuild)
$ErrorActionPreference = 'Stop'

function Test-LastCommand([string]$operation) {
    if ($LASTEXITCODE -ne 0) { throw "$operation failed ($LASTEXITCODE)" }
}

if (!$env:JAVA_HOME -or !$env:ANDROID_HOME) {
    throw 'Set JAVA_HOME to JDK 17 and ANDROID_HOME to the Android SDK.'
}
$buildTools = Join-Path $env:ANDROID_HOME 'build-tools\35.0.0'
$keyRoot = Join-Path $env:USERPROFILE '.android\kraviona-admin'
$store = Join-Path $keyRoot 'release.p12'
$secret = Join-Path $keyRoot 'password.dpapi'
$apk = Join-Path $PSScriptRoot 'Kraviona-Admin.apk'
Push-Location $PSScriptRoot
try {
    if (!$SkipBuild) {
        & .\gradlew.bat :app:assembleRelease --console plain
        Test-LastCommand 'Gradle build'
    }
    $unsigned = (Resolve-Path 'app\build\outputs\apk\release\app-release-unsigned.apk').Path
    if ($InitializeKey) {
        if ((Test-Path $store) -or (Test-Path $secret)) { throw 'Signing key already exists. Omit -InitializeKey.' }
        New-Item -ItemType Directory -Force -Path $keyRoot | Out-Null
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($bytes)
        $rng.Dispose()
        $env:KRAVIONA_APK_PASS = [Convert]::ToBase64String($bytes)
        ConvertTo-SecureString $env:KRAVIONA_APK_PASS -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $secret
        & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore $store -storetype PKCS12 -storepass:env KRAVIONA_APK_PASS -alias admin -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Kraviona Admin, O=Kraviona"
        Test-LastCommand 'Key generation'
    }
    $protectedPassword = Get-Content -LiteralPath $secret | ConvertTo-SecureString
    $env:KRAVIONA_APK_PASS = [Net.NetworkCredential]::new('', $protectedPassword).Password
    & "$buildTools\apksigner.bat" sign --ks $store --ks-key-alias admin --ks-pass env:KRAVIONA_APK_PASS --v4-signing-enabled false --out $apk $unsigned
    Test-LastCommand 'APK signing'
    & "$buildTools\apksigner.bat" verify --verbose --print-certs $apk
    Test-LastCommand 'APK signature verification'
    & "$buildTools\zipalign.exe" -c 4 $apk
    Test-LastCommand 'APK alignment'
    Get-FileHash -Algorithm SHA256 -LiteralPath $apk
} finally {
    Remove-Item Env:\KRAVIONA_APK_PASS -ErrorAction SilentlyContinue
    Pop-Location
}
