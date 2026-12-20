import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, PageId } from './components/Sidebar';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { EngineMonitoring } from './pages/EngineMonitoring';
import { ReliabilityGatePage } from './pages/ReliabilityGatePage';
import { FaultSimulationLab } from './pages/FaultSimulationLab';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { MethodologyPage } from './pages/MethodologyPage';
import { AboutPage } from './pages/AboutPage';
import { MaintenanceRecommendations } from './pages/MaintenanceRecommendations';
import { AnalysisHistoryPage } from './pages/AnalysisHistoryPage';
import { api, AnalysisResponse, EngineHistoryResponse } from './services/api';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Core State
  const [selectedEngine, setSelectedEngine] = useState<number>(1);
  // The saved recurrent checkpoints currently behave like near-constant regressors
  // on FD001. Ridge is the existing trained baseline with verified engine response.
  const [selectedModel, setSelectedModel] = useState<string>('Ridge');
  const [engineOptions, setEngineOptions] = useState<number[]>([]);

  // Data State
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [analysisTimestamp, setAnalysisTimestamp] = useState<string | null>(null);
  const [history, setHistory] = useState<EngineHistoryResponse | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(false);
  const [datasetLoaded, setDatasetLoaded] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const analysisRequestRef = useRef(0);
  const historyRequestRef = useRef(0);

  // Initial Data Fetch
  useEffect(() => {
    api.getHealth()
      .then((h) => {
        setBackendOnline(true);
        setModelsLoaded(h.models_status?.all_loaded ?? false);
        setDatasetLoaded(Boolean(h.dataset_loaded));
      })
      .catch(() => setBackendOnline(false));

    api.getEngines('test')
      .then((engines) => {
        if (engines && engines.length > 0) {
          setEngineOptions(engines.map((e) => e.engine_id));
          if (!engines.some((e) => e.engine_id === selectedEngine)) setSelectedEngine(engines[0].engine_id);
        }
      })
      .catch((e) => console.error(e));
  }, []);

  // Load read-only engine telemetry when the selected engine changes.
  useEffect(() => {
    setAnalysis(null);
    setHistory(null);
    const requestId = ++historyRequestRef.current;
    api.getEngineHistory(selectedEngine, 'test')
      .then((result) => {
        if (requestId === historyRequestRef.current && result.engine_id === selectedEngine) setHistory(result);
      })
      .catch((e) => {
        console.error('Failed to load engine history:', e);
        if (requestId === historyRequestRef.current) setHistory(null);
      });
  }, [selectedEngine]);

  // Run model inference only when the engineer explicitly requests an assessment.
  const runAnalysis = async () => {
    const requestId = ++analysisRequestRef.current;
    const requestedEngine = selectedEngine;
    const requestedModel = selectedModel;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);
    setAnalysisTimestamp(null);
    try {
      const analData = await api.predictRUL({ engine_id: requestedEngine, model_name: requestedModel });
      if (requestId !== analysisRequestRef.current) return;
      if (analData.engine_id !== requestedEngine) throw new Error(`Assessment response engine ${analData.engine_id} did not match requested engine ${requestedEngine}`);
      setAnalysis(analData);
      setBackendOnline(true);
      try {
        const records = await api.getHistory();
        if (requestId !== analysisRequestRef.current) return;
        const latest = Array.isArray(records) ? records.find((record: any) => record.engine_id === requestedEngine && record.cycle === analData.end_cycle && record.model_name === requestedModel) : null;
        setAnalysisTimestamp(latest?.timestamp ?? null);
      } catch {
        if (requestId === analysisRequestRef.current) setAnalysisTimestamp(null);
      }
    } catch (err) {
      if (requestId !== analysisRequestRef.current) return;
      console.error('Failed to run engine analysis:', err);
      setAnalysisError('The engine assessment could not be completed. Check the backend and selected model availability, then try again.');
    } finally {
      if (requestId === analysisRequestRef.current) setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-aerospace-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        selectedEngine={selectedEngine}
        onSelectEngine={(engineId) => { analysisRequestRef.current++; historyRequestRef.current++; setIsAnalyzing(false); setAnalysisError(null); setSelectedEngine(engineId); setHistory(null); setAnalysis(null); setAnalysisTimestamp(null); }}
        selectedModel={selectedModel}
        onSelectModel={(model) => { analysisRequestRef.current++; setIsAnalyzing(false); setAnalysisError(null); setSelectedModel(model); setAnalysis(null); setAnalysisTimestamp(null); }}
        engineOptions={engineOptions}
        backendOnline={backendOnline}
        modelsLoaded={modelsLoaded}
        datasetLoaded={datasetLoaded}
        isAnalyzing={isAnalyzing}
        onRunAnalysis={runAnalysis}
      />

      {/* Main Body */}
      <div className="flex-1 flex">
        {/* Collapsible Left Sidebar */}
        <Sidebar
          currentPage={currentPage}
          onNavigate={(page) => setCurrentPage(page)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />

        {/* Content Area */}
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full overflow-y-auto">
          {/* Dynamic Page Router */}
          {currentPage === 'overview' && (
            <OverviewDashboard
              analysis={analysis}
              history={history}
              selectedEngine={selectedEngine}
              selectedModel={selectedModel}
              onNavigate={(p) => setCurrentPage(p as PageId)}
              onRunAnalysis={runAnalysis}
              isAnalyzing={isAnalyzing}
              analysisError={analysisError}
              analysisTimestamp={analysisTimestamp}
            />
          )}

          {currentPage === 'monitoring' && (
            <EngineMonitoring
              history={history}
              selectedEngine={selectedEngine}
              integrity={analysis?.integrity ?? null}
              sensorMetadata={history?.sensor_metadata ?? {}}
            />
          )}

          {currentPage === 'recommendations' && <MaintenanceRecommendations analysis={analysis} selectedEngine={selectedEngine} />}

          {currentPage === 'history' && <AnalysisHistoryPage />}

          {currentPage === 'gate' && (
            <ReliabilityGatePage
              analysis={analysis}
              selectedEngine={selectedEngine}
            />
          )}

          {currentPage === 'simulation' && (
            <FaultSimulationLab
              selectedEngine={selectedEngine}
              initialAnalysis={analysis}
            />
          )}

          {currentPage === 'validation' && <ModelPerformancePage />}

          {currentPage === 'methodology' && <MethodologyPage />}

          {currentPage === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
};
