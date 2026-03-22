import React, { useState, useEffect, useCallback, useRef } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Link } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import "@/App.css";

// Shadcn components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

// Lucide icons
import {
  Building2, Users, Briefcase, TrendingUp, Search, Plus, Mic, MicOff, LogOut,
  LayoutDashboard, Network, Settings, ChevronRight, Calendar, Mail, Phone,
  FileText, Sparkles, Link2, MoreVertical, Edit, Trash2, Eye, X, Send,
  Rocket, DollarSign, UserCheck, Clock, ArrowUpRight, Globe
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance with credentials
const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

// ============== AUTH CONTEXT ==============
const AuthContext = React.createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    // CRITICAL: If returning from OAuth callback, skip the /me check
    // AuthCallback will exchange the session_id and establish the session first
    if (window.location.hash?.includes('session_id=')) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => React.useContext(AuthContext);

// ============== AUTH CALLBACK ==============
const AuthCallback = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processAuth = async () => {
      const hash = window.location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (!sessionIdMatch) {
        navigate('/login');
        return;
      }

      const sessionId = sessionIdMatch[1];
      
      try {
        const response = await api.post('/auth/session', { session_id: sessionId });
        setUser(response.data);
        toast.success('Welcome to Nexus Fund CRM!');
        navigate('/dashboard', { replace: true, state: { user: response.data } });
      } catch (error) {
        console.error('Auth error:', error);
        toast.error('Authentication failed');
        navigate('/login');
      }
    };

    processAuth();
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400">Authenticating...</p>
      </div>
    </div>
  );
};

// ============== PROTECTED ROUTE ==============
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user && !location.state?.user) {
      navigate('/login');
    }
  }, [loading, user, navigate, location.state]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user && !location.state?.user) return null;

  return children;
};

// ============== LANDING PAGE ==============
const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleLogin = (provider) => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 noise-overlay">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-20">
          {/* Nav */}
          <nav className="flex justify-between items-center mb-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-indigo-500 flex items-center justify-center">
                <Network className="w-6 h-6 text-slate-950" />
              </div>
              <span className="text-xl font-bold text-white font-['Outfit']">Nexus Fund</span>
            </div>
            <Button 
              onClick={() => handleLogin('google')}
              data-testid="header-login-btn"
              className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold rounded-full px-6"
            >
              Sign In
            </Button>
          </nav>

          {/* Hero Content */}
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 font-['Outfit'] tracking-tight leading-tight">
                Your Startup Ecosystem,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-indigo-400">
                  Connected
                </span>
              </h1>
              <p className="text-lg text-slate-400 mb-8 leading-relaxed">
                The intelligent CRM for government-backed startup funds. Capture updates via voice or text, 
                discover patterns across your portfolio, and build meaningful connections.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  onClick={() => handleLogin('google')}
                  data-testid="get-started-btn"
                  className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold rounded-full px-8 py-6 text-lg shadow-[0_0_30px_rgba(20,184,166,0.4)]"
                >
                  Get Started
                  <ArrowUpRight className="ml-2 w-5 h-5" />
                </Button>
              </div>

              {/* Features */}
              <div className="grid grid-cols-2 gap-6 mt-12">
                {[
                  { icon: Mic, label: 'Voice Updates' },
                  { icon: Sparkles, label: 'AI Insights' },
                  { icon: Network, label: 'Network Mapping' },
                  { icon: Globe, label: 'Companies Office NZ' }
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3 text-slate-400">
                    <div className="w-10 h-10 rounded-lg bg-slate-800/50 flex items-center justify-center">
                      <feature.icon className="w-5 h-5 text-teal-400" />
                    </div>
                    <span className="text-sm">{feature.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative hidden lg:block"
            >
              <div className="relative rounded-2xl overflow-hidden glass border border-slate-700/50">
                <img 
                  src="https://images.unsplash.com/photo-1758873269317-51888e824b28?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwxfHxkaXZlcnNlJTIwc3RhcnR1cCUyMHRlYW0lMjBtZWV0aW5nJTIwbW9kZXJuJTIwb2ZmaWNlfGVufDB8fHx8MTc3NDE3MDQ1N3ww&ixlib=rb-4.1.0&q=85"
                  alt="Team collaboration"
                  className="w-full h-[400px] object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============== LOGIN PAGE ==============
const LoginPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="bg-slate-900/50 border-slate-800 backdrop-blur-xl">
          <CardHeader className="text-center pb-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-500 flex items-center justify-center mx-auto mb-4">
              <Network className="w-8 h-8 text-slate-950" />
            </div>
            <CardTitle className="text-2xl font-bold text-white font-['Outfit']">Welcome Back</CardTitle>
            <CardDescription className="text-slate-400">Sign in to Nexus Fund CRM</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <Button 
              onClick={handleLogin}
              data-testid="google-login-btn"
              className="w-full bg-white hover:bg-slate-100 text-slate-900 font-medium py-6"
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </Button>
            
            <p className="text-center text-sm text-slate-500">
              Microsoft SSO coming soon
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

// ============== SIDEBAR ==============
const Sidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Rocket, label: 'Startups', path: '/startups' },
    { icon: DollarSign, label: 'Funds', path: '/funds' },
    { icon: Users, label: 'People', path: '/people' },
    { icon: Network, label: 'Network', path: '/network' },
  ];

  return (
    <div className="w-64 h-screen bg-slate-900/50 border-r border-slate-800 flex flex-col fixed left-0 top-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-800">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-indigo-500 flex items-center justify-center">
            <Network className="w-6 h-6 text-slate-950" />
          </div>
          <span className="text-lg font-bold text-white font-['Outfit']">Nexus Fund</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive 
                  ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-slate-800">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-slate-800/50 transition-colors">
              <Avatar className="w-10 h-10 border border-slate-700">
                <AvatarImage src={user?.picture} />
                <AvatarFallback className="bg-slate-800 text-white">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'User'}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email || ''}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-slate-900 border-slate-800">
            <DropdownMenuItem className="text-slate-400">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-800" />
            <DropdownMenuItem 
              onClick={logout}
              data-testid="logout-btn"
              className="text-red-400"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

// ============== LAYOUT ==============
const Layout = ({ children }) => {
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950">
      <Sidebar />
      <main className="ml-64 min-h-screen">
        {children}
      </main>
      
      {/* Voice Orb */}
      <button
        onClick={() => setShowVoiceModal(true)}
        data-testid="voice-orb"
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-tr from-teal-500 to-indigo-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(20,184,166,0.5)] cursor-pointer hover:scale-110 transition-transform z-50 animate-pulse-slow"
      >
        <Mic className="w-7 h-7 text-slate-950" />
      </button>

      <VoiceUpdateModal open={showVoiceModal} onClose={() => setShowVoiceModal(false)} />
    </div>
  );
};

// ============== VOICE UPDATE MODAL ==============
const VoiceUpdateModal = ({ open, onClose }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [selectedEntity, setSelectedEntity] = useState('');
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updateType, setUpdateType] = useState('voice_note');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    if (open) {
      fetchEntities();
    }
  }, [open]);

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {
      console.error('Failed to fetch entities:', error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast.error('Could not access microphone');
      console.error('Recording error:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (blob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', blob, 'recording.webm');
      
      const response = await api.post('/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setTranscription(response.data.transcription);
      toast.success('Transcription complete!');
    } catch (error) {
      toast.error('Transcription failed');
      console.error('Transcription error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedEntity || !transcription.trim()) {
      toast.error('Please select an entity and add content');
      return;
    }

    setLoading(true);
    try {
      await api.post('/updates', {
        entity_id: selectedEntity,
        update_type: updateType,
        content: transcription
      });
      
      toast.success('Update saved with AI summary!');
      setTranscription('');
      setSelectedEntity('');
      onClose();
    } catch (error) {
      toast.error('Failed to save update');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Quick Update</DialogTitle>
          <DialogDescription className="text-slate-400">
            Record a voice note or type an update
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Entity</label>
            <Select value={selectedEntity} onValueChange={setSelectedEntity}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                <SelectValue placeholder="Select entity" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                {entities.map((entity) => (
                  <SelectItem key={entity.entity_id} value={entity.entity_id} className="text-white">
                    {entity.name} ({entity.entity_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Update Type</label>
            <Select value={updateType} onValueChange={setUpdateType}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="voice_note" className="text-white">Voice Note</SelectItem>
                <SelectItem value="call" className="text-white">Call Summary</SelectItem>
                <SelectItem value="meeting" className="text-white">Meeting Notes</SelectItem>
                <SelectItem value="email" className="text-white">Email</SelectItem>
                <SelectItem value="shareholder_comm" className="text-white">Shareholder Communication</SelectItem>
                <SelectItem value="manual" className="text-white">Manual Update</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Recording button */}
          <div className="flex justify-center py-4">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={loading}
              data-testid="record-btn"
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                isRecording 
                  ? 'bg-red-500 animate-recording' 
                  : 'bg-gradient-to-tr from-teal-500 to-indigo-500 hover:scale-105'
              }`}
            >
              {isRecording ? (
                <MicOff className="w-8 h-8 text-white" />
              ) : (
                <Mic className="w-8 h-8 text-slate-950" />
              )}
            </button>
          </div>
          <p className="text-center text-sm text-slate-500">
            {isRecording ? 'Recording... Click to stop' : 'Click to start recording'}
          </p>

          {loading && (
            <div className="flex justify-center py-4">
              <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Content</label>
            <Textarea
              value={transcription}
              onChange={(e) => setTranscription(e.target.value)}
              placeholder="Transcription will appear here, or type manually..."
              className="min-h-[120px] bg-slate-950/50 border-slate-700 text-white placeholder:text-slate-600"
              data-testid="update-content"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !transcription.trim() || !selectedEntity}
            data-testid="submit-update-btn"
            className="bg-teal-500 hover:bg-teal-400 text-slate-950"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Save with AI Summary
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== DASHBOARD ==============
const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, suggestionsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/ai/network-suggestions')
      ]);
      setStats(statsRes.data);
      setSuggestions(suggestionsRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 bg-slate-800" />)}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Startups', value: stats?.total_startups || 0, icon: Rocket, color: 'text-teal-400' },
    { label: 'Funds', value: stats?.total_funds || 0, icon: DollarSign, color: 'text-indigo-400' },
    { label: 'People', value: stats?.total_people || 0, icon: Users, color: 'text-amber-400' },
    { label: 'Connections', value: stats?.total_connections || 0, icon: Link2, color: 'text-emerald-400' },
  ];

  return (
    <div className="p-8" data-testid="dashboard-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white font-['Outfit'] mb-2">
          Welcome back, {user?.name?.split(' ')[0] || 'there'}
        </h1>
        <p className="text-slate-400">Here's what's happening in your portfolio</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="bg-slate-900/50 border-slate-800 hover:border-teal-500/30 transition-all">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center ${stat.color}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <span className="text-3xl font-bold text-white">{stat.value}</span>
                </div>
                <p className="text-slate-400 text-sm">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card className="lg:col-span-2 bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-400" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              {stats?.recent_activity?.length > 0 ? (
                <div className="space-y-4">
                  {stats.recent_activity.map((update, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-lg bg-slate-800/30">
                      <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-slate-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-white mb-1">
                          {update.summary || update.content?.substring(0, 100)}...
                        </p>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs bg-slate-700">
                            {update.update_type}
                          </Badge>
                          <span className="text-xs text-slate-500">
                            {new Date(update.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No recent activity</p>
                  <p className="text-sm mt-2">Start by adding some entities and updates</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Network Suggestions */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Suggested Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              {suggestions.length > 0 ? (
                <div className="space-y-4">
                  {suggestions.map((suggestion, i) => (
                    <div key={i} className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-medium text-white">{suggestion.from_entity?.name}</span>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                        <span className="text-sm font-medium text-white">{suggestion.to_entity?.name}</span>
                      </div>
                      <p className="text-xs text-slate-400 mb-2">{suggestion.reason}</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-700/50 rounded-full h-1">
                          <div 
                            className="h-full bg-teal-500 rounded-full"
                            style={{ width: `${suggestion.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">{Math.round(suggestion.confidence * 100)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <Network className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No suggestions yet</p>
                  <p className="text-sm mt-2">Add more entities to get AI-powered connection suggestions</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ============== ENTITY LIST PAGE ==============
const EntityListPage = ({ entityType, title, icon: Icon }) => {
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEntities();
  }, [entityType]);

  const fetchEntities = async () => {
    try {
      const typeFilter = entityType === 'people' 
        ? 'investor,expert,director,adviser,stakeholder,individual'
        : entityType;
      const response = await api.get(`/entities?entity_type=${typeFilter}`);
      setEntities(response.data);
    } catch (error) {
      toast.error('Failed to load entities');
    } finally {
      setLoading(false);
    }
  };

  const filteredEntities = entities.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const entityTypeOptions = entityType === 'people' 
    ? ['investor', 'expert', 'director', 'adviser', 'stakeholder', 'individual']
    : [entityType];

  return (
    <div className="p-8" data-testid={`${entityType}-page`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Icon className="w-8 h-8 text-teal-400" />
            {title}
          </h1>
          <p className="text-slate-400 mt-1">{entities.length} total</p>
        </div>
        <Button 
          onClick={() => setShowCreateModal(true)}
          data-testid="create-entity-btn"
          className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search..."
          data-testid="entity-search"
          className="pl-12 bg-slate-900/50 border-slate-700 text-white placeholder:text-slate-500"
        />
      </div>

      {/* Entity Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-48 bg-slate-800" />)}
        </div>
      ) : filteredEntities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEntities.map((entity, i) => (
            <motion.div
              key={entity.entity_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card 
                className="bg-slate-900/50 border-slate-800 hover:border-teal-500/30 transition-all cursor-pointer group"
                onClick={() => navigate(`/${entityType}/${entity.entity_id}`)}
                data-testid={`entity-card-${entity.entity_id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-teal-400" />
                    </div>
                    <Badge variant="secondary" className="bg-slate-700 text-slate-300">
                      {entity.entity_type}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-teal-400 transition-colors">
                    {entity.name}
                  </h3>
                  <p className="text-sm text-slate-400 line-clamp-2 mb-4">
                    {entity.description || 'No description'}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {entity.tags?.slice(0, 3).map((tag, i) => (
                      <Badge key={i} variant="outline" className="text-xs border-slate-600 text-slate-400">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-500">
          <Icon className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">No {title.toLowerCase()} found</p>
          <p className="text-sm mt-2">Click "Add New" to create one</p>
        </div>
      )}

      <CreateEntityModal 
        open={showCreateModal} 
        onClose={() => setShowCreateModal(false)}
        entityTypes={entityTypeOptions}
        onCreated={fetchEntities}
      />
    </div>
  );
};

// ============== CREATE ENTITY MODAL ==============
const CreateEntityModal = ({ open, onClose, entityTypes, onCreated }) => {
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState(entityTypes[0]);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      await api.post('/entities', {
        name,
        entity_type: entityType,
        description,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean)
      });
      toast.success('Entity created!');
      setName('');
      setDescription('');
      setTags('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create entity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Create New Entity</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name"
              data-testid="entity-name-input"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          {entityTypes.length > 1 && (
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Type</label>
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {entityTypes.map(type => (
                    <SelectItem key={type} value={type} className="text-white capitalize">
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Tags (comma separated)</label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. fintech, seed-stage, auckland"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} className="text-slate-400">
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={loading || !name.trim()}
              data-testid="create-entity-submit"
              className="bg-teal-500 hover:bg-teal-400 text-slate-950"
            >
              {loading ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// ============== ENTITY DETAIL PAGE ==============
const EntityDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [entity, setEntity] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEntityData();
  }, [id]);

  const fetchEntityData = async () => {
    try {
      const [entityRes, updatesRes, connectionsRes] = await Promise.all([
        api.get(`/entities/${id}`),
        api.get(`/updates?entity_id=${id}`),
        api.get(`/connections?entity_id=${id}`)
      ]);
      setEntity(entityRes.data);
      setUpdates(updatesRes.data);
      setConnections(connectionsRes.data);
    } catch (error) {
      toast.error('Failed to load entity');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this entity?')) return;
    
    try {
      await api.delete(`/entities/${id}`);
      toast.success('Entity deleted');
      navigate(-1);
    } catch (error) {
      toast.error('Failed to delete entity');
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <Skeleton className="h-48 w-full bg-slate-800 mb-6" />
        <Skeleton className="h-96 w-full bg-slate-800" />
      </div>
    );
  }

  if (!entity) return null;

  return (
    <div className="p-8" data-testid="entity-detail-page">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="secondary" className="bg-slate-700 text-slate-300 capitalize">
              {entity.entity_type}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold text-white font-['Outfit']">{entity.name}</h1>
          <p className="text-slate-400 mt-2 max-w-2xl">{entity.description}</p>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="text-slate-400">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-slate-900 border-slate-800">
            <DropdownMenuItem className="text-slate-300">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-800" />
            <DropdownMenuItem onClick={handleDelete} className="text-red-400">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tags */}
      {entity.tags?.length > 0 && (
        <div className="flex items-center gap-2 mb-8">
          {entity.tags.map((tag, i) => (
            <Badge key={i} variant="outline" className="border-slate-600 text-slate-400">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <Tabs defaultValue="updates" className="space-y-6">
        <TabsList className="bg-slate-900/50 border border-slate-800">
          <TabsTrigger value="updates" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
            Updates ({updates.length})
          </TabsTrigger>
          <TabsTrigger value="connections" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
            Connections ({connections.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="updates">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-6">
              {updates.length > 0 ? (
                <div className="space-y-4">
                  {updates.map((update, i) => (
                    <div key={update.update_id} className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="bg-slate-700 capitalize">
                          {update.update_type.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {new Date(update.created_at).toLocaleString()}
                        </span>
                      </div>
                      {update.summary && (
                        <div className="mb-3 p-3 rounded-lg bg-teal-500/10 border border-teal-500/20">
                          <p className="text-sm text-teal-300 flex items-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            AI Summary
                          </p>
                          <p className="text-sm text-slate-300 mt-1">{update.summary}</p>
                        </div>
                      )}
                      <p className="text-sm text-slate-400">{update.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No updates yet</p>
                  <p className="text-sm mt-2">Use the voice orb to add an update</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connections">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-6">
              {connections.length > 0 ? (
                <div className="space-y-4">
                  {connections.map((conn, i) => (
                    <div key={conn.connection_id} className="flex items-center gap-4 p-4 rounded-lg bg-slate-800/30">
                      <Link2 className="w-5 h-5 text-teal-400" />
                      <div className="flex-1">
                        <p className="text-sm text-white">{conn.relationship_type}</p>
                        {conn.notes && <p className="text-xs text-slate-500">{conn.notes}</p>}
                      </div>
                      <Badge variant="outline" className="border-slate-600">
                        Strength: {conn.strength}/5
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <Link2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No connections yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Need to import useParams
import { useParams } from "react-router-dom";

// ============== NETWORK PAGE ==============
const NetworkPage = () => {
  const [entities, setEntities] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEntity, setSelectedEntity] = useState(null);

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const fetchNetworkData = async () => {
    try {
      const [entitiesRes, connectionsRes] = await Promise.all([
        api.get('/entities'),
        api.get('/connections')
      ]);
      setEntities(entitiesRes.data);
      setConnections(connectionsRes.data);
    } catch (error) {
      toast.error('Failed to load network data');
    } finally {
      setLoading(false);
    }
  };

  // Simple network visualization
  const getEntityConnections = (entityId) => {
    return connections.filter(c => 
      c.from_entity_id === entityId || c.to_entity_id === entityId
    );
  };

  const getConnectedEntities = (entityId) => {
    const entityConnections = getEntityConnections(entityId);
    const connectedIds = new Set();
    entityConnections.forEach(c => {
      connectedIds.add(c.from_entity_id);
      connectedIds.add(c.to_entity_id);
    });
    connectedIds.delete(entityId);
    return entities.filter(e => connectedIds.has(e.entity_id));
  };

  return (
    <div className="p-8" data-testid="network-page">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
          <Network className="w-8 h-8 text-teal-400" />
          Network Map
        </h1>
        <p className="text-slate-400 mt-1">Visualize connections across your portfolio</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Entity List */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-lg">Entities</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px]">
              <div className="space-y-2">
                {entities.map(entity => (
                  <button
                    key={entity.entity_id}
                    onClick={() => setSelectedEntity(entity)}
                    className={`w-full text-left p-3 rounded-lg transition-all ${
                      selectedEntity?.entity_id === entity.entity_id
                        ? 'bg-teal-500/20 border border-teal-500/30'
                        : 'bg-slate-800/30 hover:bg-slate-800/50'
                    }`}
                  >
                    <p className="text-sm font-medium text-white">{entity.name}</p>
                    <p className="text-xs text-slate-500 capitalize">{entity.entity_type}</p>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Connection View */}
        <Card className="lg:col-span-2 bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-lg">
              {selectedEntity ? `${selectedEntity.name}'s Connections` : 'Select an Entity'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedEntity ? (
              <div className="space-y-4">
                {/* Central node */}
                <div className="flex justify-center mb-8">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-500 flex items-center justify-center">
                    <span className="text-2xl font-bold text-slate-950">
                      {selectedEntity.name.charAt(0)}
                    </span>
                  </div>
                </div>

                {/* Connected entities */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {getConnectedEntities(selectedEntity.entity_id).map(entity => (
                    <Card 
                      key={entity.entity_id}
                      className="bg-slate-800/50 border-slate-700 cursor-pointer hover:border-teal-500/30"
                      onClick={() => setSelectedEntity(entity)}
                    >
                      <CardContent className="p-4 text-center">
                        <div className="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center mx-auto mb-2">
                          <span className="text-lg font-semibold text-white">
                            {entity.name.charAt(0)}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-white truncate">{entity.name}</p>
                        <p className="text-xs text-slate-500 capitalize">{entity.entity_type}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {getConnectedEntities(selectedEntity.entity_id).length === 0 && (
                  <div className="text-center py-12 text-slate-500">
                    <Link2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No connections found</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 text-slate-500">
                <Network className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>Select an entity to view its connections</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ============== APP ROUTER ==============
const AppRouter = () => {
  const location = useLocation();
  
  // Check URL fragment for session_id - must be synchronous during render
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout><Dashboard /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/startups" element={
        <ProtectedRoute>
          <Layout><EntityListPage entityType="startup" title="Startups" icon={Rocket} /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/startups/:id" element={
        <ProtectedRoute>
          <Layout><EntityDetailPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/funds" element={
        <ProtectedRoute>
          <Layout><EntityListPage entityType="fund" title="Funds" icon={DollarSign} /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/funds/:id" element={
        <ProtectedRoute>
          <Layout><EntityDetailPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/people" element={
        <ProtectedRoute>
          <Layout><EntityListPage entityType="people" title="People" icon={Users} /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/people/:id" element={
        <ProtectedRoute>
          <Layout><EntityDetailPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/network" element={
        <ProtectedRoute>
          <Layout><NetworkPage /></Layout>
        </ProtectedRoute>
      } />
    </Routes>
  );
};

// ============== MAIN APP ==============
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
        <Toaster 
          position="top-right" 
          toastOptions={{
            style: { background: '#0F172A', color: '#F8FAFC', border: '1px solid #1E293B' }
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
