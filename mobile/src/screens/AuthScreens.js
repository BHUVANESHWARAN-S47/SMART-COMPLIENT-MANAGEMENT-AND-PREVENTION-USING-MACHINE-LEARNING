import React, { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { FilterChips, OutlineButton, PrimaryButton, useResponsive, useTheme } from '../components/UI';

export const LoginScreen = () => {
  const { navigate, signIn, settings } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (u = username, p = password, r = role) => {
    if (!u.trim() || !p.trim()) {
      setError('Please enter your username and password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.login({ username: u.trim(), password: p, role: r });
      await signIn({
        userId: data.user_id,
        token: data.token,
        role: data.role || r,
        username: data.username || u.trim(),
        fullName: data.full_name || u.trim(),
      });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.scrollCenter, { padding: isMobile ? 16 : 32 }]}>
        <View style={[styles.authCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.headerCenter}>
            <View style={styles.logoBig}>
              <Ionicons name="shield-checkmark" size={28} color="#ffffff" />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{settings.portal_name}</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>Sign in to your account</Text>
          </View>

          {error && (
            <View style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}>
              <Text style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>{error}</Text>
            </View>
          )}

          <Text style={[styles.label, { color: theme.text }]}>Username</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Enter username (e.g. admin, citizen, volunteer)"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />

          <Text style={[styles.label, { color: theme.text }]}>Password</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Enter password"
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={[styles.label, { color: theme.text }]}>Login As</Text>
          <View style={{ marginBottom: 14 }}>
            <FilterChips options={['user', 'volunteer', 'admin']} selected={role} onSelect={setRole} />
          </View>

          <View style={styles.rememberRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Switch value={rememberMe} onValueChange={setRememberMe} />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>Remember me</Text>
            </View>
            <TouchableOpacity onPress={() => navigate('Landing')}>
              <Text style={{ color: theme.primary, fontWeight: '600', fontSize: 13 }}>Back to Home</Text>
            </TouchableOpacity>
          </View>

          <PrimaryButton
            title={loading ? 'Signing In...' : 'Sign In'}
            icon="log-in-outline"
            disabled={loading}
            onPress={() => handleLogin()}
            style={{ marginTop: 10 }}
          />
          {loading && <ActivityIndicator style={{ marginTop: 10 }} color={theme.primary} />}

          <View style={[styles.demoBox, { borderTopColor: theme.border }]}>
            <Text style={[styles.demoLabel, { color: theme.textMuted }]}>Quick Demo Sign-In</Text>
            <View style={styles.demoRow}>
              <OutlineButton title="Citizen" onPress={() => handleLogin('citizen', 'user123', 'user')} style={{ flex: 1 }} />
              <OutlineButton title="Volunteer" onPress={() => handleLogin('volunteer', 'vol123', 'volunteer')} style={{ flex: 1 }} />
              <OutlineButton title="Admin" onPress={() => handleLogin('admin', 'admin123', 'admin')} style={{ flex: 1 }} />
            </View>
          </View>

          <View style={styles.footerLinkRow}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigate('Register')}>
              <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 13 }}>Create one</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export const RegisterScreen = () => {
  const { navigate, signIn } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('user');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !username.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please agree to the Terms of Service.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        username: username.trim(),
        password,
        role,
      });
      await signIn({
        userId: data.user_id,
        token: data.token,
        role: data.role || role,
        username: data.username,
        fullName: data.full_name,
      });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.scrollCenter, { padding: isMobile ? 16 : 32 }]}>
        <View style={[styles.authCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.headerCenter}>
            <View style={styles.logoBig}>
              <Ionicons name="person-add" size={26} color="#ffffff" />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Register to submit and track complaints
            </Text>
          </View>

          {error && (
            <View style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}>
              <Text style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>{error}</Text>
            </View>
          )}

          <Text style={[styles.label, { color: theme.text }]}>Full Name</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Enter full name"
            placeholderTextColor={theme.textMuted}
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={[styles.label, { color: theme.text }]}>Email Address</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Enter email"
            placeholderTextColor={theme.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={[styles.label, { color: theme.text }]}>Phone Number</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Enter phone number"
            placeholderTextColor={theme.textMuted}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <Text style={[styles.label, { color: theme.text }]}>Username</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Choose a username"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />

          <Text style={[styles.label, { color: theme.text }]}>Password</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="At least 6 characters"
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={[styles.label, { color: theme.text }]}>Confirm Password</Text>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Confirm password"
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <Text style={[styles.label, { color: theme.text }]}>Register As</Text>
          <View style={{ marginBottom: 14 }}>
            <FilterChips options={['user', 'volunteer', 'admin']} selected={role} onSelect={setRole} />
          </View>

          <View style={styles.rememberRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Switch value={acceptedTerms} onValueChange={setAcceptedTerms} />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>Agree to Terms & Privacy</Text>
            </View>
          </View>

          <PrimaryButton
            title={loading ? 'Creating Account...' : 'Create Account'}
            icon="checkmark-circle-outline"
            disabled={loading}
            onPress={handleRegister}
            style={{ marginTop: 10 }}
          />

          <View style={styles.footerLinkRow}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigate('Login')}>
              <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 13 }}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  authCard: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  headerCenter: { alignItems: 'center', marginBottom: 20 },
  logoBig: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 14, marginTop: 4, textAlign: 'center' },
  errorBox: { padding: 12, borderRadius: 10, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 14,
  },
  rememberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  demoBox: { marginTop: 20, paddingTop: 16, borderTopWidth: 1 },
  demoLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  demoRow: { flexDirection: 'row', gap: 8 },
  footerLinkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
});
