param(
    [string]$Out = ".\dev-journal",
    [int]$Bg = 40,
    [int]$Letter = 4,
    [int]$Days = 365,
    [string]$Word = "",
    [string]$Name = "aerdal",
    [string]$Email = "",
    [string]$Repo = "",
    [switch]$Push,
    [switch]$Private,
    [switch]$Force
)

$script = Join-Path $PSScriptRoot "..\github-art.js"
$nodeArgs = @($script, "--out", $Out, "--bg", "$Bg", "--letter", "$Letter", "--days", "$Days", "--name", $Name)

if ($Word) { $nodeArgs += @("--word", $Word) }
if ($Email) { $nodeArgs += @("--email", $Email) }
if ($Repo) { $nodeArgs += @("--repo", $Repo) }
if ($Push) { $nodeArgs += "--push" }
if ($Private) { $nodeArgs += "--private" }
if ($Force) { $nodeArgs += "--force" }

& node @nodeArgs
exit $LASTEXITCODE
