import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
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

export const AnalyticsScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAnalytics(session, range);
      setData(res);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, range]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ResponsiveShell
      title="Analytics Dashboard"
      subtitle="Volume trends, resolution velocity, and department SLA performance"
    >
      <SectionCard>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', gap: 10 }]}>
          <FilterChips options={['24h', '7d', '30d', '90d']} selected={range} onSelect={setRange} />
          <OutlineButton title="Refresh Data" icon="refresh" onPress={load} />
        </View>
      </SectionCard>

      {loading || !data ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <>
          <View style={styles.kpiGrid}>
            <MetricCard
              label="Avg. Resolution Time"
              value={`${data.kpis.avg_resolution_days} days`}
              sublabel="12% faster vs prior period"
              icon="timer-outline"
              accentColor="#2563eb"
            />
            <MetricCard
              label="Satisfaction Rate"
              value={`${data.kpis.satisfaction_rate}%`}
              sublabel="Citizen ratings"
              icon="happy-outline"
              accentColor="#16a34a"
            />
            <MetricCard
              label="Efficiency Score"
              value={`${data.kpis.efficiency_score}%`}
              sublabel={`${data.kpis.total_analyzed} analyzed`}
              icon="speedometer-outline"
              accentColor="#7c3aed"
            />
            <MetricCard
              label="Recurrence Clusters"
              value={data.clusters}
              sublabel="Active hotspots"
              icon="locate-outline"
              accentColor="#d97706"
            />
          </View>

          <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <SectionCard
                title="Complaint Volume Trends"
                subtitle="Blue: New Complaints | Green: Resolved"
              >
                <BarChartView
                  data={data.volume_series.map((v) => ({
                    label: v.label,
                    value: v.new,
                    secondaryValue: v.resolved,
                    color: '#2563eb',
                  }))}
                />
              </SectionCard>
            </View>

            <View style={{ flex: 1 }}>
              <SectionCard title="Department Performance" subtitle="Resolution hours & satisfaction">
                <View style={{ gap: 12 }}>
                  {data.department_performance.map((d) => (
                    <View
                      key={d.department}
                      style={[styles.deptRow, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={{ color: theme.text, fontWeight: '700' }}>{d.department}</Text>
                        <Badge label={`${d.performance_score}% Score`} tone="green" />
                      </View>
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        Handled: {d.handled} • Avg Time: {d.avg_resolution_hours}h • Satisfaction: {d.satisfaction_pct}%
                      </Text>
                      <ProgressBar percent={d.performance_score} color="#2563eb" />
                    </View>
                  ))}
                </View>
              </SectionCard>
            </View>
          </View>
        </>
      )}
    </ResponsiveShell>
  );
};

export const ReportsScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getReports(session);
      setData(res);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await api.generateReport(session, {
        report_type: 'Executive Summary',
        date_range: range,
      });
      await load();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ResponsiveShell
      title="Reports"
      subtitle="Generate executive summaries and inspect category/status breakdowns"
    >
      <SectionCard>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', gap: 10 }]}>
          <FilterChips options={['7d', '30d', '90d', 'YTD']} selected={range} onSelect={setRange} />
          <PrimaryButton
            title={generating ? 'Generating...' : 'Generate & Export Report'}
            icon="document-text-outline"
            disabled={generating}
            onPress={handleGenerate}
          />
        </View>
      </SectionCard>

      {loading || !data ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <>
          <View style={styles.kpiGrid}>
            <MetricCard label="Total Reports" value={data.summary.total_reports} icon="documents-outline" accentColor="#2563eb" />
            <MetricCard label="Generated" value={data.summary.generated} icon="checkmark-done-outline" accentColor="#16a34a" />
            <MetricCard label="Total Complaints" value={data.summary.total_complaints} icon="layers-outline" accentColor="#7c3aed" />
            <MetricCard label="Resolved" value={data.summary.resolved_complaints} icon="shield-checkmark-outline" accentColor="#0d9488" />
          </View>

          <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <SectionCard title="By Category">
                <BarChartView
                  data={Object.entries(data.category_breakdown).map(([k, v]) => ({
                    label: k,
                    value: v,
                    color: '#4f46e5',
                  }))}
                />
              </SectionCard>
            </View>
            <View style={{ flex: 1 }}>
              <SectionCard title="By Status">
                <BarChartView
                  data={Object.entries(data.status_breakdown).map(([k, v]) => ({
                    label: k,
                    value: v,
                    color: k === 'Resolved' ? '#16a34a' : k === 'Escalated' ? '#dc2626' : '#d97706',
                  }))}
                />
              </SectionCard>
            </View>
          </View>

          <SectionCard title="Generated Reports">
            <View style={{ gap: 10 }}>
              {data.reports.map((r) => (
                <View
                  key={r.report_id}
                  style={[styles.deptRow, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>{r.title}</Text>
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        {r.report_id} • {r.report_type} • Range: {r.date_range}
                      </Text>
                    </View>
                    <Badge label={r.status} tone={toneForStatus(r.status)} />
                    <OutlineButton title="View" onPress={() => setSelectedReport(r)} />
                  </View>
                </View>
              ))}
            </View>
          </SectionCard>
        </>
      )}

      <Modal visible={!!selectedReport} transparent animationType="fade" onRequestClose={() => setSelectedReport(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>{selectedReport && selectedReport.title}</Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 10 }}>
              Type: {selectedReport && selectedReport.report_type} • Created: {selectedReport && selectedReport.created_at}
            </Text>
            <View style={[styles.jsonBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
              <Text style={{ color: theme.text, fontSize: 13 }}>
                {JSON.stringify((selectedReport && selectedReport.summary) || {}, null, 2)}
              </Text>
            </View>
            <PrimaryButton title="Close" onPress={() => setSelectedReport(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

export const SettingsScreen = () => {
  const { session, settings, setSettingsLocal } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api
      .getSettings(session)
      .then((res) => {
        setForm(res);
        setSettingsLocal(res);
      })
      .catch(() => {});
  }, [session]);

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.updateSettings(session, form);
      setSettingsLocal(form);
      setMsg(res.message);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveShell
      title="System Settings"
      subtitle="Configure portal branding, SLA thresholds, dark mode, and notification defaults"
    >
      <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
        <View style={{ flex: 1.5 }}>
          <SectionCard title="General & SLA Configuration">
            {msg && (
              <View style={[styles.banner, { backgroundColor: theme.successSoft }]}>
                <Text style={{ color: theme.success, fontWeight: '700' }}>{msg}</Text>
              </View>
            )}

            <Text style={[styles.label, { color: theme.text }]}>Portal Name</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={form.portal_name}
              onChangeText={(v) => setForm({ ...form, portal_name: v })}
            />

            <Text style={[styles.label, { color: theme.text }]}>Portal Tagline</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={form.portal_tagline}
              onChangeText={(v) => setForm({ ...form, portal_tagline: v })}
            />

            <Text style={[styles.label, { color: theme.text }]}>Support Email</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={form.support_email}
              onChangeText={(v) => setForm({ ...form, support_email: v })}
            />

            <Text style={[styles.label, { color: theme.text }]}>Support Phone</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              value={form.support_phone}
              onChangeText={(v) => setForm({ ...form, support_phone: v })}
            />

            <View style={styles.switchRow}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>Dark Mode</Text>
              <Switch
                value={Boolean(form.dark_mode)}
                onValueChange={(v) => {
                  const next = { ...form, dark_mode: v };
                  setForm(next);
                  setSettingsLocal(next);
                }}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>Email Notifications</Text>
              <Switch
                value={Boolean(form.email_notifications)}
                onValueChange={(v) => setForm({ ...form, email_notifications: v })}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>Auto-assign Complaints</Text>
              <Switch
                value={Boolean(form.auto_assign_complaints)}
                onValueChange={(v) => setForm({ ...form, auto_assign_complaints: v })}
              />
            </View>

            <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 10, marginTop: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Normal SLA (hrs)</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  keyboardType="numeric"
                  value={String(form.normal_sla_hours)}
                  onChangeText={(v) => setForm({ ...form, normal_sla_hours: Number(v) || 168 })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>High SLA (hrs)</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  keyboardType="numeric"
                  value={String(form.high_sla_hours)}
                  onChangeText={(v) => setForm({ ...form, high_sla_hours: Number(v) || 72 })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.text }]}>Urgent SLA (hrs)</Text>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                  keyboardType="numeric"
                  value={String(form.urgent_sla_hours)}
                  onChangeText={(v) => setForm({ ...form, urgent_sla_hours: Number(v) || 24 })}
                />
              </View>
            </View>

            <PrimaryButton
              title={saving ? 'Saving...' : 'Save Changes'}
              icon="save-outline"
              disabled={saving}
              onPress={handleSave}
            />
          </SectionCard>
        </View>

        <View style={{ flex: 0.9 }}>
          <SectionCard title="System Information">
            {Object.entries(
              form.system_status || {
                backend_api: 'Operational',
                database: 'Operational',
                ml_services: 'Operational',
                cache: 'Operational',
              }
            ).map(([k, v]) => (
              <View key={k} style={styles.switchRow}>
                <Text style={{ color: theme.text, fontWeight: '600' }}>
                  {k.replace('_', ' ').toUpperCase()}
                </Text>
                <Badge label={v} tone="green" />
              </View>
            ))}
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.border }}>
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                Portal Version: {form.version || '2.0.0'}
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 4 }}>
                Database: SQLite / PostgreSQL (SQLAlchemy)
              </Text>
            </View>
          </SectionCard>
        </View>
      </View>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  deptRow: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 460, borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  jsonBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14 },
  banner: { padding: 12, borderRadius: 10, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
});
