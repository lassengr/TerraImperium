param([ValidatePattern('^Windows[-a-zA-Z0-9]*$')][string]$target='Windows')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
node build.cjs
if ($LASTEXITCODE) {throw "Spieldaten fehlen."}
if (!(Test-Path -LiteralPath 'desktop\sdk\lib\net462\Microsoft.Web.WebView2.Core.dll')) {
 $sdk = "desktop\webview2.zip"
 Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg" -OutFile $sdk
 Expand-Archive -LiteralPath $sdk -DestinationPath "desktop\sdk" -Force
}
New-Item -ItemType Directory -Force -Path $target | Out-Null
Copy-Item -LiteralPath 'desktop\sdk\lib\net462\Microsoft.Web.WebView2.Core.dll','desktop\sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll','desktop\sdk\build\native\x64\WebView2Loader.dll','desktop\sdk\LICENSE.txt','desktop\sdk\NOTICE.txt' -Destination $target -Force
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32icon:desktop\terra.ico /resource:desktop\terra.game,Terra.Game /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:$target\Microsoft.Web.WebView2.Core.dll /reference:$target\Microsoft.Web.WebView2.WinForms.dll "/out:$target\Terra Imperium.exe" desktop\Program.cs
if ($LASTEXITCODE) {throw "Kompilierung fehlgeschlagen."}
Copy-Item -LiteralPath "Liesmich.md" -Destination (Join-Path $target "Anleitung.md") -Force
