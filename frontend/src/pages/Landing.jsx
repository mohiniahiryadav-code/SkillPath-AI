import { Suspense, lazy, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Brain, Target, Users, CalendarDays, ChevronRight, Activity,
  Compass, TrendingUp, Shield, Bot, ArrowRight, CheckCircle2, Layers
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/api.js';
import { prefetchRoute } from '../utils/routePrefetch';

gsap.registerPlugin(ScrollTrigger);

const SkillPathCanvas = lazy(() => import('../components/three/SkillPathCanvas'));

const FEATURES = [
  {
    icon: Layers,
    title: 'Evidence-Aware Skill Gaps',
    description: 'Weights verified assessments (1.0), self-declared (0.5), and resume claims (0.3) against real job role benchmarks.',
  },
  {
    icon: CalendarDays,
    title: 'Topological Study Planner',
    description: 'Schedules daily Learn, Revise, and Quiz tasks ordered by skill prerequisites and your available study hours.',
  },
  {
    icon: Bot,
    title: 'RAG-Grounded AI Mentor',
    description: 'Upload PDF or TXT course syllabi and get coaching answers with transparent document citations.',
  },
  {
    icon: Activity,
    title: 'What-If Career Simulator',
    description: 'Simulate targeted skill improvements and preview projected readiness and weeks-to-hire in real time.',
  },
  {
    icon: Shield,
    title: 'AI-Proctored Assessments',
    description: 'Adaptive quizzes with webcam and tab-switch monitoring plus automatic remediation labs below 60%.',
  },
  {
    icon: Users,
    title: 'Alumni Mentorship Network',
    description: 'Connect with verified alumni engineers at target companies for mentorship and interview preparation.',
  },
];

const WORKFLOW = [
  { step: '01', icon: Brain, label: 'Parse & Profile', desc: 'Extract skills from your PDF resume or self-declare baseline.' },
  { step: '02', icon: Target, label: 'Diagnose Gaps', desc: 'Benchmark against target roles with evidence-weighted scoring.' },
  { step: '03', icon: CalendarDays, label: 'Execute Plan', desc: 'Follow your prerequisite-ordered Study Planner and Learning Path.' },
  { step: '04', icon: TrendingUp, label: 'Verify & Track', desc: 'Prove mastery in adaptive quizzes and mock interviews.' },
];

export default function Landing() {
  const { user } = useAuth();
  const rootRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 24,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.from('.feature-card', {
        scrollTrigger: {
          trigger: '.features-grid',
          start: 'top 82%',
        },
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power2.out',
      });

      gsap.from('.workflow-step', {
        scrollTrigger: {
          trigger: '.workflow-grid',
          start: 'top 84%',
        },
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.09,
        ease: 'power2.out',
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const healthUrl = `${API_URL.replace(/\/api$/, '')}/health`;
    fetch(healthUrl, { mode: 'cors' }).catch(() => {});
    const t = setTimeout(() => {
      prefetchRoute('/login');
      prefetchRoute('/dashboard');
    }, 800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-cream text-ink overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-cream/85 backdrop-blur-md border-b border-sage/25">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center shadow-xs">
              <Compass size={19} strokeWidth={2.2} />
            </div>
            <span className="font-display font-extrabold text-lg text-forest tracking-tight">
              SkillPath AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted">
            <a href="#features" className="hover:text-forest transition-colors">Platform</a>
            <a href="#workflow" className="hover:text-forest transition-colors">How it works</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-forest text-cream text-sm font-semibold hover:bg-forest-dark transition-colors flex items-center gap-1.5"
              >
                Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-forest hover:bg-sage-light/60 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-forest text-cream text-sm font-semibold hover:bg-forest-dark transition-colors shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[86vh] flex flex-col items-center justify-center text-center px-6 py-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-28 -left-28 w-[460px] h-[460px] bg-sage/20 rounded-full blur-3xl opacity-55" />
          <div className="absolute -bottom-28 -right-28 w-[380px] h-[380px] bg-gold/10 rounded-full blur-3xl opacity-45" />
          <Suspense fallback={null}>
            <SkillPathCanvas variant="hero" className="absolute inset-0 w-full h-full opacity-90" />
          </Suspense>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-sage/35 text-forest font-semibold text-xs mb-7 shadow-xs">
            <span className="flex h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
            AI Career Intelligence &amp; Adaptive Study Platform
          </div>

          <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-[64px] font-extrabold text-forest tracking-tight leading-[1.06] mb-6">
            Close your skill gaps.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-forest via-sage to-gold">
              Accelerate your career.
            </span>
          </h1>

          <p className="hero-stagger text-base sm:text-lg text-ink/75 max-w-2xl mx-auto leading-relaxed mb-9">
            SkillPath AI benchmarks your verified skills and resume against target industry roles, schedules a prerequisite-ordered study plan, and proves your readiness through adaptive testing.
          </p>

          <div className="hero-stagger flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {user ? (
              <Link
                to="/dashboard"
                className="w-full sm:w-auto px-7 py-3.5 bg-forest hover:bg-forest-dark text-cream rounded-xl font-semibold text-base shadow-lg shadow-forest/15 transition-all flex items-center justify-center gap-2 group"
              >
                Open Dashboard <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="w-full sm:w-auto px-7 py-3.5 bg-forest hover:bg-forest-dark text-cream rounded-xl font-semibold text-base shadow-lg shadow-forest/15 transition-all flex items-center justify-center gap-2 group"
                >
                  Start Free <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto px-7 py-3.5 bg-white hover:bg-sage-light/40 text-forest border border-sage/40 rounded-xl font-semibold text-base transition-all flex items-center justify-center"
                >
                  Try Demo Account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="py-20 px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold text-forest uppercase tracking-widest mb-2">Platform</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-forest mb-3">
            Built for measurable placement readiness
          </h2>
          <p className="text-muted text-base leading-relaxed">
            Every module connects inside a closed feedback loop — from resume extraction to verified assessments and study plan recalibration.
          </p>
        </div>

        <div className="features-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="feature-card bg-white p-6 rounded-2xl border border-sage/30 hover:border-forest/35 transition-all shadow-xs hover:shadow-md flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-sage-light/70 text-forest flex items-center justify-center mb-4">
                  <feature.icon size={20} strokeWidth={2} />
                </div>
                <h3 className="font-display text-lg font-bold text-forest mb-2">{feature.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="py-16 px-6 bg-white border-y border-sage/25">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-xl mb-12">
            <p className="text-xs font-bold text-forest uppercase tracking-widest mb-2">Workflow</p>
            <h2 className="font-display text-3xl font-extrabold text-forest">
              From resume upload to interview ready
            </h2>
          </div>

          <div className="workflow-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW.map((item) => (
              <div key={item.step} className="workflow-step p-5 rounded-2xl bg-cream/70 border border-sage/25">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center">
                    <item.icon size={17} />
                  </div>
                  <span className="text-xs font-bold text-muted tabular-nums">{item.step}</span>
                </div>
                <h3 className="font-display font-bold text-forest text-base mb-1.5">{item.label}</h3>
                <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <div className="bg-forest-dark text-cream rounded-3xl p-10 sm:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-8 shadow-xl">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold mb-3">
              Ready to benchmark your skills?
            </h2>
            <p className="text-cream/75 text-sm sm:text-base leading-relaxed">
              Launch your personalized Study Planner, verify your skills with proctored quizzes, and track real readiness.
            </p>
            <div className="flex flex-wrap gap-4 mt-5 text-xs text-sage font-medium">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-gold" /> Evidence-Weighted Scoring</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-gold" /> Instant Demo Access</span>
            </div>
          </div>

          <Link
            to={user ? '/dashboard' : '/login'}
            className="shrink-0 px-7 py-3.5 bg-gold hover:bg-gold-light text-forest font-bold rounded-xl transition-colors flex items-center gap-2"
          >
            {user ? 'Go to Dashboard' : 'Launch SkillPath AI'} <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
}
