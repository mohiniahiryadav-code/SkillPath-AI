import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Target, RefreshCw, AlertTriangle, CheckCircle2, HelpCircle, XCircle, ChevronDown, ChevronUp, ArrowRight, Zap, BarChart3, AlertCircle, ShieldCheck, Clock, } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useCareerTarget } from '../context/CareerContext';
import { API_URL } from '../config/api.js';
// ─── Helpers ──────────────────────────────────────────────────────────────────
const priorityBadge = (priority) => {
    switch (priority) {
        case 'HIGH':
            return 'bg-red-100 text-red-700';
        case 'MEDIUM':
            return 'bg-amber-100 text-amber-700';
        case 'LOW':
            return 'bg-green-100 text-green-700';
        default:
            return 'bg-gray-100 text-gray-600';
    }
};
const evidenceBadge = (status) => {
    switch (status) {
        case 'DEMONSTRATED':
            return { cls: 'bg-green-100 text-green-700', label: 'Demonstrated' };
        case 'NEEDS_IMPROVEMENT':
            return { cls: 'bg-amber-100 text-amber-700', label: 'Needs Improvement' };
        case 'UNVERIFIED':
            return { cls: 'bg-blue-100 text-blue-700', label: 'Unverified (Resume/Self)' };
        case 'NOT_FOUND':
            return { cls: 'bg-gray-100 text-gray-500', label: 'Not Found' };
        case 'INSUFFICIENT_EVIDENCE':
            return { cls: 'bg-orange-100 text-orange-700', label: 'Insufficient Evidence' };
        default:
            return { cls: 'bg-gray-100 text-gray-500', label: 'Not Found' };
    }
};
const sourceBadge = (source) => {
    switch (source) {
        case 'ASSESSMENT':
            return 'bg-forest/10 text-forest';
        case 'RESUME':
            return 'bg-blue-50 text-blue-700';
        case 'SELF_DECLARED':
            return 'bg-purple-50 text-purple-700';
        default:
            return 'bg-gray-100 text-gray-500';
    }
};
const needsAssessment = (status) => !status || ['NOT_FOUND', 'UNVERIFIED', 'NEEDS_IMPROVEMENT'].includes(status);
// ─── Skill Card ───────────────────────────────────────────────────────────────
function SkillCard({ gap, index, onAssess }) {
    const [expanded, setExpanded] = useState(false);
    const effective = gap.effectiveProficiency ?? gap.currentProficiency;
    const evidenceInfo = evidenceBadge(gap.evidenceStatus);
    const progressPct = Math.min(100, Math.round((effective / Math.max(gap.requiredProficiency, 1)) * 100));
    return (<motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="bg-white border border-sage/30 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <h3 className="font-black text-forest text-base leading-tight flex-1 min-w-0">{gap.skillName}</h3>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${priorityBadge(gap.priority)}`}>
            {gap.priority}
          </span>
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${evidenceInfo.cls}`}>
            {evidenceInfo.label}
          </span>
          {gap.source && gap.source !== 'NONE' && (<span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${sourceBadge(gap.source)}`}>
              {gap.source.replace('_', ' ')}
            </span>)}
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs font-semibold text-muted mb-1.5">
          <span>Current: {effective}%</span>
          <span>Required: {gap.requiredProficiency}%</span>
        </div>
        <div className="w-full bg-sage/20 rounded-full h-2.5 overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={{ duration: 1, ease: 'easeOut', delay: index * 0.04 + 0.2 }} className={`h-full rounded-full ${gap.evidenceStatus === 'DEMONSTRATED'
            ? 'bg-gradient-to-r from-green-500 to-emerald-400'
            : progressPct >= 70
                ? 'bg-gradient-to-r from-forest to-sage'
                : progressPct >= 40
                    ? 'bg-gradient-to-r from-amber-400 to-gold'
                    : 'bg-gradient-to-r from-red-400 to-red-500'}`}/>
        </div>
      </div>

      {/* Gap chip */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-bold text-muted">
          Gap:{' '}
          <span className={`font-black ${gap.gapSize === 0 ? 'text-green-600' : gap.gapSize <= 20 ? 'text-amber-600' : 'text-red-600'}`}>
            {gap.gapSize > 0 ? `-${gap.gapSize}%` : 'Closed ✓'}
          </span>
        </span>
        {gap.estimatedHoursToClose && gap.estimatedHoursToClose > 0 && (<span className="text-[10px] font-semibold text-muted flex items-center gap-1">
            <Clock size={11}/> ~{gap.estimatedHoursToClose}h to close
          </span>)}
      </div>

      {/* Recommendation (collapsible) */}
      {gap.recommendation && (<div className="mb-4">
          <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1.5 text-xs font-bold text-forest hover:text-forest-dark transition">
            {expanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
            {expanded ? 'Hide' : 'Show'} Recommendation
          </button>
          {expanded && (<p className="mt-2 text-xs text-muted font-medium bg-cream/60 p-3 rounded-xl border border-sage/20 leading-relaxed">
              {gap.recommendation}
            </p>)}
        </div>)}

      {/* CTA */}
      {needsAssessment(gap.evidenceStatus) && (<button onClick={onAssess} className="inline-flex items-center gap-1.5 text-xs font-bold bg-forest text-cream px-4 py-2 rounded-xl hover:bg-forest-dark transition shadow-sm">
          Take Assessment <ArrowRight size={13}/>
        </button>)}
    </motion.div>);
}
// ─── Summary Card ─────────────────────────────────────────────────────────────
function SummaryCard({ label, value, icon: Icon, iconCls, delay, }) {
    return (<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="bg-white p-6 rounded-3xl border border-sage/30 shadow-sm flex flex-col gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconCls}`}>
        <Icon size={20}/>
      </div>
      <div>
        <p className="text-2xl font-black text-ink">{value}</p>
        <p className="text-xs font-semibold text-muted uppercase tracking-wider mt-0.5">{label}</p>
      </div>
    </motion.div>);
}
// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SkillGapDetail() {
    const { target } = useCareerTarget();
    const navigate = useNavigate();
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [recalculating, setRecalculating] = useState(false);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('All');
    const tabs = ['All', 'High Priority', 'Not Assessed', 'Needs Improvement', 'Demonstrated'];
    const fetchAnalysis = useCallback(async () => {
        setError(null);
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };
            // Try skill-gap/latest first, fallback to skill-gaps
            let res;
            try {
                res = await axios.get(`${API_URL}/analysis/skill-gap/latest`, { headers });
            }
            catch {
                res = await axios.get(`${API_URL}/analysis/skill-gaps`, { headers });
            }
            setAnalysis(res.data.data || res.data);
        }
        catch (err) {
            setError(err.response?.data?.message || 'Failed to load skill gap analysis.');
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        fetchAnalysis();
    }, [fetchAnalysis]);
    const handleRecalculate = async () => {
        setRecalculating(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/analysis/recalculate`, {}, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setLoading(true);
            await fetchAnalysis();
            toast.success('Skill gaps recalculated from your latest evidence.');
        }
        catch (err) {
            toast.error(err.response?.data?.message || 'Recalculation failed. Please try again.');
        }
        finally {
            setRecalculating(false);
        }
    };
    // ── Loading ────────────────────────────────────────────────────────────────
    if (loading) {
        return (<div className="flex h-64 items-center justify-center">
        <div className="w-10 h-10 border-4 border-forest border-t-transparent rounded-full animate-spin"/>
      </div>);
    }
    // ── No target role ─────────────────────────────────────────────────────────
    if (!target?.roleName) {
        return (<div className="flex flex-col items-center justify-center h-64 bg-white rounded-3xl border border-sage/30 p-10 text-center">
        <Target className="text-sage mb-4" size={48}/>
        <h3 className="text-xl font-black text-forest mb-2">No Target Role Set</h3>
        <p className="text-muted font-medium mb-6 max-w-sm">
          Set a target role first so we can calculate your skill gaps.
        </p>
        <button onClick={() => navigate('/career')} className="bg-forest text-cream px-6 py-3 rounded-2xl font-bold hover:bg-forest-dark transition shadow-md">
          Set Target Role
        </button>
      </div>);
    }
    // ── Error ──────────────────────────────────────────────────────────────────
    if (error) {
        return (<div className="flex flex-col items-center justify-center h-64 bg-red-50 rounded-3xl border border-red-200 p-10 text-center">
        <AlertTriangle className="text-red-400 mb-4" size={48}/>
        <h3 className="text-xl font-black text-red-700 mb-2">Something Went Wrong</h3>
        <p className="text-red-600 font-medium mb-6">{error}</p>
        <button onClick={() => { setLoading(true); fetchAnalysis(); }} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-red-700 transition">
          Retry
        </button>
      </div>);
    }
    // ── No analysis ────────────────────────────────────────────────────────────
    if (!analysis) {
        return (<div className="flex flex-col items-center justify-center h-64 bg-white rounded-3xl border border-sage/30 p-10 text-center">
        <BarChart3 className="text-sage mb-4" size={48}/>
        <h3 className="text-xl font-black text-forest mb-2">No Analysis Found</h3>
        <p className="text-muted font-medium mb-6 max-w-sm">
          Run a skill-gap analysis to see your detailed breakdown.
        </p>
        <button onClick={handleRecalculate} disabled={recalculating} className="bg-forest text-cream px-6 py-3 rounded-2xl font-bold hover:bg-forest-dark transition shadow-md disabled:opacity-70">
          {recalculating ? 'Running Analysis…' : 'Run Analysis'}
        </button>
      </div>);
    }
    // ── Derived stats ──────────────────────────────────────────────────────────
    const gaps = analysis.gaps ?? [];
    const demonstrated = gaps.filter((g) => g.evidenceStatus === 'DEMONSTRATED').length;
    const needsImprovement = gaps.filter((g) => g.evidenceStatus === 'NEEDS_IMPROVEMENT' || g.evidenceStatus === 'INSUFFICIENT_EVIDENCE').length;
    const notAssessed = gaps.filter((g) => !g.evidenceStatus || g.evidenceStatus === 'NOT_FOUND' || g.evidenceStatus === 'UNVERIFIED').length;
    const filteredGaps = gaps.filter((g) => {
        if (activeTab === 'All')
            return true;
        if (activeTab === 'High Priority')
            return g.priority === 'HIGH';
        if (activeTab === 'Not Assessed')
            return !g.evidenceStatus || g.evidenceStatus === 'NOT_FOUND' || g.evidenceStatus === 'UNVERIFIED';
        if (activeTab === 'Needs Improvement')
            return g.evidenceStatus === 'NEEDS_IMPROVEMENT' || g.evidenceStatus === 'INSUFFICIENT_EVIDENCE' || (g.gapSize > 0 && g.evidenceStatus !== 'DEMONSTRATED');
        if (activeTab === 'Demonstrated')
            return g.evidenceStatus === 'DEMONSTRATED';
        return true;
    });
    const roleName = analysis.roleId?.title || target.roleName;
    return (<div className="space-y-8 pb-12 animate-fade-in">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-forest/10 text-forest rounded-full text-xs font-bold tracking-wide uppercase mb-3">
            <Zap size={13} className="text-gold"/> Skill Gap Analysis
          </div>
          <h1 className="text-3xl lg:text-4xl font-black text-forest tracking-tight">Skill Gap Analysis</h1>
          <p className="text-muted mt-2 font-medium">
            Detailed breakdown for{' '}
            <span className="inline-flex items-center gap-1.5 text-forest font-black bg-sage/20 px-2.5 py-0.5 rounded-full text-sm">
              <Target size={13}/> {roleName}
            </span>
            {target.companyName && (<span className="text-muted"> at {target.companyName}</span>)}
          </p>
        </div>
        <button onClick={handleRecalculate} disabled={recalculating} className="flex items-center gap-2 bg-forest text-cream px-5 py-3 rounded-2xl font-bold shadow-md hover:bg-forest-dark transition disabled:opacity-70 disabled:cursor-not-allowed shrink-0">
          <RefreshCw size={16} className={recalculating ? 'animate-spin' : ''}/>
          {recalculating ? 'Recalculating…' : 'Recalculate Gap'}
        </button>
      </div>

      {/* ── Summary Row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <SummaryCard label="Total Required Skills" value={analysis.totalRequiredSkills ?? gaps.length} icon={BarChart3} iconCls="bg-forest/10 text-forest" delay={0.05}/>
        <SummaryCard label="Demonstrated" value={demonstrated} icon={CheckCircle2} iconCls="bg-green-100 text-green-600" delay={0.1}/>
        <SummaryCard label="Needs Improvement" value={needsImprovement} icon={AlertCircle} iconCls="bg-amber-100 text-amber-600" delay={0.15}/>
        <SummaryCard label="Not Assessed" value={notAssessed} icon={HelpCircle} iconCls="bg-gray-100 text-gray-500" delay={0.2}/>
      </div>

      {/* ── Readiness banner ─────────────────────────────────────────────── */}
      {analysis.summaryDiagnosis && (<div className="flex items-start gap-3 bg-sage/10 border border-sage/30 rounded-2xl p-5">
          <ShieldCheck className="text-forest shrink-0 mt-0.5" size={20}/>
          <div>
            <p className="text-sm font-bold text-forest mb-0.5 tabular-nums">
              Readiness Score: {analysis.readinessScore ?? 0}%
            </p>
            <p className="text-sm text-forest-dark font-medium">{analysis.summaryDiagnosis}</p>
          </div>
        </div>)}

      {/* ── Skill Proficiency Radar (Real Backend Evidence vs Target) ─────── */}
      {gaps.length >= 3 && (<div className="bg-white rounded-3xl border border-sage/30 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-forest">Proficiency Radar</h2>
              <p className="text-xs text-muted font-medium">
                Measured evidence proficiency vs. role requirement across {Math.min(gaps.length, 8)} prioritized skills
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sage-light text-forest self-start sm:self-auto">
              Real Evidence Only
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={gaps.slice(0, 8).map((g) => ({
                skill: (g.skillName || 'Skill').length > 14 ? `${(g.skillName || 'Skill').slice(0, 12)}…` : (g.skillName || 'Skill'),
                current: typeof g.currentProficiency === 'number' ? g.currentProficiency : 0,
                required: typeof g.requiredProficiency === 'number' ? g.requiredProficiency : 70,
            }))}>
                <PolarGrid stroke="#DCEBE5"/>
                <PolarAngleAxis dataKey="skill" tick={{ fill: '#172B27', fontSize: 11, fontWeight: 600 }}/>
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#71817B', fontSize: 10 }}/>
                <Radar name="Required" dataKey="required" stroke="#E3B341" fill="#E3B341" fillOpacity={0.18} strokeWidth={2}/>
                <Radar name="Measured" dataKey="current" stroke="#123F36" fill="#123F36" fillOpacity={0.35} strokeWidth={2}/>
                <RechartsTooltip contentStyle={{ borderRadius: '14px', border: '1px solid #DCEBE5', fontSize: '12px' }}/>
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>)}

      {/* ── Filter Tabs ───────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (<button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-full text-sm font-bold transition ${activeTab === tab
                ? 'bg-forest text-cream shadow-md'
                : 'bg-white border border-sage/30 text-muted hover:text-forest hover:border-forest/30'}`}>
            {tab}
          </button>))}
        <span className="ml-auto text-xs font-semibold text-muted self-center">
          {filteredGaps.length} skill{filteredGaps.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Skills Grid ───────────────────────────────────────────────────── */}
      {filteredGaps.length === 0 ? (<div className="flex flex-col items-center justify-center py-16 text-center bg-white rounded-3xl border border-sage/30">
          <XCircle className="text-sage mb-3" size={40}/>
          <p className="font-bold text-forest text-lg">No skills match this filter.</p>
          <button onClick={() => setActiveTab('All')} className="mt-3 text-sm text-muted underline">
            Show all skills
          </button>
        </div>) : (<div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGaps.map((gap, i) => (<SkillCard key={gap.skillId || i} gap={gap} index={i} onAssess={() => navigate('/assessment')}/>))}
        </div>)}
    </div>);
}
