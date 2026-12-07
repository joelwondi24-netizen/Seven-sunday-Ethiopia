import React from 'react';
import { AuthUser, PageRoute } from '../types.ts';
import { AdminDashboard } from './admin/AdminDashboard.tsx';

interface AdminPanelProps {
  user?: AuthUser | null;
  onAuthChange?: (user: AuthUser | null) => void;
  onNavigate?: (page: PageRoute) => void;
  onRefreshPublicData: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  user = null,
  onAuthChange = () => {},
  onNavigate = () => {},
  onRefreshPublicData,
  darkMode = false,
  onToggleDarkMode = () => {},
}) => {
  return (
    <AdminDashboard
      user={user}
      onAuthChange={onAuthChange}
      onNavigate={onNavigate}
      onRefreshPublicData={onRefreshPublicData}
      darkMode={darkMode}
      onToggleDarkMode={onToggleDarkMode}
    />
  );
};
