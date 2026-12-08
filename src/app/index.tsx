import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth } from '../../firebaseConfig'; // Adjust path if firebaseConfig.js is elsewhere

export default function AuthScreen() {
  const router = useRouter();

  // Default to 'login' first
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auto-redirect if already logged into Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace('/(tabs)/dashboard');
      } else {
        setIsCheckingSession(false);
      }
    });
    return unsubscribe;
  }, []);

  const formatFirebaseError = (code: string) => {
    switch (code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email or password.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.';
      default:
        return 'Authentication failed. Please try again.';
    }
  };

  const handleSubmit = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return setErrorMsg('Please enter your email address.');
    }

    setIsSubmitting(true);
    try {
      if (authMode === 'login') {
        if (!password) {
          setIsSubmitting(false);
          return setErrorMsg('Please enter your password.');
        }
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        router.replace('/(tabs)/dashboard');
      } else if (authMode === 'register') {
        if (!username.trim()) {
          setIsSubmitting(false);
          return setErrorMsg('Please enter a display name.');
        }
        if (password.length < 6) {
          setIsSubmitting(false);
          return setErrorMsg('Password must be at least 6 characters.');
        }
        if (password !== confirmPassword) {
          setIsSubmitting(false);
          return setErrorMsg('Passwords do not match.');
        }

        const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(userCred.user, { displayName: username.trim() });
        router.replace('/(tabs)/dashboard');
      } else if (authMode === 'reset') {
        await sendPasswordResetEmail(auth, cleanEmail);
        setSuccessMsg('Password reset link sent to your email.');
      }
    } catch (error: any) {
      setErrorMsg(formatFirebaseError(error?.code));
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (mode: 'login' | 'register' | 'reset') => {
    setAuthMode(mode);
    setErrorMsg('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
  };

  if (isCheckingSession) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          {/* Header Branding */}
          <View style={styles.headerContainer}>
            <View style={styles.logoIconBox}>
              <Ionicons name="wallet" size={32} color="#ffffff" />
            </View>
            <Text style={styles.appTitle}>VaultExpense</Text>
            <View style={styles.badgeContainer}>
              <Ionicons name="cloud-done" size={11} color="#047857" style={{ marginRight: 4 }} />
              <Text style={styles.badgeText}>FIREBASE AUTH</Text>
            </View>
          </View>

          {/* Auth Card */}
          <View style={styles.authCard}>
            <Text style={styles.cardTitle}>
              {authMode === 'login' && 'Welcome Back'}
              {authMode === 'register' && 'Create Account'}
              {authMode === 'reset' && 'Reset Password'}
            </Text>
            <Text style={styles.cardSubtitle}>
              {authMode === 'login' && 'Sign in with your email and password.'}
              {authMode === 'register' && 'Register a new VaultExpense account.'}
              {authMode === 'reset' && 'Enter your email to receive a password reset link.'}
            </Text>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="warning-outline" size={16} color="#EF4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={16} color="#10B981" />
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            ) : null}

            {authMode === 'register' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. Ivander"
                  placeholderTextColor="#94A3B8"
                  value={username}
                  onChangeText={setUsername}
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.inputField}
                placeholder="you@example.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {authMode !== 'reset' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="••••••••"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={authMode === 'login' ? handleSubmit : undefined}
                />
              </View>
            )}

            {authMode === 'register' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="••••••••"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onSubmitEditing={handleSubmit}
                />
              </View>
            )}

            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}
              disabled={isSubmitting}
              onPress={handleSubmit}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.submitButtonText}>
                    {authMode === 'login' && 'Sign In'}
                    {authMode === 'register' && 'Create Account'}
                    {authMode === 'reset' && 'Send Reset Link'}
                  </Text>
                  <Ionicons
                    name={authMode === 'login' ? 'log-in-outline' : 'arrow-forward'}
                    size={18}
                    color="#FFFFFF"
                    style={{ marginLeft: 8 }}
                  />
                </>
              )}
            </TouchableOpacity>

            {/* Footer Switchers */}
            <View style={styles.footerSwitchContainer}>
              {authMode === 'login' ? (
                <>
                  <TouchableOpacity onPress={() => switchMode('reset')}>
                    <Text style={styles.linkText}>Forgot Password?</Text>
                  </TouchableOpacity>
                  <Text style={styles.dotSeparator}>•</Text>
                  <TouchableOpacity onPress={() => switchMode('register')}>
                    <Text style={styles.linkText}>Register</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={() => switchMode('login')}>
                  <Text style={styles.linkText}>Back to Login</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { justifyContent: 'center', alignItems: 'center' },
  keyboardView: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  headerContainer: { alignItems: 'center', marginBottom: 32 },
  logoIconBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appTitle: { fontSize: 24, fontWeight: 'bold', color: '#1E293B', marginBottom: 10 },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#047857', letterSpacing: 0.5 },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 4,
  },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', marginBottom: 6, textAlign: 'center' },
  cardSubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 22, lineHeight: 18 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { color: '#B91C1C', fontSize: 13, marginLeft: 8, fontWeight: '500', flex: 1 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  successText: { color: '#047857', fontSize: 13, marginLeft: 8, fontWeight: '500', flex: 1 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6, marginLeft: 4 },
  inputField: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1E293B',
  },
  submitButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  footerSwitchContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 18 },
  linkText: { color: '#10B981', fontSize: 13, fontWeight: '600', paddingVertical: 4 },
  dotSeparator: { color: '#94A3B8', marginHorizontal: 8 },
});