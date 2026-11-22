import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, PageId } from './components/Sidebar';
import { GuidedWorkflowBanner } from './components/GuidedWorkflowBanner';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { EngineMonitoring } from './pages/EngineMonitoring';
import { SensorIntegrityPage } from './pages/SensorIntegrityPage';
import { RULPredictionPage } from './pages/RULPredictionPage';
import { ReliabilityGatePage } from './pages/ReliabilityGatePage';
import { FaultSimulationLab } from './pages/FaultSimulationLab';
import { LSTMVGRUPage } from './pages/LSTMVGRUPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ReportsPage } from './pages/ReportsPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { AboutPage } from './pages/AboutPage';
import { api, AnalysisResponse, EngineHistoryResponse } from './services/api';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Core State
  const [selectedEngine, setSelectedEngine] = useState<number>(1);
  const [selectedModel, setSelectedModel] = useState<string>('LSTM');
  const [engineOptions, setEngineOptions] = useState<number[]>(Array.from({ length: 100 }, (_, i) => i + 1));
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Data State
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [history, setHistory] = useState<EngineHistoryResponse | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Initial Data Fetch
  useEffect(() => {
    api.getHealth()
      .then((h) => {
        setBackendOnline(true);
        setModelsLoaded(h.models_status?.all_loaded ?? true);
      })
      .catch(() => setBackendOnline(false));

    api.getEngines('test')
      .then((engines) => {
        if (engines && engines.length > 0) {
          setEngineOptions(engines.map((e) => e.engine_id));
        }
      })
      .catch((e) => console.error(e));
  }, []);

  // Fetch History & Run Analysis when selectedEngine or selectedModel changes
  const runAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const [histData, analData] = await Promise.all([
        api.getEngineHistory(selectedEngine, 'test'),
        api.predictRUL({ engine_id: selectedEngine, model_name: selectedModel }),
      ]);
      setHistory(histData);
      setAnalysis(analData);
      setBackendOnline(true);
    } catch (err) {
      console.error('Failed to run engine analysis:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    runAnalysis();
  }, [selectedEngine, selectedModel]);

  const handleStepClick = (step: number) => {
    setCurrentStep(step);
    const stepPages: Record<number, PageId> = {
      1: 'monitoring',
      2: 'monitoring',
      3: 'integrity',
      4: 'prediction',
      5: 'prediction',
      6: 'gate',
      7: 'gate',
    };
    if (stepPages[step]) {
      setCurrentPage(stepPages[step]);
    }
  };

  return (
    <div className="min-h-screen bg-aerospace-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        selectedEngine={selectedEngine}
        onSelectEngine={setSelectedEngine}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        engineOptions={engineOptions}
        backendOnline={backendOnline}
        modelsLoaded={modelsLoaded}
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
          {/* Guided Workflow Progression Banner */}
          <GuidedWorkflowBanner
            currentStep={currentStep}
            onStepClick={handleStepClick}
          />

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
            />
          )}

          {currentPage === 'monitoring' && (
            <EngineMonitoring
              history={history}
              selectedEngine={selectedEngine}
            />
          )}

          {currentPage === 'integrity' && (
            <SensorIntegrityPage
              integrity={analysis?.integrity ?? null}
              sensorMetadata={history?.sensor_metadata ?? {}}
              selectedEngine={selectedEngine}
              onRunIntegrityCheck={runAnalysis}
              isChecking={isAnalyzing}
            />
          )}

          {currentPage === 'prediction' && (
            <RULPredictionPage
              analysis={analysis}
              selectedEngine={selectedEngine}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              onRunAnalysis={runAnalysis}
              isAnalyzing={isAnalyzing}
            />
          )}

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

          {currentPage === 'lstm-vs-gru' && (
            <LSTMVGRUPage
              analysis={analysis}
              selectedEngine={selectedEngine}
            />
          )}

          {currentPage === 'performance' && <ModelPerformancePage />}

          {currentPage === 'analytics' && <AnalyticsPage />}

          {currentPage === 'reports' && <ReportsPage />}

          {currentPage === 'methodology' && <MethodologyPage />}

          {currentPage === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
};
