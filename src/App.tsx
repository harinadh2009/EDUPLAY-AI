import React from 'react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { AchievementsPage } from './pages/AchievementsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { CollaborativePage } from './pages/CollaborativePage';
import { GalaxyPage } from './pages/GalaxyPage';
import { GamePlayPage, GamesHubPage } from './pages/GamesPage';
import { LandingPage } from './pages/LandingPage';
import { LearningTwinPage } from './pages/LearningTwinPage';
import { PassportPage } from './pages/PassportPage';
import { QuestionGeneratorPage } from './pages/QuestionGeneratorPage';
import { RescueMissionPage } from './pages/RescueMissionPage';
import { SpaceMentorPage } from './pages/SpaceMentorPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { AboutPage, AdminPage, SettingsPage } from './pages/SystemPages';
import {
  MissionBuilderPage,
  ParentSummaryPage,
  ReportsPage,
  StudentManagementPage,
  TeacherDashboardPage,
} from './pages/TeacherPages';
import { TopicExplorerPage } from './pages/TopicExplorerPage';

function AppRouter() {
  const { route } = useApp();

  if (route === 'landing') {
    return <LandingPage />;
  }

  let view: React.ReactNode;
  switch (route) {
    case 'auth':
      view = <AuthPage />;
      break;
    case 'dashboard':
      view = <StudentDashboard />;
      break;
    case 'games':
      view = <GamesHubPage />;
      break;
    case 'game-play':
      view = <GamePlayPage />;
      break;
    case 'topics':
      view = <TopicExplorerPage />;
      break;
    case 'galaxy':
      view = <GalaxyPage />;
      break;
    case 'twin':
      view = <LearningTwinPage />;
      break;
    case 'mentor':
      view = <SpaceMentorPage />;
      break;
    case 'rescue':
      view = <RescueMissionPage />;
      break;
    case 'generator':
      view = <QuestionGeneratorPage />;
      break;
    case 'collaborative':
      view = <CollaborativePage />;
      break;
    case 'analytics':
      view = <AnalyticsPage />;
      break;
    case 'achievements':
      view = <AchievementsPage />;
      break;
    case 'passport':
      view = <PassportPage />;
      break;
    case 'teacher':
      view = <TeacherDashboardPage />;
      break;
    case 'students':
      view = <StudentManagementPage />;
      break;
    case 'mission-builder':
      view = <MissionBuilderPage />;
      break;
    case 'parent':
      view = <ParentSummaryPage />;
      break;
    case 'reports':
      view = <ReportsPage />;
      break;
    case 'admin':
      view = <AdminPage />;
      break;
    case 'settings':
      view = <SettingsPage />;
      break;
    case 'about':
      view = <AboutPage />;
      break;
    default:
      view = <StudentDashboard />;
  }

  return (
    <AppShell>
      <div className="animate-page-in">{view}</div>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
