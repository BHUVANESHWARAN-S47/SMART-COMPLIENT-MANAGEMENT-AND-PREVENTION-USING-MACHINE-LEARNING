import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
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
  MetricCard,
  OutlineButton,
  PrimaryButton,
  SectionCard,
  toneForStatus,
  useResponsive,
  useTheme,
} from '../components/UI';

export const AdminDashboardScreen = () => {
  const { session, navigate } = useApp();
  const { isMobile, isTablet } = useResponsive();
  const theme = useTheme();

  const [loading, setLoading] = useState(true);
  const [runningML, setRunningML] = useState(false);
  const [pipelineInfo, setPipelineInfo] = useState(null);
  const [pipelineResult, setPipelineResult] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    resolved: 0,
    pending: 0,
    escalated: 0,
    spam_flagged: 0,
    clusters: 0,
    resolution_rate: 0,
  });
  const [categories, setCategories] = useState([]);
  const [recentComplaints, setRecentComplaints] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, mlRes] = await Promise.all([
        api.getDashboardSummary(session),
        api.getMLPipelineStatus(session),
      ]);
      setStats(sumRes.stats);
      setCategories(sumRes.category_breakdown);
      setRecentComplaints(sumRes.recent_complaints);
      setPipelineInfo(mlRes);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunFullPipeline = async () => {
    setRunningML(true);
    try {
      const res = await api.runFullMLPipeline(session);
      setPipelineResult(res);
      await loadData();
    } catch {
      // Ignore
    } finally {
      setRunningML(false);
    }
  };

  const quickModules = [
    { title: 'Submit Complaint', screen: 'SubmitComplaint', icon: 'paper-plane', color: '#2563eb' },
    { title: 'Spam Filtering', screen: 'SpamFiltering', icon: 'shield-checkmark', color: '#16a34a' },
    { title: 'Classification', screen: 'Classification', icon: 'pricetags', color: '#d97706' },
    { title: 'Recurrence', screen: 'Recurrence', icon: 'sync', color: '#7c3aed' },
    { title: 'Routing & SLA', screen: 'Routing', icon: 'git-branch', color: '#dc2626' },
    { title: 'Reports', screen: 'Reports', icon: 'bar-chart', color: '#4f46e5' },
    { title: 'Analytics', screen: 'Analytics', icon: 'trending-up', color: '#db2777' },
    { title: 'Settings', screen: 'Settings', icon: 'settings', color: '#0d9488' },
  ];

  return (
    <ResponsiveShell
      title="Dashboard Overview"
      subtitle="Live metrics, 6-stage ML pipeline orchestration, and quick module navigation"
    >
      <View style={styles.topRow}>
        <PrimaryButton
          title={runningML ? 'Processing All Complaints...' : 'Run Full ML Pipeline'}
          icon="sparkles"
          color="#4f46e5"
          disabled={runningML}
          onPress={handleRunFullPipeline}
        />
        <OutlineButton title="Refresh Live Data" icon="refresh" onPress={loadData} />
        {(loading || runningML) && <ActivityIndicator color={theme.primary} />}
      </View>

      {/* Full ML Pipeline Status Card */}
      {pipelineInfo && (
        <SectionCard
          title="6-Stage ML Pipeline Engine"
          subtitle={`Active Engine: ${pipelineInfo.engine}`}
        >
          <View style={styles.stageWrap}>
            {pipelineInfo.stages.map((st) => (
              <Badge key={st} label={st} tone="purple" />
            ))}
          </View>
          <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 10 }}>
            Processed: {pipelineInfo.stats.total_complaints} complaints • Clean Accepted: {pipelineInfo.stats.clean_accepted} • Spam Rejected: {pipelineInfo.stats.spam_rejected} • Recurring Linked: {pipelineInfo.stats.recurring_linked} • Routed Tickets: {pipelineInfo.stats.routed_tickets}
          </Text>
        </SectionCard>
      )}

      {/* KPI Cards */}
      <View style={styles.kpiGrid}>
        <MetricCard
          label="Total Complaints"
          value={stats.total}
          sublabel={`${stats.resolution_rate}% resolution rate`}
          icon="file-tray-full"
          accentColor="#2563eb"
        />
        <MetricCard
          label="Resolved"
          value={stats.resolved}
          sublabel="Completed cases"
          icon="checkmark-circle"
          accentColor="#16a34a"
        />
        <MetricCard
          label="Pending / Active"
          value={stats.pending}
          sublabel={`${stats.spam_flagged} spam flagged`}
          icon="time"
          accentColor="#d97706"
        />
        <MetricCard
          label="Escalated"
          value={stats.escalated}
          sublabel={`${stats.clusters} recurrence clusters`}
          icon="warning"
          accentColor="#dc2626"
        />
      </View>

      {/* Chart & Recent Complaints */}
      <View style={[styles.twoCol, { flexDirection: isMobile || isTablet ? 'column' : 'row' }]}>
        <View style={{ flex: 1.2 }}>
          <SectionCard title="Complaint Categories" subtitle="Live distribution from database">
            {categories.length === 0 ? (
              <Text style={{ color: theme.textMuted }}>No complaint data yet.</Text>
            ) : (
              <BarChartView
                data={categories.map((c, idx) => ({
                  label: c.category,
                  value: c.count,
                  color: ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0d9488', '#dc2626'][idx % 6],
                }))}
              />
            )}
          </SectionCard>
        </View>

        <View style={{ flex: 1 }}>
          <SectionCard title="Recent Activity" subtitle="Latest citizen complaints">
            {recentComplaints.length === 0 ? (
              <Text style={{ color: theme.textMuted }}>No complaints submitted yet.</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {recentComplaints.map((c) => (
                  <View
                    key={c.complaint_id}
                    style={[styles.activityItem, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  >
                    <View style={styles.activityHeader}>
                      <Text style={[styles.activityTitle, { color: theme.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Badge label={c.status} tone={toneForStatus(c.status)} />
                    </View>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                      {c.complaint_id} • AI: {c.predicted_class} • Spam: {c.spam_score}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>
        </View>
      </View>

      {/* Quick Access Modules */}
      <SectionCard title="Quick Access Modules" subtitle="Navigate to any portal module">
        <View style={styles.moduleGrid}>
          {quickModules.map((m) => (
            <TouchableOpacity
              key={m.screen}
              onPress={() => navigate(m.screen)}
              style={[
                styles.moduleCard,
                {
                  width: isMobile ? '48%' : isTablet ? '31.5%' : '23.5%',
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={[styles.moduleIcon, { backgroundColor: `${m.color}20` }]}>
                <Ionicons name={m.icon} size={22} color={m.color} />
              </View>
              <Text style={[styles.moduleTitle, { color: theme.text }]}>{m.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SectionCard>

      {/* Pipeline Results Trace Modal */}
      <Modal
        visible={!!pipelineResult}
        transparent
        animationType="fade"
        onRequestClose={() => setPipelineResult(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              ML Pipeline Execution Complete
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginBottom: 10 }}>
              Engine: {pipelineResult && pipelineResult.engine}
            </Text>

            {pipelineResult && (
              <>
                <View style={styles.summaryRow}>
                  <Badge label={`Total: ${pipelineResult.total_complaints}`} tone="blue" />
                  <Badge label={`Clean: ${pipelineResult.accepted_clean}`} tone="green" />
                  <Badge label={`Spam Rejected: ${pipelineResult.spam_rejected}`} tone="red" />
                  <Badge label={`Recurring: ${pipelineResult.recurrence_detected}`} tone="purple" />
                  <Badge label={`Auto-Routed: ${pipelineResult.auto_routed}`} tone="yellow" />
                </View>

                <ScrollView style={{ maxHeight: 320, marginVertical: 12 }}>
                  <View style={{ gap: 8 }}>
                    {(pipelineResult.processed_items || []).map((item) => (
                      <View
                        key={item.complaint_id}
                        style={[styles.traceItem, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                      >
                        <View style={styles.activityHeader}>
                          <Text style={{ color: theme.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                            {item.complaint_id} — {item.title}
                          </Text>
                          <Badge label={item.spam_status} tone={toneForStatus(item.spam_status)} />
                        </View>
                        <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4 }}>
                          Class: {item.predicted_class} ({Math.round(item.confidence * 100)}%) • Priority: {item.priority_level} • Dept: {item.recommended_department}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}

            <PrimaryButton title="Done" onPress={() => setPipelineResult(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14 },
  stageWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  twoCol: { gap: 16 },
  activityItem: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 4 },
  activityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  activityTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  moduleGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  moduleCard: { borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center', gap: 8 },
  moduleIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  moduleTitle: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 560, borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  traceItem: { borderWidth: 1, borderRadius: 10, padding: 10 },
});
