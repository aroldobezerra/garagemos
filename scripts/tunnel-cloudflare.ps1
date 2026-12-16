param(
  [int]$Port = 3102,
  [string]$Hostname = "localhost"
)

$ErrorActionPreference = "Stop"

function Fail([string]$Message) {
  Write-Host $Message -ForegroundColor Red
  Read-Host "Pressione Enter para fechar"
  throw $Message
}

$cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cloudflared) {
  foreach ($candidate in @(
    "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe",
    "$env:ProgramFiles\cloudflared\cloudflared.exe"
  )) {
    if (Test-Path -LiteralPath $candidate) {
      $cloudflared = $candidate
      break
    }
  }
}

if (-not $cloudflared) {
  Fail "cloudflared não encontrado. Instale o Cloudflare Tunnel antes de continuar."
}

$origin = "http://${Hostname}:${Port}"

try {
  Invoke-WebRequest -Uri "$origin/entrar" -UseBasicParsing -TimeoutSec 5 | Out-Null
} catch {
  Fail "Servidor local não responde em $origin. Inicie o dev primeiro (npm run dev -- -p $Port)."
}

Write-Warning "O túnel expõe este ambiente publicamente. Use somente em desenvolvimento/demo e encerre com Ctrl+C."
Write-Host "Tunnel Cloudflare -> $origin"
Write-Host "A URL pública https://<id>.trycloudflare.com aparece em alguns segundos nos logs abaixo."
Write-Host "Se o dev foi iniciado antes da configuração allowedDevOrigins, reinicie-o para o HMR funcionar."

& $cloudflared tunnel --url $origin --no-autoupdate

Read-Host "Túnel encerrado. Pressione Enter para fechar"
