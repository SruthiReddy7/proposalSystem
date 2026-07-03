import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/project.store';
import { Loader2, ArrowRight } from 'lucide-react';

const TEMPLATES = [
  { id: 'accenture', label: 'Accenture Style', desc: 'Strategy-first, executive focus' },
  { id: 'mckinsey', label: 'McKinsey Style', desc: 'Data-driven, concise' },
  { id: 'tcs', label: 'TCS / Infosys Style', desc: 'Technical depth, detailed' },
];

const INDUSTRIES = [
  { value: 'banking_financial', label: 'Banking & Financial Services' },
  { value: 'healthcare', label: 'Healthcare & Life Sciences' },
  { value: 'retail_ecommerce', label: 'Retail & E-Commerce' },
  { value: 'manufacturing', label: 'Manufacturing & Supply Chain' },
  { value: 'telecom_media', label: 'Telecom & Media' },
  { value: 'government', label: 'Government & Public Sector' },
  { value: 'education', label: 'Education' },
  { value: 'energy', label: 'Energy & Utilities' },
  { value: 'other', label: 'Other' },
];

const DOC_TYPES = [
  { value: 'rfp', label: 'RFP – Request for Proposal' },
  { value: 'rfi', label: 'RFI – Request for Information' },
  { value: 'tender', label: 'Tender Document' },
  { value: 'business_requirements', label: 'Business Requirements' },
  { value: 'sow', label: 'Statement of Work' },
];

export default function NewProposalPage() {
  const [form, setForm] = useState({
    name: '', clientName: '', documentType: 'rfp', industry: 'banking_financial',
    proposalTemplate: 'accenture', targetTimeline: '6 months',
    budgetRange: { min: 500000, max: 1000000, currency: 'USD' },
  });
  const [isLoading, setIsLoading] = useState(false);
  const { createProject, setCurrentProject } = useProjectStore();
  const navigate = useNavigate();

  const inp = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const project = await createProject(form);
      setCurrentProject(project);
      navigate(`/projects/${project._id}/upload`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">New Proposal</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure project details before uploading requirements</p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div className="section-card space-y-4">
          <h2 className="text-sm font-semibold">Project Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Project Name *</label>
              <input required className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Digital Transformation 2025" value={form.name} onChange={(e) => inp('name', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Client Name *</label>
              <input required className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Axis Bank" value={form.clientName} onChange={(e) => inp('clientName', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Document Type</label>
              <select className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={form.documentType} onChange={(e) => inp('documentType', e.target.value)}>
                {DOC_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Industry</label>
              <select className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={form.industry} onChange={(e) => inp('industry', e.target.value)}>
                {INDUSTRIES.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Target Timeline</label>
            <select className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={form.targetTimeline} onChange={(e) => inp('targetTimeline', e.target.value)}>
              {['3 months', '6 months', '9 months', '12 months', '18 months', '24 months'].map((t) =>
                <option key={t}>{t}</option>
              )}
            </select>
          </div>
        </div>

        <div className="section-card space-y-3">
          <h2 className="text-sm font-semibold">Proposal Template</h2>
          <div className="grid grid-cols-3 gap-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.id} type="button"
                onClick={() => inp('proposalTemplate', t.id)}
                className={`text-left p-3 rounded-lg border-2 transition-all ${
                  form.proposalTemplate === t.id
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                    : 'border-border hover:border-indigo-300'
                }`}
              >
                <p className={`text-xs font-semibold ${form.proposalTemplate === t.id ? 'text-indigo-600' : ''}`}>{t.label}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit" disabled={isLoading || !form.name || !form.clientName}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
          Continue to Upload
        </button>
      </form>
    </div>
  );
}
