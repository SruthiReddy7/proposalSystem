import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/project.store';
import { useAuthStore } from '@/stores/auth.store';
import { Plus, TrendingUp, FileText, Award, Clock, ArrowRight, Bot } from 'lucide-react';
import { formatCurrency, formatDate, getStatusColor, capitalize } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const MOCK_CHART = [
  { month: 'Jan', proposals: 3 }, { month: 'Feb', proposals: 5 },
  { month: 'Mar', proposals: 4 }, { month: 'Apr', proposals: 8 },
  { month: 'May', proposals: 6 }, { month: 'Jun', proposals: 12 },
];

export default function DashboardPage() {
  const { projects, fetchProjects, isLoading } = useProjectStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const stats = {
    total: projects.length,
    won: projects.filter((p) => p.status === 'won').length,
    pipeline: 4200000,
    avgTime: '4.3m',
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Good morning, {user?.firstName} 👋</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Here's what's happening with your proposals today.</p>
        </div>
        <button
          onClick={() => navigate('/new')}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Proposal
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Active Proposals', value: stats.total, sub: '↑ 3 this week', icon: FileText, color: 'text-indigo-600' },
          { label: 'Proposals Won', value: stats.won, sub: `${stats.total ? Math.round(stats.won / stats.total * 100) : 0}% win rate`, icon: Award, color: 'text-emerald-600' },
          { label: 'Total Pipeline', value: formatCurrency(stats.pipeline), sub: '↑ $800K this month', icon: TrendingUp, color: 'text-blue-600' },
          { label: 'Avg. Gen Time', value: stats.avgTime, sub: 'vs 2 days manual', icon: Clock, color: 'text-amber-600' },
        ].map((m) => (
          <div key={m.label} className="section-card flex items-start gap-3">
            <div className={`w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 ${m.color}`}>
              <m.icon className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{m.label}</p>
              <p className="text-xl font-semibold mt-0.5">{m.value}</p>
              <p className="text-[11px] text-emerald-600 mt-0.5">{m.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Recent Proposals */}
        <div className="section-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Recent Proposals</h2>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </div>
            <button onClick={() => navigate('/new')} className="flex items-center gap-1 text-xs text-indigo-600 font-medium hover:text-indigo-500">
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-10">
              <Bot className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No proposals yet.</p>
              <button onClick={() => navigate('/new')} className="mt-3 text-xs text-indigo-600 font-medium hover:text-indigo-500">
                Create your first proposal →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {projects.slice(0, 5).map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-3 py-3 cursor-pointer hover:bg-muted -mx-5 px-5 transition-colors"
                  onClick={() => navigate(`/projects/${p._id}/agents`)}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{p.clientName} · {formatDate(p.createdAt)}</p>
                  </div>
                  <span className={`tag text-[10px] ${getStatusColor(p.status)}`}>{capitalize(p.status)}</span>
                  {p.proposalScore && (
                    <span className="text-xs font-semibold text-emerald-600">{p.proposalScore}</span>
                  )}
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="section-card">
          <h2 className="text-sm font-semibold mb-1">Proposals Generated</h2>
          <p className="text-xs text-muted-foreground mb-4">Monthly trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={MOCK_CHART} barSize={28}>
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="proposals" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          {/* Quick actions */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: 'Upload RFP', onClick: () => navigate('/new'), color: 'text-indigo-600' },
              { label: 'Run Agents', onClick: () => navigate('/new'), color: 'text-teal-600' },
              { label: 'Export PDF', onClick: () => navigate('/new'), color: 'text-purple-600' },
            ].map((a) => (
              <button
                key={a.label}
                onClick={a.onClick}
                className="bg-muted hover:bg-border rounded-lg py-2 text-xs font-medium transition-colors"
              >
                <span className={a.color}>{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
