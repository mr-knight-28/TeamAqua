import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { WalletProvider, useWallet } from './context/WalletContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import AquamanChat from './components/AquamanChat';
import {
  AddWalletModal,
  CreateSplitModal,
  ReloadWalletModal,
  RecordTransactionModal,
} from './components/WalletModals';
import DashboardPage from './pages/DashboardPage';
import WalletsPage from './pages/WalletsPage';
import MoneySplitPage from './pages/MoneySplitPage';
import TransactionsPage from './pages/TransactionsPage';
import BillsPage from './pages/BillsPage';
import GoalsPage from './pages/GoalsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CollaboratorsPage from './pages/CollaboratorsPage';
import SettingsPage from './pages/SettingsPage';
import ScanPayPage from './pages/ScanPayPage';

function AppShell() {
  const { toast, reloadPrediction } = useWallet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addWalletOpen, setAddWalletOpen] = useState(false);
  const [createSplitOpen, setCreateSplitOpen] = useState(false);
  const [reloadOpen, setReloadOpen] = useState(false);
  const [recordTxOpen, setRecordTxOpen] = useState(false);
  const [aquamanPrompt, setAquamanPrompt] = useState(null);

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-[#102A43]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="lg:pl-72 flex flex-col min-h-screen">
        <TopBar
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onOpenRecordTx={() => setRecordTxOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto pb-24">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  onOpenAddWallet={() => setAddWalletOpen(true)}
                  onOpenReload={() => setReloadOpen(true)}
                  onAskAquaman={(prompt) => setAquamanPrompt(prompt)}
                />
              }
            />
            <Route
              path="/wallets"
              element={<WalletsPage onOpenAddWallet={() => setAddWalletOpen(true)} />}
            />
            <Route
              path="/splits"
              element={<MoneySplitPage onOpenCreateSplit={() => setCreateSplitOpen(true)} />}
            />
            <Route
              path="/transactions"
              element={<TransactionsPage onOpenRecordTx={() => setRecordTxOpen(true)} />}
            />
            <Route path="/bills" element={<BillsPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/collaborators" element={<CollaboratorsPage />} />
            <Route path="/scan-pay" element={<ScanPayPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Global Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 left-5 lg:left-[308px] z-50 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border transition ${
            toast.tone === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : toast.tone === 'warning'
              ? 'bg-amber-600 text-white border-amber-500'
              : 'bg-[#002970] text-white border-[#00B9F1]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Modals */}
      <AddWalletModal open={addWalletOpen} onClose={() => setAddWalletOpen(false)} />
      <CreateSplitModal open={createSplitOpen} onClose={() => setCreateSplitOpen(false)} />
      <ReloadWalletModal
        open={reloadOpen}
        onClose={() => setReloadOpen(false)}
        suggestedAmount={reloadPrediction.suggestedReloadAmount}
      />
      <RecordTransactionModal open={recordTxOpen} onClose={() => setRecordTxOpen(false)} />

      {/* Floating Aquaman AI Assistant */}
      <AquamanChat
        externalPrompt={aquamanPrompt}
        onConsumedExternalPrompt={() => setAquamanPrompt(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <WalletProvider>
        <AppShell />
      </WalletProvider>
    </BrowserRouter>
  );
}
