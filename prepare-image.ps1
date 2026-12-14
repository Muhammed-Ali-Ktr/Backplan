param(
  [Parameter(Mandatory = $true)][string]$SourcePath,
  [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName PresentationCore, WindowsBase

$inputStream = [IO.File]::OpenRead($SourcePath)
try {
    $decoder = [Windows.Media.Imaging.BitmapDecoder]::Create(
        $inputStream, [Windows.Media.Imaging.BitmapCreateOptions]::DelayCreation,
        [Windows.Media.Imaging.BitmapCacheOption]::None)
    $frame = $decoder.Frames[0]
    $width = $frame.PixelWidth
    $height = $frame.PixelHeight
    $edge = [Math]::Max($width, $height)
    $scale = [Math]::Min(1.0, [Math]::Min(7680.0 / $edge, [Math]::Sqrt(33000000.0 / ($width * [double]$height))))
    $orientation = 1
    if ($frame.Metadata) {
        foreach ($query in @('/app1/ifd/{ushort=274}', '/ifd/{ushort=274}')) {
            if ($frame.Metadata.ContainsQuery($query)) {
                $orientation = [int]$frame.Metadata.GetQuery($query)
                break
            }
        }
    }
} finally {
    $inputStream.Dispose()
}

$inputStream = [IO.File]::OpenRead($SourcePath)
try {
    $bitmap = [Windows.Media.Imaging.BitmapImage]::new()
    $bitmap.BeginInit()
    $bitmap.StreamSource = $inputStream
    $bitmap.CacheOption = [Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    if ($scale -lt 1) {
        $target = [int][Math]::Max(1, [Math]::Floor($edge * $scale))
        if ($width -ge $height) { $bitmap.DecodePixelWidth = $target }
        else { $bitmap.DecodePixelHeight = $target }
    }
    $bitmap.EndInit()

    $transform = [Windows.Media.TransformGroup]::new()
    if ($orientation -in @(2, 5, 7)) {
        $transform.Children.Add([Windows.Media.ScaleTransform]::new(-1, 1))
    } elseif ($orientation -eq 4) {
        $transform.Children.Add([Windows.Media.ScaleTransform]::new(1, -1))
    }
    $angle = switch ($orientation) {
        3 { 180 }
        { $_ -in @(6, 7) } { 90 }
        { $_ -in @(5, 8) } { 270 }
        default { 0 }
    }
    if ($angle) { $transform.Children.Add([Windows.Media.RotateTransform]::new($angle)) }
    if ($transform.Children.Count) {
        $bitmap = [Windows.Media.Imaging.TransformedBitmap]::new($bitmap, $transform)
    }

    $encoder = [Windows.Media.Imaging.JpegBitmapEncoder]::new()
    $encoder.QualityLevel = 94
    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($bitmap))
    $outputStream = [IO.File]::Create($OutputPath)
    try { $encoder.Save($outputStream) }
    finally { $outputStream.Dispose() }
} finally {
    $inputStream.Dispose()
}
