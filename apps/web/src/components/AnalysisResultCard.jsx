import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Activity, Eye, Volume2, FileText, Download } from 'lucide-react';
import ConfidenceGauge from '@/components/ConfidenceGauge.jsx';
import { Button } from '@/components/ui/button';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';

const AnalysisResultCard = ({ analysis }) => {
  const isDeepfake = analysis.verdict === 'Deepfake';
  const riskColors = {
    Low: 'bg-green-500/10 text-green-700 dark:text-green-400',
    Medium: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
    High: 'bg-red-500/10 text-red-700 dark:text-red-400'
  };

  const handleDownloadHumanReport = () => {
    if (!analysis) return;
    try {
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const margin = 20;
      let y = 20;

      // Header Banner
      doc.setFillColor(15, 23, 42); // Navy
      doc.rect(0, 0, pageW, 30, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('DEEP TRUST', margin, 14);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('EXECUTIVE VERIFICATION REPORT (LAYER 1)', margin, 22);
      doc.text(`Generated: ${new Date().toLocaleString()}`, pageW - margin, 20, { align: 'right' });

      y = 45;

      // Final Result Box
      const isDeepfake = analysis.verdict === 'Deepfake';
      const primaryColor = isDeepfake ? [220, 38, 38] : [34, 197, 94]; // Red vs Green
      
      doc.setFillColor(248, 250, 252); // Light slate background
      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(1.5);
      doc.roundedRect(margin, y, pageW - margin * 2, 42, 2, 2, 'FD');

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('EXECUTIVE VERDICT & ASSESSMENT', pageW / 2, y + 9, { align: 'center' });

      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFontSize(22);
      doc.text(analysis.verdict.toUpperCase(), pageW / 2, y + 22, { align: 'center' });

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Overall Confidence: ${analysis.confidence}%    |    Risk Assessment: ${analysis.riskLevel.toUpperCase()} RISK`, pageW / 2, y + 33, { align: 'center' });

      y += 54;

      // WHY Section
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('WHY THIS VERDICT?', margin, y);
      
      doc.setLineWidth(0.5);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 3, pageW - margin, y + 3);

      y += 12;

      const isImage = analysis.fileType === 'Image' || (analysis.fileType && analysis.fileType.startsWith('image/')) || (/\.(jpe?g|png|webp|bmp)$/i.test(analysis.fileName || ''));
      const defaultGw = isImage ? { visual: 1.0, audio: 0.0, textual: 0.0 } : { visual: 0.33, audio: 0.33, textual: 0.33 };
      const gw = analysis.gatingWeights || defaultGw;

      const drawModalityRow = (label, details, weight, curY, isApplicable = true) => {
        // Background card
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(margin, curY - 5, pageW - margin * 2, 19, 2, 2, 'F');
        
        // Modality accent bar on left
        doc.setFillColor(30, 41, 59);
        doc.rect(margin, curY - 5, 2.5, 19, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(label, margin + 6, curY + 2);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(details, margin + 6, curY + 7);

        // Draw visual weight bar track
        doc.setFillColor(226, 232, 240);
        doc.rect(margin + 6, curY + 10.5, 95, 2, 'F');
        
        // Draw colored weight share fill if applicable
        if (isApplicable && weight > 0) {
          doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
          doc.rect(margin + 6, curY + 10.5, 95 * Math.min(1.0, weight), 2, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        const influenceText = isApplicable ? `Influence: ${(weight * 100).toFixed(1)}%` : 'Influence: N/A';
        doc.text(influenceText, pageW - margin - 6, curY + 5, { align: 'right' });
      };

      drawModalityRow('VISUAL MODALITY', 'Visual spatial-temporal artifact patterns analyzed', gw.visual, y, true);
      y += 24;
      drawModalityRow('AUDIO MODALITY', isImage ? 'Audio modality bypassed - no audio track in image input' : 'Acoustic vocal frequencies and spoofing markers analyzed', gw.audio, y, !isImage);
      y += 24;
      drawModalityRow('SPEECH & LIP-SYNC', isImage ? 'Speech-viseme consistency bypassed - not applicable for static images' : 'Textual viseme-lip sync consistency alignment analyzed', gw.textual, y, !isImage);

      y += 24;

      // Flowchart Diagram
      const drawBlock = (x, title, subtitle) => {
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.4);
        doc.roundedRect(x, y, 40, 13, 1.5, 1.5, 'FD');
        doc.setTextColor(71, 85, 105);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.text(title, x + 20, y + 5.5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(subtitle, x + 20, y + 10, { align: 'center' });
      };

      drawBlock(margin + 5, 'VISUAL', isImage ? '(100.0%)' : `(${(gw.visual*100).toFixed(1)}%)`);
      drawBlock(margin + 65, 'AUDIO', isImage ? '(N/A)' : `(${(gw.audio*100).toFixed(1)}%)`);
      drawBlock(margin + 125, 'SPEECH-LIP', isImage ? '(N/A)' : `(${(gw.textual*100).toFixed(1)}%)`);

      y += 13;

      // Connector Lines
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.6);
      doc.line(45, y, 45, y + 6);
      doc.line(165, y, 165, y + 6);
      doc.line(45, y + 6, 165, y + 6);
      doc.line(105, y, 105, y + 10);
      doc.line(105, y + 6, 105, y + 10);

      y += 10;

      // Fusion Process Node
      doc.setFillColor(30, 41, 59); // Dark navy
      doc.roundedRect(margin + 50, y, 70, 9, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('ADAPTIVE EVIDENCE FUSION', pageW / 2, y + 6, { align: 'center' });

      y += 9;

      // Final Arrow down
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.6);
      doc.line(105, y, 105, y + 6);
      doc.line(103, y + 4, 105, y + 6);
      doc.line(107, y + 4, 105, y + 6);

      y += 6;

      // Final Result block
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.roundedRect(pageW / 2 - 45, y, 90, 10, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`${analysis.verdict.toUpperCase()} (${analysis.confidence}% CONFIDENCE)`, pageW / 2, y + 6.5, { align: 'center' });

      y += 18;

      // WHY THIS RESULT?
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('DECISION RATIONALE & EVIDENCE', margin, y);
      
      doc.setLineWidth(0.5);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 2, pageW - margin, y + 2);

      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      
      const explainLines = [];
      explainLines.push('Multiple evidence sources were analyzed and combined dynamically using Adaptive Softmax Gating.');
      
      let maxMod = 'visual';
      if (gw.audio > gw.visual && gw.audio > gw.textual) maxMod = 'audio';
      if (gw.textual > gw.visual && gw.textual > gw.audio) maxMod = 'textual';

      if (maxMod === 'textual') {
        explainLines.push('The speech-to-mouth consistency evidence had the largest influence on the final decision.');
        explainLines.push('This indicates that the synchronization between vocal phonemes and lip motions strongly aligned with authentic speaking patterns.');
      } else if (maxMod === 'visual') {
        explainLines.push('The visual evidence from face frames had the largest influence on the final decision.');
        explainLines.push('The system evaluated the frame sequences for digital manipulation artifacts, blending defects, and spatial irregularities.');
      } else {
        explainLines.push('The audio voice signature had the largest influence on the final decision.');
        explainLines.push('The system examined the acoustic frequencies for synthetic generation patterns, vocoder footprints, or spectrographic discrepancies.');
      }

      if (analysis.notes) {
        explainLines.push(`Decision Context: ${analysis.notes}`);
      }

      explainLines.forEach((line) => {
        const split = doc.splitTextToSize(line.replace(/—/g, '-').replace(/↔/g, '<->'), pageW - margin * 2);
        doc.text(split, margin, y);
        y += split.length * 4.5 + 2;
      });

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('DeepTrust - Verification Report | Executive Summary (Layer 1)', pageW / 2, 285, { align: 'center' });

      const safeFileName = (analysis.fileName ?? 'analysis').replace(/\.[^.]+$/, '');
      doc.save(`DeepTrust_Human_Report_${safeFileName}.pdf`);
      toast.success('Human-friendly report downloaded successfully!');
    } catch (err) {
      console.error('Human PDF generation error:', err);
      toast.error('Human PDF generation failed.');
    }
  };

  const handleDownloadTechnicalReport = () => {
    if (!analysis) return;
    const filename = analysis.fileName || 'live_webcam_capture.webm';
    const filetype = analysis.fileType || (
      filename.endsWith('.mp4') ? 'video/mp4' :
      (filename.endsWith('.jpg') || filename.endsWith('.jpeg')) ? 'image/jpeg' :
      filename.endsWith('.png') ? 'image/png' : 'video/webm'
    );
    try {
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const margin = 20;
      
      const drawPageHeaderAndFooter = (pageTitle, pageNum, totalPages) => {
        // Draw Header Banner
        doc.setFillColor(15, 23, 42); // Navy
        doc.rect(0, 0, pageW, 20, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('DEEP TRUST TECHNICAL SUMMARY REPORT', margin, 10);
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(pageTitle.toUpperCase().replace(/—/g, '-'), margin, 15);
        doc.text('Engine: v2.0-Alpha', pageW - margin, 13, { align: 'right' });

        // Draw Footer
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`DeepTrust - Technical Evaluation Report | Page ${pageNum} of ${totalPages}`, pageW / 2, 287, { align: 'center' });
        doc.text('Confidential Research Output', margin, 287);
        doc.text(`System Date: ${new Date().toLocaleDateString()}`, pageW - margin, 287, { align: 'right' });
      };

      const addPageTitle = (title, startY) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(15, 23, 42);
        doc.text(title.replace(/—/g, '-'), margin, startY);
        
        doc.setLineWidth(0.5);
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, startY + 2, pageW - margin, startY + 2);
        return startY + 10;
      };

      const breakLongString = (str, maxLen = 30) => {
        if (!str) return str;
        if (str.includes(' ') && str.length < maxLen * 2) return str;
        const regex = new RegExp(`(.{1,${maxLen}})`, 'g');
        return str.match(regex)?.join(' ') || str;
      };

      const addDetailRow = (label, value, startY) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(label, margin, startY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        
        let valStr = String(value ?? 'N/A').replace(/—/g, '-').replace(/↔/g, '<->');
        valStr = breakLongString(valStr, 35);
        const splitVal = doc.splitTextToSize(valStr, pageW - margin * 2 - 60);
        doc.text(splitVal, margin + 60, startY);
        return startY + (splitVal.length * 4) + 2;
      };

      const isImage = analysis.fileType === 'Image' || (analysis.fileType && analysis.fileType.startsWith('image/')) || (/\.(jpe?g|png|webp|bmp)$/i.test(filename || ''));
      const defaultGw = isImage ? { visual: 1.0, audio: 0.0, textual: 0.0 } : { visual: 0.33, audio: 0.33, textual: 0.33 };
      const gw = analysis.gatingWeights || defaultGw;
      let dominantModality = 'Visual';
      if (gw.audio > gw.visual && gw.audio > gw.textual) {
        dominantModality = 'Audio';
      } else if (gw.textual > gw.visual && gw.textual > gw.audio) {
        dominantModality = 'Speech Sync';
      }

      // ────────────────────────────────────────────────────────────────
      // PAGE 1: SUMMARY & LIMITED RESULT
      // ────────────────────────────────────────────────────────────────
      drawPageHeaderAndFooter('PAGE 1 - ANALYSIS SUMMARY', 1, 2);
      let y = addPageTitle('PAGE 1 - ANALYSIS SUMMARY', 32);
      y = addDetailRow('Report Date:', new Date().toLocaleDateString(), y);
      y = addDetailRow('Input File:', filename, y);
      y = addDetailRow('Media Type:', filetype, y);

      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('RESULT OVERVIEW', margin, y);
      doc.line(margin, y + 2, pageW - margin, y + 2);
      y += 8;

      y = addDetailRow('Final Verdict:', analysis.verdict.toUpperCase(), y);
      y = addDetailRow('Confidence:', `${analysis.confidence}%`, y);
      y = addDetailRow('Risk Level:', analysis.riskLevel.toUpperCase(), y);

      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('MODALITY SCORES (LIMITED)', margin, y);
      doc.line(margin, y + 2, pageW - margin, y + 2);
      y += 8;

      const drawModalityScoreRow = (label, score, curY) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(label, margin, curY);

        doc.setFillColor(241, 245, 249);
        doc.rect(margin + 50, curY - 3, 60, 3, 'F');

        if (score == null) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(148, 163, 184);
          doc.text('N/A', margin + 115, curY);
          return curY + 6;
        }

        doc.setFillColor(34, 197, 94);
        const clampedScore = Math.max(0, Math.min(100, Number(score) || 0));
        doc.rect(margin + 50, curY - 3, 60 * (clampedScore / 100), 3, 'F');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(`${clampedScore}%`, margin + 115, curY);
        return curY + 6;
      };

      y = drawModalityScoreRow('Visual:', analysis.visualAnalysis?.score, y);
      y = drawModalityScoreRow('Audio:', analysis.audioAnalysis?.score, y);
      y = drawModalityScoreRow('Speech Sync:', analysis.textualAnalysis?.score, y);

      // ────────────────────────────────────────────────────────────────
      // PAGE 2: LIMITED TECHNICAL DETAILS
      // ────────────────────────────────────────────────────────────────
      doc.addPage();
      drawPageHeaderAndFooter('PAGE 2 - LIMITED TECHNICAL DETAILS', 2, 2);
      y = addPageTitle('PAGE 2 - LIMITED TECHNICAL DETAILS', 32);

      const fusionWeightText = isImage
        ? 'Visual: 100.0% | Audio: N/A | Speech Sync: N/A'
        : `Visual: ${(gw.visual * 100).toFixed(1)}% | Audio: ${(gw.audio * 100).toFixed(1)}% | Speech Sync: ${(gw.textual * 100).toFixed(1)}%`;

      y = addDetailRow('Modality Weights:', fusionWeightText, y);
      y = addDetailRow('Primary Signal:', dominantModality, y);
      y = addDetailRow('Total Processing Time:', `${((analysis.latencyProfile?.totalMs || 0) / 1000).toFixed(2)} s`, y);
      y = addDetailRow('Visual Heatmap:', analysis.visualAnalysis?.xaiUrl ? 'Generated' : 'N/A', y);

      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('NOTICE', margin, y);
      doc.line(margin, y + 2, pageW - margin, y + 2);
      y += 8;

      y = addDetailRow(
        'Report Scope:',
        'Limited 2-page technical summary. Detailed stage breakdowns, transcripts, and graphs are omitted.',
        y
      );
      y = addDetailRow(
        'Disclaimer:',
        'Research prototype output; verify critical media independently.',
        y
      );

      const safeFileName = (analysis.fileName ?? 'analysis').replace(/\.[^.]+$/, '');
      doc.save(`DeepTrust_Technical_Report_${safeFileName}.pdf`);
      toast.success('Technical report downloaded successfully!');
    } catch (err) {
      console.error('Technical PDF generation error:', err);
      toast.error('Technical PDF generation failed.');
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {isDeepfake ? (
              <AlertTriangle className="w-8 h-8 text-destructive" />
            ) : (
              <CheckCircle className="w-8 h-8 text-green-600" />
            )}
            <div>
              <CardTitle className="text-2xl">
                {analysis.verdict}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Analysis completed
              </p>
            </div>
          </div>
          <Badge className={riskColors[analysis.riskLevel] || riskColors.Low}>
            {analysis.riskLevel} Risk
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Confidence Score</span>
            <span className="text-2xl font-bold text-primary">{analysis.confidence}%</span>
          </div>
          <ConfidenceGauge value={analysis.confidence} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-muted/50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-primary" />
                <h4 className="font-semibold">Audio Analysis</h4>
              </div>
              {analysis.audioAnalysis?.score == null && (
                <Badge variant="outline" className="text-xs text-muted-foreground">N/A</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground break-words">
              {analysis.audioAnalysis?.summary || 'Voice patterns analyzed for synthetic markers and inconsistencies.'}
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary" />
                <h4 className="font-semibold">Visual Analysis</h4>
              </div>
              {analysis.visualAnalysis?.score != null && (
                <span className="text-xs font-medium text-muted-foreground">{analysis.visualAnalysis.score}%</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground break-words">
              {analysis.visualAnalysis?.summary || 'Facial features and movements examined for manipulation artifacts.'}
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <h4 className="font-semibold">Textual Analysis</h4>
              </div>
              {analysis.textualAnalysis?.score == null && (
                <Badge variant="outline" className="text-xs text-muted-foreground">N/A</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground break-words">
              {analysis.textualAnalysis?.summary || 'Content consistency and context evaluated for anomalies.'}
            </p>
          </div>
        </div>

        {analysis.notes && (
          <div className="bg-accent/50 rounded-xl p-4">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Additional Notes
            </h4>
            <p className="text-sm text-muted-foreground break-words">{analysis.notes}</p>
          </div>
        )}

        {/* Dynamic Dual-Layer Report Download Section */}
        <div className="border-t border-border pt-6 mt-6">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <Download className="w-4 h-4 text-primary" />
            Download Verification Reports
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <Button onClick={handleDownloadHumanReport} className="gap-2 flex-1" size="sm">
              <Download className="w-4 h-4" />
              Download Human Report (Layer 1)
            </Button>
            <Button onClick={handleDownloadTechnicalReport} className="gap-2 flex-1 text-secondary-foreground bg-secondary hover:bg-secondary/80" size="sm">
              <Download className="w-4 h-4" />
              Download Technical Report (Layer 2)
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AnalysisResultCard;