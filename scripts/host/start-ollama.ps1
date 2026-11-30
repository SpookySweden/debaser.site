$exe = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
$cmd = 'cmd /c "set OLLAMA_KEEP_ALIVE=5m&& "' + $exe + '" serve"'
(Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$cmd}).ReturnValue
