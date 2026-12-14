param($w,$pat,$out)
$was = @(Get-Process POWERPNT -ErrorAction SilentlyContinue).Count -gt 0
$f = (Get-ChildItem (Split-Path $w) -Filter $pat | Where-Object Name -notlike '~*').FullName
$d = Join-Path $w $out; New-Item -ItemType Directory -Force $d | Out-Null
$pp = New-Object -ComObject PowerPoint.Application
$p = $pp.Presentations.Open($f, -1, 0, 0)
foreach ($s in $p.Slides) { $s.Export(("$d\{0:00}.png" -f $s.SlideIndex), 'PNG', 1600, 900) }
"slides: $($p.Slides.Count)"; $p.Close(); if (-not $was) { $pp.Quit() }
