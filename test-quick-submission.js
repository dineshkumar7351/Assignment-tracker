// Quick Test for Assignment Submission
// Run this script to test the submission functionality

const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000';

async function testSubmission() {
  try {
    console.log('🧪 Testing Assignment Submission...\n');

    // Test credentials (make sure these users exist)
    const studentCredentials = {
      email: 'student@test.com',
      password: 'password123'
    };

    const teacherCredentials = {
      email: 'teacher@test.com', 
      password: 'password123'
    };

    // 1. Login as teacher and create an assignment
    console.log('1. Teacher creating assignment...');
    const teacherLogin = await axios.post(`${API_BASE_URL}/api/auth/login`, teacherCredentials);
    const teacherToken = teacherLogin.data.token;

    const assignment = await axios.post(`${API_BASE_URL}/api/assignments`, {
      title: 'Test Submission Assignment',
      course: 'Test Course',
      description: 'This is a test assignment for submission verification.',
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
      points: 100
    }, {
      headers: { Authorization: `Bearer ${teacherToken}` }
    });

    const assignmentId = assignment.data.assignment._id;
    console.log(`✅ Assignment created: ${assignmentId}`);

    // 2. Login as student
    console.log('\n2. Student login...');
    const studentLogin = await axios.post(`${API_BASE_URL}/api/auth/login`, studentCredentials);
    const studentToken = studentLogin.data.token;
    console.log('✅ Student logged in');

    // 3. Create a draft submission
    console.log('\n3. Creating draft submission...');
    const draftSubmission = await axios.post(`${API_BASE_URL}/api/submissions/${assignmentId}`, {
      textSubmission: 'This is my test submission content.'
    }, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    console.log('✅ Draft created:', draftSubmission.data.submission.status);

    // 4. Submit the assignment
    console.log('\n4. Submitting assignment...');
    const finalSubmission = await axios.post(`${API_BASE_URL}/api/submissions/${assignmentId}/submit`, {}, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    console.log('✅ Assignment submitted:', finalSubmission.data.submission.status);

    // 5. Verify submission status
    console.log('\n5. Verifying submission...');
    const submissionCheck = await axios.get(`${API_BASE_URL}/api/submissions/${assignmentId}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    console.log('✅ Final status:', submissionCheck.data.submission.status);
    console.log('✅ Submitted at:', submissionCheck.data.submission.submittedAt);

    console.log('\n🎉 Submission test completed successfully!');
    console.log('\n📝 Summary:');
    console.log(`- Assignment ID: ${assignmentId}`);
    console.log(`- Status: ${submissionCheck.data.submission.status}`);
    console.log(`- Text: ${submissionCheck.data.submission.textSubmission}`);

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    
    if (error.response?.status === 500) {
      console.log('\n💡 Tip: Make sure the backend server is running: cd backend && npm start');
    }
    
    if (error.response?.status === 401) {
      console.log('\n💡 Tip: Check if test users exist. You may need to register them first.');
    }
  }
}

// Run the test
testSubmission();