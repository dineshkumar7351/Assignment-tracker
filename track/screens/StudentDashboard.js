import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { MaterialIcons } from '@expo/vector-icons';

const StudentDashboard = () => {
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
        <Text style={styles.title}>Welcome Student</Text>
        <Text style={styles.subtitle}>Hello, {user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>5</Text>
          <Text style={styles.statLabel}>Active Courses</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>8</Text>
          <Text style={styles.statLabel}>Pending Tasks</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>3.8</Text>
          <Text style={styles.statLabel}>GPA</Text>
        </View>
      </View>

      <View style={styles.upcomingSection}>
        <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
        <View style={styles.deadlineItem}>
          <View style={styles.deadlineInfo}>
            <Text style={styles.deadlineTitle}>Math Assignment #3</Text>
            <Text style={styles.deadlineSubtitle}>Calculus 101</Text>
          </View>
          <View style={styles.deadlineDate}>
            <Text style={styles.dateText}>Sep 10</Text>
            <Text style={styles.timeText}>11:59 PM</Text>
          </View>
        </View>
        <View style={styles.deadlineItem}>
          <View style={styles.deadlineInfo}>
            <Text style={styles.deadlineTitle}>Physics Lab Report</Text>
            <Text style={styles.deadlineSubtitle}>Physics 201</Text>
          </View>
          <View style={styles.deadlineDate}>
            <Text style={styles.dateText}>Sep 12</Text>
            <Text style={styles.timeText}>2:00 PM</Text>
          </View>
        </View>
        <View style={styles.deadlineItem}>
          <View style={styles.deadlineInfo}>
            <Text style={styles.deadlineTitle}>History Essay</Text>
            <Text style={styles.deadlineSubtitle}>World History</Text>
          </View>
          <View style={styles.deadlineDate}>
            <Text style={styles.dateText}>Sep 15</Text>
            <Text style={styles.timeText}>9:00 AM</Text>
          </View>
        </View>
      </View>

      <View style={styles.recentGrades}>
        <Text style={styles.sectionTitle}>Recent Grades</Text>
        <View style={styles.gradeItem}>
          <Text style={styles.gradeAssignment}>Biology Quiz #2</Text>
          <Text style={styles.gradeScore}>A-</Text>
        </View>
        <View style={styles.gradeItem}>
          <Text style={styles.gradeAssignment}>Chemistry Lab</Text>
          <Text style={styles.gradeScore}>B+</Text>
        </View>
        <View style={styles.gradeItem}>
          <Text style={styles.gradeAssignment}>English Essay</Text>
          <Text style={styles.gradeScore}>A</Text>
        </View>
      </View>
    </ScrollView>
  );

  // Actions Page Content
  const renderActionsPage = () => (
    <ScrollView style={styles.pageContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Student Actions</Text>
        <Text style={styles.subtitle}>Manage your studies</Text>
      </View>

      <View style={styles.actionsGrid}>
        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="school" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>View Courses</Text>
          <Text style={styles.actionDescription}>Browse enrolled courses</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="assignment" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Assignments</Text>
          <Text style={styles.actionDescription}>View and submit tasks</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="grade" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Grades</Text>
          <Text style={styles.actionDescription}>Check your progress</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="schedule" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Schedule</Text>
          <Text style={styles.actionDescription}>Class timetable</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="library-books" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Study Materials</Text>
          <Text style={styles.actionDescription}>Downloads and resources</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard}>
          <View style={styles.actionIcon}>
            <MaterialIcons name="chat" size={30} color="#1E40AF" />
          </View>
          <Text style={styles.actionTitle}>Messages</Text>
          <Text style={styles.actionDescription}>Chat with teachers</Text>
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
            <MaterialIcons 
              name={isEditing ? "save" : "edit"} 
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
            name="apps" 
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

  // Upcoming Deadlines (Home Page)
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
  deadlineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E3F2FD',
  },
  deadlineInfo: {
    flex: 1,
  },
  deadlineTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 4,
  },
  deadlineSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  deadlineDate: {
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

  // Recent Grades (Home Page)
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
  gradeAssignment: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  gradeScore: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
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
    color: '#333',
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
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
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

  // Bottom Navigation
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
    shadowColor: '#1E40AF',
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
  navIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  navIconActive: {
    fontSize: 22,
  },
  navLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  navLabelActive: {
    color: '#1E40AF',
    fontWeight: 'bold',
  },
});

export default StudentDashboard;
