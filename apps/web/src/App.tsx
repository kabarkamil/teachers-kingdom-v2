import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { PrivateTutoringPage } from './pages/PrivateTutoringPage';
import { AuthPage } from './pages/AuthPage';
import { PrivacyAndConsentsPage } from './pages/PrivacyAndConsentsPage';
import { RoleDashboardPage } from './pages/RoleDashboardPage';

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/ozel-ders" element={<PrivateTutoringPage />} />
            <Route path="/giris" element={<AuthPage mode="login" />} />
            <Route path="/kayit" element={<AuthPage mode="register" />} />
            <Route path="/gizlilik" element={<PrivacyAndConsentsPage />} />
            <Route path="/panel" element={<RoleDashboardPage section="student" />} />
            <Route path="/ogretmen" element={<RoleDashboardPage section="teacher" />} />
            <Route path="/yonetim" element={<RoleDashboardPage section="admin" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}
