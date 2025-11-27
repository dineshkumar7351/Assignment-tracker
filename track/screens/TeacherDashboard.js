import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  StatusBar,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Ionicons, MaterialIcons, AntDesign, FontAwesome5, Feather } from '@expo/vector-icons';
import { PieChart } from 'react-native-chart-kit';
import Colors from '../constants/Colors';

const TeacherDashboard = () => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('home');
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({
    email: user?.email || '',
    role: user?.role || '',
    id: user?.id || '',
  });

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Save changes logic would go here
      console.log('Saving profile changes:', editedProfile);
    }
    setIsEditing(!isEditing);
  };

  const handleInputChange = (field, value) => {
    setEditedProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Home Page Content
  const renderHomePage = () => (
    <ScrollView style={styles.pageContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome Teacher</Text>
        <Text style={styles.subtitle}>Hello, {user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Active Classes</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>45</Text>
          <Text style={styles.statLabel}>Total Students</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>8</Text>
          <Text style={styles.statLabel}>Pending Grades</Text>
        </View>
      </View>

      <View style={styles.upcomingSection}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <View style={styles.activityItem}>
          <View style={styles.activityInfo}>
            <Text style={styles.activityTitle}>Math Assignment Submitted</Text>
            <Text style={styles.activitySubtitle}>John Smith - Calculus 101</Text>
          </View>
          <View style={styles.activityDate}>
            <Text style={styles.dateText}>2 hrs ago</Text>
            <Text style={styles.timeText}>New</Text>
          </View>
        </View>
        <View style={styles.activityItem}>
          <View style={styles.activityInfo}>
            <Text style={styles.activityTitle}>Physics Lab Graded</Text>
            <Text style={styles.activitySubtitle}>Sarah Johnson - Physics 201</Text>
          </View>
          <View style={styles.activityDate}>
            <Text style={styles.dateText}>4 hrs ago</Text>
            <Text style={styles.timeText}>Completed</Text>
          </View>
        </View>
        <View style={styles.activityItem}>
          <View style={styles.activityInfo}>
            <Text style={styles.activityTitle}>New Course Created</Text>
            <Text style={styles.activitySubtitle}>Advanced Chemistry</Text>
          </View>
          <View style={styles.activityDate}>
            <Text style={styles.dateText}>1 day ago</Text>
            <Text style={styles.timeText}>Created</Text>
          </View>
        </View>
      </View>

      <View style={styles.chartSection}>
        <Text style={styles.sectionTitle}>Class Performance</Text>
        <View style={styles.performanceCard}>
          <Text style={styles.performanceTitle}>Calculus 101</Text>
          <Text style={styles.performanceAverage}>Class Average: 85%</Text>
          <View style={styles.performanceBar}>
            <View style={[styles.performanceProgress, { width: '85%' }]} />
          </View>
        </View>
        <View style={styles.performanceCard}>
          <Text style={styles.performanceTitle}>Physics 201</Text>
          <Text style={styles.performanceAverage}>Class Average: 78%</Text>
          <View style={styles.performanceBar}>
            <View style={[styles.performanceProgress, { width: '78%' }]} />
          </View>
        </View>
        <View style={styles.performanceCard}>
          <Text style={styles.performanceTitle}>Chemistry 301</Text>
          <Text style={styles.performanceAverage}>Class Average: 92%</Text>
          <View style={styles.performanceBar}>
            <View style={[styles.performanceProgress, { width: '92%' }]} />
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const handleCreateAssignment = () => {
    console.log('Navigating to Create Assignment page...');
    try {
      router.push('/create-assignment');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open Create Assignment page');
    }
  };

  const handleManageCourses = () => {
    console.log('Navigating to Manage Courses page...');
    try {
      router.push('/manage-courses');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open Manage Courses page');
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

  // Actions Page Content
  const renderActionsPage = () => (
    <ScrollView style={styles.pageContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Teacher Actions</Text>
        <Text style={styles.subtitle}>Manage your classroom</Text>
      </View>

      <View style={styles.actionsGrid}>
        <TouchableOpacity 
          style={styles.actionCard}
          onPress={handleManageCourses}
        >
          <View style={styles.actionIcon}>
            <MaterialIcons name="school" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Manage Courses</Text>
          <Text style={styles.actionDescription}>Create and edit courses</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionCard}
          onPress={handleCreateAssignment}
        >
          <View style={styles.actionIcon}>
            <MaterialIcons name="assignment" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Create Assignment</Text>
          <Text style={styles.actionDescription}>New tasks for students</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionCard}
          onPress={handleViewSubmissions}
        >
          <View style={styles.actionIcon}>
            <MaterialIcons name="folder-open" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>View Submissions</Text>
          <Text style={styles.actionDescription}>Grade student work</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionCard}
          onPress={handleViewReports}
        >
          <View style={styles.actionIcon}>
            <MaterialIcons name="analytics" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>View Reports</Text>
          <Text style={styles.actionDescription}>Analytics and progress</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="groups" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Student Management</Text>
          <Text style={styles.actionDescription}>Manage enrollments</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="chat" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Messages</Text>
          <Text style={styles.actionDescription}>Chat with students</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Profile Page Content
  const renderProfilePage = () => (
    <ScrollView style={styles.pageContainer}>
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
              <Text style={styles.badgeText}>T</Text>
            </View>
          </View>
          <View style={styles.profileHeaderInfo}>
            <Text style={styles.profileName}>
              {user?.email?.split('@')[0] || 'Teacher'}
            </Text>
            <Text style={styles.profileRole}>Teacher Account</Text>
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
            <Text style={[styles.infoValue, styles.roleTeacher]}>
              {user?.role?.toUpperCase()}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID:</Text>
            <Text style={styles.infoValue}>{user?.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Teaching Since:</Text>
            <Text style={styles.infoValue}>January 2024</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Active Classes:</Text>
            <View style={styles.classesContainer}>
              <Text style={styles.classesValue}>12</Text>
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
          <MaterialIcons name="logout" size={20} color="white" />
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
          <MaterialIcons 
            name="home" 
            size={activeTab === 'home' ? 26 : 24} 
            color={activeTab === 'home' ? '#1E40AF' : '#666'} 
          />
          <Text style={[styles.navLabel, activeTab === 'home' && styles.navLabelActive]}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'actions' && styles.navItemActive]}
          onPress={() => setActiveTab('actions')}
        >
          <MaterialIcons 
            name="dashboard" 
            size={activeTab === 'actions' ? 26 : 24} 
            color={activeTab === 'actions' ? '#1E40AF' : '#666'} 
          />
          <Text style={[styles.navLabel, activeTab === 'actions' && styles.navLabelActive]}>Actions</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.navItem, activeTab === 'profile' && styles.navItemActive]}
          onPress={() => setActiveTab('profile')}
        >
          <MaterialIcons 
            name="person" 
            size={activeTab === 'profile' ? 26 : 24} 
            color={activeTab === 'profile' ? '#1E40AF' : '#666'} 
          />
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
    color: '#1E40AF',
  },
  content: {
    flex: 1,
  },
  pageContainer: {
    flex: 1,
    padding: 20,
    paddingBottom: 100, // Space for bottom nav
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#3B82F6',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 15,
  },

  // Stats Container (Home Page)
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  statCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    flex: 1,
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

  // Activity Section (Home Page)
  upcomingSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  activityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E3F2FD',
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 4,
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#666',
  },
  activityDate: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  timeText: {
    fontSize: 10,
    color: '#999',
  },

  // Chart/Performance Section (Home Page)
  chartSection: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  performanceCard: {
    backgroundColor: '#F8FAFC',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  performanceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 8,
  },
  performanceAverage: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  performanceBar: {
    height: 6,
    backgroundColor: '#E3F2FD',
    borderRadius: 3,
  },
  performanceProgress: {
    height: 6,
    backgroundColor: '#3B82F6',
    borderRadius: 3,
  },

  // Actions Grid (Actions Page)
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    width: '48%',
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  actionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E40AF',
    textAlign: 'center',
    marginBottom: 5,
  },
  actionDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },

  // Profile Page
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
  classesContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  classesValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#4CAF50',
    backgroundColor: '#E8F5E8',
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
  roleTeacher: {
    color: '#1E40AF',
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
  },
  profileButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 15,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  editButton: {
    backgroundColor: '#1E40AF',
  },
  editButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  profileButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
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
    color: 'white',
  },

  // Bottom Navigation
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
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
  navLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginTop: 4,
  },
  navLabelActive: {
    color: '#1E40AF',
    fontWeight: 'bold',
  },
});

export default TeacherDashboard;
