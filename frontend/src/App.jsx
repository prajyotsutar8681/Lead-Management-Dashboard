import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import SignInPage from './components/SignInPage';
import StatsCards from './components/StatsCards';
import StatusChart from './components/StatusChart';
import FollowUpPanel from './components/FollowUpPanel';
import LeadControls from './components/LeadControls';
import LeadsTable from './components/LeadsTable';
import LeadFormModal from './components/LeadFormModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import SignOutConfirmModal from './components/SignOutConfirmModal';
import AnalyticsPage from './components/AnalyticsPage';
import ClientsPage from './components/ClientsPage';
import MasterPage from './components/MasterPage';
import TeamManagementPage from './components/TeamManagementPage';
import TasksPage from './components/TasksPage';
import TaskManagementPage from './components/TaskManagementPage';
import NotificationBell from './components/NotificationBell';
import GlobalSearchBar from './components/GlobalSearchBar';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { API_BASE_URL } from './config/api';
import { isDueToday, isOverdue, normalizeToLocalMidnight } from './utils/dateUtils';
import { canAccessPage, getPermissions } from './utils/rbac';

const API_URL = `${API_BASE_URL}/api/leads`;
const MASTER_API_URL = `${API_BASE_URL}/api/master`;
const TASKS_API_URL = `${API_BASE_URL}/api/tasks`;

const DASHBOARD_PAGES = [
  { id: 'overview', path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'leads', path: '/leads', label: 'Leads', icon: Users },
  { id: 'clients', path: '/clients', label: 'Clients', icon: UserCheck },
  { id: 'tasks', path: '/tasks', label: 'Tasks', icon: ClipboardList },
  { id: 'task-management', path: '/task-management', label: 'Task Management', icon: CheckSquare },
  { id: 'followups', path: '/follow-ups', label: 'Follow-Ups', icon: CalendarClock },
  { id: 'analytics', path: '/analytics', label: 'Analytics', icon: PieChart },
  { id: 'master', path: '/master', label: 'Project Stages', icon: Layers },
  { id: 'team', path: '/team', label: 'Team Management', icon: ShieldCheck },
];

const PATH_TO_PAGE_ID = {
  '/': 'overview',
  '/overview': 'overview',
  '/leads': 'leads',
  '/clients': 'clients',
  '/tasks': 'tasks',
  '/task-management': 'task-management',
  '/follow-ups': 'followups',
  '/analytics': 'analytics',
  '/master': 'master',
  '/team': 'team',
};

function App() {
  const { user, loading: authLoading, logout } = useAuth();
  const { theme } = useTheme();
  const permissions = useMemo(() => getPermissions(user?.role), [user?.role]);
  const visiblePages = useMemo(
    () => DASHBOARD_PAGES.filter((page) => canAccessPage(user, page.id)),
    [user]
  );

  const [currentPath, setCurrentPath] = useState(
    () => window.location.pathname || '/'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [leads, setLeads] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  const [masterTemplates, setMasterTemplates] = useState([]);
  const [highlightedClientId, setHighlightedClientId] = useState(null);
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(nextPath);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep URL aligned with auth state
  useEffect(() => {
    if (authLoading) return;
    if (!user && currentPath !== '/login') {
      window.history.replaceState({}, '', '/login');
      setCurrentPath('/login');
    } else if (user && (currentPath === '/login' || currentPath === '/register' || currentPath === '/')) {
      const firstPage = visiblePages[0]?.path || '/overview';
      window.history.replaceState({}, '', firstPage);
      setCurrentPath(firstPage);
    } else if (user) {
      const targetPageId = PATH_TO_PAGE_ID[currentPath];
      if (targetPageId && !canAccessPage(user, targetPageId)) {
        const fallback = visiblePages[0]?.path || '/overview';
        window.history.replaceState({}, '', fallback);
        setCurrentPath(fallback);
      }
    }
  }, [user, authLoading, currentPath, visiblePages]);

  const refreshMasterTemplates = useCallback(async () => {
    try {
      const response = await axios.get(MASTER_API_URL);
      setMasterTemplates(Array.isArray(response.data) ? response.data : []);
    } catch {
      // Keep existing templates on transient error
    }
  }, []);

  const refreshTasks = useCallback(async () => {
    try {
      const response = await axios.get(TASKS_API_URL);
      setTasksList(Array.isArray(response.data) ? response.data : []);
    } catch {
      // Keep existing tasks on transient error
    }
  }, []);

  const refreshLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(API_URL);
      setLeads(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Failed to fetch leads from the server.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLeadUpdated = useCallback((updatedLead) => {
    setLeads((prevLeads) =>
      prevLeads.map((lead) =>
        lead._id === updatedLead._id ? updatedLead : lead
      )
    );
  }, []);

  const handleLeadSaved = useCallback((savedLead, isEditing) => {
    setLeads((prevLeads) =>
      isEditing
        ? prevLeads.map((lead) =>
            lead._id === savedLead._id ? savedLead : lead
          )
        : [savedLead, ...prevLeads]
    );
  }, []);

  const handleLeadDeleted = useCallback((deletedId) => {
    setLeads((prevLeads) =>
      prevLeads.filter((lead) => lead._id !== deletedId)
    );
  }, []);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSourceFilterChange = (value) => {
    setSourceFilter(value);
    setCurrentPage(1);
  };

  const handleOpenAddModal = () => {
    setEditingLead(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (lead) => {
    setEditingLead(lead);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setEditingLead(null);
  };

  const handleSelectStatusFromDashboard = useCallback(
    (status) => {
      setStatusFilter(status || 'All');
      setSourceFilter('All');
      setSearchQuery('');
      setCurrentPage(1);
      navigate('/leads');
    },
    [navigate]
  );

  const handleGoToClient = useCallback(
    (clientId) => {
      setHighlightedClientId(clientId || null);
      navigate('/clients');
    },
    [navigate]
  );

  const handleConfirmSignOut = useCallback(() => {
    setIsSignOutModalOpen(false);
    logout();
  }, [logout]);

  useEffect(() => {
    if (user) {
      refreshLeads();
      refreshMasterTemplates();
      refreshTasks();
    } else {
      setLeads([]);
      setMasterTemplates([]);
      setTasksList([]);
    }
  }, [user, refreshLeads, refreshMasterTemplates, refreshTasks]);

  const notificationSummary = useMemo(() => {
    const currentUserId = String(user?.id || user?._id || '');
    const myPendingTasks = tasksList.filter(
      (t) =>
        String(t.assignedTo?._id || t.assignedTo) === currentUserId &&
        t.status !== 'Completed'
    );
    const overdueTasks = myPendingTasks.filter((t) => {
      if (!t.deadline) return false;
      const d = new Date(t.deadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      d.setHours(0, 0, 0, 0);
      return d < today;
    });

    const overdueFollowUps = leads.filter((l) =>
      isOverdue(l.nextFollowUp, l.status)
    );
    const dueTodayFollowUps = leads.filter((l) =>
      isDueToday(l.nextFollowUp, l.status)
    );
    const newLeads = leads.filter((l) => l.status === 'New');
    const activeClientsWithPendingStages = leads.filter(
      (l) =>
        l.status === 'Converted' &&
        Array.isArray(l.tasks) &&
        l.tasks.some((st) => !st.completed)
    );

    const items = [];
    if (myPendingTasks.length > 0) {
      items.push({
        id: 'notif-tasks',
        type: 'task',
        title: `${myPendingTasks.length} Assigned Task${
          myPendingTasks.length === 1 ? '' : 's'
        } Pending`,
        subtitle:
          overdueTasks.length > 0
            ? `${overdueTasks.length} overdue — review in My Tasks`
            : 'Update your progress & submit note',
        count: myPendingTasks.length,
        path: '/tasks',
      });
    }
    if (overdueFollowUps.length > 0) {
      items.push({
        id: 'notif-overdue',
        type: 'overdue',
        title: `${overdueFollowUps.length} Overdue Follow-Up${
          overdueFollowUps.length === 1 ? '' : 's'
        }`,
        subtitle: 'Leads past their scheduled follow-up date',
        count: overdueFollowUps.length,
        path: '/follow-ups',
      });
    }
    if (dueTodayFollowUps.length > 0) {
      items.push({
        id: 'notif-today',
        type: 'today',
        title: `${dueTodayFollowUps.length} Follow-Up${
          dueTodayFollowUps.length === 1 ? '' : 's'
        } Due Today`,
        subtitle: 'Scheduled for outreach today',
        count: dueTodayFollowUps.length,
        path: '/follow-ups',
      });
    }
    if (newLeads.length > 0) {
      items.push({
        id: 'notif-new-leads',
        type: 'lead',
        title: `${newLeads.length} New Lead${newLeads.length === 1 ? '' : 's'}`,
        subtitle: 'Awaiting initial contact',
        count: newLeads.length,
        path: '/leads',
        statusFilter: 'New',
      });
    }
    if (activeClientsWithPendingStages.length > 0) {
      items.push({
        id: 'notif-clients',
        type: 'client',
        title: `${activeClientsWithPendingStages.length} Active Client Project${
          activeClientsWithPendingStages.length === 1 ? '' : 's'
        }`,
        subtitle: 'Delivery stages in progress',
        count: activeClientsWithPendingStages.length,
        path: '/clients',
      });
    }

    const totalAlertCount =
      myPendingTasks.length +
      overdueFollowUps.length +
      dueTodayFollowUps.length;

    const navBadges = {
      leads: newLeads.length,
      clients: activeClientsWithPendingStages.length,
      tasks: myPendingTasks.length,
      followups: overdueFollowUps.length + dueTodayFollowUps.length,
    };

    return { items, totalAlertCount, navBadges };
  }, [user, tasksList, leads]);

  const handleSelectNotification = useCallback(
    (item) => {
      if (item.statusFilter) {
        setStatusFilter(item.statusFilter);
        setSourceFilter('All');
        setSearchQuery('');
        setCurrentPage(1);
      }
      if (item.path) {
        navigate(item.path);
      }
    },
    [navigate]
  );

  const handleGlobalSearchSelect = useCallback(
    (item) => {
      if (item.targetType === 'client') {
        setHighlightedClientId(item.targetId);
        navigate('/clients');
        return;
      }
      if (item.targetType === 'task') {
        setHighlightedTaskId(item.targetId);
        navigate('/tasks');
        return;
      }
      if (item.targetType === 'lead') {
        setStatusFilter('All');
        setSourceFilter('All');
        setSearchQuery(item.searchValue || item.title || '');
        setCurrentPage(1);
        navigate('/leads');
        return;
      }
      if (item.path) {
        navigate(item.path);
      }
    },
    [navigate]
  );

  const filteredAndSortedLeads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = leads.filter((lead) => {
      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
      if (sourceFilter !== 'All' && lead.source !== sourceFilter) return false;

      if (query) {
        const matchesQuery = [
          lead.fullName,
          lead.company,
          lead.email,
          lead.phone,
        ].some((field) => (field || '').toLowerCase().includes(query));
        if (!matchesQuery) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === 'name_asc') {
        return (a.fullName || '').localeCompare(b.fullName || '');
      }
      if (sortBy === 'followup_asc') {
        const dateA = normalizeToLocalMidnight(a.nextFollowUp);
        const dateB = normalizeToLocalMidnight(b.nextFollowUp);
        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateA - dateB;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [leads, searchQuery, statusFilter, sourceFilter, sortBy]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex items-center gap-3 text-sm font-medium">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-400" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInPage />;
  }

  const activePageId = PATH_TO_PAGE_ID[currentPath] || 'overview';
  const activePageMeta =
    DASHBOARD_PAGES.find((p) => p.id === activePageId) || DASHBOARD_PAGES[0];
  const pageBgClass =
    theme.pageBackgrounds[activePageId] || theme.pageBackgrounds.overview;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Desktop Sidebar (fixed height, never scrolls with dashboard) */}
      <aside
        className={`hidden h-full w-64 shrink-0 flex-col overflow-hidden border-r ${theme.sidebarBg} ${theme.sidebarBorder} lg:flex`}
      >
        <div className="flex shrink-0 items-center gap-3 px-6 py-4">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${theme.swatch} text-white shadow-sm`}
          >
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">Straveda Leads</p>
          </div>
        </div>

        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3"
        >
          {visiblePages.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activePageId;
            const badgeCount = notificationSummary.navBadges[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive ? theme.activeNav : theme.inactiveNav
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      item.id === 'followups' || item.id === 'tasks'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3.5">
          <div className="mb-3 rounded-xl bg-white/5 px-3.5 py-2.5">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs opacity-75">
              {permissions.role === 'Owner' ? 'Admin' : permissions.role}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSignOutModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium transition hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            className={`relative z-10 flex h-full w-72 flex-col overflow-hidden ${theme.sidebarBg}`}
          >
            <div className="flex shrink-0 items-center justify-between px-5 py-4">
              <div className="flex flex-1 items-center justify-center px-2">
              <GlobalSearchBar
                user={user}
                leads={leads}
                tasksList={tasksList}
                onSelectResult={handleGlobalSearchSelect}
              />
            </div>

            <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${theme.swatch} text-white`}
                >
                  <BarChart3 className="h-4 w-4" />
                </div>
                <span className="font-bold">Straveda Leads</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 opacity-80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3">
              {visiblePages.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activePageId;
                const badgeCount = notificationSummary.navBadges[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive ? theme.activeNav : theme.inactiveNav
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          item.id === 'followups' || item.id === 'tasks'
                            ? 'bg-rose-500 text-white'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0 border-t border-white/10 p-3.5">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setIsSignOutModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area: fixed header, ONLY <main> scrolls */}
      <div
        className={`flex min-w-0 flex-1 flex-col overflow-hidden transition-colors duration-500 ${pageBgClass}`}
      >
        <header className="z-30 shrink-0 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {activePageMeta.label}
                </h1>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Lead Management System
                </p>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center px-2">
              <GlobalSearchBar
                user={user}
                leads={leads}
                tasksList={tasksList}
                onSelectResult={handleGlobalSearchSelect}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <NotificationBell
                notifications={notificationSummary.items}
                totalCount={notificationSummary.totalAlertCount}
                onSelectNotification={handleSelectNotification}
              />

              <button
                type="button"
                onClick={() => {
                  refreshLeads();
                  refreshTasks();
                }}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">
                  {loading ? 'Refreshing...' : 'Refresh'}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {error && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2.5 text-sm font-medium">
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={refreshLeads}
                className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 sm:self-auto"
              >
                Retry
              </button>
            </div>
          )}

          {loading && leads.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-white/90">
              <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
                <RefreshCw className={`h-5 w-5 animate-spin ${theme.accentText}`} />
                <span>Loading leads...</span>
              </div>
            </div>
          ) : (
            <>
              {activePageId === 'overview' && (
                <div className="space-y-5">
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Welcome back, {user.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        You have {leads.length} total leads across your active
                        sales funnel.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('/leads')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${theme.primaryBtn}`}
                      >
                        <span>Manage Leads</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/follow-ups')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>Follow-Ups</span>
                      </button>
                    </div>
                  </div>

                  <StatsCards
                    leads={leads}
                    onSelectStatus={handleSelectStatusFromDashboard}
                  />

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <StatusChart
                      leads={leads}
                      onSelectStatus={handleSelectStatusFromDashboard}
                    />
                    <FollowUpPanel leads={leads} onLeadUpdated={handleLeadUpdated} />
                  </div>
                </div>
              )}

              {activePageId === 'leads' && (
                <div className="space-y-5">
                  <LeadControls
                    searchQuery={searchQuery}
                    onSearchChange={handleSearchChange}
                    statusFilter={statusFilter}
                    onStatusFilterChange={handleStatusFilterChange}
                    sourceFilter={sourceFilter}
                    onSourceFilterChange={handleSourceFilterChange}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                    onAddLead={handleOpenAddModal}
                  />
                  <LeadsTable
                    leads={filteredAndSortedLeads}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                    onEditLead={handleOpenEditModal}
                    onDeleteLead={setDeletingLead}
                    onLeadUpdated={handleLeadUpdated}
                    onGoToClient={handleGoToClient}
                    canDelete={permissions.canDeleteLead}
                  />
                </div>
              )}

              {activePageId === 'clients' && (
                <ClientsPage
                  leads={leads}
                  tasksList={tasksList}
                  templates={masterTemplates}
                  currentUser={user}
                  highlightedClientId={highlightedClientId}
                  onLeadUpdated={handleLeadUpdated}
                  onGoToLeads={() => navigate('/leads')}
                />
              )}

              {activePageId === 'tasks' && (
                <TasksPage
                  user={user}
                  leads={leads}
                  highlightedTaskId={highlightedTaskId}
                  onTasksChanged={setTasksList}
                />
              )}

              {activePageId === 'task-management' && (
                <TaskManagementPage
                  user={user}
                  leads={leads}
                  tasksList={tasksList}
                  templates={masterTemplates}
                  onLeadUpdated={handleLeadUpdated}
                />
              )}

              {activePageId === 'followups' && (
                <div className="space-y-5">
                  <FollowUpPanel leads={leads} onLeadUpdated={handleLeadUpdated} />
                </div>
              )}

              {activePageId === 'analytics' && (
                <AnalyticsPage
                  leads={leads}
                  onSelectStatus={handleSelectStatusFromDashboard}
                />
              )}

              {activePageId === 'master' && (
                <MasterPage
                  templates={masterTemplates}
                  onTemplatesChanged={refreshMasterTemplates}
                  canEdit={permissions.canManageMaster}
                  canDelete={permissions.canDeleteLead}
                />
              )}

              {activePageId === 'team' && (
                <TeamManagementPage
                  masterTemplates={masterTemplates}
                  canDelete={permissions.canDeleteLead}
                  canChangeRole={permissions.role === 'Owner'}
                />
              )}
            </>
          )}
          </div>
        </main>
      </div>

      {isFormModalOpen && (
        <LeadFormModal
          lead={editingLead}
          masterTemplates={masterTemplates}
          onClose={handleCloseFormModal}
          onLeadSaved={handleLeadSaved}
        />
      )}

      {deletingLead && (
        <DeleteConfirmModal
          lead={deletingLead}
          onClose={() => setDeletingLead(null)}
          onLeadDeleted={handleLeadDeleted}
        />
      )}

      <SignOutConfirmModal
        isOpen={isSignOutModalOpen}
        userName={user.name}
        onCancel={() => setIsSignOutModalOpen(false)}
        onConfirm={handleConfirmSignOut}
      />
    </div>
  );
}

export default App;
