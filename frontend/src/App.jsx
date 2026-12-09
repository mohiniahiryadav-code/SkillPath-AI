import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CareerProvider } from './context/CareerContext';
import AppLayout from './components/layout/AppLayout';

// Lazy-loaded pages for optimal code splitting
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const CareerDiscovery = lazy(() => import('./pages/CareerDiscovery'));
const SkillGapDetail = lazy(() => import('./pages/SkillGapDetail'));
const LearningPath = lazy(() => import('./pages/LearningPath'));
const StudyPlanner = lazy(() => import('./pages/StudyPlanner'));
const AssessmentList = lazy(() => import('./pages/AssessmentList'));
const AssessmentActive = lazy(() => import('./pages/AssessmentActive'));
const ProctoredAssessment = lazy(() => import('./pages/ProctoredAssessment'));
const AssessmentResult = lazy(() => import('./pages/AssessmentResult'));
const ResumeAnalysis = lazy(() => import('./pages/ResumeAnalysis'));
const CareerAnalytics = lazy(() => import('./pages/CareerAnalytics'));
const CareerSimulator = lazy(() => import('./pages/CareerSimulator'));
const AIMentor = lazy(() => import('./pages/AIMentor'));
const Projects = lazy(() => import('./pages/Projects'));
const Network = lazy(() => import('./pages/Network'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminProctoringDashboard = lazy(() => import('./pages/AdminProctoringDashboard'));
const InterviewDashboard = lazy(() => import('./pages/InterviewDashboard'));
const InterviewSetup = lazy(() => import('./pages/InterviewSetup'));
const InterviewActive = lazy(() => import('./pages/InterviewActive'));
const InterviewResult = lazy(() => import('./pages/InterviewResult'));

const PageLoader = () => (
  <div className="flex h-full min-h-[60vh] items-center justify-center bg-cream">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-forest/20 border-t-forest rounded-full animate-spin" />
      <span className="text-xs font-medium text-muted">Loading workspace...</span>
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-cream">
        <div className="w-8 h-8 border-2 border-forest/20 border-t-forest rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" />;
  return <AppLayout>{children}</AppLayout>;
};

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3200,
          style: {
            background: '#123F36',
            color: '#F7F6F1',
            borderRadius: '14px',
            border: '1px solid rgba(143, 184, 170, 0.35)',
            fontSize: '13px',
            fontWeight: 600,
            padding: '10px 14px',
          },
          success: { iconTheme: { primary: '#E3B341', secondary: '#123F36' } },
        }}
      />
      <AuthProvider>
        <CareerProvider>
          <Router>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/career" element={<ProtectedRoute><CareerDiscovery /></ProtectedRoute>} />
                <Route path="/skill-gaps" element={<ProtectedRoute><SkillGapDetail /></ProtectedRoute>} />
                <Route path="/learning" element={<ProtectedRoute><LearningPath /></ProtectedRoute>} />
                <Route path="/study-planner" element={<ProtectedRoute><StudyPlanner /></ProtectedRoute>} />
                <Route path="/assessment" element={<ProtectedRoute><AssessmentList /></ProtectedRoute>} />
                <Route path="/assessment/:id" element={<ProtectedRoute><AssessmentActive /></ProtectedRoute>} />
                <Route path="/assessment/:id/proctored" element={<ProtectedRoute><ProctoredAssessment /></ProtectedRoute>} />
                <Route path="/assessment/:id/result" element={<ProtectedRoute><AssessmentResult /></ProtectedRoute>} />
                <Route path="/resume" element={<ProtectedRoute><ResumeAnalysis /></ProtectedRoute>} />
                <Route path="/analytics" element={<ProtectedRoute><CareerAnalytics /></ProtectedRoute>} />
                <Route path="/career-simulator" element={<ProtectedRoute><CareerSimulator /></ProtectedRoute>} />
                <Route path="/ai-mentor" element={<ProtectedRoute><AIMentor /></ProtectedRoute>} />
                <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
                <Route path="/network" element={<ProtectedRoute><Network /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/proctoring" element={<ProtectedRoute><AdminProctoringDashboard /></ProtectedRoute>} />
                <Route path="/interview" element={<ProtectedRoute><InterviewDashboard /></ProtectedRoute>} />
                <Route path="/interview/setup" element={<ProtectedRoute><InterviewSetup /></ProtectedRoute>} />
                <Route path="/interview/:id/active" element={<ProtectedRoute><InterviewActive /></ProtectedRoute>} />
                <Route path="/interview/:id/result" element={<ProtectedRoute><InterviewResult /></ProtectedRoute>} />
              </Routes>
            </Suspense>
          </Router>
        </CareerProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
