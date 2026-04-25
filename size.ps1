Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile("c:\Users\lenovo\Downloads\Scrolling Pc\pcfix-app\public\frames\ezgif-frame-001.jpg")
Write-Host "Width: $($img.Width), Height: $($img.Height)"
$img.Dispose()
