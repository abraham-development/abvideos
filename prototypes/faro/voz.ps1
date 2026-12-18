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
$story=Get-Content "$PSScriptRoot/historia.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$index=@{}
foreach($scene in @($story.escenas)+@(@{frases=@($story.borrador.texto)})){
  foreach($line in $scene.frases){
    $key=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes("$name|-1|$line")))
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
      Move-Item -LiteralPath $temp -Destination $path
    }
    $index[$line]=$key
  }
}
@{voz=$name;frases=$index} | ConvertTo-Json | Set-Content "$dir/indice.json" -Encoding utf8NoBOM
