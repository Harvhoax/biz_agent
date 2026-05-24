# Windows PowerShell launch script for BizAgent
param(
    [int]$Port = 8000,
    [switch]$NoReload = $false
)

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $ProjectRoot

if (-not (Test-Path ".venv\Scripts\Activate.ps1")) {
    Write-Error "Virtual environment not found at .venv\. Run: python -m venv .venv; .venv\Scripts\Activate.ps1; pip install -e ."
    exit 1
}

if (-not (Test-Path ".env")) {
    Write-Warning "No .env file found. Copy .env.example to .env and fill in DEEPSEEK_API_KEY"
}

. ".venv\Scripts\Activate.ps1"

$reloadFlag = if ($NoReload) { "" } else { "--reload" }

Write-Host @"
============================
  BizAgent Gateway v0.1.0
============================
  Port     : $Port
  Reload   : $(-not $NoReload)
  LLM      : DeepSeek
============================
"@ -ForegroundColor Cyan

python -m uvicorn bizagent.gateway.main:app --host 0.0.0.0 --port $Port $reloadFlag
