import { useState, useEffect, FormEvent, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import CryptoJS from 'crypto-js';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { db, PracticeSession } from './db';
import { 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  BrainCircuit,
  BookOpen,
  ArrowRight,
  Cpu,
  Briefcase,
  Scale,
  Stethoscope,
  GraduationCap,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Settings2,
  Key,
  Save,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  ShieldAlert,
  X,
  Trophy,
  Sparkles,
  BarChart3,
  Download,
  Calendar,
  History
} from 'lucide-react';

const ENCRYPTION_KEY = 'vocamind-secure-salt-2024';

const encryptKey = (key: string) => {
  return CryptoJS.AES.encrypt(key, ENCRYPTION_KEY).toString();
};

const decryptKey = (encrypted: string) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encrypted, ENCRYPTION_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted || null;
  } catch (e) {
    return null;
  }
};

const TOPICS: Record<string, string[]> = {
  Tecnología: ['Programación', 'Inteligencia artificial', 'Ciberseguridad', 'UX/UI', 'Bases de datos'],
  Negocios: ['Finanzas', 'Marketing', 'Emprendimiento', 'Gestión de proyectos', 'Economía'],
  Derecho: ['Contratos', 'Legislación', 'Procesos legales', 'Derecho corporativo'],
  Salud: ['Terminología médica básica', 'Nutrición', 'Psicología', 'Anatomía'],
  Académico: ['Investigación', 'Redacción formal', 'Ensayo argumentativo', 'Presentaciones'],
  Comunicación: ['Debate', 'Oratoria', 'Entrevistas laborales', 'Negociación'],
};

const TOPIC_ICONS: Record<string, any> = {
  Tecnología: Cpu,
  Negocios: Briefcase,
  Derecho: Scale,
  Salud: Stethoscope,
  Académico: GraduationCap,
  Comunicación: MessageSquare,
};

interface WordData {
  word: string;
  type: string;
  difficulty: string;
  definition: string;
  _debug_prompt?: string;
}

interface EvaluationResult {
  correct: boolean;
  explanation: string;
  improved: string;
  score: number;
}

export default function App() {
  const [wordData, setWordData] = useState<WordData | null>(null);
  const [sentence, setSentence] = useState('');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState('Intermedio');
  const [topic, setTopic] = useState<string | null>(null);
  const [subtopic, setSubtopic] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [showConfig, setShowConfig] = useState(true);
  const [showDebugPrompt, setShowDebugPrompt] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [history, setHistory] = useState<PracticeSession[]>([]);
  
  // API Key State
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isKeyConfigured, setIsKeyConfigured] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  const getStoredKey = () => {
    const encrypted = localStorage.getItem('voca_mind_api_key');
    if (encrypted) {
      return decryptKey(encrypted);
    }
    return null;
  };

  const fetchNewWord = async (selectedLevel?: string, selectedTopic?: string | null, selectedSubtopic?: string | null, modelOverride?: string) => {
    if (isAnimating) return;
    
    const targetLevel = selectedLevel || level;
    const targetTopic = selectedTopic !== undefined ? selectedTopic : topic;
    const targetSubtopic = selectedSubtopic !== undefined ? selectedSubtopic : subtopic;
    const targetModel = modelOverride || selectedModel;

    setLoading(true);
    setIsAnimating(true);
    setError(null);
    setEvaluation(null);
    setSentence('');
    
    try {
      const userKey = getStoredKey();
      let url = `/api/word?level=${targetLevel}&model=${targetModel}`;
      if (targetTopic) {
        url += `&topic=${encodeURIComponent(targetTopic)}`;
      }
      if (targetSubtopic) {
        url += `&subtopic=${encodeURIComponent(targetSubtopic)}`;
      }
      
      const res = await fetch(url, {
        headers: userKey ? { 'x-openai-key': userKey } : {}
      });
      const data = await res.json();
      
      setWordData(data);
      setIsAnimating(false);
    } catch (err) {
      setError('No se pudo cargar una nueva palabra.');
      setIsAnimating(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLevelChange = (newLevel: string) => {
    setLevel(newLevel);
    fetchNewWord(newLevel, topic, subtopic, selectedModel);
  };

  const handleTopicChange = (newTopic: string | null) => {
    setTopic(newTopic);
    setSubtopic(null);
    fetchNewWord(level, newTopic, null, selectedModel);
  };

  const handleSubtopicChange = (currentTopic: string, newSubtopic: string) => {
    setSubtopic(newSubtopic);
    fetchNewWord(level, currentTopic, newSubtopic, selectedModel);
  };

  const handleModelChange = (newModel: string) => {
    setSelectedModel(newModel);
    fetchNewWord(level, topic, subtopic, newModel);
  };

  const handleSaveKey = () => {
    setKeyError(null);
    if (!apiKeyInput.trim()) {
      setKeyError('La clave no puede estar vacía.');
      return;
    }
    if (!apiKeyInput.startsWith('sk-')) {
      setKeyError('Formato de API Key inválido (debe empezar con sk-).');
      return;
    }

    const encrypted = encryptKey(apiKeyInput.trim());
    localStorage.setItem('voca_mind_api_key', encrypted);
    setIsKeyConfigured(true);
    setApiKeyInput('');
    setShowKey(false);
  };

  const handleDeleteKey = () => {
    localStorage.removeItem('voca_mind_api_key');
    setIsKeyConfigured(false);
    setApiKeyInput('');
  };

  const handleEvaluate = async (e: FormEvent) => {
    e.preventDefault();
    if (!sentence.trim() || !wordData || isAnimating) return;

    setEvaluating(true);
    setError(null);
    try {
      const userKey = getStoredKey();
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userKey ? { 'x-openai-key': userKey } : {})
        },
        body: JSON.stringify({ 
          word: wordData.word, 
          sentence,
          topic,
          subtopic,
          model: selectedModel
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setEvaluation(data);
      setShowEvaluationModal(true);

      // Save to IndexedDB
      await db.sessions.add({
        word: wordData.word,
        topic: topic || 'General',
        subtopic: subtopic || 'General',
        score: data.score,
        correct: data.correct,
        date: Date.now(),
        sentence,
        improved: data.improved,
        explanation: data.explanation,
        level
      });
      loadHistory();
    } catch (err: any) {
      setError(err.message || 'Error al evaluar la oración.');
    } finally {
      setEvaluating(false);
    }
  };

  const loadHistory = async () => {
    const sessions = await db.sessions.orderBy('date').reverse().toArray();
    setHistory(sessions);
  };

  const exportData = () => {
    const dataStr = JSON.stringify(history, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `vocamind-report-${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const chartData = useMemo(() => {
    return history.slice(0, 10).reverse().map(s => ({
      date: new Date(s.date).toLocaleDateString(),
      score: s.score,
      word: s.word
    }));
  }, [history]);

  const topicStats = useMemo(() => {
    const stats: Record<string, { count: number, totalScore: number }> = {};
    history.forEach(s => {
      if (!stats[s.topic]) stats[s.topic] = { count: 0, totalScore: 0 };
      stats[s.topic].count++;
      stats[s.topic].totalScore += s.score;
    });
    return Object.entries(stats).map(([name, data]) => ({
      name,
      avg: Math.round((data.totalScore / data.count) * 10) / 10,
      count: data.count
    }));
  }, [history]);

  useEffect(() => {
    const encrypted = localStorage.getItem('voca_mind_api_key');
    if (encrypted) {
      setIsKeyConfigured(true);
    }
    fetchNewWord();
    loadHistory();
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans selection:bg-blue-100 overflow-x-hidden">
      {/* Header */}
      <header className="max-w-5xl mx-auto px-6 py-12 flex flex-col md:flex-row justify-between items-center gap-8">
        {/* Header Left: Logo & Summary */}
        <div className="flex flex-col gap-1">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center shadow-lg relative">
              <BrainCircuit className="text-white w-6 h-6" />
              {isKeyConfigured && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-[#F5F5F7] flex items-center justify-center shadow-sm"
                  title="API Key Configurada"
                >
                  <ShieldCheck className="text-white w-2.5 h-2.5" />
                </motion.div>
              )}
            </div>
            <div className="flex flex-col">
              <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
                VocaMind
                {isKeyConfigured && (
                  <span className="text-[9px] font-bold uppercase tracking-widest text-green-600 bg-green-50 px-1.5 py-0.5 rounded-md border border-green-100">
                    Secure
                  </span>
                )}
              </h1>
            </div>
          </motion.div>
          
          <AnimatePresence mode="wait">
            {!showConfig && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="flex items-center pl-12"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400">
                  {level} {topic ? `\\ ${topic}` : ''} {subtopic ? `\\ ${subtopic}` : ''}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Header Right: Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
          >
            <BarChart3 className="w-4 h-4" />
            Reporte
          </button>
          <button
            onClick={() => setShowConfig(!showConfig)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
            showConfig 
              ? 'bg-zinc-100 text-zinc-600 border-zinc-200' 
              : 'bg-black text-white border-black shadow-lg shadow-black/10'
          }`}
        >
          {showConfig ? <ChevronUp className="w-4 h-4" /> : <Settings2 className="w-4 h-4" />}
          {showConfig ? 'Ocultar configuración' : 'Configurar'}
        </button>
      </div>
    </header>

      {/* Collapsible Configuration Area */}
      <AnimatePresence>
        {showConfig && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <section className="max-w-5xl mx-auto px-6 mb-12">
              <div className="bg-white/40 backdrop-blur-sm rounded-[2rem] p-8 border border-black/5 shadow-sm">
                <div className="flex flex-col gap-8">
                  {/* Level Selector */}
                  <div className="flex flex-col items-center gap-4">
                    <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">Dificultad</p>
                    <div className="bg-zinc-100/50 p-1 rounded-2xl flex gap-1">
                      {['Básico', 'Intermedio', 'Avanzado'].map((lvl) => (
                        <button
                          key={lvl}
                          onClick={() => handleLevelChange(lvl)}
                          className={`px-8 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            level === lvl 
                              ? 'bg-white text-black shadow-sm' 
                              : 'text-zinc-500 hover:text-zinc-800'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Topic Selection Area */}
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-4">
                      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">Tema Especializado</p>
                      <div className="flex flex-wrap justify-center gap-3">
                        <button
                          onClick={() => handleTopicChange(null)}
                          className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                            topic === null 
                              ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200' 
                              : 'bg-white text-zinc-400 border-zinc-100 hover:border-zinc-300'
                          }`}
                        >
                          General
                        </button>
                        {Object.keys(TOPICS).map((t) => {
                          const Icon = TOPIC_ICONS[t];
                          return (
                            <button
                              key={t}
                              onClick={() => handleTopicChange(t)}
                              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                                topic === t 
                                  ? 'bg-black text-white border-black shadow-lg shadow-black/10' 
                                  : 'bg-white text-zinc-400 border-zinc-100 hover:border-zinc-300'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              {t}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subtopics */}
                    <AnimatePresence mode="wait">
                      {topic && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex flex-wrap justify-center gap-2 pt-4 border-t border-black/5"
                        >
                          {TOPICS[topic].map((st) => (
                            <button
                              key={st}
                              onClick={() => handleSubtopicChange(topic, st)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                subtopic === st 
                                  ? 'bg-zinc-200 text-zinc-900' 
                                  : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200/50'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* API Key Management Section */}
                  <div className="pt-8 border-t border-black/5">
                    <div className="flex flex-col items-center gap-6">
                      <div className="flex items-center gap-2">
                        <Key className="w-4 h-4 text-zinc-400" />
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">OpenAI API Key</p>
                      </div>

                      <div className="w-full max-w-md space-y-4">
                        <div className="relative">
                          <input
                            type={showKey ? "text" : "password"}
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder={isKeyConfigured ? "••••••••••••••••" : "Ingresa tu sk-..."}
                            className="w-full bg-zinc-100/80 rounded-2xl px-5 py-3.5 pr-12 text-sm border border-transparent focus:bg-white focus:border-zinc-200 focus:ring-4 focus:ring-zinc-100 transition-all outline-none"
                          />
                          <button
                            onClick={() => setShowKey(!showKey)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                          >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Model Selector moved here */}
                        <div className="flex flex-col items-center gap-3 py-2">
                          <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-zinc-400">Modelo de IA Preferido</p>
                          <div className="bg-zinc-100/50 p-1 rounded-2xl flex gap-1 w-full">
                            {[
                              { id: 'gpt-4o-mini', name: 'GPT-4o Mini', desc: 'Rápido' },
                              { id: 'gpt-4o', name: 'GPT-4o', desc: 'Inteligente' }
                            ].map((m) => (
                              <button
                                key={m.id}
                                onClick={() => handleModelChange(m.id)}
                                className={`flex-1 py-2 rounded-xl transition-all flex flex-col items-center ${
                                  selectedModel === m.id 
                                    ? 'bg-white text-black shadow-sm' 
                                    : 'text-zinc-500 hover:text-zinc-800'
                                }`}
                              >
                                <span className="text-[11px] font-bold">{m.name}</span>
                                <span className="text-[8px] opacity-50">{m.desc}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {keyError && (
                          <p className="text-[11px] text-red-500 font-medium px-2">{keyError}</p>
                        )}

                        <div className="flex gap-2">
                          {!isKeyConfigured ? (
                            <button
                              onClick={handleSaveKey}
                              className="flex-1 bg-black text-white rounded-xl py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all shadow-lg shadow-black/5"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Guardar Clave
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={handleSaveKey}
                                className="flex-1 bg-zinc-100 text-zinc-600 rounded-xl py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Actualizar
                              </button>
                              <button
                                onClick={handleDeleteKey}
                                className="px-4 bg-red-50 text-red-500 rounded-xl py-3 hover:bg-red-100 transition-all"
                                title="Eliminar clave"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>

                        <div className="flex items-center justify-center gap-2 pt-2">
                          <div className={`w-2 h-2 rounded-full ${isKeyConfigured ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-zinc-300'}`} />
                          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                            {isKeyConfigured ? 'Clave Configurada y Encriptada' : 'Sin Clave (Usando Servidor)'}
                          </span>
                          {isKeyConfigured && <Lock className="w-3 h-3 text-zinc-300" />}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Summary removed as it is now in the header */}

      <main className="max-w-5xl mx-auto px-6 pb-24">
        {/* Dual Deck Layout - Closer together and same sizes */}
        <div className="flex flex-col md:flex-row justify-center items-center gap-6 md:gap-8 mb-16">
          
          {/* Left Deck (Face Down / Source) */}
          <div className="flex flex-col items-center">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400 mb-6">Mazo de Palabras</p>
            <div className="relative perspective-1000">
              {/* Stack effect - Very subtle movement only when loading */}
              <motion.div 
                animate={loading ? { 
                  x: [12, 14, 12], 
                  y: [12, 11, 12],
                } : { x: 12, y: 12 }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="absolute inset-0 bg-black/5 rounded-[2.5rem] -z-10" 
              />
              <motion.div 
                animate={loading ? { 
                  x: [6, 8, 6], 
                  y: [6, 5, 6],
                } : { x: 6, y: 6 }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut", delay: 0.2 }}
                className="absolute inset-0 bg-black/10 rounded-[2.5rem] -z-10" 
              />
              
              <motion.button
                whileHover={!loading ? { scale: 1.01, y: -2 } : {}}
                whileTap={!loading ? { scale: 0.99 } : {}}
                animate={loading ? {
                  scale: [1, 1.015, 1],
                  rotateZ: [0, 0.5, -0.5, 0],
                  borderColor: ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.2)", "rgba(255,255,255,0.05)"],
                  boxShadow: [
                    "0 20px 50px rgba(0,0,0,0.2), inset 0 0 0px rgba(255,255,255,0)",
                    "0 30px 70px rgba(0,0,0,0.25), inset 0 0 15px rgba(255,255,255,0.05)",
                    "0 20px 50px rgba(0,0,0,0.2), inset 0 0 0px rgba(255,255,255,0)"
                  ]
                } : {
                  scale: 1,
                  rotateZ: 0,
                  borderColor: "rgba(255,255,255,0.05)",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.2), inset 0 0 0px rgba(255,255,255,0)"
                }}
                transition={loading ? {
                  duration: 2.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                } : {
                  duration: 0.5
                }}
                onClick={() => fetchNewWord()}
                disabled={loading || isAnimating}
                className="relative w-[340px] h-[460px] bg-[#0A0A0A] rounded-[2.5rem] p-10 flex flex-col items-center justify-center text-center border border-white/5 overflow-hidden cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="relative z-20">
                  <div className="w-20 h-20 bg-white/[0.03] rounded-3xl flex items-center justify-center mb-6 mx-auto border border-white/5">
                    <BrainCircuit className={`text-white w-10 h-10 transition-opacity duration-500 ${loading ? 'opacity-20' : 'opacity-100'}`} />
                  </div>
                  
                  <h3 className="text-white text-xl font-medium mb-2 tracking-tight">
                    {loading ? 'Pensando...' : 'Siguiente Palabra'}
                  </h3>
                  <p className="text-white/30 text-sm font-light">
                    {loading ? 'Preparando el mazo' : 'Haz clic para repartir'}
                  </p>
                </div>
                
                {/* Decorative pattern - even more subtle */}
                <div className="absolute inset-0 opacity-[0.02] pointer-events-none overflow-hidden">
                  <div className="grid grid-cols-8 gap-3 p-6">
                    {Array.from({ length: 48 }).map((_, i) => (
                      <div key={i} className="w-6 h-6 border border-white rounded-md" />
                    ))}
                  </div>
                </div>

                {/* Subtle ambient glow when ready */}
                {!loading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute -bottom-20 -left-20 w-40 h-40 bg-blue-500/10 blur-[80px] rounded-full pointer-events-none" 
                  />
                )}
              </motion.button>
            </div>
          </div>

          {/* Right Card (The Active Card with 3D Flip) */}
          <div className="flex flex-col items-center">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400 mb-6">Palabra Actual</p>
            <div className="w-[340px] h-[460px] relative perspective-2000">
              <AnimatePresence mode="wait">
                {wordData ? (
                  <motion.div
                    key={wordData.word}
                    // Initial state: Hidden at the left deck position
                    initial={{ 
                      x: window.innerWidth < 768 ? 0 : -372, 
                      y: window.innerWidth < 768 ? -500 : 40, 
                      rotateY: 0,
                      rotateZ: -10,
                      scale: 0.9,
                      opacity: 0,
                      z: -100
                    }}
                    // Animation: Parabolic arc, 3D flip, and landing
                    animate={{ 
                      x: 0, 
                      y: 0, 
                      rotateY: 180,
                      rotateZ: 0,
                      scale: 1,
                      opacity: 1,
                      z: 0
                    }}
                    exit={{ 
                      opacity: 0, 
                      x: 200, 
                      y: 100, 
                      rotateZ: 15,
                      rotateY: 210,
                      scale: 0.8,
                      transition: { duration: 0.4, ease: "easeIn" }
                    }}
                    transition={{ 
                      // Use a very smooth spring for the movement
                      x: { type: "spring", stiffness: 40, damping: 14, mass: 1 },
                      y: { 
                        type: "keyframes", 
                        values: [40, -60, 0], // Parabolic arc: start low, go high, land
                        times: [0, 0.5, 1],
                        duration: 0.9,
                        ease: "easeInOut"
                      },
                      rotateY: { type: "spring", stiffness: 35, damping: 12, mass: 1.2 },
                      rotateZ: { type: "spring", stiffness: 30, damping: 15 },
                      scale: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: 0.3 }
                    }}
                    className="w-full h-full preserve-3d relative"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Dynamic Shadow - Moves and scales with the card */}
                    <motion.div 
                      animate={{
                        scale: [0.9, 1.1, 1],
                        opacity: [0.1, 0.2, 0.05],
                        y: [20, 60, 30],
                        filter: ["blur(10px)", "blur(25px)", "blur(15px)"]
                      }}
                      transition={{ duration: 0.9, ease: "easeInOut" }}
                      className="absolute -bottom-10 left-10 right-10 h-10 bg-black/20 rounded-[100%] -z-20 pointer-events-none"
                    />

                    {/* Front Side (Face Down - Black) */}
                    <div className="absolute inset-0 backface-hidden bg-[#121212] rounded-[2.5rem] p-10 flex flex-col items-center justify-center text-center border border-white/5 shadow-2xl">
                      <div className="w-20 h-20 bg-gradient-to-br from-white/10 to-transparent rounded-3xl flex items-center justify-center mb-6 shadow-inner">
                        <BrainCircuit className="text-white/80 w-10 h-10" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-white/30 text-xs font-bold uppercase tracking-[0.4em]">VocaMind</h3>
                        <div className="h-0.5 w-8 bg-white/10 mx-auto rounded-full" />
                      </div>
                      
                      {/* Premium pattern */}
                      <div className="absolute inset-0 opacity-[0.03] pointer-events-none overflow-hidden rounded-[2.5rem]">
                        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
                      </div>
                    </div>

                    {/* Back Side (Face Up - White) */}
                    <div className="absolute inset-0 backface-hidden bg-white rounded-[2.5rem] p-10 border border-black/[0.03] flex flex-col justify-center rotate-y-180 shadow-[0_10px_40px_rgba(0,0,0,0.02)]">
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <motion.span 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                            className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 mb-3 block"
                          >
                            Nivel {wordData.difficulty}
                          </motion.span>
                          <motion.h2 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6 }}
                            className="text-5xl font-bold tracking-tight mb-2 break-words leading-none text-[#1D1D1F]"
                          >
                            {wordData.word}
                          </motion.h2>
                          <motion.p 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.7 }}
                            className="text-sm font-medium text-zinc-400 italic"
                          >
                            {wordData.type}
                          </motion.p>
                        </div>
                        <div className="w-12 h-12 bg-[#F5F5F7] rounded-2xl flex items-center justify-center">
                          <BookOpen className="text-zinc-300 w-6 h-6" />
                        </div>
                      </div>
                      
                      <div className="h-px bg-zinc-100 w-full mb-8" />
                      
                      <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.8 }}
                        className="text-xl leading-relaxed text-zinc-600 font-medium"
                      >
                        {wordData.definition}
                      </motion.p>

                      <div className="absolute bottom-10 right-10 opacity-[0.03]">
                        <BrainCircuit className="w-24 h-24" />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="w-full h-full bg-white/50 rounded-[2.5rem] border border-black/[0.05] flex flex-col items-center justify-center text-zinc-300 font-medium text-center px-12 gap-4">
                    <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-zinc-200 flex items-center justify-center">
                      <ArrowRight className="w-6 h-6" />
                    </div>
                    <p className="text-sm tracking-wide">Haz clic en el mazo para repartir</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Debug Prompt Section */}
        <AnimatePresence>
          {wordData?._debug_prompt && (
            <div className="max-w-2xl mx-auto mb-8">
              <button 
                onClick={() => setShowDebugPrompt(!showDebugPrompt)}
                className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-600 transition-colors mb-2"
              >
                {showDebugPrompt ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showDebugPrompt ? 'Ocultar Prompt Enviado' : 'Ver Prompt Enviado'}
              </button>
              
              {showDebugPrompt && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-zinc-900 text-zinc-400 p-6 rounded-3xl text-xs font-mono leading-relaxed border border-white/5 whitespace-pre-wrap">
                    {wordData._debug_prompt}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </AnimatePresence>

        {/* Input Section */}
        <div className="max-w-2xl mx-auto">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: wordData ? 1 : 0.3 }}
            className={`space-y-4 transition-opacity duration-500 ${!wordData ? 'pointer-events-none' : ''}`}
          >
            <form onSubmit={handleEvaluate} className="space-y-4">
              <div className="relative group">
                <textarea
                  value={sentence}
                  onChange={(e) => setSentence(e.target.value)}
                  placeholder={wordData ? "Escribe una oración usando la palabra..." : "Reparte una palabra para comenzar"}
                  className="w-full bg-white rounded-3xl p-6 pr-16 min-h-[120px] shadow-sm border border-black/5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-lg resize-none placeholder:text-zinc-300"
                  disabled={evaluating || !wordData}
                />
                <button
                  type="submit"
                  disabled={!sentence.trim() || evaluating || !wordData}
                  className="absolute bottom-4 right-4 w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:bg-zinc-800 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                >
                  {evaluating ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-red-500 px-4 py-2 bg-red-50 rounded-2xl text-sm font-medium"
                >
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </motion.div>
              )}
            </form>
          </motion.div>

          {/* Evaluation Modal */}
          {/* Report Modal */}
          <AnimatePresence>
            {showReportModal && (
              <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowReportModal(false)}
                  className="absolute inset-0 bg-black/60 backdrop-blur-md"
                />
                
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-5xl bg-[#F5F5F7] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                  {/* Modal Header */}
                  <div className="p-8 pb-4 flex items-center justify-between border-b border-black/5 bg-white">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center shadow-lg">
                        <BarChart3 className="text-white w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Reporte de Progreso</h2>
                        <p className="text-sm text-zinc-400 font-medium">Análisis de tu aprendizaje en VocaMind</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={exportData}
                        className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 text-zinc-600 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all"
                      >
                        <Download className="w-4 h-4" />
                        Exportar JSON
                      </button>
                      <button 
                        onClick={() => setShowReportModal(false)}
                        className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-600 transition-all"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 space-y-8">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                        <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 mb-1">Total Sesiones</p>
                        <p className="text-4xl font-black text-zinc-900">{history.length}</p>
                      </div>
                      <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                        <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 mb-1">Promedio General</p>
                        <p className="text-4xl font-black text-blue-600">
                          {history.length > 0 ? (history.reduce((acc, s) => acc + s.score, 0) / history.length).toFixed(1) : '0.0'}
                        </p>
                      </div>
                      <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                        <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 mb-1">Tasa de Éxito</p>
                        <p className="text-4xl font-black text-green-600">
                          {history.length > 0 ? Math.round((history.filter(s => s.correct).length / history.length) * 100) : '0'}%
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Performance Chart */}
                      <div className="bg-white p-8 rounded-[2rem] border border-black/5 shadow-sm">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="text-lg font-bold text-zinc-900">Evolución de Puntuación</h3>
                          <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-400">Últimas 10 sesiones</span>
                        </div>
                        <div className="h-[300px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                              <XAxis 
                                dataKey="date" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: '#999' }} 
                              />
                              <YAxis 
                                domain={[0, 10]} 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: '#999' }} 
                              />
                              <Tooltip 
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                                labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="score" 
                                stroke="#000" 
                                strokeWidth={4} 
                                dot={{ r: 6, fill: '#000', strokeWidth: 2, stroke: '#fff' }}
                                activeDot={{ r: 8, strokeWidth: 0 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Topic Distribution */}
                      <div className="bg-white p-8 rounded-[2rem] border border-black/5 shadow-sm">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="text-lg font-bold text-zinc-900">Desempeño por Tema</h3>
                          <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-400">Promedio por categoría</span>
                        </div>
                        <div className="h-[300px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topicStats} layout="vertical">
                              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                              <XAxis type="number" domain={[0, 10]} hide />
                              <YAxis 
                                dataKey="name" 
                                type="category" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 11, fontWeight: 600, fill: '#333' }}
                                width={100}
                              />
                              <Tooltip 
                                cursor={{ fill: 'transparent' }}
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                              />
                              <Bar dataKey="avg" radius={[0, 8, 8, 0]} barSize={24}>
                                {topicStats.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.avg >= 8 ? '#22c55e' : entry.avg >= 6 ? '#f59e0b' : '#ef4444'} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* History Table */}
                    <div className="bg-white rounded-[2rem] border border-black/5 shadow-sm overflow-hidden">
                      <div className="p-8 border-b border-black/5 flex items-center justify-between">
                        <h3 className="text-lg font-bold text-zinc-900">Historial Reciente</h3>
                        <History className="w-5 h-5 text-zinc-300" />
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-zinc-50/50">
                              <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">Fecha</th>
                              <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">Palabra</th>
                              <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">Tema</th>
                              <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">Puntuación</th>
                              <th className="px-8 py-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">Estado</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/5">
                            {history.slice(0, 20).map((session) => (
                              <tr key={session.id} className="hover:bg-zinc-50/50 transition-colors">
                                <td className="px-8 py-5 text-sm text-zinc-500 font-medium">
                                  {new Date(session.date).toLocaleDateString()}
                                </td>
                                <td className="px-8 py-5">
                                  <span className="text-sm font-bold text-zinc-900">{session.word}</span>
                                </td>
                                <td className="px-8 py-5">
                                  <span className="text-xs font-semibold text-zinc-500 bg-zinc-100 px-2.5 py-1 rounded-lg">
                                    {session.topic}
                                  </span>
                                </td>
                                <td className="px-8 py-5">
                                  <span className={`text-sm font-black ${
                                    session.score >= 8 ? 'text-green-600' : 
                                    session.score >= 6 ? 'text-amber-600' : 'text-red-600'
                                  }`}>
                                    {session.score}/10
                                  </span>
                                </td>
                                <td className="px-8 py-5">
                                  {session.correct ? (
                                    <div className="flex items-center gap-1.5 text-green-600">
                                      <CheckCircle2 className="w-4 h-4" />
                                      <span className="text-[10px] font-bold uppercase">Correcto</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5 text-red-500">
                                      <AlertCircle className="w-4 h-4" />
                                      <span className="text-[10px] font-bold uppercase">Mejorable</span>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showEvaluationModal && evaluation && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowEvaluationModal(false)}
                  className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                />
                
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
                >
                  {/* Modal Header */}
                  <div className="absolute top-6 right-6 z-10">
                    <button 
                      onClick={() => setShowEvaluationModal(false)}
                      className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-600 hover:bg-zinc-200 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Score Banner */}
                  <div className={`h-32 flex items-center justify-center relative overflow-hidden ${
                    evaluation.score >= 8 ? 'bg-green-500' : 
                    evaluation.score >= 6 ? 'bg-amber-500' : 'bg-red-500'
                  }`}>
                    <div className="absolute inset-0 opacity-20">
                      <div className="grid grid-cols-6 gap-4 p-4">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <Sparkles key={i} className="w-8 h-8 text-white" />
                        ))}
                      </div>
                    </div>
                    
                    <div className="relative text-center">
                      <motion.div
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", damping: 12 }}
                        className="flex flex-col items-center"
                      >
                        <span className="text-white/60 text-[10px] font-bold uppercase tracking-[0.3em] mb-1">Puntuación</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-6xl font-black text-white tracking-tighter">{evaluation.score}</span>
                          <span className="text-white/50 text-xl font-bold">/10</span>
                        </div>
                      </motion.div>
                    </div>
                  </div>

                  <div className="p-8 pt-10">
                    <div className="flex items-center gap-4 mb-8">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                        evaluation.correct ? 'bg-green-100' : 'bg-amber-100'
                      }`}>
                        {evaluation.correct ? (
                          <CheckCircle2 className="text-green-600 w-8 h-8" />
                        ) : (
                          <AlertCircle className="text-amber-600 w-8 h-8" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-zinc-900">
                          {evaluation.score === 10 ? '¡Excelente trabajo!' : 
                           evaluation.score >= 8 ? '¡Muy bien!' :
                           evaluation.score >= 6 ? 'Buen intento' : 'Sigue practicando'}
                        </h3>
                        <p className="text-sm text-zinc-400 font-medium">Resultado de tu evaluación</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-zinc-50 rounded-2xl p-5 border border-black/[0.03]">
                        <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 mb-2">Comentario</p>
                        <p className="text-zinc-600 leading-relaxed font-medium">{evaluation.explanation}</p>
                      </div>

                      {evaluation.improved && evaluation.score < 10 && (
                        <div className="bg-blue-50/50 rounded-2xl p-5 border border-blue-100/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                            <p className="text-[10px] uppercase tracking-widest font-bold text-blue-500">Versión Sugerida</p>
                          </div>
                          <p className="text-blue-900 leading-relaxed font-medium italic">"{evaluation.improved}"</p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setShowEvaluationModal(false);
                        fetchNewWord();
                      }}
                      className="w-full mt-10 bg-black text-white rounded-2xl py-4 text-sm font-bold uppercase tracking-widest hover:bg-zinc-800 transition-all shadow-xl shadow-black/10"
                    >
                      Continuar Practicando
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 text-center text-zinc-400 text-xs pointer-events-none">
        <div className="bg-white/80 backdrop-blur-md inline-block px-4 py-2 rounded-full border border-black/5">
          Impulsado por OpenAI GPT-4o
        </div>
      </footer>
    </div>
  );
}
