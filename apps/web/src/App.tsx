import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';

const PrivateTutoringPage = lazy(() =>
  import('./pages/PrivateTutoringPage').then((m) => ({ default: m.PrivateTutoringPage })),
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })),
);
const PrivacyAndConsentsPage = lazy(() =>
  import('./pages/PrivacyAndConsentsPage').then((m) => ({ default: m.PrivacyAndConsentsPage })),
);
const RoleDashboardPage = lazy(() =>
  import('./pages/RoleDashboardPage').then((m) => ({ default: m.RoleDashboardPage })),
);
const UnitWorkspacePage = lazy(() =>
  import('./pages/UnitWorkspacePage').then((m) => ({ default: m.UnitWorkspacePage })),
);
const VocabularyHubPage = lazy(() =>
  import('./pages/VocabularyHubPage').then((m) => ({ default: m.VocabularyHubPage })),
);
const KaraokePage = lazy(() =>
  import('./pages/KaraokePage').then((m) => ({ default: m.KaraokePage })),
);
const CharadesPage = lazy(() =>
  import('./pages/CharadesPage').then((m) => ({ default: m.CharadesPage })),
);
const DijipediPage = lazy(() =>
  import('./pages/DijipediPage').then((m) => ({ default: m.DijipediPage })),
);
const QuizCenterPage = lazy(() =>
  import('./pages/QuizCenterPage').then((m) => ({ default: m.QuizCenterPage })),
);
const ExamBankPage = lazy(() =>
  import('./pages/ExamBankPage').then((m) => ({ default: m.ExamBankPage })),
);
const ArenaPage = lazy(() =>
  import('./pages/ArenaPage').then((m) => ({ default: m.ArenaPage })),
);
const PersonalTrainerPage = lazy(() =>
  import('./pages/PersonalTrainerPage').then((m) => ({ default: m.PersonalTrainerPage })),
);
const TeacherStudioPage = lazy(() =>
  import('./pages/TeacherStudioPage').then((m) => ({ default: m.TeacherStudioPage })),
);
const AdminPanelPage = lazy(() =>
  import('./pages/AdminPanelPage').then((m) => ({ default: m.AdminPanelPage })),
);
const FirstFreeClassPage = lazy(() =>
  import('./pages/FirstFreeClassPage').then((m) => ({ default: m.FirstFreeClassPage })),
);
const OperationsPage = lazy(() =>
  import('./pages/OperationsPage').then((m) => ({ default: m.OperationsPage })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[var(--tk-muted)]">
      Yükleniyor…
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Layout>
          <Suspense fallback={<RouteFallback />}>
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
          </Suspense>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}
