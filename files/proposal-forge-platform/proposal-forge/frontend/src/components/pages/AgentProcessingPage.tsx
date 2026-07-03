import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';
import { Bot, CheckCircle2, Circle, Loader2, Play, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AgentState {
  id: string;
  name: string;
  label: string;
  description: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  progress: number;
  message: string;
  tokensUsed: number;
  durationMs: number;
  color: string;
  bgColor: string;
}

interface LogEntry {
  agent: string;
  agentLabel: string;
  message: string;
  timestamp: string;
  type: 'progress' | 'started' | 'completed' | 'failed';
}

const AGENTS: AgentState[] = [
  { id: 'business_analyst_agent', name: 'Business Analyst Agent', label: 'BA', description: 'BRD · SRS · User Stories · Gap Analysis', status: 'idle', progress: 0, message: 'Awaiting trigger', tokensUsed: 0, durationMs: 0, color: 'text-indigo-600', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30' },
  { id: 'solution_architect_agent', name: 'Solution Architect Agent', label: 'SA', description: 'Architecture · API Design · Tech Stack', status: 'idle', progress: 0, message: 'Awaiting BA agent', tokensUsed: 0, durationMs: 0, color: 'text-teal-600', bgColor: 'bg-teal-50 dark:bg-teal-950/30' },
  { id: 'project_manager_agent', name: 'Project Manager Agent', label: 'PM', description: 'WBS · Sprint Plan · Milestones', status: 'idle', progress: 0, message: 'Awaiting SA agent', tokensUsed: 0, durationMs: 0, color: 'text-sky-600', bgColor: 'bg-sky-50 dark:bg-sky-950/30' },
  { id: 'cost_estimation_agent', name: 'Cost Estimation Agent', label: 'CE', description: 'Effort · Budget · Resource Allocation', status: 'idle', progress: 0, message: 'Awaiting PM agent', tokensUsed: 0, durationMs: 0, color: 'text-emerald-600', bgColor: 'bg-emerald-50 dark:bg-emerald-950/30' },
  { id: 'risk_analysis_agent', name: 'Risk Analysis Agent', label: 'RA', description: 'Risk Matrix · Mitigation Plan', status: 'idle', progress: 0, message: 'Awaiting CE agent', tokensUsed: 0, durationMs: 0, color: 'text-rose-600', bgColor: 'bg-rose-50 dark:bg-rose-950/30' },
  { id: 'proposal_writer_agent', name: 'Proposal Writer Agent', label: 'PW', description: 'Executive Summary · Final Proposal', status: 'idle', progress: 0, message: 'Awaiting RA agent', tokensUsed: 0, durationMs: 0, color: 'text-purple-600', bgColor: 'bg-purple-50 dark:bg-purple-950/30' },
];

const ACCENT_COLORS: Record<string, string> = {
  business_analyst_agent: '#4f46e5',
  solution_architect_agent: '#0d9488',
  project_manager_agent: '#0ea5e9',
  cost_estimation_agent: '#10b981',
  risk_analysis_agent: '#e11d48',
  proposal_writer_agent: '#7c3aed',
};

export default function AgentProcessingPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentState[]>(AGENTS);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [totalTokens, setTotalTokens] = useState(0);
  const logRef = useRef<HTMLDivElement>(null);

  const updateAgent = (agentId: string, updates: Partial<AgentState>) => {
    setAgents((prev) => prev.map((a) => a.id === agentId ? { ...a, ...updates } : a));
  };

  const addLog = useCallback((entry: LogEntry) => {
    setLogs((prev) => [...prev.slice(-99), entry]);
    setTimeout(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, 50);
  }, []);

  const onAgentProgress = useCallback((e: { agent: string; message: string; progress: number; timestamp: string }) => {
    updateAgent(e.agent, { progress: e.progress, message: e.message, status: 'running' });
    const agentDef = AGENTS.find((a) => a.id === e.agent);
    addLog({ agent: e.agent, agentLabel: agentDef?.label || '??', message: e.message, timestamp: e.timestamp, type: 'progress' });
  }, [addLog]);

  const onAgentStarted = useCallback((e: { agent: string; timestamp: string }) => {
    updateAgent(e.agent, { status: 'running', progress: 5 });
  }, []);

  const onAgentCompleted = useCallback((e: { agent: string; success: boolean; tokensUsed: number; timestamp: string }) => {
    updateAgent(e.agent, {
      status: e.success ? 'completed' : 'failed',
      progress: e.success ? 100 : agents.find((a) => a.id === e.agent)?.progress || 0,
      tokensUsed: e.tokensUsed,
    });
    setTotalTokens((t) => t + e.tokensUsed);
  }, [agents]);

  const onPipelineCompleted = useCallback(() => {
    setIsRunning(false);
    setIsDone(true);
  }, []);

  useSocket({
    projectId: projectId || '',
    onAgentProgress,
    onAgentStarted,
    onAgentCompleted,
    onPipelineCompleted,
  });

  const runPipeline = async () => {
    if (!projectId || isRunning) return;
    setIsRunning(true);
    setIsDone(false);
    setLogs([]);
    setAgents(AGENTS.map((a) => ({ ...a, status: 'idle', progress: 0, tokensUsed: 0 })));
    try {
      await api.post(`/agents/${projectId}/run`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Failed to start pipeline');
      setIsRunning(false);
    }
  };

  const completedCount = agents.filter((a) => a.status === 'completed').length;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Agent Processing</h1>
          <p className="text-sm text-muted-foreground">Multi-agent CrewAI pipeline · {completedCount}/6 complete</p>
        </div>
        <div className="flex items-center gap-3">
          {isDone && (
            <button onClick={() => navigate(`/projects/${projectId}/proposal`)}
              className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-500">
              View Proposal <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={runPipeline} disabled={isRunning}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {isRunning ? 'Running…' : isDone ? 'Re-run Pipeline' : 'Run All Agents'}
          </button>
        </div>
      </div>

      {/* Overall progress */}
      {(isRunning || isDone) && (
        <div className="section-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground">Pipeline Progress</span>
            <span className="text-xs font-medium">{completedCount}/6 agents · {totalTokens.toLocaleString()} tokens</span>
          </div>
          <div className="agent-bar">
            <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${(completedCount / 6) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-5">
        {/* Agent cards */}
        <div className="space-y-3">
          {agents.map((agent) => (
            <div key={agent.id} className={cn('section-card border-l-4 transition-all', {
              'border-l-slate-200': agent.status === 'idle',
              'border-l-indigo-500': agent.status === 'running',
              'border-l-emerald-500': agent.status === 'completed',
              'border-l-red-500': agent.status === 'failed',
            })}>
              <div className="flex items-start gap-3">
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0', agent.bgColor, agent.color)}>
                  {agent.label}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{agent.name}</p>
                    <div className="ml-auto flex-shrink-0">
                      {agent.status === 'idle' && <Circle className="w-3.5 h-3.5 text-muted-foreground" />}
                      {agent.status === 'running' && <Loader2 className={cn('w-3.5 h-3.5 animate-spin', agent.color)} />}
                      {agent.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                      {agent.status === 'failed' && <Circle className="w-3.5 h-3.5 text-red-500" />}
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{agent.description}</p>
                  <div className="agent-bar mt-2">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${agent.progress}%`, backgroundColor: ACCENT_COLORS[agent.id] }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">{agent.message}</p>
                  {agent.tokensUsed > 0 && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">{agent.tokensUsed.toLocaleString()} tokens</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Live log */}
        <div className="section-card flex flex-col" style={{ height: 520 }}>
          <div className="flex items-center gap-2 mb-3 flex-shrink-0">
            <Bot className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold">Agent Collaboration Log</h2>
            {isRunning && <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-600 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Live</span>}
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto space-y-2 pr-1">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Bot className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs">Run agents to see live collaboration log</p>
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className="flex gap-2.5">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: ACCENT_COLORS[log.agent] || '#6b7280' }}
                  >
                    {log.agentLabel}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="bg-muted rounded-lg rounded-tl-none px-3 py-2">
                      <p className="text-xs text-foreground leading-relaxed">{log.message}</p>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
