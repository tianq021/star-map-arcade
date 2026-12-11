param([ValidateSet('install','start','stop','restart','status','uninstall')][string]$Action='status')
$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot -Parent
$hostScript = Join-Path $PSScriptRoot 'host.pyw'
$data = Join-Path $env:LOCALAPPDATA 'StarMapArcade'
$startupLink = Join-Path ([Environment]::GetFolderPath('Startup')) '星图游艺室服务.lnk'
$menuLink = Join-Path ([Environment]::GetFolderPath('Programs')) '星图游艺室.lnk'
$description = '星图游艺室本机服务 · 登录时启动'
$url = 'http://127.0.0.1:4173/'
$shell = New-Object -ComObject WScript.Shell

function Get-Health {
    try { return (Invoke-RestMethod -Uri ($url+'api/health') -TimeoutSec 2).service -eq 'star-map-arcade' }
    catch { return $false }
}
function Stop-Arcade {
    $pidFile = Join-Path $data 'host.pid'
    if (!(Test-Path -LiteralPath $pidFile)) { return }
    $ownerId = 0
    if (![int]::TryParse([IO.File]::ReadAllText($pidFile), [ref]$ownerId)) { return }
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$ownerId"
    if (!$owner -or $owner.Name -ne 'pythonw.exe' -or !$owner.CommandLine.Contains($hostScript)) { return }
    [IO.File]::WriteAllText((Join-Path $data 'stop.request'), 'stop')
    for ($i=0; $i -lt 60 -and (Test-Path -LiteralPath $pidFile); $i++) { Start-Sleep -Milliseconds 200 }
    if (Test-Path -LiteralPath $pidFile) { throw '服务未确认停止。请查看 service.log。' }
}
function Set-Menu([bool]$online) {
    $link = $shell.CreateShortcut($menuLink)
    $file = Join-Path $project 'index.html'
    $explorer = Join-Path $env:WINDIR 'explorer.exe'
    if ($link.TargetPath -and $link.TargetPath -ne $file -and !($link.TargetPath -eq $explorer -and $link.Arguments -eq $url)) { return }
    if ($online) {
        $link.TargetPath=$explorer; $link.Arguments=$url
    } else {
        $link.TargetPath=$file; $link.Arguments=''
    }
    $link.WorkingDirectory=$project; $link.Description='星图游艺室 · 游戏大厅'; $link.Save()
}
if ($Action -eq 'status') {
    [pscustomobject]@{Running=(Get-Health); LoginStartup=(Test-Path -LiteralPath $startupLink); Lobby=$url; Data=$data}
    return
}
if ($Action -in 'stop','uninstall') {
    if ($Action -eq 'uninstall' -and (Test-Path -LiteralPath $startupLink)) {
        if ($shell.CreateShortcut($startupLink).Description -ne $description) { throw '启动项与本项目不匹配。' }
        Remove-Item -LiteralPath $startupLink
        Set-Menu $false
    }
    Stop-Arcade
    return
}
if ($Action -eq 'restart') { Stop-Arcade }
$node = (Get-Command node.exe).Source
$pythonw = (Get-Command pythonw.exe).Source
& $node -e "require('node:sqlite')"
if ($LASTEXITCODE -ne 0) { throw '需要支持内置 SQLite 的 Node.js 22.13 或更高版本。' }
$arguments = '"'+$hostScript+'" "'+$node+'"'
if ($Action -eq 'install') {
    $link=$shell.CreateShortcut($startupLink)
    if ($link.TargetPath -and $link.Description -ne $description) { throw '存在同名的其他启动项。' }
    $link.TargetPath=$pythonw; $link.Arguments=$arguments; $link.WorkingDirectory=$project
    $link.Description=$description; $link.Save()
}
Start-Process -FilePath $pythonw -ArgumentList $arguments -WorkingDirectory $project -WindowStyle Hidden
for ($i=0; $i -lt 35; $i++) {
    if (Get-Health) {
        if ($Action -eq 'install') { Set-Menu $true }
        Write-Output "游戏大厅 $url"
        return
    }
    Start-Sleep -Milliseconds 250
}
throw "本机服务尚未就绪，请查看 $data\service.log。"
