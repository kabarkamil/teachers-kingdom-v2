import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { PrivateTutoringPage } from './pages/PrivateTutoringPage';
import { AuthPage } from './pages/AuthPage';
import { PrivacyAndConsentsPage } from './pages/PrivacyAndConsentsPage';
import { RoleDashboardPage } from './pages/RoleDashboardPage';
import { UnitWorkspacePage } from './pages/UnitWorkspacePage';
import { VocabularyHubPage } from './pages/VocabularyHubPage';
import { KaraokePage } from './pages/KaraokePage';
import { CharadesPage } from './pages/CharadesPage';
import { DijipediPage } from './pages/DijipediPage';
import { QuizCenterPage } from './pages/QuizCenterPage';
import { ExamBankPage } from './pages/ExamBankPage';
import { ArenaPage } from './pages/ArenaPage';
import { PersonalTrainerPage } from './pages/PersonalTrainerPage';
import { TeacherStudioPage } from './pages/TeacherStudioPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { FirstFreeClassPage } from './pages/FirstFreeClassPage';
import { OperationsPage } from './pages/OperationsPage';

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/ogren/:lang/:level/unite/:slug" element={<UnitWorkspacePage />} />
            <Route path="/kelime" element={<VocabularyHubPage />} />
            <Route path="/karaoke" element={<KaraokePage />} />
            <Route path="/scharade" element={<CharadesPage />} />
            <Route path="/dijipedi" element={<DijipediPage />} />
            <Route path="/quiz" element={<QuizCenterPage />} />
            <Route path="/sinav-bankasi" element={<ExamBankPage />} />
            <Route path="/arena" element={<ArenaPage />} />
            <Route path="/egitmen" element={<PersonalTrainerPage />} />
            <Route path="/ozel-ders" element={<PrivateTutoringPage />} />
            <Route path="/first-free-class" element={<FirstFreeClassPage />} />
            <Route path="/operasyon" element={<OperationsPage />} />
            <Route path="/giris" element={<AuthPage mode="login" />} />
            <Route path="/kayit" element={<AuthPage mode="register" />} />
            <Route path="/gizlilik" element={<PrivacyAndConsentsPage />} />
            <Route path="/panel" element={<RoleDashboardPage section="student" />} />
            <Route path="/ogretmen" element={<TeacherStudioPage />} />
            <Route path="/yonetim" element={<AdminPanelPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}
