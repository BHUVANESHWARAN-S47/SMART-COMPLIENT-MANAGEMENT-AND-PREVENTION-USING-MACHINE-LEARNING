import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Badge,
  FilterChips,
  OutlineButton,
  PrimaryButton,
  SectionCard,
  toneForStatus,
  useResponsive,
  useTheme,
} from '../components/UI';

const ALL_CATEGORIES = [
  'Sanitation',
  'Infrastructure',
  'Traffic',
  'Public Safety',
  'Utilities',
  'Environment',
  'Other',
];

export const SpamFilteringScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('All');
  const [loading, setLoading] = useState(true);
  const [runningML, setRunningML] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getComplaints(session, {
        search: search.trim() || undefined,
        spam_only: filterMode === 'Flagged',
      });
      setComplaints(res.complaints);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, search, filterMode]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (complaintId, action) => {
    try {
      const res = await api.updateSpamAction(session, complaintId, action);
      setFeedback(`${complaintId}: ${res.message}`);
      await load();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleRunML = async () => {
    setRunningML(true);
    try {
      const res = await api.runFullMLPipeline(session);
      setFeedback(`ML Pipeline evaluated ${res.total_complaints} complaints (${res.spam_rejected} spam rejected).`);
      await load();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setRunningML(false);
    }
  };

  return (
    <ResponsiveShell
      title="Spam Filtering"
      subtitle="Review ML spam scores and accept or reject flagged complaints"
    >
      <SectionCard>
        <View style={[styles.toolbar, { flexDirection: isMobile ? 'column' : 'row' }]}>
          <TextInput
            style={[styles.searchInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Search complaints by ID, title, or content..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <FilterChips options={['All', 'Flagged']} selected={filterMode} onSelect={setFilterMode} />
          <PrimaryButton
            title={runningML ? 'Running...' : 'Re-scan ML'}
            icon="sparkles"
            color="#4f46e5"
            disabled={runningML}
            onPress={handleRunML}
          />
          <OutlineButton title="Refresh" icon="refresh" onPress={load} />
        </View>
        {feedback && <Text style={{ color: theme.primary, fontWeight: '700', marginTop: 10 }}>{feedback}</Text>}
      </SectionCard>

      <SectionCard title={`Complaints (${complaints.length})`}>
        {loading ? (
          <ActivityIndicator color={theme.primary} />
        ) : complaints.length === 0 ? (
          <Text style={{ color: theme.textMuted }}>No complaints match your filter.</Text>
        ) : (
          <View style={{ gap: 12 }}>
            {complaints.map((c) => {
              const scoreTone = c.spam_score >= 0.7 ? 'red' : c.spam_score >= 0.4 ? 'yellow' : 'green';
              return (
                <View
                  key={c.complaint_id}
                  style={[styles.itemCard, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                >
                  <View style={styles.itemHeader}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.badgeRow}>
                        <Badge label={c.complaint_id} tone="blue" />
                        <Badge label={`Spam: ${c.spam_score}`} tone={scoreTone} />
                        <Badge label={c.spam_status} tone={toneForStatus(c.spam_status)} />
                      </View>
                      <Text style={[styles.itemTitle, { color: theme.text }]}>{c.title}</Text>
                      <Text style={{ color: theme.textMuted, fontSize: 13 }} numberOfLines={2}>
                        {c.description}
                      </Text>
                    </View>
                    <View style={[styles.actionRow, { flexDirection: isMobile ? 'row' : 'column' }]}>
                      <PrimaryButton
                        title="Accept"
                        icon="checkmark"
                        color="#16a34a"
                        onPress={() => handleAction(c.complaint_id, 'accept')}
                      />
                      <PrimaryButton
                        title="Reject"
                        icon="close"
                        color="#dc2626"
                        onPress={() => handleAction(c.complaint_id, 'reject')}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SectionCard>
    </ResponsiveShell>
  );
};

export const ClassificationScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [runningML, setRunningML] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getComplaints(session, { search: search.trim() || undefined });
      setComplaints(res.complaints);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReclassify = async (newCategory) => {
    if (!editingItem) return;
    try {
      await api.updateClassification(session, editingItem.complaint_id, newCategory);
      setFeedback(`Updated ${editingItem.complaint_id} category to ${newCategory}`);
      setEditingItem(null);
      await load();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleRunML = async () => {
    setRunningML(true);
    try {
      const res = await api.runFullMLPipeline(session);
      setFeedback(`ML Pipeline classified all ${res.total_complaints} complaints (${res.reclassified} updated).`);
      await load();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setRunningML(false);
    }
  };

  return (
    <ResponsiveShell
      title="Complaint Classification"
      subtitle="Review ML predicted classes, confidence scores, and override categories"
    >
      <SectionCard>
        <View style={[styles.toolbar, { flexDirection: isMobile ? 'column' : 'row' }]}>
          <TextInput
            style={[styles.searchInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Search complaints..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <PrimaryButton
            title={runningML ? 'Classifying...' : 'Run ML Classifier'}
            icon="sparkles"
            color="#4f46e5"
            disabled={runningML}
            onPress={handleRunML}
          />
          <OutlineButton title="Refresh" icon="refresh" onPress={load} />
        </View>
        {feedback && <Text style={{ color: theme.success, fontWeight: '700', marginTop: 10 }}>{feedback}</Text>}
      </SectionCard>

      <SectionCard title={`Classified Complaints (${complaints.length})`}>
        {loading ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <View style={{ gap: 12 }}>
            {complaints.map((c) => (
              <View
                key={c.complaint_id}
                style={[styles.itemCard, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              >
                <View style={styles.itemHeader}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.badgeRow}>
                      <Badge label={c.complaint_id} tone="blue" />
                      <Badge label={`Predicted: ${c.predicted_class}`} tone="purple" />
                      <Badge
                        label={`Confidence: ${Math.round(c.ml_confidence_score * 100)}%`}
                        tone={c.ml_confidence_score >= 0.85 ? 'green' : 'yellow'}
                      />
                    </View>
                    <Text style={[styles.itemTitle, { color: theme.text }]}>{c.title}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 13 }} numberOfLines={2}>
                      {c.description}
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                      Active Category: {c.category} • Priority: {c.priority_level}
                    </Text>
                  </View>
                  <OutlineButton title="Change Class" icon="create-outline" onPress={() => setEditingItem(c)} />
                </View>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      <Modal visible={!!editingItem} transparent animationType="fade" onRequestClose={() => setEditingItem(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Reclassify {editingItem && editingItem.complaint_id}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 14 }}>
              Select the correct category for "{editingItem && editingItem.title}":
            </Text>
            <View style={{ gap: 8 }}>
              {ALL_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => handleReclassify(cat)}
                  style={[
                    styles.catOption,
                    {
                      borderColor: editingItem && editingItem.predicted_class === cat ? theme.primary : theme.border,
                      backgroundColor: theme.cardAlt,
                    },
                  ]}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <OutlineButton title="Cancel" onPress={() => setEditingItem(null)} style={{ marginTop: 14 }} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  toolbar: { gap: 10, alignItems: 'stretch' },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  itemCard: { borderWidth: 1, borderRadius: 12, padding: 14 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  actionRow: { gap: 8 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 420, borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  catOption: { borderWidth: 1, borderRadius: 10, padding: 12 },
});
