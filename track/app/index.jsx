import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";

export default function Index() {
  const { isAuthenticated, loading, user, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log('🔄 Index - Auth state changed:');
    console.log('   📊 loading:', loading);
    console.log('   🔐 isAuthenticated:', isAuthenticated);
    console.log('   👤 user:', user);
    console.log('   🔑 has token:', !!token);
    
    if (!loading && isAuthenticated && user) {
      console.log('🚀 Navigating to dashboard for role:', user.role);
      try {
        // Navigate to appropriate dashboard based on user role
        if (user.role === 'student') {
          console.log('📚 Redirecting to student dashboard');
          router.replace('/student-dashboard');
        } else if (user.role === 'teacher') {
          console.log('🍎 Redirecting to teacher dashboard');
          router.replace('/teacher-dashboard');
        } else {
          console.error('❌ Unknown user role:', user.role);
        }
      } catch (navigationError) {
        console.error('❌ Navigation error:', navigationError);
      }
    } else if (!loading && !isAuthenticated) {
      console.log('🔓 User not authenticated - showing login screen');
    }
  }, [isAuthenticated, loading, user, token, router]);

  if (loading) {
    console.log('⏳ Showing loading screen');
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF9800" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Show login screen if not authenticated
  console.log('🔑 Showing login screen');
  return <LoginScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
});
