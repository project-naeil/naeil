param($w)
$was = @(Get-Process POWERPNT -ErrorAction SilentlyContinue).Count -gt 0
$f = (Get-ChildItem (Split-Path $w) -Filter '*_v7.pptx' | Where-Object Name -notlike '~*').FullName
$pp = New-Object -ComObject PowerPoint.Application
$p = $pp.Presentations.Open($f, -1, 0, 0); "slides: $($p.Slides.Count)"
$p.Slides.Item(1).Export("$w\s1_after.png", 'PNG', 1600, 900); $p.Close()
if (-not $was) { $pp.Quit() }
