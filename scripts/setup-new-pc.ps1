<#
.SYNOPSIS
  Set up a new Windows PC for the moneystudy reels project.

.DESCRIPTION
  Run this on the NEW PC after installing the tools (see SETUP-NEW-PC.md) and logging in to
  GitHub with the account that owns the repos (gh auth login).
  It never handles secrets: .env and GEMINI_API_KEY are set by hand afterwards.

  Steps: check tools -> clone repos -> install skills -> restore private assets -> Python
  packages -> TTS venv -> npm install -> print the remaining manual steps.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File setup-new-pc.ps1 -DryRun   # only show what would happen
  powershell -ExecutionPolicy Bypass -File setup-new-pc.ps1
#>
param(
    [string]$Root = "D:\Claude\moneystudy",
    [string]$Owner = "oss5dunk",
    [switch]$SkipTts,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$Repo        = Join-Path $Root "repo"
$SkillsRepo  = Join-Path (Split-Path $Root -Parent) "youtube-skills"
$PrivateTmp  = Join-Path $Root "_private_tmp"
$SkillsHome  = Join-Path $env:USERPROFILE ".claude\skills"
$MemoryKey   = ($Root -replace '[:\\/]', '-')
$MemoryDir   = Join-Path $env:USERPROFILE ".claude\projects\$MemoryKey\memory"

function Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Run($desc, [scriptblock]$sb) {
    if ($DryRun) { Write-Host "  [dry-run] $desc" -ForegroundColor DarkGray; return }
    Write-Host "  $desc" -ForegroundColor DarkGray
    & $sb
}

Step "1/8 Check tools"
$missing = @()
foreach ($t in @(
    @{ n = "git";    w = "Git.Git" },
    @{ n = "gh";     w = "GitHub.cli" },
    @{ n = "node";   w = "OpenJS.NodeJS" },
    @{ n = "python"; w = "Python.Python.3.12" })) {
    if (Get-Command $t.n -ErrorAction SilentlyContinue) { Write-Host "  ok   $($t.n)" }
    else { Write-Host "  MISSING $($t.n)  ->  winget install $($t.w)" -ForegroundColor Yellow; $missing += $t.n }
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
    Write-Host "  note: ffmpeg not on PATH; imageio-ffmpeg (installed below) is used instead" -ForegroundColor DarkGray
}
if ($missing.Count -gt 0 -and -not $DryRun) { throw "Install the missing tools above, open a NEW terminal, and run again." }

Step "2/8 GitHub login"
if (-not $DryRun) {
    gh auth status *> $null
    if ($LASTEXITCODE -ne 0) { throw "Not logged in. Run: gh auth login   (use the $Owner account), then run this script again." }
    Write-Host "  logged in"
} else { Write-Host "  [dry-run] gh auth status" -ForegroundColor DarkGray }

Step "3/8 Folder layout under $Root"
Run "create $Root, media\{drafts,ready,posted,cache}, inbox, keep" {
    foreach ($d in @("", "media\drafts", "media\ready", "media\posted", "media\cache", "inbox", "keep")) {
        New-Item -ItemType Directory -Force -Path (Join-Path $Root $d) | Out-Null
    }
}

Step "4/8 Clone repositories"
Run "gh repo clone $Owner/moneystudy -> $Repo" {
    if (Test-Path (Join-Path $Repo ".git")) { git -C $Repo pull --ff-only } else { gh repo clone "$Owner/moneystudy" $Repo }
}
Run "gh repo clone $Owner/youtube-skills -> $SkillsRepo" {
    if (Test-Path (Join-Path $SkillsRepo ".git")) { git -C $SkillsRepo pull --ff-only } else { gh repo clone "$Owner/youtube-skills" $SkillsRepo }
}

Step "5/8 Install skills into ~/.claude/skills"
Run "install-skills.ps1" { & (Join-Path $SkillsRepo "install-skills.ps1") | Out-Null }

Step "6/8 Restore private assets (voice sample, characters, notes, Claude memory)"
Run "clone $Owner/moneystudy-private -> $PrivateTmp" {
    if (Test-Path $PrivateTmp) { Remove-Item -Recurse -Force $PrivateTmp }
    gh repo clone "$Owner/moneystudy-private" $PrivateTmp
}
Run "copy skill-assets -> $SkillsHome\youtube-to-reels\assets" {
    $dst = Join-Path $SkillsHome "youtube-to-reels\assets"
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    Copy-Item (Join-Path $PrivateTmp "skill-assets\*") $dst -Force
}
Run "copy keep\ and inbox\ (skip files that already exist)" {
    foreach ($d in @("keep", "inbox")) {
        Get-ChildItem (Join-Path $PrivateTmp $d) -File | ForEach-Object {
            $to = Join-Path (Join-Path $Root $d) $_.Name
            if (-not (Test-Path -LiteralPath $to)) { Copy-Item -LiteralPath $_.FullName $to }
        }
    }
}
Run "copy Claude memory -> $MemoryDir (skip files that already exist)" {
    New-Item -ItemType Directory -Force -Path $MemoryDir | Out-Null
    Get-ChildItem (Join-Path $PrivateTmp "claude-memory") -File | ForEach-Object {
        $to = Join-Path $MemoryDir $_.Name
        if (-not (Test-Path -LiteralPath $to)) { Copy-Item -LiteralPath $_.FullName $to }
    }
}
Run "remove $PrivateTmp" { Remove-Item -Recurse -Force $PrivateTmp }

Step "7/8 Python packages and TTS environment"
# google-genai is pinned: 2.29.0 is the version the scripts were verified with (3.x rejected the AQ.* API key with 401)
Run "pip install numpy pillow google-genai==2.29.0 youtube-transcript-api imageio-ffmpeg yt-dlp faster-whisper" {
    python -m pip install -U numpy pillow "google-genai==2.29.0" youtube-transcript-api imageio-ffmpeg yt-dlp faster-whisper
}
if (-not $SkipTts) {
    Run "create TTS venv and install qwen-tts soundfile (large download; the model, ~6 GB, downloads on first use)" {
        $venv = Join-Path $SkillsHome "qwen3-tts\.venv"
        if (-not (Test-Path $venv)) { python -m venv $venv }
        & (Join-Path $venv "Scripts\pip.exe") install qwen-tts soundfile
    }
} else { Write-Host "  skipped TTS venv (-SkipTts)" }

Step "8/8 npm install (Remotion)"
Run "npm install in $Repo" { Push-Location $Repo; try { npm install } finally { Pop-Location } }

Write-Host "`nDONE. Remaining manual steps (secrets are never stored in git):" -ForegroundColor Green
Write-Host "  1) Copy .env to $Root\.env   (see .env.example in the private repo; Instagram token/IDs)"
Write-Host '  2) [Environment]::SetEnvironmentVariable("GEMINI_API_KEY","<key>","User")   then open a NEW terminal'
Write-Host "  3) Optional Remotion skills for Claude: npx skills add remotion-dev/skills -g -a claude-code -y"
Write-Host "  4) Smoke test: cd $Repo ; npx remotion compositions src/index.ts"
if ($DryRun) { Write-Host "`n(dry-run: nothing was changed)" -ForegroundColor Yellow }
