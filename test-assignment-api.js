const axios = require('axios');

// Test assignment creation API
async function testAssignmentCreation() {
  const API_BASE_URL = 'http://localhost:3000';
  
  try {
    // Step 1: Test server connection
    console.log('1. Testing server connection...');
    const healthCheck = await axios.get(`${API_BASE_URL}/`);
    console.log('✅ Server is running:', healthCheck.data);
    
    // Step 2: Register a teacher account
    console.log('\n2. Creating teacher account...');
    const teacherData = {
      email: 'teacher@test.com',
      password: 'password123',
      role: 'teacher'
    };
    
    try {
      const signupResponse = await axios.post(`${API_BASE_URL}/api/auth/signup`, teacherData);
      console.log('✅ Teacher account created:', signupResponse.data);
    } catch (error) {
      if (error.response?.status === 400 && error.response?.data?.message?.includes('already exists')) {
        console.log('ℹ️ Teacher account already exists');
      } else {
        throw error;
      }
    }
    
    // Step 3: Login as teacher
    console.log('\n3. Logging in as teacher...');
    const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
      email: 'teacher@test.com',
      password: 'password123'
    });
    console.log('✅ Teacher login successful');
    
    const token = loginResponse.data.token;
    
    // Step 4: Create assignment
    console.log('\n4. Creating assignment...');
    const assignmentData = {
      title: 'Test Assignment',
      description: 'This is a test assignment created via API',
      course: 'math101',
      dueDate: '2025-10-01T23:59:00.000Z',
      points: 100,
      type: 'assignment',
      allowLateSubmissions: true,
      visibleToStudents: true
    };
    
    const createResponse = await axios.post(
      `${API_BASE_URL}/api/assignments`,
      assignmentData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ Assignment created successfully:');
    console.log(JSON.stringify(createResponse.data, null, 2));
    
    // Step 5: Test with student account (should fail)
    console.log('\n5. Testing with student account (should fail)...');
    
    const studentData = {
      email: 'student@test.com',
      password: 'password123',
      role: 'student'
    };
    
    try {
      await axios.post(`${API_BASE_URL}/api/auth/signup`, studentData);
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('ℹ️ Student account already exists');
      }
    }
    
    const studentLoginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
      email: 'student@test.com',
      password: 'password123'
    });
    
    const studentToken = studentLoginResponse.data.token;
    
    try {
      await axios.post(
        `${API_BASE_URL}/api/assignments`,
        assignmentData,
        {
          headers: {
            'Authorization': `Bearer ${studentToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log('❌ Student should not be able to create assignments!');
    } catch (error) {
      if (error.response?.status === 403) {
        console.log('✅ Student correctly denied access to create assignments');
      } else {
        console.log('❌ Unexpected error:', error.response?.data);
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testAssignmentCreation();