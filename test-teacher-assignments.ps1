# Test Teacher Assignment Creation and Fetching

Write-Host "🎯 Testing Teacher Assignment Creation and Fetching" -ForegroundColor Cyan
Write-Host "=" * 50

# Configuration
$baseUrl = "http://localhost:3000"
$teacherEmail = "teacher@test.com"
$teacherPassword = "password123"

try {
    # Test 1: Check server status
    Write-Host "`n1. 🔍 Testing server connection..." -ForegroundColor Yellow
    $healthResponse = Invoke-RestMethod -Uri "$baseUrl/" -Method GET -TimeoutSec 10
    Write-Host "✅ Server is running: $($healthResponse.message)" -ForegroundColor Green

    # Test 2: Create teacher account (if not exists)
    Write-Host "`n2. 👨‍🏫 Setting up teacher account..." -ForegroundColor Yellow
    $teacherData = @{
        email = $teacherEmail
        password = $teacherPassword
        role = "teacher"
    } | ConvertTo-Json

    try {
        $signupResponse = Invoke-RestMethod -Uri "$baseUrl/api/auth/signup" -Method POST -Body $teacherData -ContentType "application/json"
        Write-Host "✅ Teacher account created successfully" -ForegroundColor Green
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 400) {
            Write-Host "ℹ️ Teacher account already exists" -ForegroundColor Blue
        }
        else {
            throw
        }
    }

    # Test 3: Login as teacher
    Write-Host "`n3. 🔐 Logging in as teacher..." -ForegroundColor Yellow
    $loginData = @{
        email = $teacherEmail
        password = $teacherPassword
    } | ConvertTo-Json

    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $loginData -ContentType "application/json"
    $token = $loginResponse.token
    Write-Host "✅ Teacher login successful" -ForegroundColor Green

    # Test 4: Create a sample assignment
    Write-Host "`n4. 📚 Creating sample assignment..." -ForegroundColor Yellow
    $assignmentData = @{
        title = "Sample Math Assignment"
        description = "This is a test assignment to demonstrate the system functionality"
        course = "math101"
        dueDate = (Get-Date).AddDays(7).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        points = 100
        type = "assignment"
        allowLateSubmissions = $true
        visibleToStudents = $true
    } | ConvertTo-Json

    $headers = @{
        "Authorization" = "Bearer $token"
        "Content-Type" = "application/json"
    }

    $createResponse = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method POST -Body $assignmentData -Headers $headers
    Write-Host "✅ Assignment created successfully!" -ForegroundColor Green
    Write-Host "   📋 Title: $($createResponse.assignment.title)" -ForegroundColor White
    Write-Host "   🎯 Points: $($createResponse.assignment.points)" -ForegroundColor White
    Write-Host "   📅 Due: $(([DateTime]$createResponse.assignment.dueDate).ToString('yyyy-MM-dd HH:mm'))" -ForegroundColor White

    # Test 5: Fetch all assignments
    Write-Host "`n5. 📋 Fetching all teacher assignments..." -ForegroundColor Yellow
    $listResponse = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method GET -Headers $headers
    
    Write-Host "✅ Found $($listResponse.assignments.Count) assignment(s):" -ForegroundColor Green
    foreach ($assignment in $listResponse.assignments) {
        Write-Host "   • $($assignment.title) ($($assignment.course)) - $($assignment.points) pts" -ForegroundColor White
    }

    # Test 6: Test with student account (should fail for creation)
    Write-Host "`n6. 🚫 Testing student access (should be denied)..." -ForegroundColor Yellow
    $studentData = @{
        email = "student@test.com"
        password = "password123"
        role = "student"
    } | ConvertTo-Json

    try {
        Invoke-RestMethod -Uri "$baseUrl/api/auth/signup" -Method POST -Body $studentData -ContentType "application/json" | Out-Null
    }
    catch {
        # Ignore if account exists
    }

    $studentLoginResponse = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $studentData -ContentType "application/json"
    $studentToken = $studentLoginResponse.token

    $studentHeaders = @{
        "Authorization" = "Bearer $studentToken"
        "Content-Type" = "application/json"
    }

    try {
        Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method POST -Body $assignmentData -Headers $studentHeaders
        Write-Host "❌ ERROR: Student should not be able to create assignments!" -ForegroundColor Red
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 403) {
            Write-Host "✅ Student correctly denied assignment creation access" -ForegroundColor Green
        }
        else {
            throw
        }
    }

    # Test 7: Student can view assignments
    Write-Host "`n7. 👁️ Testing student assignment viewing..." -ForegroundColor Yellow
    $studentListResponse = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method GET -Headers $studentHeaders
    Write-Host "✅ Student can view $($studentListResponse.assignments.Count) assignment(s)" -ForegroundColor Green

    Write-Host "`n🎉 All tests completed successfully!" -ForegroundColor Green
    Write-Host "✅ Teacher assignment creation and fetching is working properly" -ForegroundColor Green
    Write-Host "✅ Role-based access control is functioning correctly" -ForegroundColor Green
    Write-Host "`n📱 You can now test the React Native app:" -ForegroundColor Cyan
    Write-Host "   1. Start the app: cd track && expo start" -ForegroundColor White
    Write-Host "   2. Login as teacher: $teacherEmail / $teacherPassword" -ForegroundColor White
    Write-Host "   3. Go to Assignment Management tab" -ForegroundColor White
    Write-Host "   4. Your created assignments should be visible!" -ForegroundColor White

}
catch {
    Write-Host "`n❌ Test failed!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response.StatusCode) {
        Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
    }
    
    Write-Host "`n🔧 Troubleshooting:" -ForegroundColor Yellow
    Write-Host "   1. Make sure backend server is running: cd backend && node server.js" -ForegroundColor White
    Write-Host "   2. Check if MongoDB is running" -ForegroundColor White
    Write-Host "   3. Verify server is accessible at http://localhost:3000" -ForegroundColor White
}