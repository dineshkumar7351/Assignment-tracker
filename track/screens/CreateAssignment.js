import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Picker } from '@react-native-picker/picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CreateAssignment = () => {
  const router = useRouter();
  const [assignment, setAssignment] = useState({
    title: '',
    description: '',
    course: '',
    dueDate: '',
    points: '',
    type: 'assignment',
    allowLateSubmissions: true,
    visibleToStudents: true
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Configure axios base URL - Use localhost for local development
  const API_BASE_URL = 'http://localhost:3000';

  const handleInputChange = (field, value) => {
    setAssignment(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!assignment.title.trim()) {
      newErrors.title = 'Assignment title is required';
    }
    
    if (!assignment.description.trim()) {
      newErrors.description = 'Assignment description is required';
    }
    
    if (!assignment.course.trim()) {
      newErrors.course = 'Course selection is required';
    }
    
    if (!assignment.dueDate.trim()) {
      newErrors.dueDate = 'Due date is required';
    } else {
      // Validate date format and ensure it's in the future
      const dateRegex = /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}$/;
      if (!dateRegex.test(assignment.dueDate)) {
        newErrors.dueDate = 'Date must be in format YYYY-MM-DD HH:MM';
      } else {
        const dueDateObj = new Date(assignment.dueDate);
        if (isNaN(dueDateObj.getTime())) {
          newErrors.dueDate = 'Invalid date format';
        } else if (dueDateObj <= new Date()) {
          newErrors.dueDate = 'Due date must be in the future';
        }
      }
    }
    
    if (!assignment.points.trim()) {
      newErrors.points = 'Points value is required';
    } else if (isNaN(assignment.points) || parseFloat(assignment.points) <= 0) {
      newErrors.points = 'Points must be a positive number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateAssignment = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors before submitting');
      return;
    }

    setLoading(true);

    try {
      // Get the auth token from AsyncStorage
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      // Prepare the assignment data
      const assignmentData = {
        title: assignment.title.trim(),
        description: assignment.description.trim(),
        course: assignment.course,
        dueDate: new Date(assignment.dueDate).toISOString(), // Convert to ISO format
        points: parseFloat(assignment.points),
        type: assignment.type,
        allowLateSubmissions: assignment.allowLateSubmissions,
        visibleToStudents: assignment.visibleToStudents
      };

      // Make API call to create assignment
      const response = await axios.post(
        `${API_BASE_URL}/api/assignments`,
        assignmentData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // 10 second timeout
        }
      );

      if (response.data.success) {
        Alert.alert(
          'Success',
          'Assignment created successfully!',
          [
            {
              text: 'OK',
              onPress: () => router.back()
            }
          ]
        );
      } else {
        throw new Error(response.data.message || 'Failed to create assignment');
      }

    } catch (error) {
      console.error('Create assignment error:', error);
      
      let errorMessage = 'Failed to create assignment. Please try again.';
      
      if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const serverMessage = error.response.data.message || error.response.data.error;
        
        if (status === 403) {
          errorMessage = 'Access denied. Only teachers can create assignments.';
        } else if (status === 401) {
          errorMessage = 'Authentication failed. Please login again.';
          // Redirect to login
          setTimeout(() => router.replace('/'), 2000);
        } else if (status === 400) {
          errorMessage = serverMessage || 'Invalid data provided. Please check your inputs.';
        } else if (status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        } else if (serverMessage) {
          errorMessage = serverMessage;
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection and ensure the server is running.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    console.log('Cancel button pressed'); // Debug log
    
    try {
      console.log('Attempting navigation back'); // Debug log
      // Always navigate back to teacher dashboard
      router.replace('/teacher-dashboard');
    } catch (error) {
      console.error('Navigation error:', error);
      // Alternative navigation approach
      router.push('/teacher-dashboard');
    }
  };

  const handleCancelWithConfirmation = () => {
    // Check if form has any data
    const hasData = assignment.title || assignment.description || assignment.course || assignment.dueDate || assignment.points;
    
    if (hasData) {
      Alert.alert(
        'Cancel',
        'Are you sure you want to cancel? All changes will be lost.',
        [
          { text: 'No', style: 'cancel' },
          { text: 'Yes', onPress: handleCancel }
        ]
      );
    } else {
      // No data entered, go back directly
      handleCancel();
    }
  };

  const toggleSetting = (settingName) => {
    setAssignment(prev => ({
      ...prev,
      [settingName]: !prev[settingName]
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleCancelWithConfirmation} disabled={loading}>
          <Text style={[styles.backButtonText, loading && styles.disabledText]}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Assignment</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content}>
        {/* Assignment Title */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Assignment Title *</Text>
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            value={assignment.title}
            onChangeText={(text) => handleInputChange('title', text)}
            placeholder="Enter assignment title"
            placeholderTextColor="#999"
          />
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
        </View>

        {/* Course Selection */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Course *</Text>
          <View style={[styles.pickerContainer, errors.course && styles.inputError]}>
            <Picker
              selectedValue={assignment.course}
              style={styles.picker}
              onValueChange={(value) => handleInputChange('course', value)}
            >
              <Picker.Item label="Select a course" value="" />
              <Picker.Item label="Mathematics 101" value="math101" />
              <Picker.Item label="Physics 201" value="physics201" />
              <Picker.Item label="Chemistry 301" value="chemistry301" />
              <Picker.Item label="Biology 401" value="biology401" />
              <Picker.Item label="Computer Science 501" value="cs501" />
            </Picker>
          </View>
          {errors.course && <Text style={styles.errorText}>{errors.course}</Text>}
        </View>

        {/* Assignment Type */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Assignment Type</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={assignment.type}
              style={styles.picker}
              onValueChange={(value) => handleInputChange('type', value)}
            >
              <Picker.Item label="Assignment" value="assignment" />
              <Picker.Item label="Quiz" value="quiz" />
              <Picker.Item label="Exam" value="exam" />
              <Picker.Item label="Project" value="project" />
              <Picker.Item label="Lab Report" value="lab" />
            </Picker>
          </View>
        </View>

        {/* Description */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.textArea, errors.description && styles.inputError]}
            value={assignment.description}
            onChangeText={(text) => handleInputChange('description', text)}
            placeholder="Enter assignment description and instructions"
            placeholderTextColor="#999"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
        </View>

        {/* Due Date */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Due Date *</Text>
          <TextInput
            style={[styles.input, errors.dueDate && styles.inputError]}
            value={assignment.dueDate}
            onChangeText={(text) => handleInputChange('dueDate', text)}
            placeholder="YYYY-MM-DD HH:MM"
            placeholderTextColor="#999"
          />
          {errors.dueDate && <Text style={styles.errorText}>{errors.dueDate}</Text>}
          <Text style={styles.helpText}>Format: YYYY-MM-DD HH:MM (e.g., 2024-09-15 23:59)</Text>
        </View>

        {/* Points */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Points *</Text>
          <TextInput
            style={[styles.input, errors.points && styles.inputError]}
            value={assignment.points}
            onChangeText={(text) => handleInputChange('points', text)}
            placeholder="Enter points value"
            placeholderTextColor="#999"
            keyboardType="numeric"
          />
          {errors.points && <Text style={styles.errorText}>{errors.points}</Text>}
        </View>

        {/* Additional Settings */}
        <View style={styles.settingsCard}>
          <Text style={styles.sectionTitle}>Additional Settings</Text>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Allow Late Submissions</Text>
            <TouchableOpacity 
              style={[
                styles.toggleButton, 
                assignment.allowLateSubmissions ? styles.toggleActive : styles.toggleInactive
              ]}
              onPress={() => toggleSetting('allowLateSubmissions')}
              disabled={loading}
            >
              <Text style={[
                styles.toggleText,
                assignment.allowLateSubmissions ? styles.toggleTextActive : styles.toggleTextInactive
              ]}>
                {assignment.allowLateSubmissions ? 'Yes' : 'No'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Visible to Students</Text>
            <TouchableOpacity 
              style={[
                styles.toggleButton, 
                assignment.visibleToStudents ? styles.toggleActive : styles.toggleInactive
              ]}
              onPress={() => toggleSetting('visibleToStudents')}
              disabled={loading}
            >
              <Text style={[
                styles.toggleText,
                assignment.visibleToStudents ? styles.toggleTextActive : styles.toggleTextInactive
              ]}>
                {assignment.visibleToStudents ? 'Yes' : 'No'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Buttons */}
        <View style={styles.bottomButtons}>
          <TouchableOpacity 
            style={[styles.cancelButton, loading && styles.disabledButton]} 
            onPress={handleCancelWithConfirmation}
            disabled={loading}
          >
            <Text style={[styles.cancelButtonText, loading && styles.disabledText]}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.createButton, loading && styles.disabledButton]} 
            onPress={handleCreateAssignment}
            disabled={loading}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="white" />
                <Text style={styles.loadingText}>Creating...</Text>
              </View>
            ) : (
              <Text style={styles.createButtonText}>Create Assignment</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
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
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backButtonText: {
    fontSize: 16,
    color: '#1E40AF',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E40AF',
  },
  headerSpacer: {
    width: 80, // Same width as the removed save button to maintain center alignment
  },
  saveButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  disabledText: {
    color: '#999',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: 'white',
    color: '#333',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  textArea: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: 'white',
    color: '#333',
    minHeight: 120,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  pickerContainer: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 12,
    backgroundColor: 'white',
    overflow: 'hidden',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  picker: {
    height: 50,
    color: '#333',
  },
  inputError: {
    borderColor: '#1E40AF',
    backgroundColor: '#E3F2FD',
  },
  errorText: {
    color: '#1E40AF',
    fontSize: 14,
    marginTop: 5,
    marginLeft: 5,
  },
  helpText: {
    color: '#666',
    fontSize: 14,
    marginTop: 5,
    marginLeft: 5,
    fontStyle: 'italic',
  },
  settingsCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 15,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  toggleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: '#4CAF50',
  },
  toggleInactive: {
    backgroundColor: '#1E40AF',
  },
  toggleText: {
    fontWeight: '600',
    fontSize: 14,
  },
  toggleTextActive: {
    color: 'white',
  },
  toggleTextInactive: {
    color: 'white',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    marginLeft: 8,
    fontWeight: 'bold',
  },
  bottomButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 40,
  },
  cancelButton: {
    flex: 1,
    marginRight: 10,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3B82F6',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#1E40AF',
    fontWeight: '600',
  },
  createButton: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 16,
    backgroundColor: '#1E40AF',
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  createButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default CreateAssignment;
