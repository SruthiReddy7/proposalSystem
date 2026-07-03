import PDFDocument from 'pdfkit';
import { Readable } from 'stream';
import { IProposal } from '../models/Risk.model';
import { logger } from '../utils/logger';

interface ProposalData {
  proposal: IProposal;
  clientName: string;
  projectName: string;
}

export class PDFGenerationService {
  async generateProposalPDF(data: ProposalData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 60, bottom: 60, left: 60, right: 60 },
        info: {
          Title: `Proposal — ${data.projectName}`,
          Author: 'ProposalForge AI',
          Subject: 'Enterprise Consulting Proposal',
          Keywords: 'proposal, consulting, AI, enterprise',
        },
      });

      const buffers: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const { sections } = data.proposal;

      // ── Color palette
      const INDIGO = '#4f46e5';
      const DARK = '#1e1b4b';
      const GRAY = '#6b7280';
      const LIGHT_GRAY = '#f3f4f6';
      const WHITE = '#ffffff';

      // ── Cover Page ────────────────────────────────────────────
      doc.rect(0, 0, doc.page.width, 200).fill(INDIGO);
      doc.rect(0, 200, doc.page.width, 4).fill('#818cf8');

      doc.fillColor(WHITE).fontSize(28).font('Helvetica-Bold')
        .text('ProposalForge AI', 60, 60);
      doc.fontSize(11).font('Helvetica')
        .text('Enterprise Consulting Proposal', 60, 98);

      doc.fillColor(DARK).fontSize(22).font('Helvetica-Bold')
        .text(data.projectName, 60, 230, { width: 480 });
      doc.fontSize(14).font('Helvetica').fillColor(GRAY)
        .text(`Prepared for: ${data.clientName}`, 60, 280);
      doc.text(`Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 60, 300);
      doc.text('Confidential — For Addressee Only', 60, 320);

      // Score badge
      if (data.proposal.qualityScore?.overall) {
        doc.rect(400, 240, 120, 80).fill(LIGHT_GRAY);
        doc.fillColor(INDIGO).fontSize(32).font('Helvetica-Bold').text(
          String(data.proposal.qualityScore.overall),
          415, 255
        );
        doc.fontSize(11).fillColor(GRAY).font('Helvetica').text('Proposal Score', 410, 295);
      }

      // ── Helper: Section Header
      const sectionHeader = (title: string) => {
        doc.addPage();
        doc.rect(0, 0, doc.page.width, 6).fill(INDIGO);
        doc.fillColor(DARK).fontSize(18).font('Helvetica-Bold')
          .text(title, 60, 40);
        doc.moveDown(0.5);
        doc.moveTo(60, doc.y).lineTo(doc.page.width - 60, doc.y).strokeColor('#e5e7eb').lineWidth(0.5).stroke();
        doc.moveDown(0.5);
      };

      const bodyText = (text: string) => {
        doc.fillColor('#374151').fontSize(11).font('Helvetica')
          .text(text || 'N/A', 60, doc.y, { width: 480, align: 'justify', lineGap: 3 });
        doc.moveDown(1);
      };

      const bulletList = (items: string[]) => {
        items?.forEach((item) => {
          doc.fillColor('#374151').fontSize(11).font('Helvetica')
            .text(`• ${item}`, 72, doc.y, { width: 468 });
          doc.moveDown(0.3);
        });
        doc.moveDown(0.5);
      };

      // ── Executive Summary
      sectionHeader('Executive Summary');
      bodyText(sections?.executiveSummary || '');

      // ── Problem Statement
      sectionHeader('Problem Statement');
      bodyText(sections?.problemStatement || '');

      // ── Proposed Solution
      sectionHeader('Proposed Solution');
      bodyText(sections?.proposedSolution || '');

      // ── Scope of Work
      sectionHeader('Scope of Work');
      doc.fillColor(DARK).fontSize(13).font('Helvetica-Bold').text('Inclusions', 60, doc.y);
      doc.moveDown(0.3);
      bulletList(sections?.scopeOfWork?.inclusions || []);

      doc.fillColor(DARK).fontSize(13).font('Helvetica-Bold').text('Exclusions', 60, doc.y);
      doc.moveDown(0.3);
      bulletList(sections?.scopeOfWork?.exclusions || []);

      // ── Technical Approach
      sectionHeader('Technical Approach & Architecture');
      bodyText(sections?.technicalApproach || '');
      bodyText(sections?.architecture || '');

      // ── Implementation Methodology
      sectionHeader('Implementation Methodology');
      bodyText(sections?.implementationMethodology || '');

      // ── Project Timeline
      sectionHeader('Project Timeline & Milestones');
      bodyText(sections?.projectTimeline || '');

      // ── Team Structure
      sectionHeader('Team Structure & Qualifications');
      bodyText(sections?.teamStructure || '');
      bodyText(sections?.qualifications || '');

      // ── Budget
      sectionHeader('Commercial Proposal & Budget');
      bodyText(sections?.budgetSummary || '');

      // ── ROI
      sectionHeader('Return on Investment');
      bodyText(sections?.roi || '');

      // ── Risk Management
      sectionHeader('Risk Management');
      bodyText(sections?.riskManagement || '');

      // ── Case Studies
      if (sections?.caseStudies?.length) {
        sectionHeader('Relevant Case Studies');
        sections.caseStudies.forEach((cs, i) => {
          doc.fillColor(DARK).fontSize(13).font('Helvetica-Bold').text(`${i + 1}. ${cs.title}`, 60, doc.y);
          doc.moveDown(0.3);
          doc.fillColor(GRAY).fontSize(10).font('Helvetica-Bold').text('Challenge:', 60, doc.y);
          doc.fillColor('#374151').font('Helvetica').text(cs.challenge, 60, doc.y, { width: 480 });
          doc.moveDown(0.3);
          doc.fillColor(GRAY).fontSize(10).font('Helvetica-Bold').text('Solution:', 60, doc.y);
          doc.fillColor('#374151').font('Helvetica').text(cs.solution, 60, doc.y, { width: 480 });
          doc.moveDown(0.3);
          doc.fillColor(GRAY).fontSize(10).font('Helvetica-Bold').text('Outcome:', 60, doc.y);
          doc.fillColor('#374151').font('Helvetica').text(cs.outcome, 60, doc.y, { width: 480 });
          doc.moveDown(1);
        });
      }

      // ── Footer on every page
      const totalPages = doc.bufferedPageRange().count;
      for (let i = 0; i < totalPages; i++) {
        doc.switchToPage(i);
        doc.fillColor(GRAY).fontSize(9)
          .text(
            `ProposalForge AI — Confidential | Page ${i + 1} of ${totalPages}`,
            60, doc.page.height - 40,
            { width: 480, align: 'center' }
          );
      }

      doc.end();
      logger.info(`PDF generated: ${data.projectName} (${totalPages} pages)`);
    });
  }
}
