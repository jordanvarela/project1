import React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Bell, BellOff, BookOpen, BriefcaseBusiness, Check, ChevronRight, CircleHelp, Clock3, Droplets, Dumbbell, Home, MapPin, Moon, Plus, Search, ShieldAlert, Sun, Trash2, TrendingUp, UserRound, Utensils, Wallet, Waves, HeartPulse, Plane, Lightbulb, CalendarDays, ListTodo, LogOut, CheckCircle2 } from 'lucide-react';
import { supabase } from './supabase';

const MODULES = [
  { id: 'life-admin', name: 'Life Admin', icon: CalendarDays, description: 'Bills, documents, renewals, appointments and reminders', fields: 'Add an appointment, bill, document, or reminder…', kinds: ['Bill', 'Document', 'Renewal', 'Appointment', 'Reminder'] },
  { id: 'student', name: 'Student Hub', icon: BookOpen, description: 'Classes, assignments, notes, study sessions and group work', fields: 'Add homework, class, note, or study session…', kinds: ['Homework', 'Class', 'Note', 'Study session', 'Group work'] },
  { id: 'home', name: 'Home Manager', icon: Home, description: 'Chores, repairs, household spending and shopping', fields: 'Add a chore, repair, expense, or shopping item…', kinds: ['Chore', 'Repair', 'Expense', 'Shopping'] },
  { id: 'local-planner', name: 'Local Day Planner', icon: MapPin, description: 'Events, restaurants, transit, maps and bookings', fields: 'Add an event, place, transit plan, or booking…', kinds: ['Event', 'Restaurant', 'Transit', 'Booking'] },
  { id: 'freelancer', name: 'Freelancer Desk', icon: BriefcaseBusiness, description: 'Leads, proposals, contracts, invoices and tax tasks', fields: 'Add a lead, project, invoice, or follow-up…', kinds: ['Lead', 'Project', 'Proposal', 'Contract', 'Invoice', 'Tax task'] },
  { id: 'meal-planner', name: 'Meal & Grocery Planner', icon: Utensils, description: 'Recipes, pantry, meal plans and shopping lists', fields: 'Add a recipe, pantry item, meal, or grocery…', kinds: ['Recipe', 'Pantry', 'Meal plan', 'Grocery'] },
  { id: 'finance', name: 'Personal Finance Coach', icon: Wallet, description: 'Budgets, subscriptions, savings goals and bills', fields: 'Add a budget, subscription, savings goal, or bill…', kinds: ['Budget', 'Subscription', 'Savings goal', 'Bill'] },
  { id: 'wellness', name: 'Wellness Routine', icon: HeartPulse, description: 'Sleep, movement, meals, mood and everyday habits', fields: 'Add a sleep, movement, meal, mood, or habit entry…', kinds: ['Sleep', 'Movement', 'Meal', 'Mood', 'Habit'] },
  { id: 'trip', name: 'Trip Organizer', icon: Plane, description: 'Itineraries, bookings, packing, maps and shared costs', fields: 'Add an itinerary stop, booking, packing item, or expense…', kinds: ['Itinerary', 'Booking', 'Packing', 'Map / place', 'Shared expense'] },
  { id: 'creator', name: 'Creator Studio', icon: Lightbulb, description: 'Ideas, scripts, publishing calendars and checklists', fields: 'Add an idea, script, post, or publishing task…', kinds: ['Idea', 'Script', 'Post', 'Checklist', 'Analytics note'] }
];
const CATEGORIES = ['Personal', 'Health', 'Homework', 'Work', 'Errands', 'Other'];
const QUICK = [150, 250, 350, 500];
const DEFAULTS = { goal: 2000, theme: 'light', reminder_minutes: 0, age_years: '', height_cm: '', weight_kg: '' };
const KEY = 'waterlog-react-v1';
const FACTS = ['Water helps regulate body temperature and transport nutrients. Needs vary day to day.', 'Foods like fruit, vegetables, soups, and yogurt also contribute to total water intake.', 'Thirst is a useful cue for many healthy adults. Heat, illness, and activity can change your needs.', 'If you exercise or sweat, take breaks and drink to thirst. There is no single extra amount for everyone.', 'Water needs vary with health, diet, climate, and life stage; a tracker is only a general guide.'];
const freshId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const localData = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saveLocal = data => localStorage.setItem(KEY, JSON.stringify(data));
const estimateWater = kg => Number(kg) >= 25 && Number(kg) <= 300 ? Math.round((Number(kg) * 30) / 50) * 50 : null;

function AuthGate() {
  const [signup, setSignup] = useState(false); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [message, setMessage] = useState('');
  const submit = async e => { e.preventDefault(); const result = signup ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password }); setMessage(result.error?.message || (signup && !result.data.session ? 'Check your email to confirm your account.' : '')); };
  return <main className="auth-page"><form className="auth-card" onSubmit={submit}><span className="logo-icon"><Droplets /></span><h1>{signup ? 'Create your account' : 'Welcome back'}</h1><p>One place for your day-to-day life.</p><label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input type="password" minLength="6" required value={password} onChange={e => setPassword(e.target.value)} /></label><button className="primary">{signup ? 'Sign up' : 'Sign in'}</button>{message && <small>{message}</small>}<button type="button" className="text-button" onClick={() => setSignup(!signup)}>{signup ? 'Already have an account? Sign in' : 'Create an account'}</button></form></main>;
}

export default function App() {
  const [session, setSession] = useState(null); const [authReady, setAuthReady] = useState(!supabase);
  const [logs, setLogs] = useState([]); const [tasks, setTasks] = useState([]); const [items, setItems] = useState([]); const [settings, setSettings] = useState(DEFAULTS); const [workoutDone, setWorkoutDone] = useState(false);
  const [tab, setTab] = useState('Today'); const [selectedModule, setSelectedModule] = useState(null); const [amount, setAmount] = useState(''); const [taskText, setTaskText] = useState(''); const [taskCategory, setTaskCategory] = useState('Personal'); const [newTitle, setNewTitle] = useState(''); const [newKind, setNewKind] = useState(''); const [newDate, setNewDate] = useState(''); const [newNotes, setNewNotes] = useState(''); const [search, setSearch] = useState(''); const [toast, setToast] = useState('');
  const toastRef = useRef(); const configured = Boolean(supabase); const user = session?.user; const today = dayKey();
  const notify = useCallback(text => { setToast(text); clearTimeout(toastRef.current); toastRef.current = setTimeout(() => setToast(''), 2800); }, []);

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); });
    const { data: auth } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setAuthReady(true); });
    return () => auth.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!configured || !user) {
      const data = localData(); setLogs(data.logs || []); setTasks(data.tasks || []); setItems(data.items || []); setSettings({ ...DEFAULTS, ...data.settings }); setWorkoutDone((data.workoutDays || []).includes(today)); return;
    }
    const [l, t, s, w, p] = await Promise.all([
      supabase.from('water_logs').select('id,amount_ml,consumed_at').gte('consumed_at', new Date(Date.now() - 8 * 86400000).toISOString()).order('consumed_at', { ascending: false }),
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('user_settings').select('*').maybeSingle(),
      supabase.from('workout_days').select('workout_date').eq('workout_date', today).maybeSingle(),
      supabase.from('planner_items').select('*').order('due_at', { ascending: true })
    ]);
    const error = l.error || t.error || s.error || w.error || p.error;
    if (error) notify(`Sync issue: ${error.message}. Check that the latest database migrations are installed.`);
    setLogs((l.data || []).map(x => ({ id: x.id, amount: Number(x.amount_ml), consumed_at: x.consumed_at })));
    setTasks((t.data || []).map(x => ({ ...x, category: x.category || 'Personal', done: Boolean(x.done) })));
    setItems(p.data || []);
    if (s.data) setSettings({ goal: s.data.goal_ml, theme: s.data.theme || 'light', reminder_minutes: s.data.reminder_minutes || 0, age_years: s.data.age_years ?? '', height_cm: s.data.height_cm ?? '', weight_kg: s.data.weight_kg ?? '' });
    setWorkoutDone(Boolean(w.data));
  }, [configured, user, today, notify]);
  useEffect(() => { if (authReady && (!configured || user)) refresh(); }, [authReady, configured, user, refresh]);
  useEffect(() => { document.documentElement.dataset.theme = settings.theme || 'light'; }, [settings.theme]);

  const persistSettings = async patch => {
    const next = { ...settings, ...patch }; setSettings(next);
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, settings: next }); return; }
    const { error } = await supabase.from('user_settings').upsert({ user_id: user.id, goal_ml: Number(next.goal) || 2000, theme: next.theme, reminder_minutes: Number(next.reminder_minutes) || 0, age_years: next.age_years === '' ? null : Number(next.age_years), height_cm: next.height_cm === '' ? null : Number(next.height_cm), weight_kg: next.weight_kg === '' ? null : Number(next.weight_kg) }, { onConflict: 'user_id' });
    if (error) notify(error.message);
  };
  const addWater = async value => {
    const ml = Math.round(Number(value)); if (!Number.isFinite(ml) || ml < 1 || ml > 5000) return notify('Enter an amount between 1 and 5,000 ml.');
    const row = { id: freshId(), amount: ml, consumed_at: new Date().toISOString() };
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, logs: [row, ...(data.logs || [])] }); }
    else { const { data, error } = await supabase.from('water_logs').insert({ user_id: user.id, amount_ml: ml }).select().single(); if (error) return notify(error.message); row.id = data.id; row.consumed_at = data.consumed_at; }
    setLogs(old => [row, ...old]); setAmount(''); notify(`${ml} ml logged.`);
  };
  const addTask = async e => {
    e.preventDefault(); const text = taskText.trim(); if (!text) return;
    const row = { id: freshId(), text, category: taskCategory, done: false, created_at: new Date().toISOString() };
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, tasks: [row, ...(data.tasks || [])] }); }
    else { const { data, error } = await supabase.from('tasks').insert({ user_id: user.id, text, category: taskCategory }).select().single(); if (error) return notify(error.message); Object.assign(row, data); }
    setTasks(old => [row, ...old]); setTaskText(''); notify('Task added.');
  };
  const toggleTask = async task => {
    const done = !task.done;
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, tasks: (data.tasks || []).map(x => x.id === task.id ? { ...x, done } : x) }); }
    else { const { error } = await supabase.from('tasks').update({ done }).eq('id', task.id); if (error) return notify(error.message); }
    setTasks(old => old.map(x => x.id === task.id ? { ...x, done } : x));
  };
  const toggleWorkout = async () => {
    const checked = !workoutDone;
    if (!configured || !user) { const data = localData(); const days = new Set(data.workoutDays || []); checked ? days.add(today) : days.delete(today); saveLocal({ ...data, workoutDays: [...days] }); }
    else if (checked) { const { error } = await supabase.from('workout_days').upsert({ user_id: user.id, workout_date: today }); if (error) return notify(error.message); }
    else { const { error } = await supabase.from('workout_days').delete().eq('user_id', user.id).eq('workout_date', today); if (error) return notify(error.message); }
    setWorkoutDone(checked);
  };
  const addModuleItem = async e => {
    e.preventDefault(); const title = newTitle.trim(); if (!title || !selectedModule) return;
    const row = { id: freshId(), module_id: selectedModule.id, kind: newKind || selectedModule.kinds[0], title, notes: newNotes.trim(), due_at: newDate ? new Date(`${newDate}T12:00:00`).toISOString() : null, done: false, amount: null };
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, items: [row, ...(data.items || [])] }); }
    else { const { data, error } = await supabase.from('planner_items').insert({ user_id: user.id, module_id: row.module_id, kind: row.kind, title: row.title, notes: row.notes, due_at: row.due_at, done: false }).select().single(); if (error) return notify(error.message); Object.assign(row, data); }
    setItems(old => [row, ...old]); setNewTitle(''); setNewNotes(''); setNewDate(''); notify(`${row.kind} added.`);
  };
  const toggleItem = async item => {
    const done = !item.done;
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, items: (data.items || []).map(x => x.id === item.id ? { ...x, done } : x) }); }
    else { const { error } = await supabase.from('planner_items').update({ done }).eq('id', item.id); if (error) return notify(error.message); }
    setItems(old => old.map(x => x.id === item.id ? { ...x, done } : x));
  };
  const deleteItem = async item => {
    if (!configured || !user) { const data = localData(); saveLocal({ ...data, items: (data.items || []).filter(x => x.id !== item.id) }); }
    else { const { error } = await supabase.from('planner_items').delete().eq('id', item.id); if (error) return notify(error.message); }
    setItems(old => old.filter(x => x.id !== item.id));
  };
  const enableReminders = async () => {
    if (!('Notification' in window)) return notify('Notifications are not available in this browser.');
    const permission = await Notification.requestPermission(); if (permission !== 'granted') return notify('Allow notifications in browser settings first.');
    await persistSettings({ reminder_minutes: settings.reminder_minutes ? 0 : 60 }); notify(settings.reminder_minutes ? 'Reminders off.' : 'Hourly reminders on while this app is open.');
  };
  useEffect(() => {
    if (!settings.reminder_minutes || !('Notification' in window) || Notification.permission !== 'granted') return;
    const timer = setInterval(() => { const last = logs.filter(x => dayKey(new Date(x.consumed_at)) === today).reduce((max, x) => Math.max(max, new Date(x.consumed_at).getTime()), new Date().setHours(0,0,0,0)); if (Date.now() - last >= settings.reminder_minutes * 60000) new Notification('Hydration check-in', { body: 'If you are thirsty, take a comfortable sip. No need to force water.' }); }, 60000);
    return () => clearInterval(timer);
  }, [settings.reminder_minutes, logs, today]);

  const todayLogs = logs.filter(x => dayKey(new Date(x.consumed_at)) === today); const total = todayLogs.reduce((sum, x) => sum + x.amount, 0); const goal = Number(settings.goal) || 2000;
  const weekly = useMemo(() => Array.from({ length: 7 }, (_, i) => { const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate() - 6 + i); const key = dayKey(date); return { day: new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(date), amount: logs.filter(x => dayKey(new Date(x.consumed_at)) === key).reduce((n,x)=>n+x.amount,0) }; }), [logs]);
  const activeModule = MODULES.find(x => x.id === selectedModule?.id); const moduleItems = items.filter(x => x.module_id === activeModule?.id).filter(x => `${x.title} ${x.notes} ${x.kind}`.toLowerCase().includes(search.toLowerCase()));
  if (!authReady) return <div className="loading-screen">Loading your workspace…</div>; if (configured && !user) return <AuthGate />;

  return <div className="app-shell">
    <aside className="sidebar"><a className="logo" href="#home"><span className="logo-icon"><Droplets size={21}/></span>allin<span className="logo-dot">.</span></a><p className="nav-label">YOUR SPACE</p><nav className="nav-list"><button className={`nav-item ${tab==='Today'?'active':''}`} onClick={()=>{setTab('Today');setSelectedModule(null)}}><Activity size={18}/>Today</button><button className={`nav-item ${tab==='Life Hub'?'active':''}`} onClick={()=>{setTab('Life Hub');setSelectedModule(null)}}><CircleHelp size={18}/>All-in-one hub<span className="nav-count">10</span></button><button className={`nav-item ${tab==='History'?'active':''}`} onClick={()=>{setTab('History');setSelectedModule(null)}}><Waves size={18}/>Hydration history</button></nav><div className="sidebar-bottom"><button className="nav-item" onClick={()=>persistSettings({theme:settings.theme==='dark'?'light':'dark'})}>{settings.theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}Theme: {settings.theme}</button><div className="user-chip"><span className="avatar"><UserRound size={17}/></span><span className="user-name">{user?.email?.split('@')[0]||'My workspace'}<small>{configured?'Synced account':'Saved on this device'}</small></span>{configured&&<button className="icon-button" onClick={()=>supabase.auth.signOut()} aria-label="Sign out"><LogOut size={15}/></button>}</div></div></aside>
    <main className="main-content"><header className="topbar"><div className="mobile-brand"><span className="logo-icon"><Droplets size={19}/></span><strong>allin<span className="logo-dot">.</span></strong></div><div className="date-pill">{new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</div><button className="theme-toggle" onClick={()=>persistSettings({theme:settings.theme==='dark'?'light':'dark'})} aria-label="Toggle theme">{settings.theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button></header>
      {!configured&&<div className="demo-banner"><CircleHelp size={16}/>Local demo mode: this browser only. Configure Supabase to sync your account across devices.</div>}
      <div className="page-heading"><div><p className="eyebrow">ONE PLACE FOR YOUR DAY</p><h1>{activeModule?activeModule.name:tab==='Today'?'Your day, at a glance':tab}</h1><p className="subtle">{activeModule?activeModule.description:'Bring wellness, school, home, work, plans, and creative projects together.'}</p></div><button className="icon-button reminder-button" onClick={enableReminders}>{settings.reminder_minutes?<Bell size={17}/>:<BellOff size={17}/>}<span>{settings.reminder_minutes?'Reminders on':'Reminders'}</span></button></div>
      {tab==='Life Hub'&&!activeModule&&<section className="module-grid">{MODULES.map(module=>{const Icon=module.icon;const count=items.filter(x=>x.module_id===module.id&&!x.done).length;return <button className="module-card" key={module.id} onClick={()=>{setSelectedModule(module);setNewKind(module.kinds[0]);setSearch('')}}><span className="module-icon"><Icon size={20}/></span><span className="module-card-title">{module.name}</span><span className="module-desc">{module.description}</span><span className="module-card-bottom">{count} open {count===1?'item':'items'}<ChevronRight size={15}/></span></button>})}</section>}
      {activeModule&&<section className="panel module-workspace"><div className="module-toolbar"><button className="outline-button" onClick={()=>{setSelectedModule(null);setTab('Life Hub')}}>← All areas</button><span className="subtle">{items.filter(x=>x.module_id===activeModule.id&&!x.done).length} open items</span></div><form className="module-form" onSubmit={addModuleItem}><div className="module-input-row"><select value={newKind||activeModule.kinds[0]} onChange={e=>setNewKind(e.target.value)} aria-label="Item type">{activeModule.kinds.map(kind=><option key={kind}>{kind}</option>)}</select><input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder={activeModule.fields} maxLength="160" required aria-label="Item title"/><button className="primary"><Plus size={16}/>Add</button></div><div className="module-input-row secondary-inputs"><input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)} aria-label="Date, optional"/><input value={newNotes} onChange={e=>setNewNotes(e.target.value)} placeholder="Notes, location, amount, link, or details (optional)" aria-label="Notes or details"/></div></form><div className="module-list-heading"><h2>{activeModule.name} list</h2><label className="search-box"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search items"/></label></div><div className="module-items">{moduleItems.length?moduleItems.map(item=><article className={`module-item ${item.done?'is-done':''}`} key={item.id}><button className={`check-button ${item.done?'checked':''}`} onClick={()=>toggleItem(item)} aria-label={item.done?'Mark incomplete':'Mark complete'}>{item.done&&<Check size={14}/>}</button><div className="module-item-main"><div className="module-item-title"><span className="kind-pill">{item.kind}</span><strong>{item.title}</strong></div>{item.notes&&<p>{item.notes}</p>}<small>{item.due_at?<><Clock3 size={12}/>{new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(new Date(item.due_at))}</>:'No date set'}</small></div><button className="delete-button" onClick={()=>deleteItem(item)} aria-label="Delete item"><Trash2 size={16}/></button></article>):<div className="empty-state"><CheckCircle2 size={22}/><span>{search?'No matching items.':'Nothing here yet — add your first item above.'}</span></div>}</div><p className="workspace-note">Use this area as a flexible list. Add relevant dates and notes; specialized integrations like maps, payment processing, calendars, and automatic bill detection are not connected in this starter.</p></section>}
      {tab==='Today'&&<><section className="summary-grid"><article className="panel hydration-card"><div className="panel-heading"><div><span className="icon-tile blue"><Droplets size={18}/></span><div><h2>Water today</h2><p>{total.toLocaleString()} ml logged</p></div></div><span className="today-tag">DAILY GOAL {goal.toLocaleString()}</span></div><div className="hydration-content"><div className="water-ring" style={{'--progress':`${Math.min(total/goal,1)*100}%`}}><div className="ring-center"><strong>{total.toLocaleString()}<small>ml</small></strong><span>of {goal.toLocaleString()} ml</span></div></div><div className="goal-details"><p><strong>{Math.max(goal-total,0).toLocaleString()} ml</strong> left to goal</p><div className="progress-track"><span style={{width:`${Math.min(total/goal,1)*100}%`}}/></div><div className="goal-edit"><span>Daily goal</span><label><input type="number" min="250" max="10000" step="250" value={settings.goal} onChange={e=>setSettings(s=>({...s,goal:e.target.value}))} onBlur={()=>persistSettings({goal:Math.max(250,Math.min(10000,Number(settings.goal)||2000))})}/>ml</label></div></div></div><div className="quick-add"><span>QUICK ADD</span><div>{QUICK.map(n=><button key={n} onClick={()=>addWater(n)}><Plus size={13}/>{n} ml</button>)}</div></div><form className="custom-add" onSubmit={e=>{e.preventDefault();addWater(amount)}}><input type="number" min="1" max="5000" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Other amount (ml)"/><button className="primary">Log water</button></form><button className={`workout-check ${workoutDone?'workout-done':''}`} onClick={toggleWorkout}><span className={`check-button ${workoutDone?'checked':''}`}>{workoutDone&&<Check size={14}/>}</span><Dumbbell size={17}/><span><strong>{workoutDone?'Workout checked off':'Did you work out today?'}</strong><small>Optional daily check-in; no extra water target assumed.</small></span></button></article><article className="panel week-card"><div className="panel-heading"><div><span className="icon-tile purple"><TrendingUp size={18}/></span><div><h2>Your week</h2><p>Hydration at a glance</p></div></div><strong className="week-total">{(weekly.reduce((n,x)=>n+x.amount,0)/1000).toFixed(1)} L</strong></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={weekly} margin={{top:8,right:8,left:-20,bottom:0}}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#35a9e8" stopOpacity={.3}/><stop offset="100%" stopColor="#35a9e8" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--chart-grid)"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'var(--muted)',fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:'var(--muted)',fontSize:10}}/><Tooltip formatter={v=>[`${Number(v).toLocaleString()} ml`,'Water']}/><Area type="monotone" dataKey="amount" stroke="#168bd2" fill="url(#fill)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div><div className="weekly-stats"><div><strong>{Math.round(weekly.reduce((n,x)=>n+x.amount,0)/7).toLocaleString()} ml</strong><span>daily average</span></div><div><strong>{tasks.filter(x=>x.done).length}</strong><span>tasks complete</span></div><div><strong>{workoutDone?'✓':'—'}</strong><span>workout today</span></div></div></article></section>
        <section className="panel safety-panel"><ShieldAlert size={20}/><div><h2>Hydration safety</h2><p>Don't force water or chug large amounts quickly. Needs vary by person and day; follow clinician advice, especially with heart or kidney conditions or prescribed fluid limits.</p></div></section><section className="panel health-fact-panel"><span className="icon-tile purple"><HeartPulse size={18}/></span><div><h2>A little health fact</h2><p>{FACTS[new Date().getDate()%FACTS.length]}</p></div></section>
        <section className="panel profile-panel"><div className="panel-heading"><div><span className="icon-tile blue"><UserRound size={18}/></span><div><h2>Personal hydration starting point</h2><p>Optional profile — not medical advice</p></div></div></div><form className="profile-form" onSubmit={e=>{e.preventDefault();persistSettings({age_years:settings.age_years,height_cm:settings.height_cm,weight_kg:settings.weight_kg})}}><label>Age<input type="number" min="13" max="120" value={settings.age_years} onChange={e=>setSettings(s=>({...s,age_years:e.target.value}))} placeholder="years"/></label><label>Height<input type="number" min="100" max="250" value={settings.height_cm} onChange={e=>setSettings(s=>({...s,height_cm:e.target.value}))} placeholder="cm"/></label><label>Weight<input type="number" min="25" max="300" step=".1" value={settings.weight_kg} onChange={e=>setSettings(s=>({...s,weight_kg:e.target.value}))} placeholder="kg"/></label><button className="primary">Save profile</button></form>{estimateWater(settings.weight_kg)&&Number(settings.age_years)>=18&&<p className="estimate-note">A rough adult starting estimate based on weight alone: <strong>{estimateWater(settings.weight_kg).toLocaleString()} ml/day</strong>. It is not a prescription; needs vary. Height is saved for reference, not used to claim precision.</p>}</section>
        <section className="panel tasks-panel"><div className="panel-heading"><div><span className="icon-tile peach"><ListTodo size={18}/></span><div><h2>Today's checklist</h2><p>Homework, errands, habits — keep it all together</p></div></div><button className="outline-button" onClick={()=>setTab('Life Hub')}>Open all-in-one hub <ChevronRight size={14}/></button></div><form className="task-form" onSubmit={addTask}><input maxLength="120" placeholder="Add homework, a reminder, or any task…" value={taskText} onChange={e=>setTaskText(e.target.value)} required/><select value={taskCategory} onChange={e=>setTaskCategory(e.target.value)}>{CATEGORIES.map(x=><option key={x}>{x}</option>)}</select><button className="primary"><Plus size={15}/>Add</button></form><div className="task-list">{tasks.slice(0,8).map(task=><div className={`task-row ${task.done?'completed':''}`} key={task.id}><button className={`check-button ${task.done?'checked':''}`} onClick={()=>toggleTask(task)} aria-label="Check off task">{task.done&&<Check size={14}/>}</button><span className="task-title">{task.text}</span><span className="category-pill">{task.category}</span></div>)}{!tasks.length&&<div className="empty-state">Add homework and other tasks to your checklist.</div>}</div></section></>}
      {tab==='History'&&<section className="panel history-panel"><div className="panel-heading"><div><span className="icon-tile cyan"><Waves size={18}/></span><div><h2>Seven-day water history</h2><p>Daily totals</p></div></div></div><div className="history-days">{weekly.slice().reverse().map(day=><div className="day-row" key={day.day}><span>{day.day}</span><div className="day-bar"><span style={{width:`${Math.min(day.amount/goal*100,100)}%`}}/></div><strong>{day.amount.toLocaleString()} ml</strong></div>)}</div>{logs.slice(0,25).map(log=><div className="log-row" key={log.id}><span className="log-drop"><Droplets size={15}/></span><span className="log-description"><strong>{log.amount} ml</strong><small>{new Date(log.consumed_at).toLocaleString()}</small></span></div>)}</section>}
      <footer className="page-footer"><span><Droplets size={14}/> One app, lots of little wins.</span></footer>
    </main><nav className="mobile-nav"><button className={tab==='Today'?'selected':''} onClick={()=>{setTab('Today');setSelectedModule(null)}}><Activity size={19}/>Today</button><button className={tab==='Life Hub'?'selected':''} onClick={()=>{setTab('Life Hub');setSelectedModule(null)}}><CircleHelp size={19}/>All-in-one</button><button className={tab==='History'?'selected':''} onClick={()=>{setTab('History');setSelectedModule(null)}}><Waves size={19}/>History</button></nav>{toast&&<div className="toast" role="status">{toast}</div>}
  </div>;
}
