import React, { useState, useMemo, useCallback } from 'react';
import { useShop } from '../context/ShopContext';
import { MobileItem, DeviceType, DeviceStatus, ConditionGrade, SaleRecord } from '../types/mobile';
import { 
  Smartphone, 
  Search, 
  Filter, 
  PlusCircle, 
  Battery, 
  ShieldCheck, 
  Sparkles, 
  Layers, 
  DollarSign, 
  Receipt, 
  Eye, 
  ShoppingBag, 
  LayoutGrid, 
  Table as TableIcon,
  CheckCircle2,
  Clock,
  ArrowUpDown,
  Tag,
  Camera,
  Barcode,
  FileSpreadsheet,
  Download,
  Printer,
  Edit3,
  ReceiptText,
  FileCheck2,
  Copy,
  Check,
  Boxes,
  History,
  ArrowLeft
} from 'lucide-react';
import { BarcodeScannerModal } from './BarcodeScannerModal';

export const InventoryView: React.FC = () => {
  const { 
    inventory, 
    sales,
    customers,
    formatCurrency, 
    setSelectedDeviceForModal, 
    setSelectedPoliceCertDevice,
    setSelectedPurchaseForVoucher,
    setSelectedInvoiceForModal,
    setIsAddModalOpen, 
    setDeviceToEdit,
    setIsPosModalOpen,
    setSelectedDeviceForSale,
    updateMobileStatus,
    exportInventoryToSheets,
    setIsBackupModalOpen
  } = useShop();

  const salesMap = useMemo(() => {
    const map = new Map<string, SaleRecord>();
    sales.forEach((s) => {
      if (s.deviceId) map.set(s.deviceId, s);
      if (s.imei1) map.set(s.imei1, s);
    });
    return map;
  }, [sales]);

  const getSaleForItem = useCallback((item: MobileItem): SaleRecord | undefined => {
    if (item.saleRecord) return item.saleRecord;
    return salesMap.get(item.id) || (item.imei1 ? salesMap.get(item.imei1) : undefined);
  }, [salesMap]);

  // Filters & State
  const [viewCategory, setViewCategory] = useState<'inventory' | 'purchases'>('inventory');
  const [copiedImei, setCopiedImei] = useState<string | null>(null);

  const handleCopyImei = (imei: string) => {
    navigator.clipboard.writeText(imei);
    setCopiedImei(imei);
    setTimeout(() => setCopiedImei(null), 2000);
  };

  const [deviceTypeFilter, setDeviceTypeFilter] = useState<'all' | 'new' | 'used'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_stock' | 'sold' | 'under_repair'>('in_stock');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [storageFilter, setStorageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchField, setSearchField] = useState<'all' | 'imei' | 'customer' | 'model'>('all');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'date_desc' | 'price_desc' | 'price_asc' | 'brand_asc'>('date_desc');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Stats calculation
  const stats = useMemo(() => {
    const inStock = inventory.filter((d) => d.status === 'in_stock');
    const newItems = inStock.filter((d) => d.deviceType === 'new');
    const usedItems = inStock.filter((d) => d.deviceType === 'used');
    const soldItems = inventory.filter((d) => d.status === 'sold');

    const totalCost = inStock.reduce((acc, curr) => acc + (curr.purchaseCost || 0), 0);
    const totalExpectedRevenue = inStock.reduce((acc, curr) => acc + (curr.sellingPriceTarget || 0), 0);
    const totalRealizedProfit = soldItems.reduce((acc, curr) => acc + (curr.saleRecord?.profit || 0), 0);

    const totalAllPurchases = inventory.length;
    const totalAllPurchaseCost = inventory.reduce((acc, curr) => acc + (curr.purchaseCost || 0), 0);
    const totalUsedPurchases = inventory.filter((d) => d.deviceType === 'used').length;
    const totalNewPurchases = inventory.filter((d) => d.deviceType === 'new').length;

    return {
      inStockCount: inStock.length,
      newCount: newItems.length,
      usedCount: usedItems.length,
      soldCount: soldItems.length,
      totalCost,
      totalExpectedRevenue,
      expectedMargin: totalExpectedRevenue - totalCost,
      totalRealizedProfit,
      totalAllPurchases,
      totalAllPurchaseCost,
      totalUsedPurchases,
      totalNewPurchases,
    };
  }, [inventory]);

  // Unique brands & storages for filters
  const uniqueBrands = useMemo(() => {
    const brands = new Set(inventory.map((d) => d.brand));
    return Array.from(brands).sort();
  }, [inventory]);

  const uniqueStorages = useMemo(() => {
    const storages = new Set(inventory.map((d) => d.storage));
    return Array.from(storages).sort();
  }, [inventory]);

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return inventory.filter((item) => {
      // Device Type
      if (deviceTypeFilter !== 'all' && item.deviceType !== deviceTypeFilter) return false;
      
      // Status
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      
      // Brand
      if (brandFilter !== 'all' && item.brand !== brandFilter) return false;

      // Storage (applies to standard inventory view only)
      if (viewCategory !== 'purchases' && storageFilter !== 'all' && item.storage !== storageFilter) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();

        if (searchField === 'imei') {
          const matchImei1 = item.imei1?.toLowerCase().includes(q);
          const matchImei2 = item.imei2?.toLowerCase().includes(q);
          const matchSerial = item.serialNumber?.toLowerCase().includes(q);
          return matchImei1 || matchImei2 || matchSerial;
        }

        const sale = getSaleForItem(item);

        if (searchField === 'customer') {
          const matchCustomer = (sale?.customer?.name || item.saleRecord?.customer?.name || '').toLowerCase().includes(q);
          const matchCustomerPhone = (sale?.customer?.phone || item.saleRecord?.customer?.phone || '').toLowerCase().includes(q);
          const matchCustomerFather = (sale?.customer?.fatherName || item.saleRecord?.customer?.fatherName || '').toLowerCase().includes(q);
          const matchSupplier = (item.supplierOrSeller?.name || '').toLowerCase().includes(q);
          const matchSupplierPhone = (item.supplierOrSeller?.phone || '').toLowerCase().includes(q);
          const matchSupplierFather = (item.supplierOrSeller?.fatherName || '').toLowerCase().includes(q);
          const matchCnic = (item.supplierOrSeller?.cnicOrGovId || '').toLowerCase().includes(q) || 
            (sale?.customer?.cnicOrGovId || item.saleRecord?.customer?.cnicOrGovId || '').toLowerCase().includes(q);
          return matchCustomer || matchCustomerPhone || matchCustomerFather || matchSupplier || matchSupplierPhone || matchSupplierFather || matchCnic;
        }

        if (searchField === 'model') {
          const matchBrand = item.brand.toLowerCase().includes(q);
          const matchModel = item.model.toLowerCase().includes(q);
          const matchColor = item.color?.toLowerCase().includes(q);
          return matchBrand || matchModel || matchColor;
        }

        // 'all' search
        const matchesBrand = item.brand.toLowerCase().includes(q);
        const matchesModel = item.model.toLowerCase().includes(q);
        const matchesImei1 = item.imei1?.toLowerCase().includes(q);
        const matchesImei2 = item.imei2?.toLowerCase().includes(q);
        const matchesSerial = item.serialNumber?.toLowerCase().includes(q);
        const matchesColor = item.color?.toLowerCase().includes(q);
        const matchesSupplier = (item.supplierOrSeller?.name || '').toLowerCase().includes(q);
        const matchesCustomer = (sale?.customer?.name || item.saleRecord?.customer?.name || '').toLowerCase().includes(q) ||
          (sale?.customer?.phone || item.saleRecord?.customer?.phone || '').toLowerCase().includes(q) ||
          (sale?.customer?.cnicOrGovId || item.saleRecord?.customer?.cnicOrGovId || '').toLowerCase().includes(q);
        if (!matchesBrand && !matchesModel && !matchesImei1 && !matchesImei2 && !matchesSerial && !matchesColor && !matchesSupplier && !matchesCustomer) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (viewCategory === 'purchases') {
        if (sortBy === 'date_desc') {
          return new Date(b.purchaseDate || b.createdAt).getTime() - new Date(a.purchaseDate || a.createdAt).getTime();
        }
        if (sortBy === 'price_desc') {
          return (b.purchaseCost || 0) - (a.purchaseCost || 0);
        }
        if (sortBy === 'price_asc') {
          return (a.purchaseCost || 0) - (b.purchaseCost || 0);
        }
        if (sortBy === 'brand_asc') {
          return a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model);
        }
      }
      if (sortBy === 'date_desc') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'price_desc') {
        return b.sellingPriceTarget - a.sellingPriceTarget;
      }
      if (sortBy === 'price_asc') {
        return a.sellingPriceTarget - b.sellingPriceTarget;
      }
      if (sortBy === 'brand_asc') {
        return a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model);
      }
      return 0;
    });
  }, [inventory, viewCategory, deviceTypeFilter, statusFilter, brandFilter, storageFilter, searchQuery, searchField, sortBy]);

  const handleSellDirect = (device: MobileItem) => {
    setSelectedDeviceForSale(device);
    setIsPosModalOpen(true);
  };

  const getBatteryBadgeColor = (health?: number) => {
    if (!health) return 'text-slate-400 bg-slate-800/80 border-slate-700/60';
    if (health >= 85) return 'text-emerald-300 bg-emerald-950/60 border-emerald-500/30';
    if (health >= 80) return 'text-amber-300 bg-amber-950/60 border-amber-500/30';
    return 'text-rose-300 bg-rose-950/60 border-rose-500/30';
  };

  return (
    <div className="space-y-5">
      
      {/* Top View Mode Switcher: Standard Inventory vs Dedicated Purchase Items Register */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#111420] p-3 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex items-center gap-2 bg-[#0B0D15] p-1.5 rounded-xl border border-slate-800/90 shrink-0">
          <button
            type="button"
            onClick={() => {
              setViewCategory('inventory');
              setStatusFilter('in_stock');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              viewCategory === 'inventory'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Standard Inventory (اسٹاک)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-950 text-blue-200 border border-blue-700/60 font-mono">
              {stats.inStockCount} in stock
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewCategory('purchases');
              setStatusFilter('all');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              viewCategory === 'purchases'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileCheck2 className="w-4 h-4 text-emerald-400" />
            <span>Purchase Items Register (علیحدہ خریداری)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-950 text-indigo-200 border border-indigo-700/60 font-mono">
              {stats.totalAllPurchases} Purchases
            </span>
          </button>
        </div>

        {/* Informative notice: Sale does NOT affect purchase entry */}
        <div className="flex items-center gap-2 px-2 text-xs">
          {viewCategory === 'purchases' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-950/60 border border-indigo-700/60 px-3 py-1.5 rounded-lg text-indigo-200 font-medium w-full">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Separate Purchase Register Active:</strong> Original purchase price, seller/supplier details & intake records remain 100% intact and unaffected by sales.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewCategory('inventory');
                  setStatusFilter('in_stock');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Back to Main Menu</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Showing active shop inventory. Switch to <strong>Purchase Items Register</strong> to view separate intake records.</span>
            </div>
          )}
        </div>
      </div>

      {/* Metric Cards Bar */}
      {viewCategory === 'purchases' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Total Purchases Recorded */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Total Purchases</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-white">{stats.totalAllPurchases}</span>
                <span className="text-xs text-slate-400 font-medium">intake records</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[11px] font-medium text-slate-400">
                <span className="text-indigo-400 font-bold">{stats.totalUsedPurchases} Used</span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400 font-bold">{stats.totalNewPurchases} Brand New</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-950/80 text-indigo-400 border border-indigo-800/50 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>

          {/* Total Capital Invested in Purchases */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Purchase Outlay</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-white font-mono">{formatCurrency(stats.totalAllPurchaseCost)}</span>
              </div>
              <span className="text-[11px] text-slate-400 block mt-1">
                Total money paid to sellers / suppliers
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-800/80 text-slate-300 border border-slate-700/60 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          {/* Units Currently In Stock */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Currently In Stock</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl sm:text-2xl font-black text-emerald-400">{stats.inStockCount}</span>
                <span className="text-xs text-slate-400">units available</span>
              </div>
              <span className="text-[11px] text-emerald-400/90 font-medium block mt-1 font-mono">
                {formatCurrency(stats.totalCost)} stock capital
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>

          {/* Sold Units (Purchase Retained) */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Completed Sales</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl sm:text-2xl font-black text-cyan-400">{stats.soldCount}</span>
                <span className="text-xs text-slate-400">sold units</span>
              </div>
              <span className="text-[11px] text-slate-400 block mt-1">
                Original purchase intake preserved
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-cyan-950/80 text-cyan-400 border border-cyan-800/50 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Total In Stock */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">In-Stock Phones</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-white">{stats.inStockCount}</span>
                <span className="text-xs text-slate-400 font-medium">units</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[11px] font-medium text-slate-400">
                <span className="text-emerald-400 font-bold">{stats.newCount} New</span>
                <span className="text-slate-600">•</span>
                <span className="text-indigo-400 font-bold">{stats.usedCount} Used</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-950/80 text-blue-400 border border-blue-800/50 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>

          {/* Stock Valuation Cost */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Total Stock Cost</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-white font-mono">{formatCurrency(stats.totalCost)}</span>
              </div>
              <span className="text-[11px] text-slate-400 block mt-1">
                Capital tied in physical inventory
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-800/80 text-slate-300 border border-slate-700/60 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          {/* Expected Selling Value */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Target Retail Value</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">{formatCurrency(stats.totalExpectedRevenue)}</span>
              </div>
              <span className="text-[11px] text-emerald-400/90 font-medium block mt-1 font-mono">
                +{formatCurrency(stats.expectedMargin)} potential profit
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          {/* Total Realized Profit */}
          <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block">Realized Net Profit</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl sm:text-2xl font-black text-indigo-400 font-mono">+{formatCurrency(stats.totalRealizedProfit)}</span>
              </div>
              <span className="text-[11px] text-slate-400 block mt-1">
                From {stats.soldCount} completed sales
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-950/80 text-indigo-400 border border-indigo-800/50 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Filter & Search Control Panel */}
      <div className="bg-[#12151E] p-4 rounded-xl border border-slate-800/90 shadow-sm space-y-3">
        
        {/* Top Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Search Input with Mode Dropdown */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-xl">
            <div className="sm:w-44 shrink-0">
              <select
                id="select-inventory-search-field"
                value={searchField}
                onChange={(e) => setSearchField(e.target.value as any)}
                className="w-full bg-[#171B26] border border-slate-700/70 rounded-lg px-2.5 py-2 text-xs text-slate-200 font-semibold focus:ring-1 focus:ring-blue-500 outline-none"
              >
                <option value="all">🔍 All Fields</option>
                <option value="imei">📱 Search by IMEI</option>
                <option value="customer">👤 Customer / Seller</option>
                <option value="model">🏷️ Brand / Model</option>
              </select>
            </div>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={
                  searchField === 'imei'
                    ? 'Search by 15-digit IMEI or Serial number...'
                    : searchField === 'customer'
                    ? 'Search by Customer or Seller Name/Phone/CNIC...'
                    : searchField === 'model'
                    ? 'Search by Brand, Model, or Color...'
                    : 'Search by Model, Brand, IMEI, Serial, Customer...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-14 py-2 bg-[#171B26] border border-slate-700/70 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-blue-500/50 focus:bg-[#1C2130] outline-none transition-all"
              />
              <div className="absolute right-2 top-2 flex items-center gap-1.5">
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-slate-400 hover:text-white font-bold"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="text-cyan-400 hover:text-cyan-200 cursor-pointer"
                  title="Scan IMEI Barcode"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Segmented Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {viewCategory === 'purchases' ? (
              <div className="bg-[#171B26] p-1 rounded-lg flex items-center text-xs font-medium border border-slate-700/60">
                <button
                  onClick={() => {
                    setStatusFilter('all');
                    setDeviceTypeFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                    statusFilter === 'all' && deviceTypeFilter === 'all'
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Purchases ({stats.totalAllPurchases})
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('in_stock');
                    setDeviceTypeFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'in_stock'
                      ? 'bg-emerald-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
                  <span>In Stock ({stats.inStockCount})</span>
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('sold');
                    setDeviceTypeFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'sold'
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Sold ({stats.soldCount})</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceTypeFilter('used');
                    setStatusFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    deviceTypeFilter === 'used'
                      ? 'bg-amber-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Used Intakes ({stats.totalUsedPurchases})</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceTypeFilter('new');
                    setStatusFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    deviceTypeFilter === 'new'
                      ? 'bg-teal-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>Brand New ({stats.totalNewPurchases})</span>
                </button>
              </div>
            ) : (
              <div className="bg-[#171B26] p-1 rounded-lg flex items-center text-xs font-medium border border-slate-700/60">
                <button
                  id="filter-type-all"
                  onClick={() => {
                    setDeviceTypeFilter('all');
                    if (statusFilter === 'sold') setStatusFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                    deviceTypeFilter === 'all' && statusFilter !== 'sold'
                      ? 'bg-blue-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Devices ({inventory.length})
                </button>
                <button
                  id="filter-type-new"
                  onClick={() => {
                    setDeviceTypeFilter('new');
                    if (statusFilter === 'sold') setStatusFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    deviceTypeFilter === 'new' && statusFilter !== 'sold'
                      ? 'bg-emerald-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span>Brand New</span>
                </button>
                <button
                  id="filter-type-used"
                  onClick={() => {
                    setDeviceTypeFilter('used');
                    if (statusFilter === 'sold') setStatusFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    deviceTypeFilter === 'used' && statusFilter !== 'sold'
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Used / Pre-Owned</span>
                </button>
                <button
                  id="filter-type-sold"
                  onClick={() => {
                    setStatusFilter(statusFilter === 'sold' ? 'all' : 'sold');
                    setDeviceTypeFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'sold'
                      ? 'bg-rose-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ReceiptText className="w-3.5 h-3.5 text-rose-300" />
                  <span>Sold History ({stats.soldCount})</span>
                </button>
              </div>
            )}

            {/* View Mode Toggle */}
            <div className="bg-[#171B26] p-1 rounded-lg flex items-center border border-slate-700/60">
              <button
                onClick={() => setViewMode('table')}
                title="Table View"
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  viewMode === 'table' ? 'bg-[#222736] text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                title="Cards Grid View"
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  viewMode === 'grid' ? 'bg-[#222736] text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* Dropdown Filters Sub-row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80 text-xs">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-[#171B26] border border-slate-700/70 rounded-md px-2.5 py-1 text-slate-200 font-medium focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="in_stock">In Stock Only</option>
              <option value="sold">Sold History</option>
              <option value="under_repair">In Repair</option>
            </select>
          </div>

          {/* Brand Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Brand:</span>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="bg-[#171B26] border border-slate-700/70 rounded-md px-2.5 py-1 text-slate-200 font-medium focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="all">All Brands ({uniqueBrands.length})</option>
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* Storage Filter (Hidden in Purchase Items Register) */}
          {viewCategory !== 'purchases' && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium">Storage:</span>
              <select
                value={storageFilter}
                onChange={(e) => setStorageFilter(e.target.value)}
                className="bg-[#171B26] border border-slate-700/70 rounded-md px-2.5 py-1 text-slate-200 font-medium focus:ring-1 focus:ring-blue-500 outline-none"
              >
                <option value="all">All Storages</option>
                {uniqueStorages.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}

          {/* Sort By & Export */}
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => exportInventoryToSheets('xlsx')}
              className="px-2.5 py-1 bg-[#1A1F2C] hover:bg-[#23293B] text-emerald-400 hover:text-emerald-300 rounded-md border border-emerald-800/40 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Export filtered inventory to Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Stock Sheet</span>
            </button>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[#171B26] border border-slate-700/70 rounded-md px-2.5 py-1 text-slate-200 font-medium focus:ring-1 focus:ring-blue-500 outline-none"
              >
                <option value="date_desc">Latest Added</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="brand_asc">Brand (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

      </div>

      {/* Main Results View */}
      {filteredItems.length === 0 ? (
        <div className="bg-[#12151E] p-12 text-center rounded-xl border border-slate-800/90 shadow-sm space-y-3">
          <Smartphone className="w-12 h-12 mx-auto text-slate-600" />
          <h3 className="font-bold text-base text-white">No mobile phones match your filter</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try resetting your search query or filters, or add a new mobile phone into inventory.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer shadow-md shadow-blue-900/30"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Add Mobile Phone</span>
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* ======================== TABULAR VIEW ======================== */
        <div className="bg-[#12151E] rounded-xl border border-slate-800/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                {viewCategory === 'purchases' ? (
                  <tr className="bg-[#0B0D14] text-slate-300 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-800">
                    <th className="py-3 px-3.5">Purchased Device</th>
                    <th className="py-3 px-3">IMEI Numbers</th>
                    <th className="py-3 px-3">Purchased From (Intake Seller / Supplier)</th>
                    <th className="py-3 px-3">Purchase Date</th>
                    <th className="py-3 px-3 text-right">Agreed Purchase Cost</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right">Purchase Actions</th>
                  </tr>
                ) : (
                  <tr className="bg-[#0B0D14] text-slate-300 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-800">
                    <th className="py-3 px-3.5">Device Specs</th>
                    <th className="py-3 px-3">Primary IMEI 1</th>
                    <th className="py-3 px-3">Purchased From (Intake / Supplier)</th>
                    <th className="py-3 px-3 text-right">Target Price</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredItems.map((item) => {
                  const sale = getSaleForItem(item);
                  const isSold = item.status === 'sold' || !!item.saleRecord || !!sale;

                  if (viewCategory === 'purchases') {
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-[#171B26]/80 transition-colors ${
                          isSold ? 'bg-[#0E1017]/80 border-l-2 border-l-indigo-600' : 'bg-[#12151E]'
                        }`}
                      >
                        {/* Device Title & Brand */}
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-lg shrink-0 ${
                              item.deviceType === 'new'
                                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                                : 'bg-indigo-950/60 text-indigo-400 border border-indigo-800/40'
                            }`}>
                              <Smartphone className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-white hover:text-blue-400 cursor-pointer" onClick={() => setSelectedDeviceForModal(item)}>
                                  {item.brand} {item.model}
                                </span>
                                <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                                  item.deviceType === 'new' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50' : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50'
                                }`}>
                                  {item.deviceType === 'new' ? 'NEW' : 'USED'}
                                </span>
                              </div>
                              {item.conditionGrade && (
                                <div className="text-[11px] text-slate-400 font-medium">
                                  <span>{item.conditionGrade}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* IMEI Numbers */}
                        <td className="py-3 px-3 font-mono font-semibold text-slate-200">
                          <div className="flex items-center gap-1">
                            <span className="bg-[#171B26] px-2 py-1 rounded border border-slate-700/60 select-all block max-w-[140px] truncate text-cyan-300 text-xs">
                              {item.imei1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyImei(item.imei1)}
                              className="text-slate-500 hover:text-cyan-300 p-1 cursor-pointer"
                              title="Copy IMEI 1"
                            >
                              {copiedImei === item.imei1 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                          {item.imei2 && (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              SIM 2: {item.imei2}
                            </div>
                          )}
                        </td>

                        {/* Purchased From (Intake Seller / Supplier) - NEVER modified by sale! */}
                        <td className="py-3 px-3">
                          <div className="flex flex-col space-y-0.5">
                            <div className="font-bold text-white text-xs truncate max-w-[190px]" title={item.supplierOrSeller?.name}>
                              {item.supplierOrSeller?.name || 'Walk-in Seller'}
                              {item.supplierOrSeller?.fatherName && (
                                <span className="text-[10px] text-slate-400 font-normal ml-1">
                                  (S/O {item.supplierOrSeller.fatherName})
                                </span>
                              )}
                            </div>
                            {item.supplierOrSeller?.phone && (
                              <div className="text-[10px] text-slate-400 font-mono">
                                📞 {item.supplierOrSeller.phone}
                              </div>
                            )}
                            {item.supplierOrSeller?.cnicOrGovId && (
                              <div className="text-[9px] text-cyan-300 font-mono">
                                ID: {item.supplierOrSeller.cnicOrGovId}
                              </div>
                            )}
                            {item.supplierOrSeller?.address && (
                              <div className="text-[9px] text-slate-500 truncate max-w-[170px]" title={item.supplierOrSeller.address}>
                                📍 {item.supplierOrSeller.address}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Purchase Date */}
                        <td className="py-3 px-3">
                          <div className="flex flex-col text-xs">
                            <span className="font-semibold text-slate-200">
                              {new Date(item.purchaseDate || item.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(item.purchaseDate || item.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </td>

                        {/* Agreed Purchase Cost */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex flex-col items-end">
                            <span className="font-mono font-black text-white text-sm">
                              {formatCurrency(item.purchaseCost)}
                            </span>
                            <span className="text-[10px] text-emerald-400 font-semibold font-mono">
                              Target: {formatCurrency(item.sellingPriceTarget)}
                            </span>
                          </div>
                        </td>

                        {/* Status (Unobtrusive) */}
                        <td className="py-3 px-3 text-center">
                          {isSold ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-700/60">
                                ✓ Sold (Preserved)
                              </span>
                              {sale && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvoiceForModal(sale)}
                                  className="text-[9px] text-indigo-400 hover:underline mt-0.5 font-mono cursor-pointer"
                                  title="View sale invoice"
                                >
                                  Inv: {sale.invoiceNumber}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-700/50">
                              ● In Stock
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedPurchaseForVoucher(item)}
                              className="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/60 rounded-md transition-colors cursor-pointer"
                              title="Print / View Official Purchase Voucher"
                            >
                              <FileCheck2 className="w-4 h-4" />
                            </button>
                            {item.policeProtection && (
                              <button
                                type="button"
                                onClick={() => setSelectedPoliceCertDevice(item)}
                                className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/60 rounded-md transition-colors cursor-pointer"
                                title="Print Police Protection Certificate"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedDeviceForModal(item)}
                              className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-[#1B202E] rounded-md transition-colors cursor-pointer"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeviceToEdit(item);
                                setIsAddModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-[#1B202E] rounded-md transition-colors cursor-pointer"
                              title="Edit Purchase Entry"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {!isSold && item.status === 'in_stock' && (
                              <button
                                onClick={() => handleSellDirect(item)}
                                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-bold transition-all shadow-xs cursor-pointer"
                                title="Sell Device via POS"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>Sell</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // Standard Inventory Row
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-[#171B26]/80 transition-colors ${
                        isSold ? 'bg-[#0E1017]/60 opacity-70' : 'bg-[#12151E]'
                      }`}
                    >
                      {/* Device Title & Brand */}
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-2 rounded-lg shrink-0 ${
                            item.deviceType === 'new'
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                              : 'bg-indigo-950/60 text-indigo-400 border border-indigo-800/40'
                          }`}>
                            <Smartphone className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white hover:text-blue-400 cursor-pointer" onClick={() => setSelectedDeviceForModal(item)}>
                                {item.brand} {item.model}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                                item.deviceType === 'new' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50' : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50'
                              }`}>
                                {item.deviceType === 'new' ? 'NEW' : 'USED'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-medium">
                              {item.ram && <span>{item.ram} <span className="mx-1 text-slate-600">•</span></span>}
                              <span className="text-slate-300">{item.color}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Primary IMEI */}
                      <td className="py-3 px-3 font-mono font-semibold text-slate-200 tracking-wider">
                        <div className="flex items-center gap-1">
                          <span className="bg-[#171B26] px-2 py-1 rounded border border-slate-700/60 select-all block max-w-[140px] truncate text-cyan-300">
                            {item.imei1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyImei(item.imei1)}
                            className="text-slate-500 hover:text-cyan-300 p-1 cursor-pointer"
                            title="Copy IMEI 1"
                          >
                            {copiedImei === item.imei1 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </td>

                      {/* Purchased From (Intake/Supplier) - NEVER replaced by sale! */}
                      <td className="py-3 px-3">
                        <div className="flex flex-col space-y-0.5">
                          <div className="font-bold text-slate-100 text-xs truncate max-w-[170px]" title={item.supplierOrSeller?.name}>
                            {item.supplierOrSeller?.name || 'Walk-in / Supplier'}
                            {item.supplierOrSeller?.fatherName && (
                              <span className="text-[10px] text-slate-400 font-normal ml-1">
                                (S/O {item.supplierOrSeller.fatherName})
                              </span>
                            )}
                          </div>
                          {item.supplierOrSeller?.phone && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              {item.supplierOrSeller.phone}
                            </span>
                          )}
                          {item.supplierOrSeller?.cnicOrGovId && (
                            <span className="text-[9px] text-cyan-300 font-mono">
                              CNIC: {item.supplierOrSeller.cnicOrGovId}
                            </span>
                          )}
                          {isSold && sale && (
                            <div className="text-[9px] text-indigo-400 font-medium pt-0.5 border-t border-slate-800 flex items-center gap-1">
                              <span>Sold to: {sale.customer?.name || 'Customer'}</span>
                              <button
                                type="button"
                                onClick={() => setSelectedInvoiceForModal(sale)}
                                className="underline hover:text-indigo-300 cursor-pointer ml-auto font-mono"
                              >
                                Inv: {sale.invoiceNumber}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Target Retail Price */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-mono font-bold text-emerald-400 text-xs">
                          {formatCurrency(item.sellingPriceTarget)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          Cost: {formatCurrency(item.purchaseCost)}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'in_stock' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/50' :
                          item.status === 'sold' ? 'bg-indigo-950 text-indigo-300 border border-indigo-700/60' :
                          'bg-amber-950/80 text-amber-300 border border-amber-700/50'
                        }`}>
                          {item.status === 'in_stock' ? 'In Stock' : item.status === 'sold' ? 'Sold' : item.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Purchase Voucher Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedPurchaseForVoucher(item)}
                            className="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/60 rounded-md transition-colors cursor-pointer"
                            title="Print / View Purchase Voucher"
                          >
                            <FileCheck2 className="w-4 h-4" />
                          </button>
                          {isSold && (sale || item.saleRecord) && (
                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceForModal(sale || item.saleRecord!)}
                              className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/60 rounded-md transition-colors cursor-pointer"
                              title="View Sale Invoice Bill"
                            >
                              <ReceiptText className="w-4 h-4" />
                            </button>
                          )}
                          {item.policeProtection && (
                            <button
                              type="button"
                              onClick={() => setSelectedPoliceCertDevice(item)}
                              className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/60 rounded-md transition-colors cursor-pointer"
                              title="Print Police Protection Certificate"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedDeviceForModal(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-[#1B202E] rounded-md transition-colors cursor-pointer"
                            title="View Specifications & Diagnostic Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeviceToEdit(item);
                              setIsAddModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-[#1B202E] rounded-md transition-colors cursor-pointer"
                            title="Edit saved device entry"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {item.status === 'in_stock' && (
                            <button
                              onClick={() => handleSellDirect(item)}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>Sell</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ======================== GRID CARDS VIEW ======================== */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isSold = item.status === 'sold';
            return (
              <div
                key={item.id}
                className={`bg-[#12151E] rounded-xl border p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 ${
                  isSold ? 'border-slate-800/80 opacity-70' : 'border-slate-800/90 hover:border-blue-500/40 hover:bg-[#141824]'
                }`}
              >
                <div>
                  {/* Card Header: Type Badge & Status */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      item.deviceType === 'new' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50' : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50'
                    }`}>
                      {item.deviceType === 'new' ? 'Brand New' : 'Used Phone'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.status === 'in_stock' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/40' :
                      item.status === 'sold' ? 'bg-slate-800 text-slate-400 border border-slate-700' : 'bg-amber-950/80 text-amber-300 border border-amber-700/40'
                    }`}>
                      {item.status === 'in_stock' ? '● In Stock' : item.status === 'sold' ? '✓ Sold' : item.status}
                    </span>
                  </div>

                  {/* Device Title */}
                  <h4 
                    onClick={() => setSelectedDeviceForModal(item)}
                    className="font-bold text-sm text-white hover:text-blue-400 cursor-pointer transition-colors"
                  >
                    {item.brand} {item.model}
                  </h4>
                  
                  {viewCategory === 'purchases' ? (
                    item.conditionGrade && (
                      <div className="text-xs text-slate-400 font-medium mt-0.5">
                        {item.conditionGrade}
                      </div>
                    )
                  ) : (
                    <div className="text-xs text-slate-400 font-medium mt-0.5">
                      {item.ram ? `${item.ram} • ` : ''}{item.color}
                    </div>
                  )}

                  {/* IMEI pill */}
                  <div className="mt-2.5 bg-[#171B26] p-2 rounded-lg border border-slate-700/60 font-mono text-[11px] text-slate-300 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 font-sans">IMEI 1:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold select-all tracking-wider text-cyan-300">{item.imei1}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyImei(item.imei1)}
                        className="text-slate-500 hover:text-cyan-300 p-0.5 cursor-pointer"
                        title="Copy IMEI 1"
                      >
                        {copiedImei === item.imei1 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  {/* Purchase & Provenance Details Box (NEVER replaced by sale) */}
                  <div className="mt-2 bg-[#171B26] p-2.5 rounded-lg border border-slate-700/60 text-xs space-y-1.5">
                    {/* Agreed Purchase Cost & Resale Target */}
                    <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Purchase Cost</span>
                        <span className="font-bold text-white font-mono text-sm">{formatCurrency(item.purchaseCost)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Target Price</span>
                        <span className="font-bold text-emerald-400 font-mono text-xs">{formatCurrency(item.sellingPriceTarget)}</span>
                      </div>
                    </div>

                    {/* Purchased From (Intake Seller / Supplier) */}
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Purchased From:</span>
                      <div className="font-bold text-slate-100 truncate">
                        {item.supplierOrSeller?.name || 'Walk-in Seller / Supplier'}
                        {item.supplierOrSeller?.fatherName && (
                          <span className="text-slate-400 font-normal text-[10px] ml-1">
                            (S/O {item.supplierOrSeller.fatherName})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                        <span>{item.supplierOrSeller?.phone || 'No phone'}</span>
                        {item.supplierOrSeller?.cnicOrGovId && (
                          <span className="text-cyan-300">ID: {item.supplierOrSeller.cnicOrGovId}</span>
                        )}
                      </div>
                    </div>

                    {/* If Sold: Unobtrusive resale record */}
                    {(() => {
                      const sale = getSaleForItem(item);
                      if (item.status === 'sold' || sale) {
                        return (
                          <div className="pt-1.5 border-t border-slate-800 text-[10px] space-y-0.5">
                            <div className="flex items-center justify-between">
                              <span className="text-indigo-400 font-bold uppercase">Sold To:</span>
                              <span className="font-bold text-emerald-400 font-mono">{sale ? formatCurrency(sale.finalAmount) : 'Sold'}</span>
                            </div>
                            <div className="text-slate-300 font-medium truncate">
                              {sale?.customer?.name || 'Customer'}
                              {sale?.customer?.phone && <span className="text-slate-500 font-mono ml-1">({sale.customer.phone})</span>}
                            </div>
                            {sale && (
                              <div className="flex items-center justify-between text-slate-500 font-mono pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvoiceForModal(sale)}
                                  className="text-indigo-400 hover:underline cursor-pointer"
                                >
                                  Inv: {sale.invoiceNumber}
                                </button>
                                <span>{new Date(sale.saleDate).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="pt-2.5 border-t border-slate-800 flex items-center justify-end gap-1.5">
                  {/* Purchase Voucher Button */}
                  <button
                    type="button"
                    onClick={() => setSelectedPurchaseForVoucher(item)}
                    className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900 border border-indigo-700/50 transition-colors cursor-pointer mr-auto"
                    title="Print / View Purchase Voucher"
                  >
                    <FileCheck2 className="w-4 h-4" />
                  </button>

                  {(() => {
                    const sale = getSaleForItem(item);
                    if (item.status === 'sold' || sale) {
                      return (
                        <button
                          type="button"
                          onClick={() => sale && setSelectedInvoiceForModal(sale)}
                          className="px-2 py-1 rounded-lg text-xs font-bold text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-700/50 flex items-center gap-1 transition-colors cursor-pointer"
                          title="View Sale Bill"
                        >
                          <ReceiptText className="w-3.5 h-3.5" />
                          <span>Bill</span>
                        </button>
                      );
                    }
                    return null;
                  })()}
                  {item.policeProtection && (
                    <button
                      type="button"
                      onClick={() => setSelectedPoliceCertDevice(item)}
                      className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-700/50 transition-colors cursor-pointer"
                      title="Print Police Protection Certificate"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedDeviceForModal(item)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-[#171B26] hover:bg-[#1E2333] border border-slate-700/60 transition-colors cursor-pointer"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeviceToEdit(item);
                      setIsAddModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 bg-[#171B26] hover:bg-[#1E2333] border border-slate-700/60 transition-colors cursor-pointer"
                    title="Edit saved device entry"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {item.status === 'in_stock' && (
                    <button
                      onClick={() => handleSellDirect(item)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Sell</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        title="Scan IMEI Barcode to Filter Inventory"
        subtitle="Point camera at phone box or device screen (*#06#) to find matching stock immediately."
        onScanSuccess={(scannedCode) => {
          setSearchField('imei');
          setSearchQuery(scannedCode);
        }}
      />

    </div>
  );
};
