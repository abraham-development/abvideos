param([Parameter(Mandatory=$true)][string]$Archivo)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$es = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object { $_.Culture.TwoLetterISOLanguageName -eq 'es' } | Select-Object -First 1
if (!$es) { throw 'Falta el reconocedor local en español.' }
$motor = [System.Speech.Recognition.SpeechRecognitionEngine]::new($es)
try {
    $motor.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
    $motor.SetInputToWaveFile($Archivo)
    $frases = @()
    $motor.InitialSilenceTimeout = [TimeSpan]::FromSeconds(61)
    Register-ObjectEvent $motor SpeechRecognized -SourceIdentifier 'frase'
    Register-ObjectEvent $motor RecognizeCompleted -SourceIdentifier 'fin'
    try {
        $motor.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
        while ($true) {
            $evento = Wait-Event -Timeout 100
            if (!$evento) { throw 'El reconocimiento excedió el tiempo permitido.' }
            Remove-Event -EventIdentifier $evento.EventIdentifier
            if ($evento.SourceIdentifier -eq 'fin') {
                if ($evento.SourceEventArgs.Error) { throw $evento.SourceEventArgs.Error }
                break
            }
            if ($evento.SourceIdentifier -ne 'frase') { continue }
            $r = $evento.SourceEventArgs.Result
            $frases += [PSCustomObject]@{
                inicio = [Math]::Round(30 * $r.Audio.AudioPosition.TotalSeconds)
                fin = [Math]::Round(30 * ($r.Audio.AudioPosition.TotalSeconds + $r.Audio.Duration.TotalSeconds))
                texto = $r.Text
                confianza = [Math]::Round($r.Confidence, 2)
            }
        }
    } finally {
        Unregister-Event -SourceIdentifier 'frase'
        Unregister-Event -SourceIdentifier 'fin'
    }
    ConvertTo-Json -InputObject $frases -Compress
} finally { $motor.Dispose() }
