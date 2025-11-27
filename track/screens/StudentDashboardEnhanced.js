import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const StudentDashboard = () => {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('home');
  const [isEditing, setIsEditing] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({
    email: user?.email || '',
    role: user?.role || '',
    id: user?.id || '',
  });

  const API_BASE_URL = 'http://localhost:3000';

  // Sync editedProfile with user data changes
  useEffect(() => {
    if (user) {
      setEditedProfile({
        email: user.email || '',
        role: user.role || '',
        id: user.id || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'home') {
      loadDashboardData();
    } else if (activeTab === 'actions') {
      loadAssignments();
    }
  }, [activeTab]);

  // Refresh data when screen comes into focus (e.g., returning from assignment submission)
  useFocusEffect(
    React.useCallback(() => {
      if (activeTab === 'actions') {
        loadAssignments();
      } else if (activeTab === 'home') {
        loadDashboardData();
      }
    }, [activeTab])
  );

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      console.log('🔄 Loading student dashboard data...');
      
      // Load recent assignments and submissions
      const [assignmentsRes, submissionsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/assignments`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/api/submissions/student`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      const teacherAssignments = assignmentsRes.data.assignments || [];
      const studentSubmissions = submissionsRes.data.submissions || [];
      
      setAssignments(teacherAssignments);
      setSubmissions(studentSubmissions);
      
      console.log('✅ Dashboard data loaded:');
      console.log(`   📚 ${teacherAssignments.length} assignments available`);
      console.log(`   📝 ${studentSubmissions.length} submissions found`);
      
    } catch (error) {
      console.error('❌ Error loading dashboard data:', error);
      
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || 'Unknown error';
        
        if (status === 401) {
          Alert.alert('Authentication Error', 'Please login again');
          router.replace('/');
        } else {
          Alert.alert('Error', `Failed to load dashboard data: ${message}`);
        }
      } else if (error.request) {
        Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
      } else {
        Alert.alert('Error', 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again');
        router.replace('/');
        return;
      }

      console.log('🔄 Loading assignments for student...');
      const response = await axios.get(`${API_BASE_URL}/api/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('✅ Assignments loaded:', response.data);
      const teacherAssignments = response.data.assignments || [];
      setAssignments(teacherAssignments);
      
      // Log assignment details for debugging
      if (teacherAssignments.length > 0) {
        console.log(`📚 Found ${teacherAssignments.length} teacher-created assignments:`);
        teacherAssignments.forEach((assignment, index) => {
          console.log(`   ${index + 1}. ${assignment.title} (${assignment.course}) - Due: ${assignment.dueDate}`);
        });
      } else {
        console.log('📭 No assignments found');
      }
      
    } catch (error) {
      console.error('❌ Error loading assignments:', error);
      
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || 'Unknown error';
        
        if (status === 401) {
          Alert.alert('Authentication Error', 'Please login again');
          router.replace('/');
        } else if (status === 403) {
          Alert.alert('Access Denied', 'You do not have permission to view assignments');
        } else {
          Alert.alert('Error', `Failed to load assignments: ${message}`);
        }
      } else if (error.request) {
        Alert.alert('Network Error', 'Unable to connect to server. Please check your connection and ensure the backend is running.');
      } else {
        Alert.alert('Error', 'Failed to load assignments');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'home') {
      await loadDashboardData();
    } else if (activeTab === 'actions') {
      await loadAssignments();
    }
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const handleEditToggle = async () => {
    if (isEditing) {
      // Save profile changes
      console.log('Saving profile changes:', editedProfile);
      
      try {
        const result = await updateProfile({
          email: editedProfile.email
        });

        if (result.success) {
          Alert.alert('Success', 'Profile updated successfully');
          setIsEditing(false);
        } else {
          Alert.alert('Error', result.message);
        }
      } catch (error) {
        console.error('Error saving profile:', error);
        Alert.alert('Error', 'Failed to update profile');
      }
    } else {
      // Enter edit mode
      setIsEditing(true);
    }
  };

  const handleInputChange = (field, value) => {
    setEditedProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const navigateToSubmission = (assignmentId) => {
    router.push(`/submit-assignment?assignmentId=${assignmentId}`);
  };

  const getSubmissionStatus = (assignmentId) => {
    const submission = submissions.find(s => s.assignment?._id === assignmentId);
    return submission?.status || 'not_started';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted': return '#4CAF50';
      case 'graded': return '#2196F3';
  case 'draft': return '#1E40AF';
      default: return '#666';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'submitted': return 'Submitted';
      case 'graded': return 'Graded';
      case 'draft': return 'Draft';
      default: return 'Not Started';
    }
  };

  const getUpcomingDeadlines = () => {
    const now = new Date();
    return assignments
      .filter(assignment => new Date(assignment.dueDate) > now)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 3);
  };

  const getRecentGrades = () => {
    return submissions
      .filter(submission => submission.status === 'graded' && submission.grade)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 3);
  };

  // Home Page Content
  const renderHomePage = () => (
    <ScrollView 
      style={styles.pageContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Welcome Student</Text>
        <Text style={styles.subtitle}>Hello, {user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, styles.statNumberMuted]}>{assignments.length}</Text>
          <Text style={styles.statLabel}>Total Assignments</Text>
        </View>

        <LinearGradient colors={["#1E40AF", "#3B82F6"]} style={styles.statCardHighlighted}>
          <Text style={[styles.statNumber, styles.statNumberHighlighted]}>
            {submissions.filter(s => s.status === 'submitted' || s.status === 'graded').length}
          </Text>
          <Text style={[styles.statLabel, styles.statLabelHighlighted]}>Submitted</Text>
        </LinearGradient>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, styles.statNumberMuted]}>
            {submissions.filter(s => s.status === 'graded').length}
          </Text>
          <Text style={styles.statLabel}>Graded</Text>
        </View>
      </View>

      <View style={styles.upcomingDeadlines}>
        <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#1E40AF" />
        ) : getUpcomingDeadlines().length > 0 ? (
          getUpcomingDeadlines().map((assignment, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.deadlineItem}
              onPress={() => navigateToSubmission(assignment._id)}
            >
              <View style={styles.deadlineInfo}>
                <Text style={styles.deadlineTitle}>{assignment.title}</Text>
                <Text style={styles.deadlineSubtitle}>{assignment.course}</Text>
                <Text style={[styles.statusBadge, { color: getStatusColor(getSubmissionStatus(assignment._id)) }]}>
                  {getStatusText(getSubmissionStatus(assignment._id))}
                </Text>
              </View>
              <View style={styles.deadlineDate}>
                <Text style={styles.dateText}>
                  {new Date(assignment.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
                <Text style={styles.timeText}>
                  {new Date(assignment.dueDate).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.noDataText}>No upcoming deadlines</Text>
        )}
      </View>

      <View style={styles.recentGrades}>
        <Text style={styles.sectionTitle}>Recent Grades</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#1E40AF" />
        ) : getRecentGrades().length > 0 ? (
          getRecentGrades().map((submission, index) => (
            <View key={index} style={styles.gradeItem}>
              <View style={styles.gradeInfo}>
                <Text style={styles.gradeAssignment}>{submission.assignment?.title}</Text>
                <Text style={styles.gradeCourse}>{submission.assignment?.course}</Text>
              </View>
              <View style={styles.gradeScoreContainer}>
                <Text style={styles.gradeScore}>
                  {submission.grade.points}/{submission.assignment?.points}
                </Text>
                <Text style={styles.gradePercentage}>
                  {submission.grade.percentage}%
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.noDataText}>No grades available</Text>
        )}
      </View>
    </ScrollView>
  );

  // Actions Page Content (Assignments List)
  const renderActionsPage = () => (
    <ScrollView 
      style={styles.pageContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>My Assignments</Text>
        <Text style={styles.subtitle}>View and submit your assignments</Text>
        <TouchableOpacity 
          style={styles.refreshButton} 
          onPress={loadAssignments}
          disabled={loading}
        >
          <Text style={styles.refreshButtonText}>
            {loading ? '⟳' : '↻'} Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E40AF" />
          <Text style={styles.loadingText}>Loading assignments...</Text>
        </View>
      ) : assignments.length > 0 ? (
        <View style={styles.assignmentsList}>
          <Text style={styles.assignmentsHeader}>
            {assignments.length} Assignment{assignments.length !== 1 ? 's' : ''} Available
          </Text>
          {assignments.map((assignment, index) => {
            const status = getSubmissionStatus(assignment._id);
            const isOverdue = new Date() > new Date(assignment.dueDate) && status !== 'submitted' && status !== 'graded';
            const dueDate = new Date(assignment.dueDate);
            const isNearDue = !isOverdue && (dueDate - new Date()) < (24 * 60 * 60 * 1000); // Within 24 hours
            const submission = submissions.find(s => s.assignment?._id === assignment._id);
            
            return (
              <TouchableOpacity
                key={assignment._id || index}
                style={[
                  styles.assignmentCard, 
                  isOverdue && styles.overdueCard,
                  isNearDue && styles.nearDueCard,
                  status === 'graded' && styles.gradedCard
                ]}
                onPress={() => navigateToSubmission(assignment._id)}
              >
                <View style={styles.assignmentHeader}>
                  <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                  <View style={styles.assignmentBadges}>
                    {status === 'graded' && <Text style={styles.gradedBadge}>Graded</Text>}
                    {status === 'submitted' && status !== 'graded' && <Text style={styles.submittedBadge}>Submitted</Text>}
                    {status === 'draft' && <Text style={styles.draftBadge}>Draft</Text>}
                    {status === 'not_started' && isOverdue && <Text style={styles.overdueBadge}>Overdue</Text>}
                    {status === 'not_started' && isNearDue && !isOverdue && <Text style={styles.urgentBadge}>Due Soon</Text>}
                    {status === 'not_started' && !isNearDue && !isOverdue && <Text style={styles.pendingBadge}>Pending</Text>}
                    <Text style={styles.typeBadge}>{assignment.type}</Text>
                  </View>
                </View>
                
                <View style={styles.assignmentCourseContainer}>
                  <Ionicons name="book-outline" size={16} color="#666" />
                  <Text style={styles.assignmentCourse}> {assignment.course}</Text>
                </View>
                <Text style={styles.assignmentDescription} numberOfLines={2}>
                  {assignment.description}
                </Text>
                
                <View style={styles.assignmentMeta}>
                  <View style={styles.metaRow}>
                    <Ionicons name="calendar-outline" size={14} color="#666" />
                    <Text style={styles.metaText}>
                       Due: {dueDate.toLocaleDateString()} at {dueDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <View style={styles.metaIconText}>
                      <Ionicons name="target-outline" size={14} color="#666" />
                      <Text style={styles.metaText}> Points: {assignment.points}</Text>
                    </View>
                    <View style={styles.metaIconText}>
                      <Ionicons name="time-outline" size={14} color="#666" />
                      <Text style={styles.metaText}>
                         Late: {assignment.allowLateSubmissions ? 'Allowed' : 'Not Allowed'}
                      </Text>
                    </View>
                  </View>
                  {submission && submission.grade && (
                    <View style={styles.metaRow}>
                      <View style={styles.metaIconText}>
                        <Ionicons name="bar-chart-outline" size={14} color="#4CAF50" />
                        <Text style={styles.gradeText}>
                           Grade: {submission.grade.points}/{assignment.points} ({submission.grade.percentage}%)
                        </Text>
                      </View>
                    </View>
                  )}
                  {submission && submission.submittedAt && (
                    <View style={styles.metaRow}>
                      <View style={styles.metaIconText}>
                        <Ionicons name="checkmark-circle-outline" size={14} color="#4CAF50" />
                        <Text style={styles.metaText}>
                           Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.assignmentFooter}>
                  <View style={styles.assignmentActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.primaryButton]}
                      onPress={() => navigateToSubmission(assignment._id)}
                    >
                      <View style={styles.buttonContent}>
                        {status === 'graded' ? (
                          <>
                            <Ionicons name="eye-outline" size={16} color="white" />
                            <Text style={styles.actionButtonText}> View Result</Text>
                          </>
                        ) : status === 'submitted' ? (
                          <>
                            <Ionicons name="eye-outline" size={16} color="white" />
                            <Text style={styles.actionButtonText}> View Submission</Text>
                          </>
                        ) : status === 'draft' ? (
                          <>
                            <Ionicons name="create-outline" size={16} color="white" />
                            <Text style={styles.actionButtonText}> Continue</Text>
                          </>
                        ) : (
                          <>
                            <Ionicons name="document-text-outline" size={16} color="white" />
                            <Text style={styles.actionButtonText}> Submit</Text>
                          </>
                        )}
                      </View>
                    </TouchableOpacity>
                  </View>
                  {isOverdue && status !== 'submitted' && status !== 'graded' && (
                    <Text style={styles.overdueText}>⚠️ OVERDUE</Text>
                  )}
                  {isNearDue && status !== 'submitted' && status !== 'graded' && (
                    <Text style={styles.urgentText}>⏰ DUE SOON</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="book-outline" size={64} color="#ccc" />
          <Text style={styles.emptyStateText}>No assignments available</Text>
          <Text style={styles.emptyStateSubtext}>Your teacher hasn't created any assignments yet. Check back later!</Text>
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={loadAssignments}
          >
            <Text style={styles.refreshButtonText}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  // Profile Page Content
  const renderProfilePage = () => (
    <ScrollView style={styles.pageContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Student Profile</Text>
        <Text style={styles.subtitle}>Manage your account information</Text>
      </View>

      {/* Enhanced Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.email?.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.avatarBadge}>
              <Text style={styles.badgeText}>S</Text>
            </View>
          </View>
          <View style={styles.profileHeaderInfo}>
            <Text style={styles.profileName}>
              {user?.email?.split('@')[0] || 'Student'}
            </Text>
            <Text style={styles.profileRole}>Student Account</Text>
          </View>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.profileInfo}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email:</Text>
            {isEditing ? (
              <TextInput
                style={styles.editInput}
                value={editedProfile.email}
                onChangeText={(text) => handleInputChange('email', text)}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            ) : (
              <Text style={styles.infoValue}>{user?.email}</Text>
            )}
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role:</Text>
            <Text style={[styles.infoValue, styles.roleStudent]}>
              {user?.role?.toUpperCase()}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID:</Text>
            <Text style={styles.infoValue}>{user?.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Student Since:</Text>
            <Text style={styles.infoValue}>January 2024</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Current GPA:</Text>
            <View style={styles.gpaContainer}>
              <Text style={styles.gpaValue}>3.8</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Enrolled Courses:</Text>
            <View style={styles.coursesContainer}>
              <Text style={styles.coursesValue}>5</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status:</Text>
            <View style={styles.statusContainer}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Active</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Enhanced Profile Actions */}
      <View style={styles.profileActions}>
        <TouchableOpacity 
          style={[styles.profileButton, styles.editButton]} 
          onPress={handleEditToggle}
        >
          <View style={styles.buttonContent}>
            <Ionicons 
              name={isEditing ? "save-outline" : "create-outline"} 
              size={20} 
              color="white" 
              style={styles.buttonIcon} 
            />
            <Text style={[styles.profileButtonText, styles.editButtonText]}>
              {isEditing ? 'Save Changes' : 'Edit Profile'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Render current page based on active tab
  const renderCurrentPage = () => {
    switch (activeTab) {
      case 'home':
        return renderHomePage();
      case 'actions':
        return renderActionsPage();
      case 'profile':
        return renderProfilePage();
      default:
        return renderHomePage();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header with Logout */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Student Dashboard</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="white" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.content}>
        {renderCurrentPage()}
      </View>
      
      {/* Mobile Navigation Bar */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'home' && styles.navItemActive]}
          onPress={() => setActiveTab('home')}
        >
          <Ionicons name="home-outline" size={24} color={activeTab === 'home' ? '#1E40AF' : '#666'} />
          <Text style={[styles.navLabel, activeTab === 'home' && styles.navLabelActive]}>Home</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'courses' && styles.navItemActive]}
          onPress={() => router.push('/student-courses')}
        >
          <Ionicons name="school-outline" size={24} color={activeTab === 'courses' ? '#1E40AF' : '#666'} />
          <Text style={[styles.navLabel, activeTab === 'courses' && styles.navLabelActive]}>Courses</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'actions' && styles.navItemActive]}
          onPress={() => setActiveTab('actions')}
        >
          <Ionicons name="book-outline" size={24} color={activeTab === 'actions' ? '#1E40AF' : '#666'} />
          <Text style={[styles.navLabel, activeTab === 'actions' && styles.navLabelActive]}>Assignments</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'reports' && styles.navItemActive]}
          onPress={() => router.push('/reports')}
        >
          <Ionicons name="bar-chart-outline" size={24} color={activeTab === 'reports' ? '#1E40AF' : '#666'} />
          <Text style={[styles.navLabel, activeTab === 'reports' && styles.navLabelActive]}>Reports</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'profile' && styles.navItemActive]}
          onPress={() => setActiveTab('profile')}
        >
          <Ionicons name="person-outline" size={24} color={activeTab === 'profile' ? '#1E40AF' : '#666'} />
          <Text style={[styles.navLabel, activeTab === 'profile' && styles.navLabelActive]}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E3F2FD',
  },
  topHeader: {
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
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E40AF',
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E40AF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  logoutButtonText: {
    fontSize: 18,
  },
  content: {
    flex: 1,
  },
  pageContainer: {
    flex: 1,
    padding: 20,
    paddingBottom: 100,
  },
  loader: {
    marginTop: 50,
  },
  header: {
    marginBottom: 25,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#3B82F6',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  upcomingDeadlines: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 25,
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
  deadlineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  deadlineInfo: {
    flex: 1,
  },
  deadlineTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  deadlineSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  deadlineDate: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  timeText: {
    fontSize: 12,
    color: '#666',
  },
  recentGrades: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  gradeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  gradeInfo: {
    flex: 1,
  },
  gradeAssignment: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  gradeCourse: {
    fontSize: 14,
    color: '#666',
  },
  gradeScoreContainer: {
    alignItems: 'flex-end',
  },
  gradeScore: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  gradePercentage: {
    fontSize: 12,
    color: '#666',
  },
  noDataText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  assignmentsList: {
    marginTop: 10,
  },
  assignmentCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#1E40AF',
    backgroundColor: '#E3F2FD',
  },
  nearDueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    backgroundColor: '#E3F2FD',
  },
  gradedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
    backgroundColor: '#F8FFF8',
  },
  assignmentBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  gradedBadge: {
    backgroundColor: '#4CAF50',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  submittedBadge: {
    backgroundColor: '#2196F3',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  draftBadge: {
    backgroundColor: '#1E40AF',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  overdueBadge: {
    backgroundColor: '#1E40AF',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  urgentBadge: {
    backgroundColor: '#3B82F6',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  pendingBadge: {
    backgroundColor: '#9E9E9E',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
  },
  typeBadge: {
    backgroundColor: '#607D8B',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 2,
    textTransform: 'capitalize',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  assignmentsHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
    paddingLeft: 5,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  gradeText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  assignmentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  actionButton: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },
  primaryButton: {
    backgroundColor: '#1E40AF',
  },
  actionButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  urgentText: {
    color: '#1E40AF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  refreshButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  refreshButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  assignmentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  assignmentCourse: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '600',
    marginBottom: 8,
  },
  assignmentDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
    marginBottom: 15,
  },
  assignmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assignmentMeta: {
    marginBottom: 15,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  overdueText: {
    color: '#1E40AF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#E3F2FD',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1E40AF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },
  profileHeaderInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 4,
    textTransform: 'capitalize',
  },
  profileRole: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E3F2FD',
    marginHorizontal: 25,
  },
  profileInfo: {
    padding: 25,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  infoLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '600',
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    color: '#1E40AF',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  editInput: {
    flex: 2,
    fontSize: 15,
    color: '#1E40AF',
    fontWeight: '500',
    textAlign: 'right',
    borderBottomWidth: 2,
    borderBottomColor: '#3B82F6',
    paddingBottom: 4,
  },
  gpaContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  gpaValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#4CAF50',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  coursesContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  coursesValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E40AF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
    justifyContent: 'flex-end',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    color: '#4CAF50',
    fontWeight: '600',
  },
  roleStudent: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  profileActions: {
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 20,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  profileButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#1E40AF',
  },
  profileButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  editButtonText: {
    color: 'white',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  navItemActive: {
    backgroundColor: '#E3F2FD',
  },
  navIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  navIconActive: {
    transform: [{ scale: 1.1 }],
  },
  navLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  navLabelActive: {
    color: '#1E40AF',
    fontWeight: '600',
  },
  /* Highlighted stat card */
  statCardHighlighted: {
    flex: 1,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    width: '32%',
    justifyContent: 'center',
    elevation: 5,
  },
  statNumberHighlighted: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 26,
  },
  statLabelHighlighted: {
    color: '#FFEFEF',
    fontSize: 12,
  },
  statNumberMuted: {
    color: '#666',
  },
});

export default StudentDashboard;
