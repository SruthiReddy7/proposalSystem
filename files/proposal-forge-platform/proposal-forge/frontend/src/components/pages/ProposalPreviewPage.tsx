// ProposalPreviewPage.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { FileText, CheckCircle2, Download } from 'lucide-react';

const MOCK_PROPOSAL = {
  qualityScore: { overall: 92, completeness: 96, technicalDepth: 89, commercialClarity: 94, riskCoverage: 88, executiveSummaryQuality: 96 },
  sections: {
    executiveSummary: `ProposalForge AI presents this comprehensive digital transformation proposal in response to your RFP for a next-generation AI-powered operations platform. Our proposed solution leverages cutting-edge technologies including GPT-4o, microservices architecture, and a cloud-native AWS deployment to deliver measurable business outcomes.\n\nWith our team of 14 dedicated specialists — including senior architects, AI engineers, and domain experts — we will deliver this platform in 24 months at a total investment of $502,660, projecting a 340% ROI within 3 years of go-live.\n\nOur approach combines proven enterprise methodologies (Agile/SAFe) with state-of-the-art AI capabilities to reduce your proposal generation time from 2 days to under 5 minutes, while improving proposal quality scores by 40% and win rates from 42% to an estimated 66%.`,
    problemStatement: `Your organization currently faces critical operational challenges: fragmented workflows across multiple systems, manual proposal generation averaging 2 full business days per document, limited ability to extract actionable insights from RFP documents at scale, and growing competitive pressure requiring faster, higher-quality responses.\n\nThese challenges translate directly to lost revenue opportunities, increased operational costs, and competitive disadvantage in a market where response speed and proposal quality are key differentiators.`,
    proposedSolution: `Our Multi-Agent AI Platform introduces a 6-agent orchestration system built on LangChain and GPT-4o that automates the entire presales workflow — from RFP analysis to professional proposal generation. Each agent is specialized: the Business Analyst Agent extracts requirements and generates BRDs; the Solution Architect Agent designs technical solutions; the Project Manager Agent creates detailed WBS and timelines; the Cost Estimation Agent produces accurate budgets; the Risk Analysis Agent identifies and mitigates risks; and finally the Proposal Writer Agent compiles everything into a polished, client-ready document.\n\nThe platform is built on a cloud-native microservices architecture on AWS, ensuring 99.9% availability, horizontal scalability, and enterprise-grade security.`,
  },
  metadata: { totalPages: 42, wordCount: 8500, agentsInvolved: 6 },
  status: 'review',
};

export function ProposalPreviewPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState(MOCK_PROPOSAL);

  useEffect(() => {
    if (!projectId) return;
    api.get(`/proposals/${projectId}`)
      .then(({ data }) => { if (data.data) setProposal(data.data); })
      .catch(() => {});
  }, [projectId]);

  const score = proposal.qualityScore;
  const circumference = 2 * Math.PI * 44;
  const offset = circumference - (score.overall / 100) * circumference;

  const scoreRows = [
    { label: 'Completeness', value: score.completeness, color: 'bg-emerald-500' },
    { label: 'Technical Depth', value: score.technicalDepth, color: 'bg-indigo-500' },
    { label: 'Commercial Clarity', value: score.commercialClarity, color: 'bg-teal-500' },
    { label: 'Risk Coverage', value: score.riskCoverage, color: 'bg-amber-500' },
    { label: 'Executive Summary', value: score.executiveSummaryQuality, color: 'bg-purple-500' },
  ];

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Proposal Preview</h1>
          <p className="text-sm text-muted-foreground">{proposal.metadata.totalPages} pages · {proposal.metadata.wordCount?.toLocaleString()} words · {proposal.metadata.agentsInvolved} agents</p>
        </div>
        <button onClick={() => navigate(`/projects/${projectId}/export`)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg">
          <Download className="w-4 h-4" /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Score panel */}
        <div className="section-card flex flex-col items-center">
          <h2 className="text-sm font-semibold mb-4 self-start">Quality Score</h2>
          <svg width="110" height="110" viewBox="0 0 110 110" className="mb-4">
            <circle cx="55" cy="55" r="44" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
            <circle cx="55" cy="55" r="44" fill="none" stroke="#4f46e5" strokeWidth="8"
              strokeDasharray={circumference} strokeDashoffset={offset}
              strokeLinecap="round" transform="rotate(-90 55 55)" style={{ transition: 'stroke-dashoffset 1s ease' }} />
            <text x="55" y="51" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">{score.overall}</text>
            <text x="55" y="65" textAnchor="middle" fontSize="10" fill="#94a3b8">/100</text>
          </svg>
          <div className="w-full space-y-2.5">
            {scoreRows.map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-medium">{row.value}%</span>
                </div>
                <div className="agent-bar">
                  <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.value}%`, transition: 'width 1s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Proposal sections */}
        <div className="col-span-2 section-card overflow-y-auto" style={{ maxHeight: 560 }}>
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold">Proposal Content</h2>
            <span className={`tag text-[10px] ml-auto ${proposal.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'} capitalize`}>
              {proposal.status}
            </span>
          </div>

          <div className="space-y-6">
            {[
              { title: 'Executive Summary', content: proposal.sections.executiveSummary },
              { title: 'Problem Statement', content: proposal.sections.problemStatement },
              { title: 'Proposed Solution', content: proposal.sections.proposedSolution },
            ].map((section) => (
              <div key={section.title}>
                <h3 className="text-base font-bold mb-2 text-foreground">{section.title}</h3>
                <div className="h-px bg-border mb-3" />
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">{section.content}</p>
              </div>
            ))}

            <div className="bg-muted rounded-xl p-4 text-center">
              <p className="text-xs text-muted-foreground">Additional sections (Architecture, Timeline, Budget, Risk, Team, Case Studies) available in the full export.</p>
              <button onClick={() => navigate(`/projects/${projectId}/export`)}
                className="mt-2 text-xs text-indigo-600 font-medium hover:text-indigo-500">
                Export Full Proposal →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProposalPreviewPage;
