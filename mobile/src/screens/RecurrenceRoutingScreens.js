import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Badge,
  BarChartView,
  FilterChips,
  OutlineButton,
  PrimaryButton,
  ProgressBar,
  SectionCard,
  toneForStatus,
  useResponsive,
  useTheme,
} from '../components/UI';

export const RecurrenceScreen = () => {
  const { session } = useApp();
  const { isMobile, isTablet } = useResponsive();
  const theme = useTheme();

  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCluster, setSelectedCluster] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getClusters(session);
      setClusters(res.clusters);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ResponsiveShell
      title="Recurrence Detection"
      subtitle="TF-IDF similarity clusters and hotspot pattern analysis"
    >
      <View style={{ marginBottom: 14, flexDirection: 'row', gap: 10 }}>
        <OutlineButton title="Refresh Clusters" icon="refresh" onPress={load} />
      </View>

      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <>
          <View style={styles.clusterGrid}>
            {clusters.map((cl) => (
              <View
                key={cl.cluster_id}
                style={[
                  styles.clusterCard,
                  {
                    width: isMobile ? '100%' : isTablet ? '48.5%' : '32%',
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Badge label={cl.cluster_id} tone="blue" />
                  <Badge label={`${cl.severity} Severity`} tone={toneForStatus(cl.severity)} />
                </View>
                <Text style={[styles.clusterTitle, { color: theme.text }]}>{cl.title}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  Location: {cl.location_name}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  Category: {cl.category} • Count: {cl.complaint_count}
                </Text>
                <View style={{ marginTop: 10 }}>
                  <OutlineButton
                    title="View AI Pattern Details"
                    icon="analytics-outline"
                    onPress={() => setSelectedCluster(cl)}
                  />
                </View>
              </View>
            ))}
          </View>

          <SectionCard title="Complaint Hotspot Density" subtitle="Cluster volume comparison by zone">
            <BarChartView
              data={clusters.map((c) => ({
                label: `${c.cluster_id} (${c.location_name})`,
                value: c.complaint_count,
                color: c.severity === 'High' ? '#dc2626' : c.severity === 'Medium' ? '#d97706' : '#16a34a',
              }))}
              unit=" reports"
            />
          </SectionCard>
        </>
      )}

      <Modal
        visible={!!selectedCluster}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCluster(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {selectedCluster && selectedCluster.cluster_id} — {selectedCluster && selectedCluster.title}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 12 }}>
              {selectedCluster && selectedCluster.pattern_summary}
            </Text>
            <Text style={[styles.subHeading, { color: theme.text }]}>Recommended Actions</Text>
            <View style={{ gap: 6, marginBottom: 16 }}>
              {((selectedCluster && selectedCluster.recommended_actions) || []).map((act, i) => (
                <Text key={i} style={{ color: theme.text, fontSize: 13 }}>
                  • {act}
                </Text>
              ))}
            </View>
            <PrimaryButton title="Close" onPress={() => setSelectedCluster(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

export const RoutingScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [forwards, setForwards] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toastForward, setToastForward] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [department, setDepartment] = useState('Public Works');
  const [officerName, setOfficerName] = useState('Rajesh Kumar');
  const [priority, setPriority] = useState('High');
  const [remarks, setRemarks] = useState('');
  const [historyData, setHistoryData] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fwdRes, cmpRes] = await Promise.all([
        api.getForwards(session),
        api.getComplaints(session, { search: search.trim() || undefined }),
      ]);
      setForwards(fwdRes.forwards);
      setComplaints(cmpRes.complaints);
      if (!selectedComplaintId && cmpRes.complaints.length > 0) {
        setSelectedComplaintId(cmpRes.complaints[0].complaint_id);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, search, selectedComplaintId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleForwardSubmit = async () => {
    if (!selectedComplaintId) return;
    try {
      const created = await api.forwardComplaint(session, {
        complaint_id: selectedComplaintId,
        recipient_department: department,
        recipient_officer_id: 'OFF-101',
        recipient_officer_name: officerName || 'Assigned Officer',
        remarks: remarks || 'Routed via admin portal',
        follow_up_date: new Date(Date.now() + 2 * 86400000).toISOString(),
        priority_level: priority,
      });
      setAssignOpen(false);
      setToastForward(created);
      setFeedback(`Forwarded ${created.complaint_id} to ${created.recipient_department}`);
      await load();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleUndo = async () => {
    if (!toastForward) return;
    try {
      const res = await api.undoForward(session, toastForward.forward_id);
      setFeedback(res.message);
      setToastForward(null);
      await load();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleEscalate = async (complaintId) => {
    try {
      const res = await api.escalateComplaint(session, complaintId);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const openHistory = async (complaintId) => {
    try {
      const res = await api.getComplaintHistory(session, complaintId);
      setHistoryData({ complaintId, audits: res.audit_trail });
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <ResponsiveShell
      title="Routing & Escalation"
      subtitle="Department assignment, SLA deadline tracking, escalation, and 5-min undo"
    >
      <SectionCard>
        <View style={[styles.toolbar, { flexDirection: isMobile ? 'column' : 'row' }]}>
          <TextInput
            style={[styles.searchInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Search complaints or departments..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <PrimaryButton title="New Assignment" icon="send" onPress={() => setAssignOpen(true)} />
          <OutlineButton title="Refresh" icon="refresh" onPress={load} />
        </View>

        {feedback && <Text style={{ color: theme.primary, fontWeight: '700', marginTop: 10 }}>{feedback}</Text>}

        {toastForward && (
          <View style={[styles.undoBanner, { backgroundColor: theme.warningSoft }]}>
            <Text style={{ color: theme.text, fontWeight: '700', flex: 1 }}>
              Assigned {toastForward.complaint_id} to {toastForward.recipient_department}. Undo available for 5 mins.
            </Text>
            <PrimaryButton title="Undo" color="#d97706" onPress={handleUndo} />
          </View>
        )}
      </SectionCard>

      <SectionCard title={`Active Routings (${forwards.length})`}>
        {loading ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <View style={{ gap: 12 }}>
            {forwards.map((f) => {
              const slaPct = f.sla_status === 'Resolved' ? 100 : f.sla_status === 'At-Risk' ? 82 : 42;
              const slaColor = f.sla_status === 'At-Risk' || f.sla_status === 'Breached' ? '#dc2626' : '#16a34a';
              return (
                <View
                  key={f.forward_id}
                  style={[styles.forwardCard, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      <Badge label={f.complaint_id} tone="blue" />
                      <Badge label={f.priority_level} tone={toneForStatus(f.priority_level)} />
                      <Badge label={f.sla_status} tone={toneForStatus(f.sla_status)} />
                      <Badge label={f.status} tone={toneForStatus(f.status)} />
                    </View>
                  </View>

                  <Text style={[styles.clusterTitle, { color: theme.text, marginTop: 6 }]}>
                    {f.complaint_title || f.complaint_id}
                  </Text>
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                    Dept: {f.recipient_department} • Officer: {f.recipient_officer_name}
                  </Text>
                  <View style={{ marginVertical: 8 }}>
                    <ProgressBar percent={slaPct} color={slaColor} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <OutlineButton
                      title="Escalate"
                      icon="arrow-up-circle-outline"
                      color="#dc2626"
                      onPress={() => handleEscalate(f.complaint_id)}
                    />
                    <OutlineButton title="Audit History" icon="list-outline" onPress={() => openHistory(f.complaint_id)} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SectionCard>

      <Modal visible={assignOpen} transparent animationType="fade" onRequestClose={() => setAssignOpen(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollCenter}>
            <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Assign & Forward Complaint</Text>

              <Text style={[styles.label, { color: theme.text }]}>Select Complaint</Text>
              <View style={{ marginBottom: 12 }}>
                <FilterChips
                  options={complaints.slice(0, 6).map((c) => c.complaint_id)}
                  selected={selectedComplaintId}
                  onSelect={setSelectedComplaintId}
                />
              </View>

              <Text style={[styles.label, { color: theme.text }]}>Department</Text>
              <View style={{ marginBottom: 12 }}>
                <FilterChips
                  options={['Public Works', 'Sanitation', 'Traffic Engineering', 'Utilities']}
                  selected={department}
                  onSelect={setDepartment}
                />
              </View>

              <Text style={[styles.label, { color: theme.text }]}>Priority Level</Text>
              <View style={{ marginBottom: 12 }}>
                <FilterChips options={['Normal', 'High', 'Urgent']} selected={priority} onSelect={setPriority} />
              </View>

              <Text style={[styles.label, { color: theme.text }]}>Officer Name</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                value={officerName}
                onChangeText={setOfficerName}
              />

              <Text style={[styles.label, { color: theme.text }]}>Remarks</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                placeholder="Routing instructions..."
                placeholderTextColor={theme.textMuted}
                value={remarks}
                onChangeText={setRemarks}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <OutlineButton title="Cancel" onPress={() => setAssignOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Forward Now" icon="send" onPress={handleForwardSubmit} style={{ flex: 1.5 }} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!historyData} transparent animationType="fade" onRequestClose={() => setHistoryData(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Audit Trail — {historyData && historyData.complaintId}
            </Text>
            {((historyData && historyData.audits) || []).length === 0 ? (
              <Text style={{ color: theme.textMuted, marginBottom: 14 }}>No audit records yet.</Text>
            ) : (
              <View style={{ gap: 8, marginBottom: 16 }}>
                {historyData.audits.map((a) => (
                  <View key={a.id} style={[styles.auditItem, { borderColor: theme.border }]}>
                    <Text style={{ color: theme.text, fontWeight: '700' }}>{a.action}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                      {new Date(a.action_time).toLocaleString()}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <PrimaryButton title="Close" onPress={() => setHistoryData(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  clusterGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  clusterCard: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clusterTitle: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  toolbar: { gap: 10, alignItems: 'stretch' },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  undoBanner: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  forwardCard: { borderWidth: 1, borderRadius: 12, padding: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalScrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '100%', maxWidth: 460, alignSelf: 'center', borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  subHeading: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 12,
  },
  auditItem: { borderWidth: 1, borderRadius: 8, padding: 10 },
});
