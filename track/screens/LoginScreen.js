import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Entypo, AntDesign, FontAwesome } from '@expo/vector-icons';
import Colors from '../constants/Colors';
import Theme from '../constants/Theme';
import authStyles from '../styles/theme';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { login, loading } = useAuth();
  const router = useRouter();

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      return 'Email is required';
    }
    if (!emailRegex.test(email.trim())) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const validatePassword = (password) => {
    if (!password.trim()) {
      return 'Password is required';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return '';
  };

  const handleEmailChange = (text) => {
    setEmail(text);
    setEmailError(validateEmail(text));
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    setPasswordError(validatePassword(text));
  };

  const handleLogin = async () => {
    console.log('HandleLogin called');
    
    const emailValidationError = validateEmail(email);
    const passwordValidationError = validatePassword(password);

    setEmailError(emailValidationError);
    setPasswordError(passwordValidationError);

    if (emailValidationError || passwordValidationError) {
      Alert.alert('Validation Error', 'Please fix the errors before continuing');
      return;
    }

    console.log('Attempting login with:', email.trim().toLowerCase());
    
    try {
      const result = await login(email.trim().toLowerCase(), password);
      console.log('Login result:', result);

      if (!result.success) {
        Alert.alert('Login Failed', result.message || 'Unknown error occurred');
      } else {
        console.log('Login successful, waiting for navigation...');
      }
    } catch (error) {
      console.error('Unexpected login error:', error);
      Alert.alert('Login Error', 'An unexpected error occurred. Please try again.');
    }
  };

  return (
    <View style={authStyles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <LinearGradient
        colors={[Colors.primary, Colors.primaryLight]}
        style={authStyles.gradientBackground}
      />
      <KeyboardAvoidingView 
        style={authStyles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={authStyles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={authStyles.topSection}>
            <View style={authStyles.logoContainer}>
              <Text style={authStyles.appTitle}>ASSIGNMENT TRACKER</Text>
            </View>
          </View>

          <View style={authStyles.contentSection}>
            <Text style={authStyles.authTitle}>Login</Text>
            
            <View style={authStyles.inputContainer}>
              <Text style={authStyles.label}>Email</Text>
              <View style={authStyles.inputWrapper}>
                <Entypo name="mail" size={20} style={authStyles.inputIcon} />
                <TextInput
                  style={[authStyles.input, emailError ? authStyles.inputError : null]}
                  value={email}
                  onChangeText={handleEmailChange}
                  placeholder="demo@email.com"
                  placeholderTextColor={Theme.input.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              {emailError ? <Text style={authStyles.errorText}>{emailError}</Text> : null}
            </View>

            <View style={authStyles.inputContainer}>
              <Text style={authStyles.label}>Password</Text>
              <View style={authStyles.inputWrapper}>
                <Entypo name="lock" size={20} style={authStyles.inputIcon} />
                <TextInput
                  style={[authStyles.input, passwordError ? authStyles.inputError : null]}
                  value={password}
                  onChangeText={handlePasswordChange}
                  placeholder="Enter your password"
                  placeholderTextColor={Theme.input.placeholder}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>
              {passwordError ? <Text style={authStyles.errorText}>{passwordError}</Text> : null}
            </View>

            <TouchableOpacity>
              <Text style={authStyles.forgotPassword}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[authStyles.primaryButton, loading && authStyles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={authStyles.primaryButtonText}>
                {loading ? 'Signing In...' : 'Login'}
              </Text>
            </TouchableOpacity>

            <View style={authStyles.socialContainer}>
              <TouchableOpacity style={authStyles.socialButton}>
                <AntDesign name="google" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity style={authStyles.socialButton}>
                <FontAwesome name="facebook" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity style={authStyles.socialButton}>
                <AntDesign name="apple1" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={{
                backgroundColor: Colors.secondary,
                borderRadius: 25,
                paddingVertical: 12,
                marginVertical: 10,
              }}
              onPress={() => {
                setEmail('test@example.com');
                setPassword('test123');
                console.log('Test credentials set');
              }}
            >
              <Text style={{color: Colors.white, textAlign: 'center', fontSize: 14}}>
                Fill Test Credentials
              </Text>
            </TouchableOpacity>

            <View style={authStyles.linkContainer}>
              <Text style={authStyles.linkText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/signup')}>
                <Text style={authStyles.link}>Sign up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;
