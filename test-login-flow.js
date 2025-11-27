const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000';

async function testLogin() {
  try {
    console.log('🧪 Testing login functionality...');
    
    // First, try to create a test user
    console.log('1️⃣  Creating test user...');
    const signupResponse = await axios.post(`${API_BASE_URL}/api/auth/signup`, {
      email: 'test@teacher.com',
      password: 'password123',
      role: 'teacher'
    });
    
    console.log('✅ User created:', signupResponse.data);
    
  } catch (signupError) {
    if (signupError.response?.status === 400 && signupError.response?.data?.message?.includes('already exists')) {
      console.log('ℹ️  Test user already exists, continuing with login test...');
    } else {
      console.error('❌ Signup error:', signupError.response?.data || signupError.message);
    }
  }
  
  try {
    // Now test login
    console.log('2️⃣  Testing login...');
    const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
      email: 'test@teacher.com',
      password: 'password123'
    });
    
    console.log('✅ Login successful!');
    console.log('📋 Response:', {
      message: loginResponse.data.message,
      user: loginResponse.data.user,
      hasToken: !!loginResponse.data.token
    });
    
  } catch (loginError) {
    console.error('❌ Login error:', loginError.response?.data || loginError.message);
  }
}

// Also create a test student
async function testStudentLogin() {
  try {
    console.log('🧪 Testing student login functionality...');
    
    // First, try to create a test student
    console.log('1️⃣  Creating test student...');
    const signupResponse = await axios.post(`${API_BASE_URL}/api/auth/signup`, {
      email: 'test@student.com',
      password: 'password123',
      role: 'student'
    });
    
    console.log('✅ Student created:', signupResponse.data);
    
  } catch (signupError) {
    if (signupError.response?.status === 400 && signupError.response?.data?.message?.includes('already exists')) {
      console.log('ℹ️  Test student already exists, continuing with login test...');
    } else {
      console.error('❌ Student signup error:', signupError.response?.data || signupError.message);
    }
  }
  
  try {
    // Now test login
    console.log('2️⃣  Testing student login...');
    const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
      email: 'test@student.com',
      password: 'password123'
    });
    
    console.log('✅ Student login successful!');
    console.log('📋 Response:', {
      message: loginResponse.data.message,
      user: loginResponse.data.user,
      hasToken: !!loginResponse.data.token
    });
    
  } catch (loginError) {
    console.error('❌ Student login error:', loginError.response?.data || loginError.message);
  }
}

// Run tests
testLogin().then(() => {
  return testStudentLogin();
}).then(() => {
  console.log('🎉 All tests completed!');
}).catch(error => {
  console.error('💥 Test suite error:', error);
});