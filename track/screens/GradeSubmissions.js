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
  TextInput,
  Modal
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GradeSubmissions = () => {
  const router = useRouter();
  const { assignmentId } = useLocalSearchParams();
  
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeModalVisible, setGradeModalVisible] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    points: '',
    comments: ''
  });

  const API_BASE_URL = 'http://10.1.15.1:3000';

  useEffect(() => {
    loadSubmissions();
    loadStats();
  }, [assignmentId]);

  const loadSubmissions = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      // Load assignment details
      const assignmentResponse = await axios.get(
        `${API_BASE_URL}/api/assignments/${assignmentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAssignment(assignmentResponse.data.assignment);

      // Load submissions
      const submissionsResponse = await axios.get(
        `${API_BASE_URL}/api/submissions/assignment/${assignmentId}/all`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubmissions(submissionsResponse.data.submissions);

    } catch (error) {
      console.error('Error loading submissions:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to load submissions');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await axios.get(
        `${API_BASE_URL}/api/grading/assignment/${assignmentId}/stats`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const openGradeModal = (submission) => {
    setSelectedSubmission(submission);
    setGradeForm({
      points: submission.grade?.originalPoints?.toString() || '',
      comments: submission.feedback?.comments || ''
    });
    setGradeModalVisible(true);
  };

  const closeGradeModal = () => {
    setGradeModalVisible(false);
    setSelectedSubmission(null);
    setGradeForm({ points: '', comments: '' });
  };

  const submitGrade = async () => {
    if (!gradeForm.points.trim()) {
      Alert.alert('Validation Error', 'Please enter points');
      return;
    }

    const points = parseFloat(gradeForm.points);
    if (isNaN(points) || points < 0 || points > assignment.points) {
      Alert.alert('Validation Error', `Points must be between 0 and ${assignment.points}`);
      return;
    }

    setGrading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const endpoint = selectedSubmission.status === 'graded' 
        ? `${API_BASE_URL}/api/grading/${selectedSubmission._id}`
        : `${API_BASE_URL}/api/grading/${selectedSubmission._id}`;
      
      const method = selectedSubmission.status === 'graded' ? 'put' : 'post';

      const response = await axios[method](
        endpoint,
        {
          points: points,
          comments: gradeForm.comments
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Update local state
      setSubmissions(prev => prev.map(sub => 
        sub._id === selectedSubmission._id 
          ? { ...sub, ...response.data.submission }
          : sub
      ));

      closeGradeModal();
      loadStats(); // Refresh stats
      Alert.alert('Success', 'Grade saved successfully');

    } catch (error) {
      console.error('Error grading submission:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to grade submission');
    } finally {
      setGrading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted': return '#DC2626';
      case 'graded': return '#4CAF50';
      case 'draft': return '#666';
      default: return '#666';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'submitted': return 'Needs Grading';
      case 'graded': return 'Graded';
      case 'draft': return 'Draft';
      default: return 'No Submission';
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#DC2626" style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{assignment?.title}</Text>
          <Text style={styles.course}>Grade Submissions</Text>
        </View>

        {/* Statistics */}
        {stats && (
          <View style={styles.statsCard}>
            <Text style={styles.sectionTitle}>Grading Statistics</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.totalGraded}</Text>
                <Text style={styles.statLabel}>Graded</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.averagePercentage.toFixed(1)}%</Text>
                <Text style={styles.statLabel}>Avg Score</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.highestScore}</Text>
                <Text style={styles.statLabel}>Highest</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.lowestScore}</Text>
                <Text style={styles.statLabel}>Lowest</Text>
              </View>
            </View>
            
            {Object.keys(stats.gradeDistribution).length > 0 && (
              <View style={styles.gradeDistribution}>
                <Text style={styles.distributionTitle}>Grade Distribution</Text>
                <View style={styles.distributionGrid}>
                  {Object.entries(stats.gradeDistribution).map(([grade, count]) => (
                    <View key={grade} style={styles.distributionItem}>
                      <Text style={styles.distributionGrade}>{grade}</Text>
                      <Text style={styles.distributionCount}>{count}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {/* Submissions List */}
        <View style={styles.submissionsCard}>
          <Text style={styles.sectionTitle}>Submissions ({submissions.length})</Text>
          
          {submissions.length > 0 ? (
            submissions.map((submission, index) => (
              <View key={index} style={styles.submissionItem}>
                <View style={styles.submissionHeader}>
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentEmail}>{submission.student?.email}</Text>
                    <Text style={[styles.statusText, { color: getStatusColor(submission.status) }]}>
                      {getStatusText(submission.status)}
                    </Text>
                    {submission.isLate && (
                      <Text style={styles.lateText}>Late ({submission.latePenalty}% penalty)</Text>
                    )}
                  </View>
                  
                  <View style={styles.submissionActions}>
                    {submission.grade && (
                      <View style={styles.gradeDisplay}>
                        <Text style={styles.gradeText}>
                          {submission.grade.points}/{assignment.points}
                        </Text>
                        <Text style={styles.gradePercentage}>
                          {submission.grade.percentage}%
                        </Text>
                      </View>
                    )}
                    
                    {submission.status === 'submitted' || submission.status === 'graded' ? (
                      <TouchableOpacity
                        style={styles.gradeButton}
                        onPress={() => openGradeModal(submission)}
                      >
                        <Text style={styles.gradeButtonText}>
                          {submission.status === 'graded' ? 'Edit Grade' : 'Grade'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.noSubmissionText}>No submission</Text>
                    )}
                  </View>
                </View>

                {/* Submission Details */}
                {(submission.textSubmission || submission.files?.length > 0) && (
                  <View style={styles.submissionDetails}>
                    {submission.submittedAt && (
                      <Text style={styles.submittedDate}>
                        Submitted: {new Date(submission.submittedAt).toLocaleString()}
                      </Text>
                    )}
                    
                    {submission.textSubmission && (
                      <View style={styles.textSubmission}>
                        <Text style={styles.detailLabel}>Text Submission:</Text>
                        <Text style={styles.textContent} numberOfLines={3}>
                          {submission.textSubmission}
                        </Text>
                      </View>
                    )}
                    
                    {submission.files && submission.files.length > 0 && (
                      <View style={styles.filesSection}>
                        <Text style={styles.detailLabel}>Attached Files ({submission.files.length}):</Text>
                        {submission.files.slice(0, 2).map((file, fileIndex) => (
                          <View key={fileIndex} style={styles.fileItem}>
                            <Text style={styles.fileName}>{file.originalName}</Text>
                            <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                          </View>
                        ))}
                        {submission.files.length > 2 && (
                          <Text style={styles.moreFiles}>
                            +{submission.files.length - 2} more files
                          </Text>
                        )}
                      </View>
                    )}

                    {submission.feedback?.comments && (
                      <View style={styles.feedbackSection}>
                        <Text style={styles.detailLabel}>Feedback:</Text>
                        <Text style={styles.feedbackText}>{submission.feedback.comments}</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No submissions yet</Text>
              <Text style={styles.emptyStateSubtext}>Students haven't submitted any work</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Grading Modal */}
      <Modal
        visible={gradeModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeGradeModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeGradeModal}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Grade Submission</Text>
            <TouchableOpacity onPress={submitGrade} disabled={grading}>
              <Text style={[styles.modalSaveText, grading && styles.disabledText]}>
                {grading ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedSubmission && (
              <>
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Student</Text>
                  <Text style={styles.modalStudentEmail}>{selectedSubmission.student?.email}</Text>
                  {selectedSubmission.submittedAt && (
                    <Text style={styles.modalSubmittedDate}>
                      Submitted: {new Date(selectedSubmission.submittedAt).toLocaleString()}
                    </Text>
                  )}
                  {selectedSubmission.isLate && (
                    <Text style={styles.modalLateText}>
                      ⚠️ Late submission (Penalty: {selectedSubmission.latePenalty}%)
                    </Text>
                  )}
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Grade</Text>
                  <View style={styles.gradeInputContainer}>
                    <TextInput
                      style={styles.gradeInput}
                      value={gradeForm.points}
                      onChangeText={(text) => setGradeForm(prev => ({ ...prev, points: text }))}
                      placeholder="Points"
                      keyboardType="numeric"
                    />
                    <Text style={styles.gradeInputSuffix}>/ {assignment?.points}</Text>
                  </View>
                  
                  {gradeForm.points && !isNaN(parseFloat(gradeForm.points)) && (
                    <Text style={styles.gradePreview}>
                      Percentage: {Math.round((parseFloat(gradeForm.points) / assignment.points) * 100)}%
                    </Text>
                  )}
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Feedback Comments</Text>
                  <TextInput
                    style={styles.commentsInput}
                    value={gradeForm.comments}
                    onChangeText={(text) => setGradeForm(prev => ({ ...prev, comments: text }))}
                    placeholder="Enter feedback for the student..."
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                  />
                </View>

                {/* Submission Preview */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Submission Preview</Text>
                  
                  {selectedSubmission.textSubmission && (
                    <View style={styles.modalTextSubmission}>
                      <Text style={styles.modalLabel}>Text Submission:</Text>
                      <Text style={styles.modalTextContent}>
                        {selectedSubmission.textSubmission}
                      </Text>
                    </View>
                  )}
                  
                  {selectedSubmission.files && selectedSubmission.files.length > 0 && (
                    <View style={styles.modalFilesSection}>
                      <Text style={styles.modalLabel}>Files:</Text>
                      {selectedSubmission.files.map((file, index) => (
                        <View key={index} style={styles.modalFileItem}>
                          <Text style={styles.modalFileName}>{file.originalName}</Text>
                          <Text style={styles.modalFileSize}>{formatFileSize(file.size)}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 20,
  },
  backButton: {
    marginBottom: 10,
  },
  backButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  course: {
    fontSize: 16,
    color: '#666',
  },
  statsCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#DC2626',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  gradeDistribution: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 15,
  },
  distributionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  distributionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  distributionItem: {
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 10,
  },
  distributionGrade: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  distributionCount: {
    fontSize: 12,
    color: '#666',
  },
  submissionsCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  submissionItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
  studentEmail: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  lateText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  submissionActions: {
    alignItems: 'flex-end',
  },
  gradeDisplay: {
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  gradeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  gradePercentage: {
    fontSize: 12,
    color: '#666',
  },
  gradeButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  gradeButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  noSubmissionText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  submissionDetails: {
    paddingLeft: 15,
    borderLeftWidth: 3,
    borderLeftColor: '#e0e0e0',
  },
  submittedDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
  },
  textSubmission: {
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  textContent: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
  },
  filesSection: {
    marginBottom: 15,
  },
  fileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  fileName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
  },
  moreFiles: {
    fontSize: 12,
    color: '#DC2626',
    fontStyle: 'italic',
    marginTop: 4,
  },
  feedbackSection: {
    marginTop: 10,
  },
  feedbackText: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f0f8ff',
    padding: 10,
    borderRadius: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#999',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalCancelText: {
    color: '#666',
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalSaveText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledText: {
    color: '#ccc',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  modalStudentEmail: {
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  modalSubmittedDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  modalLateText: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: '600',
  },
  gradeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  gradeInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 80,
    textAlign: 'center',
  },
  gradeInputSuffix: {
    fontSize: 18,
    color: '#666',
    marginLeft: 10,
  },
  gradePreview: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: '600',
  },
  commentsInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  modalTextSubmission: {
    marginBottom: 15,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  modalTextContent: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    lineHeight: 20,
  },
  modalFilesSection: {
    marginBottom: 15,
  },
  modalFileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  modalFileName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  modalFileSize: {
    fontSize: 12,
    color: '#666',
  },
});

export default GradeSubmissions;
