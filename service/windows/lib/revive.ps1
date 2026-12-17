# clock-out (Windows): wake a stopped session in the background.
# Same rules as hooks/revive.ts: flags only on the first background start (bgSince unset and not listed by
# `claude agents --all`), a copy started by stray flags is stopped and the session itself woken without flags. The session
# file is not written here: the woken session records bgSince itself (hooks/heartbeat.ts) and may be writing it already.

function Write-ServiceLog([string]$line) {
    try {
        $paths = Get-ClockOutPaths
        New-Item -ItemType Directory -Force $paths.Root | Out-Null
        Add-Content -Path $paths.LogFile -Value ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + ' ' + $line) -Encoding UTF8
    } catch { }
}

# Runs claude and returns @{ ExitCode; Output } with stdout and stderr joined (stderr lines unwrapped, not as ErrorRecords)
function Invoke-Claude([string[]]$arguments, [string]$cwd) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = 'claude'
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $psi.StandardOutputEncoding = [Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [Text.Encoding]::UTF8
    if ($cwd -and (Test-Path $cwd)) { $psi.WorkingDirectory = $cwd }
    # Windows argument quoting: wrap each argument, escape inner quotes as \"
    $psi.Arguments = ($arguments | ForEach-Object { '"' + ($_ -replace '"', '\"') + '"' }) -join ' '
    $p = [System.Diagnostics.Process]::Start($psi)
    $out = $p.StandardOutput.ReadToEndAsync()
    $err = $p.StandardError.ReadToEndAsync()
    if (-not $p.WaitForExit(90000)) { try { $p.Kill() } catch { }; return @{ ExitCode = -1; Output = 'timeout' } }
    return @{ ExitCode = $p.ExitCode; Output = ($out.Result + "`n" + $err.Result) }
}

# The permission flags of a first background start, as the app passes them: bypass only when it was chosen in the app
function Get-PermissionArgs {
    $p = $null
    try { $p = (Get-Content (Join-Path (Get-ClockOutPaths).Root 'app-settings.json') -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json).permission } catch { }
    if ($p -and $p.mode -eq 'bypass') { return @('--dangerously-skip-permissions') }
    $flags = @()
    $allowed = @(if ($p) { $p.allowedTools | Where-Object { $_ } })
    if ($allowed.Count -gt 0) { $flags += @('--allowedTools', ($allowed -join ',')) }
    return $flags + @('--permission-mode', 'acceptEdits')
}

# The id of a copy claude started instead of the session, else $null. It can also come up without being called one: the id
# reported is then not the session's own
function Get-CopyId([string]$output, [string]$sessionId) {
    $m = [regex]::Match($output, 'started a copy as (\w+)')
    if (-not $m.Success) { $m = [regex]::Match($output, 'backgrounded · ([0-9A-Za-z_-]+)') }
    if ($m.Success -and -not $sessionId.StartsWith($m.Groups[1].Value)) { return $m.Groups[1].Value }
    return $null
}

# Wakes $s (a Get-ClockOutSessions item). Returns a one-line outcome. With -DryRun logs the command and starts nothing
function Invoke-Revive([pscustomobject]$s, [string]$reason, [switch]$DryRun) {
    $wasBg = ($null -ne $s.BgSince) -or (Test-WasBackground $s.SessionId)
    $args = @('--bg', '--resume', $s.SessionId)
    if (-not $wasBg) { $args += Get-PermissionArgs }
    $args += (Get-ReviveMessage $s)
    if ($DryRun) {
        Write-ServiceLog "DRYRUN $($s.ShortId) would run: claude $(($args | Select-Object -First 4) -join ' ') ""<message>""  ($reason)"
        return "$($s.ShortId): dry run"
    }
    $ran = Invoke-Claude $args $s.Cwd
    if ($ran.ExitCode -ne 0) {
        Write-ServiceLog "REVIVE $($s.ShortId) failed exit=$($ran.ExitCode) $($ran.Output -replace '\s+', ' ')"
        return "$($s.ShortId): failed (exit $($ran.ExitCode))"
    }
    $note = ''
    $copy = Get-CopyId $ran.Output $s.SessionId
    if ($copy) {
        $stopped = Invoke-Claude @('stop', $copy) $null
        $note = " copy $copy stopped(exit=$($stopped.ExitCode))"
        # with the copy still up, waking the session too would run every job twice
        if ($stopped.ExitCode -ne 0) { Write-ServiceLog "REVIVE $($s.ShortId) failed$note"; return "$($s.ShortId): failed$note" }
        $again = Invoke-Claude @('--bg', '--resume', $s.SessionId, (Get-ReviveMessage $s)) $s.Cwd
        if ($again.ExitCode -ne 0) { Write-ServiceLog "REVIVE $($s.ShortId) failed after a copy exit=$($again.ExitCode)"; return "$($s.ShortId): failed (exit $($again.ExitCode))$note" }
        $second = Get-CopyId $again.Output $s.SessionId
        if ($second) {
            $ended = Invoke-Claude @('stop', $second) $null
            Write-ServiceLog "REVIVE $($s.ShortId) failed: a second copy $second stopped(exit=$($ended.ExitCode))"
            return "$($s.ShortId): failed, a second copy $second stopped(exit=$($ended.ExitCode))"
        }
    }
    Write-ServiceLog "REVIVE $($s.ShortId) woken ($reason)$note"
    return "$($s.ShortId): woken$note"
}
