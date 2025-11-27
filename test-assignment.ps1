# Assignment Creation API Test Script

# Test 1: Check server status
echo "1. Testing server connection..."
Invoke-RestMethod -Uri "http://localhost:3000/" -Method GET

# Test 2: Create teacher account
echo "`n2. Creating teacher account..."
$teacherData = @{
    email = "teacher@test.com"
    password = "password123"
    role = "teacher"
} | ConvertTo-Json

try {
    $teacherSignup = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/signup" -Method POST -Body $teacherData -ContentType "application/json"
    Write-Host "Teacher account created: $($teacherSignup.message)"
} catch {
    if ($_.Exception.Response.StatusCode -eq 400) {
        Write-Host "Teacher account already exists"
    } else {
        Write-Host "Error: $($_.Exception.Message)"
    }
}

# Test 3: Login as teacher
echo "`n3. Logging in as teacher..."
$loginData = @{
    email = "teacher@test.com"
    password = "password123"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $loginData -ContentType "application/json"
$token = $loginResponse.token
Write-Host "Login successful, token: $($token.Substring(0,20))..."

# Test 4: Create assignment
echo "`n4. Creating assignment..."
$assignmentData = @{
    title = "Test Assignment"
    description = "This is a test assignment"
    course = "math101"
    dueDate = "2025-10-01T23:59:00.000Z"
    points = 100
    type = "assignment"
    allowLateSubmissions = $true
    visibleToStudents = $true
} | ConvertTo-Json

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

try {
    $assignmentResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/assignments" -Method POST -Body $assignmentData -Headers $headers
    Write-Host "Assignment created successfully:"
    Write-Host ($assignmentResponse | ConvertTo-Json -Depth 3)
} catch {
    Write-Host "Error creating assignment:"
    Write-Host "Status: $($_.Exception.Response.StatusCode)"
    Write-Host "Error: $($_.Exception.Message)"
    if ($_.ErrorDetails.Message) {
        Write-Host "Details: $($_.ErrorDetails.Message)"
    }
}