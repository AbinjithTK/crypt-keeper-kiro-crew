# Records the primary screen for a short Crypt Keeper demo clip, then cuts a 1080p version.
# Usage: powershell -ExecutionPolicy Bypass -File tools\record-demo.ps1 [-Seconds 45] [-Out F:\demo]
param([int]$Seconds = 45, [string]$Out = "$PWD\demo-out")

New-Item -ItemType Directory -Force $Out | Out-Null
$raw = Join-Path $Out "crypt-keeper-raw.mp4"
$final = Join-Path $Out "crypt-keeper-1080p.mp4"

Write-Host "Recording starts in 3 seconds and stops by itself after $Seconds s."
Start-Sleep 3
ffmpeg -y -hide_banner -loglevel error -f gdigrab -framerate 30 -draw_mouse 1 -t $Seconds -i desktop `
  -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p $raw

# 1080p, H.264, no audio track, ready to drop into the main edit.
ffmpeg -y -hide_banner -loglevel error -i $raw -vf "scale=1920:-2:flags=lanczos" `
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -an $final
Write-Host "Done: $final"
