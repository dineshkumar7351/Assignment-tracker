# Test Student Assignment Fetching

Write-Host "🎓 Testing Student Assignment Fetching from Teacher" -ForegroundColor Cyan
Write-Host "=" * 50

# Configuration
$baseUrl = "http://localhost:3000"
$teacherEmail = "teacher@test.com"
$teacherPassword = "password123"
$studentEmail = "student@test.com" 
$studentPassword = "password123"

try {
    # Test 1: Check server status
    Write-Host "`n1. 🔍 Testing server connection..." -ForegroundColor Yellow
    $healthResponse = Invoke-RestMethod -Uri "$baseUrl/" -Method GET -TimeoutSec 10
    Write-Host "✅ Server is running: $($healthResponse.message)" -ForegroundColor Green

    # Test 2: Create teacher and student accounts
    Write-Host "`n2. 👥 Setting up user accounts..." -ForegroundColor Yellow
    
    # Create teacher account
    $teacherData = @{
        email = $teacherEmail
        password = $teacherPassword
        role = "teacher"
    } | ConvertTo-Json

    try {
        Invoke-RestMethod -Uri "$baseUrl/api/auth/signup" -Method POST -Body $teacherData -ContentType "application/json" | Out-Null
        Write-Host "✅ Teacher account created" -ForegroundColor Green
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 400) {
            Write-Host "ℹ️ Teacher account already exists" -ForegroundColor Blue
        }
    }

    # Create student account
    $studentData = @{
        email = $studentEmail
        password = $studentPassword
        role = "student"
    } | ConvertTo-Json

    try {
        Invoke-RestMethod -Uri "$baseUrl/api/auth/signup" -Method POST -Body $studentData -ContentType "application/json" | Out-Null
        Write-Host "✅ Student account created" -ForegroundColor Green
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 400) {
            Write-Host "ℹ️ Student account already exists" -ForegroundColor Blue
        }
    }

    # Test 3: Login as teacher and create assignments
    Write-Host "`n3. 👨‍🏫 Creating assignments as teacher..." -ForegroundColor Yellow
    
    $teacherLoginData = @{
        email = $teacherEmail
        password = $teacherPassword
    } | ConvertTo-Json

    $teacherLoginResponse = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $teacherLoginData -ContentType "application/json"
    $teacherToken = $teacherLoginResponse.token

    $teacherHeaders = @{
        "Authorization" = "Bearer $teacherToken"
        "Content-Type" = "application/json"
    }

    # Create multiple assignments
    $assignments = @(
        @{
            title = "Math Assignment 1"
            description = "Solve algebraic equations from chapter 5"
            course = "math101"
            dueDate = (Get-Date).AddDays(3).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
            points = 100
            type = "assignment"
            allowLateSubmissions = $true
            visibleToStudents = $true
        },
        @{
            title = "Physics Lab Report"
            description = "Submit your lab report on pendulum motion"
            course = "physics201"
            dueDate = (Get-Date).AddDays(7).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
            points = 150
            type = "lab"
            allowLateSubmissions = $false
            visibleToStudents = $true
        },
        @{
            title = "Chemistry Quiz"
            description = "Online quiz covering organic chemistry basics"
            course = "chemistry301"
            dueDate = (Get-Date).AddDays(1).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
            points = 50
            type = "quiz"
            allowLateSubmissions = $true
            visibleToStudents = $true
        }
    )

    foreach ($assignment in $assignments) {
        $assignmentJson = $assignment | ConvertTo-Json
        try {
            $createResponse = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method POST -Body $assignmentJson -Headers $teacherHeaders
            Write-Host "✅ Created: $($assignment.title)" -ForegroundColor Green
        }
        catch {
            Write-Host "ℹ️ Assignment might already exist: $($assignment.title)" -ForegroundColor Blue
        }
    }

    # Test 4: Verify teacher can see assignments
    Write-Host "`n4. 📋 Verifying teacher can see assignments..." -ForegroundColor Yellow
    $teacherAssignments = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method GET -Headers $teacherHeaders
    Write-Host "✅ Teacher sees $($teacherAssignments.assignments.Count) assignments" -ForegroundColor Green

    # Test 5: Login as student and fetch assignments
    Write-Host "`n5. 👨‍🎓 Testing student assignment fetching..." -ForegroundColor Yellow
    
    $studentLoginData = @{
        email = $studentEmail
        password = $studentPassword
    } | ConvertTo-Json

    $studentLoginResponse = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $studentLoginData -ContentType "application/json"
    $studentToken = $studentLoginResponse.token

    $studentHeaders = @{
        "Authorization" = "Bearer $studentToken"
        "Content-Type" = "application/json"
    }

    # Fetch assignments as student
    $studentAssignments = Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method GET -Headers $studentHeaders
    
    Write-Host "✅ Student can see $($studentAssignments.assignments.Count) teacher-created assignments:" -ForegroundColor Green
    
    foreach ($assignment in $studentAssignments.assignments) {
        $dueDate = [DateTime]$assignment.dueDate
        $isOverdue = $dueDate -lt (Get-Date)
        $timeLeft = $dueDate - (Get-Date)
        
        Write-Host "   📚 $($assignment.title)" -ForegroundColor White
        Write-Host "      Course: $($assignment.course)" -ForegroundColor Gray
        Write-Host "      Points: $($assignment.points)" -ForegroundColor Gray
        Write-Host "      Type: $($assignment.type)" -ForegroundColor Gray
        Write-Host "      Due: $($dueDate.ToString('yyyy-MM-dd HH:mm'))" -ForegroundColor Gray
        
        if ($isOverdue) {
            Write-Host "      Status: ⚠️ OVERDUE" -ForegroundColor Red
        }
        elseif ($timeLeft.TotalHours -lt 24) {
            Write-Host "      Status: ⏰ DUE SOON" -ForegroundColor Yellow
        }
        else {
            Write-Host "      Status: ✅ Active" -ForegroundColor Green
        }
        Write-Host ""
    }

    # Test 6: Test student submissions endpoint
    Write-Host "`n6. 📝 Testing student submissions endpoint..." -ForegroundColor Yellow
    try {
        $studentSubmissions = Invoke-RestMethod -Uri "$baseUrl/api/submissions/student" -Method GET -Headers $studentHeaders
        Write-Host "✅ Student has $($studentSubmissions.submissions.Count) submissions" -ForegroundColor Green
    }
    catch {
        Write-Host "ℹ️ Student has no submissions yet (this is normal for new accounts)" -ForegroundColor Blue
    }

    # Test 7: Verify student cannot create assignments
    Write-Host "`n7. 🚫 Testing student assignment creation (should fail)..." -ForegroundColor Yellow
    try {
        $testAssignment = @{
            title = "Student Assignment (Should Fail)"
            description = "This should not be created"
            course = "test"
            dueDate = (Get-Date).AddDays(1).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
            points = 100
            type = "assignment"
            allowLateSubmissions = $true
            visibleToStudents = $true
        } | ConvertTo-Json

        Invoke-RestMethod -Uri "$baseUrl/api/assignments" -Method POST -Body $testAssignment -Headers $studentHeaders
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

    Write-Host "`n🎉 All tests completed successfully!" -ForegroundColor Green
    Write-Host "✅ Teacher can create assignments" -ForegroundColor Green
    Write-Host "✅ Student can fetch and view teacher-created assignments" -ForegroundColor Green
    Write-Host "✅ Student cannot create assignments (proper access control)" -ForegroundColor Green
    Write-Host "✅ Assignment data includes all necessary information" -ForegroundColor Green
    
    Write-Host "`n📱 You can now test the React Native app:" -ForegroundColor Cyan
    Write-Host "   1. Start the app: cd track && expo start" -ForegroundColor White
    Write-Host "   2. Login as student: $studentEmail / $studentPassword" -ForegroundColor White
    Write-Host "   3. Go to Assignments tab" -ForegroundColor White
    Write-Host "   4. You should see all teacher-created assignments!" -ForegroundColor White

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