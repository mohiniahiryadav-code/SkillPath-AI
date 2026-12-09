export const routeImporters = {
  '/': () => import('../pages/Landing'),
  '/login': () => import('../pages/Login'),
  '/register': () => import('../pages/Register'),
  '/dashboard': () => import('../pages/Dashboard'),
  '/profile': () => import('../pages/Profile'),
  '/career': () => import('../pages/CareerDiscovery'),
  '/skill-gaps': () => import('../pages/SkillGapDetail'),
  '/learning-path': () => import('../pages/LearningPath'),
  '/study-planner': () => import('../pages/StudyPlanner'),
  '/assessment': () => import('../pages/AssessmentList'),
  '/resume': () => import('../pages/ResumeAnalysis'),
  '/analytics': () => import('../pages/CareerAnalytics'),
  '/simulator': () => import('../pages/CareerSimulator'),
  '/mentor': () => import('../pages/AIMentor'),
  '/projects': () => import('../pages/Projects'),
  '/network': () => import('../pages/Network'),
  '/interview': () => import('../pages/InterviewDashboard'),
  '/interview/setup': () => import('../pages/InterviewSetup'),
  '/admin': () => import('../pages/AdminDashboard'),
  '/admin/proctoring': () => import('../pages/AdminProctoringDashboard'),
};

const prefetched = new Set();

export function prefetchRoute(path) {
  if (!path || prefetched.has(path)) return;
  const loader = routeImporters[path];
  if (loader) {
    prefetched.add(path);
    loader().catch(() => {
      prefetched.delete(path);
    });
  }
}

export function prefetchCoreRoutes() {
  const corePaths = ['/dashboard', '/skill-gaps', '/learning-path', '/study-planner', '/analytics'];
  const run = () => corePaths.forEach((p) => prefetchRoute(p));
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 1200);
  }
}
