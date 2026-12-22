import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './services/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { GuestInvitePage } from './pages/GuestInvitePage';
import { HelpPage } from './pages/HelpPage';
import { HomePage } from './pages/HomePage';
import { RsvpDashboardPage } from './pages/RsvpDashboardPage';
import { StudioPage } from './pages/StudioPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/edit/:slug" element={<StudioPage />} />
            <Route path="/i/:slug" element={<GuestInvitePage />} />
            <Route path="/rsvp/:slug" element={<RsvpDashboardPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
