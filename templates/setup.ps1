#Requires -Version 5.1
<#
.SYNOPSIS
    Finishes setting up MyProject.

.DESCRIPTION
    Finishes setting up MyProject: checks the tools, restores, builds (Release),
    creates the initial database migration, runs the tests, removes setup.sh
    and setup.ps1 and commits the result. Creates a git repository with a
    baseline commit first when there is none. The project is already renamed
    and configured. Mirrors setup.sh.

    Environment:
      NO_COLOR, CI          Plain output: no colors

    Exit codes:
      0 success, 1 internal error, 2 usage error, 3 prerequisites missing,
      4 aborted, 5 file changes failed, 6 restore failed, 7 build failed,
      8 migration failed, 9 tests failed, 11 git failed

.PARAMETER NoMigration
    Do not create the initial database migration. Also --no-migration.

.PARAMETER NoBuild
    Do not run the tests (the build still runs for the migration). Also --no-build.

.PARAMETER NoCommit
    Leave the changes uncommitted. Also --no-commit.

.PARAMETER Yes
    No prompts. Alias: -y, also --yes.

.PARAMETER Help
    Show this help. Alias: -h, also --help.

.EXAMPLE
    .\setup.ps1

.EXAMPLE
    .\setup.ps1 -Yes -NoCommit
#>
[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSAvoidUsingWriteHost', '', Justification = 'Console tool: all output is for the user at the terminal.')]
[CmdletBinding(PositionalBinding = $false)]
param (
    [switch]$NoMigration,
    [switch]$NoBuild,
    [switch]$NoCommit,
    [Alias('y')][switch]$Yes,
    [Alias('h')][switch]$Help,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$ExtraArgs
)

$ErrorActionPreference = 'Stop'
Set-Variable -Name PSNativeCommandUseErrorActionPreference -Value $false -Scope Script
Set-StrictMode -Version 2.0

$script:Name = 'MyProject'
$script:MinNodeMajor = 24

# =============================================================================
# Output
# =============================================================================

$script:Color = (-not $env:NO_COLOR) -and (-not $env:CI) -and (-not [Console]::IsOutputRedirected)
$script:Errors = 0

function Write-Text { param([string]$Text) Write-Host $Text }

function Write-Heading {
    param([string]$Text)
    if ($script:Color) { Write-Host $Text -ForegroundColor White } else { Write-Host $Text }
}

function Write-Glyph {
    param([string]$Glyph, [string]$Text, [ConsoleColor]$Color)
    if ($script:Color) {
        Write-Host ('  ' + $Glyph) -ForegroundColor $Color -NoNewline
        Write-Host (' ' + $Text)
    }
    else {
        Write-Host ('  {0} {1}' -f $Glyph, $Text)
    }
}

function Write-Ok { param([string]$Text) Write-Glyph '+' $Text Green }
function Write-Warn { param([string]$Text) Write-Glyph '!' $Text Yellow }
function Write-Bad {
    param([string]$Text)
    Write-Glyph 'x' $Text Red
    $script:Errors++
}
function Write-Hint {
    param([string]$Text)
    if ($script:Color) { Write-Host ('      ' + $Text) -ForegroundColor DarkGray } else { Write-Host ('      ' + $Text) }
}

function Format-Duration {
    param([double]$Seconds)
    $s = [int][Math]::Floor($Seconds)
    if ($s -lt 60) { return ('{0}s' -f $s) }
    return ('{0}m {1}s' -f [Math]::Floor($s / 60), ($s % 60))
}

function Show-Help {
    @(
        'Usage: ./setup.ps1 [options]'
        ''
        ('Finishes setting up {0}: checks the tools, restores, builds (Release),' -f $script:Name)
        'creates the initial database migration, runs the tests, removes setup.sh'
        'and setup.ps1 and commits the result. Creates a git repository with a'
        'baseline commit first when there is none.'
        ''
        'Options:'
        '  -NoMigration, --no-migration   Do not create the initial database migration'
        '  -NoBuild, --no-build           Do not run the tests (the build still runs for the migration)'
        '  -NoCommit, --no-commit         Leave the changes uncommitted'
        '  -Yes, -y, --yes                No prompts'
        '  -Help, -h, --help              Show this help'
        ''
        'Environment:'
        '  NO_COLOR, CI                   Plain output: no colors'
        ''
        'Exit codes:'
        '  0 success, 1 internal error, 2 usage error, 3 prerequisites missing,'
        '  4 aborted, 5 file changes failed, 6 restore failed, 7 build failed,'
        '  8 migration failed, 9 tests failed, 11 git failed'
    ) | ForEach-Object { Write-Host $_ }
}

# =============================================================================
# Arguments
# =============================================================================

foreach ($arg in @($ExtraArgs | Where-Object { $null -ne $_ })) {
    switch -CaseSensitive ($arg) {
        '--no-migration' { $NoMigration = [switch]$true }
        '--no-build' { $NoBuild = [switch]$true }
        '--no-commit' { $NoCommit = [switch]$true }
        '--yes' { $Yes = [switch]$true }
        '--help' { $Help = [switch]$true }
        default {
            Write-Text ('Unknown option: {0}' -f $arg)
            Write-Text 'Run ./setup.ps1 -Help for usage.'
            exit 2
        }
    }
}

if ($Help) {
    Show-Help
    exit 0
}

function Test-BuildRuns { return (-not $NoBuild) -or (-not $NoMigration) }

# =============================================================================
# Native commands
# =============================================================================

# Runs a read-only probe; returns @{ Code; Out }. Never throws.
function Invoke-Quiet {
    param([string]$Command, [string[]]$Arguments, [string]$WorkingDirectory = '')
    $result = @{ Code = 127; Out = '' }
    if ($null -eq (Get-Command -Name $Command -CommandType Application -ErrorAction SilentlyContinue)) { return $result }
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $pushed = $false
    try {
        if ($WorkingDirectory) { Push-Location -LiteralPath $WorkingDirectory; $pushed = $true }
        $output = & $Command @Arguments 2>$null
        $result.Code = $LASTEXITCODE
        $result.Out = (@($output) | ForEach-Object { [string]$_ }) -join "`n"
    }
    catch {
        $result.Code = 1
    }
    finally {
        if ($pushed) { Pop-Location }
        $ErrorActionPreference = $saved
    }
    return $result
}

# Runs a probe with no stdin and its output discarded; kills it after TimeoutMs so a
# hung daemon cannot stall setup. Returns the exit code, or -1 on timeout or failure.
function Invoke-TimedProbe {
    param([string]$Command, [string]$Arguments, [int]$TimeoutMs = 10000)
    $exe = Get-Command -Name $Command -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $exe) { return 127 }
    $file = [string]$exe.Source
    if (-not $file) { $file = [string]$exe.Path }
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $file
    $psi.Arguments = $Arguments
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $p = $null
    try {
        $p = [System.Diagnostics.Process]::Start($psi)
        try { $p.StandardInput.Close() } catch { $null = $_ }
        $null = $p.StandardOutput.ReadToEndAsync()
        $null = $p.StandardError.ReadToEndAsync()
        if (-not $p.WaitForExit($TimeoutMs)) {
            # Kill the whole tree where supported (.NET Core 3+), else the process alone
            try { $p.Kill($true) } catch { try { $p.Kill() } catch { $null = $_ } }
            return -1
        }
        return $p.ExitCode
    }
    catch {
        return -1
    }
    finally {
        if ($null -ne $p) { $p.Dispose() }
    }
}

# Creates the log with a random name, refusing to follow or reuse an existing file,
# and restricts it to the current user (best effort).
function New-SetupLog {
    $dir = [System.IO.Path]::GetTempPath()
    $path = $null
    for ($i = 0; $i -lt 5 -and $null -eq $path; $i++) {
        $candidate = Join-Path $dir ('myproject-setup-{0}-{1}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'), [guid]::NewGuid().ToString('N').Substring(0, 8))
        try {
            $fs = [System.IO.File]::Open($candidate, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write)
            $fs.Dispose()
            $path = $candidate
        }
        catch [System.IO.IOException] { $null = $_ }
    }
    if ($null -eq $path) { throw ('Cannot create the log file in {0}' -f $dir) }
    if ([System.Environment]::OSVersion.Platform -eq 'Win32NT') {
        try {
            $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
            $null = Invoke-TimedProbe 'icacls' ('"{0}" /inheritance:r /grant:r "*{1}:F"' -f $path, $sid) 15000
        }
        catch { $null = $_ }
    }
    else {
        $null = Invoke-TimedProbe 'chmod' ('600 "{0}"' -f $path) 15000
    }
    return $path
}

function ConvertTo-ArgumentString {
    param([string[]]$Arguments)
    $parts = foreach ($a in $Arguments) {
        if ($a -match '[\s"]') { '"' + ($a -replace '"', '\"') + '"' } else { $a }
    }
    return ($parts -join ' ')
}

# Runs a step command with its output appended to the log; returns the exit code.
function Invoke-Logged {
    param([string]$Command, [string[]]$Arguments)
    $argString = ConvertTo-ArgumentString $Arguments
    $script:LastCommand = ('{0} {1}' -f $Command, $argString)
    $script:CommandLogStart = @([System.IO.File]::ReadAllLines($script:LogPath)).Count
    Add-Content -LiteralPath $script:LogPath -Value ('$ ' + $script:LastCommand)
    $exe = Get-Command -Name $Command -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $exe) {
        Add-Content -LiteralPath $script:LogPath -Value ('{0}: command not found' -f $Command)
        return 127
    }
    $file = [string]$exe.Source
    if (-not $file) { $file = [string]$exe.Path }
    $id = [guid]::NewGuid().ToString('N')
    $outPath = Join-Path ([System.IO.Path]::GetTempPath()) ('myproject-setup-{0}.out' -f $id)
    $errPath = Join-Path ([System.IO.Path]::GetTempPath()) ('myproject-setup-{0}.err' -f $id)
    $code = 1
    try {
        $p = Start-Process -FilePath $file -ArgumentList $argString -WorkingDirectory $script:Root `
            -RedirectStandardOutput $outPath -RedirectStandardError $errPath -NoNewWindow -PassThru
        $null = $p.Handle
        $p.WaitForExit()
        $code = $p.ExitCode
    }
    catch {
        Add-Content -LiteralPath $script:LogPath -Value $_.Exception.Message
        $code = 1
    }
    finally {
        foreach ($f in @($outPath, $errPath)) {
            if (Test-Path -LiteralPath $f) {
                $text = [System.IO.File]::ReadAllText($f)
                if ($text) { Add-Content -LiteralPath $script:LogPath -Value $text.TrimEnd() }
                Remove-Item -LiteralPath $f -Force -ErrorAction SilentlyContinue
            }
        }
    }
    Add-Content -LiteralPath $script:LogPath -Value ('<== exit {0}' -f $code)
    return $code
}

# =============================================================================
# Prerequisites
# =============================================================================

$script:RepoState = ''
$script:UseGit = $true

function Test-Git {
    $v = Invoke-Quiet 'git' @('--version')
    if ($v.Code -ne 0) {
        Write-Bad 'git not found'
        Write-Hint 'Install: https://git-scm.com/downloads (Windows: winget install --id Git.Git -e)'
        $script:UseGit = $false
        return
    }
    Write-Ok ($v.Out.Trim() -replace '^git version ', 'git ')

    $top = Invoke-Quiet 'git' @('rev-parse', '--show-toplevel')
    $hasDotGit = Test-Path -LiteralPath (Join-Path $script:Root '.git')
    if ($top.Code -ne 0 -and $hasDotGit) {
        Write-Bad 'Git cannot read the repository in this folder'
        Write-Hint 'Check it with: git status'
        return
    }
    if ($top.Code -ne 0) {
        $script:RepoState = 'none'
        Write-Warn 'Not a git repository: setup will create one with a baseline commit first'
    }
    else {
        $prefix = Invoke-Quiet 'git' @('rev-parse', '--show-prefix')
        if ($prefix.Code -ne 0 -or $prefix.Out.Trim()) {
            $script:RepoState = 'nested'
            if ($NoCommit) {
                Write-Warn ('This folder is inside another git repository ({0}): git steps skipped' -f $top.Out.Trim())
                $script:UseGit = $false
                return
            }
            Write-Bad ('This folder is inside another git repository ({0})' -f $top.Out.Trim())
            Write-Hint 'Move the project to its own folder, or pass -NoCommit to skip all git steps.'
            return
        }
        $head = Invoke-Quiet 'git' @('rev-parse', '--verify', '-q', '--short', 'HEAD')
        if ($head.Code -eq 0) {
            $script:RepoState = 'ok'
            Write-Ok ('Git repository (HEAD {0})' -f $head.Out.Trim())
        }
        else {
            $script:RepoState = 'empty'
            Write-Warn 'Repository has no commits: setup will create a baseline commit first'
        }
    }

    if ($script:RepoState -ne 'ok' -or -not $NoCommit) {
        $uname = (Invoke-Quiet 'git' @('config', '--get', 'user.name')).Out.Trim()
        $uemail = (Invoke-Quiet 'git' @('config', '--get', 'user.email')).Out.Trim()
        if ($uname -and $uemail) {
            Write-Ok ('Git identity {0} <{1}>' -f $uname, $uemail)
        }
        else {
            Write-Bad 'Git user.name or user.email is not set'
            Write-Hint 'Fix: git config --global user.name "Your Name"'
            Write-Hint '     git config --global user.email you@example.com'
        }
    }
}

function Test-DotnetSdk {
    $pinned = $null
    try {
        $gj = Get-Content -LiteralPath (Join-Path $script:Root 'global.json') -Raw | ConvertFrom-Json
        $pinned = [string]$gj.sdk.version
    }
    catch { $pinned = $null }
    if (-not $pinned -or $pinned -notmatch '^(\d+)\.(\d+)\.(\d+)$') {
        Write-Bad '.NET SDK version not found in global.json (sdk.version)'
        return
    }
    $want = New-Object System.Version ([int]$Matches[1]), ([int]$Matches[2]), ([int]$Matches[3])
    $sdks = Invoke-Quiet 'dotnet' @('--list-sdks')
    $installed = @()
    $best = $null
    if ($sdks.Code -eq 0) {
        foreach ($line in ($sdks.Out -split "`n")) {
            $v = ($line.Trim() -split ' ')[0]
            if ($v -notmatch '^(\d+)\.(\d+)\.(\d+)(.*)$') { continue }
            $installed += $v
            $have = New-Object System.Version ([int]$Matches[1]), ([int]$Matches[2]), ([int]$Matches[3])
            # A prerelease of the pinned version sorts below it, so dotnet will not pick it
            if ($Matches[4] -and $have -eq $want) { continue }
            if ($have.Major -eq $want.Major -and $have -ge $want) { $best = $v }
        }
    }
    if (-not $best) {
        $list = 'none'
        if ($installed.Count -gt 0) { $list = $installed -join ', ' }
        Write-Bad ('.NET SDK {0}.x >= {1} not found (installed: {2})' -f $want.Major, $pinned, $list)
        Write-Hint ('Install: https://dotnet.microsoft.com/download/dotnet/{0}.0 (Windows: winget install Microsoft.DotNet.SDK.{0})' -f $want.Major)
        return
    }
    Write-Ok ('.NET SDK {0} (global.json requires {1}.x >= {2})' -f $best, $want.Major, $pinned)
    $dv = (Invoke-Quiet 'dotnet' @('--version') $script:Root).Out.Trim()
    if ($dv -and ($dv -split '\.')[0] -ne [string]$want.Major) {
        Write-Warn ('dotnet will use SDK {0} here (global.json rollForward); the build targets {1}.x' -f $dv, $want.Major)
    }
}

function Test-DotnetEf {
    $path = Join-Path $script:Root '.config/dotnet-tools.json'
    if ((Test-Path -LiteralPath $path) -and ((Get-Content -LiteralPath $path -Raw) -match '"dotnet-ef"')) {
        Write-Ok 'dotnet-ef (local tool, restored during setup)'
    }
    else {
        Write-Bad '.config/dotnet-tools.json with dotnet-ef not found'
        Write-Hint 'Pass -NoMigration to skip the migration.'
    }
}

function Test-Node {
    $nv = (Invoke-Quiet 'node' @('--version')).Out.Trim()
    if ($nv -match '^v(\d+)\.' -and [int]$Matches[1] -ge $script:MinNodeMajor) {
        Write-Ok ('Node.js {0}' -f $nv)
    }
    else {
        $found = 'nothing'
        if ($nv) { $found = $nv }
        Write-Bad ('Node.js {0} or later not found (found {1})' -f $script:MinNodeMajor, $found)
        Write-Hint 'Install: https://nodejs.org/ (Windows: winget install OpenJS.NodeJS.LTS)'
    }
}

function Test-Pnpm {
    $frontend = Join-Path $script:Root 'src/frontend'
    $pinned = ''
    $pmaj = ''
    $pj = Get-Content -LiteralPath (Join-Path $frontend 'package.json') -Raw -ErrorAction SilentlyContinue
    if ($pj -and $pj -match '"packageManager"\s*:\s*"pnpm@((\d+)[^"+]*)') {
        $pinned = $Matches[1]
        $pmaj = $Matches[2]
    }
    $env:COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
    $pv = Invoke-Quiet 'pnpm' @('--version') $frontend
    $found = ''
    foreach ($line in ($pv.Out -split "`n")) {
        if ($line.Trim() -match '^\d+\.') { $found = $line.Trim() }
    }
    if ($found -and (-not $pmaj -or ($found -split '\.')[0] -eq $pmaj)) {
        if ($pinned) { Write-Ok ('pnpm {0} (package.json pins pnpm@{1})' -f $found, $pinned) } else { Write-Ok ('pnpm {0}' -f $found) }
    }
    else {
        $want = '?'
        if ($pmaj) { $want = $pmaj }
        $got = 'nothing'
        if ($found) { $got = $found }
        Write-Bad ('pnpm {0}.x not found (found {1})' -f $want, $got)
        Write-Hint 'Fix: corepack enable'
    }
}

function Test-Prerequisites {
    Write-Heading 'Checking prerequisites'
    if (-not (Test-Path -LiteralPath (Join-Path $script:Root ('src/backend/{0}.slnx' -f $script:Name)))) {
        Write-Bad ('src/backend/{0}.slnx not found: run setup.ps1 from the generated project' -f $script:Name)
        return
    }
    Test-Git
    if (Test-BuildRuns) { Test-DotnetSdk }
    if (-not $NoMigration) { Test-DotnetEf }
    if (Test-Path -LiteralPath (Join-Path $script:Root 'src/frontend')) {
        Test-Node
        Test-Pnpm
    }
    if ((Invoke-TimedProbe 'docker' 'info --format "{{.ServerVersion}}"' 10000) -eq 0) {
        Write-Ok 'Docker is running'
    }
    else {
        Write-Warn 'Docker is not running: you need it to run the app, not to set it up'
    }
}

# =============================================================================
# Plan
# =============================================================================

function Get-StepTitle {
    param([string]$Step)
    switch ($Step) {
        'baseline' { return 'Creating a git baseline commit' }
        'tools' { return 'Restoring .NET tools' }
        'restore' { return 'Restoring packages' }
        'build' {
            if ($NoBuild) { return 'Building the solution (Release, needed for the migration)' }
            return 'Building the solution (Release)'
        }
        'migration' { return 'Creating the initial migration' }
        'tests' { return 'Running the tests' }
        'cleanup' { return 'Removing setup.sh and setup.ps1' }
        'commit' { return 'Committing' }
    }
}

function Get-Steps {
    $steps = New-Object System.Collections.Generic.List[string]
    if ($script:UseGit -and ($script:RepoState -eq 'none' -or $script:RepoState -eq 'empty')) { $steps.Add('baseline') }
    if (-not $NoMigration) { $steps.Add('tools') }
    if (Test-BuildRuns) { $steps.Add('restore'); $steps.Add('build') }
    if (-not $NoMigration) { $steps.Add('migration') }
    if (-not $NoBuild) { $steps.Add('tests') }
    $steps.Add('cleanup')
    if ($script:UseGit -and -not $NoCommit) { $steps.Add('commit') }
    return , $steps
}

function Write-Plan {
    param($Steps)
    Write-Text ''
    Write-Heading 'Plan'
    $k = 0
    foreach ($s in $Steps) {
        $k++
        Write-Text ('  {0}. {1}' -f $k, (Get-StepTitle $s))
    }
    if ($NoMigration) { Write-Hint 'skipped: initial migration (-NoMigration)' }
    if ($NoBuild) { Write-Hint 'skipped: tests (-NoBuild)' }
    if ($NoCommit) { Write-Hint 'skipped: commit (-NoCommit)' }
}

function Confirm-Plan {
    if ($Yes) { return }
    if ([Console]::IsInputRedirected) {
        Write-Text ''
        Write-Text 'No interactive terminal. To run unattended, pass -Yes: ./setup.ps1 -Yes'
        exit 2
    }
    Write-Text ''
    while ($true) {
        $ans = Read-Host 'Proceed? [Y/n]'
        if ($null -eq $ans) { exit 4 }
        $a = $ans.Trim().ToLowerInvariant()
        if ($a -eq '' -or $a -eq 'y' -or $a -eq 'yes') { return }
        if ($a -eq 'n' -or $a -eq 'no') {
            Write-Text 'Aborted. Nothing was changed.'
            exit 4
        }
        Write-Text '  Please answer y or n.'
    }
}

# =============================================================================
# Steps
# =============================================================================

$script:StepIndex = 0
$script:StepCount = 0
$script:StepTitle = ''
$script:StepStart = Get-Date
$script:LastCommand = ''
$script:CommandLogStart = 0
$script:CreatedRepo = $false

function Start-Step {
    param([string]$Step)
    $script:StepIndex++
    $script:StepTitle = Get-StepTitle $Step
    $script:StepStart = Get-Date
    Add-Content -LiteralPath $script:LogPath -Value ('==> [{0}/{1}] {2}' -f $script:StepIndex, $script:StepCount, $script:StepTitle)
    Write-Text ('[{0}/{1}] {2}...' -f $script:StepIndex, $script:StepCount, $script:StepTitle)
}

function Complete-Step {
    $d = Format-Duration ((Get-Date) - $script:StepStart).TotalSeconds
    Write-Glyph '+' ('[{0}/{1}] {2}  {3}' -f $script:StepIndex, $script:StepCount, $script:StepTitle, $d) Green
}

function Get-RetryLine {
    $cmd = './setup.ps1 -Yes'
    if ($NoMigration) { $cmd += ' -NoMigration' }
    if ($NoBuild) { $cmd += ' -NoBuild' }
    if ($NoCommit) { $cmd += ' -NoCommit' }
    return ('  ' + $cmd)
}

function Stop-Setup {
    param([int]$Code, [string[]]$Lines)
    $d = Format-Duration ((Get-Date) - $script:StepStart).TotalSeconds
    Write-Glyph 'x' ('[{0}/{1}] {2} failed after {3}' -f $script:StepIndex, $script:StepCount, $script:StepTitle, $d) Red
    Write-Text ''
    Write-Text '  Last 30 lines of output:'
    $all = @([System.IO.File]::ReadAllLines($script:LogPath))
    $tail = @($all | Select-Object -Skip $script:CommandLogStart | Select-Object -Last 30)
    foreach ($l in $tail) { Write-Text ('    ' + $l) }
    Write-Text ('  Command:  {0}' -f $script:LastCommand)
    Write-Text ('  Full log: {0}' -f $script:LogPath)
    Write-Text ''
    foreach ($l in $Lines) { Write-Text $l }
    exit $Code
}

function Stop-WithRetry {
    param([int]$Code)
    Stop-Setup $Code @('Fix the problem, then run setup again:', (Get-RetryLine))
}

function Invoke-BaselineStep {
    if ($script:RepoState -eq 'none') {
        if ((Invoke-Logged 'git' @('init')) -ne 0 -or (Invoke-Logged 'git' @('symbolic-ref', 'HEAD', 'refs/heads/master')) -ne 0) { Stop-Setup 11 @('git init failed. Fix the problem and run setup again.') }
        $script:CreatedRepo = $true
    }
    $failed = (Invoke-Logged 'git' @('add', '-A')) -ne 0
    if (-not $failed) { $failed = (Invoke-Logged 'git' @('commit', '-q', '-m', ('chore: import generated {0} project' -f $script:Name))) -ne 0 }
    if ($failed) {
        $dotGit = Join-Path $script:Root '.git'
        if ($script:CreatedRepo -and (Test-Path -LiteralPath $dotGit -PathType Container)) {
            Remove-Item -LiteralPath $dotGit -Recurse -Force
            Stop-Setup 11 @('Removed the git repository this run created.', 'Fix the cause (git identity, signing key), then run setup again.')
        }
        Stop-Setup 11 @('Fix the cause (git identity, signing key), then run setup again.')
    }
}

function Invoke-ToolsStep {
    $toolArgs = @('tool', 'restore')
    if (Test-Path -LiteralPath (Join-Path $script:Root 'src/backend/nuget.config')) { $toolArgs += @('--configfile', 'src/backend/nuget.config') }
    if ((Invoke-Logged 'dotnet' $toolArgs) -ne 0) { Stop-WithRetry 6 }
}

function Invoke-RestoreStep {
    if ((Invoke-Logged 'dotnet' @('restore', ('src/backend/{0}.slnx' -f $script:Name))) -ne 0) { Stop-WithRetry 6 }
}

function Invoke-BuildStep {
    # A migration left by an earlier failed run must not be compiled into this build
    if (-not $NoMigration) { Clear-Migrations }
    if ((Invoke-Logged 'dotnet' @('build', ('src/backend/{0}.slnx' -f $script:Name), '-c', 'Release', '--no-restore')) -ne 0) { Stop-WithRetry 7 }
}

function Clear-Migrations {
    $dir = Join-Path $script:Root ('src/backend/{0}.Infrastructure/Persistence/Migrations' -f $script:Name)
    if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Recurse -Force }
}

function Invoke-MigrationStep {
    Clear-Migrations
    $n = $script:Name
    $efArgs = @('ef', 'migrations', 'add', 'Initial',
        '--project', ('src/backend/{0}.Infrastructure' -f $n),
        '--startup-project', ('src/backend/{0}.WebApi' -f $n),
        '--output-dir', 'Persistence/Migrations',
        '--configuration', 'Release', '--no-build')
    if ((Invoke-Logged 'dotnet' $efArgs) -ne 0) {
        Clear-Migrations
        Stop-WithRetry 8
    }
}

function Invoke-TestsStep {
    if ((Invoke-Logged 'dotnet' @('test', ('src/backend/{0}.slnx' -f $script:Name), '-c', 'Release', '--no-build')) -ne 0) { Stop-WithRetry 9 }
}

function Invoke-CleanupStep {
    $script:LastCommand = 'remove setup.sh setup.ps1'
    $script:CommandLogStart = @([System.IO.File]::ReadAllLines($script:LogPath)).Count
    foreach ($f in @('setup.sh', 'setup.ps1')) {
        $full = Join-Path $script:Root $f
        try {
            if (Test-Path -LiteralPath $full) { Remove-Item -LiteralPath $full -Force }
        }
        catch {
            Add-Content -LiteralPath $script:LogPath -Value $_.Exception.Message
            Stop-Setup 5 @('Could not remove setup.sh and setup.ps1: delete them by hand.')
        }
    }
}

# The init commit holds only what setup changed (the migration and the removed setup
# scripts), so unrelated edits or untracked files in the tree never ride along.
$script:CommitState = ''

function Get-CommitPaths {
    $paths = @()
    foreach ($p in @(('src/backend/{0}.Infrastructure/Persistence/Migrations' -f $script:Name), 'setup.sh', 'setup.ps1')) {
        if ((Test-Path -LiteralPath (Join-Path $script:Root $p)) -or (Invoke-Quiet 'git' @('ls-files', '--error-unmatch', '--', $p)).Code -eq 0) {
            $paths += $p
        }
    }
    return , $paths
}

function Invoke-CommitStep {
    $paths = Get-CommitPaths
    if ($paths.Count -eq 0) { $script:CommitState = 'nothing'; return }
    $pathText = ConvertTo-ArgumentString $paths
    $help = @(
        ('{0} is set up but not committed: git commit failed.' -f $script:Name),
        'Fix the cause (for example unlock your signing key), then run:',
        ('  git add -A -- {0}' -f $pathText),
        ('  git commit -m "chore: initialize {0}" -- {1}' -f $script:Name, $pathText))
    if ((Invoke-Logged 'git' (@('add', '-A', '--') + $paths)) -ne 0) { Stop-Setup 11 $help }
    if ((Invoke-Quiet 'git' (@('diff', '--cached', '--quiet', '--') + $paths)).Code -eq 0) { $script:CommitState = 'nothing'; return }
    if ((Invoke-Logged 'git' (@('commit', '-q', '-m', ('chore: initialize {0}' -f $script:Name), '--') + $paths)) -ne 0) { Stop-Setup 11 $help }
    $script:CommitState = 'done'
    if ((Invoke-Quiet 'git' @('status', '--porcelain', '--untracked-files=normal')).Out.Trim()) { $script:CommitState = 'partial' }
}

function Write-Summary {
    param([datetime]$Started)
    Write-Text ''
    Write-Ok ('{0} is ready (set up in {1})' -f $script:Name, (Format-Duration ((Get-Date) - $Started).TotalSeconds))
    Write-Text ''
    if ($NoMigration) { Write-Text '  Migration   skipped (-NoMigration)' }
    else { Write-Text ('  Migration   src/backend/{0}.Infrastructure/Persistence/Migrations (Initial)' -f $script:Name) }
    if ($NoBuild) { Write-Text '  Tests       skipped (-NoBuild)' } else { Write-Text '  Tests       passed' }
    if (-not $script:UseGit) { Write-Text '  Commit      skipped (no git repository of its own)' }
    elseif ($NoCommit) { Write-Text '  Commit      not committed (-NoCommit): review with git status, then commit' }
    elseif ($script:CommitState -eq 'nothing') { Write-Text '  Commit      nothing to commit' }
    else {
        Write-Text ('  Commit      {0} chore: initialize {1}' -f (Invoke-Quiet 'git' @('rev-parse', '--short', 'HEAD')).Out.Trim(), $script:Name)
        if ($script:CommitState -eq 'partial') { Write-Text '              Other uncommitted changes were left out: review them with git status' }
    }
    Write-Text ''
    Write-Text 'Start the app (Docker must be running):'
    Write-Text ('  dotnet run --project src/backend/{0}.AppHost' -f $script:Name)
    Write-Text ''
    Write-Text 'Next: docs/development.md for the daily workflow, docs/before-you-ship.md before deploying.'
    Write-Text ('Log: {0}' -f $script:LogPath)
}

# =============================================================================
# Main
# =============================================================================

$script:Root = $PSScriptRoot
$started = Get-Date
$envNames = @('DOTNET_NOLOGO', 'MSBUILDDISABLENODEREUSE', 'DOTNET_CLI_USE_MSBUILD_SERVER', 'GIT_TERMINAL_PROMPT', 'COREPACK_ENABLE_DOWNLOAD_PROMPT')
$savedEnv = @{}
foreach ($k in $envNames) { $savedEnv[$k] = [System.Environment]::GetEnvironmentVariable($k) }
$savedLocation = Get-Location

try {
    Set-Location -LiteralPath $script:Root
    $env:DOTNET_NOLOGO = '1'
    $env:MSBUILDDISABLENODEREUSE = '1'
    $env:DOTNET_CLI_USE_MSBUILD_SERVER = '0'
    $env:GIT_TERMINAL_PROMPT = '0'

    Write-Text ('{0} setup' -f $script:Name)
    Write-Text ''
    Test-Prerequisites
    if ($script:Errors -gt 0) {
        Write-Text ''
        Write-Text ('Prerequisites: {0} problem(s). Nothing was changed.' -f $script:Errors)
        exit 3
    }

    $steps = Get-Steps
    $script:StepCount = $steps.Count
    Write-Plan $steps
    Confirm-Plan

    $script:LogPath = New-SetupLog
    Write-Text ''
    Write-Text ('Setting up (log: {0})' -f $script:LogPath)
    foreach ($s in $steps) {
        Start-Step $s
        switch ($s) {
            'baseline' { Invoke-BaselineStep }
            'tools' { Invoke-ToolsStep }
            'restore' { Invoke-RestoreStep }
            'build' { Invoke-BuildStep }
            'migration' { Invoke-MigrationStep }
            'tests' { Invoke-TestsStep }
            'cleanup' { Invoke-CleanupStep }
            'commit' { Invoke-CommitStep }
        }
        Complete-Step
    }
    Write-Summary $started
    exit 0
}
catch {
    Write-Text ''
    Write-Text ('Internal error: {0}' -f $_.Exception.Message)
    if ($script:StepIndex -gt 0) { Write-Text ('During [{0}/{1}] {2}' -f $script:StepIndex, $script:StepCount, $script:StepTitle) }
    exit 1
}
finally {
    foreach ($k in $envNames) { [System.Environment]::SetEnvironmentVariable($k, $savedEnv[$k]) }
    Set-Location -LiteralPath $savedLocation.Path
}
