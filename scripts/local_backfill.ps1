# Local backfill helper (Windows PowerShell): runs the long OpenF1 ingestion one step after the other.
# Usage:  .\scripts\local_backfill.ps1 -Years 2023,2024,2025,2026 -TelemetryYears 2026 -TelemetryRounds 15,16,17
param(
    [int[]]$Years = @(2023, 2024, 2025, 2026),
    [int[]]$TelemetryYears = @(2026),
    [int[]]$TelemetryRounds = @(),
    [string[]]$Types = @("Q", "R", "SQ", "S"),
    [string]$Work = "$env:LOCALAPPDATA\f1lab"
)
$env:F1LAB_DATA_DIR = "$Work\data"
$env:PYTHONIOENCODING = "utf-8"
$exe = "$Work\venv\Scripts\f1lab.exe"

& $exe sessions --years @Years
if ($TelemetryRounds.Count -gt 0) {
    & $exe telemetry --years @TelemetryYears --rounds @TelemetryRounds --types @Types
} else {
    & $exe telemetry --years @TelemetryYears --types @Types
}
& $exe tracks
Write-Output "BACKFILL DONE"
