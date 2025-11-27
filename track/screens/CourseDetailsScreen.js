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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';

const CourseDetailsScreen = () => {
  const router = useRouter();
  const { courseId, courseName } = useLocalSearchParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const API_BASE_URL = 'http://localhost:3000';

  useEffect(() => {
    if (courseId) {
      loadCourseDetails();
    }
  }, [courseId]);

  const loadCourseDetails = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      const response = await axios.get(
        `${API_BASE_URL}/api/courses/${courseId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCourse(response.data.course);
    } catch (error) {
      console.error('Error loading course details:', error);
      Alert.alert('Error', 'Failed to load course details');
      router.back();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCourseDetails();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const navigateToAssignment = (assignment) => {
    if (user.role === 'teacher') {
      router.push({
        pathname: '/view-submissions',
        params: { assignmentId: assignment._id }
      });
    } else {
      router.push({
        pathname: '/submit-assignment',
        params: { assignmentId: assignment._id }
      });
    }
  };

  const createAssignment = () => {
    router.push({
      pathname: '/create-assignment',
      params: { courseCode: course.code }
    });
  };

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
          <Text style={styles.headerTitle} numberOfLines={1}>
            {courseName || 'Course Details'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Loading course details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!course) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Course Not Found</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ccc" />
          <Text style={styles.errorText}>Course not found</Text>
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
        <Text style={styles.headerTitle} numberOfLines={1}>
          {course.name}
        </Text>
        {user.role === 'teacher' && (
          <TouchableOpacity 
            style={styles.addButton} 
            onPress={createAssignment}
          >
            <Ionicons name="add" size={24} color="#DC2626" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Course Info Card */}
        <View style={styles.courseInfoCard}>
          <View style={styles.courseInfoHeader}>
            <View>
              <Text style={styles.courseName}>{course.name}</Text>
              <Text style={styles.courseCode}>{course.code}</Text>
            </View>
            <View style={styles.creditsContainer}>
              <Text style={styles.creditsText}>{course.credits}</Text>
              <Text style={styles.creditsLabel}>Credits</Text>
            </View>
          </View>
          
          <Text style={styles.courseDescription}>{course.description}</Text>
          
          <View style={styles.courseStats}>
            <View style={styles.statItem}>
              <Ionicons name="people" size={18} color="#4CAF50" />
              <Text style={styles.statLabel}>Students</Text>
              <Text style={styles.statValue}>
                {course.enrolledCount || course.students?.length || 0}/{course.maxStudents}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="document-text" size={18} color="#2196F3" />
              <Text style={styles.statLabel}>Assignments</Text>
              <Text style={styles.statValue}>{course.assignmentCount || 0}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="calendar" size={18} color="#DC2626" />
              <Text style={styles.statLabel}>Semester</Text>
              <Text style={styles.statValue}>{course.semester}</Text>
            </View>
          </View>

          {course.instructor && (
            <View style={styles.instructorInfo}>
              <Ionicons name="person-circle" size={20} color="#666" />
              <Text style={styles.instructorText}>
                Instructor: {course.instructor.name || course.instructor.email}
              </Text>
            </View>
          )}
        </View>

        {/* Assignments Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Assignments</Text>
          {user.role === 'teacher' && (
            <TouchableOpacity 
              style={styles.sectionAction}
              onPress={createAssignment}
            >
              <Ionicons name="add-circle" size={20} color="#DC2626" />
              <Text style={styles.sectionActionText}>Add Assignment</Text>
            </TouchableOpacity>
          )}
        </View>

        {course.assignments && course.assignments.length > 0 ? (
          course.assignments.map((assignment) => (
            <TouchableOpacity
              key={assignment._id}
              style={styles.assignmentCard}
              onPress={() => navigateToAssignment(assignment)}
            >
              <View style={styles.assignmentHeader}>
                <View style={styles.assignmentInfo}>
                  <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                  <Text style={styles.assignmentDue}>
                    Due: {formatDate(assignment.dueDate)}
                  </Text>
                </View>
                <View style={styles.assignmentPoints}>
                  <Text style={styles.pointsText}>{assignment.points}</Text>
                  <Text style={styles.pointsLabel}>points</Text>
                </View>
              </View>
              
              {assignment.description && (
                <Text style={styles.assignmentDescription} numberOfLines={2}>
                  {assignment.description}
                </Text>
              )}

              <View style={styles.assignmentFooter}>
                <View style={styles.assignmentStatus}>
                  <Ionicons 
                    name={assignment.visibleToStudents ? "eye" : "eye-off"} 
                    size={16} 
                    color={assignment.visibleToStudents ? "#4CAF50" : "#999"} 
                  />
                  <Text style={[
                    styles.statusText,
                    { color: assignment.visibleToStudents ? "#4CAF50" : "#999" }
                  ]}>
                    {assignment.visibleToStudents ? "Published" : "Draft"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#ccc" />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No assignments yet</Text>
            <Text style={styles.emptyStateSubtext}>
              {user.role === 'teacher' 
                ? 'Create your first assignment for this course'
                : 'Your instructor hasn\'t posted any assignments yet'
              }
            </Text>
            {user.role === 'teacher' && (
              <TouchableOpacity 
                style={styles.createAssignmentButton}
                onPress={createAssignment}
              >
                <Text style={styles.createAssignmentText}>Create Assignment</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Students Section (Teacher only) */}
        {user.role === 'teacher' && course.students && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Enrolled Students</Text>
              <Text style={styles.studentCount}>
                {course.students.length} student{course.students.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {course.students.length > 0 ? (
              course.students.map((student, index) => (
                <View key={student._id || index} style={styles.studentItem}>
                  <View style={styles.studentInfo}>
                    <Ionicons name="person-circle" size={24} color="#4CAF50" />
                    <Text style={styles.studentName}>
                      {student.name || student.email}
                    </Text>
                  </View>
                  <Text style={styles.studentEmail}>{student.email}</Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No students enrolled</Text>
                <Text style={styles.emptyStateSubtext}>
                  Students can enroll in this course from their dashboard
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    padding: 8,
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  addButton: {
    padding: 8,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  courseInfoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  courseInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  courseName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  courseCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#DC2626',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  creditsContainer: {
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  creditsText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  creditsLabel: {
    fontSize: 12,
    color: '#2196F3',
    marginTop: 2,
  },
  courseDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
    marginBottom: 20,
  },
  courseStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginBottom: 15,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
  instructorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  instructorText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionActionText: {
    fontSize: 14,
    color: '#FF9800',
    fontWeight: '600',
    marginLeft: 5,
  },
  studentCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  assignmentCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  assignmentInfo: {
    flex: 1,
    marginRight: 15,
  },
  assignmentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  assignmentDue: {
    fontSize: 14,
    color: '#666',
  },
  assignmentPoints: {
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pointsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  pointsLabel: {
    fontSize: 10,
    color: '#4CAF50',
  },
  assignmentDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  assignmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assignmentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    marginLeft: 5,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 15,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  },
  createAssignmentButton: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 15,
  },
  createAssignmentText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  studentItem: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 10,
  },
  studentEmail: {
    fontSize: 12,
    color: '#666',
  },
});

export default CourseDetailsScreen;