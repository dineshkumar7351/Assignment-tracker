import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';

const StudentCoursesScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolling, setEnrolling] = useState({});
  const [activeTab, setActiveTab] = useState('enrolled'); // 'enrolled' or 'available'

  const API_BASE_URL = 'http://localhost:3000';

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      // Load enrolled courses
      const enrolledResponse = await axios.get(
        `${API_BASE_URL}/api/courses`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Load available courses
      const availableResponse = await axios.get(
        `${API_BASE_URL}/api/courses/available`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setEnrolledCourses(enrolledResponse.data.courses || []);
      setAvailableCourses(availableResponse.data.courses || []);
    } catch (error) {
      console.error('Error loading courses:', error);
      Alert.alert('Error', 'Failed to load courses');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCourses();
  };

  const handleEnroll = async (courseId) => {
    setEnrolling(prev => ({ ...prev, [courseId]: true }));
    try {
      const token = await AsyncStorage.getItem('token');
      
      await axios.post(
        `${API_BASE_URL}/api/courses/${courseId}/enroll`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Successfully enrolled in course!');
      loadCourses(); // Refresh course lists
    } catch (error) {
      console.error('Error enrolling in course:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to enroll in course');
    } finally {
      setEnrolling(prev => ({ ...prev, [courseId]: false }));
    }
  };

  const handleUnenroll = (course) => {
    Alert.alert(
      'Unenroll from Course',
      `Are you sure you want to unenroll from "${course.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Unenroll', style: 'destructive', onPress: () => unenrollFromCourse(course._id) }
      ]
    );
  };

  const unenrollFromCourse = async (courseId) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      await axios.delete(
        `${API_BASE_URL}/api/courses/${courseId}/unenroll`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Successfully unenrolled from course');
      loadCourses(); // Refresh course lists
    } catch (error) {
      console.error('Error unenrolling from course:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to unenroll from course');
    }
  };

  const navigateToCourseDetails = (course) => {
    router.push({
      pathname: '/course-details',
      params: { courseId: course._id, courseName: course.name }
    });
  };

  const renderCourseCard = (course, isEnrolled = false) => (
    <View key={course._id} style={styles.courseCard}>
      <TouchableOpacity
        style={styles.courseContent}
        onPress={() => isEnrolled && navigateToCourseDetails(course)}
        disabled={!isEnrolled}
      >
        <View style={styles.courseHeader}>
          <View style={styles.courseInfo}>
            <Text style={styles.courseName}>{course.name}</Text>
            <Text style={styles.courseCode}>{course.code}</Text>
          </View>
          <View style={styles.creditsContainer}>
            <Text style={styles.creditsText}>{course.credits}</Text>
            <Text style={styles.creditsLabel}>Credits</Text>
          </View>
        </View>
        
        <Text style={styles.courseDescription} numberOfLines={2}>
          {course.description}
        </Text>
        
        <View style={styles.courseStats}>
          <View style={styles.statItem}>
            <Ionicons name="person" size={16} color="#666" />
            <Text style={styles.statText}>
              {course.instructor?.name || course.instructor?.email || 'Unknown'}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="people" size={16} color="#666" />
            <Text style={styles.statText}>
              {course.enrolledCount || course.students?.length || 0}/{course.maxStudents}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="document-text" size={16} color="#666" />
            <Text style={styles.statText}>
              {course.assignmentCount || 0} assignments
            </Text>
          </View>
        </View>

        <Text style={styles.semester}>{course.semester}</Text>
      </TouchableOpacity>

      <View style={styles.courseActions}>
        {isEnrolled ? (
          <>
            <TouchableOpacity
              style={[styles.actionButton, styles.viewButton]}
              onPress={() => navigateToCourseDetails(course)}
            >
              <Ionicons name="eye" size={16} color="#4CAF50" />
              <Text style={styles.viewButtonText}>View Details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.unenrollButton]}
              onPress={() => handleUnenroll(course)}
            >
              <Ionicons name="exit-outline" size={16} color="#F44336" />
              <Text style={styles.unenrollButtonText}>Unenroll</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, styles.enrollButton]}
            onPress={() => handleEnroll(course._id)}
            disabled={enrolling[course._id]}
          >
            {enrolling[course._id] ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="add-circle" size={16} color="white" />
                <Text style={styles.enrollButtonText}>Enroll</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Courses</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Loading courses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Courses</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={styles.tabWrapper}
          onPress={() => setActiveTab('enrolled')}
        >
          {activeTab === 'enrolled' ? (
            <LinearGradient colors={["#DC2626","#B91C1C"]} style={styles.activeTabGradient}>
              <Text style={[styles.tabTextActive]}>Enrolled ({enrolledCourses.length})</Text>
            </LinearGradient>
          ) : (
            <View style={styles.tab}>
              <Text style={styles.tabText}>Enrolled ({enrolledCourses.length})</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabWrapper}
          onPress={() => setActiveTab('available')}
        >
          {activeTab === 'available' ? (
            <LinearGradient colors={["#DC2626","#B91C1C"]} style={styles.activeTabGradient}>
              <Text style={[styles.tabTextActive]}>Available ({availableCourses.length})</Text>
            </LinearGradient>
          ) : (
            <View style={styles.tab}>
              <Text style={styles.tabText}>Available ({availableCourses.length})</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'enrolled' ? (
          // Enrolled Courses Tab
          enrolledCourses.length === 0 ? (
            <View style={styles.emptyStateCentered}>
              <Ionicons name="school-outline" size={96} color="#ddd" />
              <Text style={styles.emptyStateText}>No enrolled courses</Text>
              <Text style={styles.emptyStateSubtext}>
                Browse available courses to get started with your learning
              </Text>
              <TouchableOpacity 
                onPress={() => setActiveTab('available')}
                activeOpacity={0.9}
              >
                <LinearGradient colors={["#DC2626","#B91C1C"]} style={styles.browseButtonGradient}>
                  <Text style={styles.browseButtonText}>Browse Courses</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            enrolledCourses.map((course) => renderCourseCard(course, true))
          )
        ) : (
          // Available Courses Tab
          availableCourses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No available courses</Text>
              <Text style={styles.emptyStateSubtext}>
                All available courses are either full or you're already enrolled
              </Text>
            </View>
          ) : (
            availableCourses.map((course) => renderCourseCard(course, false))
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e6e6',
  },
  backButton: {
    padding: 8,
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 6,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  tabWrapper: {
    flex: 1,
    marginHorizontal: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTabGradient: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#6B7280',
  },
  courseCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  courseContent: {
    padding: 20,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  courseInfo: {
    flex: 1,
    marginRight: 15,
  },
  courseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  courseCode: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  creditsContainer: {
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  creditsText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4F46E5',
  },
  creditsLabel: {
    fontSize: 10,
    color: '#4F46E5',
    marginTop: 1,
  },
  courseDescription: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 12,
  },
  courseStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 6,
    flex: 1,
  },
  semester: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  courseActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FAFAFA',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewButton: {
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
  },
  viewButtonText: {
    color: '#10B981',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  unenrollButton: {},
  unenrollButtonText: {
    color: '#EF4444',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  enrollButton: {
    backgroundColor: '#10B981',
  },
  enrollButtonText: {
    color: 'white',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyStateCentered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    marginTop: 40,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    color: '#0F172A',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  browseButton: {
    // kept for compatibility
  },
  browseButtonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: 'center',
  },
  browseButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default StudentCoursesScreen;