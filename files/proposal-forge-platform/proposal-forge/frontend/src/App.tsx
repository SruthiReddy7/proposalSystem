import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import AppLayout from '@/components/layout/AppLayout';
import LoginPage from '@/components/pages/LoginPage';
import DashboardPage from '@/components/pages/DashboardPage';
import NewProposalPage from '@/components/pages/NewProposalPage';
import UploadPage from '@/components/pages/UploadPage';
import AgentProcessingPage from '@/components/pages/AgentProcessingPage';
import ArchitecturePage from '@/components/pages/ArchitecturePage';
import WBSPage from '@/components/pages/WBSPage';
import BudgetPage from '@/components/pages/BudgetPage';
import RiskDashboardPage from '@/components/pages/RiskDashboardPage';
import ProposalPreviewPage from '@/components/pages/ProposalPreviewPage';
import ExportPage from '@/components/pages/ExportPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore();
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="new" element={<NewProposalPage />} />
        <Route path="projects/:projectId">
          <Route path="upload" element={<UploadPage />} />
          <Route path="agents" element={<AgentProcessingPage />} />
          <Route path="architecture" element={<ArchitecturePage />} />
          <Route path="wbs" element={<WBSPage />} />
          <Route path="budget" element={<BudgetPage />} />
          <Route path="risks" element={<RiskDashboardPage />} />
          <Route path="proposal" element={<ProposalPreviewPage />} />
          <Route path="export" element={<ExportPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
