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
  Platform
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../constants/Colors';

const SubmitAssignment = () => {
  const router = useRouter();
  const { assignmentId } = useLocalSearchParams();
  const { user } = useAuth();
  
  const [assignment, setAssignment] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [textSubmission, setTextSubmission] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [useBase64Storage, setUseBase64Storage] = useState(true); // Toggle for base64 vs traditional storage

  const API_BASE_URL = 'http://localhost:3000';

  useEffect(() => {
    loadAssignmentAndSubmission();
  }, [assignmentId]);

  const loadAssignmentAndSubmission = async () => {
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

      // Try to load existing submission
      try {
        const submissionResponse = await axios.get(
          `${API_BASE_URL}/api/submissions/${assignmentId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const existingSubmission = submissionResponse.data.submission;
        setSubmission(existingSubmission);
        setTextSubmission(existingSubmission.textSubmission || '');
        // Note: Files are already uploaded, we'll show them in the UI
      } catch (submissionError) {
        // No existing submission, that's fine
        console.log('No existing submission found');
      }

    } catch (error) {
      console.error('Error loading assignment:', error);
      Alert.alert('Error', 'Failed to load assignment details');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const pickFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/gif'
        ],
        multiple: true,
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets) {
        const newFiles = result.assets.filter(file => {
          // Check file size (10MB limit)
          if (file.size > 10 * 1024 * 1024) {
            Alert.alert('File Too Large', `${file.name} is too large. Maximum size is 10MB.`);
            return false;
          }
          return true;
        });

        // Check total file count
        if (selectedFiles.length + newFiles.length > 5) {
          Alert.alert('Too Many Files', 'Maximum 5 files allowed per submission.');
          return;
        }

        setSelectedFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) {
      console.error('Error picking files:', error);
      Alert.alert('Error', 'Failed to pick files');
    }
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Convert file to base64
  const convertFileToBase64 = async (file) => {
    try {
      // For React Native, we need to read the file from the URI
      const response = await fetch(file.uri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result.split(',')[1]; // Remove data:mime;base64, prefix
          resolve({
            name: file.name,
            type: file.mimeType,
            data: base64
          });
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error converting file to base64:', error);
      throw error;
    }
  };

  // Save draft with base64 encoding
  const saveDraftBase64 = async () => {
    if (!textSubmission.trim() && selectedFiles.length === 0) {
      Alert.alert('Empty Submission', 'Please add some content before saving');
      return;
    }

    setSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('token');

      // Convert files to base64
      const base64Files = [];
      for (const file of selectedFiles) {
        try {
          const base64File = await convertFileToBase64(file);
          base64Files.push(base64File);
        } catch (error) {
          console.error(`Error converting ${file.name} to base64:`, error);
          Alert.alert('Error', `Failed to process file: ${file.name}`);
          return;
        }
      }

      const requestData = {
        textSubmission,
        files: base64Files
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/submissions-base64/${assignmentId}/base64`,
        requestData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        }
      );

      setSubmission(response.data.submission);
      setSelectedFiles([]); // Clear selected files as they're now uploaded
      Alert.alert('Success', 'Draft saved successfully with base64 encoding');

    } catch (error) {
      console.error('Error saving base64 draft:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save draft');
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const saveDraft = async () => {
    if (!textSubmission.trim() && selectedFiles.length === 0) {
      Alert.alert('Empty Submission', 'Please add some content before saving');
      return;
    }

    setSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const formData = new FormData();

      // Add text submission
      formData.append('textSubmission', textSubmission);

      // Add files
      selectedFiles.forEach((file, index) => {
        formData.append('files', {
          uri: file.uri,
          type: file.mimeType,
          name: file.name,
        });
      });

      const response = await axios.post(
        `${API_BASE_URL}/api/submissions/${assignmentId}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            const progress = (progressEvent.loaded / progressEvent.total) * 100;
            setUploadProgress(Math.round(progress));
          }
        }
      );

      setSubmission(response.data.submission);
      setSelectedFiles([]); // Clear selected files as they're now uploaded
      Alert.alert('Success', 'Draft saved successfully');

    } catch (error) {
      console.error('Error saving draft:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save draft');
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const submitAssignment = async () => {
    console.log('Submit button clicked!');
    
    // Check if there's any content to submit
    const hasTextContent = textSubmission.trim().length > 0;
    const hasFiles = selectedFiles.length > 0;
    const hasExistingSubmission = submission && (submission.textSubmission || submission.files?.length > 0);

    console.log('Content check:', { hasTextContent, hasFiles, hasExistingSubmission });

    if (!hasTextContent && !hasFiles && !hasExistingSubmission) {
      Alert.alert('Empty Submission', 'Please add some content before submitting');
      return;
    }

    // Check if assignment is already submitted
    if (submission && submission.status === 'submitted') {
      Alert.alert('Already Submitted', 'This assignment has already been submitted');
      return;
    }

    if (submission && submission.status === 'graded') {
      Alert.alert('Already Graded', 'This assignment has been graded and cannot be modified');
      return;
    }

    console.log('Showing confirmation dialog...');
    Alert.alert(
      'Submit Assignment',
      'Are you sure you want to submit? You cannot modify after submission.',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => console.log('Cancelled') },
        { text: 'Submit', onPress: () => {
          console.log('User confirmed submission');
          confirmSubmit();
        }}
      ]
    );
  };

  const confirmSubmit = async () => {
    console.log('confirmSubmit called!');
    setSubmitting(true);
    
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('Token retrieved:', !!token);

      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      // Step 1: Save as draft first if needed (using base64)
      if (!submission || selectedFiles.length > 0 || (textSubmission !== (submission?.textSubmission || ''))) {
        console.log('Saving draft with base64 before submission...');
        
        try {
          await saveDraftBase64();
          console.log('Base64 draft saved successfully');
        } catch (draftError) {
          console.error('Error saving base64 draft:', draftError);
          throw new Error('Failed to save draft: ' + (draftError.response?.data?.message || draftError.message));
        }
      }

      // Step 2: Submit the assignment
      console.log('Now submitting assignment with ID:', assignmentId);
      const submitResponse = await axios.post(
        `${API_BASE_URL}/api/submissions/${assignmentId}/submit`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log('Submission successful! Response:', submitResponse.data);

      // Update local state to reflect submission
      setSubmission(submitResponse.data.submission);

      Alert.alert('Success', 'Assignment submitted successfully with base64 file storage!', [
        { text: 'OK', onPress: () => router.back() }
      ]);

    } catch (error) {
      console.error('Error submitting assignment:', error);
      console.error('Error response:', error.response?.data);
      
      let errorMessage = 'Failed to submit assignment';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Submission Error', errorMessage);
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft': return Colors.primary;
      case 'submitted': return '#4CAF50';
      case 'graded': return '#2196F3';
      default: return '#666';
    }
  };

  const isLate = assignment && new Date() > new Date(assignment.dueDate);
  
  // Fixed canSubmit logic: allow submission if there's no submission yet OR if status is draft
  const canSubmit = !submission || (submission.status !== 'submitted' && submission.status !== 'graded');

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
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
          <Text style={styles.course}>{assignment?.course}</Text>
        </View>

        {/* Assignment Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Due Date:</Text>
            <Text style={[styles.infoValue, isLate && styles.lateText]}>
              {new Date(assignment?.dueDate).toLocaleDateString()} at{' '}
              {new Date(assignment?.dueDate).toLocaleTimeString()}
              {isLate && ' (Late)'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Points:</Text>
            <Text style={styles.infoValue}>{assignment?.points}</Text>
          </View>
          {submission && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status:</Text>
              <Text style={[styles.statusText, { color: getStatusColor(submission.status) }]}>
                {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
              </Text>
            </View>
          )}
          
          {/* DEBUG INFO (Remove in production) */}
          {__DEV__ && (
            <View style={styles.debugInfo}>
              <Text style={styles.debugText}>
                🔧 Debug: canSubmit={canSubmit.toString()}, hasSubmission={!!submission}, 
                status={submission?.status || 'none'}
              </Text>
            </View>
          )}
          {!isLate && assignment?.dueDate && (
            <View style={styles.timeRemainingRow}>
              <Text style={styles.timeRemainingText}>
                ⏰ {(() => {
                  const now = new Date();
                  const due = new Date(assignment.dueDate);
                  const diff = due - now;
                  
                  if (diff <= 0) return 'Past due';
                  
                  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                  
                  if (days > 0) return `${days} day${days > 1 ? 's' : ''} remaining`;
                  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} remaining`;
                  return 'Due soon';
                })()}
              </Text>
            </View>
          )}
        </View>

        {/* Assignment Description */}
        <View style={styles.descriptionCard}>
          <Text style={styles.sectionTitle}>Assignment Description</Text>
          <Text style={styles.description}>{assignment?.description}</Text>
        </View>

        {/* Submission Section */}
        {canSubmit && (
          <View style={styles.submissionCard}>
            <Text style={styles.sectionTitle}>Your Submission</Text>

            {/* Text Submission */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Text Submission</Text>
              <TextInput
                style={styles.textArea}
                value={textSubmission}
                onChangeText={setTextSubmission}
                placeholder="Enter your submission text here..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={8}
                textAlignVertical="top"
                editable={canSubmit}
              />
            </View>

            {/* Storage Type Toggle */}
            <View style={styles.toggleContainer}>
              <Text style={styles.toggleLabel}>File Storage Method:</Text>
              <TouchableOpacity
                style={[styles.toggleButton, useBase64Storage && styles.toggleButtonActive]}
                onPress={() => setUseBase64Storage(!useBase64Storage)}
              >
                <Text style={[styles.toggleButtonText, useBase64Storage && styles.toggleButtonTextActive]}>
                  {useBase64Storage ? '📦 Base64 (Database)' : '📁 File System'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.toggleHint}>
                {useBase64Storage 
                  ? 'Files stored as base64 in database (recommended for PDFs)' 
                  : 'Files stored in file system (traditional method)'}
              </Text>
            </View>

            {/* File Upload */}
            <View style={styles.fileSection}>
              <Text style={styles.label}>File Attachments</Text>
              
              {/* Existing uploaded files */}
              {submission?.files && submission.files.length > 0 && (
                <View style={styles.uploadedFiles}>
                  <Text style={styles.uploadedFilesTitle}>Uploaded Files:</Text>
                  {submission.files.map((file, index) => (
                    <View key={index} style={styles.fileItem}>
                      <Text style={styles.fileName}>{file.originalName}</Text>
                      <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Selected files for upload */}
              {selectedFiles.length > 0 && (
                <View style={styles.selectedFiles}>
                  <Text style={styles.selectedFilesTitle}>Selected for Upload:</Text>
                  {selectedFiles.map((file, index) => (
                    <View key={index} style={styles.fileItem}>
                      <View style={styles.fileInfo}>
                        <Text style={styles.fileName}>{file.name}</Text>
                        <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.removeFileButton}
                        onPress={() => removeFile(index)}
                      >
                        <Text style={styles.removeFileText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity style={styles.addFileButton} onPress={pickFiles}>
                <Text style={styles.addFileText}>+ Add Files</Text>
              </TouchableOpacity>

              <Text style={styles.fileHint}>
                Supported: PDF, DOC, DOCX, TXT, JPG, PNG, GIF (Max 10MB each, 5 files total)
              </Text>
            </View>

            {/* Upload Progress */}
            {submitting && uploadProgress > 0 && (
              <View style={styles.progressContainer}>
                <Text style={styles.progressText}>Uploading... {uploadProgress}%</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
                </View>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.button, styles.draftButton]}
                onPress={() => useBase64Storage ? saveDraftBase64() : saveDraft()}
                disabled={submitting}
              >
                <Text style={styles.draftButtonText}>
                  {submitting ? 'Saving...' : `Save Draft (${useBase64Storage ? 'Base64' : 'FS'})`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.submitButton, (!canSubmit || submitting) && styles.disabledButton]}
                onPress={submitAssignment}
                disabled={!canSubmit || submitting}
              >
                <Text style={[styles.submitButtonText, (!canSubmit || submitting) && styles.disabledButtonText]}>
                  {submitting ? 'Submitting...' : 'Submit Assignment'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* DEBUG: Direct Submit Button (Remove this in production) */}
            {__DEV__ && (
              <TouchableOpacity
                style={[styles.button, styles.debugButton]}
                onPress={async () => {
                  console.log('DEBUG: Direct submit clicked');
                  try {
                    const token = await AsyncStorage.getItem('token');
                    const response = await axios.post(
                      `${API_BASE_URL}/api/submissions/${assignmentId}/submit`,
                      {},
                      { headers: { Authorization: `Bearer ${token}` } }
                    );
                    console.log('DEBUG: Direct submit successful:', response.data);
                    Alert.alert('Debug Success', 'Direct submit worked!');
                  } catch (error) {
                    console.error('DEBUG: Direct submit failed:', error.response?.data);
                    Alert.alert('Debug Error', error.response?.data?.message || error.message);
                  }
                }}
              >
                <Text style={styles.debugButtonText}>
                  Submit
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Submitted Assignment View */}
        {!canSubmit && submission && (
          <View style={styles.submittedCard}>
            <Text style={styles.sectionTitle}>Your Submission</Text>
            <Text style={styles.submittedStatus}>
              Status: {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
            </Text>
            
            {submission.submittedAt && (
              <Text style={styles.submittedDate}>
                Submitted: {new Date(submission.submittedAt).toLocaleString()}
              </Text>
            )}

            {submission.isLate && (
              <Text style={styles.lateWarning}>
                ⚠️ Late submission (Penalty: {submission.latePenalty}%)
              </Text>
            )}

            {submission.textSubmission && (
              <View style={styles.submittedText}>
                <Text style={styles.label}>Text Submission:</Text>
                <Text style={styles.submittedContent}>{submission.textSubmission}</Text>
              </View>
            )}

            {submission.files && submission.files.length > 0 && (
              <View style={styles.submittedFiles}>
                <Text style={styles.label}>Attached Files:</Text>
                {submission.files.map((file, index) => (
                  <View key={index} style={styles.fileItem}>
                    <Text style={styles.fileName}>{file.originalName}</Text>
                    <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                  </View>
                ))}
              </View>
            )}

            {submission.grade && (
              <View style={styles.gradeSection}>
                <Text style={styles.sectionTitle}>Grade & Feedback</Text>
                <Text style={styles.gradeText}>
                  Grade: {submission.grade.points}/{assignment?.points} ({submission.grade.percentage}%)
                </Text>
                {submission.feedback?.comments && (
                  <View style={styles.feedbackSection}>
                    <Text style={styles.label}>Teacher Feedback:</Text>
                    <Text style={styles.feedbackText}>{submission.feedback.comments}</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    color: Colors.primary,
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
  infoCard: {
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
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  infoValue: {
    fontSize: 16,
    color: '#666',
  },
  lateText: {
    color: Colors.error,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  timeRemainingRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  timeRemainingText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    textAlign: 'center',
  },
  descriptionCard: {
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
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  submissionCard: {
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
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    minHeight: 120,
    backgroundColor: '#fafafa',
  },
  fileSection: {
    marginBottom: 20,
  },
  uploadedFiles: {
    marginBottom: 15,
  },
  uploadedFilesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 10,
  },
  selectedFiles: {
    marginBottom: 15,
  },
  selectedFilesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 10,
  },
  fileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  removeFileButton: {
    padding: 5,
  },
  removeFileText: {
    color: Colors.error,
    fontSize: 16,
    fontWeight: 'bold',
  },
  addFileButton: {
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 10,
  },
  addFileText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  fileHint: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  draftButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  draftButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: Colors.primary,
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButtonText: {
    color: '#888888',
  },
  debugButton: {
    backgroundColor: Colors.primaryDark,
    marginTop: 10,
  },
  debugButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  // Storage method toggle styles
  toggleContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  toggleDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
    lineHeight: 20,
  },
  toggleButtonContainer: {
    flexDirection: 'row',
    backgroundColor: '#e9ecef',
    borderRadius: 6,
    overflow: 'hidden',
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: Colors.primary,
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  debugInfo: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    marginTop: 10,
    borderRadius: 5,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
  },
  submittedCard: {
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
  submittedStatus: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 10,
  },
  submittedDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  lateWarning: {
    fontSize: 14,
    color: Colors.error,
    fontWeight: '600',
    marginBottom: 15,
  },
  submittedText: {
    marginBottom: 20,
  },
  submittedContent: {
    fontSize: 16,
    color: '#333',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    lineHeight: 24,
  },
  submittedFiles: {
    marginBottom: 20,
  },
  gradeSection: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 20,
  },
  gradeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 15,
  },
  feedbackSection: {
    marginTop: 10,
  },
  feedbackText: {
    fontSize: 16,
    color: '#333',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    lineHeight: 24,
  },
});

export default SubmitAssignment;
