import React, { useRef } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  X, 
  Printer, 
  Smartphone, 
  ShieldCheck, 
  User, 
  Calendar, 
  DollarSign, 
  FileText, 
  Barcode, 
  Phone, 
  MapPin, 
  CheckCircle2, 
  Check, 
  CreditCard,
  FileCheck2,
  Copy
} from 'lucide-react';

export const PurchaseVoucherModal: React.FC = () => {
  const { 
    selectedPurchaseForVoucher, 
    setSelectedPurchaseForVoucher, 
    settings, 
    formatCurrency,
    setDeviceToEdit,
    setIsAddModalOpen,
    setSelectedPoliceCertDevice
  } = useShop();

  const [copiedImei, setCopiedImei] = React.useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  if (!selectedPurchaseForVoucher) return null;
  const item = selectedPurchaseForVoucher;
  const seller = item.supplierOrSeller;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyImei = (imei: string) => {
    navigator.clipboard.writeText(imei);
    setCopiedImei(imei);
    setTimeout(() => setCopiedImei(null), 2000);
  };

  const formattedDate = new Date(item.purchaseDate || item.createdAt).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedTime = new Date(item.purchaseDate || item.createdAt).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const voucherNumber = `PUR-${item.id.replace('MOB-', '')}-${new Date(item.purchaseDate || item.createdAt).getFullYear()}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:h-auto animate-in fade-in duration-200">
      <div className="bg-[#12151E] text-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-800 print:border-none print:shadow-none print:max-w-none print:rounded-none print:bg-white print:text-black">
        
        {/* Top Action Header - Hidden during printing */}
        <div className="bg-[#0B0D14] px-5 py-3.5 flex items-center justify-between border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-lg">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Mobile Purchase Voucher & Intake Receipt</span>
                <span className="text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-700/50 px-2 py-0.5 rounded font-mono font-semibold">
                  {voucherNumber}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Official shop purchase record (رسید برائے خریداری موبائل) — Protected from sales
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {item.policeProtection && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPoliceCertDevice(item);
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#171B26] hover:bg-[#1E2435] text-emerald-400 border border-emerald-700/50 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                title="Police Undertaking Certificate"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Police Cert</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-indigo-950"
            >
              <Printer className="w-4 h-4" />
              <span>Print Voucher</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedPurchaseForVoucher(null)}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Voucher Body */}
        <div ref={printRef} className="p-5 sm:p-7 max-h-[82vh] overflow-y-auto space-y-5 print:max-h-none print:overflow-visible print:p-8 print:space-y-4 print:text-black">
          
          {/* Header Banner */}
          <div className="border-b-2 border-indigo-500/80 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:border-black">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 bg-indigo-900/60 text-indigo-300 rounded border border-indigo-700/40 print:bg-gray-100 print:text-black print:border-black">
                  Official Purchase Register Entry
                </span>
                <span className="text-xs text-slate-400 font-mono print:text-gray-600">Voucher #{voucherNumber}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight print:text-black">
                {settings.shopName || 'ZAFAR MOBILE STORE'}
              </h1>
              <p className="text-xs text-slate-300 font-medium print:text-gray-700">
                {settings.tagline || 'Dealers in Brand New & Pre-Owned Smart Phones'}
              </p>
              <p className="text-[11px] text-slate-400 print:text-gray-600 mt-0.5">
                {settings.address || 'Main Market, City'} {settings.phone && `• Tel: ${settings.phone}`}
              </p>
            </div>

            <div className="bg-[#0B0D14] p-3 rounded-xl border border-slate-800 text-right shrink-0 print:border-gray-300 print:bg-transparent">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">Purchase Date</span>
              <span className="font-bold text-sm text-white print:text-black block">{formattedDate}</span>
              <span className="text-[11px] text-slate-400 print:text-gray-500 font-mono">{formattedTime}</span>
              <div className="mt-1">
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-950 text-emerald-300 border border-emerald-700/50 print:bg-gray-200 print:text-black print:border-black">
                  Paid In Full (نقد ادا)
                </span>
              </div>
            </div>
          </div>

          {/* Seller / Supplier (Purchased From) Box */}
          <div className="bg-[#171B26] p-4 rounded-xl border border-slate-700/80 space-y-2.5 print:bg-transparent print:border-gray-400">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-2 print:border-gray-300">
              <h3 className="text-xs font-bold uppercase text-amber-300 tracking-wider flex items-center gap-1.5 print:text-black">
                <User className="w-3.5 h-3.5" />
                <span>1. Seller Information (خریداری کے وقت بیچنے والے کے کوائف)</span>
              </h3>
              <span className="text-[10px] text-slate-400 print:text-gray-600 font-medium">
                Type: {seller?.type || (item.deviceType === 'new' ? 'Distributor / Supplier' : 'Walk-in Customer')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">Seller Name</span>
                <span className="font-bold text-white print:text-black text-sm">
                  {seller?.name || 'Walk-in Seller'}
                </span>
                {seller?.fatherName && (
                  <span className="text-slate-400 print:text-gray-600 text-xs block">
                    S/O {seller.fatherName}
                  </span>
                )}
              </div>

              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">CNIC / ID Card</span>
                <span className="font-mono font-bold text-cyan-300 print:text-black text-sm">
                  {seller?.cnicOrGovId || 'N/A (Exempt/Distributor)'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">Contact Phone</span>
                <span className="font-mono font-bold text-slate-200 print:text-black text-sm">
                  {seller?.phone || 'N/A'}
                </span>
              </div>

              {seller?.address && (
                <div className="sm:col-span-2 md:col-span-3">
                  <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">Residential / Business Address</span>
                  <span className="text-slate-300 print:text-black text-xs">
                    {seller.address}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Purchased Device Specifications & IMEIs */}
          <div className="bg-[#101524] p-4 rounded-xl border border-indigo-900/60 space-y-3 print:bg-transparent print:border-gray-400">
            <div className="flex items-center justify-between border-b border-indigo-800/40 pb-2 print:border-gray-300">
              <h3 className="text-xs font-bold uppercase text-cyan-300 tracking-wider flex items-center gap-1.5 print:text-black">
                <Smartphone className="w-3.5 h-3.5" />
                <span>2. Purchased Device Specifications (موبائل فون تفصیلات)</span>
              </h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                item.deviceType === 'new' 
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50 print:bg-gray-100 print:text-black' 
                  : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50 print:bg-gray-100 print:text-black'
              }`}>
                {item.deviceType === 'new' ? 'Brand New Stock' : 'Pre-Owned / Intake'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px]">Brand & Model</span>
                <span className="font-black text-white print:text-black text-sm">{item.brand} {item.model}</span>
              </div>
              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px]">Storage & RAM</span>
                <span className="font-bold text-slate-200 print:text-black">{item.storage}{item.ram ? ` / ${item.ram}` : ''}</span>
              </div>
              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px]">Color</span>
                <span className="font-bold text-slate-200 print:text-black">{item.color || 'Standard'}</span>
              </div>
              <div>
                <span className="text-slate-400 print:text-gray-600 block text-[10px]">Condition / Grade</span>
                <span className="font-bold text-indigo-300 print:text-black">{item.conditionGrade || 'Box Pack (10/10)'}</span>
              </div>
            </div>

            {/* IMEI Box with Dual IMEI Support */}
            <div className="bg-[#0B0E14] p-3 rounded-lg border border-slate-800 print:bg-transparent print:border-gray-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
                    Primary IMEI 1 (15 Digits)
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm text-cyan-300 print:text-black tracking-wider">
                      {item.imei1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyImei(item.imei1)}
                      className="text-slate-500 hover:text-cyan-300 p-1 print:hidden cursor-pointer"
                      title="Copy IMEI 1"
                    >
                      {copiedImei === item.imei1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {item.imei2 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
                      Secondary IMEI 2 / eSIM
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-sm text-cyan-300 print:text-black tracking-wider">
                        {item.imei2}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyImei(item.imei2!)}
                        className="text-slate-500 hover:text-cyan-300 p-1 print:hidden cursor-pointer"
                        title="Copy IMEI 2"
                      >
                        {copiedImei === item.imei2 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-2 pt-2 border-t border-slate-800 print:border-gray-300 text-[11px]">
                <span className="text-slate-400 print:text-gray-600">Network: <strong className="text-slate-200 print:text-black">{item.networkStatus}</strong></span>
                {item.batteryHealth && (
                  <span className="text-slate-400 print:text-gray-600">• Battery: <strong className="text-emerald-400 print:text-black">{item.batteryHealth}%</strong></span>
                )}
                {item.accessories && item.accessories.length > 0 && (
                  <span className="text-slate-400 print:text-gray-600">• Included: <strong className="text-slate-200 print:text-black">{item.accessories.join(', ')}</strong></span>
                )}
              </div>
            </div>
          </div>

          {/* Financial Settlement (Purchase Cost) */}
          <div className="bg-[#171B26] p-4 rounded-xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:bg-transparent print:border-gray-400">
            <div>
              <span className="text-xs font-bold uppercase text-slate-400 print:text-gray-600 tracking-wider block">
                Agreed Purchase Consideration (ادا شدہ رقم خریداری)
              </span>
              <p className="text-xs text-slate-400 print:text-gray-600">
                Amount paid in cash/bank transfer to the seller upon device handover
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-emerald-400 print:text-gray-600 uppercase font-bold block">Purchase Amount</span>
              <span className="font-black text-2xl text-emerald-400 print:text-black font-mono">
                {formatCurrency(item.purchaseCost)}
              </span>
            </div>
          </div>

          {/* Legal Seller Undertaking & Anti-Theft Declaration (Urdu & English) */}
          <div className="bg-[#0E1017] p-4 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300 print:bg-transparent print:border-gray-300 print:text-black">
            <h4 className="font-bold text-white print:text-black flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Seller Legal Undertaking (بیان حلفی و اقرار نامہ فروخت کنندہ)</span>
            </h4>
            <p className="text-[11px] leading-relaxed text-slate-300 print:text-black">
              میں اقرار کرتا ہوں کہ مذکورہ بالا موبائل فون میری ذاتی ملکیت ہے اور میں نے اپنی مرضی سے اسے فروخت کیا ہے۔ یہ موبائل کسی چوری، ڈکیتی، یا پولیس مقدمے میں ملوث نہیں ہے۔ اس کی کل رقم میں نے نقد وصول کر لی ہے۔ اگر مستقبل میں اس موبائل کے حوالے سے کوئی قانونی تنازع یا شکایت پیش آئی تو تمام تر قانونی ذمہ داری میری ہوگی۔
            </p>
            <p className="text-[10px] text-slate-400 print:text-gray-600 italic">
              "I confirm that this device is my lawful property and free of any police records or encumbrances. I have received the full purchase amount."
            </p>
          </div>

          {/* Signatures & Shop Stamp Row */}
          <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-6 text-center text-xs">
            <div className="border-t border-slate-700 print:border-black pt-2">
              <div className="h-10"></div>
              <span className="font-bold text-slate-200 print:text-black block">Seller Signature</span>
              <span className="text-[10px] text-slate-400 print:text-gray-600">(دستخط فروخت کنندہ)</span>
            </div>

            <div className="border-t border-slate-700 print:border-black pt-2">
              <div className="h-10"></div>
              <span className="font-bold text-slate-200 print:text-black block">Thumb Impression</span>
              <span className="text-[10px] text-slate-400 print:text-gray-600">(نشان انگوٹھا)</span>
            </div>

            <div className="col-span-2 sm:col-span-1 border-t border-slate-700 print:border-black pt-2">
              <div className="h-10"></div>
              <span className="font-bold text-slate-200 print:text-black block">Shop Seal & Purchaser</span>
              <span className="text-[10px] text-slate-400 print:text-gray-600">(مہر دکان و دستخط خریدار)</span>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="bg-[#0B0D14] px-5 py-3 border-t border-slate-800 flex items-center justify-between print:hidden">
          <div className="text-xs text-slate-400">
            {item.status === 'sold' ? (
              <span className="text-indigo-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Note: This device was subsequently sold, but this purchase intake entry remains permanently preserved.</span>
              </span>
            ) : (
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>In Stock — Purchase entry logged safely.</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDeviceToEdit(item);
                setSelectedPurchaseForVoucher(null);
                setIsAddModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-300 bg-amber-950/80 hover:bg-amber-900 border border-amber-600/50 transition-colors cursor-pointer"
            >
              Edit Purchase Entry
            </button>
            <button
              type="button"
              onClick={() => setSelectedPurchaseForVoucher(null)}
              className="px-4 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-[#171B26] hover:bg-[#1E2435] border border-slate-700 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
