import { Outlet, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useProjectStore } from '@/stores/project.store';
import {
  LayoutDashboard, Plus, Upload, Bot, Network, ListTree,
  Receipt, ShieldAlert, FileText, Download, LogOut,
  ChevronRight, Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const topNavItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/new', label: 'New Proposal', icon: Plus },
];

function ProjectNavItems({ projectId }: { projectId: string }) {
  const base = `/projects/${projectId}`;
  const items = [
    { to: `${base}/upload`, label: 'Upload RFP', icon: Upload },
    { to: `${base}/agents`, label: 'Agent Processing', icon: Bot },
    { to: `${base}/architecture`, label: 'Architecture', icon: Network },
    { to: `${base}/wbs`, label: 'WBS & Timeline', icon: ListTree },
    { to: `${base}/budget`, label: 'Budget', icon: Receipt },
    { to: `${base}/risks`, label: 'Risk Dashboard', icon: ShieldAlert },
    { to: `${base}/proposal`, label: 'Proposal Preview', icon: FileText },
    { to: `${base}/export`, label: 'Export', icon: Download },
  ];

  return (
    <>
      <div className="px-3 mb-1 mt-4">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Current Project</p>
      </div>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            cn('sidebar-item', isActive && 'active')
          }
        >
          <item.icon className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{item.label}</span>
        </NavLink>
      ))}
    </>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const { currentProject } = useProjectStore();
  const { projectId } = useParams();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const activeProjectId = projectId || currentProject?._id;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col bg-card border-r border-border">
        {/* Logo */}
        <div className="px-4 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[hsl(var(--brand))] flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground leading-none">ProposalForge</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">AI · Enterprise</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          <div className="px-1 mb-1">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Overview</p>
          </div>
          {topNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) => cn('sidebar-item', isActive && 'active')}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {activeProjectId && <ProjectNavItems projectId={activeProjectId} />}
        </nav>

        {/* User footer */}
        <div className="px-3 py-3 border-t border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[hsl(var(--brand))] flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] text-muted-foreground truncate capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
            <button onClick={handleLogout} className="text-muted-foreground hover:text-foreground transition-colors" title="Log out">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
