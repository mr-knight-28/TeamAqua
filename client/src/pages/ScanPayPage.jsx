import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  QrCode,
  Camera,
  CameraOff,
  Upload,
  Wallet,
  Home,
  Users,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { CATEGORIES } from '../data/initialDemoData';
import { formatINR } from '../utils/formatters';

const SAMPLE_MERCHANTS = [
  {
    id: 'qr-goa',
    label: 'Goa Beach Shack',
    subtitle: 'Great for College Trip',
    category: 'Travel',
    suggestedWalletType: 'Collaborative',
    payload: 'upi://pay?pa=shack.goa@okicici&pn=Goa%20Beach%20Shack&am=1200&tn=Sunset%20Dinner&cu=INR',
  },
  {
    id: 'qr-bigbasket',
    label: 'BigBasket Groceries',
    subtitle: 'Great for Family Wallet',
    category: 'Food',
    suggestedWalletType: 'Family',
    payload: 'upi://pay?pa=bigbasket@paytm&pn=BigBasket%20Store&am=850&tn=Monthly%20Groceries&cu=INR',
  },
  {
    id: 'qr-chai',
    label: 'Chai Point',
    subtitle: 'Great for Personal Wallet',
    category: 'Food',
    suggestedWalletType: 'Personal',
    payload: 'upi://pay?pa=chaipoint@ybl&pn=Chai%20Point&am=180&tn=Evening%20Snacks&cu=INR',
  },
  {
    id: 'qr-wifi',
    label: 'ACT Fibernet',
    subtitle: 'Great for Flat Expenses',
    category: 'Bills',
    suggestedWalletType: 'Collaborative',
    payload: 'upi://pay?pa=actfiber@okaxis&pn=ACT%20Fibernet&am=799&tn=Apartment%20WiFi&cu=INR',
  },
];

function parseQrPayload(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;

  // 1. Standard UPI URI: upi://pay?pa=...&pn=...&am=...&tn=...
  if (text.toLowerCase().startsWith('upi://')) {
    try {
      const url = new URL(text);
      const params = url.searchParams;
      return {
        raw: text,
        upiId: params.get('pa') || '',
        merchantName: params.get('pn') || params.get('pa')?.split('@')[0] || 'UPI Merchant',
        amount: params.get('am') ? String(Number(params.get('am')) || '') : '',
        note: params.get('tn') || '',
      };
    } catch {
      // Fallback below
    }
  }

  // 2. JSON payload
  if (text.startsWith('{')) {
    try {
      const obj = JSON.parse(text);
      return {
        raw: text,
        upiId: obj.upiId || obj.pa || '',
        merchantName: obj.merchantName || obj.merchant || obj.pn || 'QR Merchant',
        amount: obj.amount || obj.am ? String(obj.amount || obj.am) : '',
        note: obj.note || obj.tn || '',
      };
    } catch {
      // Fallback below
    }
  }

  // 3. Plain UPI ID or merchant text
  const isVpa = /^[\w.\-]+@[\w]+$/i.test(text);
  return {
    raw: text,
    upiId: isVpa ? text : '',
    merchantName: isVpa ? text.split('@')[0] : text.slice(0, 48),
    amount: '',
    note: '',
  };
}

export default function ScanPayPage() {
  const {
    state,
    personalWallet,
    emergencyReserve,
    payViaQr,
    notify,
  } = useWallet();

  const navigate = useNavigate();
  const hidden = state.user.hideBalance;

  // Scanner state
  const [scanMode, setScanMode] = useState('camera'); // 'camera' | 'upload' | 'samples'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [sampleQrImages, setSampleQrImages] = useState({});
  const [scannedRaw, setScannedRaw] = useState('');

  // Payment form state
  const [merchantName, setMerchantName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState('Others');
  const [selectedWalletId, setSelectedWalletId] = useState(state.wallets[0]?.id || '');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedActorName, setSelectedActorName] = useState(state.user.name);
  const [reserveConfirm, setReserveConfirm] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const fileInputRef = useRef(null);

  const selectedWallet = useMemo(
    () => state.wallets.find((w) => w.id === selectedWalletId) || state.wallets[0],
    [state.wallets, selectedWalletId]
  );

  // Generate real scannable QR images for Sample Merchant presets
  useEffect(() => {
    let mounted = true;
    Promise.all(
      SAMPLE_MERCHANTS.map(async (m) => {
        const url = await QRCode.toDataURL(m.payload, {
          width: 180,
          margin: 1,
          color: { dark: '#002970', light: '#FFFFFF' },
        });
        return [m.id, url];
      })
    ).then((entries) => {
      if (mounted) setSampleQrImages(Object.fromEntries(entries));
    });
    return () => {
      mounted = false;
    };
  }, []);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const applyParsedQr = (raw, extraCategory, suggestedWalletType) => {
    const parsed = parseQrPayload(raw);
    if (!parsed) return;
    setScannedRaw(parsed.raw);
    setMerchantName(parsed.merchantName);
    setUpiId(parsed.upiId);
    setAmount(parsed.amount);
    setNote(parsed.note);
    if (extraCategory) setCategory(extraCategory);
    if (suggestedWalletType) {
      const matchWallet = state.wallets.find((w) => w.type === suggestedWalletType);
      if (matchWallet) setSelectedWalletId(matchWallet.id);
    }
    setPaymentError('');
    setReserveConfirm(false);
    setReceipt(null);
    notify(`QR scanned: ${parsed.merchantName}`, 'success');
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Upload a QR image or test with Sample QRs.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height);
          if (decoded?.data) {
            stopCamera();
            applyParsedQr(decoded.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError(
        'Camera permission denied or no webcam detected. You can upload any QR image or click a Sample QR.'
      );
      stopCamera();
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          applyParsedQr(decoded.data);
        } else {
          notify('Could not detect a valid QR code in that image. Try a clearer QR image.', 'warning');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const numAmount = Number(amount) || 0;
  const insufficientBalance = selectedWallet && numAmount > selectedWallet.balance;
  const touchesEmergencyReserve =
    selectedWallet?.id === personalWallet?.id &&
    numAmount > Math.max(0, (selectedWallet?.balance || 0) - emergencyReserve);

  const handlePaySubmit = (e) => {
    e.preventDefault();
    setPaymentError('');
    if (!selectedWallet) return;
    if (!merchantName.trim()) {
      setPaymentError('Scan a QR code or enter a merchant / payee name.');
      return;
    }
    if (numAmount <= 0) {
      setPaymentError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (insufficientBalance) {
      setPaymentError(
        `Insufficient balance in ${selectedWallet.name} (${formatINR(selectedWallet.balance)} available).`
      );
      return;
    }
    if (touchesEmergencyReserve && !reserveConfirm) {
      setReserveConfirm(true);
      return;
    }

    const res = payViaQr({
      walletId: selectedWallet.id,
      merchantName,
      upiId,
      amount: numAmount,
      note,
      category,
      actorName: selectedActorName,
      memberId: selectedMemberId || selectedWallet.members?.[0]?.id || '',
    });

    if (!res.success) {
      setPaymentError(res.error || 'Payment failed.');
      return;
    }

    setReceipt({
      ...res,
      timestamp: new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    setReserveConfirm(false);
  };

  const resetPayment = () => {
    setReceipt(null);
    setScannedRaw('');
    setMerchantName('');
    setUpiId('');
    setAmount('');
    setNote('');
    setPaymentError('');
    setReserveConfirm(false);
  };

  const getWalletIcon = (type) => {
    if (type === 'Family') return Home;
    if (type === 'Collaborative') return Users;
    return Wallet;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
          QR Scan &amp; Pay
        </p>
        <h1 className="text-xl font-bold text-[#102A43]">
          Scan Any QR Code &amp; Pay from Any Wallet
        </h1>
        <p className="text-xs text-slate-500">
          Scan via webcam, upload a QR image, or use a sample merchant QR—then choose Personal, Family, College Trip, or any wallet to deduct from (Simulated Demo).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: QR SCANNER */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => { setScanMode('camera'); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                scanMode === 'camera' ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Camera className="h-3.5 w-3.5 text-[#00B9F1]" /> Camera
            </button>
            <button
              type="button"
              onClick={() => { stopCamera(); setScanMode('upload'); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                scanMode === 'upload' ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Upload className="h-3.5 w-3.5 text-[#00B9F1]" /> Upload QR
            </button>
            <button
              type="button"
              onClick={() => { stopCamera(); setScanMode('samples'); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                scanMode === 'samples' ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#00B9F1]" /> Sample QRs
            </button>
          </div>

          {/* Mode 1: Live Camera */}
          {scanMode === 'camera' && (
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full rounded-2xl bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-200">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {cameraActive ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-2xl border-2 border-[#00B9F1] shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
                  </div>
                ) : (
                  <div className="text-center px-6 space-y-2.5">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#00B9F1]">
                      <QrCode className="h-6 w-6" />
                    </div>
                    <p className="text-xs font-medium text-slate-300">
                      Point your webcam at any UPI or payment QR code
                    </p>
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800">
                  {cameraError}
                </p>
              )}

              <div className="flex gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#002970] py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
                  >
                    <Camera className="h-4 w-4 text-[#00B9F1]" /> Start Camera Scan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <CameraOff className="h-4 w-4" /> Stop Camera
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScanMode('samples')}
                  className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2.5 text-xs font-semibold text-[#002970]"
                >
                  Use Sample QR
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: Upload QR Image */}
          {scanMode === 'upload' && (
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-[#BAE6FD] bg-[#F0F9FF]/50 hover:bg-[#F0F9FF] transition p-8 text-center space-y-2"
              >
                <Upload className="h-8 w-8 text-[#00B9F1] mx-auto" />
                <p className="text-sm font-bold text-[#002970]">Click to upload a QR Code image</p>
                <p className="text-xs text-slate-500">
                  Supports PNG, JPG, WebP (decodes real UPI &amp; payment QR codes)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {/* Mode 3: Sample Scannable Merchant QRs */}
          {scanMode === 'samples' && (
            <div className="grid grid-cols-2 gap-3">
              {SAMPLE_MERCHANTS.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col items-center text-center space-y-2"
                >
                  {sampleQrImages[m.id] ? (
                    <img
                      src={sampleQrImages[m.id]}
                      alt={`${m.label} QR`}
                      className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-lg bg-slate-200 animate-pulse" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#102A43]">{m.label}</p>
                    <p className="text-[10px] text-slate-500">{m.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      applyParsedQr(m.payload, m.category, m.suggestedWalletType)
                    }
                    className="w-full rounded-lg bg-[#002970] py-1.5 text-[11px] font-semibold text-white hover:bg-[#001f57]"
                  >
                    Scan This QR
                  </button>
                </div>
              ))}
            </div>
          )}

          {scannedRaw && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-600 break-all">
              <strong className="text-[#002970]">Decoded QR Payload:</strong> {scannedRaw}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: CHOOSE WALLET & PAY */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
          {receipt ? (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-bold text-emerald-700">
                  Simulated Payment Successful
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#002970] tabular-nums">
                  {formatINR(receipt.amount, hidden)}
                </h2>
                <p className="text-sm font-semibold text-[#102A43]">
                  Paid to {receipt.merchantName}
                </p>
                {receipt.upiId && (
                  <p className="text-xs text-slate-500">{receipt.upiId}</p>
                )}
              </div>

              <div className="max-w-sm mx-auto rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction ID</span>
                  <span className="font-mono font-bold text-[#102A43]">{receipt.txnId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Deducted From</span>
                  <span className="font-bold text-[#002970]">{receipt.walletName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining Balance</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {formatINR(receipt.newBalance, hidden)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Timestamp</span>
                  <span className="text-slate-700">{receipt.timestamp}</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetPayment}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#00B9F1]" /> Scan &amp; Pay Another
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/transactions')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#102A43] hover:border-[#00B9F1]"
                >
                  View Transactions <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePaySubmit} className="space-y-5">
              {/* Step 1: Choose Wallet (ALL Wallets Available) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#002970]">
                    1. Choose Wallet to Pay From ({state.wallets.length} Available)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Deducts directly from selected wallet
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {state.wallets.map((w) => {
                    const WIcon = getWalletIcon(w.type);
                    const active = selectedWallet?.id === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setSelectedWalletId(w.id);
                          setSelectedMemberId(w.members?.[0]?.id || '');
                          setSelectedActorName(state.user.name);
                          setReserveConfirm(false);
                          setPaymentError('');
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                          active
                            ? 'bg-[#F0F9FF] border-[#00B9F1] ring-2 ring-[#00B9F1]/20'
                            : 'bg-slate-50/70 border-slate-200 hover:border-[#00B9F1]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                              active ? 'bg-[#002970] text-[#00B9F1]' : 'bg-white text-slate-500 border border-slate-200'
                            }`}
                          >
                            <WIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#102A43] truncate">{w.name}</p>
                            <p className="text-[10px] font-semibold text-slate-500 uppercase">
                              {w.type}
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-extrabold text-[#002970] tabular-nums shrink-0">
                          {formatINR(w.balance, hidden)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Payment Details */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#002970]">
                  2. Payment Details
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Merchant / Payee Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Scan QR or enter payee name"
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="merchant@upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Enter amount"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setReserveConfirm(false);
                        setPaymentError('');
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#002970] tabular-nums focus:border-[#00B9F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-[#00B9F1] focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Payment Note / Reason
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="e.g., Dinner, Metro pass, Groceries"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
                    />
                  </div>

                  {selectedWallet?.type === 'Family' && (selectedWallet.members || []).length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Family Member Spending
                      </label>
                      <select
                        value={selectedMemberId || selectedWallet.members[0].id}
                        onChange={(e) => setSelectedMemberId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
                      >
                        {selectedWallet.members.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedWallet?.type === 'Collaborative' && (selectedWallet.collaborators || []).length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Paid By (Collaborator)
                      </label>
                      <select
                        value={selectedActorName}
                        onChange={(e) => setSelectedActorName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
                      >
                        {selectedWallet.collaborators.map((c) => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Balance Impact Preview */}
              {selectedWallet && numAmount > 0 && (
                <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#002970]">
                    <strong>{selectedWallet.name}</strong> balance after payment:
                  </span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      insufficientBalance ? 'text-red-600' : 'text-[#002970]'
                    }`}
                  >
                    {formatINR(selectedWallet.balance, hidden)} →{' '}
                    {formatINR(Math.max(0, selectedWallet.balance - numAmount), hidden)}
                  </span>
                </div>
              )}

              {reserveConfirm && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <strong>Emergency Reserve Warning:</strong> This payment exceeds your non-reserve Personal Wallet balance and dips into your {formatINR(emergencyReserve)} Emergency Reserve. Click <strong>Confirm Reserve Payment</strong> to proceed.
                  </div>
                </div>
              )}

              {paymentError && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
                  {paymentError}
                </p>
              )}

              <button
                type="submit"
                disabled={insufficientBalance}
                className={`w-full rounded-xl py-3 text-sm font-bold text-white transition shadow-sm disabled:opacity-45 ${
                  reserveConfirm
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-[#002970] hover:bg-[#001f57]'
                }`}
              >
                {reserveConfirm
                  ? `Confirm Reserve Payment (${formatINR(numAmount)})`
                  : numAmount > 0
                  ? `Pay ${formatINR(numAmount)} from ${selectedWallet?.name} (Simulated)`
                  : `Pay from ${selectedWallet?.name} (Simulated)`}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
