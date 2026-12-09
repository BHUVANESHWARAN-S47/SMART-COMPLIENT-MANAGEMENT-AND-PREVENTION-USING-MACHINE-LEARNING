import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './src/context/AppContext';
import { LandingScreen } from './src/screens/LandingScreen';
import { LoginScreen, RegisterScreen } from './src/screens/AuthScreens';
import { AdminDashboardScreen } from './src/screens/AdminDashboardScreen';
import { SubmitComplaintScreen } from './src/screens/SubmitComplaintScreen';
import { ClassificationScreen, SpamFilteringScreen } from './src/screens/SpamClassificationScreens';
import { RecurrenceScreen, RoutingScreen } from './src/screens/RecurrenceRoutingScreens';
import { AnalyticsScreen, ReportsScreen, SettingsScreen } from './src/screens/AnalyticsReportsSettingsScreens';
import {
  BecomeVolunteerScreen,
  UserPortalScreen,
  UserReportsScreen,
  ViewStatusScreen,
} from './src/screens/UserScreens';
import {
  VolunteerActivityScreen,
  VolunteerBrowseScreen,
  VolunteerDashboardScreen,
  VolunteerEventsScreen,
  VolunteerProgressScreen,
  VolunteerTasksScreen,
} from './src/screens/VolunteerScreens';

const ScreenRouter = () => {
  const { currentScreen, loadingSession, darkMode } = useApp();

  if (loadingSession) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  let content;
  switch (currentScreen) {
    case 'Landing':
      content = <LandingScreen />;
      break;
    case 'Login':
      content = <LoginScreen />;
      break;
    case 'Register':
      content = <RegisterScreen />;
      break;
    case 'AdminDashboard':
      content = <AdminDashboardScreen />;
      break;
    case 'SubmitComplaint':
      content = <SubmitComplaintScreen />;
      break;
    case 'SpamFiltering':
      content = <SpamFilteringScreen />;
      break;
    case 'Classification':
      content = <ClassificationScreen />;
      break;
    case 'Recurrence':
      content = <RecurrenceScreen />;
      break;
    case 'Routing':
      content = <RoutingScreen />;
      break;
    case 'Analytics':
      content = <AnalyticsScreen />;
      break;
    case 'Reports':
      content = <ReportsScreen />;
      break;
    case 'Settings':
      content = <SettingsScreen />;
      break;
    case 'UserPortal':
      content = <UserPortalScreen />;
      break;
    case 'ViewStatus':
      content = <ViewStatusScreen />;
      break;
    case 'UserReports':
      content = <UserReportsScreen />;
      break;
    case 'BecomeVolunteer':
      content = <BecomeVolunteerScreen />;
      break;
    case 'VolunteerDashboard':
      content = <VolunteerDashboardScreen />;
      break;
    case 'VolunteerTasks':
      content = <VolunteerTasksScreen />;
      break;
    case 'VolunteerBrowse':
      content = <VolunteerBrowseScreen />;
      break;
    case 'VolunteerProgress':
      content = <VolunteerProgressScreen />;
      break;
    case 'VolunteerEvents':
      content = <VolunteerEventsScreen />;
      break;
    case 'VolunteerActivity':
      content = <VolunteerActivityScreen />;
      break;
    default:
      content = <LandingScreen />;
  }

  return (
    <>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      {content}
    </>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <ScreenRouter />
      </AppProvider>
    </SafeAreaProvider>
  );
}
