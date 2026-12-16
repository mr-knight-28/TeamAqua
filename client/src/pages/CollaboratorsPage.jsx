import React, { useState } from 'react';
import { Users, UserPlus, Trash2, Check, X, Activity, Plus, Loader2 } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatDate, formatINR } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';
import AddWalletMemberModal from '../components/AddWalletMemberModal';
import { sendWalletEmailInvite } from '../services/emailInviteService';

export default function CollaboratorsPage() {
  const {
    state,
    collaborativeWallets,
    addWallet,
    inviteCollaborator,
    acceptInviteDemo,
    cancelInvite,
    removeCollaborator,
    updateCollaboratorRole,
  } = useWallet();

  const hidden = state.user.hideBalance;

  // Create collaborated wallet form
  const [newWalletName, setNewWalletName] = useState('');
  const [newWalletBalance, setNewWalletBalance] = useState('5000');

  // Invite form
  const [targetWalletId, setTargetWalletId] = useState(collaborativeWallets[0]?.id || '');
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState('Editor');
  const [sendingInvite, setSendingInvite] = useState(false);

  const [collabToRemove, setCollabToRemove] = useState(null);
  const [memberModalWallet, setMemberModalWallet] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
          Collaborators &amp; Shared Wallets
        </p>
        <h1 className="text-xl font-bold text-[#102A43]">
          Manage Shared Finances, Roles &amp; Invitations
        </h1>
        <p className="text-xs text-slate-500">
          Simulated collaboration hub supporting Owner, Editor, and Viewer roles.
        </p>
      </div>

      {/* Create Collaborated Wallet + Invite Collaborator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newWalletName.trim()) return;
            addWallet({
              name: newWalletName,
              type: 'Collaborative',
              balance: Number(newWalletBalance) || 0,
              description: 'Shared collaborative wallet',
            });
            setNewWalletName('');
          }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3"
        >
          <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#00B9F1]" /> Create Collaborated Wallet
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="e.g., Project Fund, Hackathon Kit"
              value={newWalletName}
              onChange={(e) => setNewWalletName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min="0"
              placeholder="Initial Balance ₹"
              value={newWalletBalance}
              onChange={(e) => setNewWalletBalance(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#002970] px-4 py-2 text-xs font-semibold text-white hover:bg-[#001f57]"
          >
            Create Shared Wallet
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const wId = targetWalletId || collaborativeWallets[0]?.id;
            const targetWallet = collaborativeWallets.find((w) => w.id === wId);
            if (!wId || !targetWallet || !invName.trim() || !invEmail.trim() || sendingInvite) return;
            setSendingInvite(true);
            try {
              const result = await sendWalletEmailInvite(
                {
                  toEmail: invEmail.trim(),
                  toName: invName.trim(),
                  walletName: targetWallet.name,
                  invitedBy: state.user.name,
                  role: invRole,
                },
                state.settings
              );
              inviteCollaborator({
                walletId: wId,
                name: invName,
                email: invEmail,
                role: invRole,
                deliveryStatus: result.deliveryStatus,
              });
              setInvName('');
              setInvEmail('');
            } catch (err) {
              inviteCollaborator({
                walletId: wId,
                name: invName,
                email: invEmail,
                role: invRole,
                deliveryStatus: 'demo_queued',
              });
              setInvName('');
              setInvEmail('');
            } finally {
              setSendingInvite(false);
            }
          }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3"
        >
          <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#00B9F1]" /> Invite Collaborator via Email
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={targetWalletId || collaborativeWallets[0]?.id || ''}
              onChange={(e) => setTargetWalletId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {collaborativeWallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <select
              value={invRole}
              onChange={(e) => setInvRole(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
              <option value="Owner">Owner</option>
            </select>
            <input
              type="text"
              required
              placeholder="Collaborator name"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={collaborativeWallets.length === 0 || sendingInvite}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B9F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00a2d4] disabled:opacity-40"
          >
            {sendingInvite ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
              </>
            ) : (
              'Send Email Invite'
            )}
          </button>
        </form>
      </div>

      {/* Existing Collaborators per Shared Wallet */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {collaborativeWallets.map((cw) => (
          <section
            key={cw.id}
            className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#00B9F1]" />
                <h3 className="text-sm font-bold text-[#002970]">{cw.name}</h3>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMemberModalWallet(cw)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-1 text-[11px] font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
                >
                  <UserPlus className="h-3 w-3 text-[#00B9F1]" /> Add Member
                </button>
                <span className="text-sm font-extrabold text-[#102A43] tabular-nums">
                  {formatINR(cw.balance, hidden)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {(cw.collaborators || []).map((col) => (
                <div
                  key={col.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#102A43] truncate">{col.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{col.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {col.role === 'Owner' ? (
                      <span className="rounded-md bg-[#002970] px-2 py-0.5 text-[10px] font-bold text-white">
                        Owner
                      </span>
                    ) : (
                      <>
                        <select
                          value={col.role}
                          onChange={(e) =>
                            updateCollaboratorRole(cw.id, col.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold"
                        >
                          <option value="Editor">Editor</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                        <button
                          onClick={() => setCollabToRemove({ wallet: cw, collaborator: col })}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
                          title="Remove collaborator"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Pending Invitations & Shared Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102A43]">
            Pending Invitations ({state.pendingInvites.length})
          </h3>
          {state.pendingInvites.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No pending invitations.</p>
          ) : (
            <div className="space-y-2">
              {state.pendingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F0F9FF]/70 border border-[#BAE6FD] p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-bold text-[#002970]">
                        {inv.name} <span className="font-normal text-slate-500">({inv.role})</span>
                      </p>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          inv.deliveryStatus === 'email_sent'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-white text-slate-500 border border-slate-200'
                        }`}
                      >
                        {inv.deliveryStatus === 'email_sent' ? 'Email Sent' : 'Demo Invite'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {inv.walletName} • {inv.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => acceptInviteDemo(inv.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3 w-3" /> Accept
                    </button>
                    <button
                      onClick={() => cancelInvite(inv.id)}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-slate-500 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#00B9F1]" /> Shared Wallet Activity
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {state.collaboratorActivity.map((act) => (
              <div
                key={act.id}
                className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-xs"
              >
                <div className="flex justify-between">
                  <span className="font-bold text-[#002970]">{act.walletName}</span>
                  <span className="text-[11px] text-slate-400">{formatDate(act.date)}</span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  <strong>{act.actor}:</strong> {act.action}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AddWalletMemberModal
        open={Boolean(memberModalWallet)}
        wallet={memberModalWallet}
        onClose={() => setMemberModalWallet(null)}
      />

      <ConfirmModal
        open={Boolean(collabToRemove)}
        title="Remove Collaborator?"
        message={
          collabToRemove
            ? `Remove ${collabToRemove.collaborator.name} from "${collabToRemove.wallet.name}"?`
            : ''
        }
        confirmLabel="Remove"
        onCancel={() => setCollabToRemove(null)}
        onConfirm={() => {
          if (collabToRemove) {
            removeCollaborator(collabToRemove.wallet.id, collabToRemove.collaborator.id);
          }
          setCollabToRemove(null);
        }}
      />
    </div>
  );
}
