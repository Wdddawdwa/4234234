<#
PowerShell-Helfer zum sicheren Setzen des DISCORD_TOKEN in .env
Verwendung: powershell -ExecutionPolicy Bypass -File .\scripts\set-token.ps1
#>

$envFile = Join-Path (Get-Location) '.env'

if (-Not (Test-Path $envFile)) {
  "DISCORD_TOKEN=`nCLIENT_ID=`nAUTHORIZED_ROLE_ID=`nGUILD_ID=" | Out-File -FilePath $envFile -Encoding utf8
  Write-Host "Neue .env Datei erstellt." -ForegroundColor Green
}

$secure = Read-Host "Discord Bot Token eingeben (Eingabe versteckt)" -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))

if ($plain.Length -lt 10) {
  Write-Host "Token zu kurz oder leer. Abbruch." -ForegroundColor Red
  exit 1
}

$content = Get-Content $envFile -Raw
if ($content -match 'DISCORD_TOKEN=.*') {
  $content = $content -replace 'DISCORD_TOKEN=.*', "DISCORD_TOKEN=$plain"
} else {
  $content += "`nDISCORD_TOKEN=$plain"
}

$content | Set-Content $envFile -Encoding utf8 -NoNewline

Write-Host "`n✅ Token gesetzt in .env (maskiert): " -NoNewline -ForegroundColor Green
Write-Host ($plain.Substring(0, 4) + '...' + $plain.Substring($plain.Length - 4))

$plain = $null
$secure = $null

Write-Host "`n👉 Überprüfe den Token mit: npm run check-token" -ForegroundColor Cyan
