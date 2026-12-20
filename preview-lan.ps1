$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$adapter = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
$addr = Get-NetIPAddress -InterfaceIndex $adapter.InterfaceIndex -AddressFamily IPv4 | Where-Object { $_.AddressState -eq 'Preferred' } | Select-Object -First 1
python -B preview_lan.py "$($addr.IPAddress)/$($addr.PrefixLength)"
