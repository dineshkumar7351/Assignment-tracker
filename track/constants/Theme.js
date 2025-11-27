import Colors from './Colors';

export const Theme = {
  colors: Colors,
  
  // Professional Blue Theme
  auth: {
    background: Colors.background,
    cardBackground: Colors.surface,
    primaryButton: Colors.primary,
    primaryButtonText: Colors.white,
    secondaryButton: Colors.surface,
    secondaryButtonText: Colors.primary,
    accentColor: Colors.accent,
    titleColor: Colors.textPrimary,
    subtitleColor: Colors.textSecondary,
    inputBackground: Colors.backgroundSecondary,
    inputBorder: Colors.textLight,
    inputText: Colors.textPrimary,
    placeholderText: Colors.textMuted,
    linkColor: Colors.primaryLight,
    errorColor: Colors.error,
    shadowColor: Colors.shadowMedium,
  },
  
  // Button styles
  button: {
    primary: {
      backgroundColor: Colors.primary,
      shadowColor: Colors.primary,
    },
    secondary: {
      backgroundColor: Colors.secondary,
      shadowColor: Colors.secondary,
    },
    accent: {
      backgroundColor: Colors.accent,
      shadowColor: Colors.accent,
    },
  },
  
  // Input styles
  input: {
    background: Colors.backgroundSecondary,
    border: Colors.textLight,
    text: Colors.textPrimary,
    placeholder: Colors.textMuted,
    icon: Colors.textSecondary,
    error: Colors.error,
  },
  
  // Typography
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: 'bold',
      color: Colors.textPrimary,
    },
    h2: {
      fontSize: 24,
      fontWeight: 'bold',
      color: Colors.textPrimary,
    },
    body: {
      fontSize: 16,
      color: Colors.textSecondary,
    },
    caption: {
      fontSize: 14,
      color: Colors.textMuted,
    },
  },
  
  // Spacing
  spacing: {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
    xxl: 40,
  },
  
  // Border radius
  borderRadius: {
    s: 8,
    m: 12,
    l: 16,
    xl: 20,
    round: 50,
  },
  
  // Shadows
  shadows: {
    small: {
      shadowColor: Colors.shadowLight,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 3,
    },
    medium: {
      shadowColor: Colors.shadowMedium,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 5,
    },
    large: {
      shadowColor: Colors.shadowDark,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 12,
      elevation: 8,
    },
  },
};

export default Theme;
