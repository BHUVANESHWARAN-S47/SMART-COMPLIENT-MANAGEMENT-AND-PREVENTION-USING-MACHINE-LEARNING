import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { OutlineButton, PrimaryButton, useResponsive, useTheme } from '../components/UI';

export const LandingScreen = () => {
  const { navigate, settings } = useApp();
  const { isMobile, isTablet } = useResponsive();
  const theme = useTheme();
  const [liveStats, setLiveStats] = useState({ total: 1248, resolution_rate: 89, clusters: 3 });

  useEffect(() => {
    api
      .getDashboardSummary(null)
      .then((res) => {
        setLiveStats({
          total: res.stats.total,
          resolution_rate: res.stats.resolution_rate || 89,
          clusters: res.stats.clusters,
        });
      })
      .catch(() => {});
  }, []);

  const features = [
    {
      title: 'Spam Filtering',
      desc: 'TF-IDF + ML classification automatically screens spam and fake submissions before triage.',
      icon: 'shield-checkmark',
      color: '#16a34a',
    },
    {
      title: 'ML Classification',
      desc: 'Instant auto-categorization across Sanitation, Infrastructure, Traffic, Utilities & Safety.',
      icon: 'pricetags',
      color: '#2563eb',
    },
    {
      title: 'Recurrence Detection',
      desc: 'Cosine-similarity clustering groups recurring neighborhood complaints into actionable hotspots.',
      icon: 'sync',
      color: '#7c3aed',
    },
  ];

  const steps = [
    { num: '1', title: 'Submit', desc: 'Report civic issues with GPS coordinates & live AI preview.' },
    { num: '2', title: 'Analyze', desc: 'ML scores spam risk, predicts category, and flags recurrences.' },
    { num: '3', title: 'Route', desc: 'SLA-tracked department forwarding with escalation & undo.' },
    { num: '4', title: 'Resolve', desc: 'Volunteers & officers resolve issues with citizen feedback.' },
  ];

  const statItems = [
    { label: 'Live Tracked Issues', value: `${liveStats.total}` },
    { label: 'Resolution Rate', value: `${liveStats.resolution_rate}%` },
    { label: 'Active Hotspots', value: `${liveStats.clusters}` },
    { label: 'Avg. Response SLA', value: '2.3 days' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.navbar, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View style={styles.brand}>
          <View style={styles.logoBadge}>
            <Ionicons name="shield-checkmark" size={18} color="#fff" />
            <Text style={styles.logoBadgeText}>SC</Text>
          </View>
          <Text style={[styles.brandTitle, { color: theme.text }]} numberOfLines={1}>
            {settings.portal_name}
          </Text>
        </View>
        <View style={styles.navActions}>
          {!isMobile && (
            <OutlineButton title="Register" onPress={() => navigate('Register')} />
          )}
          <PrimaryButton title="Sign In" icon="log-in-outline" onPress={() => navigate('Login')} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.hero, { padding: isMobile ? 22 : 42 }]}>
          <Text style={[styles.heroTitle, { fontSize: isMobile ? 28 : 42 }]}>
            AI-Powered Complaints & Prevention System
          </Text>
          <Text style={[styles.heroSub, { fontSize: isMobile ? 15 : 18 }]}>
            Streamline civic complaint handling with real-time ML classification, spam prevention, recurrence clustering, and volunteer coordination.
          </Text>
          <View style={[styles.heroBtns, { flexDirection: isMobile ? 'column' : 'row' }]}>
            <TouchableOpacity
              onPress={() => navigate('SubmitComplaint')}
              style={styles.heroPrimaryBtn}
            >
              <Ionicons name="paper-plane" size={18} color="#1d4ed8" style={{ marginRight: 8 }} />
              <Text style={styles.heroPrimaryText}>Submit a Complaint</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigate('Login')}
              style={styles.heroSecondaryBtn}
            >
              <Text style={styles.heroSecondaryText}>Sign In to Portal</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.container}>
          <View style={styles.gridWrap}>
            {statItems.map((s) => (
              <View
                key={s.label}
                style={[
                  styles.statBox,
                  {
                    width: isMobile ? '48%' : '23.5%',
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.statVal, { color: theme.primary }]}>{s.value}</Text>
                <Text style={[styles.statLbl, { color: theme.textMuted }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionHeading, { color: theme.text }]}>Intelligent Modules</Text>
          <View style={styles.gridWrap}>
            {features.map((f) => (
              <View
                key={f.title}
                style={[
                  styles.featureCard,
                  {
                    width: isMobile ? '100%' : isTablet ? '48.5%' : '32%',
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={[styles.featureIcon, { backgroundColor: `${f.color}1A` }]}>
                  <Ionicons name={f.icon} size={26} color={f.color} />
                </View>
                <Text style={[styles.featureTitle, { color: theme.text }]}>{f.title}</Text>
                <Text style={[styles.featureDesc, { color: theme.textMuted }]}>{f.desc}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionHeading, { color: theme.text }]}>How It Works</Text>
          <View style={styles.gridWrap}>
            {steps.map((st) => (
              <View
                key={st.num}
                style={[
                  styles.stepCard,
                  {
                    width: isMobile ? '48%' : '23.5%',
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.stepCircle}>
                  <Text style={styles.stepNum}>{st.num}</Text>
                </View>
                <Text style={[styles.featureTitle, { color: theme.text, textAlign: 'center' }]}>
                  {st.title}
                </Text>
                <Text style={[styles.featureDesc, { color: theme.textMuted, textAlign: 'center' }]}>
                  {st.desc}
                </Text>
              </View>
            ))}
          </View>

          <View style={[styles.ctaBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.ctaTitle, { color: theme.text }]}>Ready to Report or Volunteer?</Text>
            <Text style={[styles.featureDesc, { color: theme.textMuted, textAlign: 'center', marginBottom: 16 }]}>
              Create an account as a Citizen, Volunteer, or Administrator to access full tools.
            </Text>
            <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 10 }}>
              <PrimaryButton title="Create Account" icon="person-add-outline" onPress={() => navigate('Register')} />
              <OutlineButton title="Become a Volunteer" icon="people-outline" onPress={() => navigate('BecomeVolunteer')} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  navbar: {
    height: 64,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2563eb',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  logoBadgeText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  brandTitle: { fontSize: 18, fontWeight: '800', flexShrink: 1 },
  navActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scrollContent: { paddingBottom: 40 },
  hero: { backgroundColor: '#2563eb', alignItems: 'center' },
  heroTitle: { color: '#ffffff', fontWeight: '900', textAlign: 'center', maxWidth: 780 },
  heroSub: { color: '#dbeafe', textAlign: 'center', marginTop: 12, maxWidth: 680, lineHeight: 24 },
  heroBtns: { marginTop: 22, gap: 12, alignItems: 'center' },
  heroPrimaryBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroPrimaryText: { color: '#1d4ed8', fontWeight: '800', fontSize: 15 },
  heroSecondaryBtn: {
    borderWidth: 2,
    borderColor: '#ffffff',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  heroSecondaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  container: { maxWidth: 1180, width: '100%', alignSelf: 'center', padding: 16 },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 24 },
  statBox: { borderRadius: 14, borderWidth: 1, padding: 16, alignItems: 'center' },
  statVal: { fontSize: 24, fontWeight: '800' },
  statLbl: { fontSize: 12, fontWeight: '600', marginTop: 4, textAlign: 'center' },
  sectionHeading: { fontSize: 22, fontWeight: '800', marginBottom: 14 },
  featureCard: { borderRadius: 16, borderWidth: 1, padding: 18 },
  featureIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  featureTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  featureDesc: { fontSize: 13, lineHeight: 20 },
  stepCard: { borderRadius: 16, borderWidth: 1, padding: 16, alignItems: 'center' },
  stepCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  stepNum: { color: '#fff', fontWeight: '800', fontSize: 16 },
  ctaBox: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: 'center' },
  ctaTitle: { fontSize: 20, fontWeight: '800', marginBottom: 6, textAlign: 'center' },
});
