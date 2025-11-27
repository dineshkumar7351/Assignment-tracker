import { StyleSheet, Dimensions } from 'react-native';
import Colors from '../constants/Colors';
import Theme from '../constants/Theme';

const { width, height } = Dimensions.get('window');

export const authStyles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  
  // Gradient background
  gradientBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  
  // Wave background container
  waveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.7,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  
  // Wave shape overlay
  waveOverlay: {
    position: 'absolute',
    top: -50,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: Colors.primaryLight,
    opacity: 0.3,
  },
  
  keyboardContainer: {
    flex: 1,
  },
  
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  
  // Top section with logo
  topSection: {
    height: height * 0.35,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  
  // Logo styles
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.l,
    width: '100%',
  },
  
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.m,
    shadowColor: Colors.white,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  
  logoIcon: {
    fontSize: 35,
  },
  
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.white,
    textAlign: 'center',
    letterSpacing: 2,
    opacity: 1,
    lineHeight: 34,
    paddingHorizontal: Theme.spacing.l,
  },
  
  // Bottom content section
  contentSection: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    paddingHorizontal: Theme.spacing.l,
    paddingTop: Theme.spacing.xxl,
    marginTop: -20,
  },
  
  // Title styles
  authTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    textAlign: 'left',
    marginBottom: Theme.spacing.xl,
  },
  
  // Input styles
  inputContainer: {
    marginBottom: Theme.spacing.l,
  },
  
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginBottom: Theme.spacing.s,
    marginLeft: 4,
  },
  
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 25,
    borderWidth: 0,
    paddingHorizontal: Theme.spacing.l,
    height: 50,
  },
  
  inputIcon: {
    marginRight: Theme.spacing.m,
    color: Colors.textMuted,
  },
  
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  
  inputError: {
    borderColor: Colors.error,
    borderWidth: 1,
  },
  
  errorText: {
    fontSize: 12,
    color: Colors.error,
    marginTop: Theme.spacing.s,
    marginLeft: 4,
  },
  
  // Button styles
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 25,
    paddingVertical: 16,
    marginTop: Theme.spacing.xl,
    marginBottom: Theme.spacing.l,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    height: 50,
    justifyContent: 'center',
  },
  
  buttonDisabled: {
    opacity: 0.6,
  },
  
  primaryButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  
  // Link styles
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Theme.spacing.l,
  },
  
  linkText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  
  link: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  
  // Social login buttons
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: Theme.spacing.l,
  },
  
  socialButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.backgroundSecondary,
    marginHorizontal: Theme.spacing.s,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  
  forgotPassword: {
    textAlign: 'right',
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '500',
    marginTop: Theme.spacing.s,
  },
  
  // Role selection styles
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Theme.spacing.s,
  },
  
  roleButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Theme.spacing.l,
    marginHorizontal: Theme.spacing.s,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.backgroundSecondary,
    backgroundColor: Colors.backgroundSecondary,
  },
  
  roleButtonActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  
  roleIcon: {
    fontSize: 28,
    marginBottom: Theme.spacing.s,
  },
  
  roleText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  
  roleTextActive: {
    color: Colors.primary,
  },
});

export default authStyles;
