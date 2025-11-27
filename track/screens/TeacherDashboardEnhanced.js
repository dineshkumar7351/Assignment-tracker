import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TeacherDashboard = () => {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('home');
  const [isEditing, setIsEditing] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({
    totalAssignments: 0,
    pendingGrading: 0,
    totalSubmissions: 0,
    averageGrade: 0
  });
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

  // Refresh assignments when screen comes into focus (e.g., returning from create assignment)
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
      if (!token) return;

      // Load assignments and calculate stats
      const assignmentsRes = await axios.get(`${API_BASE_URL}/api/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const assignments = assignmentsRes.data.assignments || [];
      setAssignments(assignments);

      // Calculate dashboard statistics
      let totalSubmissions = 0;
      let pendingGrading = 0;
      let totalGraded = 0;
      let totalGradePoints = 0;

      for (const assignment of assignments) {
        try {
          const submissionsRes = await axios.get(
            `${API_BASE_URL}/api/submissions/assignment/${assignment._id}/all`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          
          const submissions = submissionsRes.data.submissions || [];
          totalSubmissions += submissions.length;
          
          const gradedSubmissions = submissions.filter(s => s.status === 'graded');
          const pendingSubmissions = submissions.filter(s => s.status === 'submitted');
          
          totalGraded += gradedSubmissions.length;
          pendingGrading += pendingSubmissions.length;
          
          gradedSubmissions.forEach(sub => {
            if (sub.grade?.percentage) {
              totalGradePoints += sub.grade.percentage;
            }
          });
        } catch (error) {
          console.error(`Error loading submissions for assignment ${assignment._id}:`, error);
        }
      }

      setDashboardStats({
        totalAssignments: assignments.length,
        pendingGrading,
        totalSubmissions,
        averageGrade: totalGraded > 0 ? Math.round(totalGradePoints / totalGraded) : 0
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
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

      console.log('🔄 Loading assignments for teacher...');
      const response = await axios.get(`${API_BASE_URL}/api/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('✅ Assignments loaded:', response.data);
      setAssignments(response.data.assignments || []);
      
      // Show success message if assignments were found
      if (response.data.assignments && response.data.assignments.length > 0) {
        console.log(`📚 Found ${response.data.assignments.length} assignments`);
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

  const handleCreateAssignment = () => {
    try {
      router.push('/create-assignment');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open Create Assignment page');
    }
  };

  const handleViewSubmissions = () => {
    console.log('Navigating to View Submissions page...');
    try {
      router.push('/view-submissions');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open View Submissions page');
    }
  };

  const handleViewReports = () => {
    console.log('Navigating to Reports page...');
    try {
      router.push('/reports');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open Reports page');
    }
  };

  // Function to refresh assignments after creating a new one
  const refreshAssignments = async () => {
    console.log('🔄 Refreshing assignments...');
    await loadAssignments();
    await loadDashboardData(); // Also update dashboard stats
  };

  // Function to handle assignment deletion
  const handleDeleteAssignment = (assignmentId, assignmentTitle) => {
    Alert.alert(
      'Delete Assignment',
      `Are you sure you want to delete "${assignmentTitle}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => deleteAssignment(assignmentId)
        }
      ]
    );
  };

  const deleteAssignment = async (assignmentId) => {
    try {
      const token = await AsyncStorage.getItem('token');
      await axios.delete(`${API_BASE_URL}/api/assignments/${assignmentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      Alert.alert('Success', 'Assignment deleted successfully');
      refreshAssignments();
    } catch (error) {
      console.error('Error deleting assignment:', error);
      Alert.alert('Error', 'Failed to delete assignment');
    }
  };

  const handleGradeAssignment = (assignmentId) => {
    try {
      router.push(`/grade-submissions?assignmentId=${assignmentId}`);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open grading page');
    }
  };

  const getRecentAssignments = () => {
    // Show last 5 assignments created by the teacher
    return assignments
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
  };

  const getUpcomingDeadlines = () => {
    // Show assignments due in the next 7 days
    const now = new Date();
    const oneWeekFromNow = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
    
    return assignments
      .filter(assignment => {
        const dueDate = new Date(assignment.dueDate);
        return dueDate > now && dueDate <= oneWeekFromNow;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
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
        <Text style={styles.title}>Welcome Teacher</Text>
        <Text style={styles.subtitle}>Hello, {user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardStats.totalAssignments}</Text>
          <Text style={styles.statLabel}>Assignments</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardStats.totalSubmissions}</Text>
          <Text style={styles.statLabel}>Submissions</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardStats.pendingGrading}</Text>
          <Text style={styles.statLabel}>Need Grading</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardStats.averageGrade}%</Text>
          <Text style={styles.statLabel}>Avg Grade</Text>
        </View>
      </View>

      {/* Recent Assignments Section */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="document-text-outline" size={24} color="#2196F3" />
          <Text style={styles.sectionTitle}>Recent Assignments</Text>
        </View>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#DC2626" />
            <Text style={styles.loadingText}>Loading assignments...</Text>
          </View>
        ) : getRecentAssignments().length > 0 ? (
          <View style={styles.assignmentsList}>
            {getRecentAssignments().map((assignment, index) => (
              <TouchableOpacity 
                key={assignment._id} 
                style={styles.recentAssignmentCard}
                onPress={() => handleGradeAssignment(assignment._id)}
              >
                <View style={styles.assignmentCardHeader}>
                  <View style={styles.assignmentIconContainer}>
                    <Ionicons name="document" size={20} color="#2196F3" />
                  </View>
                  <View style={styles.assignmentDetails}>
                    <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                    <Text style={styles.assignmentCourse}>{assignment.course}</Text>
                  </View>
                  <View style={styles.assignmentMeta}>
                    <Text style={styles.assignmentPoints}>{assignment.points} pts</Text>
                  </View>
                </View>
                
                <View style={styles.assignmentCardFooter}>
                  <View style={styles.dueDateContainer}>
                    <Ionicons name="calendar-outline" size={14} color="#666" />
                    <Text style={styles.dueDateText}>
                      Due: {new Date(assignment.dueDate).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.submissionStatusContainer}>
                    <Ionicons name="people-outline" size={14} color="#DC2626" />
                    <Text style={styles.submissionStatusText}>
                      {assignment.submissionCount || 0} submissions
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="document-outline" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No assignments created yet</Text>
            <Text style={styles.emptyStateSubtext}>Create your first assignment to get started</Text>
          </View>
        )}
      </View>

      {/* Upcoming Deadlines Section */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="time-outline" size={24} color="#B91C1C" />
          <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
        </View>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#DC2626" />
            <Text style={styles.loadingText}>Loading deadlines...</Text>
          </View>
        ) : getUpcomingDeadlines().length > 0 ? (
          <View style={styles.deadlinesList}>
            {getUpcomingDeadlines().map((assignment, index) => {
              const dueDate = new Date(assignment.dueDate);
              const now = new Date();
              const daysUntilDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
              const isUrgent = daysUntilDue <= 2;
              
              return (
                <TouchableOpacity 
                  key={assignment._id} 
                  style={[
                    styles.upcomingDeadlineCard,
                    isUrgent && styles.urgentDeadlineCard
                  ]}
                  onPress={() => handleGradeAssignment(assignment._id)}
                >
                  <View style={styles.deadlineCardLeft}>
                    <View style={[
                      styles.deadlineIconContainer,
                      isUrgent && styles.urgentIconContainer
                    ]}>
                      <Ionicons 
                        name="alarm-outline" 
                        size={20} 
                        color={isUrgent ? "#B91C1C" : "#DC2626"} 
                      />
                    </View>
                    <View style={styles.deadlineDetails}>
                      <Text style={[
                        styles.deadlineTitle,
                        isUrgent && styles.urgentDeadlineTitle
                      ]}>
                        {assignment.title}
                      </Text>
                      <Text style={styles.deadlineSubtitle}>{assignment.course}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.deadlineCardRight}>
                    <Text style={[
                      styles.deadlineDateText,
                      isUrgent && styles.urgentDateText
                    ]}>
                      {dueDate.toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric',
                        year: dueDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
                      })}
                    </Text>
                    <Text style={[
                      styles.deadlineTimeText,
                      isUrgent && styles.urgentTimeText
                    ]}>
                      {dueDate.toLocaleTimeString('en-US', { 
                        hour: 'numeric', 
                        minute: '2-digit' 
                      })}
                    </Text>
                    {isUrgent && (
                      <Text style={styles.urgentLabel}>URGENT</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="checkmark-circle-outline" size={48} color="#4CAF50" />
            <Text style={styles.emptyStateText}>No upcoming deadlines</Text>
            <Text style={styles.emptyStateSubtext}>All assignments are on track</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  // Actions Page Content (Assignments Management)
  const renderActionsPage = () => (
    <ScrollView 
      style={styles.pageContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Assignment Management</Text>
        <Text style={styles.subtitle}>Create and manage assignments</Text>
        <TouchableOpacity 
          style={styles.refreshButton} 
          onPress={refreshAssignments}
          disabled={loading}
        >
          <Text style={styles.refreshButtonText}>
            {loading ? '⟳' : '↻'} Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {/* Assignments List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Loading assignments...</Text>
        </View>
      ) : assignments.length > 0 ? (
        <View style={styles.assignmentsList}>
          <Text style={styles.assignmentsHeader}>
            {assignments.length} Assignment{assignments.length !== 1 ? 's' : ''} Created
          </Text>
          {assignments.map((assignment, index) => {
            const isUpcoming = new Date(assignment.dueDate) > new Date();
            const isPastDue = new Date(assignment.dueDate) < new Date();
            const dueDate = new Date(assignment.dueDate);
            const isNearDue = !isPastDue && (dueDate - new Date()) < (24 * 60 * 60 * 1000); // Within 24 hours
            
            return (
              <View key={assignment._id || index} style={[
                styles.assignmentCard,
                isPastDue && styles.pastDueCard,
                isNearDue && styles.nearDueCard
              ]}>
                <View style={styles.assignmentHeader}>
                  <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                  <View style={styles.assignmentBadges}>
                    {isPastDue && <Text style={styles.pastDueBadge}>Past Due</Text>}
                    {isNearDue && !isPastDue && <Text style={styles.nearDueBadge}>Due Soon</Text>}
                    {isUpcoming && !isNearDue && <Text style={styles.upcomingBadge}>Active</Text>}
                    <Text style={styles.typeBadge}>{assignment.type}</Text>
                  </View>
                </View>
                
                <Text style={styles.assignmentCourse}>📚 {assignment.course}</Text>
                <Text style={styles.assignmentDescription} numberOfLines={2}>
                  {assignment.description}
                </Text>
                
                <View style={styles.assignmentMeta}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      📅 Due: {dueDate.toLocaleDateString()} at {dueDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>🎯 Points: {assignment.points}</Text>
                    <Text style={styles.metaText}>
                      ⏰ Late: {assignment.allowLateSubmissions ? 'Allowed' : 'Not Allowed'}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      👁️ Visible: {assignment.visibleToStudents ? 'Yes' : 'No'}
                    </Text>
                    <Text style={styles.metaText}>
                      📅 Created: {new Date(assignment.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                <View style={styles.assignmentActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.gradeButton]}
                    onPress={() => handleGradeAssignment(assignment._id)}
                  >
                    <Text style={styles.actionButtonText}>📊 Grade</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDeleteAssignment(assignment._id, assignment.title)}
                  >
                    <Text style={styles.actionButtonText}>🗑️ Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No assignments created</Text>
          <Text style={styles.emptyStateSubtext}>Create your first assignment to get started</Text>
        </View>
      )}
    </ScrollView>
  );

  // Profile Page Content
  const renderProfilePage = () => (
    <ScrollView style={styles.pageContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Manage your account</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.profileInfo}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email:</Text>
            {isEditing ? (
              <TextInput
                style={styles.infoInput}
                value={editedProfile.email}
                onChangeText={(text) => handleInputChange('email', text)}
                placeholder="Email"
              />
            ) : (
              <Text style={styles.infoValue}>{editedProfile.email}</Text>
            )}
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role:</Text>
            <Text style={styles.infoValue}>{editedProfile.role}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID:</Text>
            <Text style={styles.infoValue}>{editedProfile.id}</Text>
          </View>
        </View>
      </View>

      <View style={styles.profileActions}>
        <TouchableOpacity 
          style={[styles.profileButton, styles.editButton]} 
          onPress={handleEditToggle}
        >
          <Text style={[styles.profileButtonText, styles.editButtonText]}>
            {isEditing ? '💾 Save Changes' : '✏️ Edit Profile'}
          </Text>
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
          <Text style={styles.headerTitle}>Teacher Dashboard</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>🚪</Text>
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
          <Text style={[styles.navIcon, activeTab === 'home' && styles.navIconActive]}>🏠</Text>
          <Text style={[styles.navLabel, activeTab === 'home' && styles.navLabelActive]}>Home</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'actions' && styles.navItemActive]}
          onPress={() => setActiveTab('actions')}
        >
          <Text style={[styles.navIcon, activeTab === 'actions' && styles.navIconActive]}>📚</Text>
          <Text style={[styles.navLabel, activeTab === 'actions' && styles.navLabelActive]}>Assignments</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'profile' && styles.navItemActive]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={[styles.navIcon, activeTab === 'profile' && styles.navIconActive]}>👤</Text>
          <Text style={[styles.navLabel, activeTab === 'profile' && styles.navLabelActive]}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  logoutButton: {
    padding: 10,
    borderRadius: 20,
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
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
    marginHorizontal: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
  color: '#DC2626',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  // Section Components
  sectionCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f5',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  
  // Loading and Empty States
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  loadingText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#666',
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },

  // Recent Assignments Styles
  assignmentsList: {
    paddingBottom: 10,
  },
  recentAssignmentCard: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f5',
  },
  assignmentCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  assignmentIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  assignmentDetails: {
    flex: 1,
  },
  assignmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  assignmentCourse: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  assignmentMeta: {
    alignItems: 'flex-end',
  },
  assignmentPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  assignmentCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dueDateText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  submissionStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submissionStatusText: {
    fontSize: 12,
  color: '#DC2626',
    marginLeft: 4,
    fontWeight: '500',
  },

  // Upcoming Deadlines Styles
  deadlinesList: {
    paddingBottom: 10,
  },
  upcomingDeadlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f5',
    backgroundColor: '#fff',
  },
  urgentDeadlineCard: {
  backgroundColor: '#FFF1F2',
    borderLeftWidth: 4,
  borderLeftColor: '#B91C1C',
  },
  deadlineCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  deadlineIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
  backgroundColor: '#FFF1F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  urgentIconContainer: {
  backgroundColor: '#FFF1F2',
  },
  deadlineDetails: {
    flex: 1,
  },
  deadlineTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  urgentDeadlineTitle: {
  color: '#B91C1C',
  },
  deadlineSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  deadlineCardRight: {
    alignItems: 'flex-end',
  },
  deadlineDateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  urgentDateText: {
  color: '#B91C1C',
  },
  deadlineTimeText: {
    fontSize: 12,
    color: '#666',
  },
  urgentTimeText: {
  color: '#B91C1C',
  },
  urgentLabel: {
    fontSize: 10,
    fontWeight: 'bold',
  color: '#B91C1C',
  backgroundColor: '#FFF1F2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  createButton: {
  backgroundColor: '#DC2626',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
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
  pastDueCard: {
    borderLeftWidth: 4,
  borderLeftColor: '#B91C1C',
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  assignmentBadges: {
    flexDirection: 'row',
  },
  pastDueBadge: {
  backgroundColor: '#FFF5F5',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  nearDueBadge: {
  backgroundColor: '#DC2626',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  upcomingBadge: {
    backgroundColor: '#4CAF50',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  typeBadge: {
    backgroundColor: '#2196F3',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
    textTransform: 'capitalize',
  },
  nearDueCard: {
    borderLeftWidth: 4,
  borderLeftColor: '#DC2626',
  },
  pastDueCard: {
    borderLeftWidth: 4,
  borderLeftColor: '#B91C1C',
    backgroundColor: '#FFF5F5',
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
  gradeButton: {
    backgroundColor: '#4CAF50',
  },
  viewButton: {
    backgroundColor: '#2196F3',
  },
  deleteButton: {
  backgroundColor: '#FFF5F5',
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
  assignmentDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 15,
  },
  assignmentMeta: {
    marginBottom: 15,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  actionButtonText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600',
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
    marginBottom: 20,
  },
  emptyStateButton: {
  backgroundColor: '#DC2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  emptyStateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  profileInfo: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingVertical: 5,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  infoValue: {
    fontSize: 16,
    color: '#666',
    flex: 2,
    textAlign: 'right',
  },
  infoInput: {
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flex: 2,
    textAlign: 'right',
  },
  profileActions: {
    alignItems: 'center',
  },
  profileButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center',
  },
  editButton: {
  backgroundColor: '#DC2626',
  },
  profileButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  editButtonText: {
    color: 'white',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    shadowColor: '#000',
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
  backgroundColor: '#fff1f2',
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
  color: '#DC2626',
    fontWeight: '600',
  },
});

export default TeacherDashboard;
