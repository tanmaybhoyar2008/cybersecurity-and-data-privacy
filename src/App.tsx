import { useState } from 'react';
import { X } from 'lucide-react';
import { LoginGate } from './components/LoginGate';
import { SessionClearModal } from './components/SessionClearModal';
import { useOfflineStatus } from './hooks/useOfflineStatus';
import { usePrivacySession } from './hooks/usePrivacySession';
import { AppLayout } from './layouts/AppLayout';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuditReportsPage } from './pages/AuditReportsPage';
import { DashboardPage } from './pages/DashboardPage';
import { LearningCenterPage } from './pages/LearningCenterPage';
import { RedactionStudioPage } from './pages/RedactionStudioPage';
import { RiskAnalyzerPage } from './pages/RiskAnalyzerPage';
import { ScannerPage } from './pages/ScannerPage';
import { SecurityCenterPage } from './pages/SecurityCenterPage';
import { SettingsPage } from './pages/SettingsPage';
import { NavigationTab, PIICategory } from './types';

export function App() {
  const session = usePrivacySession();
  const isOffline = useOfflineStatus();
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [clearModalOpen, setClearModalOpen] = useState(false);

  if (!session.userSession) {
    return (
      <LoginGate
        onAuthenticate={session.loginWithBasicDetails}
        isOffline={isOffline}
      />
    );
  }

  const handleToggleCategoryRule = (cat: PIICategory) => {
    session.updateSettings((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        enabledCategories: {
          ...prev.rules.enabledCategories,
          [cat]: !prev.rules.enabledCategories[cat],
        },
      },
    }));
  };

  return (
    <>
      <AppLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userSession={session.userSession}
        verificationState={session.verification.state}
        detectionsCount={session.detections.length}
        isOffline={isOffline}
        theme={session.settings.theme}
        onRequestClearSession={() => setClearModalOpen(true)}
        onLockAndSignOut={session.lockSession}
      >
        {session.statusNotice && (
          <div
            role="status"
            className={`mb-4 rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-3 backdrop-blur-sm ${
              session.statusNotice.type === 'error'
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                : session.statusNotice.type === 'warning'
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-100'
                : session.statusNotice.type === 'success'
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
            }`}
          >
            <span>{session.statusNotice.text}</span>
            <button
              type="button"
              onClick={() => session.setStatusNotice(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage
            userSession={session.userSession}
            originalText={session.originalText}
            fileMeta={session.fileMeta}
            detections={session.detections}
            uniquePiiCount={session.uniquePiiCount}
            redactionResult={session.redactionResult}
            redactionMode={session.redactionMode}
            verification={session.verification}
            onNavigate={setActiveTab}
            onLoadSample={session.loadSample}
          />
        )}

        {activeTab === 'scanner' && (
          <ScannerPage
            originalText={session.originalText}
            fileMeta={session.fileMeta}
            fileWarnings={session.fileWarnings}
            processingErrors={session.processingErrors}
            scanResult={session.scanResult}
            detections={session.detections}
            isScanning={session.isScanning}
            scanProgress={session.scanProgress}
            settings={session.settings}
            onUpdateText={session.updateRawText}
            onUploadFile={session.uploadFile}
            onLoadSample={session.loadSample}
            onRunScan={() => session.runScan()}
            onToggleCategoryRule={handleToggleCategoryRule}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'studio' && (
          <RedactionStudioPage
            originalText={session.originalText}
            fileMeta={session.fileMeta}
            detections={session.detections}
            redactionMode={session.redactionMode}
            customFullMaskLabel={session.customFullMaskLabel}
            redactionResult={session.redactionResult}
            csvFormulaCellsNeutralized={session.csvFormulaCellsNeutralized}
            verification={session.verification}
            selectedDetectionId={session.selectedDetectionId}
            canUndo={session.canUndo}
            canRedo={session.canRedo}
            isScanning={session.isScanning}
            onSelectDetectionId={session.setSelectedDetectionId}
            onToggleDetection={session.toggleDetection}
            onExcludeDetection={session.excludeDetection}
            onSelectAll={session.selectAllDetections}
            onDeselectAll={session.deselectAllDetections}
            onToggleCategorySelection={session.toggleCategorySelection}
            onChangeMode={session.setRedactionMode}
            onChangeCustomLabel={session.setCustomFullMaskLabel}
            onUndo={session.undo}
            onRedo={session.redo}
            onRescan={() => session.runScan()}
            onRestoreOriginalPreview={session.restoreOriginalPreview}
            onDownloadSanitized={session.downloadSanitized}
          />
        )}

        {activeTab === 'risk' && (
          <RiskAnalyzerPage
            detections={session.detections}
            uniquePiiCount={session.uniquePiiCount}
            redactionResult={session.redactionResult}
            scanMetrics={session.scanResult?.metrics ?? null}
            verification={session.verification}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPage
            detections={session.detections}
            uniquePiiCount={session.uniquePiiCount}
            redactionResult={session.redactionResult}
            scanMetrics={session.scanResult?.metrics ?? null}
          />
        )}

        {activeTab === 'reports' && (
          <AuditReportsPage
            auditReport={session.auditReport}
            verification={session.verification}
            onDownloadJson={session.downloadAuditJson}
            onDownloadPdf={session.downloadAuditPdf}
            onDownloadSanitized={session.downloadSanitized}
          />
        )}

        {activeTab === 'security' && (
          <SecurityCenterPage
            userSession={session.userSession}
            isOffline={isOffline}
            detectionsCount={session.detections.length}
            pseudonymMappingCount={
              session.redactionResult?.pseudonymMappingCount ?? 0
            }
            hasDocumentInMemory={session.originalText.trim().length > 0}
            lastCleanupResult={session.lastCleanupResult}
            onRequestClearSession={() => setClearModalOpen(true)}
          />
        )}

        {activeTab === 'learning' && <LearningCenterPage />}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={session.settings}
            isOffline={isOffline}
            onUpdateSettings={session.updateSettings}
            onResetSettings={session.resetSettings}
            onSyncCustomLabel={session.setCustomFullMaskLabel}
            onSyncDefaultMode={session.setRedactionMode}
          />
        )}
      </AppLayout>

      <SessionClearModal
        open={clearModalOpen}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={() => {
          session.clearSession();
          setClearModalOpen(false);
        }}
      />
    </>
  );
}

export default App;
