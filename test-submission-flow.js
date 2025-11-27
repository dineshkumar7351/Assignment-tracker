// Test script for Assignment Submission Flow
// This script tests the complete flow from student dashboard to assignment submission

const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000';

// Test data
const testData = {
  teacher: {
    email: 'teacher@test.com',
    password: 'password123'
  },
  student: {
    email: 'student@test.com',
    password: 'password123'
  }
};

async function testSubmissionFlow() {
  try {
    console.log('🔍 Testing Assignment Submission Flow...\n');

    // 1. Login as teacher and create an assignment
    console.log('1. Teacher Login...');
    const teacherLogin = await axios.post(`${API_BASE_URL}/api/auth/login`, testData.teacher);
    const teacherToken = teacherLogin.data.token;
    console.log('✅ Teacher logged in successfully');

    console.log('2. Creating assignment...');
    const assignmentData = {
      title: 'Test Assignment for Submission Flow',
      course: 'Computer Science',
      description: 'This is a test assignment to verify the submission flow works correctly.',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      points: 100
    };

    const assignmentResponse = await axios.post(
      `${API_BASE_URL}/api/assignments`,
      assignmentData,
      { headers: { Authorization: `Bearer ${teacherToken}` } }
    );
    const assignmentId = assignmentResponse.data.assignment._id;
    console.log(`✅ Assignment created with ID: ${assignmentId}`);

    // 2. Login as student
    console.log('\n3. Student Login...');
    const studentLogin = await axios.post(`${API_BASE_URL}/api/auth/login`, testData.student);
    const studentToken = studentLogin.data.token;
    console.log('✅ Student logged in successfully');

    // 3. Test getting assignments for student dashboard
    console.log('4. Fetching assignments for student dashboard...');
    const studentAssignments = await axios.get(
      `${API_BASE_URL}/api/assignments`,
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    console.log(`✅ Found ${studentAssignments.data.assignments.length} assignment(s) for student`);

    // 4. Test getting specific assignment for submission page
    console.log('5. Fetching assignment details for submission page...');
    const assignmentDetails = await axios.get(
      `${API_BASE_URL}/api/assignments/${assignmentId}`,
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    console.log('✅ Assignment details fetched successfully');
    console.log(`   Title: ${assignmentDetails.data.assignment.title}`);
    console.log(`   Due Date: ${new Date(assignmentDetails.data.assignment.dueDate).toLocaleDateString()}`);
    console.log(`   Points: ${assignmentDetails.data.assignment.points}`);

    // 5. Test submission creation (draft)
    console.log('\n6. Creating draft submission...');
    const submissionData = {
      textSubmission: 'This is a test submission for the assignment submission flow verification.'
    };

    const draftResponse = await axios.post(
      `${API_BASE_URL}/api/submissions/${assignmentId}`,
      submissionData,
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    console.log('✅ Draft submission created successfully');
    console.log(`   Status: ${draftResponse.data.submission.status}`);

    // 6. Test getting submission status
    console.log('7. Fetching submission status...');
    const submissionStatus = await axios.get(
      `${API_BASE_URL}/api/submissions/${assignmentId}`,
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    console.log('✅ Submission status fetched successfully');
    console.log(`   Current Status: ${submissionStatus.data.submission.status}`);

    // 7. Test final submission
    console.log('8. Submitting assignment...');
    const finalSubmission = await axios.post(
      `${API_BASE_URL}/api/submissions/${assignmentId}/submit`,
      {},
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    console.log('✅ Assignment submitted successfully');
    console.log(`   Final Status: ${finalSubmission.data.submission.status}`);

    console.log('\n🎉 All tests passed! The submission flow is working correctly.');
    console.log('\n📱 Frontend Flow:');
    console.log('   1. Student Dashboard → Shows assignments with "Submit" button');
    console.log('   2. Click "Submit" → Navigates to assignment submission page');
    console.log('   3. Submission Page → Shows assignment details, allows text/file submission');
    console.log('   4. Save Draft → Saves progress without final submission');
    console.log('   5. Submit Assignment → Final submission (cannot be modified)');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    
    if (error.response?.status === 404) {
      console.log('\n💡 Note: Make sure the backend server is running on http://localhost:3000');
    }
    
    if (error.response?.status === 401) {
      console.log('\n💡 Note: Authentication failed. Check if test users exist or create them first.');
    }
  }
}

// Helper function to create test users (run once)
async function createTestUsers() {
  try {
    console.log('Creating test users...\n');

    // Create teacher
    await axios.post(`${API_BASE_URL}/api/auth/register`, {
      name: 'Test Teacher',
      email: 'teacher@test.com',
      password: 'password123',
      role: 'teacher'
    });
    console.log('✅ Test teacher created');

    // Create student
    await axios.post(`${API_BASE_URL}/api/auth/register`, {
      name: 'Test Student',
      email: 'student@test.com',
      password: 'password123',
      role: 'student'
    });
    console.log('✅ Test student created');

  } catch (error) {
    if (error.response?.status === 400 && error.response?.data?.message?.includes('already exists')) {
      console.log('ℹ️  Test users already exist, proceeding with tests...');
    } else {
      console.error('Error creating test users:', error.response?.data?.message || error.message);
    }
  }
}

// Run the tests
async function runTests() {
  await createTestUsers();
  await testSubmissionFlow();
}

runTests();