# Design Archive 상시 실행 설치
# - 시작프로그램: 로그인하면 서버가 창 없이 켜진다
# - 시작 메뉴 · 바탕화면: "Design Archive" 를 누르면 Chrome 앱 창으로 열린다
# 지우기: .\scripts\windows\install.ps1 -Uninstall
param([switch]$Uninstall)

$sh = New-Object -ComObject WScript.Shell
$startup = Join-Path ([Environment]::GetFolderPath("Startup")) "Design Archive Server.lnk"
$apps = @(
  (Join-Path ([Environment]::GetFolderPath("Programs")) "Design Archive.lnk"),
  (Join-Path ([Environment]::GetFolderPath("Desktop")) "Design Archive.lnk")
)

if ($Uninstall) {
  Remove-Item ($apps + $startup) -ErrorAction SilentlyContinue
  "바로가기를 지웠어요. 켜져 있는 서버는 그대로예요."
  return
}

$vbs = Join-Path $PSScriptRoot "start-hidden.vbs"
$lnk = $sh.CreateShortcut($startup)
$lnk.TargetPath = "wscript.exe"
$lnk.Arguments = "`"$vbs`""
$lnk.Save()

$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
foreach ($path in $apps) {
  $lnk = $sh.CreateShortcut($path)
  $lnk.TargetPath = $chrome
  $lnk.Arguments = "--app=http://127.0.0.1:4100"
  $lnk.Save()
}

"설치했어요. 다음 로그인부터 서버가 자동으로 켜져요."
