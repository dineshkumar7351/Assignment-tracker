import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

const { width: screenWidth } = Dimensions.get('window');

const ReportsScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(user?.role === 'teacher' ? 'teacher' : 'student');
  const [filterPeriod, setFilterPeriod] = useState('month'); // week, month, all
  const [loading, setLoading] = useState(false);

  // Sample data for demonstration - in real app, this would come from API
  const [studentData, setStudentData] = useState({
    totalAssignments: 15,
    submitted: 10,
    pending: 3,
    overdue: 2,
    monthlySubmissions: [
      { month: 'Sep', submitted: 4, pending: 1, overdue: 0 },
      { month: 'Aug', submitted: 6, pending: 2, overdue: 1 },
      { month: 'Jul', submitted: 0, pending: 0, overdue: 1 },
    ],
    weeklySubmissions: [
      { week: 'Week 1', submitted: 3, pending: 1, overdue: 0 },
      { week: 'Week 2', submitted: 2, pending: 0, overdue: 1 },
      { week: 'Week 3', submitted: 3, pending: 1, overdue: 0 },
      { week: 'Week 4', submitted: 2, pending: 1, overdue: 1 },
    ]
  });

  const [teacherData, setTeacherData] = useState({
    totalStudents: 25,
    totalAssignments: 8,
    onTimeSubmissions: 120,
    lateSubmissions: 15,
    pendingSubmissions: 45,
    submissionTrends: [
      { period: 'Week 1', onTime: 20, late: 2, pending: 8 },
      { period: 'Week 2', onTime: 25, late: 3, pending: 7 },
      { period: 'Week 3', onTime: 30, late: 5, pending: 10 },
      { period: 'Week 4', onTime: 45, late: 5, pending: 20 },
    ],
    classPerformance: [
      { assignment: 'Physics Lab 1', submitted: 20, pending: 5 },
      { assignment: 'Math Quiz 2', submitted: 23, pending: 2 },
      { assignment: 'Chemistry Report', submitted: 18, pending: 7 },
      { assignment: 'Biology Assignment', submitted: 25, pending: 0 },
    ]
  });

  // Chart colors
  const colors = {
    submitted: '#4CAF50',
    pending: '#1E40AF',
    overdue: '#3B82F6',
    onTime: '#1E40AF',
    late: '#3B82F6'
  };

  // Prepare chart data
  const getStudentPieData = () => [
    { label: 'Submitted', value: studentData.submitted, color: colors.submitted },
    { label: 'Pending', value: studentData.pending, color: colors.pending },
    { label: 'Overdue', value: studentData.overdue, color: colors.overdue }
  ];

  const getTeacherPieData = () => [
    { label: 'On Time', value: teacherData.onTimeSubmissions, color: colors.onTime },
    { label: 'Late', value: teacherData.lateSubmissions, color: colors.late },
    { label: 'Pending', value: teacherData.pendingSubmissions, color: colors.pending }
  ];



  // Custom Pie Chart Component
  const CustomPieChart = ({ data, total, colors }) => {
    let cumulativePercentage = 0;
    
    return (
      <View style={styles.customPieContainer}>
        <View style={styles.pieChartWrapper}>
          {data.map((item, index) => {
            const percentage = (item.value / total) * 100;
            const rotation = cumulativePercentage * 3.6; // Convert to degrees
            cumulativePercentage += percentage;
            
            return (
              <View
                key={index}
                style={[
                  styles.pieSlice,
                  {
                    backgroundColor: item.color,
                    transform: [{ rotate: `${rotation}deg` }],
                    width: `${percentage}%`,
                  }
                ]}
              />
            );
          })}
          
          <View style={styles.pieChartCenter}>
            <Text style={styles.pieChartCenterNumber}>{total}</Text>
            <Text style={styles.pieChartCenterLabel}>Total</Text>
          </View>
        </View>
      </View>
    );
  };



  const renderSummaryCards = () => {
    if (activeTab === 'student') {
      return (
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, { borderLeftColor: colors.submitted }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="checkmark-circle-outline" size={24} color={colors.submitted} />
              <Text style={styles.cardNumber}>{studentData.submitted}</Text>
            </View>
            <Text style={styles.cardLabel}>Submitted</Text>
          </View>
          
          <View style={[styles.summaryCard, { borderLeftColor: colors.pending }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="time-outline" size={24} color={colors.pending} />
              <Text style={styles.cardNumber}>{studentData.pending}</Text>
            </View>
            <Text style={styles.cardLabel}>Pending</Text>
          </View>
          
          <View style={[styles.summaryCard, { borderLeftColor: colors.overdue }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="alert-circle-outline" size={24} color={colors.overdue} />
              <Text style={styles.cardNumber}>{studentData.overdue}</Text>
            </View>
            <Text style={styles.cardLabel}>Overdue</Text>
          </View>
        </View>
      );
    } else {
      return (
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, { borderLeftColor: colors.onTime }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="checkmark-done-outline" size={24} color={colors.onTime} />
              <Text style={styles.cardNumber}>{teacherData.onTimeSubmissions}</Text>
            </View>
            <Text style={styles.cardLabel}>On Time</Text>
          </View>
          
          <View style={[styles.summaryCard, { borderLeftColor: colors.late }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="time-outline" size={24} color={colors.late} />
              <Text style={styles.cardNumber}>{teacherData.lateSubmissions}</Text>
            </View>
            <Text style={styles.cardLabel}>Late</Text>
          </View>
          
          <View style={[styles.summaryCard, { borderLeftColor: colors.pending }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="hourglass-outline" size={24} color={colors.pending} />
              <Text style={styles.cardNumber}>{teacherData.pendingSubmissions}</Text>
            </View>
            <Text style={styles.cardLabel}>Pending</Text>
          </View>
        </View>
      );
    }
  };

  const renderPieChart = () => {
    const pieData = activeTab === 'student' ? getStudentPieData() : getTeacherPieData();
    const total = pieData.reduce((sum, item) => sum + item.value, 0);
    
    // Calculate angles for pie slices
    let currentAngle = 0;
    const pieSlices = pieData.map((item, index) => {
      const percentage = (item.value / total) * 100;
      const angle = (item.value / total) * 360;
      const slice = {
        ...item,
        percentage: percentage.toFixed(1),
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
        angle
      };
      currentAngle += angle;
      return slice;
    });
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>
          {activeTab === 'student' ? 'Assignment Status Distribution' : 'Class Submission Overview'}
        </Text>
        
        {/* Professional Pie Chart Visualization */}
        <View style={styles.pieChartWrapper}>
          <View style={styles.pieChartContainer}>
            {/* Central Statistics Circle */}
            <View style={styles.pieChartCircle}>
              <Text style={styles.totalNumber}>{total}</Text>
              <Text style={styles.totalLabel}>Total Items</Text>
            </View>
            
            {/* Interactive Legend with Progress Bars */}
            <View style={styles.pieChartLegend}>
              {pieSlices.map((slice, index) => (
                <View key={index} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
                  <View style={styles.legendContent}>
                    <View style={styles.legendTextContainer}>
                      <Text style={styles.legendLabel}>{slice.label}</Text>
                      <Text style={styles.legendValue}>{slice.value} ({slice.percentage}%)</Text>
                    </View>
                    <View style={styles.legendProgressContainer}>
                      <View style={styles.legendProgressBg}>
                        <View 
                          style={[
                            styles.legendProgressFill, 
                            { 
                              width: `${slice.percentage}%`, 
                              backgroundColor: slice.color 
                            }
                          ]} 
                        />
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
        
        {/* Data Summary Cards */}
        <View style={styles.pieDataSummary}>
          {pieSlices.map((slice, index) => (
            <View key={index} style={[styles.pieDataCard, { borderLeftColor: slice.color }]}>
              <View style={styles.pieDataHeader}>
                <Text style={styles.pieDataValue}>{slice.value}</Text>
                <Text style={styles.pieDataPercentage}>{slice.percentage}%</Text>
              </View>
              <Text style={styles.pieDataLabel}>{slice.label}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };



  const renderClassPerformance = () => {
    if (activeTab !== 'teacher') return null;
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Assignment Performance</Text>
        
        {teacherData.classPerformance.map((item, index) => {
          const total = item.submitted + item.pending;
          const submittedPercentage = (item.submitted / total) * 100;
          const pendingPercentage = (item.pending / total) * 100;
          
          return (
            <View key={index} style={styles.performanceItem}>
              <Text style={styles.performanceTitle}>{item.assignment}</Text>
              
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { 
                    width: `${submittedPercentage}%`, 
                    backgroundColor: colors.submitted 
                  }]} />
                  <View style={[styles.progressFill, { 
                    width: `${pendingPercentage}%`, 
                    backgroundColor: colors.pending 
                  }]} />
                </View>
                
                <View style={styles.progressLabels}>
                  <Text style={styles.progressLabel}>
                    Submitted: {item.submitted} ({submittedPercentage.toFixed(0)}%)
                  </Text>
                  <Text style={styles.progressLabel}>
                    Pending: {item.pending} ({pendingPercentage.toFixed(0)}%)
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#1E40AF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reports & Analytics</Text>
      </View>

      {/* Tab Switcher */}
      {user?.role === 'teacher' && (
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'student' && styles.activeTab]}
            onPress={() => setActiveTab('student')}
          >
            <Text style={[styles.tabText, activeTab === 'student' && styles.activeTabText]}>
              Student View
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tab, activeTab === 'teacher' && styles.activeTab]}
            onPress={() => setActiveTab('teacher')}
          >
            <Text style={[styles.tabText, activeTab === 'teacher' && styles.activeTabText]}>
              Teacher View
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Filter Period */}
      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>Time Period:</Text>
        <View style={styles.filterButtons}>
          <TouchableOpacity
            style={[styles.filterButton, filterPeriod === 'week' && styles.activeFilter]}
            onPress={() => setFilterPeriod('week')}
          >
            <Text style={[styles.filterButtonText, filterPeriod === 'week' && styles.activeFilterText]}>
              Week
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterButton, filterPeriod === 'month' && styles.activeFilter]}
            onPress={() => setFilterPeriod('month')}
          >
            <Text style={[styles.filterButtonText, filterPeriod === 'month' && styles.activeFilterText]}>
              Month
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterButton, filterPeriod === 'all' && styles.activeFilter]}
            onPress={() => setFilterPeriod('all')}
          >
            <Text style={[styles.filterButtonText, filterPeriod === 'all' && styles.activeFilterText]}>
              All Time
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Summary Cards */}
        {renderSummaryCards()}
        
        {/* Enhanced Pie Chart */}
        {renderPieChart()}
        
        {/* Class Performance (Teacher only) */}
        {renderClassPerformance()}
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#1E40AF',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginRight: 15,
  },
  filterButtons: {
    flexDirection: 'row',
    flex: 1,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  activeFilter: {
    backgroundColor: '#4CAF50',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeFilterText: {
    color: 'white',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginHorizontal: 5,
    borderLeftWidth: 4,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  cardLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  chartContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderTopWidth: 3,
    borderTopColor: '#3B82F6',
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 20,
    textAlign: 'center',
  },
  pieChartContainer: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  pieChart: {
    height: 200,
    width: 200,
  },
  pieChartCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -20 }],
    alignItems: 'center',
  },
  pieChartCenterNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  pieChartCenterLabel: {
    fontSize: 12,
    color: '#666',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
    marginVertical: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 14,
    color: '#666',
  },
  // Custom Pie Chart styles
  progressRingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 20,
  },
  progressItem: {
    alignItems: 'center',
    flex: 1,
  },
  progressRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  progressLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  
  // Custom Bar Chart styles
  customBarChartContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  customBarGroup: {
    marginBottom: 15,
  },
  customBarGroupLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  customBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  customBarBackground: {
    flex: 1,
    height: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginHorizontal: 10,
  },
  customBarFill: {
    height: '100%',
    borderRadius: 10,
    minWidth: 2,
  },
  customBarLabel: {
    fontSize: 12,
    color: '#666',
    width: 60,
    textAlign: 'right',
  },
  customBarValue: {
    fontSize: 12,
    color: '#333',
    width: 30,
    textAlign: 'left',
  },
  
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 150,
    marginBottom: 20,
  },
  barGroup: {
    alignItems: 'center',
    flex: 1,
  },
  barLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
    textAlign: 'center',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 100,
  },
  bar: {
    width: 12,
    marginHorizontal: 1,
    borderRadius: 2,
    minHeight: 2,
  },
  barLegendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  
  // Enhanced Pie Chart Styles
  pieChartWrapper: {
    alignItems: 'center',
    marginVertical: 20,
  },
  pieChartContainer: {
    alignItems: 'center',
    width: '100%',
  },
  pieChartCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'white',
    marginBottom: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    borderWidth: 3,
    borderColor: '#1E40AF',
  },
  totalNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 2,
  },
  totalLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  pieChartLegend: {
    width: '100%',
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  legendDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  legendContent: {
    flex: 1,
    marginLeft: 4,
  },
  legendTextContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  legendProgressContainer: {
    width: '100%',
  },
  legendProgressBg: {
    width: '100%',
    height: 6,
    backgroundColor: '#e5e7eb',
    borderRadius: 3,
    overflow: 'hidden',
  },
  legendProgressFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 2,
  },
  legendLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  legendValue: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  pieDataSummary: {
    flexDirection: 'row',
    marginTop: 20,
    marginHorizontal: -5,
  },
  pieDataCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 15,
    marginHorizontal: 5,
    borderLeftWidth: 4,
    alignItems: 'center',
  },
  pieDataHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  pieDataValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 4,
  },
  pieDataPercentage: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '600',
  },
  pieDataLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
    flexWrap: 'wrap',
  },
  performanceItem: {
    marginBottom: 20,
  },
  performanceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 10,
  },
  progressBarContainer: {
    marginBottom: 10,
  },
  progressBar: {
    flexDirection: 'row',
    height: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  progressLabel: {
    fontSize: 12,
    color: '#666',
  },
});

export default ReportsScreen;