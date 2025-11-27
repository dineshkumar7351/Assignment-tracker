const axios = require('axios');

async function testBackend() {
  try {
    console.log('Testing backend connection...');
    const response = await axios.get('http://localhost:3000');
    console.log('Backend response:', response.data);
    
    console.log('Testing login endpoint...');
    try {
      const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
        email: 'test@test.com',
        password: 'password123'
      });
      console.log('Login response:', loginResponse.data);
    } catch (loginError) {
      console.log('Login error (expected if user doesn\'t exist):', loginError.response?.data);
    }
    
  } catch (error) {
    console.error('Backend is not running or not accessible:', error.message);
  }
}

testBackend();
