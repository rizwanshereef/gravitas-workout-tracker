import React, { useState, useEffect, useRef, useMemo, Suspense, lazy } from 'react';
import { Activity, Dumbbell, History, Save, Plus, ChevronRight, ChevronDown, ChevronUp, CheckCircle2, Trash2, Scale, PlusCircle, Calendar, X, Users, Lock, LogOut, Info, Sparkles, MessageCircle, Bot, Send, Loader2, Timer, LayoutDashboard, Check, User, Heart, Trophy, Target, Zap, Award, Download, Moon, GripVertical, Watch, Flame, Settings, Shield, Search } from 'lucide-react';
import { signInWithCustomToken, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, addDoc, setDoc, updateDoc, onSnapshot, deleteDoc, doc, getDocs, increment } from 'firebase/firestore';
import { DEFAULT_CATALOG } from './data/workoutCatalog';
import { auth, db, appId } from './firebase';
import { GravitasIcon, GravitasMark } from './components/GravitasLogo';

const AuthScreen = lazy(() => import('./components/AuthScreen'));
const AnalyticsCharts = lazy(() => import('./components/AnalyticsCharts'));
const WatchView = lazy(() => import('./components/WatchView'));

// --- Global Styles & Keyframes ---
const globalStyles = `
  .hide-scrollbar::-webkit-scrollbar { display: none; }
  .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
  .heatmap-cell { transition: all 0.2s; }
  .heatmap-cell:hover { transform: scale(1.2); z-index: 10; border-radius: 4px; }
  
  @keyframes confettiFall {
    0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
    100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
  }
  .confetti-piece {
    position: fixed;
    animation: confettiFall 2.5s ease-in forwards;
    z-index: 9999;
    pointer-events: none;
  }
`;

// --- Custom Confetti Component ---
const CustomConfetti = () => {
    const [pieces, setPieces] = useState([]);
    useEffect(() => {
        const newPieces = Array.from({ length: 60 }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}vw`,
            animationDelay: `${Math.random() * 0.5}s`,
            color: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'][Math.floor(Math.random() * 6)]
        }));
        setPieces(newPieces);
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
            {pieces.map(p => (
                <div key={p.id} className="confetti-piece w-3 h-3 rounded-sm absolute -top-4 shadow-lg" 
                     style={{ left: p.left, backgroundColor: p.color, animationDelay: p.animationDelay }} />
            ))}
        </div>
    );
};

const ExerciseThumbnail = ({ src, alt }) => {
    const [failed, setFailed] = useState(false);
    useEffect(() => { setFailed(false); }, [src]);
    if (!src || failed) return <Dumbbell size={24} className="text-slate-800" />;
    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className="w-10 h-10 object-contain opacity-80"
        />
    );
};

// --- Components ---
const ScrollWheel = ({ items, value, onChange, label }) => {
    const wheelRef = useRef(null);
    const itemHeight = 48; 

    useEffect(() => {
        if (wheelRef.current) {
            const index = items.findIndex(item => item.value === value);
            if (index !== -1) wheelRef.current.scrollTop = index * itemHeight;
        }
    }, [items, value]); 

    const handleScroll = (e) => {
        const index = Math.round(e.target.scrollTop / itemHeight);
        if (items[index] && items[index].value !== value) {
            onChange(items[index].value);
        }
    };

    return (
        <div className="flex-1 h-56 relative overflow-hidden bg-slate-800/80 rounded-2xl border border-slate-700/50 shadow-inner">
            <div className="absolute top-1/2 left-0 right-0 h-12 -translate-y-1/2 bg-slate-700/60 pointer-events-none border-y border-slate-600"></div>
            <div ref={wheelRef} onScroll={handleScroll} className="h-full overflow-y-auto snap-y snap-mandatory hide-scrollbar relative z-10">
                <div className="h-[calc(50%-1.5rem)] shrink-0 pointer-events-none"></div>
                {items.map((item, idx) => (
                    <div 
                        key={`${item.value}-${idx}`} 
                        onClick={() => {
                            onChange(item.value);
                            wheelRef.current.scrollTo({ top: idx * itemHeight, behavior: 'smooth' });
                        }}
                        className={`h-12 flex items-center justify-center snap-center cursor-pointer transition-all duration-200 ${value === item.value ? 'text-white text-2xl font-black' : 'text-slate-500 text-lg font-medium hover:text-slate-300'}`}
                    >
                        {item.label}
                    </div>
                ))}
                <div className="h-[calc(50%-1.5rem)] shrink-0 pointer-events-none"></div>
            </div>
            {label && <div className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400 font-bold pointer-events-none z-20 text-sm">{label}</div>}
        </div>
    );
};

// --- Routine Data & Stretching Map ---
const AVAILABLE_ROUTINES = ['Push', 'Pull', 'Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Upper', 'Lower', 'Full Body', 'Cardio', 'Custom'];

const generateRoutine = (style, daysPerWeekStr) => {
    const num = parseInt(daysPerWeekStr.charAt(0)) || 3;
    if (style === 'PPL (Push/Pull/Legs)') {
        if (num === 2) return ['Push', 'Pull'];
        if (num === 3) return ['Push', 'Pull', 'Legs'];
        if (num === 4) return ['Push', 'Pull', 'Legs', 'Full Body'];
        if (num === 5) return ['Push', 'Pull', 'Legs', 'Upper', 'Lower'];
        if (num === 6) return ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'];
        return ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Cardio'];
    } else if (style === 'Upper/Lower') {
        if (num === 2) return ['Upper', 'Lower'];
        if (num === 3) return ['Upper', 'Lower', 'Full Body'];
        if (num === 4) return ['Upper', 'Lower', 'Upper', 'Lower'];
        if (num === 5) return ['Upper', 'Lower', 'Push', 'Pull', 'Legs'];
        if (num === 6) return ['Upper', 'Lower', 'Upper', 'Lower', 'Upper', 'Lower'];
        return ['Upper', 'Lower', 'Upper', 'Lower', 'Upper', 'Lower', 'Cardio'];
    } else if (style === 'Body Part Split') {
        if (num <= 3) return ['Chest', 'Back', 'Legs'];
        if (num === 4) return ['Chest', 'Back', 'Legs', 'Shoulders'];
        if (num === 5) return ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs'];
        if (num === 6) return ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Full Body'];
        return ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Full Body', 'Cardio'];
    } else {
        return Array(num).fill('Custom');
    }
};

// --- MAIN TRACKER COMPONENT ---
function TrackerDashboard({ user, userProfile, aiConfig, updateAiConfig }) {
  const [catalog, setCatalog] = useState(DEFAULT_CATALOG);
  const WORKOUT_SEQUENCE = catalog.workoutSequence || DEFAULT_CATALOG.workoutSequence;
  const STRETCHES = catalog.stretches || DEFAULT_CATALOG.stretches;
  const AI_INSIGHTS = catalog.aiInsights || DEFAULT_CATALOG.aiInsights;
  const TEMPLATES = catalog.templates || DEFAULT_CATALOG.templates;
  const CATEGORY_EXERCISES = catalog.categoryExercises || DEFAULT_CATALOG.categoryExercises;

  useEffect(() => {
    if (!user) return;
    const catalogRef = doc(db, 'artifacts', appId, 'public', 'data', 'catalog', 'workouts');
    const unsubscribeCatalog = onSnapshot(catalogRef, async (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCatalog({
          workoutSequence: data.workoutSequence || DEFAULT_CATALOG.workoutSequence,
          stretches: { ...DEFAULT_CATALOG.stretches, ...(data.stretches || {}) },
          aiInsights: data.aiInsights || DEFAULT_CATALOG.aiInsights,
          templates: { ...DEFAULT_CATALOG.templates, ...(data.templates || {}) },
          categoryExercises: { ...DEFAULT_CATALOG.categoryExercises, ...(data.categoryExercises || {}) },
        });
      } else {
        try {
          await setDoc(catalogRef, {
            ...DEFAULT_CATALOG,
            updatedAt: new Date().toISOString(),
          });
        } catch (err) {
          console.error("Catalog seed skipped or failed:", err);
        }
      }
    }, (error) => console.error("Catalog fetch error:", error));

    return () => unsubscribeCatalog();
  }, [user]);

  const [nameInput, setNameInput] = useState(userProfile?.name || user?.displayName || '');
  useEffect(() => {
    setNameInput(userProfile?.name || user?.displayName || '');
  }, [userProfile?.name, user?.displayName]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeTemplate, setActiveTemplate] = useState('Push');
  const [sessionData, setSessionData] = useState({});
  const [history, setHistory] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [dayExercises, setDayExercises] = useState([]);
  const [expandedExercises, setExpandedExercises] = useState({});
  const [recommendedTemplate, setRecommendedTemplate] = useState('');
  const [customTemplates, setCustomTemplates] = useState({});
  
  const [restTimeLeft, setRestTimeLeft] = useState(0);
  const [restEndTime, setRestEndTime] = useState(null);
  const [isResting, setIsResting] = useState(false);
  const [defaultRestSeconds, setDefaultRestSeconds] = useState(60);
  const [bodyMetrics, setBodyMetrics] = useState([]);
  const [confirmDeleteWorkoutId, setConfirmDeleteWorkoutId] = useState(null);
  const [catalogCategory, setCatalogCategory] = useState('Push');
  const [newCatalogExercise, setNewCatalogExercise] = useState('');
  const [activePicker, setActivePicker] = useState(null);
  const [pickerValues, setPickerValues] = useState({ primary: 0, secondary: 0, weightType: 'total' });

  const [draggedIdx, setDraggedIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const [showConfetti, setShowConfetti] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [dailyInsight, setDailyInsight] = useState('');
  const [selectedChartExercise, setSelectedChartExercise] = useState('');

  // Role & effective AI feature flags
  const isAdmin = userProfile?.role === 'admin';
  const canUseChatbot = aiConfig.enableChatbot && !userProfile?.aiDisabled && !userProfile?.aiCoachDisabled;
  const canUseInsights = aiConfig.enableInsights && !userProfile?.aiDisabled && !userProfile?.aiInsightsDisabled;

  // Admin Dashboard state
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState(null);
  const [adminToast, setAdminToast] = useState('');

  // AI Coach Chatbot State
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'model',
      text: "Hey! I'm your AI Fitness Coach. I have your fitness profile and recent workout history ready—ask me about form, warm-ups, recovery, or let me generate a custom session for you!"
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isGeneratingWorkout, setIsGeneratingWorkout] = useState(false);
  const chatEndRef = useRef(null);

  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [selectedNewExercise, setSelectedNewExercise] = useState('');
  const [isCustomExercise, setIsCustomExercise] = useState(false);

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2600);
  };

  const showError = (msg) => {
    setErrorBanner(msg);
    setTimeout(() => setErrorBanner(''), 3500);
  };

  useEffect(() => {
    setDailyInsight(AI_INSIGHTS[Math.floor(Math.random() * AI_INSIGHTS.length)]);
  }, []);

  useEffect(() => {
    if (!canUseChatbot && activeTab === 'coach') {
      setActiveTab('dashboard');
    }
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  }, [canUseChatbot, isAdmin, activeTab]);

  // Live subscription to all registered user profiles (admins only)
  useEffect(() => {
    if (!user || !isAdmin) {
      setRegisteredUsers([]);
      return;
    }
    setUsersLoading(true);
    setUsersError('');
    const profilesRef = collection(db, 'artifacts', appId, 'public', 'data', 'profiles');
    const unsubscribeProfiles = onSnapshot(
      profilesRef,
      (snapshot) => {
        const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          if (a.role === 'admin' && b.role !== 'admin') return -1;
          if (b.role === 'admin' && a.role !== 'admin') return 1;
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });
        setRegisteredUsers(list);
        setUsersLoading(false);
      },
      (err) => {
        console.error("Failed to fetch registered users:", err);
        setUsersError("Unable to load registered users. Publish the updated Admin Firestore rules so admins can read public/data/profiles.");
        setUsersLoading(false);
      }
    );
    return () => unsubscribeProfiles();
  }, [user, isAdmin]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatLoading]);

  const trackAiUsage = (featureType) => {
    if (!user) return;
    const field = featureType === 'insights' ? 'aiInsightsCalls' : 'aiCoachCalls';
    setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'profiles', user.uid),
      {
        aiUsageCount: increment(1),
        [field]: increment(1),
        lastAiUsedAt: new Date().toISOString()
      },
      { merge: true }
    ).catch((err) => console.error('Failed to track AI usage:', err));
  };

  // Gemini API helper with exponential backoff (uses /api/coach proxy in production)
  const callGeminiAPI = async (userPrompt, systemInstruction, featureType = 'coach') => {
    const localDevKey = import.meta.env.DEV ? (import.meta.env.VITE_GEMINI_API_KEY || "") : "";
    const delays = [1000, 2000, 4000, 8000, 16000];

    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        let response = await fetch('/api/coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userPrompt, systemInstruction })
        });

        let isDirectFallback = false;
        if (response.status === 404 && localDevKey) {
          isDirectFallback = true;
          response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${localDevKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: userPrompt }] }],
                systemInstruction: { parts: [{ text: systemInstruction }] }
              })
            }
          );
        }

        if (!response.ok) {
          if (attempt < delays.length) {
            await new Promise(res => setTimeout(res, delays[attempt]));
            continue;
          }
          throw new Error(`API error: ${response.status}`);
        }

        const result = await response.json();
        const text = isDirectFallback
          ? result?.candidates?.[0]?.content?.parts?.[0]?.text
          : result?.text;
        if (text) {
          trackAiUsage(featureType);
          return text;
        }
        throw new Error('Empty response from AI');
      } catch (err) {
        if (attempt < delays.length) {
          await new Promise(res => setTimeout(res, delays[attempt]));
        } else {
          throw err;
        }
      }
    }
  };

  const buildCoachContext = () => {
    const recentLogs = history.slice(0, 5).map(log =>
      `${log.date}: ${log.template} (Volume: ${log.volume || 0}kg, Exercises: ${Object.keys(log.exercises || {}).join(', ')})`
    ).join('\n');

    return `You are an expert, motivating AI Fitness Coach inside the Gravitas Workout Tracker app.
User Fitness Profile:
- Goal: ${userProfile?.goal || 'General Fitness'}
- Experience: ${userProfile?.experience || 'Intermediate'}
- Frequency: ${userProfile?.workoutsPerWeek || '3 Days / Week'}
- Equipment: ${userProfile?.equipment || 'Large Gym'}
- Routine Style: ${userProfile?.routineStyle || 'Body Part Split'}
- Weekly Split: ${(userProfile?.routineOrder || WORKOUT_SEQUENCE).join(' -> ')}
- Next Recommended Routine: ${recommendedTemplate || activeTemplate}

Recent Workout History (last 5 sessions):
${recentLogs || 'No workouts logged yet.'}

Keep responses concise, structured, practical, and encouraging. Use bullet points where helpful.`;
  };

  const handleSendChat = async (overridePrompt) => {
    const promptText = (overridePrompt || chatInput).trim();
    if (!promptText || isChatLoading) return;

    const updatedHistory = [...chatMessages, { role: 'user', text: promptText }];
    setChatMessages(updatedHistory);
    if (!overridePrompt) setChatInput('');
    setIsChatLoading(true);

    try {
      const conversationContext = updatedHistory
        .slice(-6)
        .map(m => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
        .join('\n');
      const reply = await callGeminiAPI(
        `Conversation so far:\n${conversationContext}\n\nRespond to the user's latest message:`,
        buildCoachContext(),
        'coach'
      );
      setChatMessages(prev => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        { role: 'model', text: "I couldn't reach the coaching server right now. Please try again in a moment." }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleGenerateAIWorkout = async () => {
    if (isGeneratingWorkout || isChatLoading) return;
    setIsGeneratingWorkout(true);
    const targetRoutine = recommendedTemplate || activeTemplate;
    const prompt = `Generate a tailored ${targetRoutine} workout for me today based on my equipment (${userProfile?.equipment || 'Large Gym'}), experience (${userProfile?.experience || 'Intermediate'}), and goal (${userProfile?.goal || 'Build Muscle'}). Include 4-5 exercises with sets, rep ranges, and a quick coaching cue for each.`;
    setChatMessages(prev => [...prev, { role: 'user', text: `✨ Generate a tailored ${targetRoutine} workout for me` }]);

    try {
      const reply = await callGeminiAPI(prompt, buildCoachContext(), 'insights');
      setChatMessages(prev => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        { role: 'model', text: "Unable to generate a workout right now. Please try again shortly." }
      ]);
    } finally {
      setIsGeneratingWorkout(false);
    }
  };

  useEffect(() => {
      if (activePicker) {
          const set = sessionData[activePicker.exerciseName][activePicker.setIndex];
          if (activePicker.field === 'weight') {
              const val = parseFloat(set.weight) || 0;
              setPickerValues({ primary: Math.floor(val), secondary: Math.round((val % 1) * 1000), weightType: set.weightType || 'total' });
          } else {
              setPickerValues({ primary: parseInt(set[activePicker.field]) || 0, secondary: 0, weightType: 'total' });
          }
      }
  }, [activePicker, sessionData]);

  // Data Fetching
  useEffect(() => {
    if (!user) return;
    const workoutsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'workouts');
    const customTemplatesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'custom_templates');
    const bodyMetricsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'bodyMetrics');
    
    const unsubscribeWorkouts = onSnapshot(workoutsRef, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      logs.sort((a, b) => new Date(b.date) - new Date(a.date));
      setHistory(logs);
      if (logs.length > 0) {
        const lastLog = logs[0];
        const activeSequence = userProfile?.routineOrder || WORKOUT_SEQUENCE;
        const lastIdx = activeSequence.indexOf(lastLog.template);
        if (lastIdx !== -1) setRecommendedTemplate(activeSequence[(lastIdx + 1) % activeSequence.length]);
      } else {
        setRecommendedTemplate((userProfile?.routineOrder || WORKOUT_SEQUENCE)[0]);
      }
    }, (error) => console.error("Workouts fetch error:", error));

    const unsubscribeCustomTemplates = onSnapshot(customTemplatesRef, (snapshot) => {
      const fetched = {};
      snapshot.docs.forEach(doc => { fetched[doc.id] = doc.data(); });
      setCustomTemplates(fetched);
    }, (error) => console.error("Custom Templates error:", error));

    const unsubscribeBodyMetrics = onSnapshot(bodyMetricsRef, (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => new Date(a.date) - new Date(b.date));
      setBodyMetrics(list);
    }, (error) => console.error("Body metrics error:", error));

    return () => { unsubscribeWorkouts(); unsubscribeCustomTemplates(); unsubscribeBodyMetrics(); };
  }, [user, userProfile?.routineOrder]);

  const allTemplates = { ...TEMPLATES, ...customTemplates };

  const playTimerDoneSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      // Ignore audio errors when autoplay is restricted
    }
  };

  const stopRestTimer = () => {
    setIsResting(false);
    setRestEndTime(null);
    setRestTimeLeft(0);
  };

  const startRestTimer = (seconds = 60) => {
    const end = Date.now() + seconds * 1000;
    setRestEndTime(end);
    setRestTimeLeft(seconds);
    setIsResting(true);
  };

  const adjustRestTimer = (deltaSeconds) => {
    if (!isResting || !restEndTime) return;
    const nextEnd = restEndTime + deltaSeconds * 1000;
    const remaining = Math.max(0, Math.ceil((nextEnd - Date.now()) / 1000));
    if (remaining <= 0) {
      stopRestTimer();
    } else {
      setRestEndTime(nextEnd);
      setRestTimeLeft(remaining);
    }
  };

  // Accurate timestamp-based Timer Effect
  useEffect(() => {
    if (!isResting || !restEndTime) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restEndTime - Date.now()) / 1000));
      setRestTimeLeft(remaining);
      if (remaining <= 0) {
        if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200]);
        playTimerDoneSound();
        setIsResting(false);
        setRestEndTime(null);
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [isResting, restEndTime]);

  // Initialize Session
  useEffect(() => {
    if (!allTemplates[activeTemplate]) return;
    const initialExercises = [...allTemplates[activeTemplate].exercises];
    setDayExercises(initialExercises);
    if (initialExercises.length > 0) setExpandedExercises({ [initialExercises[0].name]: true });
    
    const initialSession = {};
    initialExercises.forEach(ex => {
      if (ex.type === 'weight') initialSession[ex.name] = Array(3).fill(null).map(() => ({ weight: '', reps: '', weightType: ex.defaultWeightType || 'total', completed: false, isPR: false }));
      else if (ex.type === 'time') initialSession[ex.name] = Array(3).fill(null).map(() => ({ duration: '', completed: false })); 
      else if (ex.type === 'cardio') initialSession[ex.name] = [{ duration: '', intensity: '', completed: false }]; 
    });
    setSessionData(initialSession);
  }, [activeTemplate, customTemplates]); // Removed 'allTemplates' dependency to avoid infinite loop

  // Analytics Helpers
  const currentPRs = useMemo(() => {
      const prs = {};
      history.forEach(log => {
          if (!log.exercises) return;
          Object.entries(log.exercises).forEach(([exName, sets]) => {
              sets.forEach(set => {
                  if (set.weight && set.reps) {
                      const w = parseFloat(set.weight);
                      if (!prs[exName] || w > prs[exName].weight) {
                          prs[exName] = { weight: w, reps: set.reps, date: log.date };
                      }
                  }
              });
          });
      });
      return prs;
  }, [history]);

  const heatmapData = useMemo(() => {
      const days = [];
      const today = new Date();
      for (let i = 89; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const hasWorkout = history.some(log => log.date.startsWith(dateStr));
          days.push({ date: dateStr, active: hasWorkout });
      }
      return days;
  }, [history]);

  const getWeeklyStreak = () => {
      const targetDays = userProfile?.workoutsPerWeek ? parseInt(userProfile.workoutsPerWeek.charAt(0)) : 3;
      let streak = 0;
      let checkDate = new Date();
      checkDate.setDate(checkDate.getDate() - checkDate.getDay() + 1); // Go to this Monday
      
      while (true) {
          const weekStart = new Date(checkDate);
          const weekEnd = new Date(checkDate); weekEnd.setDate(weekEnd.getDate() + 6);
          let count = 0;
          
          history.forEach(log => {
              const logDate = new Date(log.date);
              if (logDate >= weekStart && logDate <= weekEnd) count++;
          });

          if (count >= targetDays) streak++;
          else if (streak > 0 || count < targetDays) break; 

          checkDate.setDate(checkDate.getDate() - 7); 
      }
      return streak;
  };

  const checkRestDayNeeded = () => {
      const today = new Date();
      let recentVol = 0; let prevVol = 0;
      history.forEach(log => {
          const logDate = new Date(log.date);
          const diffDays = Math.floor((today - logDate) / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 6) recentVol += log.volume || 0;
          else if (diffDays >= 7 && diffDays <= 13) prevVol += log.volume || 0;
      });
      return prevVol > 0 && recentVol > (prevVol * 1.2);
  };

  const getMuscleFatigue = () => {
      const fatigue = { Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0 };
      const today = new Date();
      
      history.forEach(log => {
          const logDate = new Date(log.date);
          const diffDays = Math.floor((today - logDate) / (1000 * 60 * 60 * 24));
          if (diffDays > 3) return; // Only last 72 hours matter

          const weight = diffDays === 0 ? 1 : diffDays === 1 ? 0.6 : diffDays === 2 ? 0.3 : 0.1;
          
          const t = log.template.toLowerCase();
          if (t.includes('push')) { fatigue.Chest += 100 * weight; fatigue.Shoulders += 40 * weight; fatigue.Arms += 40 * weight; }
          if (t.includes('pull')) { fatigue.Back += 100 * weight; fatigue.Arms += 60 * weight; }
          if (t.includes('leg')) { fatigue.Legs += 100 * weight; }
          if (t.includes('shoulder') || t.includes('abs')) { fatigue.Shoulders += 80 * weight; fatigue.Core += 80 * weight; }
          if (t.includes('arm')) { fatigue.Arms += 100 * weight; }
      });
      
      Object.keys(fatigue).forEach(k => fatigue[k] = Math.min(100, Math.round(fatigue[k])));
      return fatigue;
  };

  const getFatigueColor = (score) => {
      if (score > 80) return 'bg-red-500';
      if (score > 40) return 'bg-orange-500';
      if (score > 10) return 'bg-yellow-500';
      return 'bg-blue-500';
  };

  const weeklyVolumeData = useMemo(() => {
    const weeks = [];
    const now = new Date();
    for (let w = 7; w >= 0; w--) {
      const end = new Date(now);
      end.setDate(now.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const startStr = start.toISOString().split('T')[0];
      const endStr = end.toISOString().split('T')[0];
      const vol = history
        .filter(log => log.date >= startStr && log.date <= endStr)
        .reduce((sum, log) => sum + (log.volume || 0), 0);
      weeks.push({
        week: `${start.getMonth() + 1}/${start.getDate()}`,
        volume: Math.round(vol)
      });
    }
    return weeks;
  }, [history]);

  const loggedWeightExercises = useMemo(() => Array.from(
    new Set(
      history.flatMap(log =>
        Object.entries(log.exercises || {})
          .filter(([, sets]) => Array.isArray(sets) && sets.some(s => s.weight && s.reps))
          .map(([exName]) => exName)
      )
    )
  ).sort(), [history]);

  const activeChartExercise = loggedWeightExercises.includes(selectedChartExercise)
    ? selectedChartExercise
    : (loggedWeightExercises[0] || '');

  const exerciseProgressionData = useMemo(() => {
    if (!activeChartExercise) return [];
    return [...history]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map(log => {
        const sets = log.exercises?.[activeChartExercise];
        if (!Array.isArray(sets) || sets.length === 0) return null;
        let maxWeight = 0;
        let est1RM = 0;
        sets.forEach(s => {
          const w = parseFloat(s.weight);
          const r = parseInt(s.reps, 10);
          if (!isNaN(w) && !isNaN(r) && w > 0 && r > 0) {
            if (w > maxWeight) maxWeight = w;
            const epley = Math.round(w * (1 + r / 30));
            if (epley > est1RM) est1RM = epley;
          }
        });
        if (maxWeight === 0) return null;
        return { date: log.date.slice(5), maxWeight, est1RM };
      })
      .filter(Boolean);
  }, [history, activeChartExercise]);

  const bodyWeightData = useMemo(() => (
    bodyMetrics.map(m => ({ date: (m.date || '').slice(5), weight: m.weight }))
  ), [bodyMetrics]);

  const lastExerciseSets = useMemo(() => {
    const map = {};
    history.forEach(log => {
      if (!log.exercises) return;
      Object.entries(log.exercises).forEach(([exName, sets]) => {
        if (!map[exName] && Array.isArray(sets) && sets.length > 0) {
          map[exName] = sets;
        }
      });
    });
    return map;
  }, [history]);

  const handleLogBodyWeight = async (weightVal) => {
    if (!user) return;
    const todayStr = new Date().toISOString().split('T')[0];
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'bodyMetrics', todayStr), {
        date: todayStr,
        weight: weightVal,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Failed to log body weight:", err);
      showError("Failed to log body weight.");
    }
  };

  const handleSaveCustomTemplate = async () => {
    if (!user || !dayExercises.length) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'custom_templates', activeTemplate), {
        title: activeTemplate,
        exercises: dayExercises,
        updatedAt: new Date().toISOString()
      });
      showAdminToast(`Saved "${activeTemplate}" custom split!`);
    } catch (err) {
      console.error("Failed to save custom template:", err);
      showError("Failed to save custom template.");
    }
  };

  const handleDeleteWorkoutLog = async (workoutId) => {
    if (!user || !workoutId) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'workouts', workoutId));
      setConfirmDeleteWorkoutId(null);
    } catch (err) {
      console.error("Failed to delete workout:", err);
      showError("Failed to delete workout log.");
    }
  };

  const handleAddCatalogExercise = async (e) => {
    e.preventDefault();
    const trimmed = newCatalogExercise.trim();
    if (!trimmed) return;
    const existingList = CATEGORY_EXERCISES[catalogCategory] || [];
    if (existingList.includes(trimmed)) {
      showError("Exercise already exists in this category.");
      return;
    }
    const updatedList = [...existingList, trimmed];
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'catalog', 'workouts'), {
        categoryExercises: { ...CATEGORY_EXERCISES, [catalogCategory]: updatedList },
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setNewCatalogExercise('');
      showAdminToast(`Added "${trimmed}" to ${catalogCategory}`);
    } catch (err) {
      console.error("Failed to update catalog:", err);
      showError("Failed to update catalog. Check admin permissions.");
    }
  };

  const handleRemoveCatalogExercise = async (exName) => {
    const updatedList = (CATEGORY_EXERCISES[catalogCategory] || []).filter(item => item !== exName);
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'catalog', 'workouts'), {
        categoryExercises: { ...CATEGORY_EXERCISES, [catalogCategory]: updatedList },
        updatedAt: new Date().toISOString()
      }, { merge: true });
      showAdminToast(`Removed "${exName}" from ${catalogCategory}`);
    } catch (err) {
      console.error("Failed to remove catalog exercise:", err);
      showError("Failed to update catalog.");
    }
  };

  // Handlers
  const toggleSetCompletion = (exerciseName, setIndex) => {
    const existingSets = sessionData[exerciseName];
    if (!existingSets || !existingSets[setIndex]) return;

    const currentSet = existingSets[setIndex];
    const isNowComplete = !currentSet.completed;

    // Validation for manual completion check
    if (isNowComplete) {
      const exerciseType = dayExercises.find(ex => ex.name === exerciseName)?.type;
      if (exerciseType === 'weight' && (!currentSet.weight || !currentSet.reps)) {
        showError("Please enter weight and reps before completing.");
        return;
      }
      if (exerciseType !== 'weight' && !currentSet.duration) {
        showError("Please enter duration before completing.");
        return;
      }
    }

    let isNewPR = false;
    if (isNowComplete && currentSet.weight && currentSet.reps) {
      const w = parseFloat(currentSet.weight);
      if (!currentPRs[exerciseName] || w > currentPRs[exerciseName].weight) {
        isNewPR = true;
      }
    }

    setSessionData(prev => {
      const updatedExercise = [...prev[exerciseName]];
      updatedExercise[setIndex] = { ...updatedExercise[setIndex], completed: isNowComplete, isPR: isNowComplete ? isNewPR : false };
      return { ...prev, [exerciseName]: updatedExercise };
    });

    if (isNowComplete) {
      if (isNewPR) triggerConfetti();
      if (navigator.vibrate) navigator.vibrate(50);
      startRestTimer(defaultRestSeconds);
    }
  };

  const handleApplyPicker = () => {
    if (!activePicker) return;
    let finalValue = activePicker.field === 'weight'
      ? (pickerValues.primary + (pickerValues.secondary / 1000)).toString()
      : (pickerValues.primary > 0 ? pickerValues.primary.toString() : "");
    if (finalValue === "0") finalValue = "";

    const existingSets = sessionData[activePicker.exerciseName];
    if (!existingSets || !existingSets[activePicker.setIndex]) {
      setActivePicker(null);
      return;
    }

    const currentSet = { ...existingSets[activePicker.setIndex] };
    if (activePicker.field === 'weight') {
      currentSet.weight = finalValue;
      currentSet.weightType = pickerValues.weightType;
    } else {
      currentSet[activePicker.field] = finalValue;
    }

    const exerciseType = dayExercises.find(ex => ex.name === activePicker.exerciseName)?.type;
    let shouldAutoComplete = false;
    let isNewPR = false;

    if (exerciseType === 'weight' && currentSet.weight && currentSet.reps && !currentSet.completed) {
      shouldAutoComplete = true;
      currentSet.completed = true;
      const w = parseFloat(currentSet.weight);
      if (!currentPRs[activePicker.exerciseName] || w > currentPRs[activePicker.exerciseName].weight) {
        currentSet.isPR = true;
        isNewPR = true;
      }
    } else if (exerciseType !== 'weight' && currentSet.duration && !currentSet.completed) {
      shouldAutoComplete = true;
      currentSet.completed = true;
    }

    setSessionData(prev => {
      const updatedExercise = [...prev[activePicker.exerciseName]];
      updatedExercise[activePicker.setIndex] = currentSet;
      if (finalValue) {
        for (let i = activePicker.setIndex + 1; i < updatedExercise.length; i++) {
          if (updatedExercise[i].completed) continue;
          if (activePicker.field === 'weight' && !updatedExercise[i].weight) {
            updatedExercise[i] = {
              ...updatedExercise[i],
              weight: finalValue,
              weightType: pickerValues.weightType
            };
          } else if (activePicker.field === 'reps' && !updatedExercise[i].reps) {
            updatedExercise[i] = {
              ...updatedExercise[i],
              reps: finalValue
            };
          } else if (activePicker.field === 'duration' && !updatedExercise[i].duration) {
            updatedExercise[i] = {
              ...updatedExercise[i],
              duration: finalValue
            };
          }
        }
      }
      return { ...prev, [activePicker.exerciseName]: updatedExercise };
    });

    if (shouldAutoComplete) {
      if (isNewPR) triggerConfetti();
      if (navigator.vibrate) navigator.vibrate(50);
      startRestTimer(defaultRestSeconds);
    }

    setActivePicker(null);
  };

  const toggleExerciseCompletion = (exerciseName, exerciseType) => {
    const sets = sessionData[exerciseName] || [];
    if (sets.length === 0) return;

    const allCompleted = sets.every(s => s.completed);
    if (allCompleted) {
      setSessionData(prev => ({
        ...prev,
        [exerciseName]: prev[exerciseName].map(s => ({ ...s, completed: false, isPR: false }))
      }));
      return;
    }

    const hasValidSet = sets.some(s =>
      exerciseType === 'weight' ? (s.weight && s.reps) : Boolean(s.duration)
    );
    if (!hasValidSet) {
      showError(exerciseType === 'weight'
        ? "Enter weight and reps on at least one set first."
        : "Enter duration on at least one set first.");
      return;
    }

    let triggeredPR = false;
    setSessionData(prev => ({
      ...prev,
      [exerciseName]: prev[exerciseName].map(s => {
        const isValid = exerciseType === 'weight' ? (s.weight && s.reps) : Boolean(s.duration);
        if (!isValid) return s;
        let isPR = s.isPR || false;
        if (exerciseType === 'weight' && !s.completed) {
          const w = parseFloat(s.weight);
          if (!currentPRs[exerciseName] || w > currentPRs[exerciseName].weight) {
            isPR = true;
            triggeredPR = true;
          }
        }
        return { ...s, completed: true, isPR };
      })
    }));

    if (triggeredPR) triggerConfetti();
    if (navigator.vibrate) navigator.vibrate(50);
    setExpandedExercises(p => ({ ...p, [exerciseName]: false }));
  };

  const saveWorkout = async () => {
    if (!user) return;
    
    // Check if there is any completed data
    let hasCompletedData = false;
    Object.values(sessionData).forEach(sets => {
        sets.forEach(set => {
            if (set.completed) hasCompletedData = true;
        });
    });

    if (!hasCompletedData) {
        showError("You haven't completed any valid sets yet!");
        return;
    }

    setIsSaving(true);
    try {
      const workoutsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'workouts');
      const cleanedData = {};
      let totalVolume = 0; let totalSets = 0;

      Object.entries(sessionData).forEach(([exName, sets]) => {
        const exerciseType = dayExercises.find(ex => ex.name === exName)?.type;
        const validSets = sets.filter(set => {
            if (!set.completed) return false;
            if (exerciseType === 'weight') return set.weight !== '' && set.reps !== '';
            return set.duration !== '';
        });

        if (validSets.length > 0) {
          cleanedData[exName] = validSets;
          validSets.forEach(s => {
            totalSets++;
            if (s.weight && s.reps) {
               const multiplier = s.weightType === 'perDumbbell' ? 2 : 1;
               totalVolume += (parseFloat(s.weight) * multiplier * parseInt(s.reps));
            }
          });
        }
      });
      
      const estCalories = Math.round(totalSets * 15);
      await addDoc(workoutsRef, { template: activeTemplate, date: selectedDate, exercises: cleanedData, volume: totalVolume, calories: estCalories });
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'profiles', user.uid),
        { workoutsLogged: increment(1), lastWorkoutAt: new Date().toISOString() },
        { merge: true }
      ).catch(e => console.error('Failed to update workout count:', e));
      
      // Stop any active rest timer when completing the workout
      stopRestTimer();

      setSummaryData({ template: activeTemplate, date: selectedDate, exercises: cleanedData, volume: totalVolume, calories: estCalories, stretches: STRETCHES[activeTemplate] || STRETCHES["Full Body"] || [] });
      setShowSummaryModal(true);
      
      // Reset
      const resetSession = {};
      dayExercises.forEach(ex => {
        resetSession[ex.name] = sessionData[ex.name].map(() => (ex.type === 'weight' ? { weight: '', reps: '', weightType: ex.defaultWeightType || 'total', completed: false } : { duration: '', completed: false }));
      });
      setSessionData(resetSession);
    } catch (err) { console.error(err); showError("Failed to save workout."); }
    setIsSaving(false);
  };

  const handleDragStart = (e, index) => { setDraggedIdx(index); e.dataTransfer.effectAllowed = 'move'; };
  const handleDragOver = (e, index) => { e.preventDefault(); if (dragOverIdx !== index) setDragOverIdx(index); };
  const handleDrop = (e, index) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === index) return setDragOverIdx(null);
    setDayExercises(prev => {
        const newExercises = [...prev];
        const draggedItem = newExercises[draggedIdx];
        newExercises.splice(draggedIdx, 1);
        newExercises.splice(index, 0, draggedItem);
        return newExercises;
    });
    setDragOverIdx(null); setDraggedIdx(null);
  };

  const toggleExerciseWeightType = (exerciseName) => {
      setSessionData(prev => {
          const updatedExercise = [...prev[exerciseName]];
          if (updatedExercise.length === 0) return prev;
          const currentType = updatedExercise[0].weightType || 'total';
          const newType = currentType === 'total' ? 'perDumbbell' : 'total';
          return {
              ...prev,
              [exerciseName]: updatedExercise.map(set => ({ ...set, weightType: newType }))
          };
      });
  };

  const toggleAmoled = async () => {
      if (!user) return;
      const newStatus = !userProfile?.isAmoled;
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', user.uid), { isAmoled: newStatus }, { merge: true });
  };

  const updateProfileField = async (field, value) => {
      if (!user) return;
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', user.uid), { [field]: value }, { merge: true });
  };

  const exportCSV = () => {
      if (!history || history.length === 0) { showError("No workout data to export."); return; }
      
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Date,Routine,Exercise,Set Number,Reps,Weight,Volume (kg)\n";
      
      history.forEach(log => {
          if (log.exercises) {
              Object.entries(log.exercises).forEach(([exName, sets]) => {
                  sets.forEach((set, idx) => {
                      const reps = set.reps || '';
                      const weight = set.weight || '';
                      const vol = reps && weight ? (parseFloat(weight) * parseInt(reps)) : '';
                      csvContent += `"${log.date}","${log.template}","${exName}",${idx+1},${reps},${weight},${vol}\n`;
                  });
              });
          }
      });
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `workout_history_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleAddExerciseConfirm = () => {
      const nameToAdd = isCustomExercise ? newExerciseName.trim() : selectedNewExercise;
      if (!nameToAdd || nameToAdd === 'default') return;
      
      const newEx = { name: nameToAdd, type: "weight", defaultWeightType: 'total', muscles: ["Custom"], image: "" };
      
      setDayExercises(prev => [...prev, newEx]);
      setSessionData(prev => ({
          ...prev,
          [nameToAdd]: Array(3).fill(null).map(() => ({ weight: '', reps: '', weightType: 'total', completed: false, isPR: false }))
      }));
      setExpandedExercises(prev => ({ ...prev, [nameToAdd]: true }));
      
      setNewExerciseName('');
      setSelectedNewExercise('');
      setIsCustomExercise(false);
      setIsAddingExercise(false);
  };

  const removeExercise = (exerciseName, index) => {
      setDayExercises(prev => prev.filter((_, i) => i !== index));
      setSessionData(prev => {
          const newData = { ...prev };
          delete newData[exerciseName];
          return newData;
      });
  };

  // Admin Management Handlers
  const showAdminToast = (msg) => {
      setAdminToast(msg);
      setTimeout(() => setAdminToast(''), 2800);
  };

  const handleUpdateUserRole = async (targetUid, newRole) => {
      if (targetUid === user.uid) {
          showError("You cannot change your own admin role.");
          return;
      }
      try {
          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', targetUid), { role: newRole }, { merge: true });
          showAdminToast(`Updated user role to ${newRole.toUpperCase()}`);
      } catch (err) {
          console.error("Failed to update user role:", err);
          showError("Failed to update role. Check your Firestore rules.");
      }
  };

  const handleToggleUserAiFeature = async (targetUid, field, currentlyDisabled, label) => {
      try {
          await setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'profiles', targetUid),
              { [field]: !currentlyDisabled, aiDisabled: false },
              { merge: true }
          );
          showAdminToast(`${label} ${currentlyDisabled ? 'enabled' : 'disabled'} for user`);
      } catch (err) {
          console.error(`Failed to update ${field}:`, err);
          showError(`Failed to update ${label}. Check your Firestore rules.`);
      }
  };

  const handleDeleteUserProfile = async (targetUid) => {
      if (targetUid === user.uid) {
          showError("You cannot remove your own admin profile.");
          setConfirmDeleteUid(null);
          return;
      }
      try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', targetUid));
          setConfirmDeleteUid(null);
          showAdminToast("User profile removed from directory");
      } catch (err) {
          console.error("Failed to remove user profile:", err);
          showError("Failed to remove user profile. Check your Firestore rules.");
      }
  };

  const filteredUsers = registeredUsers.filter((u) => {
      const matchesRole = roleFilter === 'all' || (u.role || 'user') === roleFilter;
      const q = userSearch.trim().toLowerCase();
      if (!q) return matchesRole;
      return matchesRole && (
          (u.email || '').toLowerCase().includes(q) ||
          (u.goal || '').toLowerCase().includes(q) ||
          (u.id || '').toLowerCase().includes(q)
      );
  });

  const fatigueData = getMuscleFatigue();

  return (
    <div className="space-y-6 animate-in fade-in duration-300 relative">
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
        {showConfetti && <CustomConfetti />}

        {errorBanner && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in slide-in-from-top-4">
                <Info size={20} /> {errorBanner}
            </div>
        )}

        {adminToast && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white font-bold px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in slide-in-from-top-4">
                <CheckCircle2 size={20} /> {adminToast}
            </div>
        )}
        
        <div className="flex justify-center sm:justify-end mb-4 mt-2">
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 flex-wrap sm:flex-nowrap gap-1 w-full sm:w-auto">
            <button onClick={() => setActiveTab('dashboard')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'dashboard' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}><LayoutDashboard size={16} /><span className="hidden sm:inline">Dashboard</span></button>
            <button onClick={() => setActiveTab('log')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'log' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}><Dumbbell size={16} /><span className="hidden sm:inline">Log</span></button>
            {canUseChatbot && (
              <button onClick={() => setActiveTab('coach')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'coach' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}><Bot size={16} /><span className="hidden sm:inline">AI Coach</span></button>
            )}
            <button onClick={() => setActiveTab('history')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'history' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}><History size={16} /><span className="hidden sm:inline">History</span></button>
            <button onClick={() => setActiveTab('profile')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'profile' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}><Settings size={16} /><span className="hidden sm:inline">Profile</span></button>
            {isAdmin && (
              <button onClick={() => setActiveTab('admin')} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'admin' ? 'bg-indigo-600 text-white shadow-sm' : 'text-indigo-400 hover:text-indigo-300'}`}><Shield size={16} /><span className="hidden sm:inline">Admin</span></button>
            )}
          </div>
        </div>

        {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                {/* Greeting & Dynamic Goals */}
                <div className="bg-gradient-to-br from-indigo-900/50 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
                    <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-2">
                        Welcome, {userProfile?.name || 'Athlete'}! <Zap className="text-yellow-400" size={24} fill="currentColor" />
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 mt-4">
                        <div className="flex items-center gap-1.5 text-indigo-300 bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20 text-sm">
                            <Target size={16} /> Goal: <span className="font-bold">{userProfile?.goal || 'General Fitness'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-orange-300 bg-orange-500/10 px-3 py-1.5 rounded-lg border border-orange-500/20 text-sm">
                            <Flame size={16} /> Weekly Streak: <span className="font-bold">{getWeeklyStreak()} Wks</span>
                        </div>
                    </div>
                </div>

                {/* AI Daily Insight */}
                {canUseInsights && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-start gap-3 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
                    <Sparkles className="text-indigo-400 shrink-0 mt-0.5" size={20} />
                    <div className="relative z-10">
                        <h4 className="text-indigo-400 font-bold text-sm tracking-wide uppercase mb-1">AI Daily Insight</h4>
                        <p className="text-slate-300 text-sm leading-relaxed">{dailyInsight}</p>
                    </div>
                </div>
                )}

                {/* Dynamic Rest Day AI Alert */}
                {checkRestDayNeeded() && (
                <div className="bg-amber-500/10 border border-amber-500/40 p-4 rounded-xl flex items-start gap-3 shadow-sm">
                    <Heart className="text-amber-400 shrink-0 mt-0.5" size={20} />
                    <div>
                        <h4 className="text-amber-400 font-bold text-sm uppercase tracking-wide mb-1">Recovery Recommended</h4>
                        <p className="text-slate-300 text-sm leading-relaxed">
                            Your training volume spiked over 20% compared to last week. Consider taking a rest day or doing a light recovery walk to avoid CNS fatigue.
                        </p>
                    </div>
                </div>
                )}

                {/* Consistency Heatmap */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm overflow-x-auto hide-scrollbar">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Calendar className="text-emerald-400" size={20} /> 90-Day Consistency</h3>
                    <div className="min-w-[600px] flex gap-1">
                        {Array.from({length: 13}).map((_, colIdx) => (
                            <div key={`col-${colIdx}`} className="flex flex-col gap-1">
                                {Array.from({length: 7}).map((_, rowIdx) => {
                                    const dayIdx = (12 - colIdx) * 7 + (6 - rowIdx);
                                    if (dayIdx >= 90) return <div key={`empty-${rowIdx}`} className="w-4 h-4" />;
                                    const dayData = heatmapData[89 - dayIdx];
                                    return (
                                        <div 
                                            key={`cell-${rowIdx}`} 
                                            title={dayData?.date}
                                            className={`w-4 h-4 rounded-sm heatmap-cell ${dayData?.active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-800 border border-slate-700/50'}`}
                                        />
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end items-center gap-2 mt-3 text-xs text-slate-500 font-medium">
                        <span>Less</span>
                        <div className="w-3 h-3 bg-slate-800 rounded-sm"></div>
                        <div className="w-3 h-3 bg-emerald-500 rounded-sm"></div>
                        <span>More</span>
                    </div>
                </div>

                <Suspense fallback={<div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">Loading analytics...</div>}>
                    <AnalyticsCharts
                        weeklyVolumeData={weeklyVolumeData}
                        loggedWeightExercises={loggedWeightExercises}
                        activeChartExercise={activeChartExercise}
                        onSelectExercise={setSelectedChartExercise}
                        exerciseProgressionData={exerciseProgressionData}
                        bodyWeightData={bodyWeightData}
                        onLogBodyWeight={handleLogBodyWeight}
                    />
                </Suspense>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-28">
                    {/* Muscle Fatigue Visualizer */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Activity className="text-indigo-400" size={20} /> Muscle Fatigue (72h)</h3>
                        <div className="flex items-center gap-4 mb-4">
                            <svg viewBox="0 0 120 180" className="w-24 h-36 shrink-0 mx-auto">
                                {/* Head */}
                                <circle cx="60" cy="18" r="12" fill="#334155" />
                                {/* Shoulders */}
                                <rect x="26" y="34" width="68" height="14" rx="7" fill={fatigueData.Shoulders > 60 ? '#ef4444' : fatigueData.Shoulders > 20 ? '#f97316' : '#3b82f6'} />
                                {/* Chest / Upper Torso */}
                                <rect x="38" y="48" width="44" height="24" rx="6" fill={fatigueData.Chest > 60 ? '#ef4444' : fatigueData.Chest > 20 ? '#f97316' : '#3b82f6'} />
                                {/* Core */}
                                <rect x="42" y="74" width="36" height="26" rx="5" fill={fatigueData.Core > 60 ? '#ef4444' : fatigueData.Core > 20 ? '#f97316' : '#3b82f6'} />
                                {/* Arms */}
                                <rect x="20" y="48" width="14" height="46" rx="7" fill={fatigueData.Arms > 60 ? '#ef4444' : fatigueData.Arms > 20 ? '#f97316' : '#3b82f6'} />
                                <rect x="86" y="48" width="14" height="46" rx="7" fill={fatigueData.Arms > 60 ? '#ef4444' : fatigueData.Arms > 20 ? '#f97316' : '#3b82f6'} />
                                {/* Legs */}
                                <rect x="40" y="104" width="17" height="64" rx="8" fill={fatigueData.Legs > 60 ? '#ef4444' : fatigueData.Legs > 20 ? '#f97316' : '#3b82f6'} />
                                <rect x="63" y="104" width="17" height="64" rx="8" fill={fatigueData.Legs > 60 ? '#ef4444' : fatigueData.Legs > 20 ? '#f97316' : '#3b82f6'} />
                            </svg>
                            <div className="grid grid-cols-2 gap-2 flex-1">
                                {Object.entries(fatigueData).map(([muscle, score]) => (
                                    <div key={muscle} className="bg-slate-800 border border-slate-700 p-2.5 rounded-lg flex flex-col justify-between relative overflow-hidden">
                                        <div className="flex justify-between items-center z-10">
                                            <span className="text-slate-300 font-medium text-xs">{muscle}</span>
                                            <span className="text-[10px] font-bold text-slate-400">{score}%</span>
                                        </div>
                                        <div className="w-full h-1 bg-slate-900 rounded-full mt-2 z-10">
                                            <div className={`h-full ${getFatigueColor(score)} transition-all duration-500`} style={{ width: `${score}%` }}></div>
                                        </div>
                                        <div className={`absolute inset-0 opacity-10 ${getFatigueColor(score)}`}></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 font-medium">
                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>Fatigued</span>
                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span>Recovering</span>
                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span>Recovered</span>
                        </div>
                    </div>

                    {/* PRs */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Trophy className="text-yellow-500" size={20} /> Top PRs</h3>
                        <div className="space-y-3">
                            {Object.entries(currentPRs).sort((a,b) => b[1].weight - a[1].weight).slice(0,4).map(([name, data], i) => (
                                <div key={name} className="flex items-center justify-between bg-slate-800 border border-slate-700 p-3 rounded-lg">
                                    <div className="flex items-center gap-3 truncate">
                                        <div className="bg-yellow-500/20 p-2 rounded-full"><Award size={16} className="text-yellow-500" /></div>
                                        <span className="text-sm text-slate-200 font-medium truncate max-w-[120px] sm:max-w-[150px]">{name}</span>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-indigo-400 font-bold">{data.weight} kg</div>
                                        <div className="text-[10px] text-slate-500">x {data.reps} reps</div>
                                    </div>
                                </div>
                            ))}
                            {Object.keys(currentPRs).length === 0 && <p className="text-sm text-slate-500 text-center py-4">Log heavy sets to earn PR badges!</p>}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {activeTab === 'log' && (
          <div className="space-y-4 pb-20">
            <div className="bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-800 shadow-sm mb-6 w-full space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Workout Date</label>
                        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-base text-slate-100 focus:outline-none focus:border-indigo-500" style={{ colorScheme: 'dark' }} />
                    </div>
                    <div className="flex-[2]">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Assign Routine</label>
                        <div className="flex gap-2">
                            <select value={activeTemplate} onChange={(e) => setActiveTemplate(e.target.value)} className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-base text-slate-100 focus:outline-none focus:border-indigo-500">
                                {Array.from(new Set([...(userProfile?.routineOrder || WORKOUT_SEQUENCE), ...Object.keys(allTemplates)])).map(temp => (
                                    <option key={temp} value={temp}>{temp} {recommendedTemplate === temp ? '(Rec)' : ''}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleSaveCustomTemplate}
                                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-colors"
                                title="Save current exercise list as your custom template"
                            >
                                <Save size={15} /> <span className="hidden sm:inline">Save Split</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Timer size={14} className="text-indigo-400" /> Auto-Rest Timer
                    </span>
                    <div className="flex items-center gap-1.5">
                        {[45, 60, 90, 120, 180].map(sec => (
                            <button
                                key={sec}
                                type="button"
                                onClick={() => setDefaultRestSeconds(sec)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                    defaultRestSeconds === sec
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {sec < 60 ? `${sec}s` : sec % 60 === 0 ? `${sec / 60}m` : `${sec}s`}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {dayExercises.map((exercise, index) => {
              const exSets = sessionData[exercise.name] || [];
              const completedSetsCount = exSets.filter(s => s.completed).length;
              const isExerciseDone = exSets.length > 0 && completedSetsCount === exSets.length;
              return (
              <div 
                key={`${exercise.name}-${index}`} draggable
                onDragStart={(e) => handleDragStart(e, index)} onDragOver={(e) => handleDragOver(e, index)} onDrop={(e) => handleDrop(e, index)}
                onDragEnd={() => { setDraggedIdx(null); setDragOverIdx(null); }}
                className={`bg-slate-900 border ${dragOverIdx === index ? 'border-indigo-500 scale-[1.01]' : isExerciseDone ? 'border-emerald-500/40' : 'border-slate-800'} rounded-2xl p-4 sm:p-5 shadow-lg transition-all ${draggedIdx === index ? 'opacity-50' : ''}`}
              >
                <div onClick={() => setExpandedExercises(p => ({...p, [exercise.name]: !p[exercise.name]}))} className={`flex items-center justify-between cursor-pointer ${expandedExercises[exercise.name] ? 'mb-5 border-b border-slate-800/50 pb-5' : ''}`}>
                    <div className="flex items-center gap-3 min-w-0">
                        <GripVertical size={20} className="text-slate-500 hover:text-indigo-400 cursor-grab active:cursor-grabbing shrink-0" />
                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                            <ExerciseThumbnail src={exercise.image} alt={exercise.name} />
                        </div>
                        <div className="min-w-0">
                            <h3 className={`font-bold text-slate-100 transition-all truncate ${expandedExercises[exercise.name] ? 'text-lg' : 'text-base'}`}>{exercise.name}</h3>
                            {isExerciseDone ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 mt-0.5">
                                    <CheckCircle2 size={12} /> Completed ({completedSetsCount}/{exSets.length} sets)
                                </span>
                            ) : completedSetsCount > 0 ? (
                                <span className="inline-block text-[11px] font-semibold text-slate-400 mt-0.5">
                                    {completedSetsCount}/{exSets.length} sets done
                                </span>
                            ) : null}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                removeExercise(exercise.name, index);
                            }}
                            className="text-slate-500 hover:text-red-400 bg-slate-800 hover:bg-red-500/10 p-2 rounded-full shrink-0 transition-colors"
                            title="Remove Exercise"
                        >
                            <Trash2 size={16} />
                        </button>
                        <div className="text-slate-400 p-2 bg-slate-800 rounded-full shrink-0">
                            {expandedExercises[exercise.name] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                    </div>
                </div>

                {expandedExercises[exercise.name] && (
                  <div className="space-y-3">
                    {exercise.type === 'weight' && (
                      <div className="flex items-center justify-between bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-800">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Scale size={14} className="text-indigo-400" /> Weight Mode
                        </span>
                        <button
                          onClick={() => toggleExerciseWeightType(exercise.name)}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-indigo-300 hover:border-indigo-500 transition-colors"
                        >
                          {(sessionData[exercise.name]?.[0]?.weightType || exercise.defaultWeightType || 'total') === 'perDumbbell'
                            ? 'Single Weight (x2)'
                            : 'Total Weight'}
                        </button>
                      </div>
                    )}

                    {(sessionData[exercise.name] || []).map((set, setIdx) => {
                      const prevSet = lastExerciseSets[exercise.name]?.[setIdx];
                      return (
                      <div
                        key={setIdx}
                        className={`p-3 rounded-xl border transition-colors ${
                          set.completed
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-800/70 border-slate-700/70'
                        }`}
                      >
                        <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-900 text-slate-400 text-xs font-black flex items-center justify-center shrink-0">
                          {setIdx + 1}
                        </div>

                        {exercise.type === 'weight' ? (
                          <>
                            <button
                              onClick={() => setActivePicker({ exerciseName: exercise.name, setIndex: setIdx, field: 'weight' })}
                              className="flex-1 bg-slate-900 hover:bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-center transition-colors"
                            >
                              <div className="text-sm font-bold text-white">{set.weight || '--'}</div>
                              <div className="text-[10px] text-slate-400 uppercase font-bold">kg</div>
                            </button>
                            <button
                              onClick={() => setActivePicker({ exerciseName: exercise.name, setIndex: setIdx, field: 'reps' })}
                              className="flex-1 bg-slate-900 hover:bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-center transition-colors"
                            >
                              <div className="text-sm font-bold text-white">{set.reps || '--'}</div>
                              <div className="text-[10px] text-slate-400 uppercase font-bold">reps</div>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setActivePicker({ exerciseName: exercise.name, setIndex: setIdx, field: 'duration' })}
                            className="flex-1 bg-slate-900 hover:bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-center transition-colors"
                          >
                            <div className="text-sm font-bold text-white">{set.duration || '--'}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">min</div>
                          </button>
                        )}

                        {set.isPR && (
                          <div className="bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-black shrink-0">
                            <Trophy size={12} /> PR
                          </div>
                        )}

                        <button
                          onClick={() => toggleSetCompletion(exercise.name, setIdx)}
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            set.completed
                              ? 'bg-emerald-500 text-white shadow-md'
                              : 'bg-slate-900 border border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Check size={20} strokeWidth={3} />
                        </button>
                        </div>
                        {prevSet && (
                          <div className="text-[11px] text-slate-400 mt-2 pl-9">
                            Prev: <span className="text-slate-300 font-semibold">
                              {exercise.type === 'weight'
                                ? `${prevSet.weight} kg × ${prevSet.reps} reps`
                                : `${prevSet.duration} min`}
                            </span>
                          </div>
                        )}
                      </div>
                      );
                    })}

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSessionData(prev => {
                            const existing = prev[exercise.name] || [];
                            const lastSet = existing[existing.length - 1];
                            const nextSet = exercise.type === 'weight'
                              ? { weight: lastSet?.weight || '', reps: lastSet?.reps || '', weightType: lastSet?.weightType || exercise.defaultWeightType || 'total', completed: false, isPR: false }
                              : { duration: lastSet?.duration || '', completed: false };
                            return { ...prev, [exercise.name]: [...existing, nextSet] };
                          });
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-dashed border-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus size={14} /> Add Set
                      </button>
                      <button
                        onClick={() => toggleExerciseCompletion(exercise.name, exercise.type)}
                        className={`flex-1 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                          isExerciseDone
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/30'
                        }`}
                      >
                        <CheckCircle2 size={14} /> {isExerciseDone ? 'Completed' : 'Complete Exercise'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
              );
            })}

            {/* Add Exercise Control */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm">
              {!isAddingExercise ? (
                <button
                  onClick={() => setIsAddingExercise(true)}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <PlusCircle size={18} /> Add Exercise
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Add to {activeTemplate}</span>
                    <button onClick={() => { setIsAddingExercise(false); setIsCustomExercise(false); setSelectedNewExercise(''); setNewExerciseName(''); }} className="text-slate-400 hover:text-white">
                      <X size={16} />
                    </button>
                  </div>
                  <select
                    value={isCustomExercise ? '__custom__' : selectedNewExercise}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setIsCustomExercise(true);
                        setSelectedNewExercise('');
                      } else {
                        setIsCustomExercise(false);
                        setSelectedNewExercise(e.target.value);
                      }
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Select an exercise...</option>
                    {(CATEGORY_EXERCISES[activeTemplate] || CATEGORY_EXERCISES["Custom"]).map(exName => (
                      <option key={exName} value={exName}>{exName}</option>
                    ))}
                    <option value="__custom__">Custom...</option>
                  </select>

                  {isCustomExercise && (
                    <input
                      type="text"
                      value={newExerciseName}
                      onChange={(e) => setNewExerciseName(e.target.value)}
                      placeholder="Enter custom exercise name"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  )}

                  <button
                    onClick={handleAddExerciseConfirm}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-sm transition-colors"
                  >
                    Confirm & Add
                  </button>
                </div>
              )}
            </div>

            {/* Save Workout Button */}
            <button
              onClick={saveWorkout}
              disabled={isSaving}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center gap-2 text-lg uppercase tracking-wider transition-colors"
            >
              {isSaving ? <Loader2 size={22} className="animate-spin" /> : <Save size={22} />}
              {isSaving ? 'Saving Workout...' : 'Complete Workout'}
            </button>
          </div>
        )}

        {activeTab === 'coach' && canUseChatbot && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex flex-col h-[72vh] overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                {/* Coach Header */}
                <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
                            <Bot size={22} />
                        </div>
                        <div>
                            <h3 className="font-bold text-white text-base">AI Fitness Coach</h3>
                            <p className="text-xs text-slate-400">Powered by Gemini • Context-Aware</p>
                        </div>
                    </div>
                    {canUseInsights && (
                        <button
                            onClick={handleGenerateAIWorkout}
                            disabled={isGeneratingWorkout || isChatLoading}
                            className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                            {isGeneratingWorkout ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            Generate Workout
                        </button>
                    )}
                </div>

                {/* Quick Prompt Chips */}
                <div className="px-4 py-3 border-b border-slate-800/60 flex gap-2 overflow-x-auto hide-scrollbar bg-slate-950/40">
                    {[
                        "Build a quick warm-up",
                        "Analyze my recent training volume",
                        "Form tips for my next routine",
                        "High-protein recovery meal idea"
                    ].map((chip) => (
                        <button
                            key={chip}
                            onClick={() => handleSendChat(chip)}
                            disabled={isChatLoading}
                            className="shrink-0 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium px-3 py-1.5 rounded-full border border-slate-700 transition-colors disabled:opacity-50"
                        >
                            {chip}
                        </button>
                    ))}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {chatMessages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                                msg.role === 'user'
                                    ? 'bg-indigo-600 text-white rounded-br-sm'
                                    : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-sm'
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {(isChatLoading || isGeneratingWorkout) && (
                        <div className="flex justify-start">
                            <div className="bg-slate-800 border border-slate-700 text-slate-400 rounded-2xl rounded-bl-sm px-4 py-3 text-sm flex items-center gap-2">
                                <Loader2 size={16} className="animate-spin text-indigo-400" />
                                <span>Coach is thinking...</span>
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                {/* Input Bar */}
                <form
                    onSubmit={(e) => { e.preventDefault(); handleSendChat(); }}
                    className="p-3 border-t border-slate-800 bg-slate-900 flex gap-2"
                >
                    <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask about form, macros, routines..."
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                        type="submit"
                        disabled={!chatInput.trim() || isChatLoading}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white p-3 rounded-xl transition-colors flex items-center justify-center"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        )}

        {activeTab === 'history' && (
            <div className="space-y-4">
                <h3 className="text-xl font-bold text-white mb-4">Workout Log</h3>
                {history.length === 0 ? <p className="text-slate-400 text-center py-8">No workouts logged yet.</p> : null}
                {history.map(log => (
                    <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                            <div>
                                <h4 className="font-bold text-indigo-400">{log.template}</h4>
                                <span className="text-xs text-slate-500">{new Date(log.date).toDateString()}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="text-right">
                                    <div className="text-sm font-bold text-white">{log.volume || 0} kg</div>
                                    <div className="text-[10px] text-slate-500">Volume</div>
                                </div>
                                {confirmDeleteWorkoutId === log.id ? (
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => handleDeleteWorkoutLog(log.id)}
                                            className="px-2 py-1 rounded-md text-xs font-bold bg-red-600 hover:bg-red-500 text-white"
                                        >
                                            Delete
                                        </button>
                                        <button
                                            onClick={() => setConfirmDeleteWorkoutId(null)}
                                            className="px-2 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-300"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setConfirmDeleteWorkoutId(log.id)}
                                        className="p-2 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                                        title="Delete workout log"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                )}
                            </div>
                        </div>
                        {log.exercises && Object.entries(log.exercises).map(([ex, sets], i) => (
                            <div key={i} className="text-sm mb-2 last:mb-0">
                                <span className="text-slate-300 font-medium">{ex}</span>
                                <span className="text-slate-500 ml-2">({sets.length} sets)</span>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        )}

        {activeTab === 'profile' && (
             <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg text-center">
                    <div className="w-20 h-20 bg-indigo-500/20 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/30">
                        <User size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-white mb-1">{userProfile?.name || user?.displayName || 'Athlete'}</h2>
                    <p className="text-sm text-slate-400 mb-2">{userProfile?.email || user?.email}</p>
                    <span className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded-md uppercase font-bold tracking-wider">{userProfile?.role || 'User'}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                    <h3 className="font-bold text-slate-300 border-b border-slate-800 pb-3 mb-4 uppercase tracking-wider text-sm flex items-center gap-2"><Target size={18} /> Fitness Profile</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Name</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={nameInput}
                                    onChange={(e) => setNameInput(e.target.value)}
                                    onBlur={() => {
                                        const trimmed = nameInput.trim();
                                        if (trimmed !== (userProfile?.name || '')) {
                                            updateProfileField('name', trimmed);
                                        }
                                    }}
                                    placeholder="Your name"
                                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => updateProfileField('name', nameInput.trim())}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-3 rounded-lg transition-colors"
                                >
                                    Save
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Primary Goal</label>
                            <select value={userProfile?.goal || 'General Fitness'} onChange={(e) => updateProfileField('goal', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500">
                                <option>Get Lean and Defined</option>
                                <option>Build Muscle</option>
                                <option>Increase Strength</option>
                                <option>General Fitness</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Experience</label>
                            <select value={userProfile?.experience || 'Beginner'} onChange={(e) => updateProfileField('experience', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500">
                                <option>Beginner</option>
                                <option>Intermediate</option>
                                <option>Advanced</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Workouts / Week</label>
                            <select value={userProfile?.workoutsPerWeek || '3 Days / Week'} onChange={(e) => updateProfileField('workoutsPerWeek', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500">
                                <option>2 Days / Week</option>
                                <option>3 Days / Week</option>
                                <option>4 Days / Week</option>
                                <option>5 Days / Week</option>
                                <option>6 Days / Week</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gym Equipment</label>
                            <select value={userProfile?.equipment || 'Large Gym'} onChange={(e) => updateProfileField('equipment', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500">
                                <option>Large Gym</option>
                                <option>Home Gym</option>
                                <option>Dumbbells Only</option>
                                <option>Bodyweight</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                    <h3 className="font-bold text-slate-300 border-b border-slate-800 pb-3 mb-4 uppercase tracking-wider text-sm flex items-center gap-2"><Target size={18} /> Routine Sequence</h3>
                    
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Routine Style</label>
                        <select 
                            value={userProfile?.routineStyle || 'Body Part Split'} 
                            onChange={(e) => {
                                const newStyle = e.target.value;
                                const newOrder = generateRoutine(newStyle, userProfile?.workoutsPerWeek || '3 Days / Week');
                                updateProfileField('routineStyle', newStyle);
                                updateProfileField('routineOrder', newOrder);
                            }} 
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                            <option>Body Part Split</option>
                            <option>PPL (Push/Pull/Legs)</option>
                            <option>Upper/Lower</option>
                            <option>Custom</option>
                        </select>
                    </div>

                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">Drag to reorder your preferred weekly workout split, or use the dropdowns to swap specific days.</p>
                    <div className="space-y-2">
                        {(userProfile?.routineOrder || WORKOUT_SEQUENCE).map((routine, index) => (
                            <div
                                key={`${routine}-${index}`}
                                draggable
                                onDragStart={(e) => { e.dataTransfer.setData('text/plain', index); }}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
                                    const toIdx = index;
                                    if (fromIdx === toIdx || isNaN(fromIdx)) return;
                                    const newOrder = [...(userProfile?.routineOrder || WORKOUT_SEQUENCE)];
                                    const [moved] = newOrder.splice(fromIdx, 1);
                                    newOrder.splice(toIdx, 0, moved);
                                    updateProfileField('routineOrder', newOrder);
                                }}
                                className="bg-slate-800 border border-slate-700 p-4 rounded-xl flex items-center justify-between cursor-grab active:cursor-grabbing hover:border-indigo-500/50 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-slate-900 p-2 rounded-lg"><GripVertical size={16} className="text-slate-500" /></div>
                                    <div className="relative flex items-center">
                                        <select 
                                            value={routine}
                                            onChange={(e) => {
                                                const newOrder = [...(userProfile?.routineOrder || WORKOUT_SEQUENCE)];
                                                newOrder[index] = e.target.value;
                                                updateProfileField('routineOrder', newOrder);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            className="bg-transparent text-sm font-bold text-slate-200 focus:outline-none cursor-pointer appearance-none hover:text-indigo-400 transition-colors pr-6"
                                        >
                                            {AVAILABLE_ROUTINES.map(opt => <option key={opt} value={opt} className="bg-slate-800">{opt}</option>)}
                                        </select>
                                        <ChevronDown size={14} className="text-slate-500 absolute right-0 pointer-events-none" />
                                    </div>
                                </div>
                                <div className="text-xs font-black text-slate-600">DAY {index + 1}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                    <h3 className="font-bold text-slate-300 border-b border-slate-800 pb-3 mb-4 uppercase tracking-wider text-sm flex items-center gap-2"><Settings size={18} /> App Settings</h3>
                    
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-slate-300">
                            <Moon size={20} className={userProfile?.isAmoled ? "text-indigo-400" : ""} />
                            <div>
                                <div className="font-medium">AMOLED True Black</div>
                                <div className="text-xs text-slate-500">Saves battery on OLED screens</div>
                            </div>
                        </div>
                        <button onClick={toggleAmoled} className={`w-12 h-6 rounded-full transition-colors relative ${userProfile?.isAmoled ? 'bg-indigo-500' : 'bg-slate-700'}`}>
                            <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${userProfile?.isAmoled ? 'left-7' : 'left-1'}`} />
                        </button>
                    </div>

                    <button onClick={exportCSV} className="w-full flex items-center justify-between p-3 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors">
                        <div className="flex items-center gap-3"><Download size={20} /> <span>Export Data (CSV)</span></div>
                        <ChevronRight size={16} className="text-slate-500" />
                    </button>

                    <button onClick={() => signOut(auth)} className="w-full flex items-center justify-between p-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20">
                        <div className="flex items-center gap-3"><LogOut size={20} /> <span>Sign Out</span></div>
                    </button>
                </div>

                {/* Shortcut to Admin Dashboard (Admins Only) */}
                {isAdmin && (
                    <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                                <Shield size={22} />
                            </div>
                            <div>
                                <h3 className="font-bold text-white text-base">Admin Portal</h3>
                                <p className="text-xs text-slate-400">Manage registered users, roles, and global AI features.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setActiveTab('admin')}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors shrink-0"
                        >
                            Open Admin Page <ChevronRight size={16} />
                        </button>
                    </div>
                )}
             </div>
        )}

        {/* Dedicated Admin Dashboard Page */}
        {activeTab === 'admin' && isAdmin && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                {/* Admin Header */}
                <div className="bg-gradient-to-br from-indigo-950/80 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center shrink-0">
                            <Shield size={28} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-2xl font-black text-white">Admin Console</h2>
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                    Admin Only
                                </span>
                            </div>
                            <p className="text-sm text-slate-400 mt-1">Manage registered athletes, assign roles, and control AI features across the app.</p>
                        </div>
                    </div>
                </div>

                {/* Overview KPI Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Users size={14} className="text-indigo-400" /> Users
                        </div>
                        <div className="text-2xl font-black text-white mt-2">{registeredUsers.length}</div>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Shield size={14} className="text-emerald-400" /> Admins
                        </div>
                        <div className="text-2xl font-black text-white mt-2">
                            {registeredUsers.filter(u => u.role === 'admin').length}
                        </div>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle2 size={14} className="text-sky-400" /> Onboarded
                        </div>
                        <div className="text-2xl font-black text-white mt-2">
                            {registeredUsers.filter(u => u.setupComplete).length}
                        </div>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles size={14} className="text-amber-400" /> AI Active
                        </div>
                        <div className="text-2xl font-black text-white mt-2">
                            {(aiConfig.enableChatbot ? 1 : 0) + (aiConfig.enableInsights ? 1 : 0)} / 2
                        </div>
                    </div>
                </div>

                {/* Global AI Feature Controls */}
                <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-lg space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <h3 className="font-bold text-indigo-400 uppercase tracking-wider text-sm flex items-center gap-2">
                            <Lock size={18} /> Global AI Feature Controls
                        </h3>
                        <span className="text-[11px] text-slate-400">Applies live to all users</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-800/60 border border-slate-700/70 rounded-xl p-4 flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className={`p-2.5 rounded-xl ${aiConfig.enableChatbot ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                    <Bot size={20} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-100 text-sm">AI Fitness Coach</span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${aiConfig.enableChatbot ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                                            {aiConfig.enableChatbot ? 'ON' : 'OFF'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">Controls access to the Gemini AI Coach chat tab.</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    updateAiConfig('enableChatbot', !aiConfig.enableChatbot);
                                    showAdminToast(aiConfig.enableChatbot ? "Global AI Coach disabled" : "Global AI Coach enabled");
                                }}
                                className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${aiConfig.enableChatbot ? 'bg-indigo-500' : 'bg-slate-700'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${aiConfig.enableChatbot ? 'left-7' : 'left-1'}`} />
                            </button>
                        </div>

                        <div className="bg-slate-800/60 border border-slate-700/70 rounded-xl p-4 flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className={`p-2.5 rounded-xl ${aiConfig.enableInsights ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                    <Sparkles size={20} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-100 text-sm">AI Insights & Generator</span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${aiConfig.enableInsights ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                                            {aiConfig.enableInsights ? 'ON' : 'OFF'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">Controls daily AI insights and AI workout generation.</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    updateAiConfig('enableInsights', !aiConfig.enableInsights);
                                    showAdminToast(aiConfig.enableInsights ? "Global AI Insights disabled" : "Global AI Insights enabled");
                                }}
                                className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${aiConfig.enableInsights ? 'bg-indigo-500' : 'bg-slate-700'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${aiConfig.enableInsights ? 'left-7' : 'left-1'}`} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Registered Users Management */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                        <h3 className="font-bold text-slate-200 uppercase tracking-wider text-sm flex items-center gap-2">
                            <Users size={18} className="text-indigo-400" /> Registered Users ({filteredUsers.length})
                        </h3>
                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-60">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    type="text"
                                    value={userSearch}
                                    onChange={(e) => setUserSearch(e.target.value)}
                                    placeholder="Search email or goal..."
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                                />
                            </div>
                            <div className="flex bg-slate-800 p-0.5 rounded-lg border border-slate-700">
                                {['all', 'admin', 'user'].map(f => (
                                    <button
                                        key={f}
                                        onClick={() => setRoleFilter(f)}
                                        className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-bold capitalize rounded-md transition-colors ${roleFilter === f ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {usersError && (
                        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs p-4 rounded-xl flex items-start gap-2.5">
                            <Info size={16} className="shrink-0 mt-0.5" />
                            <span>{usersError}</span>
                        </div>
                    )}

                    {usersLoading ? (
                        <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-sm">
                            <Loader2 size={18} className="animate-spin text-indigo-400" /> Loading registered users...
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="py-10 text-center text-slate-500 text-sm">
                            No registered users match your current filter.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredUsers.map((u) => {
                                const isSelf = u.id === user.uid;
                                const isUserAdmin = u.role === 'admin';
                                return (
                                    <div key={u.id} className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 border ${isUserAdmin ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>
                                                {(u.email || 'U').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-bold text-slate-100 text-sm truncate">{u.email || 'Unnamed User'}</span>
                                                    {isSelf && (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">You</span>
                                                    )}
                                                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${isUserAdmin ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-700 text-slate-300'}`}>
                                                        {u.role || 'user'}
                                                    </span>
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${u.setupComplete ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/80 text-slate-400'}`}>
                                                        {u.setupComplete ? 'Onboarded' : 'Pending Setup'}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1.5">
                                                    <span>Goal: <strong className="text-slate-300">{u.goal || 'Not set'}</strong></span>
                                                    <span>Split: <strong className="text-slate-300">{u.routineStyle || 'Default'}</strong></span>
                                                    {u.createdAt && (
                                                        <span>Joined: <strong className="text-slate-300">{new Date(u.createdAt).toLocaleDateString()}</strong></span>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 mt-1.5">
                                                    <span className="bg-slate-900/80 border border-slate-700/70 px-2 py-0.5 rounded-md">
                                                        Workouts: <strong className="text-slate-200">{u.workoutsLogged || 0}</strong>
                                                    </span>
                                                    <span className="bg-slate-900/80 border border-slate-700/70 px-2 py-0.5 rounded-md">
                                                        AI Calls: <strong className="text-indigo-300">{u.aiUsageCount || 0}</strong> (Coach: {u.aiCoachCalls || 0}, Insights: {u.aiInsightsCalls || 0})
                                                    </span>
                                                    {u.lastAiUsedAt && (
                                                        <span>Last AI: <strong className="text-slate-300">{new Date(u.lastAiUsedAt).toLocaleDateString()}</strong></span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* User Action Controls */}
                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            {/* Per-user AI Coach Toggle */}
                                            <button
                                                onClick={() => handleToggleUserAiFeature(u.id, 'aiCoachDisabled', !!(u.aiCoachDisabled || u.aiDisabled), 'AI Coach')}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                                                    (u.aiCoachDisabled || u.aiDisabled)
                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                                                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                                                }`}
                                                title="Toggle AI Fitness Coach for this user"
                                            >
                                                <Bot size={13} /> {(u.aiCoachDisabled || u.aiDisabled) ? 'Coach: OFF' : 'Coach: ON'}
                                            </button>

                                            {/* Per-user AI Insights & Generator Toggle */}
                                            <button
                                                onClick={() => handleToggleUserAiFeature(u.id, 'aiInsightsDisabled', !!(u.aiInsightsDisabled || u.aiDisabled), 'AI Insights')}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                                                    (u.aiInsightsDisabled || u.aiDisabled)
                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                                                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                                                }`}
                                                title="Toggle AI Insights & Generator for this user"
                                            >
                                                <Sparkles size={13} /> {(u.aiInsightsDisabled || u.aiDisabled) ? 'Insights: OFF' : 'Insights: ON'}
                                            </button>

                                            {/* Role Promote / Demote */}
                                            <button
                                                onClick={() => handleUpdateUserRole(u.id, isUserAdmin ? 'user' : 'admin')}
                                                disabled={isSelf}
                                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 border border-slate-700 transition-colors"
                                            >
                                                {isUserAdmin ? 'Demote to User' : 'Make Admin'}
                                            </button>

                                            {/* Remove Profile with Inline Confirmation */}
                                            {!isSelf && (
                                                confirmDeleteUid === u.id ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            onClick={() => handleDeleteUserProfile(u.id)}
                                                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition-colors"
                                                        >
                                                            Confirm
                                                        </button>
                                                        <button
                                                            onClick={() => setConfirmDeleteUid(null)}
                                                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setConfirmDeleteUid(u.id)}
                                                        className="p-2 rounded-lg bg-slate-900 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 transition-colors"
                                                        title="Remove user profile from directory"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Admin Workout Catalog Manager */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                        <h3 className="font-bold text-slate-200 uppercase tracking-wider text-sm flex items-center gap-2">
                            <Dumbbell size={18} className="text-indigo-400" /> Workout Catalog Manager
                        </h3>
                        <select
                            value={catalogCategory}
                            onChange={(e) => setCatalogCategory(e.target.value)}
                            className="bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                        >
                            {Object.keys(CATEGORY_EXERCISES).map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <form onSubmit={handleAddCatalogExercise} className="flex gap-2">
                        <input
                            type="text"
                            value={newCatalogExercise}
                            onChange={(e) => setNewCatalogExercise(e.target.value)}
                            placeholder={`Add exercise to ${catalogCategory}...`}
                            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                        <button
                            type="submit"
                            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1 transition-colors"
                        >
                            <Plus size={14} /> Add
                        </button>
                    </form>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                        {(CATEGORY_EXERCISES[catalogCategory] || []).map(exName => (
                            <span key={exName} className="inline-flex items-center gap-1.5 bg-slate-800 border border-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg">
                                {exName}
                                <button
                                    type="button"
                                    onClick={() => handleRemoveCatalogExercise(exName)}
                                    className="text-slate-400 hover:text-red-400"
                                    title={`Remove ${exName}`}
                                >
                                    <X size={12} />
                                </button>
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        )}

        {/* Modals */}
        {activePicker && (
            <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex flex-col justify-end animate-in fade-in duration-200">
                <div className="bg-slate-900 rounded-t-3xl p-6 pb-10 shadow-2xl">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-2xl font-black text-white capitalize">{activePicker.field}</h3>
                        <button onClick={() => setActivePicker(null)} className="text-slate-400 hover:text-white p-3 bg-slate-800 rounded-full"><X size={24}/></button>
                    </div>
                    <div className="flex gap-4 mb-6">
                        {activePicker.field === 'weight' ? (
                            <><ScrollWheel items={Array.from({length: 301}, (_, i) => ({ value: i, label: i }))} value={pickerValues.primary} onChange={(v) => setPickerValues(p => ({ ...p, primary: v }))} label="kg" />
                            <ScrollWheel items={Array.from({length: 10}, (_, i) => ({ value: i * 100, label: i * 100 }))} value={pickerValues.secondary} onChange={(v) => setPickerValues(p => ({ ...p, secondary: v }))} label="gm" /></>
                        ) : <ScrollWheel items={Array.from({length: 101}, (_, i) => ({ value: i, label: i }))} value={pickerValues.primary} onChange={(v) => setPickerValues(p => ({ ...p, primary: v }))} label={activePicker.field === 'duration' ? 'min' : 'reps'} />}
                    </div>
                    {activePicker.field === 'weight' && (() => {
                        const totalKg = pickerValues.primary + pickerValues.secondary / 1000;
                        if (totalKg < 20) return null;
                        let perSide = (totalKg - 20) / 2;
                        const plates = [];
                        [25, 20, 15, 10, 5, 2.5, 1.25].forEach(p => {
                            while (perSide >= p - 0.001) {
                                plates.push(p);
                                perSide -= p;
                            }
                        });
                        return (
                            <div className="mb-4 bg-slate-800/80 border border-slate-700 rounded-xl p-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-indigo-300">20kg Barbell / side:</span>
                                <span className="font-mono text-slate-100">
                                    {plates.length > 0 ? plates.map(p => `${p}kg`).join(' + ') : 'Empty bar'}
                                </span>
                            </div>
                        );
                    })()}
                    <button onClick={handleApplyPicker} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-xl uppercase text-lg">Apply</button>
                </div>
            </div>
        )}

        {showSummaryModal && summaryData && (
            <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4">
                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in duration-200">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 size={32} /></div>
                        <h2 className="text-2xl font-bold text-white">Workout Saved!</h2>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-4 mb-6 border border-slate-700">
                        <h4 className="text-indigo-400 font-bold mb-3 flex items-center gap-2"><Activity size={18}/> Post-Workout Stretches</h4>
                        <ul className="space-y-2 text-sm text-slate-300">
                            {summaryData.stretches.map((stretch, i) => <li key={`stretch-${i}`} className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500"/>{stretch}</li>)}
                        </ul>
                    </div>
                    <button onClick={() => setShowSummaryModal(false)} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 rounded-xl border border-slate-700">Close</button>
                </div>
            </div>
        )}

        {/* Floating Start Widget */}
        {activeTab === 'dashboard' && !isResting && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40">
                <button onClick={() => { if (recommendedTemplate) setActiveTemplate(recommendedTemplate); setActiveTab('log'); }} className="bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-8 rounded-full shadow-[0_10px_40px_rgba(79,70,229,0.35)] flex items-center gap-3 whitespace-nowrap">
                    <Dumbbell size={20} /> <span className="text-base sm:text-lg">Start {recommendedTemplate || 'Next'} Workout</span>
                </button>
            </div>
        )}

        {/* Floating Rest Timer */}
        {isResting && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 border-2 border-indigo-500 rounded-full px-4 sm:px-6 py-2.5 flex items-center gap-3 z-40 shadow-[0_10px_40px_rgba(79,70,229,0.35)]">
                <Timer className="text-indigo-400 animate-pulse shrink-0" size={20} />
                <span className="text-indigo-400 font-mono text-xl font-bold min-w-[54px] text-center">
                    {Math.floor(restTimeLeft / 60)}:{(restTimeLeft % 60).toString().padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3">
                    <button onClick={() => adjustRestTimer(-15)} className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors">-15s</button>
                    <button onClick={() => adjustRestTimer(15)} className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors">+15s</button>
                    <button onClick={stopRestTimer} className="text-slate-400 hover:text-white text-xs sm:text-sm font-bold uppercase tracking-wider pl-2 ml-1 border-l border-slate-700 transition-colors">Skip</button>
                </div>
            </div>
        )}
    </div>
  );
}

// --- SMARTWATCH MICRO VIEW ---
// --- ONBOARDING MODAL ---
function OnboardingModal({ user, userProfile }) {
    const [step, setStep] = useState(1);
    const [name, setName] = useState(userProfile?.name || user?.displayName || '');
    const [goal, setGoal] = useState('Build Muscle');
    const [experience, setExperience] = useState('Intermediate');
    const [workoutsPerWeek, setWorkoutsPerWeek] = useState('5 Days / Week');
    const [equipment, setEquipment] = useState('Large Gym');
    const [routineStyle, setRoutineStyle] = useState('Body Part Split');
    const [routineOrder, setRoutineOrder] = useState(['Chest', 'Back', 'Shoulders', 'Arms', 'Legs']);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setRoutineOrder(generateRoutine(routineStyle, workoutsPerWeek));
    }, [workoutsPerWeek, routineStyle]);

    const handleComplete = async () => {
        setLoading(true);
        try {
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', user.uid), {
                name: name.trim(),
                goal,
                experience,
                workoutsPerWeek,
                equipment,
                routineStyle,
                routineOrder,
                setupComplete: true,
                isAmoled: false
            }, { merge: true });
            // Let the snapshot listener update App state organically
        } catch (e) {
            console.error(e);
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col p-4 sm:p-8 relative overflow-x-hidden">
            <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl -translate-y-1/4 translate-x-1/4 pointer-events-none"></div>
            
            <div className="max-w-md w-full mx-auto mt-12 animate-in fade-in slide-in-from-bottom-8 duration-500 flex-1 flex flex-col relative z-10">
                <div className="mb-6">
                    <GravitasIcon className="w-16 h-16 drop-shadow-[0_0_20px_rgba(79,70,229,0.25)]" />
                </div>
                
                <h1 className="text-3xl font-black text-white mb-2">Configure Your Profile</h1>
                <p className="text-slate-400 mb-8 leading-relaxed">
                    {step === 1 ? "Let's set up your baseline so the AI can tailor your dashboard and workout tracking experience." : "Review and customize the suggested training split for your week."}
                </p>

                {step === 1 ? (
                    <div className="space-y-6 flex-1 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Your Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder="Enter your name"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Primary Goal</label>
                            <select value={goal} onChange={e => setGoal(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500">
                                <option>Get Lean and Defined</option>
                                <option>Build Muscle</option>
                                <option>Increase Strength</option>
                                <option>General Fitness</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Experience Level</label>
                            <select value={experience} onChange={e => setExperience(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500">
                                <option>Beginner (0-1 Years)</option>
                                <option>Intermediate (1-3 Years)</option>
                                <option>Advanced (3+ Years)</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Workouts / Week</label>
                            <select value={workoutsPerWeek} onChange={e => setWorkoutsPerWeek(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500">
                                <option>2 Days / Week</option>
                                <option>3 Days / Week</option>
                                <option>4 Days / Week</option>
                                <option>5 Days / Week</option>
                                <option>6 Days / Week</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gym Equipment</label>
                            <select value={equipment} onChange={e => setEquipment(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500">
                                <option>Large Gym</option>
                                <option>Home Gym</option>
                                <option>Dumbbells Only</option>
                                <option>Bodyweight</option>
                            </select>
                        </div>

                        <div className="mt-8 pb-8 pt-4">
                            <button 
                                onClick={() => setStep(2)} 
                                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-6 rounded-2xl transition-all shadow-[0_0_30px_rgba(79,70,229,0.2)] flex items-center justify-center gap-2 text-lg uppercase tracking-wider"
                            >
                                Next Step <ChevronRight size={20} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6 flex-1 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Routine Style</label>
                            <select value={routineStyle} onChange={e => setRoutineStyle(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-4 text-base text-slate-100 shadow-sm focus:outline-none focus:border-indigo-500 mb-6">
                                <option>Body Part Split</option>
                                <option>PPL (Push/Pull/Legs)</option>
                                <option>Upper/Lower</option>
                                <option>Custom</option>
                            </select>

                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Suggested Routine (Drag to reorder)</label>
                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 shadow-sm space-y-1">
                                {routineOrder.map((routine, index) => (
                                    <div
                                        key={`${routine}-${index}`}
                                        draggable
                                        onDragStart={(e) => { e.dataTransfer.setData('text/plain', index); }}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
                                            if (fromIdx === index || isNaN(fromIdx)) return;
                                            const newOrder = [...routineOrder];
                                            const [moved] = newOrder.splice(fromIdx, 1);
                                            newOrder.splice(index, 0, moved);
                                            setRoutineOrder(newOrder);
                                        }}
                                        className="bg-slate-800 px-4 py-3 rounded-lg flex items-center justify-between cursor-grab active:cursor-grabbing hover:bg-slate-700 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <GripVertical size={16} className="text-slate-500" />
                                            <div className="relative flex items-center">
                                                <select
                                                    value={routine}
                                                    onChange={(e) => {
                                                        const newOrder = [...routineOrder];
                                                        newOrder[index] = e.target.value;
                                                        setRoutineOrder(newOrder);
                                                    }}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="bg-transparent text-sm font-bold text-slate-200 focus:outline-none cursor-pointer hover:text-indigo-400 transition-colors pr-6 appearance-none"
                                                >
                                                    {AVAILABLE_ROUTINES.map(opt => <option key={opt} value={opt} className="bg-slate-800">{opt}</option>)}
                                                </select>
                                                <ChevronDown size={14} className="text-slate-500 absolute right-0 pointer-events-none" />
                                            </div>
                                        </div>
                                        <div className="text-[10px] font-black text-slate-600">DAY {index + 1}</div>
                                    </div>
                                ))}
                            </div>
                            <p className="text-xs text-slate-500 mt-3 text-center">Based on your goal to train {workoutsPerWeek}.</p>
                        </div>

                        <div className="mt-8 pb-8 pt-4 flex gap-3">
                            <button 
                                onClick={() => setStep(1)} 
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 px-6 rounded-2xl transition-all border border-slate-700 uppercase tracking-wider"
                            >
                                Back
                            </button>
                            <button 
                                onClick={handleComplete} 
                                disabled={loading}
                                className="flex-[2] bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-4 px-6 rounded-2xl transition-all shadow-[0_0_30px_rgba(16,185,129,0.2)] flex items-center justify-center gap-2 text-lg uppercase tracking-wider"
                            >
                                {loading ? <Loader2 className="animate-spin" size={24} /> : 'Complete Setup'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// --- APP ROOT ---
export default function App() {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [aiConfig, setAiConfig] = useState({ enableChatbot: true, enableInsights: true });
    const [authResolved, setAuthResolved] = useState(false);
    const [isWatchMode, setIsWatchMode] = useState(window.location.hash === '#watch');

    useEffect(() => {
        const handleHash = () => setIsWatchMode(window.location.hash === '#watch');
        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, []);

    useEffect(() => {
        const initAuth = async () => {
            if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                await signInWithCustomToken(auth, __initial_auth_token).catch(e => console.error(e));
            }
        };
        initAuth();

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser); 
            setAuthResolved(true);
            if (currentUser && !currentUser.isAnonymous) {
                onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', currentUser.uid), (docSnap) => {
                    setUserProfile(docSnap.exists() ? docSnap.data() : { role: 'user', isAmoled: false });
                }, (e) => console.error(e));

                onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'ai_config'), (docSnap) => {
                    if (docSnap.exists()) {
                        setAiConfig(prev => ({ ...prev, ...docSnap.data() }));
                    }
                }, (e) => console.error(e));
            }
        });
        return () => unsubscribe();
    }, []);

    const updateAiConfig = async (field, value) => {
        setAiConfig(prev => ({ ...prev, [field]: value }));
        try {
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'ai_config'), { [field]: value }, { merge: true });
        } catch (e) {
            console.error("Failed to update AI config:", e);
        }
    };

    if (!authResolved) return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={32}/></div>;
    if (!user || user.isAnonymous) {
        return (
            <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={32}/></div>}>
                <AuthScreen onAuthSuccess={() => {}} />
            </Suspense>
        );
    }

    if (userProfile && !userProfile.setupComplete && userProfile.role !== 'admin') {
        return <OnboardingModal user={user} userProfile={userProfile} />;
    }

    if (isWatchMode) {
        return (
            <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={32}/></div>}>
                <WatchView user={user} />
            </Suspense>
        );
    }

    const isAmoled = userProfile?.isAmoled || false;
    return (
        <div className={`min-h-screen ${isAmoled ? 'bg-black' : 'bg-slate-950'} text-slate-200 font-sans transition-colors duration-300`}>
            <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
                <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <GravitasMark className="w-7 h-7" />
                        <div className="flex items-baseline gap-2">
                            <span className="text-xl font-bold text-white tracking-tight">Gravitas</span>
                            <span className="hidden sm:inline text-[11px] font-semibold text-indigo-400 tracking-wide">Own the Weight.</span>
                        </div>
                    </div>
                    <button onClick={() => window.location.hash = '#watch'} className="text-slate-400 hover:text-white" title="Watch View"><Watch size={20}/></button>
                </div>
            </nav>
            <main className="max-w-4xl mx-auto p-4 sm:p-6 pb-24">
                <TrackerDashboard user={user} userProfile={userProfile} aiConfig={aiConfig} updateAiConfig={updateAiConfig} />
            </main>
        </div>
    );
}