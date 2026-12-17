/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { startActivityLogger, stopActivityLogger } from './utils/activityLogger';
import { 
  LayoutDashboard, 
  Users, 
  Settings, 
  Plus, 
  Search,
  Activity,
  Stethoscope,
  Wallet,
  FileText,
  Menu,
  X,
  Loader2,
  LogOut,
  Building2,
  ExternalLink,
  Clock
} from 'lucide-react';
import { getHealthDataRetentionInfo } from './utils/retention';
import { ReferralList } from './components/ReferralList';
import { StatsCards } from './components/StatsCards';
import { EndOfDayReportModal } from './components/EndOfDayReportModal';
import { ReferralPrintTemplate } from './components/ReferralPrintTemplate';
import { Auth } from './components/Auth';
import { BulkImportModal } from './components/BulkImportModal';
import { MobileReferralPreviewModal } from './components/MobileReferralPreviewModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { Referral, Status, Company, ExamDefinition, SafeTransaction, MedicalInstitution, AppSettings, turkishIncludes } from './types';
import { 
  useServerData,
  saveReferralToDb, deleteReferralFromDb,
  saveCompanyToDb, deleteCompanyFromDb,
  saveExamToDb, deleteExamFromDb,
  saveInstitutionToDb, deleteInstitutionFromDb,
  saveTransactionToDb, deleteTransactionFromDb,
  saveSettingsToDb,
  setApiToken, getApiToken
} from './services/useServerData';

// --- LAZY LOADING ---
const NewReferralView = lazy(() => import('./components/NewReferralModal').then(module => ({ default: module.NewReferralView })));
const FinanceView = lazy(() => import('./components/FinanceView').then(module => ({ default: module.FinanceView })));
const SettingsView = lazy(() => import('./components/SettingsView').then(module => ({ default: module.SettingsView })));

const PageLoader = () => (
  <div className="flex flex-col items-center justify-center h-full text-slate-500">
    <Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-500" />
    <span className="text-xs font-medium">Yükleniyor...</span>
  </div>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'referrals' | 'finance' | 'settings' | 'create_referral'>('dashboard');
    const [isSidebarVisible, setIsSidebarVisible] = useState(false);
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setIsSidebarVisible(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Admin Verified State
    const [isAdminVerified, setIsAdminVerified] = useState<boolean>(() => {
      return sessionStorage.getItem('admin_verified') === 'true';
    });
    const [pendingAdminTab, setPendingAdminTab] = useState<'dashboard' | 'referrals' | 'finance' | 'settings' | 'create_referral' | null>(null);

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const token = sessionStorage.getItem('api_token');
    if (token) {
      setApiToken(token);
      return true;
    }
    return false;
  });

  // Saliseli Global Tıklama & Tuş Loglayıcı (sadece giriş yapıldığında aktif)
  const activeTabRef = useRef<string>(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    if (isAuthenticated) {
      startActivityLogger(() => activeTabRef.current || 'dashboard');
    } else {
      stopActivityLogger();
    }
    return () => {
      stopActivityLogger();
    };
  }, [isAuthenticated]);

  // Data States from Server
  const { referrals, companies, exams, institutions, transactions, appSettings, loading, reloadData } = useServerData(isAuthenticated);
  
  const [editingReferral, setEditingReferral] = useState<Referral | null>(null);
  const [printingReferral, setPrintingReferral] = useState<Referral | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  // Secret keyboard shortcut to open bulk import: Ctrl+Shift+B, Alt+Shift+B, or Ctrl+Alt+B
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'b') ||
        (e.altKey && e.shiftKey && e.key.toLowerCase() === 'b')
      ) {
        e.preventDefault();
        setIsBulkModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (printingReferral && !isMobile) {
      const timer = setTimeout(() => {
        window.print();
        setTimeout(() => setPrintingReferral(null), 100);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [printingReferral, isMobile]);

  const filteredReferrals = useMemo(() => {
    return referrals
      .filter(r => 
        turkishIncludes(r?.employee?.fullName, searchTerm) ||
        turkishIncludes(r?.employee?.company, searchTerm) ||
        turkishIncludes(r?.employee?.tcNo, searchTerm) ||
        (r?.isExternalRecord && turkishIncludes('Dışarıdan Tetkik', searchTerm))
      )
      .sort((a, b) => new Date(b?.referralDate || 0).getTime() - new Date(a?.referralDate || 0).getTime());
  }, [referrals, searchTerm]);

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const realReferrals = referrals.filter(r => !r.isExternalRecord);
    const totalCash = transactions
      .filter(t => t.type === 'INCOME' && (t.paymentMethod === 'CASH' || !t.paymentMethod))
      .reduce((acc, curr) => acc + curr.amount, 0);
      
    const totalPos = transactions
      .filter(t => t.type === 'INCOME' && t.paymentMethod === 'POS')
      .reduce((acc, curr) => acc + curr.amount, 0);

    return {
      total: realReferrals.length,
      today: realReferrals.filter(r => r.referralDate.startsWith(todayStr)).length,
      totalCash,
      totalPos
    };
  }, [referrals, transactions]);

  // Auth lock screen
  if (!isAuthenticated) {
    return <Auth onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  if (loading) {
    return (
      <div className="flex h-screen bg-slate-950 items-center justify-center">
        <PageLoader />
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      setApiToken('');
      sessionStorage.removeItem('api_token');
      setIsAuthenticated(false);
    } catch(err) {
      console.error(err);
    }
  };

  // Handlers
  const handleSaveReferral = async (referral: Referral, shouldPrint: boolean = false) => {
    try {
      await saveReferralToDb(referral);

    if (referral.targetInstitutionId) {
      const inst = institutions.find(i => i.id === referral.targetInstitutionId);
      
      let shouldSendWhatsapp = true;
      if (editingReferral) {
         if (editingReferral.employee?.phone === referral.employee?.phone && 
             editingReferral.targetInstitutionId === referral.targetInstitutionId) {
             shouldSendWhatsapp = false;
         }
      }
      
      if (!referral.isExternalRecord && inst && inst.sendWhatsapp && referral.employee?.phone && !referral.skipNotifications && shouldSendWhatsapp) {
         let msg = inst.whatsappTemplate || 'Sayın {hasta_adi}, {kurum_adi} kurumuna sevkiniz oluşturulmuştur. Konum: {konum_linki}';
         
         const birthDateStr = (referral.employee.birthDate || '').trim();
         let dogumTarihi = '';
         let dogumTarihiBitisik = '';
         if (birthDateStr) {
            if (birthDateStr.includes('-')) {
              const parts = birthDateStr.split('-');
              if (parts.length === 3) {
                dogumTarihi = `${parts[2]}.${parts[1]}.${parts[0]}`;
                dogumTarihiBitisik = `${parts[2]}${parts[1]}${parts[0]}`;
              }
            } else if (birthDateStr.includes('.')) {
              const parts = birthDateStr.split('.');
              if (parts.length === 3) {
                dogumTarihi = birthDateStr;
                dogumTarihiBitisik = parts.join('');
              }
            }
         }
         
         msg = msg.replace(/\{hasta_adi\}/g, referral.employee.fullName)
                  .replace(/\{tc_kimlik\}/g, referral.employee.tcNo || '')
                  .replace(/\{dogum_tarihi\}/g, dogumTarihi)
                  .replace(/\{dogum_tarihi_bitisik\}/g, dogumTarihiBitisik)
                  .replace(/\{kurum_adi\}/g, inst.name)
                  .replace(/\{konum_linki\}/g, inst.locationUrl || '');
         
         let phoneFormatted = referral.employee.phone.replace(/\D/g, '');
         if (phoneFormatted.startsWith('0')) {
             phoneFormatted = '90' + phoneFormatted.substring(1);
         } else if (!phoneFormatted.startsWith('90') && phoneFormatted.length === 10) {
             phoneFormatted = '90' + phoneFormatted;
         }

         const baseUrl = import.meta.env.BASE_URL || '/';
         const token = sessionStorage.getItem('api_token') || '';
         fetch(`${baseUrl}api/whatsapp/send`, {
             method: 'POST',
             headers: {
                 'Content-Type': 'application/json',
                 'Authorization': `Bearer ${token}`
             },
             body: JSON.stringify({ phone: phoneFormatted, message: msg })
         }).catch(err => console.error('WhatsApp send error', err));
      }
    }

    if (editingReferral) {
        // Find existing transaction and update/replace it if payment is involved
        const txToDelete = (transactions || []).filter(t => t.referralId === referral.id);
        for (const t of txToDelete) {
           await deleteTransactionFromDb(t.id);
        }
    } 

    if (!referral.isExternalRecord && (referral.paymentMethod === 'CASH' || referral.paymentMethod === 'POS') && referral.totalPrice && referral.totalPrice > 0) {
        const typeLabel = referral.paymentMethod === 'CASH' ? 'Nakit' : 'Pos';
        const newTransaction: SafeTransaction = {
            id: Math.random().toString(36).substr(2, 9),
            type: 'INCOME',
            amount: referral.totalPrice,
            description: `Sevk Geliri (${typeLabel}): ${referral.employee.fullName} (${referral.employee.company})`,
            date: referral.referralDate,
            paymentMethod: referral.paymentMethod,
            referralId: referral.id
        };
        await saveTransactionToDb(newTransaction);

        const shouldTriggerOdealPos =
            referral.paymentMethod === 'POS' &&
            appSettings.odealEnabled !== false &&
            Boolean(appSettings.odealMerchantKey) &&
            !referral.skipNotifications &&
            (!editingReferral || editingReferral.paymentMethod !== 'POS' || editingReferral.totalPrice !== referral.totalPrice);

        if (shouldTriggerOdealPos) {
            try {
                const baseUrl = import.meta.env.BASE_URL || '/';
                const token = sessionStorage.getItem('api_token') || '';
                const res = await fetch(`${baseUrl}api/odeal/basket`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        amount: referral.totalPrice,
                        referralId: referral.id,
                        deviceKey: appSettings.odealDeviceKey || 'POS-01'
                    })
                });
                const data = await res.json();
                if (data.success) {
                    alert('Ödeal POS cihazı uyandırıldı! Lütfen cihaz üzerinden ödemeyi tamamlayın.');
                } else {
                    alert('Ödeal Başlatılamadı: ' + (data.error || 'Bilinmeyen hata'));
                }
            } catch (err) {
                alert('Ödeal sunucusuna bağlanılamadı.');
            }
        }
    }


    
      if (shouldPrint && !referral.isExternalRecord) {
        setPrintingReferral(referral);
      }
      await reloadData();
    } catch (err) {
      console.error('Sevk kayıt sonrası işlem hatası:', err);
    } finally {
      setEditingReferral(null);
      setActiveTab('dashboard');
    }
  };

  const handleEditReferral = (referral: Referral) => {
      setEditingReferral(referral);
      setActiveTab('create_referral');
  };

  const handleCloseReferralForm = () => {
      setEditingReferral(null);
      setActiveTab('referrals');
  };

  const handleUpdateStatus = async (id: string, newStatus: Status) => {
    const referral = referrals.find(r => r.id === id);
    if (referral) {
       await saveReferralToDb({ ...referral, status: newStatus });
       await reloadData();
    }
  };

  const handleDelete = async (id: string) => {
    if(window.confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
      await deleteReferralFromDb(id);
      const txs = transactions.filter(t => t.referralId === id);
      for(const t of txs) {
         await deleteTransactionFromDb(t.id);
      }
      await reloadData();
    }
  };

  const handlePrintReferral = (referral: Referral) => {
    setPrintingReferral(referral);
  };

  // Settings Handlers
  const handleAddCompany = async (c: Company) => { await saveCompanyToDb(c); await reloadData(); };
  const handleUpdateCompany = async (updated: Company) => { await saveCompanyToDb(updated); await reloadData(); };
  const handleDeleteCompany = async (id: string) => { await deleteCompanyFromDb(id); await reloadData(); };
  const handleBulkDeleteCompanies = async (ids: string[]) => {
      for(const id of ids) {
         await deleteCompanyFromDb(id);
      }
      await reloadData();
  };
  
  const handleAddExam = async (e: ExamDefinition) => { await saveExamToDb(e); await reloadData(); };
  const handleUpdateExam = async (updated: ExamDefinition) => {
    try {
      const oldExam = exams.find(ex => ex.id === updated.id);
      if (oldExam && oldExam.name !== updated.name) {
        const oldName = oldExam.name;
        const newName = updated.name;
        
        // Propagate to companies defaultExams list
        for (const comp of companies) {
          if (comp.defaultExams.includes(oldName)) {
            const updatedDefaultExams = comp.defaultExams.map(n => n === oldName ? newName : n);
            await saveCompanyToDb({ ...comp, defaultExams: updatedDefaultExams });
          }
        }
        
        // Propagate to referrals exams list
        for (const ref of referrals) {
          if (ref.exams && ref.exams.includes(oldName)) {
            const updatedExams = ref.exams.map(n => n === oldName ? newName : n);
            await saveReferralToDb({ ...ref, exams: updatedExams });
          }
        }
      }
      await saveExamToDb(updated);
      await reloadData();
    } catch (err) {
      console.error("Exam update and propagation error:", err);
    }
  };
  const handleDeleteExam = async (id: string) => { await deleteExamFromDb(id); await reloadData(); };

  const handleAddInstitution = async (i: MedicalInstitution) => { await saveInstitutionToDb(i); await reloadData(); };
  const handleUpdateInstitution = async (updated: MedicalInstitution) => { await saveInstitutionToDb(updated); await reloadData(); };
  const handleDeleteInstitution = async (id: string) => { await deleteInstitutionFromDb(id); await reloadData(); };

  const handleUpdateSettings = async (newSettings: AppSettings) => { await saveSettingsToDb(newSettings); await reloadData(); };

  // Finance Handlers
  const handleAddTransaction = async (t: SafeTransaction) => { await saveTransactionToDb(t); await reloadData(); };
  const handleResetSafe = async () => {
    if(window.confirm('DİKKAT! Tüm kasa geçmişini silmek üzeresiniz. Bakiye sıfırlanacaktır. Bu işlem geri alınamaz. Onaylıyor musunuz?')) {
       for(const tx of transactions) {
          await deleteTransactionFromDb(tx.id);
       }
       await reloadData();
    }
  };

    const handleNavClick = (tab: typeof activeTab) => {
        if (tab === 'finance' || tab === 'settings') {
            if (appSettings?.enableAdminOtp && !isAdminVerified) {
                setPendingAdminTab(tab);
                setIsMobileMenuOpen(false);
                return;
            }
        } else {
            // Başka bir sekmeye geçildiğinde yetkiyi iptal et
            setIsAdminVerified(false);
            sessionStorage.removeItem('admin_verified');
        }
        
        if (tab === 'create_referral') {
            setEditingReferral(null); 
        }
        setActiveTab(tab);
        setIsMobileMenuOpen(false);
    };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden print:h-auto print:overflow-visible print:block print:bg-white">
      
      <style type="text/css">
        {`
          @media print {
            @page {
              size: ${appSettings.printPageSize || 'A4'} portrait;
              margin: 10mm;
            }
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              text-rendering: optimizeLegibility !important;
              -webkit-font-smoothing: antialiased !important;
              -moz-osx-font-smoothing: grayscale !important;
            }
            img, svg {
              image-rendering: high-quality !important;
            }
            * {
              text-shadow: none !important;
              box-shadow: none !important;
            }
          }
        `}
      </style>

      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 text-white flex flex-col shadow-xl transition-transform duration-300 print:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} ${isSidebarVisible ? 'md:relative md:translate-x-0 md:flex' : 'md:hidden'}`}>
        <div className="p-6 flex items-center justify-between border-b border-slate-800">
          <div 
            className="flex items-center space-x-3 cursor-pointer select-none"
            onClick={() => {
              setLogoClickCount(prev => {
                const next = prev + 1;
                if (next >= 5) {
                  setIsBulkModalOpen(true);
                  return 0;
                }
                return next;
              });
            }}
            title="Sürüm bilgileri ve toplu giriş"
          >
            {appSettings.companyLogo ? (
               <img src={appSettings.companyLogo} alt="Logo" className="w-10 h-10 object-contain rounded bg-white p-0.5" />
            ) : (
               <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-900/20">
                  <Stethoscope className="w-6 h-6 text-white" />
               </div>
            )}
            <div>
                <h1 className="text-xl font-bold tracking-tight">OSGB Pro</h1>
                <p className="text-xs text-slate-400">Tetkik Takip</p>
            </div>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => handleNavClick('dashboard')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Genel Bakış</span>
          </button>
          
          <button 
            onClick={() => handleNavClick('referrals')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'referrals' || activeTab === 'create_referral' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Users className="w-5 h-5" />
            <span className="font-medium">Personel Takibi</span>
          </button>

          <button 
            onClick={() => handleNavClick('finance')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'finance' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Wallet className="w-5 h-5" />
            <span className="font-medium">Kasa & Finans</span>
          </button>

          <button 
            onClick={() => handleNavClick('settings')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'settings' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Settings className="w-5 h-5" />
            <span className="font-medium">Ayarlar</span>
          </button>

          <div className="pt-2 mt-2 border-t border-slate-800/80 space-y-1">
            <a 
              href="/sonuc" 
              target="_blank" 
              rel="noreferrer"
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-blue-400 transition-all text-xs"
              title="Sonuç Portalını yeni sekmede aç (OSGB ve Firma Girişi)"
            >
              <div className="flex items-center space-x-2.5">
                <Activity className="w-4 h-4 text-blue-500" />
                <span className="font-medium">Sonuç Portalı</span>
              </div>
              <ExternalLink className="w-3 h-3 opacity-50" />
            </a>
          </div>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
           <button 
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
           >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Güvenli Çıkış</span>
           </button>
        </div>
      </aside>

      <main className={`flex-1 flex flex-col h-full overflow-hidden relative bg-slate-950 ${printingReferral ? 'print:hidden' : ''}`}>
        {activeTab !== 'create_referral' && (
          <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 md:px-8 shadow-sm z-10 print:hidden shrink-0">
            <div className="flex items-center">
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="mr-4 md:hidden text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
                >
                    <Menu className="w-6 h-6" />
                </button>
                <h2 className="text-lg md:text-xl font-semibold text-white truncate">
                  {activeTab === 'dashboard' ? 'Kontrol Paneli' : 
                   activeTab === 'referrals' ? 'Tetkik & Sevk Listesi' : 
                   activeTab === 'finance' ? 'Kasa Yönetimi' : 'Ayarlar'}
                </h2>
            </div>

            <div className="flex items-center space-x-4">
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text"
                  placeholder="Personel, Firma, TC No..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64 transition-all placeholder-slate-500"
                />
              </div>
              <button 
                onClick={() => {
                    setEditingReferral(null);
                    setActiveTab('create_referral');
                }}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 md:px-4 md:py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-900/20 active:transform active:scale-95 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden md:inline">Yeni Sevk Oluştur</span>
                <span className="md:hidden">Yeni Sevk</span>
              </button>
            </div>
          </header>
        )}

        <div className={`flex-1 ${activeTab === 'create_referral' ? 'overflow-hidden p-0' : 'overflow-auto p-4 md:p-8 custom-scrollbar'} print:p-0 print:overflow-visible`}>
          <Suspense fallback={<PageLoader />}>
            {activeTab === 'dashboard' && (
              <div className="flex flex-col items-center justify-center h-full space-y-8 animate-fade-in pb-20">
                {appSettings.companyLogo ? (
                   <img 
                     src={appSettings.companyLogo} 
                     alt="Logo" 
                     className="w-64 h-64 object-contain opacity-90 drop-shadow-2xl rounded-2xl bg-white/5 p-4 cursor-pointer hover:scale-105 transition-transform" 
                     onClick={() => {
                       setLogoClickCount(prev => {
                         const next = prev + 1;
                         if (next >= 5) { setIsBulkModalOpen(true); return 0; }
                         return next;
                       });
                     }}
                   />
                ) : (
                   <div className="p-12 bg-blue-600/10 rounded-3xl border border-blue-500/20 shadow-2xl cursor-pointer" onClick={() => {
                       setLogoClickCount(prev => {
                         const next = prev + 1;
                         if (next >= 5) { setIsBulkModalOpen(true); return 0; }
                         return next;
                       });
                     }}>
                      <Stethoscope className="w-32 h-32 text-blue-500 opacity-80" />
                   </div>
                )}

                {(() => {
                  const activePdfRefs = referrals.filter(r => r.resultPdfPath && !r.pdfExpired);
                  const expiringSoon = activePdfRefs
                    .map(r => getHealthDataRetentionInfo(r.pdfUploadedAt || r.referralDate))
                    .filter((x): x is NonNullable<typeof x> => Boolean(x))
                    .sort((a, b) => a.remainingBusinessDays - b.remainingBusinessDays)[0];
                  return (
                    <div className="max-w-xl w-full bg-slate-900/80 border border-slate-800 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 shrink-0">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-200">
                            Sağlık Verisi Saklama Süresi: 30 İş Günü
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Sunucuya yüklenen sağlık PDF raporları 30 iş günü sonunda otomatik olarak silinir.
                            {activePdfRefs.length > 0 && ` (Aktif rapor: ${activePdfRefs.length})`}
                          </div>
                        </div>
                      </div>
                      {expiringSoon && (
                        <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 ${
                          expiringSoon.remainingBusinessDays <= 3
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            : expiringSoon.remainingBusinessDays <= 10
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        }`}>
                          En yakın silinme: {expiringSoon.remainingBusinessDays === 0 ? 'Son gün' : `${expiringSoon.remainingBusinessDays} iş günü`} ({expiringSoon.expiresAtDisplay})
                        </div>
                      )}
                    </div>
                  );
                })()}
                
              </div>
            )}

            {activeTab === 'referrals' && (
              <div className="h-full flex flex-col space-y-3">
                 <div className="px-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                   <div className="flex items-center gap-2 text-slate-300">
                     <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                     <span>Sunucuya yüklenen sağlık verileri <strong>30 iş günü</strong> sonrasında otomatik silinir.</span>
                   </div>
                   <span className="text-[11px] text-slate-400">Aktif sağlık PDF: <strong className="text-emerald-400">{referrals.filter(r => r.resultPdfPath && !r.pdfExpired).length}</strong></span>
                 </div>
                 <div className="flex-1 min-h-0">
                   <ReferralList 
                      referrals={filteredReferrals} 
                      institutions={institutions}
                      onUpdateStatus={handleUpdateStatus} 
                      onDelete={handleDelete}
                      onEdit={handleEditReferral}
                      onPrint={handlePrintReferral}
                    />
                 </div>
              </div>
            )}

            {activeTab === 'create_referral' && (
              <NewReferralView
                onClose={handleCloseReferralForm}
                onSubmit={handleSaveReferral}
                companies={companies}
                exams={exams}
                institutions={institutions}
                settings={appSettings}
                initialData={editingReferral}
                existingReferrals={referrals}
                onAddCompany={handleAddCompany}
              />
            )}

            {activeTab === 'finance' && (
              <div className="space-y-6">
                <div className="flex justify-end mb-4">
                  <button 
                    onClick={() => setIsReportModalOpen(true)}
                    className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-lg"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Gün Sonu Raporu Al (Z Raporu)</span>
                  </button>
                </div>
                <FinanceView 
                  transactions={transactions}
                  onAddTransaction={handleAddTransaction}
                  onResetSafe={handleResetSafe}
                />
              </div>
            )}

            {activeTab === 'settings' && (
              <SettingsView 
                  companies={companies}
                  onAddCompany={handleAddCompany}
                  onUpdateCompany={handleUpdateCompany}
                  onDeleteCompany={handleDeleteCompany}
                  onBulkDeleteCompanies={handleBulkDeleteCompanies}
                  exams={exams}
                  onAddExam={handleAddExam}
                  onUpdateExam={handleUpdateExam}
                  onDeleteExam={handleDeleteExam}
                  institutions={institutions}
                  onAddInstitution={handleAddInstitution}
                  onUpdateInstitution={handleUpdateInstitution}
                  onDeleteInstitution={handleDeleteInstitution}
                  settings={appSettings}
                  onUpdateSettings={handleUpdateSettings}
              />
            )}
          </Suspense>
        </div>
      </main>

      {isReportModalOpen && (
        <EndOfDayReportModal
          onClose={() => setIsReportModalOpen(false)}
          referrals={referrals}
          transactions={transactions}
          settings={appSettings}
          institutions={institutions}
          companies={companies}
          exams={exams}
        />
      )}

      {isBulkModalOpen && (
        <BulkImportModal
          isOpen={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          companies={companies}
          exams={exams}
          institutions={institutions}
          onImportCompleted={reloadData}
          saveReferralToDb={saveReferralToDb}
          saveTransactionToDb={saveTransactionToDb}
        />
      )}

      {printingReferral && (
        <ReferralPrintTemplate
          referral={printingReferral}
          institution={institutions.find(i => i.id === printingReferral.targetInstitutionId)}
          settings={appSettings}
        />
      )}

        {pendingAdminTab && (
          <AdminAuthModal 
             apiToken={getApiToken() || ''}
             onSuccess={() => {
                 setIsAdminVerified(true);
                 sessionStorage.setItem('admin_verified', 'true');
                 setActiveTab(pendingAdminTab);
                 setPendingAdminTab(null);
             }}
             onCancel={() => setPendingAdminTab(null)}
          />
        )}

        {printingReferral && isMobile && (
        <MobileReferralPreviewModal
          referral={printingReferral}
          institution={institutions.find(i => i.id === printingReferral.targetInstitutionId)}
          settings={appSettings}
          onClose={() => setPrintingReferral(null)}
        />
      )}
    </div>
  );
};

export default App;
