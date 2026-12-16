import React, { useMemo, useState } from 'react';
import {
  X,
  UserPlus,
  Search,
  Phone,
  BookUser,
  Mail,
  Check,
  Loader2,
  Smartphone,
  Info,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { DEVICE_CONTACTS, MONEYAI_DIRECTORY } from '../data/directoryContacts';
import { getEmailConfig, sendWalletEmailInvite } from '../services/emailInviteService';

const TABS = [
  { id: 'manual', label: 'Add Manually', icon: Search },
  { id: 'contacts', label: 'Contact List', icon: BookUser },
  { id: 'email', label: 'Invite via Email', icon: Mail },
];

export default function AddWalletMemberModal({ open, wallet, onClose }) {
  const { state, addMemberToWallet, inviteCollaborator, notify } = useWallet();

  const [activeTab, setActiveTab] = useState('manual');
  const [role, setRole] = useState('Editor');
  const [allowance, setAllowance] = useState('2500');
  const [spendLimit, setSpendLimit] = useState('3000');

  // Option 1: Manual search (mobile no. & username) + custom fallback
  const [manualQuery, setManualQuery] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUsername, setCustomUsername] = useState('');
  const [customPhone, setCustomPhone] = useState('');

  // Option 2: Contact List search + multi-select + native Contact Picker API
  const [contactQuery, setContactQuery] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [importedContacts, setImportedContacts] = useState([]);

  // Option 3: Email Invite
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailError, setEmailError] = useState('');

  const emailConfig = getEmailConfig(state.settings);
  const supportsDevicePicker =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof navigator.contacts?.select === 'function';

  const liveWallet = useMemo(
    () => state.wallets.find((w) => w.id === wallet?.id) || wallet,
    [state.wallets, wallet]
  );

  const existingMembers = useMemo(() => {
    if (!liveWallet) return [];
    return liveWallet.type === 'Family' ? liveWallet.members || [] : liveWallet.collaborators || [];
  }, [liveWallet]);

  const isAlreadyInWallet = (candidate) => {
    const cPhone = (candidate.phone || '').replace(/\s+/g, '').toLowerCase();
    const cUser = (candidate.username || '').replace(/^@/, '').toLowerCase();
    const cEmail = (candidate.email || '').trim().toLowerCase();
    return existingMembers.some((m) => {
      const mPhone = (m.phone || '').replace(/\s+/g, '').toLowerCase();
      const mUser = (m.username || '').replace(/^@/, '').toLowerCase();
      const mEmail = (m.email || '').trim().toLowerCase();
      return (
        (cPhone && mPhone && cPhone === mPhone) ||
        (cUser && mUser && cUser === mUser) ||
        (cEmail && mEmail && cEmail === mEmail) ||
        m.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
      );
    });
  };

  // Directory search by mobile no. or username (plus name match)
  const filteredDirectory = useMemo(() => {
    const raw = manualQuery.trim().toLowerCase();
    const digitsOnly = raw.replace(/\D/g, '');
    if (!raw) return MONEYAI_DIRECTORY;
    return MONEYAI_DIRECTORY.filter((u) => {
      const phoneDigits = u.phone.replace(/\D/g, '');
      const usernameClean = u.username.toLowerCase();
      const matchesPhone = digitsOnly.length > 0 && phoneDigits.includes(digitsOnly);
      const matchesUsername = usernameClean.includes(raw) || usernameClean.replace(/^@/, '').includes(raw.replace(/^@/, ''));
      const matchesName = u.name.toLowerCase().includes(raw);
      return matchesPhone || matchesUsername || matchesName;
    });
  }, [manualQuery]);

  // Contact List search
  const allContacts = useMemo(
    () => [...importedContacts, ...DEVICE_CONTACTS],
    [importedContacts]
  );

  const filteredContacts = useMemo(() => {
    const raw = contactQuery.trim().toLowerCase();
    const digitsOnly = raw.replace(/\D/g, '');
    if (!raw) return allContacts;
    return allContacts.filter((c) => {
      const phoneDigits = (c.phone || '').replace(/\D/g, '');
      return (
        c.name.toLowerCase().includes(raw) ||
        (c.email || '').toLowerCase().includes(raw) ||
        (c.tag || '').toLowerCase().includes(raw) ||
        (digitsOnly.length > 0 && phoneDigits.includes(digitsOnly))
      );
    });
  }, [contactQuery, allContacts]);

  if (!open || !wallet) return null;

  const isFamily = wallet.type === 'Family';

  const handleAddDirectoryUser = (user) => {
    const res = addMemberToWallet({
      walletId: wallet.id,
      name: user.name,
      username: user.username,
      phone: user.phone,
      email: user.email,
      role,
      monthlyAllocation: Number(allowance) || 0,
      limit: Number(spendLimit) || 0,
      category: 'General',
    });
    if (res?.added) {
      setManualQuery('');
    }
  };

  const handleCustomManualSubmit = (e) => {
    e.preventDefault();
    if (!customName.trim() || (!customPhone.trim() && !customUsername.trim())) return;
    const res = addMemberToWallet({
      walletId: wallet.id,
      name: customName,
      username: customUsername
        ? customUsername.startsWith('@')
          ? customUsername
          : `@${customUsername}`
        : '',
      phone: customPhone,
      role,
      monthlyAllocation: Number(allowance) || 0,
      limit: Number(spendLimit) || 0,
      category: 'General',
    });
    if (res?.added) {
      setCustomName('');
      setCustomUsername('');
      setCustomPhone('');
      setShowCustomForm(false);
    }
  };

  const toggleContactSelection = (id) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddSelectedContacts = () => {
    const chosen = allContacts.filter((c) => selectedContactIds.includes(c.id));
    if (chosen.length === 0) return;
    chosen.forEach((c) => {
      addMemberToWallet({
        walletId: wallet.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        role,
        monthlyAllocation: Number(allowance) || 0,
        limit: Number(spendLimit) || 0,
        category: c.tag || 'General',
      });
    });
    setSelectedContactIds([]);
    onClose();
  };

  const handlePickDeviceContacts = async () => {
    if (!supportsDevicePicker) {
      notify('Device Contact Picker API is only available on supported mobile browsers; showing saved contacts.', 'info');
      return;
    }
    try {
      const picked = await navigator.contacts.select(['name', 'tel', 'email'], {
        multiple: true,
      });
      const mapped = picked.map((p, idx) => ({
        id: `device-${Date.now()}-${idx}`,
        name: p.name?.[0] || 'Phone Contact',
        phone: p.tel?.[0] || '',
        email: p.email?.[0] || '',
        tag: 'Device Contact',
      }));
      if (mapped.length > 0) {
        setImportedContacts((prev) => [...mapped, ...prev]);
        setSelectedContactIds((prev) => [...prev, ...mapped.map((m) => m.id)]);
      }
    } catch {
      notify('Contact selection cancelled.', 'info');
    }
  };

  const handleSendEmailInvite = async (e) => {
    e.preventDefault();
    setEmailError('');
    const cleanEmail = inviteEmail.trim();
    if (!cleanEmail) return;

    setSendingEmail(true);
    try {
      const result = await sendWalletEmailInvite(
        {
          toEmail: cleanEmail,
          toName: inviteName.trim(),
          walletName: wallet.name,
          invitedBy: state.user.name,
          role,
          note: inviteNote.trim(),
        },
        state.settings
      );

      inviteCollaborator({
        walletId: wallet.id,
        name: inviteName.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        role,
        note: inviteNote.trim(),
        deliveryStatus: result.deliveryStatus,
      });

      setInviteEmail('');
      setInviteName('');
      setInviteNote('');
      onClose();
    } catch (err) {
      setEmailError(err?.message || 'Failed to send email invite.');
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#F8FBFF]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#002970] text-[#00B9F1]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#102A43]">
                  Add Members to {wallet.name}
                </h3>
                <span className="rounded-md bg-[#F0F9FF] border border-[#BAE6FD] px-2 py-0.5 text-[10px] font-bold uppercase text-[#002970]">
                  {wallet.type}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Add manually by mobile/username, pick from contacts, or invite via email
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Option Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-100 bg-white">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-[#002970] shadow-sm'
                      : 'text-slate-600 hover:text-[#002970]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#00B9F1]' : 'text-slate-400'}`} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Shared Role / Family Allowance Bar */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <label className="font-semibold text-slate-600">Role:</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#002970]"
              >
                <option value="Editor">Editor</option>
                <option value="Viewer">Viewer</option>
                <option value="Owner">Owner</option>
              </select>
            </div>

            {isFamily && (
              <>
                <div className="flex items-center gap-1.5">
                  <label className="font-semibold text-slate-600">Allowance (₹):</label>
                  <input
                    type="number"
                    min="0"
                    value={allowance}
                    onChange={(e) => setAllowance(e.target.value)}
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="font-semibold text-slate-600">Limit (₹):</label>
                  <input
                    type="number"
                    min="0"
                    value={spendLimit}
                    onChange={(e) => setSpendLimit(e.target.value)}
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs tabular-nums"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* OPTION 1: ADD MANUALLY (SEARCH BY MOBILE NO. OR USERNAME) */}
          {activeTab === 'manual' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Search by mobile no. (e.g. 98201) or username (e.g. @aarav)..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-[#00B9F1] focus:outline-none focus:ring-2 focus:ring-[#00B9F1]/20"
                />
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filteredDirectory.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                    No MoneyAI user matched &ldquo;{manualQuery}&rdquo;. Add them manually below.
                  </div>
                ) : (
                  filteredDirectory.map((user) => {
                    const exists = isAlreadyInWallet(user);
                    return (
                      <div
                        key={user.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#102A43] truncate">{user.name}</span>
                            <span className="rounded bg-[#F0F9FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#002970]">
                              {user.username}
                            </span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                            <Phone className="h-3 w-3 text-[#00B9F1]" /> {user.phone}
                          </p>
                        </div>

                        {exists ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                            <Check className="h-3 w-3" /> Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddDirectoryUser(user)}
                            className="rounded-lg bg-[#002970] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#001f57] shrink-0"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Manual custom entry */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCustomForm((v) => !v)}
                  className="text-xs font-semibold text-[#002970] hover:text-[#00B9F1]"
                >
                  {showCustomForm ? '− Hide custom manual entry' : '+ Enter mobile no. or username manually'}
                </button>

                {showCustomForm && (
                  <form
                    onSubmit={handleCustomManualSubmit}
                    className="mt-2.5 rounded-xl bg-[#F0F9FF]/70 border border-[#BAE6FD] p-3.5 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Full name"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="@username"
                        value={customUsername}
                        onChange={(e) => setCustomUsername(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="tel"
                        placeholder="Mobile no. (+91...)"
                        value={customPhone}
                        onChange={(e) => setCustomPhone(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#00B9F1] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00a2d4]"
                    >
                      Add Manual Member
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* OPTION 2: ADD THROUGH CONTACT LIST */}
          {activeTab === 'contacts' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={contactQuery}
                    onChange={(e) => setContactQuery(e.target.value)}
                    placeholder="Search contact list by name, mobile, or email..."
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePickDeviceContacts}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-xs font-semibold text-[#002970] hover:bg-[#e0f2fe] shrink-0"
                  title="Use phone Contact Picker where supported"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[#00B9F1]" />
                  Device Contacts
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filteredContacts.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No contacts matched &ldquo;{contactQuery}&rdquo;.
                  </p>
                ) : (
                  filteredContacts.map((contact) => {
                    const exists = isAlreadyInWallet(contact);
                    const selected = selectedContactIds.includes(contact.id);
                    return (
                      <label
                        key={contact.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs cursor-pointer transition ${
                          exists
                            ? 'bg-slate-50 border-slate-200 opacity-65 cursor-not-allowed'
                            : selected
                            ? 'bg-[#F0F9FF] border-[#00B9F1]'
                            : 'bg-white border-slate-200 hover:border-[#00B9F1]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            disabled={exists}
                            checked={selected}
                            onChange={() => toggleContactSelection(contact.id)}
                            className="rounded accent-[#00B9F1]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#102A43] truncate">
                                {contact.name}
                              </span>
                              {contact.tag && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {contact.tag}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 truncate tabular-nums">
                              {contact.phone} {contact.email ? `• ${contact.email}` : ''}
                            </p>
                          </div>
                        </div>

                        {exists && (
                          <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                            In Wallet
                          </span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {selectedContactIds.length} contact(s) selected
                </span>
                <button
                  type="button"
                  disabled={selectedContactIds.length === 0}
                  onClick={handleAddSelectedContacts}
                  className="rounded-xl bg-[#002970] px-4 py-2 text-xs font-semibold text-white hover:bg-[#001f57] disabled:opacity-40"
                >
                  Add Selected to Wallet
                </button>
              </div>
            </div>
          )}

          {/* OPTION 3: INVITE USING EMAIL */}
          {activeTab === 'email' && (
            <form onSubmit={handleSendEmailInvite} className="space-y-3.5">
              <div
                className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                  emailConfig.isConfigured
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-[#F0F9FF] border-[#BAE6FD] text-[#002970]'
                }`}
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#00B9F1]" />
                <div>
                  {emailConfig.isConfigured ? (
                    <p>
                      <strong>Live Email Delivery Active:</strong> Invitations are sent via EmailJS (Service <code>{emailConfig.serviceId}</code>).
                    </p>
                  ) : (
                    <p>
                      <strong>Demo Email Mode:</strong> Invites are queued in Pending Invitations immediately. To deliver real emails, add your EmailJS keys in <strong>Settings</strong> (or <code>.env</code>).
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Recipient Email ID
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g., friend@gmail.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Recipient Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Riya Kapoor"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Personal Message (Optional)
                </label>
                <textarea
                  rows="2"
                  placeholder={`Hey! Join my "${wallet.name}" wallet on MoneyAI.`}
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              {emailError && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {emailError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail || !inviteEmail.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B9F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00a2d4] disabled:opacity-50"
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="h-3.5 w-3.5" /> Send Email Invite
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
