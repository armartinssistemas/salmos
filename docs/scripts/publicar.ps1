param(
 [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9-]+$')][string]$Projeto,
 [Parameter(Mandatory)][switch]$DireitosConfirmados,
 [switch]$Criar
)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (!$DireitosConfirmados) { throw 'Confirme as licencas.' }
if ((Get-FileHash privado/controle.csv).Hash -ne (Get-Content privado/lote.txt -Raw)) { throw 'Lote incompleto' }
$lote = Import-Csv privado/controle.csv
if ($lote.Count -ne 150) { throw 'Lote incompleto' }
$destino = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -ItemType Directory "$destino" | Out-Null
foreach ($item in $lote) {
 if ($item.id -notmatch '^salmo-[0-9]{3}$') { throw 'ID invalido' }
 $mp3 = $item.id.Replace('-', '') + '.mp3'
 Copy-Item -LiteralPath "privado/publico/audios/$mp3" -Destination "$destino/"
 if ((Get-FileHash "$destino/$mp3").Hash -ne $item.sha256) { throw $mp3 }
}
Set-Content "$destino/_headers" "/*`n  Cache-Control: public, max-age=3600" -Encoding ascii
Set-Content "$destino/404.html" '404' -Encoding ascii
if ($Criar) {
 npx.cmd --yes wrangler@4 pages project create $Projeto --production-branch main
 if ($LASTEXITCODE) { throw 'Falha ao criar projeto' }
}
npx.cmd --yes wrangler@4 pages deploy $destino --project-name $Projeto --branch main
if ($LASTEXITCODE) { throw 'Falha ao publicar' }
