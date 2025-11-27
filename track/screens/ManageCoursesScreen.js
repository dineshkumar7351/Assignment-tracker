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
  Modal,
  TextInput,
  RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';

const ManageCoursesScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [courseForm, setCourseForm] = useState({
    name: '',
    code: '',
    description: '',
    credits: '3',
    maxStudents: '50',
    semester: 'Fall 2025'
  });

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

      const response = await axios.get(
        `${API_BASE_URL}/api/courses`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCourses(response.data.courses || []);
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

  const openAddModal = () => {
    setEditingCourse(null);
    setCourseForm({
      name: '',
      code: '',
      description: '',
      credits: '3',
      maxStudents: '50',
      semester: 'Fall 2025'
    });
    setModalVisible(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setCourseForm({
      name: course.name,
      code: course.code,
      description: course.description,
      credits: course.credits.toString(),
      maxStudents: course.maxStudents.toString(),
      semester: course.semester
    });
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingCourse(null);
    setCourseForm({
      name: '',
      code: '',
      description: '',
      credits: '3',
      maxStudents: '50',
      semester: 'Fall 2025'
    });
  };

  const handleSubmit = async () => {
    if (!courseForm.name.trim() || !courseForm.code.trim() || !courseForm.description.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const url = editingCourse 
        ? `${API_BASE_URL}/api/courses/${editingCourse._id}`
        : `${API_BASE_URL}/api/courses`;
      
      const method = editingCourse ? 'put' : 'post';

      await axios[method](url, {
        name: courseForm.name.trim(),
        code: courseForm.code.trim(),
        description: courseForm.description.trim(),
        credits: parseInt(courseForm.credits),
        maxStudents: parseInt(courseForm.maxStudents),
        semester: courseForm.semester.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Alert.alert(
        'Success', 
        `Course ${editingCourse ? 'updated' : 'created'} successfully!`
      );
      closeModal();
      loadCourses();
    } catch (error) {
      console.error('Error saving course:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save course');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (course) => {
    Alert.alert(
      'Delete Course',
      `Are you sure you want to delete "${course.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteCourse(course._id) }
      ]
    );
  };

  const deleteCourse = async (courseId) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      await axios.delete(
        `${API_BASE_URL}/api/courses/${courseId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Course deleted successfully');
      loadCourses();
    } catch (error) {
      console.error('Error deleting course:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to delete course');
    }
  };

  const navigateToCourseDetails = (course) => {
    router.push({
      pathname: '/course-details',
      params: { courseId: course._id, courseName: course.name }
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
          <Text style={styles.headerTitle}>Manage Courses</Text>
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
        <Text style={styles.headerTitle}>Manage Courses</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#DC2626" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {courses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="school-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No courses yet</Text>
            <Text style={styles.emptyStateSubtext}>Create your first course to get started</Text>
            <TouchableOpacity style={styles.createButton} onPress={openAddModal}>
              <Text style={styles.createButtonText}>Create Course</Text>
            </TouchableOpacity>
          </View>
        ) : (
          courses.map((course) => (
            <View key={course._id} style={styles.courseCard}>
              <TouchableOpacity
                style={styles.courseContent}
                onPress={() => navigateToCourseDetails(course)}
              >
                <View style={styles.courseHeader}>
                  <Text style={styles.courseName}>{course.name}</Text>
                  <Text style={styles.courseCode}>{course.code}</Text>
                </View>
                
                <Text style={styles.courseDescription} numberOfLines={2}>
                  {course.description}
                </Text>
                
                <View style={styles.courseStats}>
                  <View style={styles.statItem}>
                    <Ionicons name="people" size={16} color="#666" />
                    <Text style={styles.statText}>
                      {course.enrolledCount}/{course.maxStudents} students
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Ionicons name="document-text" size={16} color="#666" />
                    <Text style={styles.statText}>
                      {course.assignmentCount || 0} assignments
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Ionicons name="school" size={16} color="#666" />
                    <Text style={styles.statText}>{course.credits} credits</Text>
                  </View>
                </View>

                <Text style={styles.semester}>{course.semester}</Text>
              </TouchableOpacity>

              <View style={styles.courseActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => openEditModal(course)}
                >
                  <Ionicons name="create-outline" size={20} color="#4CAF50" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDelete(course)}
                >
                  <Ionicons name="trash-outline" size={20} color="#F44336" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add/Edit Course Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingCourse ? 'Edit Course' : 'Add New Course'}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Course Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={courseForm.name}
                  onChangeText={(text) => setCourseForm(prev => ({ ...prev, name: text }))}
                  placeholder="e.g., Introduction to Computer Science"
                  editable={!submitting}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Course Code *</Text>
                <TextInput
                  style={styles.textInput}
                  value={courseForm.code}
                  onChangeText={(text) => setCourseForm(prev => ({ ...prev, code: text.toUpperCase() }))}
                  placeholder="e.g., CS101"
                  autoCapitalize="characters"
                  editable={!submitting}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description *</Text>
                <TextInput
                  style={styles.textAreaInput}
                  value={courseForm.description}
                  onChangeText={(text) => setCourseForm(prev => ({ ...prev, description: text }))}
                  placeholder="Course description and objectives..."
                  multiline={true}
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!submitting}
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                  <Text style={styles.inputLabel}>Credits</Text>
                  <TextInput
                    style={styles.textInput}
                    value={courseForm.credits}
                    onChangeText={(text) => setCourseForm(prev => ({ ...prev, credits: text }))}
                    placeholder="3"
                    keyboardType="numeric"
                    editable={!submitting}
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                  <Text style={styles.inputLabel}>Max Students</Text>
                  <TextInput
                    style={styles.textInput}
                    value={courseForm.maxStudents}
                    onChangeText={(text) => setCourseForm(prev => ({ ...prev, maxStudents: text }))}
                    placeholder="50"
                    keyboardType="numeric"
                    editable={!submitting}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Semester</Text>
                <TextInput
                  style={styles.textInput}
                  value={courseForm.semester}
                  onChangeText={(text) => setCourseForm(prev => ({ ...prev, semester: text }))}
                  placeholder="Fall 2025"
                  editable={!submitting}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={closeModal}
                disabled={submitting}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingCourse ? 'Update' : 'Create'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 20,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
  },
  createButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  courseCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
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
  courseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  courseCode: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#DC2626',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  courseDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 15,
  },
  courseStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  semester: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  courseActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fafafa',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    maxHeight: 400,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textAreaInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    minHeight: 100,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  modalActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 5,
    minHeight: 48,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  saveButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default ManageCoursesScreen;