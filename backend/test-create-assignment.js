// Test Assignment Creation - Run this in the backend directory
// First run: cd backend && node test-create-assignment.js

const API_BASE_URL = 'http://localhost:3000';

async function testAssignmentCreation() {
  try {
    // Test 1: Check server status
    console.log('🔍 Testing server connection...');
    const fetch = (await import('node-fetch')).default;
    
    const healthResponse = await fetch(`${API_BASE_URL}/`);
    const healthData = await healthResponse.json();
    console.log('✅ Server is running:', healthData.message);
    
    // Test 2: Login as teacher
    console.log('\n👨‍🏫 Testing teacher login...');
    const loginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'teacher@test.com',
        password: 'password123'
      })
    });
    
    if (!loginResponse.ok) {
      // Try creating teacher account first
      console.log('📝 Creating teacher account...');
      const signupResponse = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'teacher@test.com',
          password: 'password123',
          role: 'teacher'
        })
      });
      
      if (signupResponse.ok) {
        console.log('✅ Teacher account created');
      }
      
      // Try login again
      const retryLoginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'teacher@test.com',
          password: 'password123'
        })
      });
      
      const loginData = await retryLoginResponse.json();
      if (!retryLoginResponse.ok) {
        throw new Error(`Login failed: ${loginData.message}`);
      }
      
      var token = loginData.token;
    } else {
      const loginData = await loginResponse.json();
      var token = loginData.token;
    }
    
    console.log('✅ Teacher login successful');
    
    // Test 3: Create assignment
    console.log('\n📚 Creating test assignment...');
    const assignmentData = {
      title: 'Test Assignment from API',
      description: 'This is a test assignment created via the API to verify functionality',
      course: 'math101',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      points: 100,
      type: 'assignment',
      allowLateSubmissions: true,
      visibleToStudents: true
    };
    
    const createResponse = await fetch(`${API_BASE_URL}/api/assignments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(assignmentData)
    });
    
    const createData = await createResponse.json();
    
    if (createResponse.ok) {
      console.log('✅ Assignment created successfully!');
      console.log('📋 Assignment details:');
      console.log(`   Title: ${createData.assignment.title}`);
      console.log(`   Course: ${createData.assignment.course}`);
      console.log(`   Points: ${createData.assignment.points}`);
      console.log(`   Due Date: ${createData.assignment.dueDate}`);
      console.log(`   ID: ${createData.assignment._id}`);
    } else {
      console.log('❌ Assignment creation failed:');
      console.log(`   Status: ${createResponse.status}`);
      console.log(`   Error: ${createData.message || createData.error}`);
    }
    
    // Test 4: Verify assignment was created
    console.log('\n📋 Fetching all assignments...');
    const listResponse = await fetch(`${API_BASE_URL}/api/assignments`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const listData = await listResponse.json();
    if (listResponse.ok) {
      console.log(`✅ Found ${listData.assignments.length} assignments`);
      listData.assignments.forEach((assignment, index) => {
        console.log(`   ${index + 1}. ${assignment.title} (${assignment.course})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Make sure the backend server is running: node server.js');
  }
}

// Run the test
testAssignmentCreation();