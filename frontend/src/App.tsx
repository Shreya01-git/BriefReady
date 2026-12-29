import { useCallback, useEffect, useState } from 'react';
import { AnalysisWorkspace } from './components/AnalysisWorkspace';
import { Dashboard } from './components/Dashboard';
import { Navbar, type ActiveView } from './components/Navbar';
import { RequestForm } from './components/RequestForm';
import {
  checkHealth,
  createAnalysis,
  deleteAnalysis,
  fetchAnalyses,
  fetchAnalysisById,
  updateAnalysis,
} from './services/api';
import type {
  AnalysisRecord,
  AnalysisSummary,
  AnalyzeRequestPayload,
  DeliverableItem,
  ProjectBrief,
} from './types/analysis';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [activeRecord, setActiveRecord] = useState<AnalysisRecord | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await fetchAnalyses();
      setAnalyses(data.items);
      setTotalCount(data.total_count);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Failed to load analyses.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    checkHealth()
      .then((res) => setGeminiConfigured(res.gemini_configured === 'true'))
      .catch(() => setGeminiConfigured(null));
  }, [loadDashboard]);

  const handleNavigate = (view: ActiveView) => {
    setSubmitError(null);
    if (view === 'dashboard') {
      setActiveRecord(null);
      loadDashboard();
    }
    setActiveView(view);
  };

  const handleCreateAnalysis = async (payload: AnalyzeRequestPayload) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createAnalysis(payload);
      setActiveRecord(created);
      setActiveView('analysis');
      loadDashboard();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectAnalysis = async (id: string) => {
    setListError(null);
    try {
      const record = await fetchAnalysisById(id);
      setActiveRecord(record);
      setActiveView('analysis');
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to open analysis.');
    }
  };

  const handleDeleteAnalysis = async (id: string) => {
    try {
      await deleteAnalysis(id);
      await loadDashboard();
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to delete analysis.');
    }
  };

  const handleUpdateBrief = async (updatedBrief: ProjectBrief) => {
    if (!activeRecord) return;
    const updated = await updateAnalysis(activeRecord.id, { project_brief: updatedBrief });
    setActiveRecord(updated);
  };

  const handleUpdateDeliverables = async (updatedDeliverables: DeliverableItem[]) => {
    if (!activeRecord) return;
    const updated = await updateAnalysis(activeRecord.id, {
      deliverables: updatedDeliverables,
    });
    setActiveRecord(updated);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        geminiConfigured={geminiConfigured}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeView === 'dashboard' && (
          <Dashboard
            analyses={analyses}
            totalCount={totalCount}
            loading={loadingList}
            error={listError}
            onNewAnalysis={() => handleNavigate('new')}
            onSelectAnalysis={handleSelectAnalysis}
            onDeleteAnalysis={handleDeleteAnalysis}
          />
        )}

        {activeView === 'new' && (
          <RequestForm
            onSubmit={handleCreateAnalysis}
            onCancel={() => handleNavigate('dashboard')}
            submitting={submitting}
            apiError={submitError}
          />
        )}

        {activeView === 'analysis' && activeRecord && (
          <AnalysisWorkspace
            record={activeRecord}
            onBack={() => handleNavigate('dashboard')}
            onUpdateBrief={handleUpdateBrief}
            onUpdateDeliverables={handleUpdateDeliverables}
          />
        )}
      </main>
    </div>
  );
}

export default App;
