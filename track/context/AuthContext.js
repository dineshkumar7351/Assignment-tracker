import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const AuthContext = createContext();

// Configure axios base URL - update this to your backend URL
const API_BASE_URL = 'http://localhost:3000'; // For local development
// For physical device testing, use your computer's IP address:
// const API_BASE_URL = 'http://192.168.1.100:3000'; // Replace with your IP

axios.defaults.baseURL = API_BASE_URL;
axios.defaults.timeout = 10000; // 10 second timeout

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user data from AsyncStorage on app start
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        // Set axios default header
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      console.log('🚀 Attempting login for:', email);
      console.log('🌐 API Base URL:', API_BASE_URL);
      
      const response = await axios.post('/api/auth/login', {
        email,
        password
      });

      console.log('✅ Login response received:', response.data);
      const { token: authToken, user: userData } = response.data;

      if (!authToken || !userData) {
        throw new Error('Invalid response from server');
      }

      // Store in AsyncStorage
      await AsyncStorage.setItem('token', authToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));

      // Update state - this should trigger navigation in index.jsx
      setToken(authToken);
      setUser(userData);
      
      console.log('💾 User data stored:', userData);
      console.log('🔑 Token stored:', authToken.substring(0, 20) + '...');

      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      setLoading(false);
      console.log('🎉 Login successful - authentication state updated');
      return { success: true };
    } catch (error) {
      setLoading(false);
      console.error('❌ Login error:', error);
      console.error('📋 Error response:', error.response?.data);
      console.error('🌐 Error message:', error.message);
      console.error('🔗 Error code:', error.code);
      
      let message = 'Login failed. Please try again.';
      
      if (error.code === 'ECONNABORTED') {
        message = 'Request timed out. Please check your internet connection.';
      } else if (error.code === 'ECONNREFUSED' || error.message.includes('Network Error')) {
        message = 'Cannot connect to server. Please ensure the backend server is running on http://localhost:3000';
      } else if (error.response?.status === 401) {
        message = 'Invalid email or password.';
      } else if (error.response?.status === 400) {
        message = error.response.data?.message || 'Invalid request.';
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }
      
      return { success: false, message };
    }
  };

  const signup = async (email, password, role) => {
    try {
      setLoading(true);
      const response = await axios.post('/api/auth/signup', {
        email,
        password,
        role
      });

      const { token: authToken, user: userData } = response.data;

      // Store in AsyncStorage
      await AsyncStorage.setItem('token', authToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));

      // Update state
      setToken(authToken);
      setUser(userData);

      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      const message = error.response?.data?.message || 'Signup failed';
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      // Clear AsyncStorage
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');

      // Clear state
      setToken(null);
      setUser(null);

      // Clear axios default header
      delete axios.defaults.headers.common['Authorization'];
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      setLoading(true);
      console.log('Updating profile:', profileData);
      
      const response = await axios.put('/api/auth/profile', profileData);
      console.log('Profile update response:', response.data);
      
      const { user: updatedUser } = response.data;

      // Update AsyncStorage
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));

      // Update state
      setUser(updatedUser);

      setLoading(false);
      return { success: true, message: 'Profile updated successfully' };
    } catch (error) {
      setLoading(false);
      console.error('Profile update error:', error);
      console.error('Error response:', error.response?.data);
      const message = error.response?.data?.message || 'Profile update failed';
      return { success: false, message };
    }
  };

  const value = {
    user,
    token,
    loading,
    login,
    signup,
    logout,
    updateProfile,
    isAuthenticated: !!token && !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
