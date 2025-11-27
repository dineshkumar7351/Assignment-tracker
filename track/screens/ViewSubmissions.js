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
  Linking,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';

const ViewSubmissions = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [gradeModalVisible, setGradeModalVisible] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeForm, setGradeForm] = useState({
    points: '',
    comments: ''
  });
  const [grading, setGrading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);

  const API_BASE_URL = 'http://localhost:3000';

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      const response = await axios.get(
        `${API_BASE_URL}/api/assignments`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setAssignments(response.data.assignments || []);
    } catch (error) {
      console.error('Error loading assignments:', error);
      Alert.alert('Error', 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissions = async (assignmentId) => {
    setSubmissionsLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      const response = await axios.get(
        `${API_BASE_URL}/api/submissions/assignment/${assignmentId}/all`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSubmissions(response.data.submissions || []);
    } catch (error) {
      console.error('Error loading submissions:', error);
      Alert.alert('Error', 'Failed to load submissions for this assignment');
      setSubmissions([]);
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const handleAssignmentSelect = (assignment) => {
    setSelectedAssignment(assignment);
    loadSubmissions(assignment._id);
  };

  const openGradeModal = (submission) => {
    setSelectedSubmission(submission);
    setGradeForm({
      points: submission.grade?.points?.toString() || '',
      comments: submission.feedback?.comments || ''
    });
    setGradeModalVisible(true);
  };

  const closeGradeModal = () => {
    setGradeModalVisible(false);
    setSelectedSubmission(null);
    setGradeForm({ points: '', comments: '' });
  };

  const handleGradeSubmit = async () => {
    if (!selectedSubmission || !gradeForm.points) {
      Alert.alert('Error', 'Please enter points for this submission');
      return;
    }

    const points = parseInt(gradeForm.points);
    if (isNaN(points) || points < 0 || points > selectedAssignment.points) {
      Alert.alert('Error', `Points must be between 0 and ${selectedAssignment.points}`);
      return;
    }

    setGrading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      const response = await axios.post(
        `${API_BASE_URL}/api/grading/${selectedSubmission._id}`,
        {
          points: points,
          comments: gradeForm.comments
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        Alert.alert('Success', 'Grade submitted successfully!');
        closeGradeModal();
        loadSubmissions(selectedAssignment._id); // Refresh submissions
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit grade');
      }
    } catch (error) {
      console.error('Error grading submission:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit grade');
    } finally {
      setGrading(false);
    }
  };

  const downloadFile = async (file, submissionId, fileIndex) => {
    try {
      setFileLoading(true);
      const token = await AsyncStorage.getItem('token');
      
      // Make API request to get file data
      const response = await axios.get(
        `${API_BASE_URL}/api/submissions/file/${submissionId}/${fileIndex}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          responseType: 'json' // We expect JSON response with base64 data
        }
      );

      if (response.data.success) {
        // Handle base64 file download
        if (response.data.storageType === 'base64' && response.data.data) {
          // Create a data URL for download
          const dataUrl = `data:${file.mimetype};base64,${response.data.data}`;
          
          // For React Native, we'll try to open the file
          await Linking.openURL(dataUrl);
        } else {
          // Fallback for filesystem storage
          const fileUrl = `${API_BASE_URL}/api/submissions/file/${submissionId}/${fileIndex}?token=${encodeURIComponent(token)}`;
          await Linking.openURL(fileUrl);
        }
        
        Alert.alert('Success', 'File download initiated');
      } else {
        Alert.alert('Error', response.data.message || 'Failed to download file');
      }
    } catch (error) {
      console.error('Error downloading file:', error);
      Alert.alert('Error', 'Failed to download file');
    } finally {
      setFileLoading(false);
    }
  };

  const getStatusColor = (submission) => {
    if (submission.grade) return '#4CAF50'; // Graded
    if (submission.submittedAt) return '#1E40AF'; // Submitted, not graded
    return '#666'; // Draft
  };

  const getStatusText = (submission) => {
    if (submission.grade) return 'Graded';
    if (submission.submittedAt) return 'Submitted';
    return 'Draft';
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#1E40AF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>View Submissions</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E40AF" />
          <Text style={styles.loadingText}>Loading assignments...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!selectedAssignment) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#1E40AF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>View Submissions</Text>
        </View>
        <ScrollView style={styles.content}>
          <Text style={styles.sectionTitle}>Select an Assignment</Text>
          {assignments.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No assignments found</Text>
              <Text style={styles.emptyStateSubtext}>Create an assignment first</Text>
            </View>
          ) : (
            assignments.map((assignment) => (
              <TouchableOpacity
                key={assignment._id}
                style={styles.assignmentCard}
                onPress={() => handleAssignmentSelect(assignment)}
              >
                <View style={styles.assignmentHeader}>
                  <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                  <View style={styles.assignmentBadge}>
                    <Text style={styles.badgeText}>{assignment.points} pts</Text>
                  </View>
                </View>
                <Text style={styles.assignmentCourse}>{assignment.course}</Text>
                <Text style={styles.assignmentDue}>
                  Due: {new Date(assignment.dueDate).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setSelectedAssignment(null)}
        >
          <Ionicons name="arrow-back" size={24} color="#1E40AF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {selectedAssignment.title}
        </Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.assignmentInfo}>
          <Text style={styles.assignmentTitle}>{selectedAssignment.title}</Text>
          <Text style={styles.assignmentDetails}>
            {selectedAssignment.course} • {selectedAssignment.points} points
          </Text>
          <Text style={styles.assignmentDue}>
            Due: {new Date(selectedAssignment.dueDate).toLocaleString()}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Submissions ({submissions.length})
        </Text>

        {submissionsLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1E40AF" />
            <Text style={styles.loadingText}>Loading submissions...</Text>
          </View>
        ) : submissions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="folder-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No submissions yet</Text>
            <Text style={styles.emptyStateSubtext}>Students haven't submitted their work</Text>
          </View>
        ) : (
          submissions.map((submission) => (
            <View key={submission._id} style={styles.submissionCard}>
              <View style={styles.submissionHeader}>
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>
                    {submission.student?.email || 'Unknown Student'}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(submission) }]}>
                    <Text style={styles.statusText}>{getStatusText(submission)}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.gradeButton}
                  onPress={() => openGradeModal(submission)}
                >
                  <Ionicons name="create-outline" size={20} color="#1E40AF" />
                  <Text style={styles.gradeButtonText}>Grade</Text>
                </TouchableOpacity>
              </View>

              {submission.submittedAt && (
                <Text style={styles.submissionTime}>
                  Submitted: {new Date(submission.submittedAt).toLocaleString()}
                </Text>
              )}

              {submission.grade && (
                <View style={styles.gradeInfo}>
                  <Text style={styles.gradeText}>
                    Grade: {submission.grade.points}/{selectedAssignment.points} 
                    ({submission.grade.percentage}%)
                  </Text>
                  {submission.feedback?.comments && (
                    <Text style={styles.feedbackText}>
                      Comments: {submission.feedback.comments}
                    </Text>
                  )}
                </View>
              )}

              {submission.textSubmission && (
                <View style={styles.textSubmission}>
                  <Text style={styles.textSubmissionLabel}>Text Submission:</Text>
                  <Text style={styles.textSubmissionContent}>
                    {submission.textSubmission}
                  </Text>
                </View>
              )}

              {submission.files && submission.files.length > 0 && (
                <View style={styles.filesSection}>
                  <Text style={styles.filesLabel}>Attached Files:</Text>
                  {submission.files.map((file, index) => (
                    <View key={index} style={styles.fileItem}>
                      <View style={styles.fileInfo}>
                        <Ionicons 
                          name={file.mimetype === 'application/pdf' ? "document-text" : "document-outline"} 
                          size={20} 
                          color={file.mimetype === 'application/pdf' ? "#1E40AF" : "#3B82F6"} 
                        />
                        <View style={styles.fileDetails}>
                          <Text style={styles.fileName}>{file.originalName}</Text>
                          <Text style={styles.fileSize}>
                            {(file.size / 1024 / 1024).toFixed(1)} MB • {file.mimetype.split('/')[1].toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.fileActions}>
                        <TouchableOpacity
                          style={styles.downloadButton}
                          onPress={() => downloadFile(file, submission._id, index)}
                          disabled={fileLoading}
                        >
                          <Ionicons name="download" size={16} color="#4CAF50" />
                          <Text style={styles.downloadText}>Download</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Grade Modal */}
      <Modal
        visible={gradeModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={closeGradeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Grade Submission</Text>
              <TouchableOpacity onPress={closeGradeModal}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.studentNameModal}>
              Student: {selectedSubmission?.student?.email || 'Unknown'}
            </Text>

            <View style={styles.gradeForm}>
              <Text style={styles.formLabel}>
                Points (0 - {selectedAssignment?.points}):
              </Text>
              <TextInput
                style={styles.gradeInput}
                value={gradeForm.points}
                onChangeText={(text) => setGradeForm(prev => ({ ...prev, points: text }))}
                placeholder="Enter points"
                keyboardType="numeric"
                editable={!grading}
              />

              <Text style={styles.formLabel}>Comments (optional):</Text>
              <TextInput
                style={styles.commentsInput}
                value={gradeForm.comments}
                onChangeText={(text) => setGradeForm(prev => ({ ...prev, comments: text }))}
                placeholder="Enter feedback comments"
                multiline={true}
                numberOfLines={4}
                editable={!grading}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={closeGradeModal}
                  disabled={grading}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={handleGradeSubmit}
                  disabled={grading}
                >
                  {grading ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text style={styles.submitButtonText}>Submit Grade</Text>
                  )}
                </TouchableOpacity>
              </View>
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
    backgroundColor: '#E3F2FD',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 3,
    borderBottomColor: '#3B82F6',
    shadowColor: '#1E40AF',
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
    color: '#1E40AF',
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 15,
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
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 15,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
  },
  assignmentCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  assignmentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  assignmentBadge: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  assignmentCourse: {
    fontSize: 16,
    color: '#1E40AF',
    marginBottom: 5,
    fontWeight: '600',
  },
  assignmentDue: {
    fontSize: 14,
    color: '#666',
  },
  assignmentInfo: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  assignmentDetails: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  submissionCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  submissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  gradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E40AF',
  },
  gradeButtonText: {
    color: '#1E40AF',
    marginLeft: 5,
    fontWeight: '600',
  },
  submissionTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  gradeInfo: {
    backgroundColor: '#E8F5E8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  gradeText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  feedbackText: {
    fontSize: 14,
    color: '#333',
  },
  textSubmission: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  textSubmissionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  textSubmissionContent: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  filesSection: {
    marginTop: 10,
  },
  filesLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  fileItem: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginBottom: 10,
  },
  fileDetails: {
    marginLeft: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
  },
  fileActions: {
    flexDirection: 'row',
    gap: 10,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  downloadText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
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
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E40AF',
  },
  studentNameModal: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  gradeForm: {
    marginBottom: 10,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 8,
  },
  gradeInput: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: 'white',
  },
  commentsInput: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    textAlignVertical: 'top',
    minHeight: 100,
    marginBottom: 20,
    backgroundColor: 'white',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  cancelButtonText: {
    color: '#1E40AF',
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#1E40AF',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default ViewSubmissions;