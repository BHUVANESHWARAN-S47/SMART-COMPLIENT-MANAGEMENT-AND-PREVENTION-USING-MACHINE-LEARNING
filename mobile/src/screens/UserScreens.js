import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Badge,
  BarChartView,
  FilterChips,
  MetricCard,
  OutlineButton,
  PrimaryButton,
  ProgressBar,
  SectionCard,
  toneForStatus,
  useResponsive,
  useTheme,
} from '../components/UI';

export const UserPortalScreen = () => {
  const { session, navigate } = useApp();
  const { isMobile, isTablet } = useResponsive();
  const theme = useTheme();

  const [userStats, setUserStats] = useState({ my_complaints: 0, resolved: 0, in_progress: 0, impact_score: 85 });
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    api
      .getDashboardSummary(session)
      .then((res) => {
        setUserStats(res.user_stats);
        setRecent(res.recent_complaints);
      })
      .catch(() => {});
  }, [session]);

  const actions = [
    { title: 'Raise Complaint', desc: 'Report local issues with live AI prediction', screen: 'SubmitComplaint', icon: 'alert-circle', color: '#dc2626' },
    { title: 'View Status', desc: 'Track progress & submit resolution feedback', screen: 'ViewStatus', icon: 'search', color: '#2563eb' },
    { title: 'Reports', desc: 'View personal & community complaint analytics', screen: 'UserReports', icon: 'stats-chart', color: '#16a34a' },
    { title: 'Become Volunteer', desc: 'Join community responders and earn impact', screen: 'BecomeVolunteer', icon: 'people', color: '#7c3aed' },
  ];

  return (
    <ResponsiveShell
      title="Welcome to User Portal"
      subtitle="Report civic issues, track resolution progress, and collaborate with your community"
    >
      <View style={styles.kpiGrid}>
        <MetricCard label="My Complaints" value={userStats.my_complaints} icon="document-text-outline" accentColor="#2563eb" />
        <MetricCard label="Resolved" value={userStats.resolved} icon="checkmark-circle-outline" accentColor="#16a34a" />
        <MetricCard label="In Progress" value={userStats.in_progress} icon="time-outline" accentColor="#d97706" />
        <MetricCard label="Impact Score" value={userStats.impact_score} icon="star-outline" accentColor="#7c3aed" />
      </View>

      <SectionCard title="Quick Actions">
        <View style={styles.actionGrid}>
          {actions.map((a) => (
            <TouchableOpacity
              key={a.screen}
              onPress={() => navigate(a.screen)}
              style={[
                styles.actionCard,
                {
                  width: isMobile ? '100%' : isTablet ? '48.5%' : '23.5%',
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: a.color }]}>
                <Ionicons name={a.icon} size={24} color="#ffffff" />
              </View>
              <Text style={[styles.actionTitle, { color: theme.text }]}>{a.title}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12, lineHeight: 18 }}>{a.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SectionCard>

      <SectionCard
        title="Recent Complaints"
        rightAction={<OutlineButton title="View All" onPress={() => navigate('ViewStatus')} />}
      >
        <View style={{ gap: 10 }}>
          {recent.map((c) => (
            <View
              key={c.complaint_id}
              style={[styles.cardItem, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            >
              <View style={styles.rowBetween}>
                <Badge label={c.status} tone={toneForStatus(c.status)} />
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>{c.category}</Text>
              </View>
              <Text style={[styles.actionTitle, { color: theme.text, marginTop: 6 }]}>{c.title}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 13 }} numberOfLines={2}>
                {c.description}
              </Text>
            </View>
          ))}
        </View>
      </SectionCard>
    </ResponsiveShell>
  );
};

export const ViewStatusScreen = () => {
  const { session, navigate } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [detailComplaint, setDetailComplaint] = useState(null);
  const [auditItems, setAuditItems] = useState([]);
  const [feedbackOpenFor, setFeedbackOpenFor] = useState(null);
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getComplaints(session, {
        search: search.trim() || undefined,
        status: statusFilter,
        category: categoryFilter,
        mine_only: true,
      });
      setComplaints(res.complaints);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, search, statusFilter, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetails = async (c) => {
    setDetailComplaint(c);
    try {
      const hist = await api.getComplaintHistory(session, c.complaint_id);
      setAuditItems(hist.audit_trail);
    } catch {
      setAuditItems([]);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackOpenFor) return;
    try {
      const res = await api.submitFeedback(session, feedbackOpenFor.complaint_id, {
        citizen_rating: rating,
        comments,
      });
      setToast(res.message);
      setFeedbackOpenFor(null);
      setComments('');
    } catch (err) {
      setToast(err.message);
    }
  };

  return (
    <ResponsiveShell title="View Complaint Status" subtitle="Track your complaints and submit citizen feedback" showBack>
      <SectionCard>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
          placeholder="Search by ID, title, or address..."
          placeholderTextColor={theme.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Status</Text>
        <FilterChips
          options={['All', 'Pending', 'Assigned', 'In Progress', 'Resolved', 'Escalated']}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />
        <Text style={[styles.filterLabel, { color: theme.textMuted, marginTop: 10 }]}>Category</Text>
        <FilterChips
          options={['All', 'Sanitation', 'Infrastructure', 'Traffic', 'Public Safety', 'Utilities']}
          selected={categoryFilter}
          onSelect={setCategoryFilter}
        />
        {toast && <Text style={{ color: theme.success, fontWeight: '700', marginTop: 10 }}>{toast}</Text>}
      </SectionCard>

      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : complaints.length === 0 ? (
        <SectionCard>
          <Text style={{ color: theme.textMuted, marginBottom: 12 }}>No complaints found matching your filters.</Text>
          <PrimaryButton title="Submit a Complaint" onPress={() => navigate('SubmitComplaint')} />
        </SectionCard>
      ) : (
        <View style={{ gap: 12 }}>
          {complaints.map((c) => {
            const pct = c.status === 'Resolved' ? 100 : c.status === 'In Progress' || c.status === 'Assigned' ? 60 : 25;
            return (
              <SectionCard key={c.complaint_id} style={{ marginBottom: 0 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    <Badge label={c.complaint_id} tone="blue" />
                    <Badge label={c.status} tone={toneForStatus(c.status)} />
                    <Badge label={`AI: ${c.predicted_class}`} tone="purple" />
                  </View>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                    {new Date(c.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <Text style={[styles.actionTitle, { color: theme.text, marginTop: 8 }]}>{c.title}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 13, marginVertical: 6 }}>{c.description}</Text>

                <View style={{ marginVertical: 8 }}>
                  <ProgressBar percent={pct} color={pct === 100 ? '#16a34a' : '#2563eb'} />
                </View>

                <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 8, marginTop: 6 }}>
                  <OutlineButton title="View Details & Timeline" icon="eye-outline" onPress={() => openDetails(c)} />
                  <OutlineButton title="Give Feedback" icon="star-outline" onPress={() => setFeedbackOpenFor(c)} />
                </View>
              </SectionCard>
            );
          })}
        </View>
      )}

      <Modal visible={!!detailComplaint} transparent animationType="fade" onRequestClose={() => setDetailComplaint(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {detailComplaint && detailComplaint.complaint_id} — {detailComplaint && detailComplaint.title}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 10 }}>
              ML Class: {detailComplaint && detailComplaint.predicted_class} (
              {Math.round(((detailComplaint && detailComplaint.ml_confidence_score) || 0) * 100)}%) • Spam Score:{' '}
              {detailComplaint && detailComplaint.spam_score}
            </Text>
            <Text style={[styles.filterLabel, { color: theme.text }]}>Audit Trail</Text>
            <View style={{ gap: 6, marginVertical: 8 }}>
              {auditItems.length === 0 ? (
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>Complaint submitted and queued for review.</Text>
              ) : (
                auditItems.map((a) => (
                  <Text key={a.id} style={{ color: theme.text, fontSize: 12 }}>
                    • {a.action} ({new Date(a.action_time).toLocaleString()})
                  </Text>
                ))
              )}
            </View>
            <PrimaryButton title="Close" onPress={() => setDetailComplaint(null)} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!feedbackOpenFor} transparent animationType="fade" onRequestClose={() => setFeedbackOpenFor(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Rate Resolution — {feedbackOpenFor && feedbackOpenFor.complaint_id}
            </Text>
            <Text style={[styles.filterLabel, { color: theme.text }]}>Rating (1 to 5)</Text>
            <FilterChips options={['1', '2', '3', '4', '5']} selected={String(rating)} onSelect={(v) => setRating(Number(v))} />
            <TextInput
              style={[styles.input, { marginTop: 12, minHeight: 80, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              placeholder="Share your comments..."
              placeholderTextColor={theme.textMuted}
              multiline
              value={comments}
              onChangeText={setComments}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <OutlineButton title="Cancel" onPress={() => setFeedbackOpenFor(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Submit Feedback" onPress={handleFeedbackSubmit} style={{ flex: 1.5 }} />
            </View>
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

export const UserReportsScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();
  const [data, setData] = useState(null);
  const [myComplaints, setMyComplaints] = useState([]);

  useEffect(() => {
    Promise.all([api.getReports(session), api.getComplaints(session, { mine_only: true })])
      .then(([r, c]) => {
        setData(r);
        setMyComplaints(c.complaints);
      })
      .catch(() => {});
  }, [session]);

  const resolvedCount = myComplaints.filter((c) => c.status === 'Resolved').length;
  const successRate = myComplaints.length ? Math.round((resolvedCount / myComplaints.length) * 100) : 0;

  return (
    <ResponsiveShell title="My Reports & Analytics" subtitle="Insights into your submitted complaints" showBack>
      <View style={styles.kpiGrid}>
        <MetricCard label="My Complaints" value={myComplaints.length} icon="folder-open-outline" accentColor="#2563eb" />
        <MetricCard label="Resolved" value={resolvedCount} icon="checkmark-done-outline" accentColor="#16a34a" />
        <MetricCard label="Avg Response" value="2.5d" icon="time-outline" accentColor="#d97706" />
        <MetricCard label="Success Rate" value={`${successRate}%`} icon="trending-up-outline" accentColor="#7c3aed" />
      </View>

      {data && (
        <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
          <View style={{ flex: 1 }}>
            <SectionCard title="Complaints by Status">
              <BarChartView
                data={Object.entries(data.status_breakdown).map(([k, v]) => ({
                  label: k,
                  value: v,
                  color: k === 'Resolved' ? '#16a34a' : '#2563eb',
                }))}
              />
            </SectionCard>
          </View>
          <View style={{ flex: 1 }}>
            <SectionCard title="Complaints by Category">
              <BarChartView
                data={Object.entries(data.category_breakdown).map(([k, v]) => ({
                  label: k,
                  value: v,
                  color: '#7c3aed',
                }))}
              />
            </SectionCard>
          </View>
        </View>
      )}

      <SectionCard title="Complaint History">
        <View style={{ gap: 8 }}>
          {myComplaints.map((c) => (
            <View key={c.complaint_id} style={[styles.cardItem, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}>
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>
                  {c.complaint_id} — {c.title}
                </Text>
                <Badge label={c.status} tone={toneForStatus(c.status)} />
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {c.category} • {new Date(c.created_at).toLocaleDateString()}
              </Text>
            </View>
          ))}
        </View>
      </SectionCard>
    </ResponsiveShell>
  );
};

export const BecomeVolunteerScreen = () => {
  const { session, navigate } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [fullName, setFullName] = useState((session && session.fullName) || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [address, setAddress] = useState('');
  const [interests, setInterests] = useState(['Sanitation', 'Environment']);
  const [availability, setAvailability] = useState('weekends');
  const [experience, setExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const interestOptions = [
    'Sanitation',
    'Infrastructure',
    'Traffic Management',
    'Public Safety',
    'Environment',
    'Community Events',
  ];

  const toggleInterest = (item) => {
    setInterests((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleApply = async () => {
    if (!fullName.trim() || !email.trim() || !phone.trim() || !address.trim() || !motivation.trim()) {
      setResult('Please fill in all required fields.');
      return;
    }
    if (!agreed) {
      setResult('Please accept the volunteer agreement.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.applyVolunteer(session, {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        age: age ? Number(age) : undefined,
        address: address.trim(),
        interests,
        availability,
        experience: experience.trim(),
        motivation: motivation.trim(),
      });
      setResult(`${res.message} (Application ID: ${res.application_id})`);
    } catch (err) {
      setResult(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveShell title="Become a Volunteer" subtitle="Help resolve community issues faster" showBack>
      <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
        <View style={{ flex: 1.5 }}>
          <SectionCard title="Volunteer Application">
            {result && (
              <View style={[styles.banner, { backgroundColor: theme.primarySoft }]}>
                <Text style={{ color: theme.primary, fontWeight: '700' }}>{result}</Text>
                <View style={{ marginTop: 8 }}>
                  <PrimaryButton title="Go to Volunteer Dashboard" onPress={() => navigate('VolunteerDashboard')} />
                </View>
              </View>
            )}

            <Text style={[styles.filterLabel, { color: theme.text }]}>Full Name *</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={fullName}
              onChangeText={setFullName}
            />

            <Text style={[styles.filterLabel, { color: theme.text }]}>Email *</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.filterLabel, { color: theme.text }]}>Phone *</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>
              <View style={{ flex: 0.5 }}>
                <Text style={[styles.filterLabel, { color: theme.text }]}>Age</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  keyboardType="numeric"
                  value={age}
                  onChangeText={setAge}
                />
              </View>
            </View>

            <Text style={[styles.filterLabel, { color: theme.text }]}>Address *</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={address}
              onChangeText={setAddress}
            />

            <Text style={[styles.filterLabel, { color: theme.text }]}>Areas of Interest</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {interestOptions.map((opt) => {
                const active = interests.includes(opt);
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => toggleInterest(opt)}
                    style={[
                      styles.chipBtn,
                      {
                        backgroundColor: active ? theme.primary : theme.cardAlt,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#fff' : theme.text, fontWeight: '600', fontSize: 12 }}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterLabel, { color: theme.text }]}>Availability</Text>
            <View style={{ marginBottom: 12 }}>
              <FilterChips
                options={['weekdays', 'weekends', 'both', 'flexible']}
                selected={availability}
                onSelect={setAvailability}
              />
            </View>

            <Text style={[styles.filterLabel, { color: theme.text }]}>Experience</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={experience}
              onChangeText={setExperience}
            />

            <Text style={[styles.filterLabel, { color: theme.text }]}>Why do you want to volunteer? *</Text>
            <TextInput
              style={[styles.input, { minHeight: 80, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              multiline
              value={motivation}
              onChangeText={setMotivation}
            />

            <View style={styles.switchRow}>
              <Switch value={agreed} onValueChange={setAgreed} />
              <Text style={{ color: theme.textMuted, fontSize: 13, flex: 1 }}>
                I agree to volunteer guidelines and community code of conduct.
              </Text>
            </View>

            <PrimaryButton
              title={submitting ? 'Submitting...' : 'Submit Application'}
              icon="checkmark-circle"
              disabled={submitting}
              onPress={handleApply}
              style={{ marginTop: 12 }}
            />
          </SectionCard>
        </View>

        <View style={{ flex: 0.9 }}>
          <SectionCard title="Community Impact">
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>1,234 Active Volunteers</Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 12 }}>
              5,678 Civic Issues Resolved Together
            </Text>
            <Text style={{ color: theme.text, fontWeight: '700', marginBottom: 6 }}>Volunteer Benefits</Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
              • Official community service certificates{'\n'}
              • Priority participation in civic cleanup & plantation drives{'\n'}
              • Leaderboard recognition & Impact Score rewards
            </Text>
          </SectionCard>
        </View>
      </View>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  actionCard: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 6 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  actionTitle: { fontSize: 15, fontWeight: '700' },
  cardItem: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  filterLabel: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 440, borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  banner: { padding: 12, borderRadius: 10, marginBottom: 14 },
  chipBtn: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
