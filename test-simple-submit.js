// Simple Submit Test using Node.js built-in modules
const http = require('http');

// Test configuration
const API_HOST = 'localhost';
const API_PORT = 3000;

async function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function testSubmissionFlow() {
  try {
    console.log('🧪 Testing Assignment Submission with built-in HTTP...\n');

    // Test 1: Check if server is running
    console.log('1. Checking if server is running...');
    try {
      const response = await makeRequest({
        hostname: API_HOST,
        port: API_PORT,
        path: '/api/assignments',
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.status === 401) {
        console.log('✅ Server is running (authentication required as expected)');
      } else {
        console.log(`✅ Server is running (status: ${response.status})`);
      }
    } catch (error) {
      console.log('❌ Server is not running or not accessible');
      console.log('💡 Make sure to start the backend: cd backend && npm start');
      return;
    }

    // Test 2: Login as student (you'll need to have these credentials)
    console.log('\n2. Testing student login...');
    const loginResponse = await makeRequest({
      hostname: API_HOST,
      port: API_PORT,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, {
      email: 'student@test.com',
      password: 'password123'
    });

    if (loginResponse.status !== 200) {
      console.log('❌ Student login failed:', loginResponse.data);
      console.log('💡 Make sure student@test.com exists with password: password123');
      return;
    }

    const studentToken = loginResponse.data.token;
    console.log('✅ Student login successful');

    // Test 3: Get assignments
    console.log('\n3. Getting assignments...');
    const assignmentsResponse = await makeRequest({
      hostname: API_HOST,
      port: API_PORT,
      path: '/api/assignments',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      }
    });

    if (assignmentsResponse.status !== 200) {
      console.log('❌ Failed to get assignments:', assignmentsResponse.data);
      return;
    }

    const assignments = assignmentsResponse.data.assignments;
    console.log(`✅ Found ${assignments.length} assignment(s)`);

    if (assignments.length === 0) {
      console.log('⚠️  No assignments found. Create an assignment first as a teacher.');
      return;
    }

    const assignmentId = assignments[0]._id;
    console.log(`Using assignment ID: ${assignmentId}`);

    // Test 4: Create a draft submission
    console.log('\n4. Creating draft submission...');
    const draftResponse = await makeRequest({
      hostname: API_HOST,
      port: API_PORT,
      path: `/api/submissions/${assignmentId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      }
    }, {
      textSubmission: 'This is a test submission for the assignment.'
    });

    if (draftResponse.status !== 201) {
      console.log('❌ Failed to create draft:', draftResponse.data);
      return;
    }

    console.log('✅ Draft created successfully');

    // Test 5: Submit the assignment (the main test!)
    console.log('\n5. Submitting assignment (THE MAIN TEST)...');
    const submitResponse = await makeRequest({
      hostname: API_HOST,
      port: API_PORT,
      path: `/api/submissions/${assignmentId}/submit`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      }
    });

    if (submitResponse.status !== 200) {
      console.log('❌ SUBMISSION FAILED:', submitResponse.data);
      console.log('🔍 This is the issue we need to fix!');
      return;
    }

    console.log('✅ SUBMISSION SUCCESSFUL!');
    console.log('📊 Response:', submitResponse.data);

    console.log('\n🎉 All tests passed! The submission endpoint is working correctly.');

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testSubmissionFlow();