import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCareerTarget } from '../../context/CareerContext';
import { prefetchRoute, prefetchCoreRoutes } from '../../utils/routePrefetch';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Target, Map, Video, FileCheck, Users, User,
  LogOut, Menu, X, Bell, Search, Compass, Sun, Moon, FileText,
  BarChart3, Bot, FolderKanban, Activity, CalendarDays, Layers, ShieldAlert
} from 'lucide-react';

const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { target } = useCareerTarget();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const searchInputRef = useRef(null);

  const toggleDark = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
  };

  useEffect(() => {
    prefetchCoreRoutes();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navGroups = [
    {
      label: 'Workspace',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, keywords: 'home overview readiness' },
        { name: 'Target Role', path: '/career', icon: Target, keywords: 'company role career' },
        { name: 'Skill Gaps', path: '/skill-gaps', icon: Layers, keywords: 'missing gap proficiency evidence' },
        { name: 'Learning Path', path: '/learning', icon: Map, keywords: 'roadmap courses milestones' },
        { name: 'Study Planner', path: '/study-planner', icon: CalendarDays, keywords: 'schedule calendar tasks' },
      ],
    },
    {
      label: 'Practice & AI',
      items: [
        { name: 'Assessments', path: '/assessment', icon: FileCheck, keywords: 'quiz test proctoring' },
        { name: 'Interviews', path: '/interview', icon: Video, keywords: 'mock interview coding' },
        { name: 'AI Mentor', path: '/ai-mentor', icon: Bot, keywords: 'chat rag syllabus notes' },
        { name: 'Resume', path: '/resume', icon: FileText, keywords: 'pdf extract skills' },
      ],
    },
    {
      label: 'Insights & Network',
      items: [
        { name: 'Analytics', path: '/analytics', icon: BarChart3, keywords: 'charts trends growth' },
        { name: 'Simulator', path: '/career-simulator', icon: Activity, keywords: 'what if projection' },
        { name: 'Projects', path: '/projects', icon: FolderKanban, keywords: 'portfolio build' },
        { name: 'Alumni Network', path: '/network', icon: Users, keywords: 'mentors referrals' },
      ],
    },
  ];

  if (user?.role === 'ADMIN') {
    navGroups.push({
      label: 'Administration',
      items: [
        { name: 'Admin Overview', path: '/admin', icon: LayoutDashboard, keywords: 'batch stats' },
        { name: 'Proctoring Review', path: '/admin/proctoring', icon: ShieldAlert, keywords: 'flags integrity' },
      ],
    });
  }

  const allNavItems = [
    ...navGroups.flatMap((g) => g.items),
    { name: 'Profile', path: '/profile', icon: User, keywords: 'account xp streak skills' },
  ];

  const quickResults = searchQuery.trim()
    ? allNavItems.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.keywords.includes(searchQuery.toLowerCase())
      )
    : [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const activeItem = allNavItems.find((item) => location.pathname.startsWith(item.path));
    return activeItem ? activeItem.name : 'SkillPath AI';
  };

  return (
    <div className="flex h-screen bg-cream overflow-hidden font-sans text-ink">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-forest-dark/50 z-40 lg:hidden backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed lg:static top-0 left-0 h-full w-72 lg:w-[264px] bg-white text-muted z-50 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 border-r border-sage/25 shrink-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="px-5 pt-5 pb-4 border-b border-sage/20 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <Compass size={19} strokeWidth={2.2} />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-forest leading-none">
                  SkillPath AI
                </h1>
                <span className="text-[11px] font-medium text-muted">Career Intelligence</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-muted hover:text-forest hover:bg-sage/10"
            >
              <X size={20} />
            </button>
          </div>

          {target?.roleName && (
            <button
              type="button"
              onClick={() => {
                navigate('/career');
                setSidebarOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-2 bg-sage-light/55 hover:bg-sage-light border border-sage/35 rounded-xl text-xs font-semibold text-forest transition-colors text-left"
            >
              <Target size={13} className="shrink-0 text-forest" />
              <span className="truncate">{target.roleName}</span>
              {target.companyName && (
                <span className="text-muted font-normal truncate">· {target.companyName}</span>
              )}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 custom-scrollbar px-3.5 space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-muted/80 tracking-wide">
                {group.label}
              </p>
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = location.pathname.startsWith(item.path);
                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      onMouseEnter={() => prefetchRoute(item.path)}
                      onFocus={() => prefetchRoute(item.path)}
                      onTouchStart={() => prefetchRoute(item.path)}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all relative group ${
                        isActive
                          ? 'text-forest font-semibold bg-sage-light/70'
                          : 'text-muted font-medium hover:text-forest hover:bg-sage/10'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebarActivePill"
                          className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-forest"
                        />
                      )}
                      <item.icon
                        size={17}
                        strokeWidth={isActive ? 2.2 : 1.8}
                        className={isActive ? 'text-forest' : 'text-muted group-hover:text-forest transition-colors'}
                      />
                      <span className="truncate">{item.name}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="p-3.5 border-t border-sage/20">
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all ${
                isActive
                  ? 'text-forest font-semibold bg-sage-light/70'
                  : 'text-muted font-medium hover:text-forest hover:bg-sage/10'
              }`
            }
          >
            <User size={17} strokeWidth={1.9} />
            <span>Profile &amp; Skills</span>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Command Header */}
        <header className="h-16 bg-cream/85 backdrop-blur-md border-b border-sage/20 flex items-center justify-between px-4 sm:px-6 lg:px-10 shrink-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden text-forest hover:bg-white p-2 rounded-xl border border-sage/30 shadow-xs"
            >
              <Menu size={18} />
            </button>
            <h2 className="text-lg sm:text-xl font-bold text-forest tracking-tight">
              {getPageTitle()}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Quick Jump Search */}
            <div className="relative hidden md:block">
              <div
                className={`flex items-center bg-white border rounded-xl px-3 py-1.5 transition-all ${
                  searchFocused ? 'w-72 border-forest ring-2 ring-forest/10' : 'w-56 border-sage/35'
                }`}
              >
                <Search size={15} className="text-muted shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                  placeholder="Jump to page... (/)"
                  aria-label="Quick navigation search"
                  className="bg-transparent border-none outline-none ml-2 text-xs font-medium w-full placeholder:text-muted/70 text-ink"
                />
              </div>
              {searchFocused && quickResults.length > 0 && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-sage/30 rounded-xl shadow-xl overflow-hidden z-50 py-1">
                  {quickResults.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onMouseDown={() => {
                        navigate(item.path);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-semibold text-ink hover:bg-sage-light/60 flex items-center gap-2.5"
                    >
                      <item.icon size={14} className="text-forest" />
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleDark}
              aria-label="Toggle color theme"
              className="p-2 bg-white border border-sage/35 rounded-xl text-forest hover:border-forest/40 transition-colors"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  setIsProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 bg-white border border-sage/35 rounded-xl text-forest hover:border-forest/40 transition-colors"
              >
                <Bell size={16} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-gold rounded-full" />
              </button>
              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-sage/30 p-3 z-50"
                  >
                    <p className="text-xs font-bold text-forest mb-2">Quick Reminders</p>
                    <div className="space-y-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/skill-gaps');
                          setIsNotifOpen(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-cream/80 hover:bg-sage-light/60 transition-colors"
                      >
                        <p className="font-semibold text-ink">Review Skill Gaps</p>
                        <p className="text-muted text-[11px] mt-0.5">Verify resume skills via adaptive quizzes.</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/study-planner');
                          setIsNotifOpen(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-cream/80 hover:bg-sage-light/60 transition-colors"
                      >
                        <p className="font-semibold text-ink">Check Today&apos;s Study Plan</p>
                        <p className="text-muted text-[11px] mt-0.5">Complete scheduled tasks to earn +25 XP.</p>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(!isProfileOpen);
                  setIsNotifOpen(false);
                }}
                className="flex items-center gap-2.5 p-1 pr-3 bg-white border border-sage/35 rounded-xl hover:border-forest/40 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-forest text-cream flex items-center justify-center font-bold text-xs">
                  {user?.name?.charAt(0) || user?.firstName?.charAt(0) || 'U'}
                </div>
                <span className="hidden sm:block text-xs font-semibold text-ink">
                  {user?.name || user?.firstName || 'Student'}
                </span>
              </button>

              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-sage/30 overflow-hidden z-50 origin-top-right"
                  >
                    <div className="p-3.5 bg-cream/60 border-b border-sage/20">
                      <p className="font-bold text-sm text-ink truncate">
                        {user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Student'}
                      </p>
                      <p className="text-xs text-muted truncate">{user?.email || 'student@skillpath.ai'}</p>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/profile');
                          setIsProfileOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-forest hover:bg-sage/10 rounded-xl transition-colors flex items-center gap-2"
                      >
                        <User size={14} /> My Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/career');
                          setIsProfileOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-forest hover:bg-sage/10 rounded-xl transition-colors flex items-center gap-2"
                      >
                        <Target size={14} /> Target Role
                      </button>
                    </div>
                    <div className="p-1.5 border-t border-sage/20">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 text-xs font-bold text-coral hover:bg-coral/10 rounded-xl transition-colors flex items-center gap-2"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 custom-scrollbar relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="w-full max-w-7xl mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
