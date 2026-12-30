param([string]$Pedido)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '../..')
$laboratorio=$env:ABVIDEOS_PILOTO_ID
if($null -eq $laboratorio){$laboratorio='faro'}
elseif($laboratorio -cnotmatch '^funnel-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$'){throw 'Laboratorio inválido'}
$dir=Join-Path $PWD ".tools/$laboratorio/voz"
New-Item -ItemType Directory -Force $dir | Out-Null
$speaker=New-Object -ComObject SAPI.SpVoice
$choices=@($speaker.GetVoices() | Where-Object { $_.GetDescription() -match 'Spanish|Español' })
$voice=$choices | Where-Object { $_.GetDescription() -notmatch 'Spain|España' } | Select-Object -First 1
if(!$voice){$voice=$choices | Select-Object -First 1}
if(!$voice){throw 'Falta una voz local en español'}
$speaker.Voice=$voice
$speaker.Rate=-1
$name=$voice.GetDescription()
$name
$archivo="$PSScriptRoot/historia.json"
if($Pedido){
  if($Pedido -notmatch '^[a-f0-9-]{36}$'){throw 'Identificador de pedido inválido'}
  $archivo=Join-Path $dir "$Pedido.entrada.json"
}
$story=Get-Content $archivo -Raw -Encoding UTF8 | ConvertFrom-Json
$grupos=@($story.escenas)
if(!$Pedido){$grupos+=@(@{frases=@($story.borrador.texto)})}
else {$speaker.Rate=[int]$story.ritmo}
# Compatible con Windows PowerShell 5.1 y PowerShell 7. Las claves deben seguir siendo
# SHA-256 en hexadecimal mayúsculo para reutilizar la caché de voz existente.
$sha=[Security.Cryptography.SHA256]::Create()
$utf8=New-Object Text.UTF8Encoding $false
function Escribir($ruta,$valor){[IO.File]::WriteAllText($ruta,($valor | ConvertTo-Json),$utf8)}
$index=@{}
foreach($scene in $grupos){
  foreach($line in $scene.frases){
    $key=[BitConverter]::ToString($sha.ComputeHash($utf8.GetBytes("$name|$($speaker.Rate)|$line"))).Replace('-','')
    $path=Join-Path $dir "$key.wav"
    if(!(Test-Path -LiteralPath $path)){
      $stream=New-Object -ComObject SAPI.SpFileStream
      $stream.Format.Type=22
      $temp=Join-Path $dir "$key-$PID.wav"
      $stream.Open($temp,3,$false)
      try {
        $speaker.AudioOutputStream=$stream
        $null=$speaker.Speak($line,16)
      } finally { $stream.Close() }
      if((Get-Item $temp).Length -le 44){throw 'Audio vacío'}
      if(!(Test-Path -LiteralPath $path)){Move-Item -LiteralPath $temp -Destination $path}
    }
    $index[$line]=$key
  }
}
if($Pedido){
  Escribir (Join-Path $dir "$Pedido.salida.json") @{voz=$name;claves=[string[]]@($story.escenas[0].frases | ForEach-Object {$index[$_]})}
}else{
  Escribir (Join-Path $dir 'indice.json') @{voz=$name;frases=$index}
}
