import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Badge,
  FilterChips,
  OutlineButton,
  PrimaryButton,
  SectionCard,
  useResponsive,
  useTheme,
} from '../components/UI';

const CATEGORIES = [
  'Sanitation',
  'Infrastructure',
  'Traffic',
  'Public Safety',
  'Utilities',
  'Environment',
  'Other',
];

export const SubmitComplaintScreen = () => {
  const { session, navigate, goBack } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [citizenName, setCitizenName] = useState((session && session.fullName) || '');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [category, setCategory] = useState('Sanitation');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [termsAccepted, setTermsAccepted] = useState(true);

  const [mlPreview, setMlPreview] = useState(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const combined = `${title} ${description}`.trim();
    if (combined.length < 10) {
      setMlPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .predictML({ title, description })
        .then((res) => setMlPreview(res))
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [title, description]);

  const handleUseLocation = async () => {
    setLocating(true);
    setErrorMsg(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission denied. You can enter coordinates manually.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    } catch {
      setLatitude('12.971600');
      setLongitude('77.594600');
    } finally {
      setLocating(false);
    }
  };

  const addAttachment = () => {
    if (!attachmentNote.trim()) return;
    setAttachments((prev) => [...prev, attachmentNote.trim()]);
    setAttachmentNote('');
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      setErrorMsg('Please enter both a complaint title and description.');
      return;
    }
    if (!termsAccepted) {
      setErrorMsg('Please confirm the submission terms.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setResultMsg(null);
    try {
      const created = await api.createComplaint(session, {
        title: title.trim(),
        description: description.trim(),
        category,
        citizen_name: citizenName.trim() || (session && session.fullName) || 'Anonymous',
        contact: contact.trim(),
        attachments,
        location: {
          lat: latitude ? parseFloat(latitude) : 0,
          lon: longitude ? parseFloat(longitude) : 0,
          address: address.trim(),
        },
      });

      const summary = `Submitted ${created.complaint_id} • AI Category: ${created.predicted_class} (${Math.round(
        created.ml_confidence_score * 100
      )}%) • Priority: ${created.priority_level} • Spam Score: ${created.spam_score}${
        created.recurrence_flag ? ` • Cluster: ${created.cluster_id}` : ''
      }`;
      setResultMsg(summary);
      if (Platform.OS !== 'web') {
        Alert.alert('Complaint Submitted', summary);
      }
      setTitle('');
      setDescription('');
      setAttachments([]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveShell
      title="Submit Complaint"
      subtitle="File an issue with GPS tagging and live AI categorization"
      showBack
    >
      <View style={[styles.layout, { flexDirection: isMobile ? 'column' : 'row' }]}>
        <View style={{ flex: 1.5 }}>
          <SectionCard title="Complaint Details">
            {errorMsg && (
              <View style={[styles.banner, { backgroundColor: theme.dangerSoft }]}>
                <Text style={{ color: theme.danger, fontWeight: '600' }}>{errorMsg}</Text>
              </View>
            )}
            {resultMsg && (
              <View style={[styles.banner, { backgroundColor: theme.successSoft }]}>
                <Text style={{ color: theme.success, fontWeight: '700' }}>{resultMsg}</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <PrimaryButton
                    title="Track Status"
                    onPress={() => navigate(session && session.role === 'admin' ? 'Routing' : 'ViewStatus')}
                  />
                </View>
              </View>
            )}

            <View style={[styles.row, { flexDirection: isMobile ? 'column' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Your Name</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  placeholder="Enter your name"
                  placeholderTextColor={theme.textMuted}
                  value={citizenName}
                  onChangeText={setCitizenName}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Contact (Phone / Email)</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  placeholder="Phone or email"
                  placeholderTextColor={theme.textMuted}
                  value={contact}
                  onChangeText={setContact}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Location / Street Address</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              placeholder="e.g. Sector 7 Main Road, Zone A"
              placeholderTextColor={theme.textMuted}
              value={address}
              onChangeText={setAddress}
            />

            <View style={[styles.row, { flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'flex-end' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Latitude</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  placeholder="12.9716"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  value={latitude}
                  onChangeText={setLatitude}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Longitude</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  placeholder="77.5946"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  value={longitude}
                  onChangeText={setLongitude}
                />
              </View>
              <View style={{ marginBottom: 14 }}>
                <OutlineButton
                  title={locating ? 'Locating...' : 'Use GPS'}
                  icon="location-outline"
                  onPress={handleUseLocation}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Category</Text>
            <View style={{ marginBottom: 14 }}>
              <FilterChips options={CATEGORIES} selected={category} onSelect={setCategory} />
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Complaint Title *</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              placeholder="Brief summary of the issue"
              placeholderTextColor={theme.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: theme.text }]}>Detailed Description *</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt },
              ]}
              placeholder="Describe the issue clearly for accurate AI categorization & routing..."
              placeholderTextColor={theme.textMuted}
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />

            <Text style={[styles.label, { color: theme.text }]}>Evidence / Photo References</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                placeholder="Add photo filename or URL reference"
                placeholderTextColor={theme.textMuted}
                value={attachmentNote}
                onChangeText={setAttachmentNote}
              />
              <OutlineButton title="Attach" icon="attach" onPress={addAttachment} />
            </View>
            {attachments.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {attachments.map((att, i) => (
                  <Badge key={`${att}-${i}`} label={att} tone="blue" />
                ))}
              </View>
            )}

            <View style={styles.termsRow}>
              <Switch value={termsAccepted} onValueChange={setTermsAccepted} />
              <Text style={{ color: theme.textMuted, fontSize: 13, flex: 1 }}>
                I confirm this complaint is accurate and genuine.
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <OutlineButton title="Cancel" onPress={goBack} style={{ flex: 1 }} />
              <PrimaryButton
                title={submitting ? 'Submitting...' : 'Submit Complaint'}
                icon="paper-plane"
                disabled={submitting}
                onPress={handleSubmit}
                style={{ flex: 2 }}
              />
            </View>
            {submitting && <ActivityIndicator style={{ marginTop: 10 }} color={theme.primary} />}
          </SectionCard>
        </View>

        <View style={{ flex: 0.9 }}>
          <SectionCard
            title="AI-Powered Assistance"
            subtitle="Real-time ML inference from FastAPI backend"
          >
            {!mlPreview ? (
              <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
                Start typing your complaint title and description (at least 10 characters) to see live ML category prediction, confidence score, and spam screening.
              </Text>
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.aiRow, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>Predicted Category</Text>
                  <Badge label={mlPreview.predicted_class} tone="blue" />
                </View>
                <View style={[styles.aiRow, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>Confidence Score</Text>
                  <Text style={{ color: theme.text, fontWeight: '800' }}>
                    {Math.round(mlPreview.confidence * 100)}%
                  </Text>
                </View>
                <View style={[styles.aiRow, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>Spam Risk Score</Text>
                  <Badge
                    label={`${mlPreview.spam_score} (${mlPreview.is_likely_spam ? 'High Risk' : 'Clean'})`}
                    tone={mlPreview.is_likely_spam ? 'red' : 'green'}
                  />
                </View>
                <OutlineButton
                  title={`Use Suggested "${mlPreview.predicted_class}"`}
                  icon="sparkles-outline"
                  onPress={() => setCategory(mlPreview.predicted_class)}
                />
              </View>
            )}
          </SectionCard>
        </View>
      </View>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  layout: { gap: 16 },
  row: { gap: 12 },
  banner: { padding: 12, borderRadius: 10, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 14,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiRow: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
