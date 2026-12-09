import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useResponsive, useTheme } from './UI';

function getNavForRole(role) {
  if (role === 'admin') {
    return [
      { label: 'Dashboard', screen: 'AdminDashboard', icon: 'home-outline' },
      { label: 'Submit Complaint', screen: 'SubmitComplaint', icon: 'paper-plane-outline' },
      { label: 'Spam Filtering', screen: 'SpamFiltering', icon: 'shield-checkmark-outline' },
      { label: 'Classification', screen: 'Classification', icon: 'pricetags-outline' },
      { label: 'Recurrence Detection', screen: 'Recurrence', icon: 'sync-outline' },
      { label: 'Routing & Escalation', screen: 'Routing', icon: 'git-branch-outline' },
      { label: 'Reports', screen: 'Reports', icon: 'bar-chart-outline' },
      { label: 'Analytics', screen: 'Analytics', icon: 'trending-up-outline' },
      { label: 'Settings', screen: 'Settings', icon: 'settings-outline' },
    ];
  }
  if (role === 'volunteer') {
    return [
      { label: 'Volunteer Home', screen: 'VolunteerDashboard', icon: 'home-outline' },
      { label: 'Assigned Tasks', screen: 'VolunteerTasks', icon: 'checkbox-outline' },
      { label: 'Browse Issues', screen: 'VolunteerBrowse', icon: 'search-outline' },
      { label: 'Report Progress', screen: 'VolunteerProgress', icon: 'document-text-outline' },
      { label: 'Community Events', screen: 'VolunteerEvents', icon: 'calendar-outline' },
      { label: 'My Activity', screen: 'VolunteerActivity', icon: 'ribbon-outline' },
    ];
  }
  return [
    { label: 'User Portal', screen: 'UserPortal', icon: 'home-outline' },
    { label: 'Raise Complaint', screen: 'SubmitComplaint', icon: 'alert-circle-outline' },
    { label: 'View Status', screen: 'ViewStatus', icon: 'search-outline' },
    { label: 'My Reports', screen: 'UserReports', icon: 'stats-chart-outline' },
    { label: 'Become Volunteer', screen: 'BecomeVolunteer', icon: 'people-outline' },
  ];
}

export const ResponsiveShell = ({ title, subtitle, showBack, children }) => {
  const { session, currentScreen, navigate, goBack, signOut, settings } = useApp();
  const { isDesktop, isMobile } = useResponsive();
  const theme = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const role = (session && session.role) || 'user';
  const navItems = getNavForRole(role);

  const renderNavList = (closeOnPress) => (
    <View style={{ gap: 4 }}>
      {navItems.map((item) => {
        const active = currentScreen === item.screen;
        return (
          <TouchableOpacity
            key={item.screen}
            onPress={() => {
              navigate(item.screen);
              if (closeOnPress) setDrawerOpen(false);
            }}
            style={[
              styles.navItem,
              { backgroundColor: active ? theme.primarySoft : 'transparent' },
            ]}
          >
            <Ionicons
              name={item.icon}
              size={19}
              color={active ? theme.primary : theme.textMuted}
              style={{ marginRight: 10 }}
            />
            <Text
              style={[
                styles.navItemText,
                {
                  color: active ? theme.primary : theme.text,
                  fontWeight: active ? '700' : '500',
                },
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          {!isDesktop && (
            <TouchableOpacity
              onPress={() => setDrawerOpen(true)}
              style={[styles.iconBtn, { backgroundColor: theme.cardAlt }]}
            >
              <Ionicons name="menu" size={22} color={theme.text} />
            </TouchableOpacity>
          )}
          {showBack && (
            <TouchableOpacity
              onPress={goBack}
              style={[styles.iconBtn, { backgroundColor: theme.cardAlt }]}
            >
              <Ionicons name="arrow-back" size={20} color={theme.text} />
            </TouchableOpacity>
          )}
          <View style={styles.logoBox}>
            <Ionicons name="shield-checkmark" size={18} color="#ffffff" />
            <Text style={styles.logoText}>SC</Text>
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text numberOfLines={1} style={[styles.headerTitle, { color: theme.text }]}>
              {settings.portal_name || 'Smart Complaint Portal'}
            </Text>
            {!isMobile && (
              <Text style={[styles.headerRole, { color: theme.textMuted }]}>
                {(session && (session.fullName || session.username)) || 'Guest'} • {role.toUpperCase()}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.rolePill, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.rolePillText, { color: theme.primary }]}>
              {role === 'user' ? 'Citizen' : role.charAt(0).toUpperCase() + role.slice(1)}
            </Text>
          </View>
          <TouchableOpacity onPress={signOut} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={18} color="#ffffff" />
            {!isMobile && <Text style={styles.logoutText}>Logout</Text>}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {isDesktop && (
          <View style={[styles.sidebar, { backgroundColor: theme.card, borderRightColor: theme.border }]}>
            <ScrollView contentContainerStyle={{ padding: 14 }}>
              <Text style={[styles.sidebarSectionLabel, { color: theme.textMuted }]}>
                NAVIGATION
              </Text>
              {renderNavList(false)}
            </ScrollView>
          </View>
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.contentContainer,
            { padding: isMobile ? 14 : 24 },
          ]}
        >
          <View style={styles.pageTitleWrap}>
            <Text style={[styles.pageTitle, { color: theme.text }]}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.pageSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
            ) : null}
          </View>
          {children}
        </ScrollView>
      </View>

      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerBackdrop}>
          <View style={[styles.drawerPanel, { backgroundColor: theme.card }]}>
            <View style={[styles.drawerHeader, { borderBottomColor: theme.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.logoBox}>
                  <Ionicons name="shield-checkmark" size={18} color="#ffffff" />
                  <Text style={styles.logoText}>SC</Text>
                </View>
                <View>
                  <Text style={[styles.headerTitle, { color: theme.text }]}>Menu</Text>
                  <Text style={[styles.headerRole, { color: theme.textMuted }]}>
                    {(session && session.username) || 'Guest'} ({role})
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 14 }}>
              {renderNavList(true)}
            </ScrollView>
          </View>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    height: 62,
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563eb',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  logoText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerRole: { fontSize: 11, fontWeight: '600' },
  rolePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  rolePillText: { fontSize: 12, fontWeight: '700' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  body: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 248, borderRightWidth: 1 },
  sidebarSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  navItemText: { fontSize: 14 },
  contentContainer: { maxWidth: 1220, width: '100%', alignSelf: 'center' },
  pageTitleWrap: { marginBottom: 18 },
  pageTitle: { fontSize: 24, fontWeight: '800' },
  pageSubtitle: { fontSize: 14, marginTop: 4 },
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  drawerPanel: { width: 280, maxWidth: '82%', height: '100%' },
  drawerHeader: {
    padding: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
