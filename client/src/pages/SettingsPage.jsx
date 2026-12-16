import React, { useState } from 'react';
import { Settings, RotateCcw, ShieldCheck, Server, Mail } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import ConfirmModal from '../components/ConfirmModal';

export default function SettingsPage() {
  const { state, updateSettings, updateUserProfile, resetDemoData } = useWallet();

  const [name, setName] = useState(state.user.name);
  const [threshold, setThreshold] = useState(String(state.settings.lowBalanceThreshold));
  const [reserveTarget, setReserveTarget] = useState(String(state.settings.emergencyReserveTarget));
  const [alpha, setAlpha] = useState(String(state.settings.smoothingAlpha));
  const [pythonUrl, setPythonUrl] = useState(state.settings.pythonEngineUrl || 'http://localhost:8000');
  const [emailServiceId, setEmailServiceId] = useState(state.settings.emailConfig?.serviceId || '');
  const [emailTemplateId, setEmailTemplateId] = useState(state.settings.emailConfig?.templateId || '');
  const [emailPublicKey, setEmailPublicKey] = useState(state.settings.emailConfig?.publicKey || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateUserProfile({ name: name.trim() || 'Demo User' });
    updateSettings({
      lowBalanceThreshold: Math.max(0, Number(threshold) || 200),
      emergencyReserveTarget: Math.max(1000, Number(reserveTarget) || 15000),
      smoothingAlpha: Math.min(0.95, Math.max(0.05, Number(alpha) || 0.35)),
      pythonEngineUrl: pythonUrl.trim(),
      emailConfig: {
        serviceId: emailServiceId.trim(),
        templateId: emailTemplateId.trim(),
        publicKey: emailPublicKey.trim(),
      },
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">Settings</p>
        <h1 className="text-xl font-bold text-[#102A43]">
          MoneyAI Preferences &amp; Prediction Parameters
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-6 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2 pb-2 border-b border-slate-100">
          <Settings className="h-4 w-4 text-[#00B9F1]" /> User &amp; Forecasting Parameters
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Smart Reload Threshold (₹)
            </label>
            <input
              type="number"
              min="0"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Emergency Reserve Target (₹)
            </label>
            <input
              type="number"
              min="1000"
              step="500"
              value={reserveTarget}
              onChange={(e) => setReserveTarget(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Exponential Smoothing α (0.05 – 0.95)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.05"
              max="0.95"
              value={alpha}
              onChange={(e) => setAlpha(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Python Statistical Engine URL (Optional Backend Adapter)
          </label>
          <input
            type="text"
            value={pythonUrl}
            onChange={(e) => setPythonUrl(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
          />
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <h3 className="text-xs font-bold text-[#102A43] flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-[#00B9F1]" /> EmailJS Configuration (Optional Live Email Invites)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Service ID (service_xxx)"
              value={emailServiceId}
              onChange={(e) => setEmailServiceId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Template ID (template_xxx)"
              value={emailTemplateId}
              onChange={(e) => setEmailTemplateId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Public Key"
              value={emailPublicKey}
              onChange={(e) => setEmailPublicKey(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-[#002970] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
        >
          Save Preferences
        </button>
      </form>

      {/* Architecture & Security Info */}
      <div className="rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] p-5 space-y-2 text-xs text-[#002970]">
        <div className="flex items-center gap-2 font-bold">
          <Server className="h-4 w-4 text-[#00B9F1]" />
          <span>Backend &amp; Gemini API Readiness</span>
        </div>
        <p className="text-slate-700 leading-relaxed">
          All calculations run deterministically in-browser using SMA, WMA, Exponential Smoothing, and Standard Deviation (no ML models). No API keys are exposed in frontend code; the included <code>prediction-engine/</code> FastAPI service and Node/Gemini adapter can be connected when deploying the backend.
        </p>
        <div className="flex items-center gap-1.5 font-semibold text-emerald-700 pt-1">
          <ShieldCheck className="h-4 w-4" />
          Simulated operations are strictly isolated from live Paytm payment rails.
        </div>
      </div>

      {/* Reset Demo */}
      <div className="rounded-2xl bg-white border border-red-200 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-red-700">Reset Demo Data</h3>
          <p className="text-xs text-slate-500">
            Restores LocalStorage back to the initial MoneyAI hackathon dataset.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
        </button>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Reset All Demo Data?"
        message="This will clear your custom edits in LocalStorage and restore the initial MoneyAI hackathon demo balances, splits, bills, and goals."
        confirmLabel="Reset Everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
