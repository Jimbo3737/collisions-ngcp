import React, { useState, useEffect, useCallback, useRef } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Link } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import "@/App.css";

// DnD Kit for drag and drop
import { DndContext, rectIntersection, KeyboardSensor, PointerSensor, useSensor, useSensors, DragOverlay, useDroppable } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Recharts for analytics
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';

// Shadcn components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";

// Lucide icons
import {
  Building2, Users, Briefcase, TrendingUp, Search, Plus, Mic, MicOff, LogOut,
  LayoutDashboard, Network, Settings, ChevronRight, Calendar, Mail, Phone,
  FileText, Sparkles, Link2, MoreVertical, Edit, Trash2, Eye, X, Send,
  Rocket, DollarSign, UserCheck, Clock, ArrowUpRight, Globe, Tag, Filter,
  SortAsc, SortDesc, CheckSquare, Square, Palette, ChevronDown, ArrowRight,
  Lightbulb, Bell, AlertTriangle, Star, Zap, RefreshCw, Target, CheckCircle2,
  MessageCircle, Video, StopCircle, Play, Pause, Save, Upload, Loader2,
  Kanban, BarChart3, PieChart as PieChartIcon, GripVertical, MoveRight, XCircle,
  History, Download, User, Activity, Shield, Wallet, TrendingDown, Building
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Pipeline stages for deals workflow
const PIPELINE_STAGES = [
  { id: 'watchlist', label: 'Watchlist', color: '#64748B', description: 'Pre-screening' },
  { id: 'screening', label: 'Screening', color: '#8B5CF6', description: 'Currently reviewing' },
  { id: 'ready_for_screening', label: 'Ready for Screening', color: '#6366F1', description: 'Prepared for committee' },
  { id: 'in_dd', label: 'In DD', color: '#3B82F6', description: 'Due Diligence' },
  { id: 'ready_for_ic', label: 'Ready for IC', color: '#14B8A6', description: 'Investment Committee ready' },
  { id: 'ic_approved', label: 'IC Approved', color: '#10B981', description: 'Approved for investment' },
  { id: 'in_completion', label: 'In Completion', color: '#F59E0B', description: 'Completing deal' },
  { id: 'post_completion', label: 'Post Completion', color: '#22C55E', description: 'Active portfolio' },
  { id: 'lost', label: 'Lost', color: '#EF4444', description: 'Declined/Lost' }
];

// Chart colors
const CHART_COLORS = ['#14B8A6', '#6366F1', '#F59E0B', '#F43F5E', '#10B981', '#3B82F6', '#8B5CF6', '#F97316', '#64748B'];

// Create axios instance with credentials
const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

// Tag color presets
const TAG_COLORS = [
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Indigo', value: '#6366F1' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Orange', value: '#F97316' },
];

// Tag categories
const TAG_CATEGORIES = [
  { value: 'stage', label: 'Stage' },
  { value: 'sector', label: 'Sector' },
  { value: 'location', label: 'Location' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'role', label: 'Role' },
  { value: 'expertise', label: 'Expertise' },
  { value: 'relationship', label: 'Relationship' },
  { value: 'general', label: 'General' },
];

// Role options for people
const ROLE_OPTIONS = [
  'founder', 'co-founder', 'ceo', 'cto', 'cfo', 'director', 'board-member',
  'investor', 'angel', 'adviser', 'mentor', 'expert', 'consultant',
  'govt-stakeholder', 'lp', 'gp', 'partner'
];

// Tier options
const TIER_OPTIONS = [
  { value: 1, label: 'Tier 1 - Critical', color: '#F43F5E' },
  { value: 2, label: 'Tier 2 - High', color: '#F97316' },
  { value: 3, label: 'Tier 3 - Medium', color: '#F59E0B' },
  { value: 4, label: 'Tier 4 - Low', color: '#14B8A6' },
  { value: 5, label: 'Tier 5 - Minimal', color: '#64748B' },
];

// Status options
const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'pipeline', label: 'Pipeline' },
  { value: 'idea', label: 'Idea' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'archived', label: 'Archived' },
];

// Reminder types
const REMINDER_TYPES = [
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'check_in', label: 'Check In' },
  { value: 'review', label: 'Review' },
];

// Reminder priorities
const REMINDER_PRIORITIES = [
  { value: 'urgent', label: 'Urgent', color: '#F43F5E' },
  { value: 'high', label: 'High', color: '#F97316' },
  { value: 'medium', label: 'Medium', color: '#F59E0B' },
  { value: 'low', label: 'Low', color: '#14B8A6' },
];

// ============== AUTH CONTEXT ==============
const AuthContext = React.createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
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
    } catch (e) {}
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
        toast.success('Welcome to Collisions by NZGCP!');
        navigate('/dashboard', { replace: true, state: { user: response.data } });
      } catch (error) {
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

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#0A1628] noise-overlay">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          {/* NZGCP-style triangle decorations */}
          <div className="absolute top-20 left-10 w-0 h-0 border-l-[60px] border-l-transparent border-b-[100px] border-b-emerald-500/20 border-r-[60px] border-r-transparent" />
          <div className="absolute bottom-40 right-20 w-0 h-0 border-l-[80px] border-l-transparent border-b-[140px] border-b-[#00A651]/10 border-r-[80px] border-r-transparent rotate-180" />
          <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-[#00A651]/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-20">
          <nav className="flex justify-between items-center mb-20">
            <div className="flex items-center gap-3">
              {/* NZGCP-style triangle logo */}
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 w-0 h-0 border-l-[24px] border-l-transparent border-b-[42px] border-b-[#00A651] border-r-[24px] border-r-transparent" />
              </div>
              <div>
                <span className="text-xl font-bold text-white font-['Outfit'] tracking-wide">Collisions</span>
                <span className="block text-[10px] text-emerald-400/80 tracking-widest">BY NZGCP</span>
              </div>
            </div>
            <Button 
              onClick={handleLogin}
              data-testid="header-login-btn"
              className="bg-[#00A651] hover:bg-emerald-500 text-white font-semibold rounded-full px-6"
            >
              Sign In
            </Button>
          </nav>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <p className="text-emerald-400 font-medium mb-4 tracking-wide">NZGCP Portfolio Intelligence</p>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 font-['Outfit'] tracking-tight leading-tight">
                Achieving Greatness Through{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00A651] to-emerald-400">
                  Collaboration
                </span>
              </h1>
              <p className="text-lg text-slate-300 mb-8 leading-relaxed">
                The intelligent CRM for NZGCP. Track portfolio companies, discover patterns, 
                and build meaningful connections across New Zealand's startup ecosystem.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  onClick={handleLogin}
                  data-testid="get-started-btn"
                  className="bg-[#00A651] hover:bg-emerald-500 text-white font-semibold rounded-full px-8 py-6 text-lg shadow-[0_0_30px_rgba(0,166,81,0.3)]"
                >
                  Get Started
                  <ArrowUpRight className="ml-2 w-5 h-5" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-6 mt-12">
                {[
                  { icon: Mic, label: 'Voice Updates' },
                  { icon: Sparkles, label: 'AI Insights' },
                  { icon: Network, label: 'Network Mapping' },
                  { icon: Briefcase, label: 'Deal Pipeline' }
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3 text-slate-300">
                    <div className="w-10 h-10 rounded-lg bg-[#00A651]/10 border border-[#00A651]/20 flex items-center justify-center">
                      <feature.icon className="w-5 h-5 text-[#00A651]" />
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
              <div className="relative rounded-2xl overflow-hidden border border-emerald-500/20 bg-slate-900/50">
                <img 
                  src="https://images.unsplash.com/photo-1758873269317-51888e824b28?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwxfHxkaXZlcnNlJTIwc3RhcnR1cCUyMHRlYW0lMjBtZWV0aW5nJTIwbW9kZXJuJTIwb2ZmaWNlfGVufDB8fHx8MTc3NDE3MDQ1N3ww&ixlib=rb-4.1.0&q=85"
                  alt="Team collaboration"
                  className="w-full h-[400px] object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-transparent to-transparent" />
                
                {/* NZGCP values overlay */}
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="flex gap-4">
                    <Badge className="bg-[#00A651]/20 text-[#00A651] border-[#00A651]/30">We are curious</Badge>
                    <Badge className="bg-[#00A651]/20 text-[#00A651] border-[#00A651]/30">We uplift</Badge>
                    <Badge className="bg-[#00A651]/20 text-[#00A651] border-[#00A651]/30">We move the needle</Badge>
                  </div>
                </div>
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
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#0A1628] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Triangle decorations */}
      <div className="absolute top-20 left-10 w-0 h-0 border-l-[40px] border-l-transparent border-b-[70px] border-b-emerald-500/10 border-r-[40px] border-r-transparent" />
      <div className="absolute bottom-20 right-10 w-0 h-0 border-l-[50px] border-l-transparent border-b-[85px] border-b-[#00A651]/10 border-r-[50px] border-r-transparent rotate-180" />
      
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <Card className="bg-slate-900/50 border-emerald-500/20 backdrop-blur-xl">
          <CardHeader className="text-center pb-2">
            <div className="relative w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <div className="w-0 h-0 border-l-[32px] border-l-transparent border-b-[56px] border-b-[#00A651] border-r-[32px] border-r-transparent" />
            </div>
            <CardTitle className="text-2xl font-bold text-white font-['Outfit']">Collisions</CardTitle>
            <CardDescription className="text-slate-400">Sign in to NZGCP Portfolio CRM</CardDescription>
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
            <p className="text-center text-sm text-slate-500">Microsoft SSO coming soon</p>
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
  const [showTagManager, setShowTagManager] = useState(false);
  const [showReminders, setShowReminders] = useState(false);
  const [showDigestSettings, setShowDigestSettings] = useState(false);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Rocket, label: 'Startups', path: '/startups' },
    { icon: DollarSign, label: 'Funds', path: '/funds' },
    { icon: Briefcase, label: 'Deals', path: '/deals' },
    { icon: Kanban, label: 'Deal Pipeline', path: '/deals/pipeline' },
    { icon: TrendingUp, label: 'Market Deals', path: '/market-deals' },
    { icon: BarChart3, label: 'Benchmarking', path: '/benchmarking' },
    { icon: Lightbulb, label: 'Projects', path: '/projects' },
    { icon: Users, label: 'People', path: '/people' },
    { icon: Network, label: 'Network', path: '/network' },
    { icon: Zap, label: 'AI Insights', path: '/insights' },
    { icon: History, label: 'Audit Log', path: '/audit-log' },
  ];

  return (
    <>
      <div className="w-64 h-screen bg-[#0A1628]/90 border-r border-emerald-500/10 flex flex-col fixed left-0 top-0">
        <div className="p-6 border-b border-emerald-500/10">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex items-center justify-center">
              <div className="w-0 h-0 border-l-[20px] border-l-transparent border-b-[35px] border-b-[#00A651] border-r-[20px] border-r-transparent" />
            </div>
            <div>
              <span className="text-lg font-bold text-white font-['Outfit']">Collisions</span>
              <span className="block text-[9px] text-emerald-400/60 tracking-widest">BY NZGCP</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive 
                    ? 'bg-[#00A651]/10 text-[#00A651] border border-[#00A651]/20' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
          
          <Separator className="my-4 bg-slate-800" />
          
          <Link
            to="/meetings"
            data-testid="nav-meetings"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              location.pathname.startsWith('/meetings')
                ? 'bg-[#00A651]/10 text-[#00A651] border border-[#00A651]/20' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Video className="w-5 h-5" />
            <span className="font-medium">Meetings</span>
          </Link>
          
          <button
            onClick={() => setShowReminders(true)}
            data-testid="reminders-btn"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 w-full transition-all"
          >
            <Bell className="w-5 h-5" />
            <span className="font-medium">Reminders</span>
          </button>
          
          <button
            onClick={() => setShowTagManager(true)}
            data-testid="manage-tags-btn"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 w-full transition-all"
          >
            <Tag className="w-5 h-5" />
            <span className="font-medium">Manage Tags</span>
          </button>
        </nav>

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
              <DropdownMenuItem onClick={() => setShowDigestSettings(true)} className="text-slate-400">
                <Mail className="w-4 h-4 mr-2" />
                Weekly Digest
              </DropdownMenuItem>
              <DropdownMenuItem className="text-slate-400">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-slate-800" />
              <DropdownMenuItem onClick={logout} data-testid="logout-btn" className="text-red-400">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      <TagManagerModal open={showTagManager} onClose={() => setShowTagManager(false)} />
      <RemindersModal open={showReminders} onClose={() => setShowReminders(false)} />
      <DigestSettingsModal open={showDigestSettings} onClose={() => setShowDigestSettings(false)} />
    </>
  );
};

// ============== DIGEST SETTINGS MODAL ==============
const DigestSettingsModal = ({ open, onClose }) => {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open && user?.email) {
      setEmail(user.email);
    }
  }, [open, user]);

  const handleSubscribe = async () => {
    if (!email) return;
    setLoading(true);
    try {
      await api.post('/digest/subscribe', { email });
      toast.success('Subscribed to weekly digest!');
      setIsSubscribed(true);
    } catch (error) {
      toast.error('Failed to subscribe');
    } finally {
      setLoading(false);
    }
  };

  const handleUnsubscribe = async () => {
    setLoading(true);
    try {
      await api.delete('/digest/unsubscribe');
      toast.success('Unsubscribed from digest');
      setIsSubscribed(false);
    } catch (error) {
      toast.error('Failed to unsubscribe');
    } finally {
      setLoading(false);
    }
  };

  const handleSendNow = async () => {
    setSending(true);
    try {
      await api.post('/digest/send-now');
      toast.success('Digest sent to your email!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send digest');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit'] flex items-center gap-2">
            <Mail className="w-5 h-5 text-teal-400" />
            Weekly Digest
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Get a weekly email summary of portfolio activity, reminders, and AI insights
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Email Address</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <div className="flex gap-2">
            {!isSubscribed ? (
              <Button 
                onClick={handleSubscribe}
                disabled={loading || !email}
                className="flex-1 bg-teal-500 hover:bg-teal-400 text-slate-950"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Bell className="w-4 h-4 mr-2" />}
                Subscribe
              </Button>
            ) : (
              <Button 
                onClick={handleUnsubscribe}
                disabled={loading}
                variant="outline"
                className="flex-1 border-slate-700 text-slate-300"
              >
                Unsubscribe
              </Button>
            )}
          </div>

          <Separator className="bg-slate-800" />

          <div>
            <p className="text-sm text-slate-400 mb-2">Send a digest now to preview what you'll receive</p>
            <Button 
              onClick={handleSendNow}
              disabled={sending || !isSubscribed}
              variant="outline"
              className="w-full border-slate-700 text-slate-300"
            >
              {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              Send Digest Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ============== TAG MANAGER MODAL ==============
const TagManagerModal = ({ open, onClose }) => {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#14B8A6');
  const [newTagCategory, setNewTagCategory] = useState('general');
  const [editingTag, setEditingTag] = useState(null);

  useEffect(() => {
    if (open) fetchTags();
  }, [open]);

  const fetchTags = async () => {
    try {
      const response = await api.get('/tags');
      setTags(response.data);
    } catch (error) {
      toast.error('Failed to load tags');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    
    try {
      await api.post('/tags', {
        name: newTagName,
        color: newTagColor,
        category: newTagCategory
      });
      toast.success('Tag created!');
      setNewTagName('');
      setShowCreate(false);
      fetchTags();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create tag');
    }
  };

  const handleUpdateTag = async () => {
    if (!editingTag) return;
    
    try {
      await api.patch(`/tags/${editingTag.tag_id}`, {
        name: editingTag.name,
        color: editingTag.color,
        category: editingTag.category
      });
      toast.success('Tag updated!');
      setEditingTag(null);
      fetchTags();
    } catch (error) {
      toast.error('Failed to update tag');
    }
  };

  const handleDeleteTag = async (tagId) => {
    if (!window.confirm('Delete this tag? It will be removed from all entities.')) return;
    
    try {
      await api.delete(`/tags/${tagId}`);
      toast.success('Tag deleted');
      fetchTags();
    } catch (error) {
      toast.error('Failed to delete tag');
    }
  };

  const groupedTags = tags.reduce((acc, tag) => {
    const category = tag.category || 'general';
    if (!acc[category]) acc[category] = [];
    acc[category].push(tag);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit'] flex items-center gap-2">
            <Tag className="w-5 h-5 text-teal-400" />
            Manage Tags
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Create and organize tags for filtering and categorizing entities
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          {/* Create new tag */}
          {showCreate ? (
            <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700 mb-4">
              <div className="space-y-3">
                <Input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Tag name"
                  className="bg-slate-950/50 border-slate-700 text-white"
                  data-testid="new-tag-name"
                />
                <div className="flex gap-3">
                  <Select value={newTagCategory} onValueChange={setNewTagCategory}>
                    <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white flex-1">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {TAG_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value} className="text-white">
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="border-slate-700 gap-2">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: newTagColor }} />
                        <Palette className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-slate-900 border-slate-700">
                      <div className="grid grid-cols-4 gap-2 p-2">
                        {TAG_COLORS.map(color => (
                          <button
                            key={color.value}
                            onClick={() => setNewTagColor(color.value)}
                            className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                              newTagColor === color.value ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''
                            }`}
                            style={{ backgroundColor: color.value }}
                            title={color.name}
                          />
                        ))}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" onClick={() => setShowCreate(false)} className="text-slate-400">
                    Cancel
                  </Button>
                  <Button onClick={handleCreateTag} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
                    Create Tag
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Button
              onClick={() => setShowCreate(true)}
              variant="outline"
              className="w-full mb-4 border-dashed border-slate-700 text-slate-400 hover:text-white"
              data-testid="add-new-tag-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Tag
            </Button>
          )}

          {/* Tags by category */}
          {loading ? (
            <div className="space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} className="h-20 bg-slate-800" />)}
            </div>
          ) : Object.keys(groupedTags).length > 0 ? (
            <div className="space-y-6">
              {TAG_CATEGORIES.filter(cat => groupedTags[cat.value]?.length > 0).map(category => (
                <div key={category.value}>
                  <h3 className="text-sm font-medium text-slate-400 mb-2 uppercase tracking-wider">
                    {category.label}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {groupedTags[category.value].map(tag => (
                      <div
                        key={tag.tag_id}
                        className="group flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/50 border border-slate-700 hover:border-slate-600 transition-all"
                      >
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                        <span className="text-sm text-white">{tag.name}</span>
                        <button
                          onClick={() => setEditingTag(tag)}
                          className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-white transition-opacity"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteTag(tag.tag_id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <Tag className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No tags yet</p>
              <p className="text-sm mt-2">Create tags to organize your entities</p>
            </div>
          )}
        </ScrollArea>

        {/* Edit tag dialog */}
        {editingTag && (
          <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-white mb-4">Edit Tag</h3>
              <div className="space-y-3">
                <Input
                  value={editingTag.name}
                  onChange={(e) => setEditingTag({ ...editingTag, name: e.target.value })}
                  className="bg-slate-950/50 border-slate-700 text-white"
                />
                <div className="flex gap-3">
                  <Select 
                    value={editingTag.category} 
                    onValueChange={(v) => setEditingTag({ ...editingTag, category: v })}
                  >
                    <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {TAG_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value} className="text-white">
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="border-slate-700 gap-2">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: editingTag.color }} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-slate-900 border-slate-700">
                      <div className="grid grid-cols-4 gap-2 p-2">
                        {TAG_COLORS.map(color => (
                          <button
                            key={color.value}
                            onClick={() => setEditingTag({ ...editingTag, color: color.value })}
                            className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                              editingTag.color === color.value ? 'ring-2 ring-white' : ''
                            }`}
                            style={{ backgroundColor: color.value }}
                          />
                        ))}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="ghost" onClick={() => setEditingTag(null)} className="text-slate-400">
                    Cancel
                  </Button>
                  <Button onClick={handleUpdateTag} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
                    Save Changes
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

// ============== REMINDERS MODAL ==============
const RemindersModal = ({ open, onClose }) => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [entities, setEntities] = useState([]);
  const [newReminder, setNewReminder] = useState({
    entity_id: '',
    title: '',
    description: '',
    due_date: '',
    reminder_type: 'follow_up',
    priority: 'medium'
  });

  useEffect(() => {
    if (open) {
      fetchReminders();
      fetchEntities();
    }
  }, [open]);

  const fetchReminders = async () => {
    try {
      const response = await api.get('/reminders?is_completed=false');
      setReminders(response.data);
    } catch (error) {
      toast.error('Failed to load reminders');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {}
  };

  const handleCreateReminder = async () => {
    if (!newReminder.entity_id || !newReminder.title || !newReminder.due_date) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    try {
      await api.post('/reminders', {
        ...newReminder,
        due_date: new Date(newReminder.due_date).toISOString()
      });
      toast.success('Reminder created!');
      setNewReminder({
        entity_id: '',
        title: '',
        description: '',
        due_date: '',
        reminder_type: 'follow_up',
        priority: 'medium'
      });
      setShowCreate(false);
      fetchReminders();
    } catch (error) {
      toast.error('Failed to create reminder');
    }
  };

  const handleCompleteReminder = async (reminderId) => {
    try {
      await api.patch(`/reminders/${reminderId}`, { is_completed: true });
      toast.success('Reminder completed!');
      fetchReminders();
    } catch (error) {
      toast.error('Failed to complete reminder');
    }
  };

  const handleDeleteReminder = async (reminderId) => {
    try {
      await api.delete(`/reminders/${reminderId}`);
      toast.success('Reminder deleted');
      fetchReminders();
    } catch (error) {
      toast.error('Failed to delete reminder');
    }
  };

  const getPriorityColor = (priority) => {
    const p = REMINDER_PRIORITIES.find(rp => rp.value === priority);
    return p?.color || '#64748B';
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit'] flex items-center gap-2">
            <Bell className="w-5 h-5 text-teal-400" />
            Reminders & Follow-ups
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          {/* Create new reminder */}
          {showCreate ? (
            <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700 mb-4">
              <div className="space-y-3">
                <Select value={newReminder.entity_id} onValueChange={(v) => setNewReminder({...newReminder, entity_id: v})}>
                  <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                    <SelectValue placeholder="Select entity" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700 max-h-60">
                    {entities.map(e => (
                      <SelectItem key={e.entity_id} value={e.entity_id} className="text-white">
                        {e.name} ({e.entity_type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Input
                  value={newReminder.title}
                  onChange={(e) => setNewReminder({...newReminder, title: e.target.value})}
                  placeholder="Reminder title"
                  className="bg-slate-950/50 border-slate-700 text-white"
                />
                
                <Textarea
                  value={newReminder.description}
                  onChange={(e) => setNewReminder({...newReminder, description: e.target.value})}
                  placeholder="Description (optional)"
                  className="bg-slate-950/50 border-slate-700 text-white"
                />
                
                <div className="flex gap-3">
                  <Input
                    type="datetime-local"
                    value={newReminder.due_date}
                    onChange={(e) => setNewReminder({...newReminder, due_date: e.target.value})}
                    className="bg-slate-950/50 border-slate-700 text-white flex-1"
                  />
                  
                  <Select value={newReminder.reminder_type} onValueChange={(v) => setNewReminder({...newReminder, reminder_type: v})}>
                    <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {REMINDER_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value} className="text-white">{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={newReminder.priority} onValueChange={(v) => setNewReminder({...newReminder, priority: v})}>
                    <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {REMINDER_PRIORITIES.map(p => (
                        <SelectItem key={p.value} value={p.value} className="text-white">{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" onClick={() => setShowCreate(false)} className="text-slate-400">Cancel</Button>
                  <Button onClick={handleCreateReminder} className="bg-teal-500 hover:bg-teal-400 text-slate-950">Create</Button>
                </div>
              </div>
            </div>
          ) : (
            <Button
              onClick={() => setShowCreate(true)}
              variant="outline"
              className="w-full mb-4 border-dashed border-slate-700 text-slate-400 hover:text-white"
              data-testid="add-reminder-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Reminder
            </Button>
          )}

          {/* Reminders list */}
          {loading ? (
            <div className="space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} className="h-20 bg-slate-800" />)}
            </div>
          ) : reminders.length > 0 ? (
            <div className="space-y-3">
              {reminders.map(reminder => {
                const entity = entities.find(e => e.entity_id === reminder.entity_id);
                const overdue = isOverdue(reminder.due_date);
                return (
                  <div
                    key={reminder.reminder_id}
                    className={`p-4 rounded-lg border transition-all ${
                      overdue ? 'bg-rose-500/10 border-rose-500/30' : 'bg-slate-800/30 border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-white">{reminder.title}</span>
                          <Badge 
                            style={{ backgroundColor: `${getPriorityColor(reminder.priority)}20`, color: getPriorityColor(reminder.priority) }}
                          >
                            {reminder.priority}
                          </Badge>
                          {overdue && (
                            <Badge className="bg-rose-500/20 text-rose-400">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Overdue
                            </Badge>
                          )}
                        </div>
                        {entity && (
                          <p className="text-sm text-slate-400">{entity.name}</p>
                        )}
                        {reminder.description && (
                          <p className="text-sm text-slate-500 mt-1">{reminder.description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(reminder.due_date).toLocaleString()}
                          </span>
                          <span className="capitalize">{reminder.reminder_type.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCompleteReminder(reminder.reminder_id)}
                          className="p-2 rounded-lg hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 transition-colors"
                          title="Mark complete"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteReminder(reminder.reminder_id)}
                          className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No active reminders</p>
              <p className="text-sm mt-2">Create reminders to stay on top of follow-ups</p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// ============== LAYOUT ==============
const Layout = ({ children }) => {
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showChatbot, setShowChatbot] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);

  // Keyboard shortcut for global search (Cmd/Ctrl + K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowGlobalSearch(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950">
      <Sidebar />
      
      {/* Top Search Bar */}
      <div className="fixed top-0 left-64 right-0 h-16 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 z-40 flex items-center px-6">
        <button
          onClick={() => setShowGlobalSearch(true)}
          className="flex items-center gap-3 w-96 px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-400 hover:border-teal-500/50 transition-colors"
        >
          <Search className="w-4 h-4" />
          <span className="flex-1 text-left text-sm">Search anything... (⌘K)</span>
          <kbd className="px-2 py-0.5 bg-slate-700 rounded text-xs">⌘K</kbd>
        </button>
      </div>
      
      <main className="ml-64 pt-16 min-h-screen">{children}</main>
      
      {/* Chatbot button */}
      <button
        onClick={() => setShowChatbot(true)}
        data-testid="chatbot-btn"
        className="fixed bottom-8 right-28 w-14 h-14 bg-indigo-500 hover:bg-indigo-400 rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>
      
      {/* Voice orb */}
      <button
        onClick={() => setShowVoiceModal(true)}
        data-testid="voice-orb"
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-tr from-teal-500 to-indigo-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(20,184,166,0.5)] cursor-pointer hover:scale-110 transition-transform z-50 animate-pulse-slow"
      >
        <Mic className="w-7 h-7 text-slate-950" />
      </button>

      <VoiceUpdateModal open={showVoiceModal} onClose={() => setShowVoiceModal(false)} />
      <ChatbotModal open={showChatbot} onClose={() => setShowChatbot(false)} />
      <GlobalSearchModal open={showGlobalSearch} onClose={() => setShowGlobalSearch(false)} />
    </div>
  );
};

// ============== GLOBAL SEARCH MODAL ==============
const GlobalSearchModal = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery('');
      setResults(null);
    }
  }, [open]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const response = await api.post('/search/ai', { query });
      setResults(response.data);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  const navigateToResult = (result) => {
    onClose();
    if (result.result_type === 'entity') {
      const type = result.item.entity_type;
      const pathMap = {
        startup: 'startups',
        fund: 'funds',
        project: 'projects',
      };
      navigate(`/${pathMap[type] || 'people'}/${result.item.entity_id}`);
    } else if (result.result_type === 'deal') {
      navigate('/deals');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[80vh] overflow-hidden p-0">
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Search className="w-5 h-5 text-teal-400" />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything... e.g., 'Who has connections to TechCorp?' or 'Show me all Series A deals'"
              className="flex-1 bg-transparent border-none text-white placeholder:text-slate-500 focus-visible:ring-0"
            />
            {loading ? (
              <Loader2 className="w-5 h-5 text-teal-400 animate-spin" />
            ) : (
              <Button size="sm" onClick={handleSearch} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
                Search
              </Button>
            )}
          </div>
        </div>

        <ScrollArea className="max-h-[60vh]">
          {results ? (
            <div className="p-4 space-y-4">
              {/* AI Answer */}
              <div className="p-4 bg-gradient-to-br from-teal-500/10 to-indigo-500/10 border border-teal-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-teal-400" />
                  <span className="text-sm font-medium text-teal-400">AI Answer</span>
                </div>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{results.answer}</p>
              </div>

              {/* Search Results */}
              {results.results?.length > 0 && (
                <div>
                  <h4 className="text-xs text-slate-500 uppercase tracking-wide mb-2">Related Items</h4>
                  <div className="space-y-2">
                    {results.results.slice(0, 10).map((result, i) => (
                      <button
                        key={i}
                        onClick={() => navigateToResult(result)}
                        className="w-full p-3 bg-slate-800/50 rounded-lg text-left hover:bg-slate-800 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            result.result_type === 'entity' ? 'bg-teal-500/20' :
                            result.result_type === 'deal' ? 'bg-indigo-500/20' : 'bg-slate-700'
                          }`}>
                            {result.result_type === 'entity' ? (
                              result.item.entity_type === 'startup' ? <Rocket className="w-4 h-4 text-teal-400" /> :
                              result.item.entity_type === 'fund' ? <DollarSign className="w-4 h-4 text-teal-400" /> :
                              <Users className="w-4 h-4 text-teal-400" />
                            ) : (
                              <Briefcase className="w-4 h-4 text-indigo-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {result.item.name || result.item.startup_name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {result.result_type === 'entity' ? result.item.entity_type : 'Deal'} • {result.relevance} relevance
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-500" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Search across your entire portfolio</p>
              <p className="text-xs mt-2">Try: "Who knows about AI?" or "What deals are in DD?"</p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// ============== CHATBOT MODAL ==============
const ChatbotModal = ({ open, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{
        role: 'assistant',
        content: "Hi! I'm your CRM assistant. Ask me about people, startups, projects, or connections in your portfolio. You can also ask me to find matches or suggest introductions!"
      }]);
    }
  }, [open, messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;
    
    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/chat', { message: text });
      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        entities: response.data.entities_mentioned,
        actions: response.data.suggested_actions
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Sorry, I couldn't process that. Please try again."
      }]);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        
        // Transcribe and send
        try {
          const formData = new FormData();
          formData.append('file', blob, 'recording.webm');
          const response = await api.post('/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          if (response.data.transcription) {
            sendMessage(response.data.transcription);
          }
        } catch (error) {
          toast.error('Could not transcribe voice');
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast.error('Could not access microphone');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg h-[600px] flex flex-col p-0">
        <DialogHeader className="p-4 border-b border-slate-800">
          <DialogTitle className="text-white font-['Outfit'] flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-indigo-400" />
            CRM Assistant
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-xl ${
                  msg.role === 'user' 
                    ? 'bg-teal-500 text-slate-950' 
                    : 'bg-slate-800 text-white'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  
                  {msg.entities?.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-700">
                      <p className="text-xs text-slate-400 mb-1">Mentioned entities:</p>
                      <div className="flex flex-wrap gap-1">
                        {msg.entities.map((e, j) => (
                          <Badge key={j} variant="secondary" className="text-xs bg-slate-700">
                            {e.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {msg.actions?.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-700">
                      <p className="text-xs text-slate-400 mb-1">Suggested actions:</p>
                      {msg.actions.map((action, j) => (
                        <p key={j} className="text-xs text-teal-400">• {action}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-800 p-3 rounded-xl">
                  <Loader2 className="w-5 h-5 text-teal-400 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-slate-800">
          <div className="flex gap-2">
            <button
              onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
              className={`p-3 rounded-xl transition-colors ${
                isRecording 
                  ? 'bg-red-500 text-white animate-pulse' 
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !loading && sendMessage(input)}
              placeholder="Ask about your portfolio..."
              className="flex-1 bg-slate-800 border-slate-700 text-white"
              disabled={loading}
            />
            <Button 
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="bg-teal-500 hover:bg-teal-400 text-slate-950"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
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
    if (open) fetchEntities();
  }, [open]);

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {}
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast.error('Could not access microphone');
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
              <SelectContent className="bg-slate-900 border-slate-700 max-h-60">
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
              {isRecording ? <MicOff className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-slate-950" />}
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
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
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
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, suggestionsRes, analyticsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/ai/network-suggestions').catch(() => ({ data: [] })),
        api.get('/dashboard/analytics').catch(() => ({ data: null }))
      ]);
      setStats(statsRes.data);
      setSuggestions(suggestionsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {}
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 bg-slate-800" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 bg-slate-800" />
          <Skeleton className="h-80 bg-slate-800" />
        </div>
      </div>
    );
  }

  const portfolioValue = analytics?.portfolio_summary?.current_value || 0;
  const totalInvested = analytics?.portfolio_summary?.total_invested || 0;
  const moic = analytics?.portfolio_summary?.moic || 0;

  return (
    <div className="p-8" data-testid="dashboard-page">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white font-['Outfit'] mb-2">
          Welcome back, {user?.name?.split(' ')[0] || 'there'}
        </h1>
        <p className="text-slate-400">Here's your portfolio performance and team activity</p>
      </div>

      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
        <Card className="bg-gradient-to-br from-teal-500/20 to-teal-600/10 border-teal-500/30">
          <CardContent className="p-4">
            <p className="text-xs text-teal-300 mb-1">Portfolio Value</p>
            <p className="text-2xl font-bold text-white">${(portfolioValue / 1000000).toFixed(1)}M</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-indigo-500/20 to-indigo-600/10 border-indigo-500/30">
          <CardContent className="p-4">
            <p className="text-xs text-indigo-300 mb-1">Total Invested</p>
            <p className="text-2xl font-bold text-white">${(totalInvested / 1000000).toFixed(1)}M</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border-emerald-500/30">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-300 mb-1">MOIC</p>
            <p className="text-2xl font-bold text-white">{moic}x</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/20 to-amber-600/10 border-amber-500/30">
          <CardContent className="p-4">
            <p className="text-xs text-amber-300 mb-1">Deals {analytics?.this_year?.year || new Date().getFullYear()}</p>
            <p className="text-2xl font-bold text-white">{analytics?.this_year?.deals_entered || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4">
            <p className="text-xs text-slate-400 mb-1">Active Pipeline</p>
            <p className="text-2xl font-bold text-white">{analytics?.active_pipeline || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4">
            <p className="text-xs text-slate-400 mb-1">Portfolio Co's</p>
            <p className="text-2xl font-bold text-white">{analytics?.portfolio_summary?.portfolio_companies || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Deal Funnel */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Target className="w-5 h-5 text-teal-400" />
              Deal Pipeline Funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.funnel?.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={analytics.funnel} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                  <YAxis dataKey="label" type="category" stroke="#94A3B8" fontSize={10} width={100} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value, name) => [value, name === 'count' ? 'Deals' : 'Value']}
                  />
                  <Bar dataKey="count" fill="#14B8A6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">No funnel data</div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Activity */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-teal-400" />
              Deals Entered (12 Months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.monthly_activity?.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={analytics.monthly_activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} />
                  <YAxis stroke="#94A3B8" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  />
                  <Bar dataKey="deals_entered" fill="#6366F1" radius={[4, 4, 0, 0]} name="Deals" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">No activity data</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Team Leaderboard */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              Team Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[280px]">
              {analytics?.team_leaderboard?.length > 0 ? (
                <div className="space-y-3">
                  {analytics.team_leaderboard.map((member, i) => (
                    <div key={member.entity_id} className="flex items-center gap-3 p-3 bg-slate-800/30 rounded-lg">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        i === 0 ? 'bg-amber-500/20 text-amber-400' : 
                        i === 1 ? 'bg-slate-400/20 text-slate-300' : 
                        i === 2 ? 'bg-orange-500/20 text-orange-400' : 
                        'bg-slate-700 text-slate-400'
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.deals_as_lead} leads • {member.completed_deals} closed</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-teal-400">${(member.total_value / 1000000).toFixed(1)}M</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No team data yet</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Deal Velocity */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              Deal Velocity (Avg Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[280px]">
              {analytics?.velocity?.length > 0 ? (
                <div className="space-y-2">
                  {analytics.velocity.filter(v => v.sample_size > 0).map((stage, i) => (
                    <div key={stage.stage} className="p-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400">{stage.label}</span>
                        <span className="text-sm font-medium text-white">{stage.avg_days} days</span>
                      </div>
                      <div className="w-full bg-slate-700/50 rounded-full h-2">
                        <div 
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${Math.min((stage.avg_days / 60) * 100, 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{stage.sample_size} deals</p>
                    </div>
                  ))}
                  {analytics.velocity.filter(v => v.sample_size > 0).length === 0 && (
                    <div className="text-center py-8 text-slate-500">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">Move deals through pipeline to track velocity</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">No velocity data</div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Origination Sources */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-400" />
              Deal Sources
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.origination_sources?.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={analytics.origination_sources}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="source"
                  >
                    {analytics.origination_sources.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', color: '#94A3B8' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">
                <div className="text-center">
                  <Globe className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Add origination source to deals</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Third Row - Suggestions & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Suggested Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              {suggestions.length > 0 ? (
                <div className="space-y-3">
                  {suggestions.slice(0, 5).map((suggestion, i) => (
                    <div key={i} className="p-3 rounded-lg bg-slate-800/30 border border-slate-700/50">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-white">{suggestion.from_entity?.name}</span>
                        <ArrowRight className="w-4 h-4 text-slate-500" />
                        <span className="text-sm font-medium text-white">{suggestion.to_entity?.name}</span>
                      </div>
                      <p className="text-xs text-slate-400">{suggestion.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Network className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No suggestions yet</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-400" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              {stats?.recent_activity?.length > 0 ? (
                <div className="space-y-3">
                  {stats.recent_activity.slice(0, 5).map((update, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/30">
                      <div className="w-8 h-8 rounded-lg bg-slate-700/50 flex items-center justify-center">
                        <FileText className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">{update.summary || update.content?.substring(0, 60)}...</p>
                        <p className="text-xs text-slate-500">{new Date(update.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No recent activity</p>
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
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);
  const [selectedEntities, setSelectedEntities] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEntities();
    fetchTags();
  }, [entityType, sortBy, sortOrder, selectedTags]);

  const fetchEntities = async () => {
    try {
      const typeFilter = entityType === 'people' 
        ? 'investor,expert,director,adviser,stakeholder,individual'
        : entityType;
      
      let url = `/entities?entity_type=${typeFilter}&sort_by=${sortBy}&sort_order=${sortOrder}`;
      if (selectedTags.length > 0) {
        url += `&tags=${selectedTags.join(',')}`;
      }
      
      const response = await api.get(url);
      setEntities(response.data);
    } catch (error) {
      toast.error('Failed to load entities');
    } finally {
      setLoading(false);
    }
  };

  const fetchTags = async () => {
    try {
      const response = await api.get('/tags');
      setAllTags(response.data);
    } catch (error) {}
  };

  const filteredEntities = entities.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleEntitySelection = (entityId) => {
    setSelectedEntities(prev => 
      prev.includes(entityId) 
        ? prev.filter(id => id !== entityId)
        : [...prev, entityId]
    );
  };

  const selectAll = () => {
    if (selectedEntities.length === filteredEntities.length) {
      setSelectedEntities([]);
    } else {
      setSelectedEntities(filteredEntities.map(e => e.entity_id));
    }
  };

  const toggleTag = (tagName) => {
    setSelectedTags(prev => 
      prev.includes(tagName)
        ? prev.filter(t => t !== tagName)
        : [...prev, tagName]
    );
  };

  const entityTypeOptions = entityType === 'people' 
    ? ['investor', 'expert', 'director', 'adviser', 'stakeholder', 'individual']
    : [entityType];

  return (
    <div className="p-8" data-testid={`${entityType}-page`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Icon className="w-8 h-8 text-teal-400" />
            {title}
          </h1>
          <p className="text-slate-400 mt-1">{filteredEntities.length} total</p>
        </div>
        <div className="flex items-center gap-3">
          {selectionMode && selectedEntities.length > 0 && (
            <Button 
              onClick={() => setShowBulkTagModal(true)}
              variant="outline"
              className="border-slate-700 text-slate-300"
              data-testid="bulk-tag-btn"
            >
              <Tag className="w-4 h-4 mr-2" />
              Tag {selectedEntities.length} selected
            </Button>
          )}
          <Button
            onClick={() => {
              setSelectionMode(!selectionMode);
              setSelectedEntities([]);
            }}
            variant={selectionMode ? "default" : "outline"}
            className={selectionMode ? "bg-indigo-500 hover:bg-indigo-400" : "border-slate-700 text-slate-300"}
            data-testid="select-mode-btn"
          >
            {selectionMode ? <CheckSquare className="w-4 h-4 mr-2" /> : <Square className="w-4 h-4 mr-2" />}
            {selectionMode ? 'Done' : 'Select'}
          </Button>
          <Button 
            onClick={() => setShowCreateModal(true)}
            data-testid="create-entity-btn"
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            data-testid="entity-search"
            className="pl-12 bg-slate-900/50 border-slate-700 text-white placeholder:text-slate-500"
          />
        </div>

        {/* Tag Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="border-slate-700 text-slate-300" data-testid="filter-tags-btn">
              <Filter className="w-4 h-4 mr-2" />
              Filter by Tags
              {selectedTags.length > 0 && (
                <Badge className="ml-2 bg-teal-500/20 text-teal-400">{selectedTags.length}</Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-slate-900 border-slate-700 w-64 max-h-80 overflow-auto">
            {allTags.length > 0 ? (
              allTags.map(tag => (
                <DropdownMenuCheckboxItem
                  key={tag.tag_id}
                  checked={selectedTags.includes(tag.name)}
                  onCheckedChange={() => toggleTag(tag.name)}
                  className="text-white"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                    {tag.name}
                  </div>
                </DropdownMenuCheckboxItem>
              ))
            ) : (
              <div className="p-4 text-center text-slate-500 text-sm">No tags created yet</div>
            )}
            {selectedTags.length > 0 && (
              <>
                <DropdownMenuSeparator className="bg-slate-700" />
                <DropdownMenuItem 
                  onClick={() => setSelectedTags([])}
                  className="text-slate-400 justify-center"
                >
                  Clear filters
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Sort */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="border-slate-700 text-slate-300" data-testid="sort-btn">
              {sortOrder === 'desc' ? <SortDesc className="w-4 h-4 mr-2" /> : <SortAsc className="w-4 h-4 mr-2" />}
              Sort
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-slate-900 border-slate-700">
            <DropdownMenuItem 
              onClick={() => { setSortBy('created_at'); setSortOrder('desc'); }}
              className={`text-white ${sortBy === 'created_at' && sortOrder === 'desc' ? 'bg-slate-800' : ''}`}
            >
              Newest first
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { setSortBy('created_at'); setSortOrder('asc'); }}
              className={`text-white ${sortBy === 'created_at' && sortOrder === 'asc' ? 'bg-slate-800' : ''}`}
            >
              Oldest first
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { setSortBy('name'); setSortOrder('asc'); }}
              className={`text-white ${sortBy === 'name' && sortOrder === 'asc' ? 'bg-slate-800' : ''}`}
            >
              Name A-Z
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { setSortBy('name'); setSortOrder('desc'); }}
              className={`text-white ${sortBy === 'name' && sortOrder === 'desc' ? 'bg-slate-800' : ''}`}
            >
              Name Z-A
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { setSortBy('updated_at'); setSortOrder('desc'); }}
              className={`text-white ${sortBy === 'updated_at' ? 'bg-slate-800' : ''}`}
            >
              Recently updated
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Selected Tags Pills */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {selectedTags.map(tagName => {
            const tag = allTags.find(t => t.name === tagName);
            return (
              <Badge 
                key={tagName} 
                className="cursor-pointer hover:opacity-80"
                style={{ backgroundColor: `${tag?.color || '#14B8A6'}20`, color: tag?.color || '#14B8A6' }}
                onClick={() => toggleTag(tagName)}
              >
                {tagName}
                <X className="w-3 h-3 ml-1" />
              </Badge>
            );
          })}
        </div>
      )}

      {/* Selection mode header */}
      {selectionMode && (
        <div className="flex items-center gap-4 mb-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
          <Checkbox
            checked={selectedEntities.length === filteredEntities.length && filteredEntities.length > 0}
            onCheckedChange={selectAll}
            className="border-slate-600"
          />
          <span className="text-sm text-slate-400">
            {selectedEntities.length} of {filteredEntities.length} selected
          </span>
        </div>
      )}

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
              transition={{ delay: i * 0.03 }}
            >
              <Card 
                className={`bg-slate-900/50 border-slate-800 hover:border-teal-500/30 transition-all cursor-pointer group relative ${
                  selectedEntities.includes(entity.entity_id) ? 'ring-2 ring-teal-500' : ''
                }`}
                onClick={() => selectionMode ? toggleEntitySelection(entity.entity_id) : navigate(`/${entityType === 'people' ? 'people' : entityType + 's'}/${entity.entity_id}`)}
                data-testid={`entity-card-${entity.entity_id}`}
              >
                {selectionMode && (
                  <div className="absolute top-4 left-4 z-10">
                    <Checkbox
                      checked={selectedEntities.includes(entity.entity_id)}
                      className="border-slate-600 bg-slate-900"
                    />
                  </div>
                )}
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-teal-400" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="secondary" className="bg-slate-700 text-slate-300">
                        {entity.entity_type}
                      </Badge>
                      {entity.roles?.length > 0 && (
                        <div className="flex gap-1">
                          {entity.roles.slice(0, 2).map((role, i) => (
                            <Badge key={i} variant="outline" className="text-xs border-indigo-500/50 text-indigo-400">
                              {role}
                            </Badge>
                          ))}
                          {entity.roles.length > 2 && (
                            <Badge variant="outline" className="text-xs border-slate-600 text-slate-500">
                              +{entity.roles.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Tier indicator */}
                  {entity.tier && entity.tier <= 2 && (
                    <div className="absolute top-4 right-4">
                      <div 
                        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{ 
                          backgroundColor: `${TIER_OPTIONS.find(t => t.value === entity.tier)?.color}20`,
                          color: TIER_OPTIONS.find(t => t.value === entity.tier)?.color
                        }}
                      >
                        {entity.tier}
                      </div>
                    </div>
                  )}
                  <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-teal-400 transition-colors">
                    {entity.name}
                  </h3>
                  <p className="text-sm text-slate-400 line-clamp-2 mb-4">
                    {entity.description || 'No description'}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {entity.status && entity.status !== 'active' && (
                      <Badge variant="secondary" className="text-xs bg-slate-700/50 text-slate-300 capitalize">
                        {entity.status}
                      </Badge>
                    )}
                    {entity.tags?.slice(0, 3).map((tagName, i) => {
                      const tag = allTags.find(t => t.name === tagName);
                      return (
                        <Badge 
                          key={i} 
                          variant="outline" 
                          className="text-xs"
                          style={{ 
                            borderColor: `${tag?.color || '#64748b'}50`,
                            color: tag?.color || '#94a3b8'
                          }}
                        >
                          {tagName}
                        </Badge>
                      );
                    })}
                    {entity.tags?.length > 3 && (
                      <Badge variant="outline" className="text-xs border-slate-600 text-slate-500">
                        +{entity.tags.length - 3}
                      </Badge>
                    )}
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
        allTags={allTags}
        isPeople={entityType === 'people'}
        isProject={entityType === 'project'}
        onCreated={fetchEntities}
      />

      <BulkTagModal
        open={showBulkTagModal}
        onClose={() => setShowBulkTagModal(false)}
        selectedEntityIds={selectedEntities}
        allTags={allTags}
        onComplete={() => {
          setShowBulkTagModal(false);
          setSelectedEntities([]);
          setSelectionMode(false);
          fetchEntities();
        }}
      />
    </div>
  );
};

// ============== CREATE ENTITY MODAL ==============
const CreateEntityModal = ({ open, onClose, entityTypes, allTags, isPeople, isProject, onCreated }) => {
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState(entityTypes[0]);
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [tier, setTier] = useState(3);
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setEntityType(entityTypes[0]);
      setStatus(isProject ? 'idea' : 'active');
    }
  }, [open, entityTypes, isProject]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      await api.post('/entities', {
        name,
        entity_type: entityType,
        description,
        tags: selectedTags,
        roles: isPeople ? selectedRoles : [],
        tier,
        status
      });
      toast.success('Entity created!');
      setName('');
      setDescription('');
      setSelectedTags([]);
      setSelectedRoles([]);
      setTier(3);
      setStatus('active');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create entity');
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tagName) => {
    setSelectedTags(prev => 
      prev.includes(tagName) ? prev.filter(t => t !== tagName) : [...prev, tagName]
    );
  };

  const toggleRole = (role) => {
    setSelectedRoles(prev => 
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">
            {isProject ? 'Create New Project / Idea' : 'Create New Entity'}
          </DialogTitle>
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
                    <SelectItem key={type} value={type} className="text-white capitalize">{type}</SelectItem>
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

          {/* Roles for people */}
          {isPeople && (
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Roles (select multiple)</label>
              <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700">
                {ROLE_OPTIONS.map(role => (
                  <Badge
                    key={role}
                    variant={selectedRoles.includes(role) ? "default" : "outline"}
                    className={`cursor-pointer transition-all ${
                      selectedRoles.includes(role) 
                        ? 'bg-indigo-500 hover:bg-indigo-400 text-white' 
                        : 'border-slate-600 text-slate-400 hover:border-slate-500'
                    }`}
                    onClick={() => toggleRole(role)}
                  >
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Tier and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400 flex items-center gap-2">
                <Star className="w-4 h-4" />
                Priority Tier
              </label>
              <Select value={tier.toString()} onValueChange={(v) => setTier(parseInt(v))}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {TIER_OPTIONS.map(t => (
                    <SelectItem key={t.value} value={t.value.toString()} className="text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
                        {t.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm text-slate-400 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Status
              </label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {STATUS_OPTIONS.map(s => (
                    <SelectItem key={s.value} value={s.value} className="text-white capitalize">
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Tags</label>
            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700 max-h-32 overflow-y-auto">
              {allTags.length > 0 ? allTags.map(tag => (
                <Badge
                  key={tag.tag_id}
                  variant={selectedTags.includes(tag.name) ? "default" : "outline"}
                  className="cursor-pointer transition-all"
                  style={selectedTags.includes(tag.name) 
                    ? { backgroundColor: tag.color, color: '#020617' }
                    : { borderColor: `${tag.color}50`, color: tag.color }
                  }
                  onClick={() => toggleTag(tag.name)}
                >
                  {tag.name}
                </Badge>
              )) : (
                <span className="text-sm text-slate-500">No tags yet. Create some from the sidebar.</span>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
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

// ============== BULK TAG MODAL ==============
const BulkTagModal = ({ open, onClose, selectedEntityIds, allTags, onComplete }) => {
  const [tagsToAdd, setTagsToAdd] = useState([]);
  const [tagsToRemove, setTagsToRemove] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (tagsToAdd.length === 0 && tagsToRemove.length === 0) {
      toast.error('Please select tags to add or remove');
      return;
    }

    setLoading(true);
    try {
      await api.post('/entities/bulk-tag', {
        entity_ids: selectedEntityIds,
        tags_to_add: tagsToAdd,
        tags_to_remove: tagsToRemove
      });
      toast.success(`Updated ${selectedEntityIds.length} entities`);
      setTagsToAdd([]);
      setTagsToRemove([]);
      onComplete();
    } catch (error) {
      toast.error('Failed to update tags');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">
            Bulk Tag {selectedEntityIds.length} Entities
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Tags to add */}
          <div className="space-y-2">
            <label className="text-sm text-slate-400 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              Add Tags
            </label>
            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700 max-h-32 overflow-y-auto">
              {allTags.map(tag => (
                <Badge
                  key={tag.tag_id}
                  variant={tagsToAdd.includes(tag.name) ? "default" : "outline"}
                  className="cursor-pointer transition-all"
                  style={tagsToAdd.includes(tag.name) 
                    ? { backgroundColor: tag.color, color: '#020617' }
                    : { borderColor: `${tag.color}50`, color: tag.color }
                  }
                  onClick={() => setTagsToAdd(prev => 
                    prev.includes(tag.name) ? prev.filter(t => t !== tag.name) : [...prev, tag.name]
                  )}
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Tags to remove */}
          <div className="space-y-2">
            <label className="text-sm text-slate-400 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-400" />
              Remove Tags
            </label>
            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700 max-h-32 overflow-y-auto">
              {allTags.map(tag => (
                <Badge
                  key={tag.tag_id}
                  variant={tagsToRemove.includes(tag.name) ? "default" : "outline"}
                  className="cursor-pointer transition-all"
                  style={tagsToRemove.includes(tag.name) 
                    ? { backgroundColor: '#F43F5E', color: 'white' }
                    : { borderColor: `${tag.color}50`, color: tag.color }
                  }
                  onClick={() => setTagsToRemove(prev => 
                    prev.includes(tag.name) ? prev.filter(t => t !== tag.name) : [...prev, tag.name]
                  )}
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || (tagsToAdd.length === 0 && tagsToRemove.length === 0)}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950"
          >
            {loading ? 'Updating...' : 'Apply Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== ENTITY DETAIL PAGE ==============
import { useParams } from "react-router-dom";

const EntityDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [entity, setEntity] = useState(null);
  const [tearsheet, setTearsheet] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [connections, setConnections] = useState([]);
  const [deals, setDeals] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [allEntities, setAllEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [generatingReview, setGeneratingReview] = useState(false);

  useEffect(() => {
    fetchEntityData();
  }, [id]);

  const fetchEntityData = async () => {
    try {
      const [entityRes, updatesRes, connectionsRes, entitiesRes, dealsRes, docsRes] = await Promise.all([
        api.get(`/entities/${id}`),
        api.get(`/updates?entity_id=${id}`),
        api.get(`/connections?entity_id=${id}`),
        api.get('/entities'),
        api.get(`/entities/${id}/deals`).catch(() => ({ data: [] })),
        api.get(`/entities/${id}/documents`).catch(() => ({ data: [] }))
      ]);
      setEntity(entityRes.data);
      setUpdates(updatesRes.data);
      setConnections(connectionsRes.data);
      setAllEntities(entitiesRes.data);
      setDeals(dealsRes.data);
      setDocuments(docsRes.data);
      
      // Fetch tearsheet for startups/funds
      if (['startup', 'fund'].includes(entityRes.data.entity_type)) {
        try {
          const tsRes = await api.get(`/entities/${id}/tearsheet`);
          setTearsheet(tsRes.data);
        } catch (e) {}
      }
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

  const handleGenerateReview = async () => {
    setGeneratingReview(true);
    try {
      const response = await api.post(`/entities/${id}/strategy-review`);
      setEntity(prev => ({ ...prev, strategy_review: response.data.review, strategy_review_date: response.data.generated_at }));
      toast.success('Strategy review generated');
    } catch (error) {
      toast.error('Failed to generate review');
    } finally {
      setGeneratingReview(false);
    }
  };

  const getConnectedEntity = (conn) => {
    const connectedId = conn.from_entity_id === id ? conn.to_entity_id : conn.from_entity_id;
    return allEntities.find(e => e.entity_id === connectedId);
  };

  const getRelationshipOwner = () => {
    if (!entity?.relationship_owner_id) return null;
    return allEntities.find(e => e.entity_id === entity.relationship_owner_id);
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

  const relationshipOwner = getRelationshipOwner();
  const isCompanyOrFund = ['startup', 'fund'].includes(entity.entity_type);

  return (
    <div className="p-8" data-testid="entity-detail-page">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="secondary" className="bg-slate-700 text-slate-300 capitalize">
              {entity.entity_type}
            </Badge>
            {entity.roles?.map((role, i) => (
              <Badge key={i} variant="outline" className="border-indigo-500/50 text-indigo-400 capitalize">
                {role}
              </Badge>
            ))}
          </div>
          <h1 className="text-3xl font-bold text-white font-['Outfit']">{entity.name}</h1>
          <p className="text-slate-400 mt-2 max-w-2xl">{entity.description}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setShowConnectionModal(true)}
            variant="outline" 
            className="border-slate-700 text-slate-300"
          >
            <Link2 className="w-4 h-4 mr-2" />
            Add Connection
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="text-slate-400">
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-slate-900 border-slate-800">
              <DropdownMenuItem onClick={() => setShowEditModal(true)} className="text-slate-300">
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
      </div>

      {/* Entity Edit Modal */}
      <EntityEditModal 
        entity={entity} 
        open={showEditModal} 
        onClose={() => setShowEditModal(false)} 
        onSave={fetchEntityData}
      />

      {/* Tags */}
      {entity.tags?.length > 0 && (
        <div className="flex items-center gap-2 mb-8">
          {entity.tags.map((tag, i) => (
            <Badge key={i} variant="outline" className="border-slate-600 text-slate-400">{tag}</Badge>
          ))}
        </div>
      )}

      <Tabs defaultValue={isCompanyOrFund ? "tearsheet" : "updates"} className="space-y-6">
        <TabsList className="bg-slate-900/50 border border-slate-800 flex-wrap">
          {isCompanyOrFund && (
            <TabsTrigger value="tearsheet" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
              Tear Sheet
            </TabsTrigger>
          )}
          <TabsTrigger value="updates" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
            Updates ({updates.length})
          </TabsTrigger>
          <TabsTrigger value="connections" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
            Connections ({connections.length})
          </TabsTrigger>
          {isCompanyOrFund && (
            <>
              <TabsTrigger value="deals" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
                Deals ({deals.length})
              </TabsTrigger>
              <TabsTrigger value="documents" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
                Documents ({documents.length})
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* TEAR SHEET TAB */}
        {isCompanyOrFund && (
          <TabsContent value="tearsheet">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Key Metrics */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Key Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Relationship Strength</span>
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(i => (
                        <Star key={i} className={`w-4 h-4 ${i <= (entity.relationship_strength || 3) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Relationship Owner</span>
                    <span className="text-sm text-white">{relationshipOwner?.name || 'Not assigned'}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Last Contact</span>
                    <span className="text-sm text-white">{entity.last_contact_date ? new Date(entity.last_contact_date).toLocaleDateString() : 'Never'}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Total Invested</span>
                    <span className="text-sm text-teal-400">${((tearsheet?.total_invested || entity.total_invested || 0) / 1000000).toFixed(2)}M</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Current Value</span>
                    <span className="text-sm text-emerald-400">${((entity.current_value || 0) / 1000000).toFixed(2)}M</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-400">Tier</span>
                    <Badge className={`${entity.tier <= 2 ? 'bg-teal-500/20 text-teal-400' : entity.tier <= 3 ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-500/20 text-slate-400'}`}>
                      Tier {entity.tier}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Investment Thesis & Risks */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Investment Notes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-2">Investment Thesis</p>
                    <p className="text-sm text-slate-300">{entity.investment_thesis || 'Not documented'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-2">Key Risks</p>
                    <p className="text-sm text-slate-300">{entity.key_risks || 'Not documented'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-2">Next Steps</p>
                    <p className="text-sm text-slate-300">{entity.next_steps || 'Not documented'}</p>
                  </div>
                </CardContent>
              </Card>

              {/* AI Strategy Review */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    Strategy Review
                  </CardTitle>
                  <Button size="sm" onClick={handleGenerateReview} disabled={generatingReview} variant="outline" className="border-teal-500/50 text-teal-400 hover:bg-teal-500/10">
                    {generatingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  </Button>
                </CardHeader>
                <CardContent>
                  {entity.strategy_review ? (
                    <div>
                      <p className="text-xs text-slate-500 mb-2">Generated {entity.strategy_review_date ? new Date(entity.strategy_review_date).toLocaleDateString() : ''}</p>
                      <p className="text-sm text-slate-300 whitespace-pre-wrap">{entity.strategy_review}</p>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">Click refresh to generate AI review</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        <TabsContent value="updates">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-6">
              {updates.length > 0 ? (
                <div className="space-y-4">
                  {updates.map((update) => (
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
                  {connections.map((conn) => {
                    const connectedEntity = getConnectedEntity(conn);
                    return (
                      <div 
                        key={conn.connection_id} 
                        className="flex items-center gap-4 p-4 rounded-lg bg-slate-800/30 cursor-pointer hover:bg-slate-800/50"
                        onClick={() => connectedEntity && navigate(`/people/${connectedEntity.entity_id}`)}
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-700/50 flex items-center justify-center">
                          <span className="text-lg font-semibold text-white">
                            {connectedEntity?.name?.charAt(0) || '?'}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{connectedEntity?.name || 'Unknown'}</p>
                          <p className="text-xs text-slate-500 capitalize">{conn.relationship_type.replace('_', ' ')}</p>
                          {conn.notes && <p className="text-xs text-slate-500 mt-1">{conn.notes}</p>}
                        </div>
                        <Badge variant="outline" className="border-slate-600 text-slate-400">
                          Strength: {conn.strength}/5
                        </Badge>
                      </div>
                    );
                  })}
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

        {/* DEALS TAB */}
        {isCompanyOrFund && (
          <TabsContent value="deals">
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="p-6">
                {deals.length > 0 ? (
                  <div className="space-y-4">
                    {deals.map((deal) => (
                      <div 
                        key={deal.deal_id} 
                        className="flex items-center gap-4 p-4 rounded-lg bg-slate-800/30 cursor-pointer hover:bg-slate-800/50"
                        onClick={() => navigate(`/deals/${deal.deal_id}/score`)}
                      >
                        <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                          <Briefcase className="w-5 h-5 text-teal-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{deal.name}</p>
                          <p className="text-xs text-slate-500">{deal.stage?.replace('_', ' ')} • {deal.pipeline_stage?.replace('_', ' ')}</p>
                        </div>
                        <div className="text-right">
                          {deal.amount && <p className="text-sm text-teal-400">{deal.currency} {deal.amount.toLocaleString()}</p>}
                          {deal.total_score && <p className="text-xs text-slate-500">Score: {deal.total_score.toFixed(1)}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No deals linked to this entity</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* DOCUMENTS TAB */}
        {isCompanyOrFund && (
          <TabsContent value="documents">
            <Card className="bg-slate-900/50 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-white">Documents & Notes</CardTitle>
                <Button size="sm" onClick={() => setShowDocumentModal(true)} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </CardHeader>
              <CardContent>
                {documents.length > 0 ? (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc.document_id} className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge variant="secondary" className="bg-slate-700 capitalize">{doc.document_type}</Badge>
                          <span className="text-xs text-slate-500">{new Date(doc.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm font-medium text-white">{doc.title}</p>
                        {doc.content && <p className="text-sm text-slate-400 mt-2">{doc.content}</p>}
                        {doc.file_url && (
                          <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-400 hover:underline mt-2 inline-block">
                            View File
                          </a>
                        )}
                        {doc.external_url && (
                          <a href={doc.external_url} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-400 hover:underline mt-2 inline-block">
                            External Link
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No documents yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <AddConnectionModal
        open={showConnectionModal}
        onClose={() => setShowConnectionModal(false)}
        currentEntityId={id}
        allEntities={allEntities}
        onCreated={fetchEntityData}
      />

      <AddDocumentModal
        open={showDocumentModal}
        onClose={() => setShowDocumentModal(false)}
        entityId={id}
        onCreated={fetchEntityData}
      />
    </div>
  );
};

// ============== ADD DOCUMENT MODAL ==============
const AddDocumentModal = ({ open, onClose, entityId, onCreated }) => {
  const [documentType, setDocumentType] = useState('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title) {
      toast.error('Title is required');
      return;
    }
    setLoading(true);
    try {
      await api.post(`/entities/${entityId}/documents`, {
        entity_id: entityId,
        document_type: documentType,
        title,
        content: content || null,
        external_url: externalUrl || null
      });
      toast.success('Document added');
      setTitle('');
      setContent('');
      setExternalUrl('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to add document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Add Document</DialogTitle>
          <DialogDescription className="text-slate-400">Add notes, transcripts, or links</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Type</label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="note" className="text-white">Note</SelectItem>
                <SelectItem value="transcript" className="text-white">Transcript</SelectItem>
                <SelectItem value="email" className="text-white">Email</SelectItem>
                <SelectItem value="link" className="text-white">External Link</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Title *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Document title" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
          {documentType === 'link' ? (
            <div className="space-y-2">
              <label className="text-sm text-slate-400">URL</label>
              <Input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://..." className="bg-slate-950/50 border-slate-700 text-white" />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Content</label>
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Enter content..." rows={6} className="bg-slate-950/50 border-slate-700 text-white" />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !title} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== ADD CONNECTION MODAL ==============
const AddConnectionModal = ({ open, onClose, currentEntityId, allEntities, onCreated }) => {
  const [targetEntityId, setTargetEntityId] = useState('');
  const [relationshipType, setRelationshipType] = useState('knows');
  const [strength, setStrength] = useState(3);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const relationshipTypes = [
    'knows', 'investor_in', 'advisor_to', 'founder_of', 'director_of', 
    'works_at', 'mentor_to', 'partner_of', 'board_member_of', 'employed_by'
  ];

  const handleSubmit = async () => {
    if (!targetEntityId) {
      toast.error('Please select an entity to connect');
      return;
    }

    setLoading(true);
    try {
      await api.post('/connections', {
        from_entity_id: currentEntityId,
        to_entity_id: targetEntityId,
        relationship_type: relationshipType,
        strength,
        notes
      });
      toast.success('Connection created!');
      setTargetEntityId('');
      setNotes('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create connection');
    } finally {
      setLoading(false);
    }
  };

  const availableEntities = allEntities.filter(e => e.entity_id !== currentEntityId);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Add Connection</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Connect to</label>
            <Select value={targetEntityId} onValueChange={setTargetEntityId}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                <SelectValue placeholder="Select entity" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700 max-h-60">
                {availableEntities.map(entity => (
                  <SelectItem key={entity.entity_id} value={entity.entity_id} className="text-white">
                    {entity.name} ({entity.entity_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Relationship Type</label>
            <Select value={relationshipType} onValueChange={setRelationshipType}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                {relationshipTypes.map(type => (
                  <SelectItem key={type} value={type} className="text-white capitalize">
                    {type.replace('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Connection Strength: {strength}/5</label>
            <input
              type="range"
              min="1"
              max="5"
              value={strength}
              onChange={(e) => setStrength(parseInt(e.target.value))}
              className="w-full accent-teal-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Notes (optional)</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add context about this connection..."
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !targetEntityId}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950"
          >
            {loading ? 'Creating...' : 'Create Connection'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== NETWORK PAGE ==============
const NetworkPage = () => {
  const [entities, setEntities] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const navigate = useNavigate();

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

  const getConnectedEntities = (entityId) => {
    const entityConnections = connections.filter(c => 
      c.from_entity_id === entityId || c.to_entity_id === entityId
    );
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

        <Card className="lg:col-span-2 bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white text-lg">
              {selectedEntity ? `${selectedEntity.name}'s Connections` : 'Select an Entity'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedEntity ? (
              <div className="space-y-4">
                <div className="flex justify-center mb-8">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-500 flex items-center justify-center">
                    <span className="text-2xl font-bold text-slate-950">
                      {selectedEntity.name.charAt(0)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {getConnectedEntities(selectedEntity.entity_id).map(entity => (
                    <Card 
                      key={entity.entity_id}
                      className="bg-slate-800/50 border-slate-700 cursor-pointer hover:border-teal-500/30"
                      onClick={() => setSelectedEntity(entity)}
                    >
                      <CardContent className="p-4 text-center">
                        <div className="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center mx-auto mb-2">
                          <span className="text-lg font-semibold text-white">{entity.name.charAt(0)}</span>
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
                    <Button 
                      onClick={() => navigate(`/people/${selectedEntity.entity_id}`)}
                      variant="outline"
                      className="mt-4 border-slate-700 text-slate-300"
                    >
                      Add Connection
                    </Button>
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

// ============== AI INSIGHTS PAGE ==============
const AIInsightsPage = () => {
  const [matchSuggestions, setMatchSuggestions] = useState([]);
  const [scanResults, setScanResults] = useState(null);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingScan, setLoadingScan] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMatchSuggestions();
  }, []);

  const fetchMatchSuggestions = async () => {
    try {
      const response = await api.get('/ai/match-suggestions');
      setMatchSuggestions(response.data);
    } catch (error) {
      toast.error('Failed to load match suggestions');
    } finally {
      setLoadingMatches(false);
    }
  };

  const runScan = async () => {
    setLoadingScan(true);
    try {
      const response = await api.post('/ai/scan-changes');
      setScanResults(response.data);
      toast.success('Scan complete!');
    } catch (error) {
      toast.error('Scan failed');
    } finally {
      setLoadingScan(false);
    }
  };

  return (
    <div className="p-8" data-testid="insights-page">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
          <Zap className="w-8 h-8 text-teal-400" />
          AI Insights
        </h1>
        <p className="text-slate-400 mt-1">AI-powered matching and portfolio analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Match Suggestions */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-400" />
              Smart Matches
            </CardTitle>
            <CardDescription className="text-slate-400">
              AI-suggested connections between people and opportunities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {loadingMatches ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-32 bg-slate-800" />)}
                </div>
              ) : matchSuggestions.length > 0 ? (
                <div className="space-y-4">
                  {matchSuggestions.map((match, i) => (
                    <div key={i} className="p-4 rounded-lg bg-slate-800/30 border border-slate-700">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge className="bg-indigo-500/20 text-indigo-400 capitalize">
                          {match.match_type.replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" className="border-slate-600 text-slate-400">
                          {Math.round(match.confidence * 100)}% match
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex-1 p-2 rounded-lg bg-slate-800/50 text-center">
                          <p className="font-medium text-white text-sm">{match.entity_a?.name}</p>
                          <p className="text-xs text-slate-500 capitalize">{match.entity_a?.entity_type}</p>
                        </div>
                        <ArrowRight className="w-5 h-5 text-teal-400" />
                        <div className="flex-1 p-2 rounded-lg bg-slate-800/50 text-center">
                          <p className="font-medium text-white text-sm">{match.entity_b?.name}</p>
                          <p className="text-xs text-slate-500 capitalize">{match.entity_b?.entity_type}</p>
                        </div>
                      </div>
                      
                      <p className="text-sm text-slate-400 mb-3">{match.reason}</p>
                      
                      {match.action_items?.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-slate-500 uppercase">Action Items</p>
                          {match.action_items.map((item, j) => (
                            <div key={j} className="flex items-start gap-2 text-sm text-slate-400">
                              <CheckCircle2 className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                              {item}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No match suggestions yet</p>
                  <p className="text-sm mt-2">Add more people and projects to get AI-powered matches</p>
                </div>
              )}
            </ScrollArea>
            <Button 
              onClick={fetchMatchSuggestions}
              variant="outline"
              className="w-full mt-4 border-slate-700 text-slate-300"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Suggestions
            </Button>
          </CardContent>
        </Card>

        {/* Portfolio Scan */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white font-['Outfit'] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              Portfolio Scanner
            </CardTitle>
            <CardDescription className="text-slate-400">
              AI analysis of recent changes and recommended actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!scanResults ? (
              <div className="text-center py-12">
                <Sparkles className="w-16 h-16 mx-auto mb-4 text-slate-700" />
                <p className="text-slate-400 mb-4">Scan your portfolio for insights</p>
                <Button 
                  onClick={runScan}
                  disabled={loadingScan}
                  className="bg-teal-500 hover:bg-teal-400 text-slate-950"
                >
                  {loadingScan ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Run AI Scan
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="p-4 rounded-lg bg-teal-500/10 border border-teal-500/20">
                    <h4 className="text-sm font-medium text-teal-300 mb-2">Executive Summary</h4>
                    <p className="text-sm text-slate-300">{scanResults.summary}</p>
                  </div>

                  {/* Key Changes */}
                  {scanResults.key_changes?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-slate-400 mb-2 uppercase tracking-wider">Key Changes</h4>
                      <div className="space-y-2">
                        {scanResults.key_changes.map((change, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-slate-300">
                            <ChevronRight className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                            {change}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Items */}
                  {scanResults.action_items?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-slate-400 mb-2 uppercase tracking-wider">Recommended Actions</h4>
                      <div className="space-y-2">
                        {scanResults.action_items.map((action, i) => (
                          <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-slate-800/30 border border-slate-700">
                            <Badge 
                              className={`flex-shrink-0 ${
                                action.priority === 'high' ? 'bg-rose-500/20 text-rose-400' :
                                action.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-slate-500/20 text-slate-400'
                              }`}
                            >
                              {action.priority}
                            </Badge>
                            <div>
                              <p className="text-sm text-slate-300">{action.item}</p>
                              {action.entity && (
                                <p className="text-xs text-slate-500 mt-1">Related: {action.entity}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Alerts */}
                  {scanResults.alerts?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-rose-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Alerts
                      </h4>
                      <div className="space-y-2">
                        {scanResults.alerts.map((alert, i) => (
                          <div key={i} className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-sm text-rose-300">
                            {alert}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}
            {scanResults && (
              <Button 
                onClick={runScan}
                disabled={loadingScan}
                variant="outline"
                className="w-full mt-4 border-slate-700 text-slate-300"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loadingScan ? 'animate-spin' : ''}`} />
                Run New Scan
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ============== MEETINGS PAGE ==============
const MeetingsPage = () => {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [entities, setEntities] = useState([]);
  const [settings, setSettings] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMeetings();
    fetchEntities();
    fetchSettings();
  }, []);

  const fetchMeetings = async () => {
    try {
      const response = await api.get('/meetings');
      setMeetings(response.data);
    } catch (error) {
      toast.error('Failed to load meetings');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {}
  };

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      setSettings(response.data);
    } catch (error) {}
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft': return 'bg-slate-500/20 text-slate-400';
      case 'reviewing': return 'bg-amber-500/20 text-amber-400';
      case 'approved': return 'bg-emerald-500/20 text-emerald-400';
      case 'archived': return 'bg-slate-600/20 text-slate-500';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div className="p-8" data-testid="meetings-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Video className="w-8 h-8 text-teal-400" />
            Meetings & Recordings
          </h1>
          <p className="text-slate-400 mt-1">Record, transcribe, and summarize meetings</p>
        </div>
        <div className="flex gap-3">
          {settings && (
            <Badge variant="outline" className="border-slate-600 text-slate-400">
              Auto-delete: {settings.auto_delete_enabled ? `${settings.auto_delete_days} days` : 'Off'}
            </Badge>
          )}
          <Button 
            onClick={() => setShowCreate(true)}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Recording
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <Skeleton key={i} className="h-48 bg-slate-800" />)}
        </div>
      ) : meetings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meetings.map((meeting, i) => (
            <motion.div
              key={meeting.meeting_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card 
                className="bg-slate-900/50 border-slate-800 hover:border-teal-500/30 transition-all cursor-pointer"
                onClick={() => setSelectedMeeting(meeting)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center">
                      <Video className="w-6 h-6 text-teal-400" />
                    </div>
                    <Badge className={getStatusColor(meeting.status)}>
                      {meeting.status}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{meeting.title}</h3>
                  <p className="text-sm text-slate-400 line-clamp-2 mb-4">
                    {meeting.description || 'No description'}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3 h-3" />
                    {new Date(meeting.created_at).toLocaleDateString()}
                    {meeting.transcription && (
                      <Badge variant="outline" className="text-xs border-slate-600 ml-2">
                        Has transcription
                      </Badge>
                    )}
                    {meeting.ai_summary && (
                      <Badge variant="outline" className="text-xs border-teal-500/50 text-teal-400">
                        Summarized
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-500">
          <Video className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">No meetings yet</p>
          <p className="text-sm mt-2">Record a meeting or voice memo to get started</p>
        </div>
      )}

      <CreateMeetingModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        entities={entities}
        onCreated={fetchMeetings}
      />

      {selectedMeeting && (
        <MeetingDetailModal
          meeting={selectedMeeting}
          entities={entities}
          onClose={() => setSelectedMeeting(null)}
          onUpdated={() => {
            fetchMeetings();
            setSelectedMeeting(null);
          }}
        />
      )}
    </div>
  );
};

// ============== CREATE MEETING MODAL ==============
const CreateMeetingModal = ({ open, onClose, entities, onCreated }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [meetingType, setMeetingType] = useState('meeting');
  const [selectedEntities, setSelectedEntities] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
        clearInterval(timerRef.current);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(t => t + 1);
      }, 1000);
    } catch (error) {
      toast.error('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    setLoading(true);
    try {
      // Create meeting
      const meetingRes = await api.post('/meetings', {
        title,
        description,
        meeting_type: meetingType,
        entity_ids: selectedEntities
      });

      const meetingId = meetingRes.data.meeting_id;

      // If we have audio, transcribe it
      if (audioBlob) {
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');
        
        toast.info('Transcribing audio...');
        await api.post(`/meetings/${meetingId}/transcribe`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        toast.info('Generating AI summary...');
        await api.post(`/meetings/${meetingId}/summarize`);
      }

      toast.success('Meeting created!');
      setTitle('');
      setDescription('');
      setSelectedEntities([]);
      setAudioBlob(null);
      setRecordingTime(0);
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">New Recording</DialogTitle>
          <DialogDescription className="text-slate-400">
            Record a meeting or voice memo for transcription
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Type</label>
            <Select value={meetingType} onValueChange={setMeetingType}>
              <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="meeting" className="text-white">Meeting</SelectItem>
                <SelectItem value="voice_memo" className="text-white">Voice Memo</SelectItem>
                <SelectItem value="call" className="text-white">Phone Call</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Description (optional)</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this recording about?"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Related Entities (optional)</label>
            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700 max-h-24 overflow-y-auto">
              {entities.slice(0, 20).map(e => (
                <Badge
                  key={e.entity_id}
                  variant={selectedEntities.includes(e.entity_id) ? "default" : "outline"}
                  className={`cursor-pointer ${
                    selectedEntities.includes(e.entity_id) 
                      ? 'bg-teal-500 text-slate-950' 
                      : 'border-slate-600 text-slate-400'
                  }`}
                  onClick={() => setSelectedEntities(prev => 
                    prev.includes(e.entity_id) 
                      ? prev.filter(id => id !== e.entity_id)
                      : [...prev, e.entity_id]
                  )}
                >
                  {e.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Recording section */}
          <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700">
            <div className="flex flex-col items-center">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={loading}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                  isRecording 
                    ? 'bg-red-500 animate-pulse' 
                    : audioBlob
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-tr from-teal-500 to-indigo-500 hover:scale-105'
                }`}
              >
                {isRecording ? (
                  <StopCircle className="w-10 h-10 text-white" />
                ) : audioBlob ? (
                  <CheckCircle2 className="w-10 h-10 text-white" />
                ) : (
                  <Mic className="w-10 h-10 text-slate-950" />
                )}
              </button>
              
              <p className="mt-4 text-2xl font-mono text-white">{formatTime(recordingTime)}</p>
              <p className="text-sm text-slate-400 mt-2">
                {isRecording 
                  ? 'Recording... Click to stop' 
                  : audioBlob 
                    ? 'Recording complete!'
                    : 'Click to start recording'}
              </p>
              
              {audioBlob && !isRecording && (
                <Button
                  onClick={() => { setAudioBlob(null); setRecordingTime(0); }}
                  variant="ghost"
                  className="mt-2 text-slate-400"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Discard recording
                </Button>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !title.trim()}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {audioBlob ? 'Save & Transcribe' : 'Save'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== MEETING DETAIL MODAL ==============
const MeetingDetailModal = ({ meeting, entities, onClose, onUpdated }) => {
  const [editedSummary, setEditedSummary] = useState(meeting.edited_summary || meeting.ai_summary || '');
  const [loading, setLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleUploadAudio = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      toast.info('Transcribing audio...');
      await api.post(`/meetings/${meeting.meeting_id}/transcribe`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.info('Generating AI summary...');
      await api.post(`/meetings/${meeting.meeting_id}/summarize`);

      toast.success('Transcription complete!');
      onUpdated();
    } catch (error) {
      toast.error('Failed to process audio');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateSummary = async () => {
    setLoading(true);
    try {
      await api.post(`/meetings/${meeting.meeting_id}/summarize`);
      toast.success('Summary generated!');
      onUpdated();
    } catch (error) {
      toast.error('Failed to generate summary');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    try {
      await api.post(`/meetings/${meeting.meeting_id}/approve`, null, {
        params: { edited_summary: editedSummary }
      });
      toast.success('Meeting approved! Transcription deleted.');
      onUpdated();
    } catch (error) {
      toast.error('Failed to approve');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this meeting?')) return;
    
    try {
      await api.delete(`/meetings/${meeting.meeting_id}`);
      toast.success('Meeting deleted');
      onUpdated();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const relatedEntities = entities.filter(e => meeting.entity_ids?.includes(e.entity_id));

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-white font-['Outfit']">{meeting.title}</DialogTitle>
            <Badge className={`${
              meeting.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
              meeting.status === 'reviewing' ? 'bg-amber-500/20 text-amber-400' :
              'bg-slate-500/20 text-slate-400'
            }`}>
              {meeting.status}
            </Badge>
          </div>
          {meeting.description && (
            <DialogDescription className="text-slate-400">{meeting.description}</DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Related entities */}
          {relatedEntities.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {relatedEntities.map(e => (
                <Badge key={e.entity_id} variant="secondary" className="bg-slate-700">
                  {e.name}
                </Badge>
              ))}
            </div>
          )}

          {/* Upload audio if no transcription */}
          {!meeting.transcription && !meeting.ai_summary && (
            <div className="p-6 rounded-xl bg-slate-800/50 border border-dashed border-slate-700 text-center">
              <Upload className="w-12 h-12 mx-auto text-slate-500 mb-4" />
              <p className="text-slate-400 mb-4">Upload an audio file to transcribe</p>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleUploadAudio}
                  className="hidden"
                />
                <Button disabled={isUploading} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
                  {isUploading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                  ) : (
                    <><Upload className="w-4 h-4 mr-2" /> Upload Audio</>
                  )}
                </Button>
              </label>
            </div>
          )}

          {/* Transcription (if exists and not approved) */}
          {meeting.transcription && meeting.status !== 'approved' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm text-slate-400">Transcription</label>
                <Badge variant="outline" className="text-xs border-amber-500/50 text-amber-400">
                  Will auto-delete after review
                </Badge>
              </div>
              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700 max-h-40 overflow-y-auto">
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{meeting.transcription}</p>
              </div>
            </div>
          )}

          {/* AI Summary */}
          {meeting.ai_summary && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-400" />
                <label className="text-sm text-slate-400">AI Summary</label>
              </div>
              <Textarea
                value={editedSummary}
                onChange={(e) => setEditedSummary(e.target.value)}
                className="min-h-[200px] bg-slate-950/50 border-slate-700 text-white"
                placeholder="Edit the summary if needed..."
              />
              <p className="text-xs text-slate-500">
                Edit the summary as needed. Once approved, the transcription will be deleted.
              </p>
            </div>
          )}

          {/* Generate summary button */}
          {meeting.transcription && !meeting.ai_summary && (
            <Button
              onClick={handleGenerateSummary}
              disabled={loading}
              className="w-full bg-indigo-500 hover:bg-indigo-400 text-white"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" /> Generate AI Summary</>
              )}
            </Button>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={handleDelete} className="text-red-400">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
          <div className="flex-1" />
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Close</Button>
          {meeting.ai_summary && meeting.status !== 'approved' && (
            <Button 
              onClick={handleApprove}
              disabled={loading}
              className="bg-emerald-500 hover:bg-emerald-400 text-white"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Approving...</>
              ) : (
                <><CheckCircle2 className="w-4 h-4 mr-2" /> Approve & Delete Transcription</>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== DEALS PAGE (Hub) ==============
const DealsPage = () => {
  const navigate = useNavigate();
  const [deals, setDeals] = useState([]);
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterStage, setFilterStage] = useState('all');
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchDeals();
    fetchEntities();
    fetchAnalytics();
  }, []);

  const fetchDeals = async () => {
    try {
      const response = await api.get('/deals');
      setDeals(response.data);
    } catch (error) {
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {}
  };

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/deals/analytics/summary');
      setAnalytics(response.data);
    } catch (error) {}
  };

  const getPipelineStageColor = (stage) => {
    const found = PIPELINE_STAGES.find(s => s.id === stage);
    return found ? found.color : '#64748B';
  };

  const getPipelineStageLabel = (stage) => {
    const found = PIPELINE_STAGES.find(s => s.id === stage);
    return found ? found.label : stage;
  };

  const funds = entities.filter(e => e.entity_type === 'fund');
  const startups = entities.filter(e => e.entity_type === 'startup');
  const people = entities.filter(e => ['investor', 'expert', 'director', 'adviser'].includes(e.entity_type));

  const filteredDeals = filterStage === 'all' 
    ? deals 
    : deals.filter(d => d.pipeline_stage === filterStage);

  return (
    <div className="p-8" data-testid="deals-page">
      {/* Header with Navigation */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-teal-400" />
            Deals & Investments
          </h1>
          <p className="text-slate-400 mt-1">Track portfolio investments through your deal pipeline</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => navigate('/deals/pipeline')}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <Kanban className="w-4 h-4 mr-2" />
            Pipeline Board
          </Button>
          <Button 
            variant="outline"
            onClick={() => navigate('/deals/analytics')}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </Button>
          <Button 
            onClick={() => setShowCreate(true)}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Deal
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-teal-500/20 flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{analytics.overview?.total_deals || 0}</p>
                  <p className="text-xs text-slate-400">Total Deals</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Target className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{analytics.overview?.active_pipeline || 0}</p>
                  <p className="text-xs text-slate-400">Active Pipeline</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{analytics.overview?.completed_deals || 0}</p>
                  <p className="text-xs text-slate-400">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">
                    ${((analytics.overview?.total_pipeline_value || 0) / 1000000).toFixed(1)}M
                  </p>
                  <p className="text-xs text-slate-400">Pipeline Value</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-4 mb-6">
        <Select value={filterStage} onValueChange={setFilterStage}>
          <SelectTrigger className="w-64 bg-slate-900/50 border-slate-700 text-white">
            <SelectValue placeholder="Filter by stage" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-700">
            <SelectItem value="all" className="text-white">All Stages</SelectItem>
            {PIPELINE_STAGES.map(stage => (
              <SelectItem key={stage.id} value={stage.id} className="text-white">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: stage.color }} />
                  {stage.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Deals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <Skeleton key={i} className="h-48 bg-slate-800" />)}
        </div>
      ) : filteredDeals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDeals.map((deal, i) => (
            <motion.div
              key={deal.deal_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="bg-slate-900/50 border-slate-800 hover:border-teal-500/30 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center">
                      <Briefcase className="w-6 h-6 text-teal-400" />
                    </div>
                    <div className="flex items-center gap-2">
                      {deal.total_score && (
                        <Badge className="bg-indigo-500/20 text-indigo-400">
                          Score: {deal.total_score.toFixed(1)}
                        </Badge>
                      )}
                      <Badge 
                        style={{ backgroundColor: `${getPipelineStageColor(deal.pipeline_stage)}20`, color: getPipelineStageColor(deal.pipeline_stage) }}
                      >
                        {getPipelineStageLabel(deal.pipeline_stage)}
                      </Badge>
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{deal.name}</h3>
                  <div className="space-y-2 text-sm text-slate-400">
                    <p><span className="text-slate-500">Startup:</span> <Link to={`/startups/${deal.startup_id}`} className="text-teal-400 hover:underline">{deal.startup_name}</Link></p>
                    <p><span className="text-slate-500">Fund:</span> {deal.fund_name}</p>
                    <p><span className="text-slate-500">Investment Stage:</span> <span className="capitalize">{deal.stage?.replace('_', ' ')}</span></p>
                    {deal.amount && (
                      <p><span className="text-slate-500">Amount:</span> {deal.currency} {deal.amount.toLocaleString()}</p>
                    )}
                  </div>
                  {deal.team_members?.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-700">
                      <p className="text-xs text-slate-500 mb-2">Deal Team</p>
                      <div className="flex flex-wrap gap-1">
                        {deal.team_members.slice(0, 3).map((memberId, j) => {
                          const member = entities.find(e => e.entity_id === memberId);
                          return member ? (
                            <Badge key={j} variant="outline" className="text-xs border-slate-600 text-slate-400">
                              {member.name}
                            </Badge>
                          ) : null;
                        })}
                        {deal.team_members.length > 3 && (
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-500">
                            +{deal.team_members.length - 3}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="mt-4 pt-4 border-t border-slate-700 flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => navigate(`/deals/${deal.deal_id}/score`)}
                      className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <Target className="w-3 h-3 mr-1" />
                      Score
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => navigate(`/startups/${deal.startup_id}`)}
                      className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-500">
          <Briefcase className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">No deals yet</p>
          <p className="text-sm mt-2">Record your portfolio investments and deal attributions</p>
        </div>
      )}

      <CreateDealModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        funds={funds}
        startups={startups}
        people={people}
        onCreated={() => { fetchDeals(); fetchAnalytics(); }}
      />
    </div>
  );
};

// ============== DRAGGABLE DEAL CARD ==============
const DraggableDealCard = ({ deal, entities }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: deal.deal_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-amber-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-slate-800/80 rounded-lg p-3 mb-2 cursor-grab active:cursor-grabbing border border-slate-700 hover:border-slate-600 transition-all group"
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="w-4 h-4 text-slate-500 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-2 h-2 rounded-full ${getPriorityColor(deal.priority)}`} />
            <h4 className="text-sm font-medium text-white truncate">{deal.name}</h4>
          </div>
          <p className="text-xs text-slate-400 truncate">{deal.startup_name}</p>
          {deal.amount && (
            <p className="text-xs text-teal-400 mt-1">
              {deal.currency} {(deal.amount / 1000).toFixed(0)}K
            </p>
          )}
          {deal.team_members?.length > 0 && (
            <div className="flex -space-x-1 mt-2">
              {deal.team_members.slice(0, 3).map((memberId, j) => {
                const member = entities.find(e => e.entity_id === memberId);
                return member ? (
                  <div key={j} className="w-5 h-5 rounded-full bg-slate-600 border border-slate-800 flex items-center justify-center">
                    <span className="text-[8px] text-white">{member.name?.[0]}</span>
                  </div>
                ) : null;
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============== PIPELINE COLUMN ==============
const PipelineColumn = ({ stage, deals, entities }) => {
  const stageDeals = deals.filter(d => d.pipeline_stage === stage.id);
  const totalValue = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);

  // Make the column a droppable target
  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
  });

  return (
    <div className="flex-shrink-0 w-72">
      <div 
        className="rounded-t-lg p-3 mb-0"
        style={{ backgroundColor: `${stage.color}20` }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stage.color }} />
            <h3 className="text-sm font-semibold text-white">{stage.label}</h3>
          </div>
          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
            {stageDeals.length}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 mt-1">{stage.description}</p>
        {totalValue > 0 && (
          <p className="text-xs text-teal-400 mt-1">
            ${(totalValue / 1000000).toFixed(1)}M pipeline
          </p>
        )}
      </div>
      <div 
        ref={setNodeRef}
        className={`bg-slate-900/50 rounded-b-lg p-2 min-h-[400px] max-h-[600px] overflow-y-auto border border-t-0 transition-all ${
          isOver ? 'border-teal-500 bg-teal-500/10' : 'border-slate-800'
        }`}
      >
        <SortableContext items={stageDeals.map(d => d.deal_id)} strategy={verticalListSortingStrategy}>
          {stageDeals.map(deal => (
            <DraggableDealCard key={deal.deal_id} deal={deal} entities={entities} />
          ))}
        </SortableContext>
        {stageDeals.length === 0 && (
          <div className={`text-center py-8 text-xs ${isOver ? 'text-teal-400' : 'text-slate-500'}`}>
            {isOver ? 'Drop here!' : 'Drop deals here'}
          </div>
        )}
      </div>
    </div>
  );
};

// ============== DEAL PIPELINE PAGE (Kanban) ==============
const DealPipelinePage = () => {
  const navigate = useNavigate();
  const [deals, setDeals] = useState([]);
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [filterStage, setFilterStage] = useState('all');
  const [showCreate, setShowCreate] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    fetchDeals();
    fetchEntities();
  }, []);

  const fetchDeals = async () => {
    try {
      const response = await api.get('/deals');
      setDeals(response.data);
    } catch (error) {
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      const response = await api.get('/entities');
      setEntities(response.data);
    } catch (error) {}
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const draggedDeal = deals.find(d => d.deal_id === active.id);
    if (!draggedDeal) return;

    let targetStage = null;

    // Check if dropped on a column (droppable area)
    const stageMatch = PIPELINE_STAGES.find(s => s.id === over.id);
    if (stageMatch) {
      targetStage = stageMatch.id;
    } else {
      // Check if dropped on another deal card - get its stage
      const overDeal = deals.find(d => d.deal_id === over.id);
      if (overDeal) {
        targetStage = overDeal.pipeline_stage;
      }
    }

    // If no valid target or same stage, do nothing
    if (!targetStage || draggedDeal.pipeline_stage === targetStage) return;

    // Optimistically update UI
    setDeals(prev => prev.map(d => 
      d.deal_id === active.id ? { ...d, pipeline_stage: targetStage } : d
    ));

    // Update backend
    try {
      await api.patch(`/deals/${active.id}/move?pipeline_stage=${targetStage}`);
      toast.success(`Moved to ${PIPELINE_STAGES.find(s => s.id === targetStage)?.label}`);
    } catch (error) {
      toast.error('Failed to update deal stage');
      fetchDeals(); // Revert on error
    }
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeStage = deals.find(d => d.deal_id === active.id)?.pipeline_stage;
    const overDeal = deals.find(d => d.deal_id === over.id);
    const overStage = overDeal?.pipeline_stage;

    if (activeStage !== overStage && overStage) {
      // Show visual feedback
    }
  };

  const activeDeal = activeId ? deals.find(d => d.deal_id === activeId) : null;

  const displayedStages = filterStage === 'all' 
    ? PIPELINE_STAGES 
    : PIPELINE_STAGES.filter(s => s.id === filterStage);

  const funds = entities.filter(e => e.entity_type === 'fund');
  const startups = entities.filter(e => e.entity_type === 'startup');
  const people = entities.filter(e => ['investor', 'expert', 'director', 'adviser'].includes(e.entity_type));

  return (
    <div className="p-8" data-testid="deal-pipeline-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate('/deals')}
              className="text-slate-400 hover:text-white"
            >
              <ArrowRight className="w-4 h-4 mr-1 rotate-180" />
              Back
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Kanban className="w-8 h-8 text-teal-400" />
            Deal Pipeline
          </h1>
          <p className="text-slate-400 mt-1">Drag and drop deals through your investment process</p>
        </div>
        <div className="flex gap-3">
          <Select value={filterStage} onValueChange={setFilterStage}>
            <SelectTrigger className="w-48 bg-slate-900/50 border-slate-700 text-white">
              <SelectValue placeholder="All Stages" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all" className="text-white">All Stages</SelectItem>
              {PIPELINE_STAGES.map(stage => (
                <SelectItem key={stage.id} value={stage.id} className="text-white">
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={() => setShowCreate(true)}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Deal
          </Button>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="flex-shrink-0 w-72">
              <Skeleton className="h-12 bg-slate-800 rounded-t-lg mb-0" />
              <Skeleton className="h-96 bg-slate-900 rounded-b-lg" />
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={rectIntersection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragOver={handleDragOver}
        >
          <div className="flex gap-4 overflow-x-auto pb-4">
            {displayedStages.map(stage => (
              <PipelineColumn
                key={stage.id}
                stage={stage}
                deals={deals}
                entities={entities}
              />
            ))}
          </div>
          <DragOverlay>
            {activeDeal && (
              <div className="bg-slate-800 rounded-lg p-3 border-2 border-teal-500 shadow-xl w-72">
                <h4 className="text-sm font-medium text-white">{activeDeal.name}</h4>
                <p className="text-xs text-slate-400">{activeDeal.startup_name}</p>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      <CreateDealModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        funds={funds}
        startups={startups}
        people={people}
        onCreated={fetchDeals}
      />
    </div>
  );
};

// ============== DEAL ANALYTICS PAGE ==============
const DealAnalyticsPage = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/deals/analytics/summary');
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <Skeleton className="h-12 w-64 bg-slate-800 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 bg-slate-800" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 bg-slate-800" />
          <Skeleton className="h-80 bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-8 text-center text-slate-500">
        <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-30" />
        <p>No analytics data available</p>
      </div>
    );
  }

  // Prepare chart data
  const pipelineChartData = PIPELINE_STAGES.map(stage => ({
    name: stage.label,
    count: analytics.pipeline_distribution?.[stage.id]?.count || 0,
    value: (analytics.pipeline_distribution?.[stage.id]?.total_amount || 0) / 1000000,
    color: stage.color
  }));

  const investmentStageData = Object.entries(analytics.investment_stages || {}).map(([key, val]) => ({
    name: key.replace('_', ' ').toUpperCase(),
    count: val.count,
    value: val.total_amount / 1000000
  }));

  const monthlyTrendData = analytics.monthly_trend || [];

  const dealTypeData = Object.entries(analytics.deal_types || {}).map(([key, val], i) => ({
    name: key.replace('_', ' '),
    value: val.count,
    color: CHART_COLORS[i % CHART_COLORS.length]
  }));

  return (
    <div className="p-8" data-testid="deal-analytics-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate('/deals')}
              className="text-slate-400 hover:text-white"
            >
              <ArrowRight className="w-4 h-4 mr-1 rotate-180" />
              Back
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-teal-400" />
            Deal Analytics
          </h1>
          <p className="text-slate-400 mt-1">Investment trends, pipeline distribution, and fund performance</p>
        </div>
        <Button 
          onClick={fetchAnalytics}
          variant="outline"
          className="border-slate-700 text-slate-300"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-white">{analytics.overview?.total_deals || 0}</p>
            <p className="text-xs text-slate-400">Total Deals</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-400">{analytics.overview?.active_pipeline || 0}</p>
            <p className="text-xs text-slate-400">In Pipeline</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-400">{analytics.overview?.completed_deals || 0}</p>
            <p className="text-xs text-slate-400">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-red-400">{analytics.overview?.lost_deals || 0}</p>
            <p className="text-xs text-slate-400">Lost</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-amber-400">
              ${((analytics.overview?.total_pipeline_value || 0) / 1000000).toFixed(1)}M
            </p>
            <p className="text-xs text-slate-400">Pipeline Value</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-teal-400">
              ${((analytics.overview?.total_invested || 0) / 1000000).toFixed(1)}M
            </p>
            <p className="text-xs text-slate-400">Total Invested</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Pipeline Distribution */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Kanban className="w-5 h-5 text-teal-400" />
              Pipeline Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={pipelineChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={10} width={100} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="count" fill="#14B8A6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Trend */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-teal-400" />
              Deal Activity (12 Months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Line type="monotone" dataKey="deals" stroke="#14B8A6" strokeWidth={2} dot={{ fill: '#14B8A6' }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Investment Stage */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-teal-400" />
              By Investment Stage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={investmentStageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="count" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Deal Types */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-teal-400" />
              Deal Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={dealTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {dealTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Legend 
                  wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Fund Performance */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-teal-400" />
              Fund Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[250px]">
              {analytics.fund_performance?.length > 0 ? (
                <div className="space-y-3">
                  {analytics.fund_performance.map((fund, i) => (
                    <div key={i} className="p-3 bg-slate-800/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white">{fund.name}</span>
                        <Badge className="bg-teal-500/20 text-teal-400">{fund.total_deals} deals</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">Invested:</span>
                          <span className="text-white ml-1">${(fund.total_invested / 1000000).toFixed(1)}M</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Pipeline:</span>
                          <span className="text-amber-400 ml-1">{fund.pipeline_deals}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 text-sm">
                  No fund data yet
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ============== CREATE DEAL MODAL ==============
const CreateDealModal = ({ open, onClose, funds, startups, people, onCreated }) => {
  const [name, setName] = useState('');
  const [fundId, setFundId] = useState('');
  const [startupId, setStartupId] = useState('');
  const [dealType, setDealType] = useState('investment');
  const [stage, setStage] = useState('seed');
  const [pipelineStage, setPipelineStage] = useState('watchlist');
  const [priority, setPriority] = useState('medium');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('NZD');
  const [equityPercentage, setEquityPercentage] = useState('');
  const [notes, setNotes] = useState('');
  const [teamMembers, setTeamMembers] = useState([]);
  const [dealLeadId, setDealLeadId] = useState('');
  const [originationSource, setOriginationSource] = useState('inbound');
  const [referrerName, setReferrerName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name || !fundId || !startupId) {
      toast.error('Please fill in required fields');
      return;
    }

    setLoading(true);
    try {
      await api.post('/deals', {
        name,
        fund_id: fundId,
        startup_id: startupId,
        deal_type: dealType,
        stage,
        pipeline_stage: pipelineStage,
        priority,
        amount: amount ? parseFloat(amount) : null,
        currency,
        equity_percentage: equityPercentage ? parseFloat(equityPercentage) : null,
        notes,
        team_members: teamMembers,
        deal_lead_id: dealLeadId || null,
        origination_source: originationSource,
        referrer_name: referrerName || null
      });
      toast.success('Deal created with connections!');
      setName('');
      setFundId('');
      setStartupId('');
      setAmount('');
      setEquityPercentage('');
      setNotes('');
      setTeamMembers([]);
      setPipelineStage('watchlist');
      setPriority('medium');
      setDealLeadId('');
      setOriginationSource('inbound');
      setReferrerName('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create deal');
    } finally {
      setLoading(false);
    }
  };

  const ORIGINATION_OPTIONS = [
    { value: 'inbound', label: 'Inbound' },
    { value: 'referral_portfolio', label: 'Portfolio Referral' },
    { value: 'referral_investor', label: 'Co-investor Referral' },
    { value: 'referral_network', label: 'Network Referral' },
    { value: 'event', label: 'Event/Conference' },
    { value: 'accelerator', label: 'Accelerator' },
    { value: 'cold_outreach', label: 'Cold Outreach' },
    { value: 'fund_of_funds', label: 'Fund of Funds' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">New Deal / Investment</DialogTitle>
          <DialogDescription className="text-slate-400">
            Create a deal to link funds, startups, and team members
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Deal Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., TechNova Seed Round"
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Fund *</label>
              <Select value={fundId} onValueChange={setFundId}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue placeholder="Select fund" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {funds.map(f => (
                    <SelectItem key={f.entity_id} value={f.entity_id} className="text-white">
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Startup *</label>
              <Select value={startupId} onValueChange={setStartupId}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue placeholder="Select startup" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {startups.map(s => (
                    <SelectItem key={s.entity_id} value={s.entity_id} className="text-white">
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Deal Type</label>
              <Select value={dealType} onValueChange={setDealType}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="investment" className="text-white">Investment</SelectItem>
                  <SelectItem value="follow_on" className="text-white">Follow-on</SelectItem>
                  <SelectItem value="exit" className="text-white">Exit</SelectItem>
                  <SelectItem value="write_off" className="text-white">Write-off</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Investment Stage</label>
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="pre_seed" className="text-white">Pre-Seed</SelectItem>
                  <SelectItem value="seed" className="text-white">Seed</SelectItem>
                  <SelectItem value="series_a" className="text-white">Series A</SelectItem>
                  <SelectItem value="series_b" className="text-white">Series B</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Pipeline Stage</label>
              <Select value={pipelineStage} onValueChange={setPipelineStage}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {PIPELINE_STAGES.map(s => (
                    <SelectItem key={s.id} value={s.id} className="text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Priority</label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="low" className="text-white">Low</SelectItem>
                  <SelectItem value="medium" className="text-white">Medium</SelectItem>
                  <SelectItem value="high" className="text-white">High</SelectItem>
                  <SelectItem value="urgent" className="text-white">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Amount</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1000000"
                className="bg-slate-950/50 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Currency</label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="NZD" className="text-white">NZD</SelectItem>
                  <SelectItem value="USD" className="text-white">USD</SelectItem>
                  <SelectItem value="AUD" className="text-white">AUD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Equity %</label>
              <Input
                type="number"
                value={equityPercentage}
                onChange={(e) => setEquityPercentage(e.target.value)}
                placeholder="10"
                className="bg-slate-950/50 border-slate-700 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Deal Lead</label>
              <Select value={dealLeadId} onValueChange={setDealLeadId}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue placeholder="Select lead" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {people.map(p => (
                    <SelectItem key={p.entity_id} value={p.entity_id} className="text-white">
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Origination Source</label>
              <Select value={originationSource} onValueChange={setOriginationSource}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {ORIGINATION_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value} className="text-white">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {originationSource.startsWith('referral') && (
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Referrer Name</label>
              <Input
                value={referrerName}
                onChange={(e) => setReferrerName(e.target.value)}
                placeholder="Who referred this deal?"
                className="bg-slate-950/50 border-slate-700 text-white"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Deal Team (select people involved)</label>
            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-950/50 border border-slate-700 max-h-24 overflow-y-auto">
              {people.map(p => (
                <Badge
                  key={p.entity_id}
                  variant={teamMembers.includes(p.entity_id) ? "default" : "outline"}
                  className={`cursor-pointer ${
                    teamMembers.includes(p.entity_id) 
                      ? 'bg-indigo-500 text-white' 
                      : 'border-slate-600 text-slate-400'
                  }`}
                  onClick={() => setTeamMembers(prev => 
                    prev.includes(p.entity_id) 
                      ? prev.filter(id => id !== p.entity_id)
                      : [...prev, p.entity_id]
                  )}
                >
                  {p.name}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Deal notes..."
              className="bg-slate-950/50 border-slate-700 text-white"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !name || !fundId || !startupId}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950"
          >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Create Deal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== MARKET DEALS PAGE ==============
const MarketDealsPage = () => {
  const [deals, setDeals] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterStage, setFilterStage] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [dealsRes, analyticsRes] = await Promise.all([
        api.get('/market-deals'),
        api.get('/market-deals/analytics/summary')
      ]);
      setDeals(dealsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      toast.error('Failed to load market deals');
    } finally {
      setLoading(false);
    }
  };

  const filteredDeals = filterStage === 'all' ? deals : deals.filter(d => d.stage === filterStage);

  const topInvestorsData = analytics?.top_investors?.slice(0, 10).map((inv, i) => ({
    name: inv.name?.substring(0, 15) || 'Unknown',
    deals: inv.total_deals
  })) || [];

  return (
    <div className="p-8" data-testid="market-deals-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-teal-400" />
            Market Deals
          </h1>
          <p className="text-slate-400 mt-1">Track deals in the market to analyze investor activity</p>
        </div>
        <Button 
          onClick={() => setShowCreate(true)}
          className="bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Market Deal
        </Button>
      </div>

      {/* Analytics Summary */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-white">{analytics.total_deals}</p>
              <p className="text-xs text-slate-400">Total Market Deals</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-teal-400">
                ${(analytics.total_amount / 1000000).toFixed(1)}M
              </p>
              <p className="text-xs text-slate-400">Total Deal Value</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-indigo-400">
                {analytics.top_investors?.length || 0}
              </p>
              <p className="text-xs text-slate-400">Active Investors</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-400">
                {Object.keys(analytics.stage_distribution || {}).length}
              </p>
              <p className="text-xs text-slate-400">Stages Tracked</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Investors Chart */}
      {analytics?.top_investors?.length > 0 && (
        <Card className="bg-slate-900/50 border-slate-800 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-teal-400" />
              Most Active Investors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={topInvestorsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={10} width={120} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="deals" fill="#14B8A6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filter */}
      <div className="flex gap-4 mb-6">
        <Select value={filterStage} onValueChange={setFilterStage}>
          <SelectTrigger className="w-48 bg-slate-900/50 border-slate-700 text-white">
            <SelectValue placeholder="Filter by stage" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-700">
            <SelectItem value="all" className="text-white">All Stages</SelectItem>
            <SelectItem value="pre_seed" className="text-white">Pre-Seed</SelectItem>
            <SelectItem value="seed" className="text-white">Seed</SelectItem>
            <SelectItem value="series_a" className="text-white">Series A</SelectItem>
            <SelectItem value="series_b" className="text-white">Series B</SelectItem>
            <SelectItem value="series_c" className="text-white">Series C+</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Deals Table */}
      {loading ? (
        <Skeleton className="h-96 bg-slate-800" />
      ) : (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-800/50">
                  <tr>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Company</th>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Investors</th>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Stage</th>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Amount</th>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Sector</th>
                    <th className="text-left p-4 text-xs text-slate-400 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDeals.map((deal) => (
                    <tr key={deal.market_deal_id} className="border-t border-slate-800 hover:bg-slate-800/30">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-slate-400" />
                          </div>
                          <span className="text-sm text-white font-medium">{deal.company_name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {deal.investor_names?.slice(0, 2).map((inv, i) => (
                            <Badge key={i} variant="outline" className="text-xs border-slate-600 text-slate-400">
                              {inv}
                            </Badge>
                          ))}
                          {deal.investor_names?.length > 2 && (
                            <Badge variant="outline" className="text-xs border-slate-600 text-slate-500">
                              +{deal.investor_names.length - 2}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className="bg-indigo-500/20 text-indigo-400 capitalize">
                          {deal.stage?.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="p-4 text-sm text-slate-300">
                        {deal.amount ? `${deal.currency} ${deal.amount.toLocaleString()}` : '-'}
                      </td>
                      <td className="p-4 text-sm text-slate-400">{deal.sector || '-'}</td>
                      <td className="p-4 text-sm text-slate-500">
                        {deal.deal_date ? new Date(deal.deal_date).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredDeals.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>No market deals recorded yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <CreateMarketDealModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={fetchData} />
    </div>
  );
};

// ============== CREATE MARKET DEAL MODAL ==============
const CreateMarketDealModal = ({ open, onClose, onCreated }) => {
  const [companyName, setCompanyName] = useState('');
  const [investors, setInvestors] = useState('');
  const [leadInvestor, setLeadInvestor] = useState('');
  const [stage, setStage] = useState('seed');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('NZD');
  const [sector, setSector] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!companyName) {
      toast.error('Company name is required');
      return;
    }
    setLoading(true);
    try {
      await api.post('/market-deals', {
        company_name: companyName,
        investor_names: investors.split(',').map(i => i.trim()).filter(Boolean),
        lead_investor: leadInvestor,
        stage,
        amount: amount ? parseFloat(amount) : null,
        currency,
        sector,
        source,
        notes,
        deal_date: new Date().toISOString()
      });
      toast.success('Market deal added');
      setCompanyName('');
      setInvestors('');
      setLeadInvestor('');
      setAmount('');
      setSector('');
      setSource('');
      setNotes('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to add deal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Add Market Deal</DialogTitle>
          <DialogDescription className="text-slate-400">
            Record a deal in the market for competitive intelligence
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Company Name *</label>
            <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g., TechStartup Inc" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Lead Investor</label>
              <Input value={leadInvestor} onChange={(e) => setLeadInvestor(e.target.value)} placeholder="e.g., Sequoia" className="bg-slate-950/50 border-slate-700 text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Stage</label>
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="pre_seed" className="text-white">Pre-Seed</SelectItem>
                  <SelectItem value="seed" className="text-white">Seed</SelectItem>
                  <SelectItem value="series_a" className="text-white">Series A</SelectItem>
                  <SelectItem value="series_b" className="text-white">Series B</SelectItem>
                  <SelectItem value="series_c" className="text-white">Series C+</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Other Investors (comma separated)</label>
            <Input value={investors} onChange={(e) => setInvestors(e.target.value)} placeholder="e.g., a16z, Founders Fund" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Amount</label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1000000" className="bg-slate-950/50 border-slate-700 text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Currency</label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="NZD" className="text-white">NZD</SelectItem>
                  <SelectItem value="USD" className="text-white">USD</SelectItem>
                  <SelectItem value="AUD" className="text-white">AUD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Sector</label>
              <Input value={sector} onChange={(e) => setSector(e.target.value)} placeholder="e.g., Fintech" className="bg-slate-950/50 border-slate-700 text-white" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Source</label>
            <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g., TechCrunch, LinkedIn" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Notes</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes..." className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !companyName} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Add Deal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== DEAL SCORING PAGE ==============
const DealScoringPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deal, setDeal] = useState(null);
  const [scoreHistory, setScoreHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Score states
  const [foundersScore, setFoundersScore] = useState(5);
  const [productScore, setProductScore] = useState(5);
  const [tractionScore, setTractionScore] = useState(5);
  const [moatScore, setMoatScore] = useState(5);
  const [esgScore, setEsgScore] = useState(5);
  const [marketScore, setMarketScore] = useState(5);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [dealRes, historyRes] = await Promise.all([
        api.get(`/deals/${id}`),
        api.get(`/deals/${id}/score-history`)
      ]);
      setDeal(dealRes.data);
      setScoreHistory(historyRes.data);
      
      // Set current scores if they exist
      if (dealRes.data.founders_score) setFoundersScore(dealRes.data.founders_score);
      if (dealRes.data.product_score) setProductScore(dealRes.data.product_score);
      if (dealRes.data.traction_score) setTractionScore(dealRes.data.traction_score);
      if (dealRes.data.moat_score) setMoatScore(dealRes.data.moat_score);
      if (dealRes.data.esg_score) setEsgScore(dealRes.data.esg_score);
      if (dealRes.data.market_score) setMarketScore(dealRes.data.market_score);
    } catch (error) {
      toast.error('Failed to load deal');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveScore = async () => {
    setSaving(true);
    try {
      await api.post(`/deals/${id}/score`, {
        deal_id: id,
        founders_score: foundersScore,
        product_score: productScore,
        traction_score: tractionScore,
        moat_score: moatScore,
        esg_score: esgScore,
        market_score: marketScore,
        notes
      });
      toast.success('Score saved');
      setNotes('');
      fetchData();
    } catch (error) {
      toast.error('Failed to save score');
    } finally {
      setSaving(false);
    }
  };

  const totalScore = ((foundersScore + productScore + tractionScore + moatScore + esgScore + marketScore) / 6).toFixed(1);

  const scoreCategories = [
    { name: 'Founders', value: foundersScore, setter: setFoundersScore, color: '#14B8A6' },
    { name: 'Product', value: productScore, setter: setProductScore, color: '#6366F1' },
    { name: 'Traction', value: tractionScore, setter: setTractionScore, color: '#F59E0B' },
    { name: 'Moat', value: moatScore, setter: setMoatScore, color: '#10B981' },
    { name: 'ESG', value: esgScore, setter: setEsgScore, color: '#8B5CF6' },
    { name: 'Market', value: marketScore, setter: setMarketScore, color: '#3B82F6' },
  ];

  const radarData = scoreCategories.map(cat => ({
    subject: cat.name,
    score: cat.value,
    fullMark: 10
  }));

  if (loading) return <div className="p-8"><Skeleton className="h-96 bg-slate-800" /></div>;
  if (!deal) return null;

  return (
    <div className="p-8" data-testid="deal-scoring-page">
      <div className="flex items-center gap-3 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/deals')} className="text-slate-400 hover:text-white">
          <ArrowRight className="w-4 h-4 mr-1 rotate-180" /> Back
        </Button>
      </div>
      
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit']">{deal.name}</h1>
          <p className="text-slate-400 mt-1">{deal.startup_name} • Score Assessment</p>
        </div>
        <div className="text-right">
          <p className="text-4xl font-bold text-teal-400">{totalScore}</p>
          <p className="text-sm text-slate-400">Overall Score</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Score Input */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Score Assessment</CardTitle>
            <CardDescription className="text-slate-400">Rate each dimension from 1-10</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {scoreCategories.map((cat) => (
              <div key={cat.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-slate-400">{cat.name}</label>
                  <span className="text-lg font-bold" style={{ color: cat.color }}>{cat.value}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={cat.value}
                  onChange={(e) => cat.setter(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: cat.color }}
                />
              </div>
            ))}
            
            <div className="space-y-2 pt-4">
              <label className="text-sm text-slate-400">Assessment Notes</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why did you give these scores? What changed?"
                className="bg-slate-950/50 border-slate-700 text-white"
              />
            </div>
            
            <Button onClick={handleSaveScore} disabled={saving} className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950">
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Score
            </Button>
          </CardContent>
        </Card>

        {/* Score History */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Score History</CardTitle>
            <CardDescription className="text-slate-400">Track how scores change over time</CardDescription>
          </CardHeader>
          <CardContent>
            {scoreHistory.length > 0 ? (
              <div className="space-y-4">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={scoreHistory.slice().reverse()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="created_at" tickFormatter={(v) => new Date(v).toLocaleDateString()} stroke="#94A3B8" fontSize={10} />
                    <YAxis domain={[0, 10]} stroke="#94A3B8" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }} />
                    <Line type="monotone" dataKey="total_score" stroke="#14B8A6" strokeWidth={2} dot={{ fill: '#14B8A6' }} name="Total" />
                  </LineChart>
                </ResponsiveContainer>
                
                <ScrollArea className="h-[200px]">
                  <div className="space-y-2">
                    {scoreHistory.map((score) => (
                      <div key={score.score_id} className="p-3 bg-slate-800/50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-lg font-bold text-teal-400">{score.total_score?.toFixed(1)}</span>
                          <span className="text-xs text-slate-500">{new Date(score.created_at).toLocaleDateString()}</span>
                        </div>
                        {score.notes && <p className="text-xs text-slate-400">{score.notes}</p>}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No score history yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ============== AUDIT LOG PAGE ==============
const AuditLogPage = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    resource_type: '',
    action: '',
    user_id: '',
    start_date: '',
    end_date: ''
  });

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [filters]);

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.resource_type) params.append('resource_type', filters.resource_type);
      if (filters.action) params.append('action', filters.action);
      if (filters.user_id) params.append('user_id', filters.user_id);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      params.append('limit', '100');
      
      const response = await api.get(`/audit-logs?${params.toString()}`);
      setLogs(response.data);
    } catch (error) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/audit-logs/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  };

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      
      const response = await api.get(`/audit-logs/export?${params.toString()}`);
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-log-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      toast.success('Audit log exported');
    } catch (error) {
      toast.error('Failed to export');
    }
  };

  const getActionBadge = (action) => {
    const colors = {
      create: 'bg-green-500/20 text-green-400',
      update: 'bg-blue-500/20 text-blue-400',
      delete: 'bg-red-500/20 text-red-400',
      bulk_update: 'bg-purple-500/20 text-purple-400'
    };
    return colors[action] || 'bg-slate-500/20 text-slate-400';
  };

  const getResourceIcon = (type) => {
    const icons = {
      entity: Building2,
      deal: DollarSign,
      connection: Link2,
      tag: Tag,
      reminder: Bell,
      meeting: Video,
      document: FileText,
      update: MessageCircle,
      investment_round: Wallet,
      company_metrics: BarChart3
    };
    return icons[type] || FileText;
  };

  const formatChanges = (changes) => {
    if (!changes || Object.keys(changes).length === 0) return null;
    if (changes.created) return <span className="text-green-400">Created new record</span>;
    if (changes.deleted) return <span className="text-red-400">Record deleted</span>;
    
    return (
      <div className="space-y-1 text-xs">
        {Object.entries(changes).map(([field, change]) => (
          <div key={field} className="flex items-center gap-2">
            <span className="text-slate-500">{field}:</span>
            <span className="text-red-400 line-through">{String(change.old || 'null')}</span>
            <ArrowRight className="w-3 h-3 text-slate-500" />
            <span className="text-green-400">{String(change.new || 'null')}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-8" data-testid="audit-log-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <History className="w-8 h-8 text-teal-400" />
            Audit Log
          </h1>
          <p className="text-slate-400 mt-1">Track all changes made in the CRM</p>
        </div>
        <Button onClick={handleExport} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-teal-500/10 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">Total Changes</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">Creates</p>
                  <p className="text-2xl font-bold text-white">{stats.by_action?.create || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Edit className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">Updates</p>
                  <p className="text-2xl font-bold text-white">{stats.by_action?.update || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">Deletes</p>
                  <p className="text-2xl font-bold text-white">{stats.by_action?.delete || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="bg-slate-900/50 border-slate-800 mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <Select value={filters.resource_type} onValueChange={(v) => setFilters({...filters, resource_type: v})}>
              <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Resource Type" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="">All Types</SelectItem>
                <SelectItem value="entity">Entity</SelectItem>
                <SelectItem value="deal">Deal</SelectItem>
                <SelectItem value="connection">Connection</SelectItem>
                <SelectItem value="tag">Tag</SelectItem>
                <SelectItem value="investment_round">Investment Round</SelectItem>
                <SelectItem value="company_metrics">Company Metrics</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filters.action} onValueChange={(v) => setFilters({...filters, action: v})}>
              <SelectTrigger className="w-32 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Action" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="">All Actions</SelectItem>
                <SelectItem value="create">Create</SelectItem>
                <SelectItem value="update">Update</SelectItem>
                <SelectItem value="delete">Delete</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({...filters, start_date: e.target.value})}
              className="w-40 bg-slate-800 border-slate-700 text-white"
              placeholder="Start Date"
            />
            <Input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({...filters, end_date: e.target.value})}
              className="w-40 bg-slate-800 border-slate-700 text-white"
              placeholder="End Date"
            />

            <Button 
              variant="outline" 
              className="border-slate-700 text-slate-300"
              onClick={() => setFilters({ resource_type: '', action: '', user_id: '', start_date: '', end_date: '' })}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 space-y-4">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 bg-slate-800" />)}
            </div>
          ) : logs.length > 0 ? (
            <div className="divide-y divide-slate-800">
              {logs.map((log) => {
                const Icon = getResourceIcon(log.resource_type);
                return (
                  <div key={log.log_id} className="p-4 hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={getActionBadge(log.action)}>{log.action}</Badge>
                          <span className="text-white font-medium">{log.resource_type}</span>
                          {log.resource_name && (
                            <span className="text-slate-400">• {log.resource_name}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500 mb-2">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {log.user_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        {formatChanges(log.changes)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500">
              <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No audit logs found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ============== ENTITY EDIT MODAL ==============
const EntityEditModal = ({ entity, open, onClose, onSave }) => {
  const [formData, setFormData] = useState({});
  const [investmentRounds, setInvestmentRounds] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('details');

  useEffect(() => {
    if (entity) {
      setFormData({
        name: entity.name || '',
        description: entity.description || '',
        tier: entity.tier || 3,
        status: entity.status || 'active',
        relationship_strength: entity.relationship_strength || 3,
        current_value: entity.current_value || '',
        total_invested: entity.total_invested || '',
        investment_thesis: entity.investment_thesis || '',
        key_risks: entity.key_risks || '',
        next_steps: entity.next_steps || ''
      });
      fetchInvestmentData();
    }
  }, [entity]);

  const fetchInvestmentData = async () => {
    if (!entity) return;
    try {
      const [roundsRes, metricsRes] = await Promise.all([
        api.get(`/investment-rounds?entity_id=${entity.entity_id}`),
        api.get(`/company-metrics?entity_id=${entity.entity_id}`)
      ]);
      setInvestmentRounds(roundsRes.data);
      setMetrics(metricsRes.data);
    } catch (error) {
      console.error('Failed to fetch investment data');
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.patch(`/entities/${entity.entity_id}`, {
        ...formData,
        current_value: formData.current_value ? parseFloat(formData.current_value) : null,
        total_invested: formData.total_invested ? parseFloat(formData.total_invested) : null
      });
      toast.success('Entity updated');
      onSave();
      onClose();
    } catch (error) {
      toast.error('Failed to update entity');
    } finally {
      setLoading(false);
    }
  };

  const [newRound, setNewRound] = useState({
    round_name: '',
    round_date: '',
    amount_raised: '',
    pre_money_valuation: '',
    post_money_valuation: '',
    our_investment: '',
    our_equity_percentage: '',
    board_seat: false,
    notes: ''
  });

  const handleAddRound = async () => {
    if (!newRound.round_name) return toast.error('Round name is required');
    try {
      await api.post('/investment-rounds', {
        entity_id: entity.entity_id,
        ...newRound,
        round_date: newRound.round_date || null,
        amount_raised: newRound.amount_raised ? parseFloat(newRound.amount_raised) : null,
        pre_money_valuation: newRound.pre_money_valuation ? parseFloat(newRound.pre_money_valuation) : null,
        post_money_valuation: newRound.post_money_valuation ? parseFloat(newRound.post_money_valuation) : null,
        our_investment: newRound.our_investment ? parseFloat(newRound.our_investment) : null,
        our_equity_percentage: newRound.our_equity_percentage ? parseFloat(newRound.our_equity_percentage) : null
      });
      toast.success('Investment round added');
      setNewRound({ round_name: '', round_date: '', amount_raised: '', pre_money_valuation: '', post_money_valuation: '', our_investment: '', our_equity_percentage: '', board_seat: false, notes: '' });
      fetchInvestmentData();
    } catch (error) {
      toast.error('Failed to add round');
    }
  };

  const [newMetrics, setNewMetrics] = useState({
    revenue: '',
    arr: '',
    mrr: '',
    burn_rate: '',
    runway_months: '',
    team_size: '',
    current_valuation: '',
    notes: ''
  });

  const handleAddMetrics = async () => {
    try {
      await api.post('/company-metrics', {
        entity_id: entity.entity_id,
        ...newMetrics,
        revenue: newMetrics.revenue ? parseFloat(newMetrics.revenue) : null,
        arr: newMetrics.arr ? parseFloat(newMetrics.arr) : null,
        mrr: newMetrics.mrr ? parseFloat(newMetrics.mrr) : null,
        burn_rate: newMetrics.burn_rate ? parseFloat(newMetrics.burn_rate) : null,
        runway_months: newMetrics.runway_months ? parseInt(newMetrics.runway_months) : null,
        team_size: newMetrics.team_size ? parseInt(newMetrics.team_size) : null,
        current_valuation: newMetrics.current_valuation ? parseFloat(newMetrics.current_valuation) : null
      });
      toast.success('Metrics snapshot added');
      setNewMetrics({ revenue: '', arr: '', mrr: '', burn_rate: '', runway_months: '', team_size: '', current_valuation: '', notes: '' });
      fetchInvestmentData();
    } catch (error) {
      toast.error('Failed to add metrics');
    }
  };

  const handleDeleteRound = async (roundId) => {
    if (!window.confirm('Delete this investment round?')) return;
    try {
      await api.delete(`/investment-rounds/${roundId}`);
      toast.success('Round deleted');
      fetchInvestmentData();
    } catch (error) {
      toast.error('Failed to delete round');
    }
  };

  const formatCurrency = (value) => {
    if (!value) return '-';
    return new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD', maximumFractionDigits: 0 }).format(value);
  };

  if (!entity) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Edit className="w-5 h-5 text-teal-400" />
            Edit {entity.name}
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Update entity details, investment rounds, and company metrics
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="details" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
              Details
            </TabsTrigger>
            <TabsTrigger value="rounds" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
              Investment Rounds
            </TabsTrigger>
            <TabsTrigger value="metrics" className="data-[state=active]:bg-teal-500/10 data-[state=active]:text-teal-400">
              Company Metrics
            </TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Status</label>
                <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="pipeline">Pipeline</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm text-slate-400 mb-1 block">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="bg-slate-800 border-slate-700 text-white"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Priority Tier (1-5)</label>
                <Select value={String(formData.tier)} onValueChange={(v) => setFormData({...formData, tier: parseInt(v)})}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    {[1,2,3,4,5].map(t => (
                      <SelectItem key={t} value={String(t)}>Tier {t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Relationship Strength (1-5)</label>
                <Select value={String(formData.relationship_strength)} onValueChange={(v) => setFormData({...formData, relationship_strength: parseInt(v)})}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    {[1,2,3,4,5].map(s => (
                      <SelectItem key={s} value={String(s)}>{s} - {['Weak', 'Below Avg', 'Average', 'Good', 'Strong'][s-1]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator className="bg-slate-700" />
            <h4 className="text-white font-medium">Investment Details</h4>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Current Valuation (NZD)</label>
                <Input
                  type="number"
                  value={formData.current_value}
                  onChange={(e) => setFormData({...formData, current_value: e.target.value})}
                  className="bg-slate-800 border-slate-700 text-white"
                  placeholder="e.g., 10000000"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Total Invested (NZD)</label>
                <Input
                  type="number"
                  value={formData.total_invested}
                  onChange={(e) => setFormData({...formData, total_invested: e.target.value})}
                  className="bg-slate-800 border-slate-700 text-white"
                  placeholder="e.g., 500000"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-slate-400 mb-1 block">Investment Thesis</label>
              <Textarea
                value={formData.investment_thesis}
                onChange={(e) => setFormData({...formData, investment_thesis: e.target.value})}
                className="bg-slate-800 border-slate-700 text-white"
                rows={2}
                placeholder="Why we invested..."
              />
            </div>

            <div>
              <label className="text-sm text-slate-400 mb-1 block">Key Risks</label>
              <Textarea
                value={formData.key_risks}
                onChange={(e) => setFormData({...formData, key_risks: e.target.value})}
                className="bg-slate-800 border-slate-700 text-white"
                rows={2}
                placeholder="Main risks to consider..."
              />
            </div>

            <div>
              <label className="text-sm text-slate-400 mb-1 block">Next Steps</label>
              <Textarea
                value={formData.next_steps}
                onChange={(e) => setFormData({...formData, next_steps: e.target.value})}
                className="bg-slate-800 border-slate-700 text-white"
                rows={2}
                placeholder="Action items..."
              />
            </div>
          </TabsContent>

          {/* Investment Rounds Tab */}
          <TabsContent value="rounds" className="space-y-4 mt-4">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-sm">Add Investment Round</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Round Name*</label>
                    <Select value={newRound.round_name} onValueChange={(v) => setNewRound({...newRound, round_name: v})}>
                      <SelectTrigger className="bg-slate-900 border-slate-700 text-white text-sm">
                        <SelectValue placeholder="Select round" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        {['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Bridge', 'Other'].map(r => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Round Date</label>
                    <Input
                      type="date"
                      value={newRound.round_date}
                      onChange={(e) => setNewRound({...newRound, round_date: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Amount Raised</label>
                    <Input
                      type="number"
                      value={newRound.amount_raised}
                      onChange={(e) => setNewRound({...newRound, amount_raised: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Pre-Money Valuation</label>
                    <Input
                      type="number"
                      value={newRound.pre_money_valuation}
                      onChange={(e) => setNewRound({...newRound, pre_money_valuation: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Post-Money Valuation</label>
                    <Input
                      type="number"
                      value={newRound.post_money_valuation}
                      onChange={(e) => setNewRound({...newRound, post_money_valuation: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Our Investment</label>
                    <Input
                      type="number"
                      value={newRound.our_investment}
                      onChange={(e) => setNewRound({...newRound, our_investment: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="text-xs text-slate-400">Our Equity %</label>
                    <Input
                      type="number"
                      value={newRound.our_equity_percentage}
                      onChange={(e) => setNewRound({...newRound, our_equity_percentage: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="%"
                      step="0.1"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={newRound.board_seat}
                      onCheckedChange={(c) => setNewRound({...newRound, board_seat: c})}
                      className="border-slate-600"
                    />
                    <label className="text-xs text-slate-400">Board Seat</label>
                  </div>
                  <Button onClick={handleAddRound} className="bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm">
                    <Plus className="w-4 h-4 mr-1" /> Add Round
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Existing Rounds */}
            <div className="space-y-2">
              <h4 className="text-white font-medium">Investment History</h4>
              {investmentRounds.length > 0 ? investmentRounds.map(round => (
                <Card key={round.round_id} className="bg-slate-800/50 border-slate-700">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-teal-500/20 text-teal-400">{round.round_name}</Badge>
                          {round.round_date && (
                            <span className="text-xs text-slate-500">{new Date(round.round_date).toLocaleDateString()}</span>
                          )}
                          {round.board_seat && <Badge variant="outline" className="border-green-500/50 text-green-400 text-xs">Board Seat</Badge>}
                        </div>
                        <div className="grid grid-cols-4 gap-4 mt-2 text-sm">
                          <div>
                            <span className="text-slate-500">Raised:</span>
                            <span className="text-white ml-1">{formatCurrency(round.amount_raised)}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Pre:</span>
                            <span className="text-white ml-1">{formatCurrency(round.pre_money_valuation)}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Our $:</span>
                            <span className="text-green-400 ml-1">{formatCurrency(round.our_investment)}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Equity:</span>
                            <span className="text-white ml-1">{round.our_equity_percentage ? `${round.our_equity_percentage}%` : '-'}</span>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteRound(round.round_id)} className="text-red-400 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <p className="text-slate-500 text-sm text-center py-4">No investment rounds recorded</p>
              )}
            </div>
          </TabsContent>

          {/* Company Metrics Tab */}
          <TabsContent value="metrics" className="space-y-4 mt-4">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-sm">Add Metrics Snapshot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Revenue</label>
                    <Input
                      type="number"
                      value={newMetrics.revenue}
                      onChange={(e) => setNewMetrics({...newMetrics, revenue: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">ARR</label>
                    <Input
                      type="number"
                      value={newMetrics.arr}
                      onChange={(e) => setNewMetrics({...newMetrics, arr: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">MRR</label>
                    <Input
                      type="number"
                      value={newMetrics.mrr}
                      onChange={(e) => setNewMetrics({...newMetrics, mrr: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Burn Rate</label>
                    <Input
                      type="number"
                      value={newMetrics.burn_rate}
                      onChange={(e) => setNewMetrics({...newMetrics, burn_rate: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD/mo"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="text-xs text-slate-400">Runway (months)</label>
                    <Input
                      type="number"
                      value={newMetrics.runway_months}
                      onChange={(e) => setNewMetrics({...newMetrics, runway_months: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Team Size</label>
                    <Input
                      type="number"
                      value={newMetrics.team_size}
                      onChange={(e) => setNewMetrics({...newMetrics, team_size: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Current Valuation</label>
                    <Input
                      type="number"
                      value={newMetrics.current_valuation}
                      onChange={(e) => setNewMetrics({...newMetrics, current_valuation: e.target.value})}
                      className="bg-slate-900 border-slate-700 text-white text-sm"
                      placeholder="NZD"
                    />
                  </div>
                  <Button onClick={handleAddMetrics} className="bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm">
                    <Plus className="w-4 h-4 mr-1" /> Add Snapshot
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Existing Metrics */}
            <div className="space-y-2">
              <h4 className="text-white font-medium">Metrics History</h4>
              {metrics.length > 0 ? metrics.map(m => (
                <Card key={m.metrics_id} className="bg-slate-800/50 border-slate-700">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-400">{new Date(m.as_of_date).toLocaleDateString()}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500">Revenue:</span>
                        <span className="text-white ml-1">{formatCurrency(m.revenue)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">ARR:</span>
                        <span className="text-green-400 ml-1">{formatCurrency(m.arr)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Burn:</span>
                        <span className="text-red-400 ml-1">{formatCurrency(m.burn_rate)}/mo</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Team:</span>
                        <span className="text-white ml-1">{m.team_size || '-'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <p className="text-slate-500 text-sm text-center py-4">No metrics recorded</p>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose} className="border-slate-700 text-slate-300">
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-teal-500 hover:bg-teal-400 text-slate-950">
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============== APP ROUTER ==============
// ============== BENCHMARKING PAGE ==============
const BenchmarkingPage = () => {
  const navigate = useNavigate();
  const [benchmarking, setBenchmarking] = useState(null);
  const [graduation, setGraduation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [benchRes, gradRes] = await Promise.all([
        api.get('/benchmarking/performance'),
        api.get('/graduation/rates')
      ]);
      setBenchmarking(benchRes.data);
      setGraduation(gradRes.data);
    } catch (error) {
      toast.error('Failed to load benchmarking data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    return status === 'above' || status === 'faster' ? 'text-emerald-400' : 'text-amber-400';
  };

  const getStatusBg = (status) => {
    return status === 'above' || status === 'faster' ? 'bg-emerald-500/20' : 'bg-amber-500/20';
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-64 bg-slate-800" />)}
        </div>
      </div>
    );
  }

  const velocityData = benchmarking?.velocity ? Object.entries(benchmarking.velocity).map(([key, data]) => ({
    name: key.replace(/_/g, ' ').replace(/to/g, '→'),
    yours: data.your_avg,
    benchmark: data.benchmark
  })) : [];

  const conversionData = benchmarking?.conversion_rates ? Object.entries(benchmarking.conversion_rates).map(([key, data]) => ({
    name: key.replace(/_/g, ' ').replace(/to/g, '→'),
    yours: data.your_rate,
    benchmark: data.benchmark_rate
  })) : [];

  const graduationData = graduation?.graduation_rates ? Object.entries(graduation.graduation_rates).map(([key, data]) => ({
    name: key.replace(/_/g, ' ').replace(/to/g, '→'),
    yours: data.rate,
    benchmark: data.benchmark_rate,
    graduated: data.graduated,
    total: data.total
  })) : [];

  return (
    <div className="p-8" data-testid="benchmarking-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-[#00A651]" />
            Performance Benchmarking
          </h1>
          <p className="text-slate-400 mt-1">Compare your performance against industry benchmarks</p>
        </div>
        <Button onClick={() => navigate('/reports')} variant="outline" className="border-slate-700 text-slate-300">
          <Mail className="w-4 h-4 mr-2" />
          Scheduled Reports
        </Button>
      </div>

      {/* Overall Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-white">{benchmarking?.overall?.total_deals || 0}</p>
            <p className="text-xs text-slate-400">Total Deals</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-400">{benchmarking?.overall?.completed_deals || 0}</p>
            <p className="text-xs text-slate-400">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className={`text-3xl font-bold ${getStatusColor(benchmarking?.overall?.vs_benchmark)}`}>
              {benchmarking?.overall?.conversion_rate || 0}%
            </p>
            <p className="text-xs text-slate-400">Your Conversion</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-slate-400">{benchmarking?.overall?.benchmark_rate || 0}%</p>
            <p className="text-xs text-slate-400">Industry Benchmark</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Deal Velocity */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#00A651]" />
              Deal Velocity (Days)
            </CardTitle>
            <CardDescription className="text-slate-400">Lower is better - days to move through stages</CardDescription>
          </CardHeader>
          <CardContent>
            {velocityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={velocityData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                  <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} width={100} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }} />
                  <Legend />
                  <Bar dataKey="yours" fill="#00A651" name="Your Avg" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="benchmark" fill="#64748B" name="Benchmark" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">
                <div className="text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>Move deals through pipeline to see velocity</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Conversion Rates */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-[#00A651]" />
              Conversion Rates (%)
            </CardTitle>
            <CardDescription className="text-slate-400">Higher is better - % deals progressing</CardDescription>
          </CardHeader>
          <CardContent>
            {conversionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={conversionData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={12} domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} width={100} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: '1px solid #334155', borderRadius: '8px' }} />
                  <Legend />
                  <Bar dataKey="yours" fill="#00A651" name="Your Rate" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="benchmark" fill="#64748B" name="Benchmark" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">No conversion data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Graduation Rates */}
      <Card className="bg-slate-900/50 border-slate-800 mb-8">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#00A651]" />
            Portfolio Graduation Rates
          </CardTitle>
          <CardDescription className="text-slate-400">Companies progressing to follow-on rounds</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-slate-800/30 rounded-lg text-center">
              <p className="text-2xl font-bold text-white">{graduation?.total_portfolio_companies || 0}</p>
              <p className="text-xs text-slate-400">Portfolio Companies</p>
            </div>
            <div className="p-4 bg-slate-800/30 rounded-lg text-center">
              <p className="text-2xl font-bold text-emerald-400">{graduation?.companies_with_follow_on || 0}</p>
              <p className="text-xs text-slate-400">With Follow-on Rounds</p>
            </div>
            <div className="p-4 bg-slate-800/30 rounded-lg text-center">
              <p className="text-2xl font-bold text-[#00A651]">{graduation?.avg_time_to_graduation_months || 0} mo</p>
              <p className="text-xs text-slate-400">Avg Time to Graduate</p>
              <p className="text-[10px] text-slate-500">Benchmark: {graduation?.benchmark_time_months || 24} mo</p>
            </div>
          </div>

          {graduationData.length > 0 && (
            <div className="space-y-3">
              {graduationData.map((stage) => (
                <div key={stage.name} className="p-3 bg-slate-800/30 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-white capitalize">{stage.name}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-slate-400">{stage.graduated}/{stage.total} graduated</span>
                      <Badge className={stage.yours >= stage.benchmark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}>
                        {stage.yours}% (vs {stage.benchmark}%)
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 bg-slate-700/50 rounded-full h-2">
                      <div className="h-full bg-[#00A651] rounded-full" style={{ width: `${Math.min(stage.yours, 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ============== SCHEDULED REPORTS PAGE ==============
const ScheduledReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [templates, setTemplates] = useState({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(null);
  const [previewContent, setPreviewContent] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [reportsRes, templatesRes] = await Promise.all([
        api.get('/reports/scheduled'),
        api.get('/reports/templates')
      ]);
      setReports(reportsRes.data);
      setTemplates(templatesRes.data);
    } catch (error) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePreview = async (reportType, customPrompt = null) => {
    setGeneratingReport(reportType);
    try {
      const params = customPrompt ? `?custom_prompt=${encodeURIComponent(customPrompt)}` : '';
      const response = await api.post(`/reports/generate/${reportType}${params}`);
      setPreviewContent(response.data);
      toast.success('Report generated');
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setGeneratingReport(null);
    }
  };

  const handleSendReport = async (reportId) => {
    try {
      await api.post(`/reports/send/${reportId}`);
      toast.success('Report sent to recipients');
      fetchData();
    } catch (error) {
      toast.error('Failed to send report');
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Delete this scheduled report?')) return;
    try {
      await api.delete(`/reports/scheduled/${reportId}`);
      toast.success('Report deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete report');
    }
  };

  const handleToggleActive = async (reportId, isActive) => {
    try {
      await api.patch(`/reports/scheduled/${reportId}`, { is_active: !isActive });
      fetchData();
    } catch (error) {
      toast.error('Failed to update report');
    }
  };

  return (
    <div className="p-8" data-testid="scheduled-reports-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <Mail className="w-8 h-8 text-[#00A651]" />
            Scheduled Reports
          </h1>
          <p className="text-slate-400 mt-1">Automated GPT-powered portfolio updates</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="bg-[#00A651] hover:bg-emerald-500 text-white rounded-full">
          <Plus className="w-4 h-4 mr-2" />
          Create Report
        </Button>
      </div>

      {/* Report Templates */}
      <Card className="bg-slate-900/50 border-slate-800 mb-8">
        <CardHeader>
          <CardTitle className="text-white">Quick Generate</CardTitle>
          <CardDescription className="text-slate-400">Generate a one-time report now</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(templates).map(([key, template]) => (
              <div key={key} className="p-4 bg-slate-800/30 rounded-lg border border-slate-700/50 hover:border-[#00A651]/30 transition-all">
                <h4 className="text-sm font-medium text-white mb-1">{template.name}</h4>
                <p className="text-xs text-slate-400 mb-3">{template.description}</p>
                <Button 
                  size="sm" 
                  onClick={() => handleGeneratePreview(key)}
                  disabled={generatingReport === key}
                  className="w-full bg-slate-700 hover:bg-slate-600 text-white"
                >
                  {generatingReport === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 mr-1" />}
                  Generate
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Preview */}
      {previewContent && (
        <Card className="bg-slate-900/50 border-[#00A651]/30 mb-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#00A651]" />
                {previewContent.template_name}
              </CardTitle>
              <CardDescription className="text-slate-400">
                Generated {new Date(previewContent.generated_at).toLocaleString()}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPreviewContent(null)} className="text-slate-400">
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="prose prose-invert max-w-none text-sm whitespace-pre-wrap text-slate-300">
                {previewContent.content}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Scheduled Reports List */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Active Schedules</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-32 bg-slate-800" />
          ) : reports.length > 0 ? (
            <div className="space-y-3">
              {reports.map((report) => (
                <div key={report.report_id} className="flex items-center gap-4 p-4 bg-slate-800/30 rounded-lg">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${report.is_active ? 'bg-[#00A651]/20' : 'bg-slate-700'}`}>
                    <Mail className={`w-5 h-5 ${report.is_active ? 'text-[#00A651]' : 'text-slate-500'}`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{report.name}</p>
                    <p className="text-xs text-slate-400">
                      {templates[report.report_type]?.name || report.report_type} • {report.schedule} • {report.recipients?.length || 0} recipients
                    </p>
                    {report.last_sent && (
                      <p className="text-xs text-slate-500">Last sent: {new Date(report.last_sent).toLocaleDateString()}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => handleSendReport(report.report_id)}
                      className="border-slate-700 text-slate-300"
                    >
                      <Send className="w-3 h-3 mr-1" />
                      Send Now
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => handleToggleActive(report.report_id, report.is_active)}
                      className={report.is_active ? 'text-emerald-400' : 'text-slate-500'}
                    >
                      {report.is_active ? 'Active' : 'Paused'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => handleDeleteReport(report.report_id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <Mail className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No scheduled reports yet</p>
              <p className="text-sm mt-2">Create one to get automated portfolio updates</p>
            </div>
          )}
        </CardContent>
      </Card>

      <CreateScheduledReportModal 
        open={showCreate} 
        onClose={() => setShowCreate(false)} 
        templates={templates}
        onCreated={fetchData}
      />
    </div>
  );
};

// ============== CREATE SCHEDULED REPORT MODAL ==============
const CreateScheduledReportModal = ({ open, onClose, templates, onCreated }) => {
  const [name, setName] = useState('');
  const [reportType, setReportType] = useState('portfolio_summary');
  const [schedule, setSchedule] = useState('weekly');
  const [recipients, setRecipients] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name || !recipients) {
      toast.error('Name and recipients are required');
      return;
    }
    setLoading(true);
    try {
      await api.post('/reports/scheduled', {
        name,
        report_type: reportType,
        schedule,
        recipients: recipients.split(',').map(e => e.trim()).filter(Boolean),
        custom_prompt: customPrompt || null,
        is_active: true
      });
      toast.success('Scheduled report created');
      setName('');
      setRecipients('');
      setCustomPrompt('');
      onClose();
      onCreated();
    } catch (error) {
      toast.error('Failed to create report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white font-['Outfit']">Create Scheduled Report</DialogTitle>
          <DialogDescription className="text-slate-400">Set up automated portfolio updates</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-400">Report Name *</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Weekly Portfolio Summary" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Report Type</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {Object.entries(templates).map(([key, t]) => (
                    <SelectItem key={key} value={key} className="text-white">{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Schedule</label>
              <Select value={schedule} onValueChange={setSchedule}>
                <SelectTrigger className="bg-slate-950/50 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="daily" className="text-white">Daily</SelectItem>
                  <SelectItem value="weekly" className="text-white">Weekly</SelectItem>
                  <SelectItem value="monthly" className="text-white">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Recipients (comma separated emails) *</label>
            <Input value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="team@nzgcp.co.nz, john@nzgcp.co.nz" className="bg-slate-950/50 border-slate-700 text-white" />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400">Custom Prompt (optional)</label>
            <Textarea 
              value={customPrompt} 
              onChange={(e) => setCustomPrompt(e.target.value)} 
              placeholder="Add specific instructions for the AI... e.g., 'Focus on ESG metrics' or 'Include competitor analysis'"
              rows={3}
              className="bg-slate-950/50 border-slate-700 text-white" 
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="text-slate-400">Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name || !recipients} className="bg-[#00A651] hover:bg-emerald-500 text-white">
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Create Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const AppRouter = () => {
  const location = useLocation();
  
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
      <Route path="/startups" element={<ProtectedRoute><Layout><EntityListPage entityType="startup" title="Startups" icon={Rocket} /></Layout></ProtectedRoute>} />
      <Route path="/startups/:id" element={<ProtectedRoute><Layout><EntityDetailPage /></Layout></ProtectedRoute>} />
      <Route path="/funds" element={<ProtectedRoute><Layout><EntityListPage entityType="fund" title="Funds" icon={DollarSign} /></Layout></ProtectedRoute>} />
      <Route path="/funds/:id" element={<ProtectedRoute><Layout><EntityDetailPage /></Layout></ProtectedRoute>} />
      <Route path="/deals" element={<ProtectedRoute><Layout><DealsPage /></Layout></ProtectedRoute>} />
      <Route path="/deals/pipeline" element={<ProtectedRoute><Layout><DealPipelinePage /></Layout></ProtectedRoute>} />
      <Route path="/deals/analytics" element={<ProtectedRoute><Layout><DealAnalyticsPage /></Layout></ProtectedRoute>} />
      <Route path="/deals/:id/score" element={<ProtectedRoute><Layout><DealScoringPage /></Layout></ProtectedRoute>} />
      <Route path="/market-deals" element={<ProtectedRoute><Layout><MarketDealsPage /></Layout></ProtectedRoute>} />
      <Route path="/benchmarking" element={<ProtectedRoute><Layout><BenchmarkingPage /></Layout></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Layout><ScheduledReportsPage /></Layout></ProtectedRoute>} />
      <Route path="/audit-log" element={<ProtectedRoute><Layout><AuditLogPage /></Layout></ProtectedRoute>} />
      <Route path="/projects" element={<ProtectedRoute><Layout><EntityListPage entityType="project" title="Projects & Ideas" icon={Lightbulb} /></Layout></ProtectedRoute>} />
      <Route path="/projects/:id" element={<ProtectedRoute><Layout><EntityDetailPage /></Layout></ProtectedRoute>} />
      <Route path="/people" element={<ProtectedRoute><Layout><EntityListPage entityType="people" title="People" icon={Users} /></Layout></ProtectedRoute>} />
      <Route path="/people/:id" element={<ProtectedRoute><Layout><EntityDetailPage /></Layout></ProtectedRoute>} />
      <Route path="/network" element={<ProtectedRoute><Layout><NetworkPage /></Layout></ProtectedRoute>} />
      <Route path="/insights" element={<ProtectedRoute><Layout><AIInsightsPage /></Layout></ProtectedRoute>} />
      <Route path="/meetings" element={<ProtectedRoute><Layout><MeetingsPage /></Layout></ProtectedRoute>} />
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
          toastOptions={{ style: { background: '#0F172A', color: '#F8FAFC', border: '1px solid #1E293B' } }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
