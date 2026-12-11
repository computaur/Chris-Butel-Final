# Minotech Service Request System
# AWS resource cleanup script

$ErrorActionPreference = "Stop"
$env:AWS_PROFILE = "awscred"
$region = "us-east-1"
$stage = "dev"

$accountId = aws sts get-caller-identity --query Account --output text

if ($LASTEXITCODE -ne 0) {
    throw "Unable to identify AWS account."
}

$bucket = "minotech-service-api-$stage-$accountId-attachments"

$confirmation = Read-Host "Type DELETE to remove application resources and data"

if ($confirmation -cne "DELETE") {
    Write-Host "Cleanup cancelled."
    exit
}

# Empty the S3 attachments bucket
aws s3 rm "s3://$bucket" --recursive --region $region

if ($LASTEXITCODE -ne 0) {
    throw "Unable to empty S3 bucket."
}

# Remove Serverless-managed resources
serverless remove --stage $stage --region $region

if ($LASTEXITCODE -ne 0) {
    throw "Serverless removal failed."
}

# Remove the manually created SSM parameter
aws ssm delete-parameter --name "/minotech/$stage/admin-api-key" --region $region

if ($LASTEXITCODE -ne 0) {
    throw "SSM parameter removal failed."
}

Write-Host "Application cleanup completed."