$envFile = ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | Where-Object { $_ -match "^([^#].*?)=(.*)$" } | ForEach-Object {
        $name = $matches[1].Trim()
        $value = $matches[2].Trim()
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
    Write-Host "Loaded environment variables from $envFile"
} else {
    Write-Host "Warning: $envFile not found"
}

$mavenDir = ".\.maven\apache-maven-3.9.6"
$mvnCmd = "$mavenDir\bin\mvn.cmd"

if (-not (Test-Path $mvnCmd)) {
    Write-Host "Maven not found locally. Downloading Maven..."
    New-Item -ItemType Directory -Force -Path ".\.maven" | Out-Null
    Invoke-WebRequest -Uri "https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip" -OutFile ".\.maven\maven.zip"
    Write-Host "Extracting Maven..."
    Expand-Archive -Path ".\.maven\maven.zip" -DestinationPath ".\.maven" -Force
    Write-Host "Maven installed at $mavenDir"
}

Write-Host "Starting Spring Boot application..."
& $mvnCmd spring-boot:run
