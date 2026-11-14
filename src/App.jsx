import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Bell, BellOff, Check, ChevronDown, CircleHelp, Droplets, Dumbbell, History, ListTodo, LogOut, Moon, Plus, Sun, Trash2, TrendingUp, UserRound, Waves, HeartPulse, ShieldAlert } from 'lucide-react';
import { supabase } from './supabase';

const CATEGORIES = ['Personal', 'Health', 'Work', 'Errands', 'Other'];
const QUICK_AMOUNTS = [150, 250, 350, 500];
const DEFAULTS = { goal: 2000, theme: 'light', reminder_minutes: 0, age_years: '', height_cm: '', weight_kg: '' };
const LOCAL_KEY = 'waterlog-react-v1';
const HEALTH_FACTS = [
  'Water helps your body regulate temperature and transport nutrients. Needs vary from day to day.',
  'Thirst is a useful cue for many healthy adults. Hot weather, illness, and activity can change your needs.',
  'Foods such as fruit, vegetables, soups, and yogurt also contribute to your total water intake.',
  'If you exercise or sweat a lot, take regular breaks and drink to thirst. There is no single extra amount that fits everyone.',
  'Urine color can be one rough clue to hydration, but vitamins, foods, and medicines can change it too.'
];

function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function id() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function readLocal() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || { logs: [], tasks: [], settings: DEFAULTS, workoutDays: [] }; } catch { return { logs: [], tasks: [], settings: DEFAULTS, workoutDays: [] }; } }
function writeLocal(value) { localStorage.setItem(LOCAL_KEY, JSON.stringify(value)); }
function normalizedTask(row) { return { id: row.id, text: row.text, category: row.category || 'Personal', done: Boolean(row.done), created_at: row.created_at }; }
function normalizedLog(row) { return { id: row.id, amount: Number(row.amount_ml ?? row.amount), consumed_at: row.consumed_at || row.time }; }
function estimateGoal(weightKg) { const kg = Number(weightKg); return Number.isFinite(kg) && kg >= 25 && kg <= 300 ? Math.round((kg * 30) / 50) * 50 : null; }

function AuthScreen() {
  const [mode, setMode] = useState('login'); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = mode === 'login' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) setMessage('Check your email to confirm your account, then sign in.');
    } catch (error) { setMessage(error.message || 'Could not sign in. Please try again.'); } finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-card"><div className="brand-mark large"><Droplets size={28} /></div><p className="eyebrow">YOUR DAILY WELLNESS COMPANION</p><h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1><p className="subtle">Keep your hydration and daily plans in sync across devices.</p><form onSubmit={submit} className="auth-form"><label>Email<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="6" required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" /></label><button className="primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button></form>{message && <p className="form-message" role="status">{message}</p>}<p className="auth-switch">{mode === 'login' ? 'New to Waterlog?' : 'Already have an account?'} <button className="text-button" onClick={() => { setMessage(''); setMode(mode === 'login' ? 'signup' : 'login'); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p></div></main>;
}

function App() {
  const [session, setSession] = useState(null); const [authReady, setAuthReady] = useState(!supabase);
  const [logs, setLogs] = useState([]); const [tasks, setTasks] = useState([]); const [settings, setSettings] = useState(DEFAULTS);
  const [workoutDone, setWorkoutDone] = useState(false); const [amount, setAmount] = useState(''); const [taskText, setTaskText] = useState(''); const [category, setCategory] = useState('Personal');
  const [toast, setToast] = useState(''); const [busy, setBusy] = useState(false); const [tab, setTab] = useState('Today'); const [filter, setFilter] = useState('All');
  const toastTimer = useRef(); const lastReminder = useRef(Date.now()); const configured = Boolean(supabase); const user = session?.user;
  const notify = useCallback(message => { setToast(message); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 2600); }, []);
  const todayKey = dateKey(new Date());

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setAuthReady(true); });
    return () => listener.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!configured || !user) {
      const local = readLocal(); setLogs((local.logs || []).map(normalizedLog)); setTasks((local.tasks || []).map(normalizedTask));
      setSettings({ ...DEFAULTS, ...local.settings }); setWorkoutDone((local.workoutDays || []).includes(todayKey)); return;
    }
    setBusy(true);
    const [logResult, taskResult, settingResult, workoutResult] = await Promise.all([
      supabase.from('water_logs').select('id, amount_ml, consumed_at').gte('consumed_at', new Date(Date.now() - 8 * 86400000).toISOString()).order('consumed_at', { ascending: false }),
      supabase.from('tasks').select('id, text, category, done, created_at').order('created_at', { ascending: false }),
      supabase.from('user_settings').select('goal_ml, theme, reminder_minutes, age_years, height_cm, weight_kg').maybeSingle(),
      supabase.from('workout_days').select('workout_date').eq('workout_date', todayKey).maybeSingle()
    ]);
    const error = logResult.error || taskResult.error || settingResult.error || workoutResult.error;
    if (error) notify(error.message);
    setLogs((logResult.data || []).map(normalizedLog)); setTasks((taskResult.data || []).map(normalizedTask));
    const remote = settingResult.data;
    setSettings(remote ? { goal: remote.goal_ml, theme: remote.theme || 'light', reminder_minutes: remote.reminder_minutes || 0, age_years: remote.age_years ?? '', height_cm: remote.height_cm ?? '', weight_kg: remote.weight_kg ?? '' } : DEFAULTS);
    setWorkoutDone(Boolean(workoutResult.data)); setBusy(false);
  }, [configured, user, notify, todayKey]);

  useEffect(() => { if (authReady && (!configured || user)) refresh(); }, [authReady, configured, user, refresh]);
  useEffect(() => { document.documentElement.dataset.theme = settings.theme || 'light'; }, [settings.theme]);

  const todayLogs = useMemo(() => logs.filter(item => dateKey(new Date(item.consumed_at)) === todayKey), [logs, todayKey]);
  const total = todayLogs.reduce((sum, item) => sum + item.amount, 0); const goal = Number(settings.goal) || 2000;
  const progress = Math.min(total / Math.max(goal, 1), 1); const remaining = Math.max(goal - total, 0);
  const weekData = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (6 - index)); const key = dateKey(day);
    return { day: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day), date: key, intake: logs.filter(row => dateKey(new Date(row.consumed_at)) === key).reduce((sum, row) => sum + row.amount, 0), goal };
  }), [logs, goal]);
  const weekTotal = weekData.reduce((sum, item) => sum + item.intake, 0); const goalsMet = weekData.filter(item => item.intake >= item.goal).length;
  const filteredTasks = filter === 'All' ? tasks : tasks.filter(task => task.category === filter);
  const suggestedGoal = estimateGoal(settings.weight_kg);
  const healthFact = HEALTH_FACTS[(new Date().getDate() - 1) % HEALTH_FACTS.length];

  async function persistSettings(next) {
    const updated = { ...settings, ...next }; setSettings(updated);
    if (!configured || !user) { const local = readLocal(); writeLocal({ ...local, settings: updated }); return; }
    const { error } = await supabase.from('user_settings').upsert({ user_id: user.id, goal_ml: Number(updated.goal) || 2000, theme: updated.theme, reminder_minutes: Number(updated.reminder_minutes) || 0, age_years: updated.age_years === '' ? null : Number(updated.age_years), height_cm: updated.height_cm === '' ? null : Number(updated.height_cm), weight_kg: updated.weight_kg === '' ? null : Number(updated.weight_kg) }, { onConflict: 'user_id' });
    if (error) notify(error.message);
  }

  async function addWater(value) {
    const ml = Math.round(Number(value)); if (!Number.isFinite(ml) || ml < 1 || ml > 5000) { notify('Enter an amount between 1 and 5,000 ml.'); return; }
    const row = { id: id(), amount: ml, consumed_at: new Date().toISOString() };
    if (!configured || !user) { const local = readLocal(); writeLocal({ ...local, logs: [row, ...(local.logs || [])] }); }
    else { const { data, error } = await supabase.from('water_logs').insert({ user_id: user.id, amount_ml: ml, consumed_at: row.consumed_at }).select('id, amount_ml, consumed_at').single(); if (error) { notify(error.message); return; } Object.assign(row, normalizedLog(data)); }
    setLogs(current => [row, ...current]); setAmount(''); lastReminder.current = Date.now(); notify(`${ml} ml logged — nice work!`);
  }

  async function addTask(event) {
    event.preventDefault(); const text = taskText.trim(); if (!text) return;
    const row = { id: id(), text, category, done: false, created_at: new Date().toISOString() };
    if (!configured || !user) { const local = readLocal(); writeLocal({ ...local, tasks: [row, ...(local.tasks || [])] }); }
    else { const { data, error } = await supabase.from('tasks').insert({ user_id: user.id, text, category, done: false }).select('id, text, category, done, created_at').single(); if (error) { notify(error.message); return; } Object.assign(row, normalizedTask(data)); }
    setTasks(current => [row, ...current]); setTaskText(''); notify('Task added.');
  }
  async function toggleTask(task) {
    const done = !task.done;
    if (!configured || !user) { const local = readLocal(); writeLocal({ ...local, tasks: (local.tasks || []).map(item => item.id === task.id ? { ...item, done } : item) }); }
    else { const { error } = await supabase.from('tasks').update({ done }).eq('id', task.id); if (error) { notify(error.message); return; } }
    setTasks(current => current.map(item => item.id === task.id ? { ...item, done } : item));
  }
  async function deleteTask(taskId) {
    if (!configured || !user) { const local = readLocal(); writeLocal({ ...local, tasks: (local.tasks || []).filter(item => item.id !== taskId) }); }
    else { const { error } = await supabase.from('tasks').delete().eq('id', taskId); if (error) { notify(error.message); return; } }
    setTasks(current => current.filter(item => item.id !== taskId)); notify('Task deleted.');
  }
  async function setWorkout(checked) {
    if (!configured || !user) { const local = readLocal(); const days = new Set(local.workoutDays || []); checked ? days.add(todayKey) : days.delete(todayKey); writeLocal({ ...local, workoutDays: [...days] }); }
    else if (checked) { const { error } = await supabase.from('workout_days').upsert({ user_id: user.id, workout_date: todayKey }, { onConflict: 'user_id,workout_date' }); if (error) { notify(error.message); return; } }
    else { const { error } = await supabase.from('workout_days').delete().eq('user_id', user.id).eq('workout_date', todayKey); if (error) { notify(error.message); return; } }
    setWorkoutDone(checked); notify(checked ? 'Workout checked off. Great job!' : 'Workout checkmark removed.');
  }
  async function saveProfile(event) {
    event.preventDefault();
    const age = settings.age_years === '' ? '' : Number(settings.age_years); const height = settings.height_cm === '' ? '' : Number(settings.height_cm); const weight = settings.weight_kg === '' ? '' : Number(settings.weight_kg);
    if ((age !== '' && (age < 13 || age > 120)) || (height !== '' && (height < 100 || height > 250)) || (weight !== '' && (weight < 25 || weight > 300))) { notify('Check your profile values and try again.'); return; }
    await persistSettings({ age_years: age, height_cm: height, weight_kg: weight }); notify('Profile saved.');
  }
  async function useSuggestedGoal() { if (!suggestedGoal) return; await persistSettings({ goal: suggestedGoal }); notify(`Set a rough starting goal of ${suggestedGoal.toLocaleString()} ml.`); }
  async function enableReminders() {
    if (!('Notification' in window)) { notify('This browser does not support notifications.'); return; }
    const permission = await Notification.requestPermission(); if (permission !== 'granted') { notify('Allow notifications in browser settings to enable reminders.'); return; }
    persistSettings({ reminder_minutes: settings.reminder_minutes || 60 }); notify('Reminders enabled while the app is open.');
  }
  useEffect(() => {
    if (!settings.reminder_minutes || !('Notification' in window) || Notification.permission !== 'granted') return;
    const timer = setInterval(() => {
      const lastDrink = todayLogs.length ? Math.max(...todayLogs.map(item => new Date(item.consumed_at).getTime())) : new Date().setHours(0, 0, 0, 0);
      if (Date.now() - Math.max(lastDrink, lastReminder.current) >= settings.reminder_minutes * 60000) {
        new Notification('Hydration check-in 💧', { body: 'If you are thirsty, take a comfortable sip. No need to force water.' }); lastReminder.current = Date.now();
      }
    }, 30000); return () => clearInterval(timer);
  }, [settings.reminder_minutes, todayLogs]);
  async function signOut() { await supabase.auth.signOut(); }
  if (!authReady) return <div className="loading-screen">Loading Waterlog…</div>;
  if (configured && !user) return <AuthScreen />;
  const greeting = user?.email?.split('@')[0] || 'friend';
  const profileForm = <section className="panel profile-panel"><div className="panel-heading"><div><span className="icon-tile blue"><HeartPulse size={18} /></span><div><h2>Your profile & hydration estimate</h2><p>Optional details help set a starting point</p></div></div></div><form className="profile-form" onSubmit={saveProfile}><label>Age (years)<input type="number" min="13" max="120" value={settings.age_years} onChange={e => setSettings(s => ({ ...s, age_years: e.target.value }))} placeholder="e.g. 30" /></label><label>Height (cm)<input type="number" min="100" max="250" value={settings.height_cm} onChange={e => setSettings(s => ({ ...s, height_cm: e.target.value }))} placeholder="e.g. 170" /></label><label>Weight (kg)<input type="number" min="25" max="300" step="0.1" value={settings.weight_kg} onChange={e => setSettings(s => ({ ...s, weight_kg: e.target.value }))} placeholder="e.g. 70" /></label><button className="primary" type="submit">Save profile</button></form>{settings.age_years !== '' && Number(settings.age_years) < 18 ? <p className="estimate-note">For people under 18, hydration needs vary with growth and activity. Ask a parent/guardian or healthcare professional for guidance; this app won't estimate a target from weight.</p> : suggestedGoal ? <div className="estimate-row"><p><strong>Rough starting point: {suggestedGoal.toLocaleString()} ml/day</strong><br /><span>Based on weight only (about 30 ml/kg), not a medical prescription.</span></p><button className="outline-button" onClick={useSuggestedGoal}>Use estimate</button></div> : <p className="estimate-note">Add your weight for a rough estimate. Height and age are saved for reference; they do not determine an exact personal water requirement.</p>}<p className="estimate-note">Needs vary with activity, climate, diet, pregnancy, and health. Total water also comes from food. Ask a healthcare professional for personal advice, especially for kidney or heart conditions.</p></section>;

  return <div className="app-shell">
    <aside className="sidebar"><a className="logo" href="#today"><span className="logo-icon"><Droplets size={22} /></span><span>waterlog<span className="logo-dot">.</span></span></a><p className="nav-label">MENU</p><nav className="nav-list" aria-label="Main navigation">{[['Today', Activity], ['History', History], ['Tasks', ListTodo]].map(([label, Icon]) => <button key={label} className={`nav-item ${tab === label ? 'active' : ''}`} onClick={() => setTab(label)}><Icon size={18} /><span>{label}</span>{label === 'Tasks' && <span className="nav-count">{tasks.filter(t => !t.done).length}</span>}</button>)}</nav><div className="sidebar-bottom"><button className="nav-item" onClick={() => persistSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}>{settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}<span>{settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span></button><div className="user-chip"><span className="avatar"><UserRound size={17} /></span><span className="user-name">{configured ? greeting : 'Demo account'}<small>{configured ? user.email : 'Saved on this device'}</small></span>{configured && <button className="icon-button" title="Sign out" onClick={signOut}><LogOut size={16} /></button>}</div></div></aside>
    <main className="main-content"><header className="topbar"><div className="mobile-brand"><span className="logo-icon"><Droplets size={20} /></span><strong>waterlog<span className="logo-dot">.</span></strong></div><div className="date-pill">{new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</div><button className="theme-toggle" onClick={() => persistSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })} aria-label="Toggle dark mode">{settings.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button></header>
      {!configured && <div className="demo-banner"><CircleHelp size={16} /> Demo mode saves on this device. Configure Supabase to enable accounts and cross-device sync.</div>}
      <div className="page-heading"><div><p className="eyebrow">YOUR WELLNESS DASHBOARD</p><h1>{tab === 'Today' ? `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${greeting}` : tab}</h1><p className="subtle">{tab === 'Today' ? 'Small habits make a big difference.' : tab === 'History' ? 'Your hydration trends over the last seven days.' : 'Make today count, one task at a time.'}</p></div><div className="heading-actions"><button className="icon-button reminder-button" onClick={settings.reminder_minutes ? () => persistSettings({ reminder_minutes: 0 }) : enableReminders} title={settings.reminder_minutes ? 'Turn off reminders' : 'Enable hydration reminders'}>{settings.reminder_minutes ? <Bell size={18} /> : <BellOff size={18} />}<span>{settings.reminder_minutes ? 'Reminders on' : 'Reminders'}</span></button></div></div>
      {tab !== 'Tasks' && <><section className="summary-grid"><article className="panel hydration-card"><div className="panel-heading"><div><span className="icon-tile blue"><Droplets size={18} /></span><div><h2>Today's hydration</h2><p>Keep your energy flowing</p></div></div><span className="today-tag">TODAY</span></div><div className="hydration-content"><div className="water-ring" style={{ '--progress': `${progress * 100}%` }}><div className="ring-center"><strong>{total.toLocaleString()}<small>ml</small></strong><span>of {goal.toLocaleString()} ml</span></div></div><div className="goal-details"><p><strong>{remaining.toLocaleString()} ml</strong> left to reach your goal</p><div className="progress-track"><span style={{ width: `${progress * 100}%` }} /></div><div className="goal-edit"><span>Daily goal</span><label><input aria-label="Daily water goal in milliliters" type="number" min="250" max="10000" step="250" value={settings.goal} onChange={e => setSettings(s => ({ ...s, goal: Number(e.target.value) }))} onBlur={e => { const val = Math.min(10000, Math.max(250, Number(e.target.value) || 2000)); persistSettings({ goal: val }); }} /> ml</label></div></div></div><div className="quick-add"><span>QUICK ADD</span><div>{QUICK_AMOUNTS.map(ml => <button key={ml} onClick={() => addWater(ml)}><Plus size={14} />{ml} ml</button>)}</div></div><form className="custom-add" onSubmit={e => { e.preventDefault(); addWater(amount); }}><input type="number" min="1" max="5000" placeholder="Other amount (ml)" value={amount} onChange={e => setAmount(e.target.value)} aria-label="Custom water amount in milliliters" /><button className="primary">Log water</button></form><div className="workout-check"><button className={`check-button workout-check-button ${workoutDone ? 'checked' : ''}`} onClick={() => setWorkout(!workoutDone)} aria-pressed={workoutDone} aria-label={workoutDone ? 'Undo workout completed' : 'Mark workout completed'}>{workoutDone && <Check size={14} />}</button><Dumbbell size={17} /><span><strong>{workoutDone ? 'Workout done today!' : 'Did you work out today?'}</strong><small>Check this off if you exercised. No extra water target is assumed.</small></span></div></article>
      <article className="panel week-card"><div className="panel-heading"><div><span className="icon-tile purple"><TrendingUp size={18} /></span><div><h2>Weekly summary</h2><p>Your last 7 days</p></div></div><span className="week-total">{(weekTotal / 1000).toFixed(1)} L</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={weekData} margin={{ top: 10, right: 6, left: -22, bottom: 0 }}><defs><linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#35a9e8" stopOpacity={0.28} /><stop offset="100%" stopColor="#35a9e8" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} /><Tooltip formatter={value => [`${Number(value).toLocaleString()} ml`, 'Water']} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)' }} /><Area type="monotone" dataKey="intake" stroke="#168bd2" strokeWidth={3} fill="url(#waterFill)" activeDot={{ r: 5 }} /></AreaChart></ResponsiveContainer></div><div className="weekly-stats"><div><strong>{goalsMet}/7</strong><span>goals reached</span></div><div><strong>{Math.round(weekTotal / 7).toLocaleString()} ml</strong><span>daily average</span></div><div><strong>{Math.round((goalsMet / 7) * 100)}%</strong><span>consistency</span></div></div></article></section>
      <section className="panel health-fact-panel"><span className="icon-tile purple"><HeartPulse size={18} /></span><div><h2>A little health fact</h2><p>{healthFact}</p></div></section>
      <section className="panel safety-panel"><ShieldAlert size={20} /><div><h2>A gentle reminder: don't overdo water</h2><p>Do not force yourself to drink or chug large amounts quickly. Too much water in a short time can be dangerous. Sip to thirst and follow any fluid limits from your clinician. Confusion, severe headache, vomiting, or seizures after heavy water intake need urgent medical attention.</p></div></section>
      {profileForm}
      <section className="panel history-panel"><div className="panel-heading"><div><span className="icon-tile cyan"><Waves size={18} /></span><div><h2>{tab === 'History' ? '7-day hydration history' : "Today's drink history"}</h2><p>{tab === 'History' ? 'Daily totals and individual entries' : `${todayLogs.length} ${todayLogs.length === 1 ? 'drink' : 'drinks'} logged today`}</p></div></div>{tab === 'Today' && <button className="subtle-button" onClick={() => setTab('History')}>View history <ChevronDown size={15} /></button>}</div>{tab === 'History' ? <div className="history-days">{weekData.slice().reverse().map(day => { const dayLogs = logs.filter(row => dateKey(new Date(row.consumed_at)) === day.date); return <div className="day-row" key={day.date}><span className="day-date">{day.date === todayKey ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${day.date}T12:00:00`))}</span><div className="day-bar"><span style={{ width: `${Math.min(day.intake / Math.max(goal, 1) * 100, 100)}%` }} /></div><strong>{day.intake.toLocaleString()} ml</strong><span className={`goal-status ${day.intake >= day.goal ? 'met' : ''}`}>{day.intake >= day.goal ? 'Goal met' : `${dayLogs.length} drinks`}</span></div>; })}</div> : <div className="log-list">{todayLogs.length ? todayLogs.slice().sort((a,b) => new Date(b.consumed_at)-new Date(a.consumed_at)).map(row => <div className="log-row" key={row.id}><span className="log-drop"><Droplets size={16} /></span><span className="log-description"><strong>Water</strong><small>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(row.consumed_at))}</small></span><strong className="log-amount">+{row.amount.toLocaleString()} ml</strong></div>) : <div className="empty-state"><Droplets size={22} /><span>No water logged yet. Add your first glass above.</span></div>}</div>}</section></>}
      {tab !== 'History' && <section className="panel tasks-panel"><div className="panel-heading"><div><span className="icon-tile peach"><ListTodo size={18} /></span><div><h2>Today's tasks</h2><p>{tasks.filter(task => task.done).length} of {tasks.length} completed</p></div></div><div className="task-filter"><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter tasks by category"><option>All</option>{CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></div></div><form className="task-form" onSubmit={addTask}><input maxLength="120" placeholder="What do you need to do?" value={taskText} onChange={e => setTaskText(e.target.value)} aria-label="New task" required /><select value={category} onChange={e => setCategory(e.target.value)} aria-label="Task category">{CATEGORIES.map(item => <option key={item}>{item}</option>)}</select><button className="primary" aria-label="Add task"><Plus size={17} /><span>Add task</span></button></form><div className="task-list">{filteredTasks.length ? filteredTasks.map(task => <div className={`task-row ${task.done ? 'completed' : ''}`} key={task.id}><button className={`check-button ${task.done ? 'checked' : ''}`} aria-label={task.done ? `Mark ${task.text} incomplete` : `Complete ${task.text}`} onClick={() => toggleTask(task)}>{task.done && <Check size={14} />}</button><span className="task-title">{task.text}</span><span className={`category-pill category-${task.category.toLowerCase()}`}>{task.category}</span><button className="delete-button" onClick={() => deleteTask(task.id)} aria-label={`Delete ${task.text}`}><Trash2 size={16} /></button></div>) : <div className="empty-state"><Check size={22} /><span>{tasks.length ? 'No tasks in this category.' : 'Nothing on your list yet. Add a task above.'}</span></div>}</div></section>}
      <footer className="page-footer"><span><Droplets size={14} /> Stay hydrated, take it one step at a time.</span>{busy && <span>Syncing…</span>}</footer>
    </main><nav className="mobile-nav" aria-label="Mobile navigation">{[['Today', Activity], ['History', History], ['Tasks', ListTodo]].map(([label, Icon]) => <button key={label} className={tab === label ? 'selected' : ''} onClick={() => setTab(label)}><Icon size={20} /><span>{label}</span></button>)}</nav>{toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
export default App;
