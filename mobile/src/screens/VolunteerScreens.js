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

export const VolunteerDashboardScreen = () => {
  const { session, navigate } = useApp();
  const { isMobile, isTablet } = useResponsive();
  const theme = useTheme();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVolunteerDashboard(session);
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

  const actions = [
    { title: 'Assigned Tasks', screen: 'VolunteerTasks', icon: 'checkbox-outline', color: '#2563eb' },
    { title: 'Browse Issues', screen: 'VolunteerBrowse', icon: 'search-outline', color: '#16a34a' },
    { title: 'Report Progress', screen: 'VolunteerProgress', icon: 'document-text-outline', color: '#d97706' },
    { title: 'Community Events', screen: 'VolunteerEvents', icon: 'calendar-outline', color: '#7c3aed' },
    { title: 'My Activity', screen: 'VolunteerActivity', icon: 'ribbon-outline', color: '#db2777' },
  ];

  return (
    <ResponsiveShell
      title="Volunteer Dashboard"
      subtitle="Manage community tasks, track logged hours, and join civic events"
    >
      {loading || !data ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <>
          <View style={styles.kpiGrid}>
            <MetricCard label="Assigned Tasks" value={data.stats.assigned_tasks} icon="list-outline" accentColor="#2563eb" />
            <MetricCard label="Completed" value={data.stats.completed_tasks} icon="checkmark-done-outline" accentColor="#16a34a" />
            <MetricCard label="Hours Logged" value={data.stats.hours_this_month} icon="time-outline" accentColor="#d97706" />
            <MetricCard label="Impact Score" value={data.stats.impact_score} icon="star-outline" accentColor="#7c3aed" />
          </View>

          <SectionCard title="Volunteer Actions">
            <View style={styles.actionGrid}>
              {actions.map((a) => (
                <TouchableOpacity
                  key={a.screen}
                  onPress={() => navigate(a.screen)}
                  style={[
                    styles.actionCard,
                    {
                      width: isMobile ? '48%' : isTablet ? '31.5%' : '18.8%',
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: `${a.color}20` }]}>
                    <Ionicons name={a.icon} size={22} color={a.color} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.text, textAlign: 'center' }]}>{a.title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </SectionCard>

          <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
            <View style={{ flex: 1.3 }}>
              <SectionCard
                title="Active Tasks"
                rightAction={<OutlineButton title="View All" onPress={() => navigate('VolunteerTasks')} />}
              >
                <View style={{ gap: 10 }}>
                  {data.active_tasks.map((t) => (
                    <View key={t.task_id} style={[styles.itemBox, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}>
                      <View style={styles.rowBetween}>
                        <Badge label={t.status} tone={toneForStatus(t.status)} />
                        <Badge label={t.priority} tone={toneForStatus(t.priority)} />
                      </View>
                      <Text style={[styles.cardTitle, { color: theme.text, marginTop: 6 }]}>{t.title}</Text>
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        {t.location_name} • {t.scheduled_date}
                      </Text>
                    </View>
                  ))}
                </View>
              </SectionCard>
            </View>

            <View style={{ flex: 0.9 }}>
              <SectionCard title="Top Volunteers This Month">
                <View style={{ gap: 10 }}>
                  {data.leaderboard.map((v) => (
                    <View key={v.user_id} style={[styles.itemBox, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}>
                      <View style={styles.rowBetween}>
                        <Text style={{ color: theme.text, fontWeight: '700' }}>
                          #{v.rank} {v.name}
                        </Text>
                        <Badge label={`${v.impact_score} pts`} tone="purple" />
                      </View>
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

export const VolunteerTasksScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [noteTask, setNoteTask] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [detailTask, setDetailTask] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVolunteerTasks(session, {
        status: statusFilter,
        category: categoryFilter,
      });
      setTasks(res.tasks);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, statusFilter, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatus = async (taskId, nextStatus) => {
    try {
      const res = await api.updateVolunteerTaskStatus(session, taskId, nextStatus);
      setToast(res.message);
      await load();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleSaveNote = async () => {
    if (!noteTask || !noteText.trim()) return;
    try {
      await api.addVolunteerTaskNote(session, noteTask.task_id, noteText.trim());
      setToast(`Added note to ${noteTask.title}`);
      setNoteTask(null);
      setNoteText('');
      await load();
    } catch (err) {
      setToast(err.message);
    }
  };

  return (
    <ResponsiveShell title="Assigned Tasks" subtitle="Update progress, add field notes, and manage tasks" showBack>
      <SectionCard>
        <Text style={[styles.label, { color: theme.textMuted }]}>Status</Text>
        <FilterChips options={['All', 'New', 'In Progress', 'Completed']} selected={statusFilter} onSelect={setStatusFilter} />
        <Text style={[styles.label, { color: theme.textMuted, marginTop: 10 }]}>Category</Text>
        <FilterChips options={['All', 'Sanitation', 'Infrastructure', 'Environment', 'Utilities']} selected={categoryFilter} onSelect={setCategoryFilter} />
        {toast && <Text style={{ color: theme.success, fontWeight: '700', marginTop: 10 }}>{toast}</Text>}
      </SectionCard>

      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <View style={{ gap: 12 }}>
          {tasks.map((t) => (
            <SectionCard key={t.task_id} style={{ marginBottom: 0 }}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  <Badge label={t.status} tone={toneForStatus(t.status)} />
                  <Badge label={t.priority} tone={toneForStatus(t.priority)} />
                  <Badge label={t.category} tone="blue" />
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>{t.hours_logged}h logged</Text>
              </View>
              <Text style={[styles.cardTitle, { color: theme.text, marginTop: 8 }]}>{t.title}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 13, marginVertical: 4 }}>{t.description}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12, marginBottom: 10 }}>
                Location: {t.location_name} • Schedule: {t.scheduled_date}
              </Text>
              <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 8 }}>
                {t.status !== 'In Progress' && (
                  <PrimaryButton title="Start Task" icon="play" onPress={() => handleStatus(t.task_id, 'In Progress')} />
                )}
                {t.status !== 'Completed' && (
                  <PrimaryButton
                    title="Mark Complete"
                    icon="checkmark"
                    color="#16a34a"
                    onPress={() => handleStatus(t.task_id, 'Completed')}
                  />
                )}
                <OutlineButton title="Add Note" icon="chatbubble-outline" onPress={() => setNoteTask(t)} />
                <OutlineButton title="Details" icon="eye-outline" onPress={() => setDetailTask(t)} />
              </View>
            </SectionCard>
          ))}
        </View>
      )}

      <Modal visible={!!noteTask} transparent animationType="fade" onRequestClose={() => setNoteTask(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Note — {noteTask && noteTask.title}</Text>
            <TextInput
              style={[styles.input, { minHeight: 90, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
              placeholder="Enter field observation or update..."
              placeholderTextColor={theme.textMuted}
              multiline
              value={noteText}
              onChangeText={setNoteText}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <OutlineButton title="Cancel" onPress={() => setNoteTask(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Save Note" onPress={handleSaveNote} style={{ flex: 1.5 }} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!detailTask} transparent animationType="fade" onRequestClose={() => setDetailTask(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>{detailTask && detailTask.title}</Text>
            <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 10 }}>
              {detailTask && detailTask.description}
            </Text>
            <Text style={[styles.label, { color: theme.text }]}>
              Notes ({(detailTask && detailTask.notes.length) || 0})
            </Text>
            <View style={{ gap: 6, marginBottom: 14 }}>
              {((detailTask && detailTask.notes) || []).map((n, i) => (
                <View key={i} style={[styles.itemBox, { borderColor: theme.border }]}>
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>{n.author}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>{n.note}</Text>
                </View>
              ))}
            </View>
            <PrimaryButton title="Close" onPress={() => setDetailTask(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

export const VolunteerBrowseScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [issues, setIssues] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [distance, setDistance] = useState('10');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVolunteerTasks(session, {
        available_only: true,
        search: search.trim() || undefined,
        category,
        max_distance_km: Number(distance),
      });
      setIssues(res.tasks);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session, search, category, distance]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (taskId) => {
    try {
      const res = await api.acceptVolunteerTask(session, taskId);
      setMsg(res.message);
      await load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <ResponsiveShell title="Browse Available Issues" subtitle="Find and accept community issues near you" showBack>
      <SectionCard title="Find Issues Near You">
        <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 10, marginBottom: 10 }}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
            placeholder="Search by zone or keyword..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <OutlineButton title="Search" icon="search" onPress={load} />
        </View>
        <Text style={[styles.label, { color: theme.textMuted }]}>Category</Text>
        <FilterChips options={['All', 'Sanitation', 'Utilities', 'Environment', 'Infrastructure']} selected={category} onSelect={setCategory} />
        <Text style={[styles.label, { color: theme.textMuted, marginTop: 10 }]}>Max Distance (km)</Text>
        <FilterChips options={['2', '5', '10']} selected={distance} onSelect={setDistance} />
        {msg && <Text style={{ color: theme.success, fontWeight: '700', marginTop: 10 }}>{msg}</Text>}
      </SectionCard>

      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : issues.length === 0 ? (
        <SectionCard>
          <Text style={{ color: theme.textMuted }}>No unassigned issues currently match your filter.</Text>
        </SectionCard>
      ) : (
        <View style={styles.actionGrid}>
          {issues.map((iss) => (
            <View
              key={iss.task_id}
              style={[
                styles.issueCard,
                {
                  width: isMobile ? '100%' : '48.8%',
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Badge label={iss.task_id} tone="blue" />
                <Badge label={iss.priority} tone={toneForStatus(iss.priority)} />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text, marginTop: 8 }]}>{iss.title}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>{iss.description}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12, marginVertical: 6 }}>
                {iss.location_name} • {iss.distance_km} km away • {iss.volunteers_needed} needed
              </Text>
              <PrimaryButton title="Accept This Task" icon="hand-left-outline" onPress={() => handleAccept(iss.task_id)} />
            </View>
          ))}
        </View>
      )}
    </ResponsiveShell>
  );
};

export const VolunteerProgressScreen = () => {
  const { session } = useApp();
  const theme = useTheme();

  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [progressStatus, setProgressStatus] = useState('in-progress');
  const [hoursSpent, setHoursSpent] = useState('2.0');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(true);
  const [msg, setMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getVolunteerTasks(session)
      .then((res) => {
        setTasks(res.tasks);
        if (res.tasks.length > 0) setSelectedTaskId(res.tasks[0].task_id);
      })
      .catch(() => {});
  }, [session]);

  const handleSubmit = async () => {
    if (!selectedTaskId) return;
    if (!confirmed) {
      setMsg('Please confirm your progress report details.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitVolunteerProgress(session, {
        task_id: selectedTaskId,
        progress_status: progressStatus,
        hours_spent: parseFloat(hoursSpent) || 1.0,
        notes: notes.trim(),
      });
      setMsg(`${res.message} (${res.report_id})`);
      setNotes('');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveShell title="Report Progress" subtitle="Log volunteer hours and field updates" showBack>
      <SectionCard title="Submit Progress Report">
        {msg && (
          <View style={[styles.banner, { backgroundColor: theme.successSoft }]}>
            <Text style={{ color: theme.success, fontWeight: '700' }}>{msg}</Text>
          </View>
        )}

        <Text style={[styles.label, { color: theme.text }]}>Select Task</Text>
        <View style={{ marginBottom: 14 }}>
          <FilterChips options={tasks.map((t) => t.task_id)} selected={selectedTaskId} onSelect={setSelectedTaskId} />
          {selectedTaskId ? (
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 6 }}>
              Selected: {(tasks.find((t) => t.task_id === selectedTaskId) || {}).title}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Progress Status</Text>
        <View style={{ marginBottom: 14 }}>
          <FilterChips
            options={['started', 'in-progress', 'almost-done', 'completed']}
            selected={progressStatus}
            onSelect={setProgressStatus}
          />
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Hours Spent</Text>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
          keyboardType="numeric"
          value={hoursSpent}
          onChangeText={setHoursSpent}
        />

        <Text style={[styles.label, { color: theme.text }]}>Progress Notes</Text>
        <TextInput
          style={[styles.input, { minHeight: 90, color: theme.text, borderColor: theme.border, backgroundColor: theme.cardAlt }]}
          placeholder="Describe completed work or materials needed..."
          placeholderTextColor={theme.textMuted}
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Switch value={confirmed} onValueChange={setConfirmed} />
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>Confirm logged hours are accurate</Text>
        </View>

        <PrimaryButton
          title={submitting ? 'Submitting...' : 'Submit Progress Report'}
          icon="checkmark-done"
          disabled={submitting}
          onPress={handleSubmit}
        />
      </SectionCard>
    </ResponsiveShell>
  );
};

export const VolunteerEventsScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVolunteerEvents(session);
      setEvents(res.events);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRegister = async (eventId) => {
    try {
      const res = await api.registerVolunteerEvent(session, eventId);
      setMsg(res.message);
      await load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <ResponsiveShell title="Community Events" subtitle="Join upcoming neighborhood cleanups and workshops" showBack>
      {msg && (
        <SectionCard>
          <Text style={{ color: theme.success, fontWeight: '700' }}>{msg}</Text>
        </SectionCard>
      )}
      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <View style={styles.actionGrid}>
          {events.map((ev) => {
            const pct = Math.round((ev.registered_count / Math.max(1, ev.capacity)) * 100);
            return (
              <View
                key={ev.event_id}
                style={[
                  styles.issueCard,
                  {
                    width: isMobile ? '100%' : '48.8%',
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Badge label={ev.event_date} tone="purple" />
                  <Badge label={ev.category} tone="blue" />
                </View>
                <Text style={[styles.cardTitle, { color: theme.text, marginTop: 8 }]}>{ev.title}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>{ev.description}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                  {ev.time_range} • {ev.location_name}
                </Text>
                <View style={{ marginVertical: 6 }}>
                  <Text style={{ color: theme.textMuted, fontSize: 12, marginBottom: 4 }}>
                    {ev.registered_count} / {ev.capacity} registered
                  </Text>
                  <ProgressBar percent={pct} color="#7c3aed" />
                </View>
                <PrimaryButton
                  title={ev.is_registered ? 'Registered ✓' : 'Register Now'}
                  disabled={ev.is_registered}
                  color={ev.is_registered ? '#16a34a' : '#2563eb'}
                  onPress={() => handleRegister(ev.event_id)}
                />
              </View>
            );
          })}
        </View>
      )}
    </ResponsiveShell>
  );
};

export const VolunteerActivityScreen = () => {
  const { session } = useApp();
  const { isMobile } = useResponsive();
  const theme = useTheme();
  const [data, setData] = useState(null);
  const [certModal, setCertModal] = useState(null);

  useEffect(() => {
    api
      .getVolunteerActivity(session)
      .then(setData)
      .catch(() => {});
  }, [session]);

  return (
    <ResponsiveShell title="My Activity & Certificates" subtitle="Volunteer hours history and earned recognitions" showBack>
      {!data ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <>
          <View style={styles.kpiGrid}>
            <MetricCard label="Total Hours" value={data.stats.total_hours} icon="time-outline" accentColor="#2563eb" />
            <MetricCard label="Tasks Completed" value={data.stats.tasks_completed} icon="checkmark-done-outline" accentColor="#16a34a" />
            <MetricCard label="Events Attended" value={data.stats.events_attended} icon="calendar-outline" accentColor="#7c3aed" />
            <MetricCard label="Impact Score" value={data.stats.impact_score} icon="star-outline" accentColor="#d97706" />
          </View>

          <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <SectionCard title="Monthly Hours Volunteered">
                <BarChartView
                  data={data.monthly_hours.map((m) => ({
                    label: m.month,
                    value: m.hours,
                    color: '#2563eb',
                  }))}
                  unit="h"
                />
              </SectionCard>
            </View>
            <View style={{ flex: 1 }}>
              <SectionCard title="Activity by Category">
                <BarChartView
                  data={Object.entries(data.category_breakdown).map(([k, v]) => ({
                    label: k,
                    value: v,
                    color: '#16a34a',
                  }))}
                />
              </SectionCard>
            </View>
          </View>

          <SectionCard title="My Certificates">
            <View style={styles.actionGrid}>
              {data.certificates.map((cert) => (
                <View
                  key={cert.id}
                  style={[
                    styles.issueCard,
                    {
                      width: isMobile ? '100%' : '32%',
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Ionicons name="ribbon" size={26} color="#d97706" />
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{cert.title}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>Issued: {cert.issued}</Text>
                  <OutlineButton title="View Certificate" onPress={() => setCertModal(cert)} />
                </View>
              ))}
            </View>
          </SectionCard>

          <SectionCard title="Recent Activity Log">
            <View style={{ gap: 8 }}>
              {data.recent_activity.map((r) => (
                <View key={r.id} style={[styles.itemBox, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}>
                  <View style={styles.rowBetween}>
                    <Text style={{ color: theme.text, fontWeight: '700' }}>
                      Task {r.task_id} ({r.progress_status})
                    </Text>
                    <Badge label={`${r.hours_spent} hrs`} tone="green" />
                  </View>
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>{r.notes}</Text>
                </View>
              ))}
            </View>
          </SectionCard>
        </>
      )}

      <Modal visible={!!certModal} transparent animationType="fade" onRequestClose={() => setCertModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border, alignItems: 'center' }]}>
            <Ionicons name="ribbon" size={44} color="#d97706" />
            <Text style={[styles.modalTitle, { color: theme.text, marginTop: 10 }]}>{certModal && certModal.title}</Text>
            <Text style={{ color: theme.textMuted, textAlign: 'center', marginBottom: 16 }}>
              Awarded to {(session && (session.fullName || session.username)) || 'Volunteer'} ({certModal && certModal.issued}) for outstanding community service.
            </Text>
            <PrimaryButton title="Close" onPress={() => setCertModal(null)} />
          </View>
        </View>
      </Modal>
    </ResponsiveShell>
  );
};

const styles = StyleSheet.create({
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  actionCard: { borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center', gap: 8 },
  iconCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  itemBox: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 4 },
  issueCard: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  banner: { padding: 12, borderRadius: 10, marginBottom: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 440, borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
});
