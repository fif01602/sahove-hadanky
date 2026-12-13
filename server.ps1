# Jednoduchý lokálny webserver bez závislostí — slúži len na to, aby sa
# dala appka spustiť dvojklikom bez inštalácie čohokoľvek (Python, Node...).
# Appka potrebuje bežať cez http://, nie priamym otvorením index.html,
# kvôli fetch('puzzles.json') a ES modulom v js/main.js.

$root = $PSScriptRoot
$port = 53219

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
} catch {
    Write-Host "Nepodarilo sa spustit server na porte $port."
    Write-Host "Skus zavriet ine okno servera (ak uz jedno bezi) a spustit znova."
    Write-Host ""
    Write-Host "Chyba: $($_.Exception.Message)"
    Read-Host "Stlac Enter pre zatvorenie"
    exit 1
}

$url = "http://localhost:$port/index.html"
Start-Process $url

Write-Host "========================================"
Write-Host " Sachove ulohy bezia na $url"
Write-Host " Toto okno NEZATVARAJ, kym hras."
Write-Host " Pre ukoncenie zatvor toto okno."
Write-Host "========================================"
Write-Host ""

$mime = @{
    ".html" = "text/html"
    ".js"   = "application/javascript"
    ".css"  = "text/css"
    ".json" = "application/json"
    ".png"  = "image/png"
    ".csv"  = "text/csv"
    ".ico"  = "image/x-icon"
}

while ($listener.IsListening) {
    $ctx = $listener.GetContext()

    # 🛠️ Admin panel → uloženie Šťastných hodiniek do happy-hour.json (len tento počítač)
    if ($ctx.Request.HttpMethod -eq 'POST' -and $ctx.Request.Url.LocalPath -eq '/admin/happy-hour') {
        try {
            $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
            $body = $reader.ReadToEnd()
            $null = $body | ConvertFrom-Json  # skontroluje, že je to platný JSON
            [System.IO.File]::WriteAllText((Join-Path $root 'happy-hour.json'), $body, (New-Object System.Text.UTF8Encoding($false)))
            $ctx.Response.StatusCode = 200
        } catch {
            $ctx.Response.StatusCode = 400
        }
        $ctx.Response.OutputStream.Close()
        continue
    }

    $reqPath = $ctx.Request.Url.LocalPath.TrimStart('/')
    if ($reqPath -eq '') { $reqPath = 'index.html' }
    $fullPath = Join-Path $root $reqPath

    if (Test-Path $fullPath -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ext = [System.IO.Path]::GetExtension($fullPath)
        $ctx.Response.ContentType = if ($mime[$ext]) { $mime[$ext] } else { "application/octet-stream" }
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $ctx.Response.StatusCode = 404
    }
    $ctx.Response.OutputStream.Close()
}
