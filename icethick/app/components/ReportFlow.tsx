'use client';

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { snoozePrompt } from '../../lib/contribute-prompt';
import { trackReportStep } from '../lib/analytics';

const loadForm = () => import('./SubmitReportForm');
const SubmitReportForm = dynamic(loadForm, { ssr: false });

interface ReportFlow {
  /** Opens the report form on the current page, optionally with the lake filled in. */
  openReport: (lakeName?: string) => void;
  /** True while the report form is on screen. */
  isOpen: boolean;
  /** Increases after each successful submission so report lists can refresh. */
  submittedCount: number;
}

const ReportFlowContext = createContext<ReportFlow | null>(null);

export function useReportFlow() {
  const flow = useContext(ReportFlowContext);
  if (!flow) throw new Error('useReportFlow must be used inside ReportFlowProvider');
  return flow;
}

/** Supports shareable links such as /?newReport=true&lake=Gull%20Lake on any page. */
function ReportLinkListener({ onOpen }: { onOpen: (lakeName?: string) => void }) {
  const params = useSearchParams();
  const requested = params.get('newReport') === 'true';
  const lake = params.get('lake') ?? undefined;

  useEffect(() => {
    if (!requested) return;
    onOpen(lake);
    window.history.replaceState(null, '', window.location.pathname);
  }, [requested, lake, onOpen]);

  return null;
}

export function ReportFlowProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = useState<{ lakeName: string } | null>(null);
  const [submittedCount, setSubmittedCount] = useState(0);

  const openReport = useCallback((lakeName = '') => {
    setRequest({ lakeName });
    trackReportStep('opened');
  }, []);
  const isOpen = request !== null;
  const flow = useMemo(() => ({ openReport, isOpen, submittedCount }), [openReport, isOpen, submittedCount]);

  // Fetch the form early, so it still opens if the signal drops between the landing and the lake.
  useEffect(() => {
    const timer = setTimeout(() => { loadForm().catch(() => {}); }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ReportFlowContext.Provider value={flow}>
      {children}
      <Suspense fallback={null}>
        <ReportLinkListener onOpen={openReport} />
      </Suspense>
      {request && (
        <SubmitReportForm
          initialLake={request.lakeName}
          onClose={() => setRequest(null)}
          onSubmitted={() => { setSubmittedCount((count) => count + 1); snoozePrompt(); }}
        />
      )}
    </ReportFlowContext.Provider>
  );
}

export function ShareReportButton({ children = 'Share a report', className = 'ui-button', lakeName }: {
  children?: React.ReactNode;
  className?: string;
  lakeName?: string;
}) {
  const { openReport } = useReportFlow();
  return <button type="button" className={className} onClick={() => openReport(lakeName)}>{children}</button>;
}
