import { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCareerTarget } from '../context/CareerContext';
import {
  ArrowRight, Target, Activity, TrendingUp, FileCheck,
  CheckCircle2, Clock, ChevronRight, Layers, Sparkles, CalendarDays
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import SkillGraph from '../components/career/SkillGraph';
import { API_URL } from '../config/api.js';

const CareerReadiness3D = lazy(() => import('../components/three/CareerReadiness3D'));

const CountUp = ({ to, duration = 1.4 }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const end = Number(to) || 0;
    if (end === 0) {
      setCount(0);
      return;
    }
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / (duration * 1000), 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }, [to, duration]);
  return <>{count}</>;
};

export default function Dashboard() {
  const { user } = useAuth();
  const { target } = useCareerTarget();
  const cacheKey = `skillpath_dash_${user?._id || user?.id || 'me'}`;
  const initialSnap = useMemo(() => {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [cacheKey]);
  const [analysis, setAnalysis] = useState(() => initialSnap?.analysis || null);
  const [analyticsData, setAnalyticsData] = useState(() => initialSnap?.analyticsData || null);
  const [graphData, setGraphData] = useState(() => initialSnap?.graphData || { nodes: [], edges: [] });
  const [loading, setLoading] = useState(!initialSnap);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };
        const [analysisRes, analyticsRes, graphRes] = await Promise.all([
          axios.get(`${API_URL}/analysis/skill-gap/latest`, { headers }).catch(() => ({ data: { data: null } })),
          axios.get(`${API_URL}/analytics/overview`, { headers }).catch(() => null),
          axios.get(`${API_URL}/analysis/skill-graph`, { headers }).catch(() => ({ data: { data: null } })),
        ]);

        const nextAnalysis = analysisRes?.data?.data || null;
        const nextAnalytics = analyticsRes?.data?.data || null;
        const nextGraph = graphRes?.data?.data
          ? {
              nodes: graphRes.data.data.nodes || [],
              edges: graphRes.data.data.edges || [],
              roleTitle: graphRes.data.data.roleTitle,
            }
          : { nodes: [], edges: [] };

        if (nextAnalysis) setAnalysis(nextAnalysis);
        if (nextAnalytics) setAnalyticsData(nextAnalytics);
        if (graphRes?.data?.data) setGraphData(nextGraph);

        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ analysis: nextAnalysis, analyticsData: nextAnalytics, graphData: nextGraph })
          );
        } catch {
          // ignore storage quota
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [cacheKey]);

  const gaps = analysis?.gaps || [];
  const readinessScore = analysis?.readinessScore ?? analyticsData?.currentReadiness ?? 0;

  const stats = useMemo(() => {
    const totalSkills = gaps.length || graphData.nodes.length || 0;
    const masteredSkills = gaps.filter((g) => (g.gapSize ?? 0) === 0 || g.evidenceStatus === 'DEMONSTRATED').length;
    const skillsToImprove = Math.max(0, totalSkills - masteredSkills);
    const assessments = analyticsData?.assessmentHistory || [];
    const avgAssessment =
      assessments.length > 0
        ? Math.round(assessments.reduce((sum, a) => sum + (a.score || 0), 0) / assessments.length)
        : null;
    return { totalSkills, masteredSkills, skillsToImprove, avgAssessment };
  }, [gaps, graphData.nodes.length, analyticsData]);

  const radarData = useMemo(() => {
    return gaps.slice(0, 6).map((g) => ({
      skill: g.skillName?.length > 12 ? `${g.skillName.slice(0, 11)}…` : g.skillName,
      Current: g.currentProficiency ?? 0,
      Required: g.requiredProficiency ?? 70,
    }));
  }, [gaps]);

  const trendData = analyticsData?.readinessTrend?.length
    ? analyticsData.readinessTrend
    : [{ date: 'Baseline', score: readinessScore }];

  const topGap = gaps.find((g) => g.priority === 'HIGH') || gaps.find((g) => (g.gapSize ?? 0) > 0);

  if (loading) {
    return (
      <div className="flex h-[65vh] items-center justify-center">
        <div className="w-8 h-8 border-2 border-forest/25 border-t-forest rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Welcome & Readiness Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sage/30 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-light/70 text-forest text-xs font-semibold mb-3">
            <Target size={13} />
            <span>{target?.roleName || 'Target Role Not Set'}</span>
            {target?.companyName && <span className="text-muted">· {target.companyName}</span>}
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-forest tracking-tight mb-2">
            Welcome back, {user?.firstName || user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed mb-5">
            {topGap
              ? `Next best action: close your ${topGap.priority.toLowerCase()}-priority gap in ${topGap.skillName} (${topGap.currentProficiency}% vs ${topGap.requiredProficiency}% required).`
              : `Tracking ${stats.totalSkills} skills against ${target?.roleName || 'your target role'}.`}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/study-planner')}
              className="bg-forest text-cream text-sm font-semibold py-2.5 px-5 rounded-xl hover:bg-forest-dark transition-colors flex items-center gap-2 shadow-xs"
            >
              <CalendarDays size={16} /> Open Study Planner <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => navigate('/learning')}
              className="bg-cream text-forest text-sm font-semibold py-2.5 px-4 rounded-xl border border-sage/45 hover:bg-sage-light/50 transition-colors flex items-center gap-2"
            >
              Curriculum Roadmap
            </button>
            <button
              type="button"
              onClick={() => navigate('/career-simulator')}
              className="bg-white text-forest text-sm font-semibold py-2.5 px-4 rounded-xl border border-sage/35 hover:border-forest/40 transition-colors flex items-center gap-2"
            >
              <Activity size={15} /> Simulator
            </button>
          </div>
        </div>

        {/* Readiness Ring */}
        <div className="w-full sm:w-auto bg-cream/80 px-6 py-5 rounded-2xl border border-sage/35 flex items-center gap-5 shrink-0">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" stroke="#DCEBE5" strokeWidth="8" fill="none" />
              <motion.circle
                cx="50"
                cy="50"
                r="40"
                stroke="#123F36"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="251.2"
                initial={{ strokeDashoffset: 251.2 }}
                animate={{ strokeDashoffset: 251.2 - (251.2 * readinessScore) / 100 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-extrabold text-forest tabular-nums">
                <CountUp to={readinessScore} />%
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">Market Readiness</p>
            <p className="text-base font-bold text-forest mt-0.5">
              {readinessScore >= 80 ? 'Interview Ready' : readinessScore >= 55 ? 'Building Momentum' : 'Foundation Stage'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/skill-gaps')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Inspect Skill Gaps <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-sage/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted">Total Role Skills</span>
            <Layers size={16} className="text-forest" />
          </div>
          <p className="text-2xl font-extrabold text-forest tabular-nums">{stats.totalSkills}</p>
          <p className="text-[11px] text-muted mt-1">Mapped to target role</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-sage/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted">Mastered Skills</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-forest tabular-nums">{stats.masteredSkills}</p>
          <p className="text-[11px] text-muted mt-1">Verified at target level</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-sage/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted">Skills to Improve</span>
            <TrendingUp size={16} className="text-gold" />
          </div>
          <p className="text-2xl font-extrabold text-forest tabular-nums">{stats.skillsToImprove}</p>
          <p className="text-[11px] text-muted mt-1">Active gap focus areas</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-sage/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted">Assessment Avg</span>
            <FileCheck size={16} className="text-forest" />
          </div>
          <p className="text-2xl font-extrabold text-forest tabular-nums">
            {stats.avgAssessment !== null ? `${stats.avgAssessment}%` : '—'}
          </p>
          <p className="text-[11px] text-muted mt-1">
            {stats.avgAssessment !== null ? 'Across completed quizzes' : 'Take a quiz to benchmark'}
          </p>
        </div>
      </div>

      {/* 3D Readiness Core + Skill Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-sage/30 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-forest flex items-center gap-2">
                <Sparkles size={17} className="text-gold" /> Interactive Career Readiness 3D
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Current vs required skill levels orbiting your readiness core
              </p>
            </div>
          </div>
          <div className="flex-1 min-h-[280px]">
            <Suspense
              fallback={
                <div className="h-[280px] rounded-2xl bg-sage-light/30 flex items-center justify-center text-xs font-medium text-muted">
                  Loading 3D visualization...
                </div>
              }
            >
              <CareerReadiness3D
                readinessScore={readinessScore}
                skills={gaps}
                roleTitle={target?.roleName || 'Target Role'}
              />
            </Suspense>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-sage/30 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-forest">Skill Radar: Current vs Required</h3>
              <p className="text-xs text-muted mt-0.5">
                Evidence-weighted proficiency across top required skills
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/skill-gaps')}
              className="text-xs font-semibold text-forest hover:underline"
            >
              Full Breakdown
            </button>
          </div>
          {radarData.length >= 3 ? (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#DCEBE5" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: '#172B27', fontSize: 11, fontWeight: 600 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#71817B', fontSize: 10 }} />
                  <Radar name="Required" dataKey="Required" stroke="#8FB8AA" fill="#8FB8AA" fillOpacity={0.22} />
                  <Radar name="Current" dataKey="Current" stroke="#123F36" fill="#123F36" fillOpacity={0.45} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <RechartsTooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 min-h-[280px] flex flex-col items-center justify-center text-center bg-cream/60 rounded-2xl border border-sage/25 p-6">
              <p className="text-sm font-semibold text-forest">Run Skill-Gap Analysis to unlock Radar Chart</p>
              <button
                type="button"
                onClick={() => navigate('/skill-gaps')}
                className="mt-3 px-4 py-2 bg-forest text-cream text-xs font-semibold rounded-xl"
              >
                Go to Skill Gaps
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Visual Skill Graph */}
      <SkillGraph
        nodes={graphData.nodes}
        edges={graphData.edges}
        roleTitle={graphData.roleTitle || target?.roleName || undefined}
      />

      {/* Prioritized Skill Gaps + Readiness Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-xs border border-sage/30 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-forest">Prioritized Skill Gaps</h3>
                <p className="text-xs text-muted mt-0.5">
                  Ranked by career impact, evidence confidence, and prerequisite readiness.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/skill-gaps')}
                className="text-xs font-semibold text-forest bg-sage-light/70 px-3 py-1.5 rounded-xl hover:bg-sage-light transition-colors"
              >
                View All
              </button>
            </div>

            <div className="space-y-4 mt-4">
              {gaps.length > 0 ? (
                gaps.slice(0, 4).map((gap, i) => {
                  const pct = Math.min(100, Math.round((gap.currentProficiency / (gap.requiredProficiency || 100)) * 100));
                  const priorityColor =
                    gap.priority === 'HIGH'
                      ? 'text-coral bg-coral/10 border-coral/25'
                      : gap.priority === 'MEDIUM'
                      ? 'text-amber-700 bg-amber-50 border-amber-200'
                      : 'text-emerald-700 bg-emerald-50 border-emerald-200';
                  return (
                    <div key={gap.skillId || i} className="p-3.5 rounded-2xl bg-cream/55 border border-sage/25">
                      <div className="flex justify-between items-center mb-1.5 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-forest text-sm truncate">{gap.skillName}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityColor}`}>
                            {gap.priority || 'MEDIUM'}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-muted tabular-nums shrink-0">
                          {gap.currentProficiency}% / {gap.requiredProficiency}%
                        </span>
                      </div>
                      <div className="w-full bg-sage-light rounded-full h-2 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.9, delay: 0.1 * i, ease: 'easeOut' }}
                          className={`h-full rounded-full ${
                            gap.priority === 'HIGH' ? 'bg-coral' : gap.priority === 'MEDIUM' ? 'bg-gold' : 'bg-forest'
                          }`}
                        />
                      </div>
                      {gap.estimatedHoursToClose && (
                        <div className="mt-1.5 text-[11px] font-medium text-muted flex items-center gap-1">
                          <Clock size={11} /> Est. {gap.estimatedHoursToClose}h to close
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center bg-cream/60 rounded-2xl border border-sage/25">
                  <p className="text-sm font-medium text-muted">
                    Select a target role and run skill-gap analysis to view personalized gaps.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-sage/20 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Ready to verify your skills?</span>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="text-xs font-bold text-forest flex items-center gap-1 hover:underline"
            >
              Start Assessment <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-xs border border-sage/30 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-forest mb-1">Readiness Trend</h3>
            <p className="text-xs text-muted mb-5">Historical progress across activities</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#123F36" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#123F36" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#71817B', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71817B', fontSize: 11 }} domain={[0, 100]} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#123F36',
                      borderRadius: '12px',
                      border: 'none',
                      color: '#F7F6F1',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#123F36"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#readinessGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-sage/20 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted font-medium">Target Role</span>
              <span className="font-bold text-forest">{target?.roleName || 'Not set'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted font-medium">Current Readiness</span>
              <span className="font-bold text-forest tabular-nums">{readinessScore}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
