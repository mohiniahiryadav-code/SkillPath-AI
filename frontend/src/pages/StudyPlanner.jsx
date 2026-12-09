import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, Target, RefreshCw, Book, FileCheck, MessageSquare, ChevronLeft, ChevronRight, Clock, AlertTriangle, PlayCircle, CheckCircle2, SkipForward, Loader2, Info, Zap, BarChart3, } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useCareerTarget } from '../context/CareerContext';
import { API_URL } from '../config/api.js';
// ─── Helpers ──────────────────────────────────────────────────────────────────
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_NUMS = [1, 2, 3, 4, 5, 6, 0]; // 0=Sun in JS getDay()
const taskTypeConfig = (type) => {
    switch (type) {
        case 'LEARN':
            return { icon: Book, cls: 'bg-forest/10 text-forest', label: 'Learn' };
        case 'REVISE':
            return { icon: RefreshCw, cls: 'bg-sage/20 text-forest', label: 'Revise' };
        case 'ASSESS':
            return { icon: FileCheck, cls: 'bg-amber-50 text-amber-700', label: 'Assess' };
        case 'INTERVIEW_PRACTICE':
            return { icon: MessageSquare, cls: 'bg-indigo-50 text-indigo-700', label: 'Interview' };
    }
};
const priorityCls = (p) => {
    switch (p) {
        case 'HIGH': return 'bg-red-100 text-red-700';
        case 'MEDIUM': return 'bg-amber-100 text-amber-700';
        case 'LOW': return 'bg-green-100 text-green-700';
    }
};
const statusCls = (s) => {
    switch (s) {
        case 'COMPLETED': return 'bg-green-100 text-green-700';
        case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
        case 'SKIPPED': return 'bg-gray-100 text-gray-500';
        case 'RESCHEDULED': return 'bg-purple-50 text-purple-600';
        default: return 'bg-cream text-muted border border-sage/30';
    }
};
/** Get Monday of the week containing `date` */
function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day === 0 ? -6 : 1 - day);
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
}
function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}
function isoDate(date) {
    return date.toISOString().split('T')[0];
}
function formatDisplay(date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function formatHeader(start, end) {
    const opts = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', { ...opts, year: 'numeric' })}`;
}
const AUTH_HEADER = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
});
// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onStatusChange, onNavigate }) {
    const [busy, setBusy] = useState(false);
    const cfg = taskTypeConfig(task.taskType);
    const Icon = cfg.icon;
    const update = async (status) => {
        setBusy(true);
        try {
            await onStatusChange(task._id, status);
        }
        finally {
            setBusy(false);
        }
    };
    return (<div className={`rounded-2xl border transition-all ${task.status === 'COMPLETED'
            ? 'bg-green-50/70 border-green-200'
            : task.status === 'IN_PROGRESS'
                ? 'bg-blue-50/70 border-blue-200'
                : task.status === 'SKIPPED'
                    ? 'bg-gray-50 border-gray-200 opacity-65'
                    : 'bg-white border-sage/30 hover:border-forest/30'} p-4 shadow-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cfg.cls}`}>
            <Icon size={17}/>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-[11px] font-bold text-forest bg-sage/20 px-2 py-0.5 rounded-full">
                {task.skillName}
              </span>
              <span className="text-[11px] font-bold text-muted uppercase tracking-wide">
                {cfg.label}
              </span>
            </div>
            <h4 className="font-bold text-forest text-sm leading-snug">{task.title}</h4>
            {task.rationale && (<p className="text-xs text-muted mt-1 leading-relaxed">{task.rationale}</p>)}
          </div>
        </div>
        <span className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full ${priorityCls(task.priority)}`}>
          {task.priority}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-sage/20">
        <div className="flex items-center gap-2 text-xs">
          <span className="flex items-center gap-1 text-muted font-semibold">
            <Clock size={12}/> {task.plannedMinutes} min
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${statusCls(task.status)}`}>
            {task.status.replace('_', ' ')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {busy && <Loader2 size={14} className="animate-spin text-forest"/>}
          {!busy && task.status === 'PLANNED' && (<>
              <button onClick={() => update('IN_PROGRESS')} className="flex items-center gap-1.5 bg-forest text-cream px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-forest-dark transition">
                <PlayCircle size={13}/> Start
              </button>
              <button onClick={() => update('SKIPPED')} className="flex items-center gap-1.5 bg-gray-100 text-gray-600 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-gray-200 transition">
                <SkipForward size={13}/> Skip
              </button>
            </>)}
          {!busy && task.status === 'IN_PROGRESS' && (<button onClick={() => update('COMPLETED')} className="flex items-center gap-1.5 bg-green-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-green-700 transition">
              <CheckCircle2 size={13}/> Complete
            </button>)}
          {!busy && task.status === 'COMPLETED' && (<span className="flex items-center gap-1 text-green-700 text-xs font-bold">
              <CheckCircle2 size={14}/> Completed
            </span>)}
          {onNavigate && task.taskType === 'ASSESS' && task.status !== 'COMPLETED' && (<button onClick={() => onNavigate('/assessment')} className="text-xs font-bold text-forest bg-cream border border-sage/40 px-2.5 py-1.5 rounded-xl hover:bg-sage/20 transition">
              Open Quiz
            </button>)}
          {onNavigate && (task.taskType === 'LEARN' || task.taskType === 'REVISE') && task.status !== 'COMPLETED' && (<button onClick={() => onNavigate('/learning')} className="text-xs font-bold text-forest bg-cream border border-sage/40 px-2.5 py-1.5 rounded-xl hover:bg-sage/20 transition">
              Open Module
            </button>)}
        </div>
      </div>
    </div>);
}
// ─── Setup Form ───────────────────────────────────────────────────────────────
function SetupForm({ onGenerate, loading }) {
    const [studyDays, setStudyDays] = useState([1, 2, 3, 4, 5]);
    const [minutes, setMinutes] = useState(60);
    const [horizon, setHorizon] = useState(4);
    const [targetDate, setTargetDate] = useState('');
    const toggleDay = (d) => {
        setStudyDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort());
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        await onGenerate({
            studyDaysPerWeek: studyDays,
            minutesPerDay: minutes,
            horizonWeeks: horizon,
            ...(targetDate ? { targetDate } : {}),
        });
    };
    return (<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl border border-sage/30 shadow-sm p-8 max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-forest/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <CalendarDays className="text-forest" size={30}/>
        </div>
        <h2 className="text-2xl font-black text-forest">Set Up Your Study Plan</h2>
        <p className="text-muted font-medium mt-2">
          Customize your schedule and let AI build a personalized study plan.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Study days */}
        <div>
          <label className="block text-sm font-black text-forest mb-3">Study Days per Week</label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day, i) => {
            const val = DAY_NUMS[i];
            const active = studyDays.includes(val);
            return (<button key={day} type="button" onClick={() => toggleDay(val)} className={`px-3 py-2 rounded-xl text-xs font-bold transition ${active ? 'bg-forest text-cream shadow-md' : 'bg-cream border border-sage/30 text-muted hover:border-forest/30'}`}>
                  {day.slice(0, 3)}
                </button>);
        })}
          </div>
        </div>

        {/* Minutes per day */}
        <div>
          <label className="block text-sm font-black text-forest mb-1">
            Minutes per Day: <span className="text-gold">{minutes} min</span>
          </label>
          <input type="range" min={15} max={240} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-forest"/>
          <div className="flex justify-between text-xs text-muted font-semibold mt-1">
            <span>15 min</span><span>4 hours</span>
          </div>
          <input type="number" min={15} max={240} value={minutes} onChange={(e) => setMinutes(Math.max(15, Math.min(240, Number(e.target.value))))} className="mt-2 border border-sage/30 rounded-xl px-3 py-2 text-sm font-bold w-28 text-forest focus:outline-none focus:ring-2 focus:ring-forest/20"/>
        </div>

        {/* Planning horizon */}
        <div>
          <label className="block text-sm font-black text-forest mb-2">Planning Horizon</label>
          <select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} className="border border-sage/30 rounded-xl px-3 py-2.5 text-sm font-bold text-forest w-full focus:outline-none focus:ring-2 focus:ring-forest/20 bg-white">
            <option value={1}>1 Week</option>
            <option value={2}>2 Weeks</option>
            <option value={4}>4 Weeks</option>
            <option value={8}>8 Weeks</option>
          </select>
        </div>

        {/* Optional target date */}
        <div>
          <label className="block text-sm font-black text-forest mb-2">Target Date (optional)</label>
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="border border-sage/30 rounded-xl px-3 py-2.5 text-sm font-bold text-forest w-full focus:outline-none focus:ring-2 focus:ring-forest/20"/>
        </div>

        <button type="submit" disabled={loading || studyDays.length === 0} className="w-full flex items-center justify-center gap-2 bg-forest text-cream py-3.5 rounded-2xl font-black shadow-lg hover:bg-forest-dark transition disabled:opacity-70 disabled:cursor-not-allowed">
          {loading ? <><Loader2 size={18} className="animate-spin"/> Generating Plan…</> : <><Zap size={18}/> Generate My Study Plan</>}
        </button>
      </form>
    </motion.div>);
}
// ─── Main Page ────────────────────────────────────────────────────────────────
export default function StudyPlanner() {
    const { target } = useCareerTarget();
    const navigate = useNavigate();
    const [plan, setPlan] = useState(null);
    const [upcomingTasks, setUpcomingTasks] = useState([]);
    const [calendarTasks, setCalendarTasks] = useState([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [calendarLoading, setCalendarLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState(null);
    const [confirmRegen, setConfirmRegen] = useState(false);
    const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
    const [selectedDayIso, setSelectedDayIso] = useState(null);
    // ── Fetch current plan ─────────────────────────────────────────────────────
    const fetchPlan = useCallback(async () => {
        setError(null);
        try {
            const res = await axios.get(`${API_URL}/study-planner/current`, {
                headers: AUTH_HEADER(),
            });
            const data = res.data.data ?? res.data;
            setPlan(data.plan ?? null);
            setUpcomingTasks(data.upcomingTasks ?? []);
        }
        catch (err) {
            setError(err.response?.data?.message || 'Failed to load study plan.');
        }
        finally {
            setPageLoading(false);
        }
    }, []);
    useEffect(() => { fetchPlan(); }, [fetchPlan]);
    // ── Fetch calendar ─────────────────────────────────────────────────────────
    const fetchCalendar = useCallback(async (start) => {
        setCalendarLoading(true);
        try {
            const end = addDays(start, 6);
            const res = await axios.get(`${API_URL}/study-planner/calendar`, {
                params: { startDate: start.toISOString(), endDate: end.toISOString() },
                headers: AUTH_HEADER(),
            });
            const data = res.data.data ?? res.data;
            setCalendarTasks(data.tasks ?? []);
        }
        catch {
            setCalendarTasks([]);
        }
        finally {
            setCalendarLoading(false);
        }
    }, []);
    useEffect(() => {
        if (plan)
            fetchCalendar(weekStart);
    }, [plan, weekStart, fetchCalendar]);
    // ── Generate plan ──────────────────────────────────────────────────────────
    const handleGenerate = async (prefs) => {
        setGenerating(true);
        try {
            const res = await axios.post(`${API_URL}/study-planner/generate`, prefs, {
                headers: AUTH_HEADER(),
            });
            const data = res.data.data ?? res.data;
            setPlan(data.plan ?? data);
            setUpcomingTasks(data.upcomingTasks ?? []);
            setWeekStart(getWeekStart(new Date()));
        }
        catch (err) {
            alert(err.response?.data?.message || 'Failed to generate study plan.');
        }
        finally {
            setGenerating(false);
        }
    };
    // ── Regenerate plan ────────────────────────────────────────────────────────
    const handleRegenerate = async () => {
        setConfirmRegen(false);
        setGenerating(true);
        try {
            const res = await axios.post(`${API_URL}/study-planner/regenerate`, {}, {
                headers: AUTH_HEADER(),
            });
            const data = res.data.data ?? res.data;
            setPlan(data.plan ?? data);
            setUpcomingTasks(data.upcomingTasks ?? []);
            await fetchCalendar(weekStart);
        }
        catch (err) {
            alert(err.response?.data?.message || 'Failed to regenerate plan.');
        }
        finally {
            setGenerating(false);
        }
    };
    // ── Update task status ─────────────────────────────────────────────────────
    const handleTaskStatus = async (taskId, status) => {
        try {
            await axios.patch(`${API_URL}/study-planner/tasks/${taskId}`, { status }, {
                headers: AUTH_HEADER(),
            });
            // Optimistic update in calendar
            setCalendarTasks((prev) => prev.map((t) => t._id === taskId ? { ...t, status: status } : t));
            setUpcomingTasks((prev) => prev.map((t) => t._id === taskId ? { ...t, status: status } : t));
            // Refresh plan stats
            fetchPlan();
        }
        catch (err) {
            alert(err.response?.data?.message || 'Failed to update task.');
        }
    };
    // ── Loading ────────────────────────────────────────────────────────────────
    if (pageLoading) {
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
          Set a target role before creating a study plan.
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
        <button onClick={() => { setPageLoading(true); fetchPlan(); }} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-red-700 transition">
          Retry
        </button>
      </div>);
    }
    // ── Week days ──────────────────────────────────────────────────────────────
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    const studyDayNums = plan?.preferences?.studyDaysPerWeek ?? [1, 2, 3, 4, 5];
    const tasksByDay = (day) => {
        const iso = isoDate(day);
        return calendarTasks.filter((t) => t.scheduledDate?.startsWith(iso));
    };
    const progressPct = plan
        ? Math.round((plan.completedTasksCount / Math.max(plan.totalTasksCount, 1)) * 100)
        : 0;
    // ── Render ─────────────────────────────────────────────────────────────────
    return (<div className="space-y-8 pb-12 animate-fade-in">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-forest/10 text-forest rounded-full text-xs font-bold tracking-wide uppercase mb-3">
            <Zap size={13} className="text-gold"/> AI Study Planner
          </div>
          <h1 className="text-3xl lg:text-4xl font-black text-forest tracking-tight">Study Planner</h1>
          <p className="text-muted mt-2 font-medium">
            Personalized schedule for{' '}
            <span className="font-black text-forest">{target.roleName}</span>
            {target.companyName && <span> at {target.companyName}</span>}
          </p>
        </div>
        {plan && (<button onClick={() => setConfirmRegen(true)} disabled={generating} className="flex items-center gap-2 bg-forest text-cream px-5 py-3 rounded-2xl font-bold shadow-md hover:bg-forest-dark transition disabled:opacity-70 shrink-0">
            <RefreshCw size={16} className={generating ? 'animate-spin' : ''}/>
            {generating ? 'Regenerating…' : 'Regenerate Plan'}
          </button>)}
      </div>

      {/* ── Confirm Regen Dialog ──────────────────────────────────────────── */}
      <AnimatePresence>
        {confirmRegen && (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-forest-dark/50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
              <AlertTriangle className="text-amber-500 mb-3" size={32}/>
              <h3 className="text-xl font-black text-forest mb-2">Regenerate Plan?</h3>
              <p className="text-muted font-medium mb-6">
                This will replace your current study plan. All PLANNED tasks will be regenerated.
                Completed tasks are preserved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmRegen(false)} className="flex-1 py-2.5 rounded-xl font-bold border border-sage/30 text-muted hover:bg-cream transition">
                  Cancel
                </button>
                <button onClick={handleRegenerate} className="flex-1 py-2.5 rounded-xl font-bold bg-forest text-cream hover:bg-forest-dark transition">
                  Yes, Regenerate
                </button>
              </div>
            </motion.div>
          </motion.div>)}
      </AnimatePresence>

      {/* ── SECTION A: Setup or Overview ─────────────────────────────────── */}
      {!plan ? (<SetupForm onGenerate={handleGenerate} loading={generating}/>) : (<motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl border border-sage/30 shadow-sm p-7">
          <div className="flex flex-wrap items-start gap-6 justify-between">
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="bg-forest/10 text-forest px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                  <CalendarDays size={12}/> {new Date(plan.startDate).toLocaleDateString()} → {new Date(plan.endDate).toLocaleDateString()}
                </span>
                <span className={`px-3 py-1 rounded-full ${plan.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {plan.status}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted mb-1.5">
                  <span>Progress: {plan.completedTasksCount}/{plan.totalTasksCount} tasks</span>
                  <span className="font-black text-forest">{progressPct}%</span>
                </div>
                <div className="w-full bg-sage/20 rounded-full h-2.5 overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={{ duration: 1.2, ease: 'easeOut' }} className="h-full rounded-full bg-gradient-to-r from-forest to-sage"/>
                </div>
              </div>
              <p className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <Clock size={13} className="text-forest"/>
                Total planned: {Math.round(plan.totalPlannedMinutes / 60)} hrs
              </p>
              {plan.schedulingNote && (<div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-800 font-medium">
                  <Info size={14} className="shrink-0 mt-0.5 text-amber-500"/>
                  {plan.schedulingNote}
                </div>)}
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <div className="bg-cream/60 rounded-2xl p-3">
                <p className="text-muted uppercase tracking-wider mb-0.5">Days/Week</p>
                <p className="text-forest text-lg font-black">{plan.preferences.studyDaysPerWeek.length}</p>
              </div>
              <div className="bg-cream/60 rounded-2xl p-3">
                <p className="text-muted uppercase tracking-wider mb-0.5">Min/Day</p>
                <p className="text-forest text-lg font-black">{plan.preferences.minutesPerDay}</p>
              </div>
              <div className="bg-cream/60 rounded-2xl p-3">
                <p className="text-muted uppercase tracking-wider mb-0.5">Horizon</p>
                <p className="text-forest text-lg font-black">{plan.preferences.horizonWeeks}w</p>
              </div>
              <div className="bg-cream/60 rounded-2xl p-3">
                <p className="text-muted uppercase tracking-wider mb-0.5">Total</p>
                <p className="text-forest text-lg font-black">{plan.totalTasksCount} tasks</p>
              </div>
            </div>
          </div>
        </motion.div>)}

      {/* ── SECTION B: Weekly Calendar (only if plan exists) ─────────────── */}
      {plan && (<div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-black text-forest">Weekly Calendar</h2>
              {selectedDayIso && (<button onClick={() => setSelectedDayIso(null)} className="text-xs font-bold text-forest bg-sage/20 px-2.5 py-1 rounded-full hover:bg-sage/30 transition">
                  Show All Days
                </button>)}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setSelectedDayIso(null); setWeekStart((prev) => addDays(prev, -7)); }} className="p-2 rounded-xl bg-white border border-sage/30 text-forest hover:bg-cream transition">
                <ChevronLeft size={18}/>
              </button>
              <span className="text-sm font-bold text-forest px-2">
                {formatHeader(weekStart, addDays(weekStart, 6))}
              </span>
              <button onClick={() => { setSelectedDayIso(null); setWeekStart((prev) => addDays(prev, 7)); }} className="p-2 rounded-xl bg-white border border-sage/30 text-forest hover:bg-cream transition">
                <ChevronRight size={18}/>
              </button>
            </div>
          </div>

          {calendarLoading ? (<div className="flex items-center justify-center py-16">
              <Loader2 className="text-forest animate-spin" size={32}/>
            </div>) : (<div className="space-y-4">
              {/* Compact 7-day selector strip */}
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map((day, i) => {
                    const dayNum = day.getDay();
                    const isStudyDay = studyDayNums.includes(dayNum);
                    const dayTasks = tasksByDay(day);
                    const dayIso = isoDate(day);
                    const isToday = dayIso === isoDate(new Date());
                    const isSelected = selectedDayIso === dayIso;
                    return (<button key={i} type="button" onClick={() => setSelectedDayIso(isSelected ? null : dayIso)} className={`rounded-2xl border p-2.5 text-center transition-all ${isSelected
                            ? 'bg-forest text-cream border-forest shadow-md'
                            : isToday
                                ? 'bg-forest/5 border-forest/40 hover:bg-forest/10'
                                : 'bg-white border-sage/30 hover:border-forest/30'}`}>
                      <p className={`text-[10px] font-black uppercase tracking-wider ${isSelected ? 'text-cream/80' : isToday ? 'text-forest' : 'text-muted'}`}>
                        {DAYS[i].slice(0, 3)}
                      </p>
                      <p className={`text-lg font-black my-0.5 ${isSelected ? 'text-cream' : isToday ? 'text-forest' : 'text-ink'}`}>
                        {formatDisplay(day).split(' ')[1]}
                      </p>
                      {!isStudyDay ? (<span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-cream' : 'bg-gray-100 text-gray-500'}`}>
                          Rest
                        </span>) : (<span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected
                                ? 'bg-gold text-forest'
                                : dayTasks.length > 0
                                    ? 'bg-sage/25 text-forest'
                                    : 'bg-cream text-muted'}`}>
                          {dayTasks.length > 0 ? `${dayTasks.length} task${dayTasks.length > 1 ? 's' : ''}` : 'Free'}
                        </span>)}
                    </button>);
                })}
              </div>

              {/* Spacious Agenda Grid for Active / Selected Days */}
              {(() => {
                    const visibleDays = weekDays
                        .map((day, i) => ({
                        day,
                        name: DAYS[i],
                        dayIso: isoDate(day),
                        isStudyDay: studyDayNums.includes(day.getDay()),
                        tasks: tasksByDay(day),
                    }))
                        .filter((d) => (selectedDayIso ? d.dayIso === selectedDayIso : d.tasks.length > 0));
                    if (visibleDays.length === 0) {
                        return (<div className="bg-white rounded-3xl border border-sage/30 p-8 text-center">
                        <p className="text-sm font-bold text-forest">
                          {selectedDayIso ? 'No tasks scheduled for this day.' : 'No tasks scheduled for this week.'}
                        </p>
                        <p className="text-xs text-muted mt-1">
                          Use the arrows above to browse other weeks or click a highlighted day pill.
                        </p>
                      </div>);
                    }
                    return (<div className={`grid grid-cols-1 ${visibleDays.length > 1 ? 'lg:grid-cols-2' : ''} gap-4`}>
                      {visibleDays.map((d) => {
                            const totalMin = d.tasks.reduce((acc, t) => acc + (t.plannedMinutes || 0), 0);
                            const isToday = d.dayIso === isoDate(new Date());
                            return (<div key={d.dayIso} className={`rounded-3xl border p-5 space-y-3 ${isToday ? 'bg-forest/[0.03] border-forest/35' : 'bg-white border-sage/30 shadow-sm'}`}>
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-sage/20">
                              <div className="flex items-center gap-2">
                                <h3 className="font-black text-forest text-base">
                                  {d.name}, {formatDisplay(d.day)}
                                </h3>
                                {isToday && (<span className="text-[10px] font-black uppercase bg-forest text-cream px-2 py-0.5 rounded-full">
                                    Today
                                  </span>)}
                              </div>
                              <span className="text-xs font-bold text-muted">
                                {d.tasks.length} task{d.tasks.length !== 1 ? 's' : ''} · {totalMin} min
                              </span>
                            </div>
                            {d.tasks.length === 0 ? (<p className="text-xs text-muted font-medium py-3">
                                {!d.isStudyDay ? 'Rest day — no study tasks scheduled.' : 'No tasks scheduled for this day.'}
                              </p>) : (<div className="space-y-3">
                                {d.tasks.map((t) => (<TaskCard key={t._id} task={t} onStatusChange={handleTaskStatus} onNavigate={navigate}/>))}
                              </div>)}
                          </div>);
                        })}
                    </div>);
                })()}
            </div>)}
        </div>)}

      {/* ── SECTION C: Upcoming Tasks ─────────────────────────────────────── */}
      {plan && upcomingTasks.length > 0 && (<div className="space-y-4">
          <h2 className="text-xl font-black text-forest">Upcoming Tasks</h2>
          <div className="space-y-3">
            {upcomingTasks.slice(0, 5).map((task, i) => {
                const cfg = taskTypeConfig(task.taskType);
                const Icon = cfg.icon;
                return (<motion.div key={task._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-4 bg-white rounded-2xl border border-sage/30 p-4 shadow-sm">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.cls}`}>
                    <Icon size={18}/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-forest text-sm truncate">{task.title}</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <span className="text-xs text-muted font-semibold inline-flex items-center gap-1">
                        <CalendarDays size={11}/> {new Date(task.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      <span className="text-xs font-bold text-sage">{task.skillName}</span>
                      <span className="text-xs text-muted flex items-center gap-0.5">
                        <Clock size={10}/> {task.plannedMinutes}m
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${priorityCls(task.priority)}`}>
                        {task.priority}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => handleTaskStatus(task._id, 'IN_PROGRESS')} className="shrink-0 flex items-center gap-1 bg-forest text-cream px-3 py-2 rounded-xl text-xs font-bold hover:bg-forest-dark transition">
                    <PlayCircle size={13}/> Start
                  </button>
                </motion.div>);
            })}
          </div>
        </div>)}

      {/* ── No learning modules warning ────────────────────────────────────── */}
      {plan && (<div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <BarChart3 className="text-amber-500 shrink-0 mt-0.5" size={18}/>
          <p className="text-xs font-medium text-amber-800">
            <strong>Tip:</strong> Complete your skill gap analysis at{' '}
            <button onClick={() => navigate('/skill-gaps')} className="underline font-bold">
              Skill Gaps
            </button>{' '}
            to improve task recommendations in your study plan.
          </p>
        </div>)}
    </div>);
}
