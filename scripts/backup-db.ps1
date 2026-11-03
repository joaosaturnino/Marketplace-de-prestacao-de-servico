param(
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\backups'),
  [int]$RetentionDays = 14
)

$ErrorActionPreference = 'Stop'
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputDirectory)
$workspaceRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))

if (-not $resolvedOutput.StartsWith($workspaceRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw 'A pasta de backup deve permanecer dentro do workspace do projeto.'
}

$dumpCommand = Get-Command mysqldump -ErrorAction SilentlyContinue
if (-not $dumpCommand) {
  throw 'mysqldump não foi encontrado no PATH. Instale as ferramentas cliente do MySQL.'
}

$database = if ($env:DB_NAME) { $env:DB_NAME } else { 'prestacao_servicos' }
$hostName = if ($env:DB_HOST) { $env:DB_HOST } else { 'localhost' }
$port = if ($env:DB_PORT) { $env:DB_PORT } else { '3306' }
$user = if ($env:DB_USER) { $env:DB_USER } else { 'root' }
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$target = Join-Path $resolvedOutput "$database-$timestamp.sql"
$manifestTarget = "$target.manifest.json"

New-Item -ItemType Directory -Path $resolvedOutput -Force | Out-Null
$previousPassword = $env:MYSQL_PWD
$env:MYSQL_PWD = $env:DB_PASSWORD

try {
  & $dumpCommand.Source --host=$hostName --port=$port --user=$user --single-transaction --routines --triggers --hex-blob --no-tablespaces --default-character-set=utf8mb4 "--result-file=$target" $database
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $target) -or (Get-Item -LiteralPath $target).Length -eq 0) {
    throw 'O backup não foi concluído corretamente.'
  }

  $backupFile = Get-Item -LiteralPath $target
  $hash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
  $manifest = [ordered]@{
    version = 1
    database = $database
    createdAt = (Get-Date).ToUniversalTime().ToString('o')
    bytes = $backupFile.Length
    sha256 = $hash
  } | ConvertTo-Json
  [System.IO.File]::WriteAllText($manifestTarget, $manifest, (New-Object System.Text.UTF8Encoding($false)))
} catch {
  if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
  if (Test-Path -LiteralPath $manifestTarget) { Remove-Item -LiteralPath $manifestTarget -Force }
  Write-Warning 'O arquivo parcial de backup foi removido.'
  throw
} finally {
  $env:MYSQL_PWD = $previousPassword
}

$cutoff = (Get-Date).AddDays(-[Math]::Abs($RetentionDays))
$expiredBackups = Get-ChildItem -LiteralPath $resolvedOutput -Filter "$database-*.sql" -File |
  Where-Object { $_.LastWriteTime -lt $cutoff }
foreach ($expiredBackup in $expiredBackups) {
  $expiredManifest = "$($expiredBackup.FullName).manifest.json"
  Remove-Item -LiteralPath $expiredBackup.FullName -Force
  if (Test-Path -LiteralPath $expiredManifest) { Remove-Item -LiteralPath $expiredManifest -Force }
}

Write-Output "Backup criado: $target"
Write-Output "Manifesto criado: $manifestTarget"
