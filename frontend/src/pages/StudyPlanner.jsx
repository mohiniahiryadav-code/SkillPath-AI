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
function TaskCard({ task, onStatusChange, compact = false }) {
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
    return (<div className={`rounded-2xl border ${task.status === 'COMPLETED'
            ? 'bg-green-50 border-green-200'
            : task.status === 'IN_PROGRESS'
                ? 'bg-blue-50 border-blue-200'
                : task.status === 'SKIPPED'
                    ? 'bg-gray-50 border-gray-200 opacity-60'
                    : 'bg-white border-sage/30'} p-3 text-xs shadow-sm`}>
      <div className="flex items-start gap-2 mb-2">
        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${cfg.cls}`}>
          <Icon size={12}/>
        </div>
        <p className="font-bold text-forest leading-tight line-clamp-2 flex-1">{task.title}</p>
      </div>

      {!compact && (<p className="font-semibold text-sage bg-sage/10 px-1.5 py-0.5 rounded-full mb-1.5 w-fit truncate max-w-full">
          {task.skillName}
        </p>)}

      <div className="flex flex-wrap gap-1 mb-2">
        <span className="flex items-center gap-0.5 text-muted font-semibold">
          <Clock size={10}/> {task.plannedMinutes}m
        </span>
        <span className={`px-1.5 py-0.5 rounded-full font-bold ${priorityCls(task.priority)}`}>
          {task.priority}
        </span>
        <span className={`px-1.5 py-0.5 rounded-full font-bold ${statusCls(task.status)}`}>
          {task.status.replace('_', ' ')}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex gap-1 mt-1">
        {busy && <Loader2 size={12} className="animate-spin text-forest"/>}
        {!busy && task.status === 'PLANNED' && (<>
            <button onClick={() => update('IN_PROGRESS')} className="flex items-center gap-0.5 bg-forest text-cream px-2 py-1 rounded-lg font-bold hover:bg-forest-dark transition">
              <PlayCircle size={10}/> Start
            </button>
            <button onClick={() => update('SKIPPED')} className="flex items-center gap-0.5 bg-gray-100 text-gray-500 px-2 py-1 rounded-lg font-bold hover:bg-gray-200 transition">
              <SkipForward size={10}/> Skip
            </button>
          </>)}
        {!busy && task.status === 'IN_PROGRESS' && (<button onClick={() => update('COMPLETED')} className="flex items-center gap-0.5 bg-green-600 text-white px-2 py-1 rounded-lg font-bold hover:bg-green-700 transition">
            <CheckCircle2 size={10}/> Complete
          </button>)}
        {!busy && task.status === 'COMPLETED' && (<span className="flex items-center gap-0.5 text-green-600 font-bold">
            <CheckCircle2 size={12}/> Done
          </span>)}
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
                <span className="bg-forest/10 text-forest px-3 py-1 rounded-full">
                  📅 {new Date(plan.startDate).toLocaleDateString()} → {new Date(plan.endDate).toLocaleDateString()}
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
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-forest">Weekly Calendar</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => setWeekStart((prev) => addDays(prev, -7))} className="p-2 rounded-xl bg-white border border-sage/30 text-forest hover:bg-cream transition">
                <ChevronLeft size={18}/>
              </button>
              <span className="text-sm font-bold text-forest px-2">
                {formatHeader(weekStart, addDays(weekStart, 6))}
              </span>
              <button onClick={() => setWeekStart((prev) => addDays(prev, 7))} className="p-2 rounded-xl bg-white border border-sage/30 text-forest hover:bg-cream transition">
                <ChevronRight size={18}/>
              </button>
            </div>
          </div>

          {calendarLoading ? (<div className="flex items-center justify-center py-16">
              <Loader2 className="text-forest animate-spin" size={32}/>
            </div>) : (<>
              {/* Desktop: 7-col grid */}
              <div className="hidden md:grid grid-cols-7 gap-2">
                {weekDays.map((day, i) => {
                    const dayNum = day.getDay();
                    const isStudyDay = studyDayNums.includes(dayNum);
                    const dayTasks = tasksByDay(day);
                    const isToday = isoDate(day) === isoDate(new Date());
                    return (<div key={i} className={`rounded-2xl border min-h-32 p-2 ${isToday
                            ? 'bg-forest/5 border-forest/30'
                            : 'bg-white border-sage/30'}`}>
                      <div className="text-center mb-2">
                        <p className={`text-[10px] font-black uppercase tracking-wider ${isToday ? 'text-forest' : 'text-muted'}`}>
                          {DAYS[i].slice(0, 3)}
                        </p>
                        <p className={`text-base font-black ${isToday ? 'text-forest' : 'text-ink'}`}>
                          {formatDisplay(day).split(' ')[1]}
                        </p>
                      </div>
                      {!isStudyDay ? (<div className="text-center py-2">
                          <span className="text-[9px] font-bold bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full uppercase">
                            Rest
                          </span>
                        </div>) : dayTasks.length === 0 ? (<p className="text-[9px] text-muted text-center font-medium mt-2">No tasks</p>) : (<div className="space-y-1.5">
                          {dayTasks.map((t) => (<TaskCard key={t._id} task={t} onStatusChange={handleTaskStatus}/>))}
                        </div>)}
                    </div>);
                })}
              </div>

              {/* Mobile: accordion per day */}
              <div className="md:hidden space-y-3">
                {weekDays.map((day, i) => {
                    const dayNum = day.getDay();
                    const isStudyDay = studyDayNums.includes(dayNum);
                    const dayTasks = tasksByDay(day);
                    const isToday = isoDate(day) === isoDate(new Date());
                    return (<details key={i} open={isToday}>
                      <summary className={`flex items-center justify-between cursor-pointer p-3 rounded-2xl border ${isToday ? 'bg-forest/5 border-forest/30' : 'bg-white border-sage/30'}`}>
                        <span className={`font-black text-sm ${isToday ? 'text-forest' : 'text-ink'}`}>
                          {DAYS[i]} · {formatDisplay(day)}
                        </span>
                        <span className="text-xs font-semibold text-muted">
                          {isStudyDay ? `${dayTasks.length} task${dayTasks.length !== 1 ? 's' : ''}` : 'Rest'}
                        </span>
                      </summary>
                      {isStudyDay && (<div className="mt-2 space-y-2 px-2">
                          {dayTasks.length === 0 ? (<p className="text-xs text-muted font-medium pl-2">No tasks scheduled.</p>) : (dayTasks.map((t) => (<TaskCard key={t._id} task={t} onStatusChange={handleTaskStatus} compact/>)))}
                        </div>)}
                    </details>);
                })}
              </div>
            </>)}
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
                      <span className="text-xs text-muted font-semibold">
                        📅 {new Date(task.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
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
