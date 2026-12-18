param([string]$Pedido)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '../..')
$dir=Join-Path $PWD '.tools/faro/voz'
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
$index=@{}
foreach($scene in $grupos){
  foreach($line in $scene.frases){
    $key=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes("$name|$($speaker.Rate)|$line")))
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
  @{voz=$name;claves=@($story.escenas[0].frases | ForEach-Object {$index[$_]})} | ConvertTo-Json | Set-Content "$dir/$Pedido.salida.json" -Encoding utf8NoBOM
}else{
  @{voz=$name;frases=$index} | ConvertTo-Json | Set-Content "$dir/indice.json" -Encoding utf8NoBOM
}
