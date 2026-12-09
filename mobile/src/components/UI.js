import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1080;
  const isDesktop = width >= 1080;
  return { width, height, isMobile, isTablet, isDesktop };
}

export function useTheme() {
  const { darkMode } = useApp();
  return {
    darkMode,
    bg: darkMode ? '#0f172a' : '#f1f5f9',
    card: darkMode ? '#1e293b' : '#ffffff',
    cardAlt: darkMode ? '#273549' : '#f8fafc',
    border: darkMode ? '#334155' : '#e2e8f0',
    text: darkMode ? '#f8fafc' : '#0f172a',
    textMuted: darkMode ? '#94a3b8' : '#64748b',
    primary: '#2563eb',
    primarySoft: darkMode ? '#1e3a8a' : '#dbeafe',
    indigo: '#4f46e5',
    success: '#16a34a',
    successSoft: darkMode ? '#14532d' : '#dcfce7',
    warning: '#d97706',
    warningSoft: darkMode ? '#78350f' : '#fef3c7',
    danger: '#dc2626',
    dangerSoft: darkMode ? '#7f1d1d' : '#fee2e2',
    purple: '#7c3aed',
    purpleSoft: darkMode ? '#4c1d95' : '#ede9fe',
  };
}

export const SectionCard = ({ title, subtitle, rightAction, children, style }) => {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.sectionCard,
        { backgroundColor: theme.card, borderColor: theme.border },
        style,
      ]}
    >
      {(title || rightAction) && (
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            {title ? <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text> : null}
            {subtitle ? (
              <Text style={[styles.sectionSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
            ) : null}
          </View>
          {rightAction}
        </View>
      )}
      {children}
    </View>
  );
};

export const MetricCard = ({ label, value, sublabel, icon, accentColor }) => {
  const theme = useTheme();
  const { isMobile, isTablet } = useResponsive();
  const basis = isMobile ? '100%' : isTablet ? '48.5%' : '23.8%';

  return (
    <View
      style={[
        styles.metricCard,
        {
          width: basis,
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderLeftWidth: 4,
          borderLeftColor: accentColor,
        },
      ]}
    >
      <View style={styles.metricRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{label}</Text>
          <Text style={[styles.metricValue, { color: theme.text }]}>{value}</Text>
          {sublabel ? (
            <Text style={[styles.metricSub, { color: accentColor }]}>{sublabel}</Text>
          ) : null}
        </View>
        <View style={[styles.metricIconBox, { backgroundColor: `${accentColor}1A` }]}>
          <Ionicons name={icon} size={22} color={accentColor} />
        </View>
      </View>
    </View>
  );
};

export const Badge = ({ label, tone = 'blue' }) => {
  const theme = useTheme();
  const palette = {
    blue: { bg: theme.primarySoft, fg: theme.darkMode ? '#93c5fd' : '#1d4ed8' },
    green: { bg: theme.successSoft, fg: theme.darkMode ? '#86efac' : '#15803d' },
    yellow: { bg: theme.warningSoft, fg: theme.darkMode ? '#fcd34d' : '#b45309' },
    red: { bg: theme.dangerSoft, fg: theme.darkMode ? '#fca5a5' : '#b91c1c' },
    purple: { bg: theme.purpleSoft, fg: theme.darkMode ? '#c4b5fd' : '#6d28d9' },
    gray: { bg: theme.cardAlt, fg: theme.textMuted },
  };
  const colors = palette[tone] || palette.blue;
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, { color: colors.fg }]}>{label}</Text>
    </View>
  );
};

export function toneForStatus(status) {
  const s = (status || '').toLowerCase();
  if (s === 'resolved' || s === 'completed' || s === 'accepted' || s === 'on-track' || s === 'generated') return 'green';
  if (s === 'escalated' || s === 'rejected' || s === 'breached' || s === 'urgent' || s === 'high') return 'red';
  if (s === 'in progress' || s === 'at-risk' || s === 'medium') return 'yellow';
  if (s === 'assigned') return 'purple';
  return 'blue';
}

export const ProgressBar = ({ percent, color = '#2563eb' }) => {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.progressTrack, { backgroundColor: theme.border }]}>
      <View style={[styles.progressFill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
};

export const BarChartView = ({ data, unit = '' }) => {
  const theme = useTheme();
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.value, d.secondaryValue || 0)));

  return (
    <View style={{ gap: 10 }}>
      {data.map((item, idx) => (
        <View key={`${item.label}-${idx}`} style={{ gap: 4 }}>
          <View style={styles.barHeader}>
            <Text style={[styles.barLabel, { color: theme.text }]}>{item.label}</Text>
            <Text style={[styles.barVal, { color: theme.textMuted }]}>
              {item.value}
              {unit}
              {item.secondaryValue !== undefined ? ` / ${item.secondaryValue}${unit}` : ''}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.border, height: 10 }]}>
            <View
              style={{
                height: 10,
                borderRadius: 99,
                width: `${Math.max(4, (item.value / maxVal) * 100)}%`,
                backgroundColor: item.color || '#2563eb',
              }}
            />
          </View>
          {item.secondaryValue !== undefined && (
            <View style={[styles.progressTrack, { backgroundColor: theme.border, height: 7 }]}>
              <View
                style={{
                  height: 7,
                  borderRadius: 99,
                  width: `${Math.max(4, (item.secondaryValue / maxVal) * 100)}%`,
                  backgroundColor: '#16a34a',
                }}
              />
            </View>
          )}
        </View>
      ))}
    </View>
  );
};

export const FilterChips = ({ options, selected, onSelect }) => {
  const theme = useTheme();
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => {
        const active = opt.toLowerCase() === String(selected).toLowerCase();
        return (
          <TouchableOpacity
            key={opt}
            onPress={() => onSelect(opt)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.primary : theme.cardAlt,
                borderColor: active ? theme.primary : theme.border,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? '#ffffff' : theme.text }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export const PrimaryButton = ({ title, onPress, icon, disabled, color = '#2563eb', style }) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    style={[
      styles.primaryBtn,
      { backgroundColor: disabled ? '#94a3b8' : color },
      style,
    ]}
  >
    {icon && <Ionicons name={icon} size={17} color="#ffffff" style={{ marginRight: 6 }} />}
    <Text style={styles.primaryBtnText}>{title}</Text>
  </TouchableOpacity>
);

export const OutlineButton = ({ title, onPress, icon, color, style }) => {
  const theme = useTheme();
  const c = color || theme.primary;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.outlineBtn, { borderColor: c, backgroundColor: theme.card }, style]}
    >
      {icon && <Ionicons name={icon} size={16} color={c} style={{ marginRight: 6 }} />}
      <Text style={[styles.outlineBtnText, { color: c }]}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  sectionSubtitle: { fontSize: 13, marginTop: 2 },
  metricCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricLabel: { fontSize: 13, fontWeight: '600' },
  metricValue: { fontSize: 26, fontWeight: '800', marginTop: 4 },
  metricSub: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  metricIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: { height: '100%', borderRadius: 99 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 13, fontWeight: '600' },
  barVal: { fontSize: 12, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '700' },
});
