Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile("c:\Users\lenovo\Downloads\Scrolling Pc\pcfix-app\public\frames\ezgif-frame-001.jpg")
$c = $img.GetPixel(0, 0)
Write-Host ("Hex: #{0:X2}{1:X2}{2:X2}" -f $c.R, $c.G, $c.B)
$img.Dispose()
