/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Company, CompanySubUnit, ExamDefinition, HazardClass, MedicalInstitution, AppSettings, turkishIncludes } from '../types';
import { Trash2, Plus, Building2, Save, Check, Receipt, Upload, FileDown, MapPin, Sliders, CheckSquare, Square, Image as ImageIcon, Edit2, XCircle, Database, Download, RefreshCw, AlertTriangle, CreditCard, Banknote, Search, Cloud, Globe, Lock, ShieldCheck, Activity, Link, Eye, Copy, Send, Bell, FileSpreadsheet, Clock, MessageSquare, Smartphone, Key, ExternalLink, Stethoscope } from 'lucide-react';
import * as XLSX from 'xlsx';
import { AuditLogsPanel } from './AuditLogsPanel';
import { PersonnelManagementPanel } from './PersonnelManagementPanel';
import { Users } from 'lucide-react';

interface SettingsViewProps {
  companies: Company[];
  onAddCompany: (c: Company) => void;
  onUpdateCompany: (c: Company) => void;
  onDeleteCompany: (id: string) => void;
  onBulkDeleteCompanies: (ids: string[]) => void;
  exams: ExamDefinition[];
  onAddExam: (e: ExamDefinition) => void;
  onUpdateExam: (e: ExamDefinition) => void;
  onDeleteExam: (id: string) => void;
  institutions: MedicalInstitution[];
  onAddInstitution: (i: MedicalInstitution) => void;
  onUpdateInstitution: (i: MedicalInstitution) => void;
  onDeleteInstitution: (id: string) => void;
  settings: AppSettings;
  onUpdateSettings: (s: AppSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  companies,
  onAddCompany,
  onUpdateCompany,
  onDeleteCompany,
  onBulkDeleteCompanies,
  exams,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
  institutions,
  onAddInstitution,
  onUpdateInstitution,
  onDeleteInstitution,
  settings,
  onUpdateSettings
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'companies' | 'personnel' | 'company_passwords' | 'whatsapp' | 'exams' | 'institutions' | 'backup' | 'update' | 'odeal' | 'logs'>('general');

  const masterSpecialists = React.useMemo(() => {
    if (Array.isArray(settings.specialists) && settings.specialists.length > 0) {
      return [...settings.specialists].sort((a, b) => a.localeCompare(b, 'tr'));
    }
    const invalid = new Set(['-', '.', 'belirlenmedi', 'ek2 firmaya teslim', 'dr', 'al.,', 'yok']);
    const seen = new Map<string, string>();
    companies.forEach(c => {
      const v = String(c.assignedSpecialist || '').replace(/\s+/g, ' ').trim();
      const k = v.toLocaleLowerCase('tr-TR');
      if (v.length >= 3 && !invalid.has(k) && !seen.has(k)) seen.set(k, v);
    });
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [settings.specialists, companies]);

  const masterDoctors = React.useMemo(() => {
    if (Array.isArray(settings.doctors) && settings.doctors.length > 0) {
      return [...settings.doctors].sort((a, b) => a.localeCompare(b, 'tr'));
    }
    const invalid = new Set(['-', '.', 'belirlenmedi', 'ek2 firmaya teslim', 'dr', 'al.,', 'yok']);
    const seen = new Map<string, string>();
    companies.forEach(c => {
      const v = String(c.assignedDoctor || '').replace(/\s+/g, ' ').trim();
      const k = v.toLocaleLowerCase('tr-TR');
      if (v.length >= 3 && !invalid.has(k) && !seen.has(k)) seen.set(k, v);
    });
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [settings.doctors, companies]);

  // Quick Company Password Management State
  const [pwdSearchQuery, setPwdSearchQuery] = useState('');
  const [pwdFilter, setPwdFilter] = useState<'all' | 'has_pwd' | 'no_pwd'>('all');
  const [draftPasswords, setDraftPasswords] = useState<Record<string, string>>({});
  const [savedCompanyId, setSavedCompanyId] = useState<string | null>(null);
  const [copiedCompanyId, setCopiedCompanyId] = useState<string | null>(null);

  const generateSmartPassword = (companyName: string) => {
    const trMap: Record<string, string> = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U' };
    const clean = (companyName || '')
      .split('')
      .map(ch => trMap[ch] || ch)
      .join('')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase();
    const prefix = clean.slice(0, 3) || 'FRM';
    const digits = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${digits}`;
  };

  const handleQuickSavePassword = (company: Company, newPwd: string) => {
    const trimmed = newPwd.trim();
    onUpdateCompany({ ...company, portalPassword: trimmed || undefined });
    setDraftPasswords(prev => {
      const next = { ...prev };
      delete next[company.id];
      return next;
    });
    setSavedCompanyId(company.id);
    setTimeout(() => {
      setSavedCompanyId(prev => (prev === company.id ? null : prev));
    }, 2000);
  };

  const handleCopyCompanyLoginInfo = (company: Company, pwd?: string) => {
    const actualPwd = pwd ?? company.portalPassword;
    if (!actualPwd) return;
    const portalUrl = `${window.location.origin}/sonuc`;
    const text = `🏢 *${company.name}* - Tetkik Sonuç Portalı\n🔗 Giriş Adresi: ${portalUrl}\n🔑 Giriş Şifreniz: ${actualPwd}\n\n(Şifreniz ile giriş yaptıktan sonra TC Kimlik No ile personel sonuçlarını görüntüleyebilir ve indirebilirsiniz.)`;
    navigator.clipboard.writeText(text);
    setCopiedCompanyId(company.id);
    setTimeout(() => {
      setCopiedCompanyId(prev => (prev === company.id ? null : prev));
    }, 2000);
  };

  // Software update state
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'updating' | 'success' | 'error'>('idle');
  const [updateError, setUpdateError] = useState('');
  const [updateDetails, setUpdateDetails] = useState('');

  // General Settings State
  const [ekgAgeLimit, setEkgAgeLimit] = useState(settings.ekgLimitAge);
  const [logo, setLogo] = useState<string | undefined>(settings.companyLogo);
  const [printBgLogo, setPrintBgLogo] = useState<string | undefined>(settings.printBackgroundLogo);
  const [autoPrint, setAutoPrint] = useState(settings.autoPrintReferral);
  const [printPageSize, setPrintPageSize] = useState<'A4' | 'A5' | 'A6'>(settings.printPageSize || 'A4');
  const [isPasswordEnabled, setIsPasswordEnabled] = useState(settings.isPasswordEnabled || false);
  const [sonucPortalPassword, setSonucPortalPassword] = useState(settings.sonucPortalPassword || '');
    const [enableAdminOtp, setEnableAdminOtp] = useState(settings.enableAdminOtp || false);
  const [appPassword, setAppPassword] = useState(settings.appPassword || '');
  const [odealDeviceKey, setOdealDeviceKey] = useState(settings.odealDeviceKey || '');
  const [odealEnabled, setOdealEnabled] = useState(settings.odealEnabled ?? true);
  const [odealMerchantKey, setOdealMerchantKey] = useState(settings.odealMerchantKey || '');
  const [odealSecretKey, setOdealSecretKey] = useState(settings.odealSecretKey || '');

  // Telegram Settings State
  const [telegramBotToken, setTelegramBotToken] = useState(settings.telegramBotToken || '');
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId || '');
  const [isTelegramEnabled, setIsTelegramEnabled] = useState(settings.isTelegramEnabled || false);
  const [telegramTestStatus, setTelegramTestStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });
  const [telegramReportPeriod, setTelegramReportPeriod] = useState<'none' | 'daily' | 'weekly' | 'monthly_custom'>(settings.telegramReportPeriod || 'none');
  const [telegramCustomReportDay, setTelegramCustomReportDay] = useState<number>(settings.telegramCustomReportDay || 20);
  const [telegramCustomReportStartDay, setTelegramCustomReportStartDay] = useState<number>(settings.telegramCustomReportStartDay || 20);
  const [telegramCustomReportEndDay, setTelegramCustomReportEndDay] = useState<number>(settings.telegramCustomReportEndDay || 19);
  const [telegramReportHour, setTelegramReportHour] = useState<number>(settings.telegramReportHour !== undefined ? settings.telegramReportHour : 21);
  const [telegramReportPeriod2, setTelegramReportPeriod2] = useState<'none' | 'daily' | 'weekly' | 'monthly_custom'>(settings.telegramReportPeriod2 || 'none');
  const [telegramCustomReportDay2, setTelegramCustomReportDay2] = useState<number>(settings.telegramCustomReportDay2 || 20);
  const [telegramCustomReportStartDay2, setTelegramCustomReportStartDay2] = useState<number>(settings.telegramCustomReportStartDay2 || 20);
  const [telegramCustomReportEndDay2, setTelegramCustomReportEndDay2] = useState<number>(settings.telegramCustomReportEndDay2 || 19);
  const [telegramReportHour2, setTelegramReportHour2] = useState<number>(settings.telegramReportHour2 !== undefined ? settings.telegramReportHour2 : 21);
  const [telegramSendStatus, setTelegramSendStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });


  // Company Form State
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [isAddingCompany, setIsAddingCompany] = useState(false);
  const [cName, setCName] = useState('');
  const [companySearchQuery, setCompanySearchQuery] = useState('');
  const [cHazard, setCHazard] = useState<HazardClass>(HazardClass.LESS);
  const [cDoctor, setCDoctor] = useState('');
  const [cSpecialist, setCSpecialist] = useState('');
  const [cPaymentMethod, setCPaymentMethod] = useState<'CASH' | 'POS' | 'INVOICE'>('INVOICE');
  const [cSelectedExams, setCSelectedExams] = useState<string[]>([]);
  const [cPreferredInst, setCPreferredInst] = useState<string>(''); // For forced institution
  const [cPortalPassword, setCPortalPassword] = useState<string>(''); // Firma Portalı Şifresi
  const [cSubUnits, setCSubUnits] = useState<CompanySubUnit[]>([]);

  // Sub-Unit Inline Draft Editor State
  const [isEditingSubUnit, setIsEditingSubUnit] = useState(false);
  const [editingSubUnitId, setEditingSubUnitId] = useState<string | null>(null);
  const [suName, setSuName] = useState('');
  const [suHazard, setSuHazard] = useState<string>('');
  const [suDoctor, setSuDoctor] = useState('');
  const [suSpecialist, setSuSpecialist] = useState('');
  const [suPaymentMethod, setSuPaymentMethod] = useState<string>('');
  const [suForcedInst, setSuForcedInst] = useState('');
  const [suExams, setSuExams] = useState<string[]>([]);
  
  // Company Selection State (Bulk Delete)
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([]);
  
  // File Import Ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const printBgLogoInputRef = useRef<HTMLInputElement>(null);


  // Exam Form State
  const [eName, setEName] = useState('');
  const [eCode, setECode] = useState('');
  const [ePrice, setEPrice] = useState('');
  const [eCost, setECost] = useState(''); // New Cost State

  // Institution Form State
  const [editingInstitutionId, setEditingInstitutionId] = useState<string | null>(null);
  const [iName, setIName] = useState('');
  const [iPhone, setIPhone] = useState('');
  const [iAddress, setIAddress] = useState('');
  const [iLocationUrl, setILocationUrl] = useState('');
  const [iPortalType, setIPortalType] = useState<'VETA' | 'INFOMED' | 'NONE'>('NONE');
  const [iPortalUrl, setIPortalUrl] = useState('');
  const [iPortalUsername, setIPortalUsername] = useState('');
  const [iPortalPassword, setIPortalPassword] = useState('');

  const [iSendWhatsapp, setISendWhatsapp] = useState(false);
  const [iWhatsappTemplate, setIWhatsappTemplate] = useState('Sayın {hasta_adi}, {kurum_adi} kurumuna sevkiniz oluşturulmuştur. Konum: {konum_linki}');

  const toggleCompanyExam = (examName: string) => {
    setCSelectedExams(prev => 
      prev.includes(examName) ? prev.filter(e => e !== examName) : [...prev, examName]
    );
  };

  const resetSubUnitDraft = () => {
    setIsEditingSubUnit(false);
    setEditingSubUnitId(null);
    setSuName('');
    setSuHazard('');
    setSuDoctor('');
    setSuSpecialist('');
    setSuPaymentMethod('');
    setSuForcedInst('');
    setSuExams([]);
  };

  const handleEditSubUnit = (su: CompanySubUnit) => {
    setIsEditingSubUnit(true);
    setEditingSubUnitId(su.id);
    setSuName(su.name);
    setSuHazard(su.hazardClass || '');
    setSuDoctor(su.assignedDoctor || '');
    setSuSpecialist(su.assignedSpecialist || '');
    setSuPaymentMethod(su.defaultPaymentMethod || '');
    setSuForcedInst(su.forcedInstitutionId || '');
    setSuExams(Array.isArray(su.defaultExams) ? su.defaultExams : []);
  };

  const handleSaveSubUnit = () => {
    if (!suName.trim()) {
      alert('Lütfen alt meslek / birim adını girin (örn: Mutfak, Samanlı, HK).');
      return;
    }
    const built: CompanySubUnit = {
      id: editingSubUnitId || ('su_' + Date.now() + Math.random().toString(36).slice(2, 6)),
      name: suName.trim(),
      hazardClass: (suHazard || undefined) as HazardClass | undefined,
      assignedDoctor: suDoctor.trim() || undefined,
      assignedSpecialist: suSpecialist.trim() || undefined,
      defaultPaymentMethod: (suPaymentMethod || undefined) as ('CASH' | 'POS' | 'INVOICE') | undefined,
      forcedInstitutionId: suForcedInst || undefined,
      defaultExams: suExams.length > 0 ? suExams : undefined,
    };
    setCSubUnits(prev =>
      editingSubUnitId
        ? prev.map(x => (x.id === editingSubUnitId ? built : x))
        : [...prev, built]
    );
    resetSubUnitDraft();
  };

  const handleDeleteSubUnit = (id: string) => {
    setCSubUnits(prev => prev.filter(x => x.id !== id));
    if (editingSubUnitId === id) resetSubUnitDraft();
  };

  const toggleSubUnitExam = (examName: string) => {
    setSuExams(prev =>
      prev.includes(examName) ? prev.filter(e => e !== examName) : [...prev, examName]
    );
  };

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  // Backup & External Sync State
  const backupInputRef = useRef<HTMLInputElement>(null);

  // WhatsApp Web State
  const [waReady, setWaReady] = useState(false);
  const [waQr, setWaQr] = useState('');

  useEffect(() => {
    let interval: any;
    if (activeTab === 'whatsapp') {
      const fetchWaStatus = async () => {
        try {
          const { getApiToken } = await import('../services/useServerData');
          const baseUrl = import.meta.env.BASE_URL || '/';
          const res = await fetch(`${baseUrl}api/whatsapp/status`, {
             headers: { 'Authorization': `Bearer ${getApiToken()}` }
          });
          if (res.ok) {
            const data = await res.json();
            setWaReady(data.ready);
            setWaQr(data.qr);
          }
        } catch(e) {}
      };
      fetchWaStatus();
      interval = setInterval(fetchWaStatus, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTab]);

  const handleWaLogout = async () => {
      if(!window.confirm('WhatsApp bağlantısını kesmek istediğinize emin misiniz?')) return;
      try {
          const { getApiToken } = await import('../services/useServerData');
          const baseUrl = import.meta.env.BASE_URL || '/';
          await fetch(`${baseUrl}api/whatsapp/logout`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${getApiToken()}` }
          });
          setWaReady(false);
          setWaQr('');
      } catch(e) {}
  };

  const handleSaveTelegramSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateSettings({
        ...settings,
        telegramBotToken,
        telegramChatId,
        isTelegramEnabled,
        telegramReportPeriod,
        telegramCustomReportDay,
        telegramCustomReportStartDay,
        telegramCustomReportEndDay,
        telegramReportHour,
        telegramReportPeriod2,
        telegramCustomReportDay2,
        telegramCustomReportStartDay2,
        telegramCustomReportEndDay2,
        telegramReportHour2
      });
      alert("Telegram entegrasyon ayarları başarıyla kaydedildi!");
    } catch (err: any) {
      alert("Ayar kaydedilirken bir hata oluştu: " + err.message);
    }
  };

  const handleTestTelegramBot = async () => {
    if (!telegramBotToken || !telegramChatId) {
      setTelegramTestStatus({ type: 'error', message: 'Lütfen hem Bot Token hem de Chat ID girin.' });
      return;
    }
    setTelegramTestStatus({ type: 'loading', message: 'Telegram botu test ediliyor, lütfen bekleyin...' });
    try {
      const { getApiToken } = await import('../services/useServerData');
      const baseUrl = import.meta.env.BASE_URL || '/';
      const res = await fetch(`${baseUrl}api/telegram/test-bot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getApiToken()}`
        },
        body: JSON.stringify({ token: telegramBotToken, chatId: telegramChatId })
      });
      const data = await res.json();
      if (res.ok) {
        setTelegramTestStatus({ type: 'success', message: data.message || 'Başarılı!' });
      } else {
        setTelegramTestStatus({ type: 'error', message: data.error || 'Test başarısız oldu.' });
      }
    } catch (err: any) {
      setTelegramTestStatus({ type: 'error', message: `Bağlantı hatası: ${err.message}` });
    }
  };

  const handleSendTelegramReportNow = async (period: 'daily' | 'weekly' | 'all' | 'monthly_custom') => {
    if (!telegramBotToken || !telegramChatId) {
      setTelegramSendStatus({ type: 'error', message: 'Lütfen hem Bot Token hem de Chat ID girin.' });
      return;
    }
    setTelegramSendStatus({ type: 'loading', message: 'Excel raporu oluşturuluyor ve gönderiliyor...' });
    try {
      const { getApiToken } = await import('../services/useServerData');
      const baseUrl = import.meta.env.BASE_URL || '/';
      const res = await fetch(`${baseUrl}api/telegram/send-now`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getApiToken()}`
        },
        body: JSON.stringify({
          period,
          token: telegramBotToken,
          chatId: telegramChatId,
          customStartDay: telegramCustomReportStartDay,
          customEndDay: telegramCustomReportEndDay
        })
      });
      const data = await res.json();
      if (res.ok) {
        setTelegramSendStatus({ type: 'success', message: data.message || 'Excel raporu başarıyla Telegram botunuza gönderildi!' });
      } else {
        setTelegramSendStatus({ type: 'error', message: data.error || 'Rapor gönderilemedi.' });
      }
    } catch (err: any) {
      setTelegramSendStatus({ type: 'error', message: `Bağlantı hatası: ${err.message}` });
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const { getApiToken } = await import('../services/useServerData');
      const baseUrl = import.meta.env.BASE_URL || '/';
      const res = await fetch(`${baseUrl}api/data`, {
        headers: {
          'Authorization': `Bearer ${getApiToken()}`
        }
      });
      if (!res.ok) throw new Error('Data fetch failed');
      const data = await res.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `osgb_yedek_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Yedek indirilirken bir hata oluştu.");
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm('DİKKAT: Bu işlem mevcut tüm verilerinizi (Firmalar, Tetkikler, Sevk Geçmişi vb.) SİLECEK ve yedek dosyasındakilerle değiştirecektir. İşleme devam etmek istediğinize emin misiniz?')) {
        if (backupInputRef.current) backupInputRef.current.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const jsonStr = evt.target?.result as string;
        const backupData = JSON.parse(jsonStr);
        
        const { getApiToken } = await import('../services/useServerData');
        const baseUrl = import.meta.env.BASE_URL || '/';
        const res = await fetch(`${baseUrl}api/backup/restore`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getApiToken()}`
          },
          body: JSON.stringify(backupData)
        });
        
        if (!res.ok) throw new Error('Yedek yükleme başarısız');
        
        alert("Yedek başarıyla geri yüklendi! Sistem yenileniyor...");
        window.location.reload();
      } catch (err) {
        alert("Yedek geri yüklenirken hata oluştu veya geçersiz dosya biçimi.");
      } finally {
        if (backupInputRef.current) backupInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    
    if (!oldPassword || !newPassword) return;
    
    try {
      const { getApiToken, setApiToken } = await import('../services/useServerData');
      const baseUrl = import.meta.env.BASE_URL || '/';
      const res = await fetch(`${baseUrl}api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getApiToken()}`
        },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdError(data.error || 'Şifre değiştirilemedi');
      } else {
        setPwdSuccess('Şifre başarıyla değiştirildi.');
        setApiToken(data.token);
        sessionStorage.setItem('api_token', data.token);
        setOldPassword('');
        setNewPassword('');
      }
    } catch (err) {
      setPwdError('Bir hata oluştu');
    }
  };

  const handleTriggerUpdate = async () => {
    if (!window.confirm("Yazılım sürümünü web üzerinden güncellemek istediğinize emin misiniz? Güncelleme işlemi sırasında Git deposundaki en son kodlar çekilecek, paketler kurulacak ve sistem otomatik olarak yeniden derlenecektir. Bu işlem yaklaşık 30-40 saniye sürebilir.")) {
      return;
    }

    setUpdateStatus('updating');
    setUpdateError('');
    setUpdateDetails('');

    try {
      const { getApiToken } = await import('../services/useServerData');
      const baseUrl = import.meta.env.BASE_URL || '/';
      const res = await fetch(`${baseUrl}api/app/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getApiToken()}`
        }
      });

      const data = await res.json();

      if (!res.ok) {
        setUpdateStatus('error');
        setUpdateError(data.error || 'Güncelleme hatası oluştu.');
        setUpdateDetails(data.details || '');
      } else {
        setUpdateStatus('success');
        
        let countdown = 10;
        const interval = setInterval(() => {
           countdown--;
           if (countdown <= 0) {
             clearInterval(interval);
             window.location.reload();
           }
        }, 1000);
      }
    } catch (err: any) {
      setUpdateStatus('error');
      setUpdateError('Sunucu bağlantı hatası veya zaman aşımı yaşandı.');
      setUpdateDetails(err.message || '');
    }
  };

    const handleSaveOdealSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateSettings({
        ...settings,
        odealEnabled,
        odealMerchantKey,
        odealSecretKey,
        odealDeviceKey
      });
      alert("Ödeal ayarları güncellendi.");
    } catch(err) {
      alert("Hata oluştu.");
    }
  };

  const handleToggleOdealProfile = async (profileType: 'INTERNAL_BASKET' | 'EXTERNAL_DEVICE_TO_DEVICE') => {
    if (!odealMerchantKey || !odealSecretKey) {
      alert("Lütfen önce Merchant Key ve Secret Key bilgilerini kaydedin.");
      return;
    }
    
    try {
      const { getApiToken } = await import('../services/useServerData');
      const token = getApiToken();
      const res = await fetch('/api/odeal/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ profileType, merchantKey: odealMerchantKey, secretKey: odealSecretKey })
      });
      
      const data = await res.json();
      if (data.success) {
        alert("Cihaz profili başarıyla " + (profileType === 'EXTERNAL_DEVICE_TO_DEVICE' ? 'D2D (Entegrasyon)' : 'Normal (Bağımsız)') + " moduna alındı!");
      } else {
        alert("Hata: " + (data.error || "Bilinmeyen hata"));
      }
    } catch(err) {
      alert("İstek gönderilirken hata oluştu.");
    }
  };

  const handleUpdateGeneralSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ 
        ...settings, 
        ekgLimitAge: ekgAgeLimit,
        companyLogo: logo,
        printBackgroundLogo: printBgLogo,
        autoPrintReferral: autoPrint,
        printPageSize: printPageSize,
        isPasswordEnabled: isPasswordEnabled,
          sonucPortalPassword: sonucPortalPassword,
          enableAdminOtp: enableAdminOtp,
        appPassword: appPassword,
        odealDeviceKey: odealDeviceKey
    });
    alert("Ayarlar güncellendi.");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2000000) { // 2MB limit
          alert("Logo dosyası 2MB'dan küçük olmalıdır.");
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
      setLogo(undefined);
      if(logoInputRef.current) logoInputRef.current.value = '';
  };

  const handlePrintBgLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2000000) { // 2MB limit
          alert("Arka plan logo dosyası 2MB'dan küçük olmalıdır.");
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPrintBgLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePrintBgLogo = () => {
    setPrintBgLogo(undefined);
    if(printBgLogoInputRef.current) printBgLogoInputRef.current.value = '';
  };

  // Populate form for editing
  const handleEditCompany = (company: Company) => {
    setEditingCompanyId(company.id);
    setCName(company.name);
    setCHazard(company.hazardClass);
    setCDoctor(company.assignedDoctor);
    setCSpecialist(company.assignedSpecialist);
    setCPaymentMethod(company.defaultPaymentMethod);
    setCSelectedExams(company.defaultExams);
    setCPreferredInst(company.forcedInstitutionId || '');
    setCPortalPassword(company.portalPassword || '');
    setCSubUnits(Array.isArray(company.subUnits) ? company.subUnits : []);
    resetSubUnitDraft();
    // Scroll to form (simple implementation)
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingCompanyId(null);
    setIsAddingCompany(false);
    setCName('');
    setCDoctor('');
    setCSpecialist('');
    setCPaymentMethod('INVOICE');
    setCSelectedExams([]);
    setCPreferredInst('');
    setCPortalPassword('');
    setCSubUnits([]);
    resetSubUnitDraft();
  };

  const handleStartAddCompany = () => {
    setEditingCompanyId(null);
    setIsAddingCompany(true);
    setCName('');
    setCHazard(HazardClass.DANGEROUS);
    setCDoctor('');
    setCSpecialist('');
    setCPaymentMethod('CASH');
    setCSelectedExams([]);
    setCPreferredInst('');
    setCPortalPassword('');
    setCSubUnits([]);
    resetSubUnitDraft();
  };

  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;

    if (editingCompanyId) {
      const existing = companies.find(c => c.id === editingCompanyId);
      const updatedCompany: Company = {
        id: editingCompanyId,
        name: cName.trim(),
        hazardClass: cHazard,
        assignedDoctor: cDoctor || 'Belirlenmedi',
        assignedSpecialist: cSpecialist || 'Belirlenmedi',
        defaultExams: cSelectedExams,
        defaultPaymentMethod: cPaymentMethod,
        forcedInstitutionId: cPreferredInst || undefined,
        portalPassword: cPortalPassword.trim() || undefined,
        isPassive: existing?.isPassive,
        subUnits: cSubUnits.length > 0 ? cSubUnits : undefined
      };
      onUpdateCompany(updatedCompany);
    } else {
      const newCompany: Company = {
        id: 'comp_' + Date.now() + Math.random().toString(36).substr(2, 4),
        name: cName.trim(),
        hazardClass: cHazard,
        assignedDoctor: cDoctor || 'Belirlenmedi',
        assignedSpecialist: cSpecialist || 'Belirlenmedi',
        defaultExams: cSelectedExams,
        defaultPaymentMethod: cPaymentMethod,
        forcedInstitutionId: cPreferredInst || undefined,
        portalPassword: cPortalPassword.trim() || undefined,
        subUnits: cSubUnits.length > 0 ? cSubUnits : undefined
      };
      onAddCompany(newCompany);
    }
    handleCancelEdit(); // Reset form
  };

  const handleCancelInstitutionEdit = () => {
    setEditingInstitutionId(null);
    setIName('');
    setIPhone('');
    setIAddress('');
    setILocationUrl('');
      setIPortalType('NONE');
      setIPortalUrl('');
      setIPortalUsername('');
      setIPortalPassword('');

    setISendWhatsapp(false);
    setIWhatsappTemplate('Sayın {hasta_adi}, {kurum_adi} kurumuna sevkiniz oluşturulmuştur. Konum: {konum_linki}');
  };

  const handleEditInstitution = (inst: MedicalInstitution) => {
    setEditingInstitutionId(inst.id);
    setIName(inst.name);
    setIPhone(inst.phone || '');
    setIAddress(inst.address || '');
    setILocationUrl(inst.locationUrl || '');
      setIPortalType(inst.portalType || 'NONE');
      setIPortalUrl(inst.portalUrl || '');
      setIPortalUsername(inst.portalUsername || '');
      setIPortalPassword(inst.portalPassword || '');

    setISendWhatsapp(inst.sendWhatsapp || false);
    setIWhatsappTemplate(inst.whatsappTemplate || 'Sayın {hasta_adi}, {kurum_adi} kurumuna sevkiniz oluşturulmuştur. Konum: {konum_linki}');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  
    const handleTestScrape = async (instId: string) => {
        if (!confirm('Bu işlem kurumdan son tetkikleri test amaçlı çekecektir. Onaylıyor musunuz?')) return;
        try {
            const { getApiToken } = await import('../services/useServerData');
            const res = await fetch(`/api/public/test-scrape/${instId}`, {
                headers: {
                    'Authorization': `Bearer ${getApiToken()}`
                }
            });
            const data = await res.json();
            if (data.success) {
                alert(data.message);
            } else {
                alert('Hata: ' + data.error);
            }
        } catch (e) {
            alert('Sunucu hatası');
        }
    };
const handleInstitutionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(!iName) return;

    if (editingInstitutionId) {
      onUpdateInstitution({
        id: editingInstitutionId,
        sendWhatsapp: iSendWhatsapp,
        whatsappTemplate: iWhatsappTemplate,
        name: iName,
        phone: iPhone,
        address: iAddress,
        locationUrl: iLocationUrl,
          portalType: iPortalType,
          portalUrl: iPortalUrl,
          portalUsername: iPortalUsername,
          portalPassword: iPortalPassword,
      });
    } else {
      onAddInstitution({
        id: Math.random().toString(36).substr(2, 9),
        name: iName,
        phone: iPhone,
        address: iAddress,
        locationUrl: iLocationUrl,
          portalType: iPortalType,
          portalUrl: iPortalUrl,
          portalUsername: iPortalUsername,
          portalPassword: iPortalPassword,
      });
    }
    handleCancelInstitutionEdit();
  };
  
  // Bulk Delete Logic
  const handleToggleSelectCompany = (id: string) => {
    setSelectedCompanyIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllCompanies = () => {
    if (selectedCompanyIds.length === companies.length) {
      setSelectedCompanyIds([]);
    } else {
      setSelectedCompanyIds(companies.map(c => c.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedCompanyIds.length === 0) return;
    if (window.confirm(`Seçili ${selectedCompanyIds.length} firmayı silmek istediğinize emin misiniz?`)) {
      onBulkDeleteCompanies(selectedCompanyIds);
      setSelectedCompanyIds([]);
    }
  };

  const filteredCompanies = companies.filter(c => 
    turkishIncludes(c.name, companySearchQuery) ||
    turkishIncludes(c.assignedDoctor, companySearchQuery) ||
    turkishIncludes(c.assignedSpecialist, companySearchQuery) ||
    Boolean(c.subUnits?.some(su =>
      turkishIncludes(su.name, companySearchQuery) ||
      turkishIncludes(su.assignedSpecialist || '', companySearchQuery) ||
      turkishIncludes(su.assignedDoctor || '', companySearchQuery)
    ))
  );

  // --- Bulk Import / Template Logic (Excel .xlsx) ---

  const downloadTemplate = () => {
    // Sheet 1: Firmalar (Template to fill)
    const headers = ["Firma Adı", "Tehlike Sınıfı (Az/Tehlikeli/Çok)", "Hekim Adı", "Uzman Adı", "Ödeme (Nakit/Pos/Fatura)", "Tetkik Kodları (Virgül ile)"];
    const exampleRow = ["Örnek Metal A.Ş.", "Tehlikeli", "Dr. Ahmet Yılmaz", "Uzm. Ayşe Demir", "Fatura", "101, 103, 105"];
    const wsFirmalar = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
    
    wsFirmalar['!cols'] = [
      { wch: 30 }, // Firma Adı
      { wch: 25 }, // Tehlike
      { wch: 20 }, // Hekim
      { wch: 20 }, // Uzman
      { wch: 20 }, // Ödeme
      { wch: 30 }  // Tetkik Kodları
    ];

    // Sheet 2: Tetkik Referans (Read-only reference)
    const refHeaders = ["Tetkik Kodu", "Tetkik Adı", "Satış Fiyatı", "Maliyet"];
    const refRows = exams.map(e => [e.code, e.name, e.price, e.cost || 0]);
    const wsRef = XLSX.utils.aoa_to_sheet([refHeaders, ...refRows]);
    wsRef['!cols'] = [{ wch: 15 }, { wch: 30 }, { wch: 10 }, { wch: 10 }];

    // Create Workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsFirmalar, "Firma_Listesi");
    XLSX.utils.book_append_sheet(wb, wsRef, "Tetkik_Referans_Listesi");

    // Write file
    XLSX.writeFile(wb, "firma_yukleme_sablonu.xlsx");
  };

  const downloadCurrentCompaniesExcel = () => {
    const headers = ["Firma Adı", "Tehlike Sınıfı (Az/Tehlikeli/Çok)", "Hekim Adı", "Uzman Adı", "Ödeme (Nakit/Pos/Fatura)", "Tetkik Kodları (Virgül ile)"];
    
    const rows = companies.map(c => [
      c.name,
      c.hazardClass, // HazardClass string values map directly to names
      c.assignedDoctor,
      c.assignedSpecialist,
      c.defaultPaymentMethod === 'CASH' ? 'Nakit' : c.defaultPaymentMethod === 'POS' ? 'Pos' : 'Fatura',
      c.defaultExams.map(exName => {
        const exam = exams.find(e => e.name === exName);
        return exam ? exam.code : '';
      }).filter(code => code !== '').join(', ')
    ]);

    const wsFirmalar = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    wsFirmalar['!cols'] = [
      { wch: 30 }, { wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 30 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsFirmalar, "Mevcut_Firmalar");
    
    // Also include reference sheet
    const refHeaders = ["Tetkik Kodu", "Tetkik Adı"];
    const refRows = exams.map(e => [e.code, e.name]);
    const wsRef = XLSX.utils.aoa_to_sheet([refHeaders, ...refRows]);
    XLSX.utils.book_append_sheet(wb, wsRef, "Tetkik_Kodlari");

    XLSX.writeFile(wb, "osgb_firma_listesi_duzenlenebilir.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      if (!bstr) return;

      try {
        const wb = XLSX.read(bstr, { type: 'binary' });
        
        // Use the first sheet
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        // Convert to JSON array
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        let addedCount = 0;
        let updatedCount = 0;

        // Skip header row
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0 || !row[0]) continue;

          const name = String(row[0]).trim();
          const hazardRaw = String(row[1] || '').toLowerCase();
          const doctor = String(row[2] || 'Belirlenmedi').trim();
          const specialist = String(row[3] || 'Belirlenmedi').trim();
          const paymentRaw = String(row[4] || '').toLowerCase();
          const examCodesStr = String(row[5] || '').trim();

          // Hazard Class
          let hazard = HazardClass.LESS;
          if (hazardRaw.includes('çok') || hazardRaw.includes('cok')) hazard = HazardClass.VERY_DANGEROUS;
          else if (hazardRaw.includes('az')) hazard = HazardClass.LESS;
          else if (hazardRaw.includes('tehlikeli')) hazard = HazardClass.DANGEROUS;

          // Payment
          let payment: 'CASH' | 'POS' | 'INVOICE' = 'INVOICE';
          if (paymentRaw.includes('nakit') || paymentRaw.includes('elden') || paymentRaw.includes('kasa')) {
            payment = 'CASH';
          } else if (paymentRaw.includes('pos') || paymentRaw.includes('kredi') || paymentRaw.includes('kart')) {
            payment = 'POS';
          }

          // Process Exam Codes
          const requestedCodes = examCodesStr.split(',').map(s => s.trim()).filter(s => s !== '');
          const matchedExams = exams
            .filter(e => requestedCodes.includes(e.code) || requestedCodes.includes(e.code.toString()))
            .map(e => e.name);

          // Check if exists for UPDATE
          const existing = companies.find(c => c.name.toLowerCase() === name.toLowerCase());
          
          if (existing) {
            const updatedComp: Company = {
              ...existing,
              hazardClass: hazard,
              assignedDoctor: doctor,
              assignedSpecialist: specialist,
              defaultPaymentMethod: payment,
              defaultExams: matchedExams 
            };
            onUpdateCompany(updatedComp);
            updatedCount++;
          } else {
            const newComp: Company = {
              id: Math.random().toString(36).substr(2, 9),
              name: name,
              hazardClass: hazard,
              assignedDoctor: doctor,
              assignedSpecialist: specialist,
              defaultPaymentMethod: payment,
              defaultExams: matchedExams 
            };
            onAddCompany(newComp);
            addedCount++;
          }
        }

        alert(`${addedCount} adet yeni firma eklendi, ${updatedCount} adet firma güncellendi.`);
      } catch (error) {
        console.error("Excel okuma hatası:", error);
        alert("Dosya okunurken bir hata oluştu.");
      } finally {
        if(fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.readAsBinaryString(file);
  };

  // --- End Bulk Import Logic ---



  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eName || !ePrice || !eCode) return;
    
    // Check for duplicate code
    if(exams.some(ex => ex.code === eCode)) {
        alert("Bu tetkik kodu zaten kullanılıyor!");
        return;
    }

    const newExam: ExamDefinition = {
      id: Math.random().toString(36).substr(2, 9),
      code: eCode,
      name: eName,
      price: parseFloat(ePrice),
      cost: parseFloat(eCost) || 0
    };
    onAddExam(newExam);
    setEName('');
    setECode('');
    setEPrice('');
    setECost('');
  };

  const handleUpdateExamField = (id: string, field: keyof ExamDefinition, value: string) => {
    const exam = exams.find(e => e.id === id);
    if (exam && value.trim()) {
      const updated = { ...exam };
      if (field === 'price') updated.price = parseFloat(value);
      if (field === 'cost') updated.cost = parseFloat(value);
      if (field === 'code') updated.code = value;
      if (field === 'name') updated.name = value.trim();
      onUpdateExam(updated);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-sm overflow-hidden">
      <div className="flex border-b border-slate-700 overflow-x-auto">
        <button
          onClick={() => setActiveTab('general')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'general' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Genel Ayarlar
        </button>
        <button
          onClick={() => setActiveTab('companies')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'companies' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Firmalar
        </button>
        <button
          onClick={() => setActiveTab('personnel')}
          className={`px-6 py-4 text-center font-bold text-sm transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'personnel' ? 'bg-indigo-500/10 text-indigo-400 border-b-2 border-indigo-500' : 'text-indigo-300/80 hover:text-indigo-200 hover:bg-slate-700'}`}
        >
          <Users className="w-4 h-4" />
          <span>Uzmanlar & Hekimler</span>
        </button>
        <button
          onClick={() => setActiveTab('company_passwords')}
          className={`px-6 py-4 text-center font-bold text-sm transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'company_passwords' ? 'bg-amber-500/10 text-amber-400 border-b-2 border-amber-500' : 'text-amber-400/80 hover:text-amber-300 hover:bg-slate-700'}`}
        >
          <Key className="w-4 h-4" />
          <span>Firma Şifreleri</span>
        </button>
        <button
          onClick={() => setActiveTab('whatsapp')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'whatsapp' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          WhatsApp Web
        </button>
        <button
          onClick={() => setActiveTab('institutions')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'institutions' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Anlaşmalı Kurumlar
        </button>
        <button
          onClick={() => setActiveTab('exams')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'exams' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Tetkikler
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'backup' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Yedekleme
        </button>
        <button
            onClick={() => setActiveTab('odeal')}
            className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'odeal' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
          >
            Ödeal POS
          </button>
          <button
          onClick={() => setActiveTab('update')}
          className={`px-6 py-4 text-center font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'update' ? 'bg-slate-900/50 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
        >
          Yazılım Güncelleme
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-6 py-4 text-center font-bold text-sm transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'logs' ? 'bg-slate-900/50 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-300 hover:text-white hover:bg-slate-700'}`}
        >
          <Activity className="w-4 h-4" />
          <span>Sistem Logları</span>
        </button>

      </div>

      <div className="p-6">
        {activeTab === 'logs' && <AuditLogsPanel />}
        {activeTab === 'personnel' && (
          <PersonnelManagementPanel
            settings={settings}
            companies={companies}
            onUpdateSettings={onUpdateSettings}
          />
        )}
        {activeTab === 'general' && (
          <div className="space-y-6">
             <div className="bg-slate-900/30 p-6 rounded-lg border border-slate-700 max-w-2xl">
                <div className="flex items-center mb-4">
                   <div className="p-2 bg-indigo-500/10 rounded mr-3">
                      <Sliders className="w-5 h-5 text-indigo-500" />
                   </div>
                   <h3 className="text-lg font-bold text-white">Sistem Parametreleri</h3>
                </div>
                
                <form onSubmit={handleUpdateGeneralSettings} className="space-y-6">
                   {/* EKG Age Limit */}
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600">
                      <div>
                         <label className="block text-sm font-medium text-white">EKG Zorunluluk Yaşı</label>
                         <p className="text-xs text-slate-400 mt-1">Bu yaş ve üzerindeki personel için EKG tetkiki otomatik olarak seçilir.</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input 
                          type="number" 
                          min="18"
                          max="100"
                          value={ekgAgeLimit} 
                          onChange={(e) => setEkgAgeLimit(parseInt(e.target.value) || 0)}
                          className="w-20 px-3 py-2 bg-slate-900 border border-slate-500 rounded text-white text-center font-bold focus:ring-blue-500 outline-none" 
                        />
                        <span className="text-sm text-slate-400">Yaş</span>
                      </div>
                   </div>

                   {/* Company Logo Upload */}
                   <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600">
                      <div className="flex-1">
                         <label className="block text-sm font-medium text-white">Firma Logosu</label>
                         <p className="text-xs text-slate-400 mt-1">Bu logo Z raporu çıktısında ve sol menüde kullanılacaktır.</p>
                      </div>
                      <div className="flex flex-col items-center">
                          <div className="w-32 h-32 border-2 border-dashed border-slate-600 rounded-lg flex items-center justify-center bg-slate-900 overflow-hidden relative group">
                             {logo ? (
                                <img src={logo} alt="Logo Preview" className="w-full h-full object-contain p-2" />
                             ) : (
                                <ImageIcon className="w-8 h-8 text-slate-600" />
                             )}
                             <input 
                               type="file" 
                               accept="image/*" 
                               className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                               onChange={handleLogoUpload}
                               ref={logoInputRef}
                             />
                             {!logo && <div className="absolute bottom-2 text-[10px] text-slate-500">Yükle</div>}
                          </div>
                          
                          {logo && (
                             <button 
                               type="button" 
                               onClick={handleRemoveLogo}
                               className="mt-2 text-xs text-red-400 hover:text-red-300 flex items-center"
                             >
                                <Trash2 className="w-3 h-3 mr-1" />
                                Kaldır
                             </button>
                          )}
                      </div>
                   </div>

                   {/* Print Background Logo Upload */}
                   <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600">
                      <div className="flex-1">
                         <label className="block text-sm font-medium text-white">Çıktı Arka Plan Logosu (Filigran)</label>
                         <p className="text-xs text-slate-400 mt-1">Bu logo sevk kağıdı çıktısında arka planda silik (filigran) olarak görünecektir.</p>
                      </div>
                      <div className="flex flex-col items-center">
                          <div className="w-32 h-32 border-2 border-dashed border-slate-600 rounded-lg flex items-center justify-center bg-slate-900 overflow-hidden relative group">
                             {printBgLogo ? (
                                <img src={printBgLogo} alt="Print Background Logo Preview" className="w-full h-full object-contain p-2 opacity-50" />
                             ) : (
                                <ImageIcon className="w-8 h-8 text-slate-600" />
                             )}
                             <input 
                               type="file" 
                               accept="image/*" 
                               className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                               onChange={handlePrintBgLogoUpload}
                               ref={printBgLogoInputRef}
                             />
                             {!printBgLogo && <div className="absolute bottom-2 text-[10px] text-slate-500">Yükle</div>}
                          </div>
                          
                          {printBgLogo && (
                             <button 
                               type="button" 
                               onClick={handleRemovePrintBgLogo}
                               className="mt-2 text-xs text-red-400 hover:text-red-300 flex items-center"
                             >
                                <Trash2 className="w-3 h-3 mr-1" />
                                Kaldır
                             </button>
                          )}
                      </div>
                   </div>

                   {/* Auto Print Toggle */}

                     {/* Sonuc Portali Password */}
                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600 mb-4">
                        <div>
                           <label className="block text-sm font-medium text-white">Sonuç Portalı Şifresi (/sonuc)</label>
                           <p className="text-xs text-slate-400 mt-1">Sonuç arama sayfasına girişte sorulacak şifre.</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="text" 
                            value={sonucPortalPassword} 
                            onChange={(e) => setSonucPortalPassword(e.target.value)}
                            placeholder="Şifre belirleyin..."
                            className="w-48 px-3 py-2 bg-slate-900 border border-slate-500 rounded text-white font-bold focus:ring-blue-500 outline-none" 
                          />
                        </div>
                     </div>
                   <div className="flex items-center justify-between p-4 bg-slate-800 rounded border border-slate-600">
                      <div>
                         <label className="block text-sm font-medium text-white">Otomatik Yazdırma</label>
                         <p className="text-xs text-slate-400 mt-1">Yeni sevk kaydı oluşturulduğunda otomatik olarak yazdırma ekranını açar.</p>
                      </div>
                      <button 
                          type="button"
                          onClick={() => setAutoPrint(!autoPrint)}
                          className={`w-12 h-6 rounded-full relative transition-colors ${autoPrint ? 'bg-emerald-500' : 'bg-slate-600'}`}
                      >
                          <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${autoPrint ? 'translate-x-6' : 'translate-x-0'}`} />
                      </button>
                   </div>

                   {/* Print Page Size */}
                   <div className="flex items-center justify-between p-4 bg-slate-800 rounded border border-slate-600">
                      <div>
                         <label className="block text-sm font-medium text-white">Çıktı Sayfa Boyutu</label>
                         <p className="text-xs text-slate-400 mt-1">Sevk kağıdı yazdırılırken kullanılacak kağıt boyutu.</p>
                      </div>
                      <select
                          value={printPageSize}
                          onChange={(e) => setPrintPageSize(e.target.value as 'A4' | 'A5' | 'A6')}
                          className="bg-slate-900 border border-slate-600 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none"
                      >
                          <option value="A4">A4 (Standart)</option>
                          <option value="A5">A5 (Yarım Sayfa)</option>
                          <option value="A6">A6 (Çeyrek Sayfa)</option>
                      </select>
                   </div>

                   {/* END Auto Print & Print Size */}
                   {/* Security Settings */}
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600">
                      <div>
                         <label className="block text-sm font-medium text-white">Yönetici Paneli Koruması</label>
                         <p className="text-xs text-slate-400 mt-1">Kasa & Finans ve Ayarlar sekmelerine girerken WhatsApp üzerinden şifre (OTP) istensin.</p>
                      </div>
                      <label className="flex items-center space-x-2 cursor-pointer bg-slate-900 p-2 rounded-lg border border-slate-700">
                         <input 
                           type="checkbox" 
                           checked={enableAdminOtp}
                           onChange={(e) => setEnableAdminOtp(e.target.checked)}
                           className="w-4 h-4 rounded border-slate-600 text-blue-600 bg-slate-800"
                         />
                         <span className="text-sm text-white font-medium">OTP Koruması Açık</span>
                      </label>
                   </div>

                   
                   {/* Odeal Settings */}
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-800 rounded border border-slate-600">
                      <div className="flex-1">
                         <label className="block text-sm font-medium text-white">Ödeal Cihaz Kodu (Device Key)</label>
                         <p className="text-xs text-slate-400 mt-1">Ödeal POS cihazınızın cihaz kodunu giriniz (Device2Device entegrasyonu için zorunludur).</p>
                      </div>
                      <div className="w-full md:w-1/3">
                         <input 
                           type="text" 
                           value={odealDeviceKey}
                           onChange={(e) => setOdealDeviceKey(e.target.value)}
                           className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-sm text-white focus:ring-blue-500 outline-none"
                           placeholder="Örn: XXXXXX"
                         />
                      </div>
                   </div>

                   <div className="flex justify-end pt-2">
                      <button type="submit" className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-lg shadow-blue-900/20">
                         <Save className="w-4 h-4" />
                         <span>Ayarları Kaydet</span>
                      </button>
                   </div>
                </form>
             </div>

             <div className="bg-slate-900/30 p-6 rounded-lg border border-slate-700 max-w-2xl mt-8">
                <div className="flex items-center mb-4">
                   <div className="p-2 bg-orange-500/10 rounded mr-3">
                      <Sliders className="w-5 h-5 text-orange-500" />
                   </div>
                   <h3 className="text-lg font-bold text-white">Sistem Şifresini Değiştir</h3>
                </div>
                
                <form onSubmit={handlePasswordChange} className="space-y-6">
                    {pwdError && (
                      <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded text-sm">
                        {pwdError}
                      </div>
                    )}
                    {pwdSuccess && (
                      <div className="bg-emerald-500/10 border border-emerald-500/50 text-emerald-500 p-3 rounded text-sm">
                        {pwdSuccess}
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium text-slate-400 mb-1">Mevcut Şifre</label>
                          <input 
                              type="password" 
                              value={oldPassword} 
                              onChange={(e) => setOldPassword(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-white text-sm focus:ring-blue-500 outline-none" 
                              required
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-slate-400 mb-1">Yeni Şifre</label>
                          <input 
                              type="password" 
                              value={newPassword} 
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-white text-sm focus:ring-blue-500 outline-none" 
                              required
                          />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button type="submit" className="flex items-center space-x-2 bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-lg shadow-orange-900/20">
                         <Save className="w-4 h-4" />
                         <span>Şifreyi Güncelle</span>
                      </button>
                   </div>
                </form>
             </div>
          </div>
        )}

        {activeTab === 'companies' && (
          <div className="space-y-8">
            
            {/* Firma Portalı Tanıtım ve Hızlı Erişim Bannerı */}
            <div className="bg-blue-950/40 border border-blue-500/30 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-500/30">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Firma Yetkilisi Girişi:</span>
                    <span className="font-mono text-xs text-blue-300 bg-blue-900/50 px-2 py-0.5 rounded border border-blue-400/30">/sonuc</span>
                  </h5>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Şifre belirlediğiniz firmalar <strong>/sonuc</strong> portalından doğrudan bu şifre ile giriş yapabilir. Firma seçmelerine gerek yoktur; şifre girildiğinde sistem firmayı otomatik tanır ve ekranda <strong>yalnızca TC ile arama alanı</strong> açılır.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('company_passwords')}
                  className="inline-flex items-center px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md shadow-amber-500/20 whitespace-nowrap gap-1.5"
                >
                  <Key className="w-4 h-4" />
                  <span>Hızlı Şifre Yönetimi</span>
                </button>
                <a
                  href="/sonuc"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/30 whitespace-nowrap gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Sonuç Portalını Aç</span>
                </a>
              </div>
            </div>
            
            {/* Firma Ekle Butonu ve Üst Başlık */}
            {!editingCompanyId && !isAddingCompany && (
              <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-lg shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>Sevk Firmaları Yönetimi</span>
                      <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded font-mono font-bold">
                        {companies.length} Kayıtlı Firma
                      </span>
                    </h5>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Tetkik ve sevk sistemine ait firmalarınızı buradan bağımsız olarak açabilir, düzenleyebilir ve varsayılan tetkiklerini belirleyebilirsiniz.
                    </p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={handleStartAddCompany}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-950 whitespace-nowrap flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yeni Sevk Firması Ekle</span>
                </button>
              </div>
            )}

            {/* Firma Tetkik Detayları Formu (Yeni Ekleme veya Düzenleme) */}
            {(editingCompanyId || isAddingCompany) && (
              <form onSubmit={handleCompanySubmit} className="bg-slate-900/90 p-5 rounded-xl border border-blue-500/50 shadow-xl shadow-blue-900/20 space-y-4 animate-in fade-in transition-all duration-300">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h4 className="text-sm font-bold flex items-center text-blue-400 gap-2">
                    <Edit2 className="w-4 h-4" /> 
                    <span>{editingCompanyId ? `Firmayı Düzenle: ${cName}` : 'Yeni Sevk Firması Aç'}</span>
                  </h4>
                  <button 
                    type="button" 
                    onClick={handleCancelEdit}
                    className="text-slate-400 hover:text-white text-xs flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Kapat</span>
                  </button>
                </div>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Firma Adı (Düzenlenebilir) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">
                      Firma Ünvanı <span className="text-red-400">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={cName} 
                      onChange={(e) => setCName(e.target.value)}
                      placeholder="Örn: ABC İnşaat San. ve Tic. Ltd. Şti."
                      className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded px-3 py-2 text-white text-sm font-semibold outline-none" 
                    />
                  </div>

                  {/* Ödeme Yöntemi: Fatura mı Nakit mi POS mu? */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-blue-400" />
                      <span>Varsayılan Ödeme Yöntemi (Fatura / Nakit / POS)</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="flex space-x-2">
                      <button 
                        type="button"
                        onClick={() => setCPaymentMethod('INVOICE')}
                        className={`flex-1 py-2 rounded text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all ${cPaymentMethod === 'INVOICE' ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-900/40' : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'}`}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Fatura (Cari)</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => setCPaymentMethod('CASH')}
                        className={`flex-1 py-2 rounded text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all ${cPaymentMethod === 'CASH' ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-900/40' : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'}`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Nakit</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => setCPaymentMethod('POS')}
                        className={`flex-1 py-2 rounded text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all ${cPaymentMethod === 'POS' ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-900/40' : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'}`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>POS</span>
                      </button>
                    </div>
                  </div>

                  {/* Tehlike Sınıfı */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Tehlike Sınıfı</label>
                    <select value={cHazard} onChange={e => setCHazard(e.target.value as HazardClass)} className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none">
                      {Object.values(HazardClass).map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>

                  {/* Anlaşmalı Kurum */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Anlaşmalı Kurum (Zorunlu / Serbest)</label>
                    <select 
                      value={cPreferredInst} 
                      onChange={e => setCPreferredInst(e.target.value)} 
                      className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none"
                    >
                      <option value="">Serbest (İstenilen kuruma sevk edilebilir)</option>
                      {institutions.map(inst => (
                        <option key={inst.id} value={inst.id}>{inst.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Hekim & Uzman */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">İşyeri Hekimi</label>
                    <select
                      value={cDoctor}
                      onChange={e => setCDoctor(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none"
                    >
                      <option value="">Belirlenmedi</option>
                      {cDoctor && !masterDoctors.includes(cDoctor) && cDoctor !== 'Belirlenmedi' && (
                        <option value={cDoctor}>{cDoctor} (Mevcut)</option>
                      )}
                      {masterDoctors.map(doc => (
                        <option key={doc} value={doc}>{doc}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">İSG Uzmanı</label>
                    <select
                      value={cSpecialist}
                      onChange={e => setCSpecialist(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none"
                    >
                      <option value="">Belirlenmedi</option>
                      {cSpecialist && !masterSpecialists.includes(cSpecialist) && cSpecialist !== 'Belirlenmedi' && (
                        <option value={cSpecialist}>{cSpecialist} (Mevcut)</option>
                      )}
                      {masterSpecialists.map(spec => (
                        <option key={spec} value={spec}>{spec}</option>
                      ))}
                    </select>
                  </div>

                  {/* Firma Portalı Şifresi */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Firma Portalı Giriş Şifresi (/sonuc adresinden TC ile sonuç sorgulamak için)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input 
                          type="text"
                          placeholder="Portal Giriş Şifresi (Örn: FIRMA4821)" 
                          value={cPortalPassword} 
                          onChange={e => setCPortalPassword(e.target.value)} 
                          className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none w-full pr-10 font-mono" 
                        />
                        <Key className="w-4 h-4 text-amber-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                      <button
                        type="button"
                        onClick={() => setCPortalPassword(generateSmartPassword(cName))}
                        className="px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Otomatik Şifre Üret</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Standart Tetkikler: Hangi tetkikler yapılacak? */}
                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-blue-400" />
                      <span>Firma Standart Tetkik Paketi (Sevk Açıldığında Otomatik Gelecek Tetkikler)</span>
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Seçili: {cSelectedExams.length} tetkik
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-56 overflow-y-auto custom-scrollbar p-1">
                     {exams.map(exam => {
                       const isChecked = cSelectedExams.includes(exam.name);
                       return (
                         <div 
                           key={exam.id}
                           onClick={() => toggleCompanyExam(exam.name)}
                           className={`cursor-pointer px-3 py-2 rounded-lg border flex items-center justify-between transition-all text-xs ${isChecked ? 'bg-blue-600/20 border-blue-500 text-blue-100 font-semibold' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
                         >
                           <span className="truncate mr-1.5">{exam.name}</span>
                           {isChecked && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                         </div>
                       );
                     })}
                  </div>
                </div>

                {/* Alt Meslekler / Birimler (Şube / Departman Bazlı Uzman, Hekim & Tetkik Paketi) */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-amber-400" />
                        <span>Alt Meslekler / Birimler (Örn: Mutfak, HK, Samanlı, Gıda)</span>
                      </label>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Seçilen alt kayda özel İSG uzmanı, hekim, tehlike sınıfı veya tetkik paketi tanımlayabilirsiniz. Boş bırakılan alanlar ana firmadan alınır.
                      </p>
                    </div>
                    {!isEditingSubUnit && (
                      <button
                        type="button"
                        onClick={() => {
                          resetSubUnitDraft();
                          setIsEditingSubUnit(true);
                        }}
                        className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Alt Meslek / Birim Ekle</span>
                      </button>
                    )}
                  </div>

                  {cSubUnits.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {cSubUnits.map(su => (
                        <div key={su.id} className="bg-slate-950/80 border border-slate-700/80 rounded-lg p-2.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                              <span>{su.name}</span>
                              {su.hazardClass && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
                                  {su.hazardClass}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                              {su.assignedSpecialist ? `Uzman: ${su.assignedSpecialist}` : 'Uzman: Ana Firma'} · {su.assignedDoctor ? `Hekim: ${su.assignedDoctor}` : 'Hekim: Ana Firma'}
                            </div>
                            {su.defaultExams && su.defaultExams.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {su.defaultExams.map((ex, i) => (
                                  <span key={i} className="text-[9px] px-1.5 py-0.5 bg-blue-500/15 text-blue-300 rounded border border-blue-500/30">{ex}</span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditSubUnit(su)}
                              className="p-1 text-slate-400 hover:text-amber-300 transition-colors"
                              title="Alt Kaydı Düzenle"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubUnit(su.id)}
                              className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                              title="Alt Kaydı Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {isEditingSubUnit && (
                    <div className="bg-slate-950 border border-amber-500/40 rounded-xl p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-300">
                          {editingSubUnitId ? 'Alt Meslek / Birim Düzenle' : 'Yeni Alt Meslek / Birim Tanımla'}
                        </span>
                        <button type="button" onClick={resetSubUnitDraft} className="text-xs text-slate-400 hover:text-white">Kapat</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Alt Meslek / Birim Adı *</label>
                          <input
                            type="text"
                            placeholder="Örn: Mutfak, HK, Samanlı, Gıda..."
                            value={suName}
                            onChange={e => setSuName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Tehlike Sınıfı (Opsiyonel)</label>
                          <select
                            value={suHazard}
                            onChange={e => setSuHazard(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">Ana Firma ile Aynı</option>
                            <option value={HazardClass.LESS}>Az Tehlikeli</option>
                            <option value={HazardClass.DANGEROUS}>Tehlikeli</option>
                            <option value={HazardClass.VERY_DANGEROUS}>Çok Tehlikeli</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Ödeme Yöntemi (Opsiyonel)</label>
                          <select
                            value={suPaymentMethod}
                            onChange={e => setSuPaymentMethod(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">Ana Firma ile Aynı</option>
                            <option value="CASH">Nakit</option>
                            <option value="POS">POS</option>
                            <option value="INVOICE">Fatura (Cari)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">İSG Uzmanı (Farklıysa Seçin)</label>
                          <select
                            value={suSpecialist}
                            onChange={e => setSuSpecialist(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">Ana Firma ile Aynı</option>
                            {suSpecialist && !masterSpecialists.includes(suSpecialist) && (
                              <option value={suSpecialist}>{suSpecialist}</option>
                            )}
                            {masterSpecialists.map(sp => (
                              <option key={sp} value={sp}>{sp}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">İşyeri Hekimi (Farklıysa Seçin)</label>
                          <select
                            value={suDoctor}
                            onChange={e => setSuDoctor(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">Ana Firma ile Aynı</option>
                            {suDoctor && !masterDoctors.includes(suDoctor) && (
                              <option value={suDoctor}>{suDoctor}</option>
                            )}
                            {masterDoctors.map(dr => (
                              <option key={dr} value={dr}>{dr}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Zorunlu Kurum (Opsiyonel)</label>
                          <select
                            value={suForcedInst}
                            onChange={e => setSuForcedInst(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">Ana Firma ile Aynı</option>
                            {institutions.map(inst => (
                              <option key={inst.id} value={inst.id}>{inst.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-semibold text-slate-300">Alt Kayda Özel Tetkik Paketi (Boş bırakılırsa ana firma paketi kullanılır)</span>
                          <span className="text-[10px] text-slate-400 font-mono">Seçili: {suExams.length}</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto custom-scrollbar p-1">
                          {exams.map(exam => {
                            const isChecked = suExams.includes(exam.name);
                            return (
                              <div
                                key={exam.id}
                                onClick={() => toggleSubUnitExam(exam.name)}
                                className={`cursor-pointer px-2.5 py-1.5 rounded border flex items-center justify-between text-[11px] transition-all ${
                                  isChecked
                                    ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-semibold'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                                }`}
                              >
                                <span className="truncate mr-1">{exam.name}</span>
                                {isChecked && <Check className="w-3 h-3 text-amber-400 shrink-0" />}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" onClick={resetSubUnitDraft} className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs">Vazgeç</button>
                        <button type="button" onClick={handleSaveSubUnit} className="px-3.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-bold">Alt Kaydı Ekle / Güncelle</button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Butonlar */}
                <div className="flex justify-end space-x-3 pt-2 border-t border-slate-800">
                  <button 
                    type="button" 
                    onClick={handleCancelEdit}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold flex items-center border border-slate-700 transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" /> Vazgeç
                  </button>
                  <button 
                    type="submit" 
                    className="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white px-6 py-2 rounded-lg text-xs font-bold shadow-lg shadow-orange-900/30 transition-all flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{editingCompanyId ? 'Değişiklikleri Kaydet' : 'Firmayı Kaydet'}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-slate-700">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Firma adı, hekim veya uzman ara..." 
                    value={companySearchQuery}
                    onChange={(e) => setCompanySearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
               </div>
            </div>

            {/* Company List Controls & Headers */}
            <div className="flex items-center justify-between">
               <div className="flex items-center space-x-3">
                 <button 
                   onClick={handleSelectAllCompanies}
                   className="flex items-center space-x-2 text-sm text-slate-400 hover:text-white transition-colors"
                 >
                    {selectedCompanyIds.length > 0 && selectedCompanyIds.length === companies.length ? (
                       <CheckSquare className="w-4 h-4 text-blue-500" />
                    ) : (
                       <Square className="w-4 h-4" />
                    )}
                    <span>Tümünü Seç</span>
                 </button>
                 <span className="text-sm text-slate-400">| Toplam {filteredCompanies.length} Firma</span>
               </div>
               
               {selectedCompanyIds.length > 0 && (
                 <button 
                   onClick={handleBulkDelete}
                   className="flex items-center space-x-2 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 text-red-400 rounded text-xs font-bold transition-all animate-pulse"
                 >
                   <Trash2 className="w-3.5 h-3.5" />
                   <span>Seçilenleri Sil ({selectedCompanyIds.length})</span>
                 </button>
               )}
            </div>

            {/* Company List */}
            <div className="space-y-3">
              {filteredCompanies.map(company => {
                const currentPwdValue = draftPasswords[company.id] !== undefined ? draftPasswords[company.id] : (company.portalPassword || '');
                const isModified = draftPasswords[company.id] !== undefined && draftPasswords[company.id] !== (company.portalPassword || '');
                return (
                <div key={company.id} className={`flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 border rounded-lg gap-4 transition-all ${selectedCompanyIds.includes(company.id) ? 'bg-blue-900/10 border-blue-500/50' : 'bg-slate-700/30 border-slate-700'}`}>
                  <div className="flex items-center space-x-4 w-full lg:w-auto">
                    {/* Checkbox */}
                    <div 
                      onClick={(e) => { e.stopPropagation(); handleToggleSelectCompany(company.id); }}
                      className="cursor-pointer text-slate-500 hover:text-blue-500"
                    >
                       {selectedCompanyIds.includes(company.id) ? <CheckSquare className="w-5 h-5 text-blue-500" /> : <Square className="w-5 h-5" />}
                    </div>

                    <div className="p-2 bg-slate-800 rounded hidden md:block">
                      <Building2 className="w-5 h-5 text-slate-400" />
                    </div>
                    
                    <div>
                      <h5 className="font-medium text-white flex flex-wrap items-center gap-1.5">
                        <span>{company.name}</span>
                        {company.defaultPaymentMethod === 'CASH' ? (
                          <span className="px-1.5 py-0.5 text-[10px] bg-emerald-900/30 text-emerald-400 border border-emerald-500/20 rounded uppercase">Nakit</span>
                        ) : company.defaultPaymentMethod === 'POS' ? (
                          <span className="px-1.5 py-0.5 text-[10px] bg-purple-900/30 text-purple-400 border border-purple-500/20 rounded uppercase">Pos</span>
                        ) : (
                          <span className="px-1.5 py-0.5 text-[10px] bg-blue-900/30 text-blue-400 border border-blue-500/20 rounded uppercase">Fatura</span>
                        )}
                        {company.forcedInstitutionId && (
                           <span className="px-1.5 py-0.5 text-[10px] bg-purple-900/30 text-purple-400 border border-purple-500/20 rounded uppercase flex items-center">
                             <MapPin className="w-3 h-3 mr-1" />
                             {institutions.find(i => i.id === company.forcedInstitutionId)?.name || 'Kurum'}
                           </span>
                        )}
                      </h5>
                      <p className="text-xs text-slate-400">{company.assignedDoctor} • {company.assignedSpecialist}</p>
                      {company.subUnits && company.subUnits.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {company.subUnits.map(su => (
                            <span
                              key={su.id}
                              title={`${su.name}${su.assignedSpecialist ? ' · ' + su.assignedSpecialist : ''}${su.assignedDoctor ? ' · ' + su.assignedDoctor : ''}`}
                              className="text-[10px] px-1.5 py-0.5 bg-amber-500/15 text-amber-300 rounded border border-amber-500/30 font-semibold"
                            >
                              {su.name}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {company.defaultExams.map((ex, i) => (
                           <span key={i} className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded border border-slate-600">{ex}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
                    {/* Inline Quick Password Input */}
                    <div className="flex items-center bg-slate-900/90 border border-slate-600 rounded-lg px-2 py-1 gap-1.5">
                      <Key className={`w-3.5 h-3.5 ${company.portalPassword ? 'text-amber-400' : 'text-slate-500'}`} />
                      <input
                        type="text"
                        placeholder="Portal şifresi..."
                        value={currentPwdValue}
                        onChange={e => setDraftPasswords(prev => ({ ...prev, [company.id]: e.target.value }))}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickSavePassword(company, currentPwdValue);
                          }
                        }}
                        className="bg-transparent text-xs font-mono text-white outline-none w-28 placeholder-slate-500"
                      />
                      {isModified ? (
                        <button
                          type="button"
                          onClick={() => handleQuickSavePassword(company, currentPwdValue)}
                          className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold transition-colors"
                        >
                          Kaydet
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const generated = generateSmartPassword(company.name);
                            handleQuickSavePassword(company, generated);
                          }}
                          className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded text-[10px] font-bold transition-colors"
                          title="Tek tıkla otomatik şifre oluştur ve kaydet"
                        >
                          Otomatik
                        </button>
                      )}
                      {company.portalPassword && (
                        <button
                          type="button"
                          onClick={() => handleCopyCompanyLoginInfo(company)}
                          className="p-1 text-slate-400 hover:text-sky-400 transition-colors"
                          title="Giriş linkini ve şifresini kopyala"
                        >
                          {copiedCompanyId === company.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      {savedCompanyId === company.id && (
                        <span className="text-[10px] font-bold text-emerald-400 px-1">✓</span>
                      )}
                    </div>

                    <span className="text-xs bg-slate-800 px-2 py-1 rounded border border-slate-600 text-slate-300">{company.hazardClass}</span>
                    <button 
                        type="button"
                        onClick={() => handleEditCompany(company)} 
                        className="px-3 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 border border-orange-500/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                        title="Fatura/Nakit ve Standart Tetkikleri Düzenle"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Tetkik Detaylarını Düzenle</span>
                    </button>
                    <button 
                        type="button"
                        onClick={() => {
                          if (window.confirm(`"${company.name}" firmasını sevk sisteminden silmek istediğinize emin misiniz?`)) {
                            onDeleteCompany(company.id);
                          }
                        }} 
                        className="text-slate-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded transition-colors"
                        title="Tetkik Ayarlarını Sıfırla"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )})}
            </div>
          </div>
        )}

        {activeTab === 'company_passwords' && (
          <div className="space-y-6">
            {/* Top Info & Bulk Action Header */}
            <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-blue-950/40 border border-amber-500/30 rounded-xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="p-3 bg-amber-500/20 border border-amber-500/30 rounded-xl text-amber-400 shrink-0">
                  <Key className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Firma Portal Şifre Yönetimi</span>
                    <span className="text-xs font-mono px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                      {companies.filter(c => !!c.portalPassword).length} / {companies.length} Firma Şifreli
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Listeden istediğiniz firmanın karşısına şifre yazıp <strong>Enter</strong> tuşuna basabilir veya <strong>"Otomatik Üret"</strong> butonuyla tek tıkla şifre atayabilirsiniz. <strong>"Bilgiyi Kopyala"</strong> butonuyla firma yetkilisine WhatsApp'tan göndereceğiniz hazır mesajı kopyalayabilirsiniz.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {companies.some(c => !c.portalPassword) && (
                  <button
                    type="button"
                    onClick={() => {
                      const withoutPwd = companies.filter(c => !c.portalPassword);
                      if (!window.confirm(`Şifresi olmayan ${withoutPwd.length} firmaya otomatik şifre oluşturulsun mu?`)) return;
                      withoutPwd.forEach(c => {
                        onUpdateCompany({ ...c, portalPassword: generateSmartPassword(c.name) });
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md shadow-amber-500/20"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Şifresiz Firmalara Otomatik Ata ({companies.filter(c => !c.portalPassword).length})</span>
                  </button>
                )}
                <a
                  href="/sonuc"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition-all shadow-md shadow-blue-600/20"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Sonuç Portalını Aç (/sonuc)</span>
                </a>
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Firma adı veya mevcut şifre ile ara..."
                  value={pwdSearchQuery}
                  onChange={e => setPwdSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
              <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700 gap-1">
                <button
                  type="button"
                  onClick={() => setPwdFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${pwdFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  Tümü ({companies.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPwdFilter('has_pwd')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${pwdFilter === 'has_pwd' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-slate-400 hover:text-white'}`}
                >
                  Şifreli ({companies.filter(c => !!c.portalPassword).length})
                </button>
                <button
                  type="button"
                  onClick={() => setPwdFilter('no_pwd')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${pwdFilter === 'no_pwd' ? 'bg-slate-700 text-slate-200' : 'text-slate-400 hover:text-white'}`}
                >
                  Şifresiz ({companies.filter(c => !c.portalPassword).length})
                </button>
              </div>
            </div>

            {/* Companies Password Table/List */}
            <div className="space-y-2.5">
              {companies
                .filter(c => {
                  if (pwdFilter === 'has_pwd' && !c.portalPassword) return false;
                  if (pwdFilter === 'no_pwd' && c.portalPassword) return false;
                  if (!pwdSearchQuery.trim()) return true;
                  return turkishIncludes(c.name, pwdSearchQuery) || turkishIncludes(c.portalPassword || '', pwdSearchQuery);
                })
                .map(company => {
                  const currentVal = draftPasswords[company.id] !== undefined ? draftPasswords[company.id] : (company.portalPassword || '');
                  const isDirty = draftPasswords[company.id] !== undefined && draftPasswords[company.id] !== (company.portalPassword || '');
                  return (
                    <div
                      key={company.id}
                      className={`flex flex-col md:flex-row items-start md:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                        company.portalPassword
                          ? 'bg-slate-900/70 border-amber-500/30'
                          : 'bg-slate-900/30 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${company.portalPassword ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">{company.name}</h4>
                          <p className="text-xs text-slate-400">
                            {company.portalPassword ? (
                              <span className="text-emerald-400 font-medium">● Aktif Portal Şifresi: <strong className="font-mono text-amber-300">{company.portalPassword}</strong></span>
                            ) : (
                              <span className="text-slate-500">Henüz şifre belirlenmedi</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                        <div className="relative flex-1 md:flex-initial">
                          <input
                            type="text"
                            placeholder="Şifre yazın..."
                            value={currentVal}
                            onChange={e => setDraftPasswords(prev => ({ ...prev, [company.id]: e.target.value }))}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleQuickSavePassword(company, currentVal);
                              }
                            }}
                            className="w-full md:w-44 bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-lg px-3 py-2 text-sm font-mono text-white outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickSavePassword(company, currentVal)}
                          disabled={!isDirty && !currentVal}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                            savedCompanyId === company.id
                              ? 'bg-emerald-600 text-white'
                              : isDirty
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {savedCompanyId === company.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Kaydedildi</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5" />
                              <span>Kaydet</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const autoPwd = generateSmartPassword(company.name);
                            handleQuickSavePassword(company, autoPwd);
                          }}
                          className="px-3 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                          title="Otomatik şifre oluştur ve anında kaydet"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Otomatik Üret</span>
                        </button>

                        {company.portalPassword && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopyCompanyLoginInfo(company)}
                              className="px-3 py-2 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                              title="WhatsApp/Mail için giriş mesajını kopyala"
                            >
                              {copiedCompanyId === company.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span className="text-emerald-400">Kopyalandı!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Bilgiyi Kopyala</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleQuickSavePassword(company, '')}
                              className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                              title="Şifreyi Kaldır"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        
        {activeTab === 'whatsapp' && (
          <div className="space-y-6 max-w-2xl">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-sm">
               <div className="flex items-center space-x-3 mb-6">
                 <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
                    <Smartphone className="w-6 h-6" />
                 </div>
                 <div>
                    <h3 className="text-lg font-bold text-white">WhatsApp Web Bağlantısı</h3>
                    <p className="text-sm text-slate-400">Sistemin arka planda otomatik mesaj gönderebilmesi için telefonunuzu bağlayın.</p>
                 </div>
               </div>
               
               <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 text-center flex flex-col items-center">
                  {waReady ? (
                      <div className="space-y-4">
                          <div className="w-20 h-20 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
                              <Check className="w-10 h-10" />
                          </div>
                          <h4 className="text-xl font-bold text-emerald-400">WhatsApp Bağlı</h4>
                          <p className="text-slate-400 text-sm">Sistem aktif olarak mesaj gönderebilir durumda.</p>
                          <button onClick={handleWaLogout} className="mt-4 px-6 py-2 bg-red-600/20 text-red-500 hover:bg-red-600/30 rounded-lg font-medium transition-colors">
                              Bağlantıyı Kes
                          </button>
                      </div>
                  ) : waQr ? (
                      <div className="space-y-4">
                          <h4 className="text-md font-bold text-white">QR Kodu Okutun</h4>
                          <p className="text-slate-400 text-sm max-w-sm mx-auto">WhatsApp uygulamasını açın, "Bağlı Cihazlar" menüsünden "Cihaz Bağla" diyerek bu QR kodu okutun.</p>
                          <div className="p-4 bg-white rounded-xl inline-block mt-4">
                              <QRCodeSVG value={waQr} size={250} level="H" />
                          </div>
                      </div>
                  ) : (
                      <div className="space-y-4">
                          <div className="w-12 h-12 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin mx-auto"></div>
                          <p className="text-slate-400">WhatsApp başlatılıyor veya QR kod bekleniyor...</p>
                      </div>
                  )}
               </div>
            </div>
          </div>
        )}

        {activeTab === 'institutions' && (
          <div className="space-y-8">
             <form onSubmit={handleInstitutionSubmit} className="bg-slate-900/30 p-4 rounded-lg border border-slate-700 space-y-4">
                <h4 className="text-sm font-bold text-white flex items-center">
                  {editingInstitutionId ? <Edit2 className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  {editingInstitutionId ? 'Sağlık Kurumunu Düzenle' : 'Sağlık Kurumu Ekle'}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <input required placeholder="Kurum Adı (Örn: Merkez Hastanesi)" value={iName} onChange={e => setIName(e.target.value)} className="bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                   <input placeholder="Telefon / İletişim" value={iPhone} onChange={e => setIPhone(e.target.value)} className="bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                   <input placeholder="Detaylı Adres Tarifi" value={iAddress} onChange={e => setIAddress(e.target.value)} className="bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                   <input placeholder="Konum Linki (Google Maps vb.)" value={iLocationUrl} onChange={e => setILocationUrl(e.target.value)} className="bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                   
                   <div className="md:col-span-2 mt-4 space-y-3 border-t border-slate-700/50 pt-4">
                     <label className="flex items-center space-x-2 cursor-pointer bg-slate-900/50 p-3 rounded-lg border border-slate-700 hover:bg-slate-800 transition-colors">
                       <input 
                         type="checkbox" 
                         checked={iSendWhatsapp}
                         onChange={(e) => setISendWhatsapp(e.target.checked)}
                         className="w-4 h-4 rounded border-slate-600 text-blue-600 focus:ring-blue-500 bg-slate-800"
                       />
                       <div className="flex flex-col">
                         <span className="text-sm font-bold text-slate-200">Personel Telefonuna WhatsApp Mesajı Gönder (Web)</span>
                         <span className="text-xs text-slate-400">Bu kurum seçilip sevk kaydedildiğinde, doğrudan WhatsApp Web'e yönlendirerek konum ve sevk bilgisini atmaya yarar.</span>
                       </div>
                     </label>
                     
                     {iSendWhatsapp && (
                       <div className="pl-6">
                         <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">WhatsApp Mesaj Taslağı</label>
                         <textarea 
                           value={iWhatsappTemplate}
                           onChange={(e) => setIWhatsappTemplate(e.target.value)}
                           className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-slate-200 text-sm focus:ring-blue-500 outline-none min-h-[80px]"
                           placeholder="Değişkenler: {hasta_adi}, {tc_kimlik}, {dogum_tarihi}, {dogum_tarihi_bitisik}, {kurum_adi}, {konum_linki}"
                         />
                         <p className="text-xs text-slate-500 mt-1">Kullanılabilecek Değişkenler: <strong>{'{hasta_adi}'}</strong>, <strong>{'{tc_kimlik}'}</strong>, <strong>{'{dogum_tarihi}'}</strong>, <strong>{'{dogum_tarihi_bitisik}'}</strong>, <strong>{'{kurum_adi}'}</strong>, <strong>{'{konum_linki}'}</strong></p>
                       </div>
                     )}

                     {/* PORTAL ENTEGRASYONU */}
                     <div className="mt-6 pt-4 border-t border-slate-700">
                        <h4 className="text-sm font-semibold text-slate-300 mb-4 flex items-center">PDF Bot Entegrasyonu</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div>
                              <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Yazılım Altyapısı</label>
                              <select value={iPortalType} onChange={(e:any) => setIPortalType(e.target.value)} className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-slate-200 text-sm focus:ring-blue-500 outline-none">
                                <option value="NONE">Bot Kullanma (Manuel)</option>
                                <option value="VETA">Yönetim Akademi (Veta)</option>
                                <option value="INFOMED">Infomed (Burverta vb.)</option>
                              </select>
                           </div>
                           {iPortalType !== 'NONE' && (
                             <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Portal Giriş Linki</label>
                                <input type="text" value={iPortalUrl} onChange={e => setIPortalUrl(e.target.value)} placeholder="https://..." className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-slate-200 text-sm focus:ring-blue-500 outline-none" />
                             </div>
                           )}
                           {iPortalType !== 'NONE' && (
                             <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Kullanıcı Adı</label>
                                <input type="text" value={iPortalUsername} onChange={e => setIPortalUsername(e.target.value)} className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-slate-200 text-sm focus:ring-blue-500 outline-none" />
                             </div>
                           )}
                           {iPortalType !== 'NONE' && (
                             <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Şifre</label>
                                <input type="password" value={iPortalPassword} onChange={e => setIPortalPassword(e.target.value)} className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-slate-200 text-sm focus:ring-blue-500 outline-none" />
                             </div>
                           )}
                        </div>
                     </div>
                   </div>
                </div>
                <div className="flex justify-end space-x-3">
                  {editingInstitutionId && (
                    <button type="button" onClick={handleCancelInstitutionEdit} className="text-slate-400 hover:text-white px-4 py-2 rounded text-sm">Vazgeç</button>
                  )}
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm">
                    {editingInstitutionId ? 'Güncelle' : 'Ekle'}
                  </button>
                </div>
             </form>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {institutions.map(inst => (
                 <div key={inst.id} className="flex items-center justify-between p-4 bg-slate-700/30 border border-slate-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                       <div className="p-2 bg-purple-500/10 rounded">
                         <MapPin className="w-5 h-5 text-purple-500" />
                       </div>
                       <div>
                         <h5 className="font-medium text-white text-sm">{inst.name}</h5>
                         <p className="text-xs text-slate-400">{inst.phone}</p>
                         {inst.address && <p className="text-xs text-slate-500 mt-1 line-clamp-1">{inst.address}</p>}
                           {inst.portalType && inst.portalType !== 'NONE' && (
                               <button onClick={() => handleTestScrape(inst.id)} className="mt-2 text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition-colors">
                                   Test: Son 10'u Çek
                               </button>
                           )}

                       </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button onClick={() => handleEditInstitution(inst)} className="text-slate-500 hover:text-blue-400 p-1.5 hover:bg-blue-500/10 rounded transition-colors" title="Düzenle">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => onDeleteInstitution(inst.id)} className="text-slate-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded transition-colors" title="Sil">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                 </div>
               ))}
               {institutions.length === 0 && <p className="text-slate-500 text-sm col-span-2 text-center py-4">Kayıtlı kurum bulunamadı.</p>}
             </div>
          </div>
        )}

        {activeTab === 'exams' && (
          <div className="space-y-6">
             <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 text-xs text-blue-300 leading-relaxed flex items-start gap-2.5">
                <Sliders className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                   <strong>İpucu:</strong> Tetkiklerin adını, kodunu, satış fiyatını veya maliyetini doğrudan altısıra listesindeki kutulara tıklayarak güncelleyebilirsiniz. Yapılan değişiklikler otomatik kaydedilecektir. Tetkik ismi güncellendiğinde, o tetkiki varsayılan olarak kullanan firmalar ile geçmiş sevk kayıtlarındaki tetkik isimleri de veri bütünlüğünü korumak için otomatik olarak güncellenecektir.
                </div>
             </div>

            {/* Add Exam Form */}
            <form onSubmit={handleAddExam} className="bg-slate-900/30 p-4 rounded-lg border border-slate-700 space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center">
                <Plus className="w-4 h-4 mr-2" /> Yeni Tetkik Ekle
              </h4>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="w-full md:w-24">
                   <input required placeholder="Kod (101)" value={eCode} onChange={e => setECode(e.target.value)} className="w-full bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                </div>
                <input required placeholder="Tetkik Adı (Örn: Portör)" value={eName} onChange={e => setEName(e.target.value)} className="flex-1 bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                <input required type="number" placeholder="Satış (TL)" value={ePrice} onChange={e => setEPrice(e.target.value)} className="w-full md:w-32 bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                <input type="number" placeholder="Maliyet (TL)" value={eCost} onChange={e => setECost(e.target.value)} className="w-full md:w-32 bg-slate-800 border-slate-600 rounded px-3 py-2 text-white text-sm focus:ring-blue-500 outline-none" />
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm whitespace-nowrap">Ekle</button>
              </div>
            </form>

            {/* Exam List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map(exam => (
                <div key={exam.id} className="flex items-center justify-between p-4 bg-slate-700/30 border border-slate-700 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="px-2 py-1 bg-slate-800 rounded border border-slate-600 text-xs text-blue-400 font-mono">
                       {exam.code}
                    </div>
                    <div className="flex-1 min-w-0">
                       <input 
                           type="text" 
                           defaultValue={exam.name} 
                           onBlur={(e) => handleUpdateExamField(exam.id, 'name', e.target.value)}
                           onKeyDown={(e) => {
                             if (e.key === 'Enter') {
                               handleUpdateExamField(exam.id, 'name', (e.target as HTMLInputElement).value);
                               (e.target as HTMLInputElement).blur();
                             }
                           }}
                           title="Tetkik adını değiştirmek için buraya tıklayıp yazabilirsiniz"
                           className="bg-transparent border-b border-transparent hover:border-slate-500 hover:bg-slate-800/40 focus:border-blue-500 focus:bg-slate-800 text-sm font-medium text-white px-1.5 py-0.5 rounded outline-none w-full transition-all"
                       />
                       <span className="text-[10px] text-slate-500 block pl-1.5">Maliyet: {exam.cost ? `₺${exam.cost}` : '-'}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="flex flex-col space-y-1 items-end">
                        <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]">Satış ₺</span>
                        <input 
                            type="number" 
                            defaultValue={exam.price} 
                            onBlur={(e) => handleUpdateExamField(exam.id, 'price', e.target.value)}
                            className="w-20 pl-8 pr-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs text-white text-right focus:border-blue-500 outline-none"
                        />
                        </div>
                        <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-red-500/50 text-[10px]">Mal. ₺</span>
                        <input 
                            type="number" 
                            defaultValue={exam.cost || 0} 
                            onBlur={(e) => handleUpdateExamField(exam.id, 'cost', e.target.value)}
                            className="w-20 pl-8 pr-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs text-slate-400 text-right focus:border-red-500 outline-none"
                        />
                        </div>
                    </div>
                    <button onClick={() => onDeleteExam(exam.id)} className="text-slate-500 hover:text-red-400 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="space-y-6 max-w-4xl">
             {/* SECTION 1: MANUAL BACKUP */}
             <div className="bg-slate-900/40 p-6 rounded-lg border border-slate-700">
                <div className="flex items-center mb-4">
                   <div className="p-2 bg-emerald-500/10 rounded mr-3">
                      <Database className="w-5 h-5 text-emerald-500" />
                   </div>
                   <h3 className="text-lg font-bold text-white">Yerel Manuel Yedekleme</h3>
                </div>
                
                <p className="text-slate-400 text-sm mb-6">
                   Sistemdeki tüm verileri (firmalar, tetkikler, kurumlar, kasa hareketleri vb.) JSON formatında bilgisayarınıza indirebilir veya daha önce aldığınız bir manuel yedeği sisteme doğrudan geri yükleyebilirsiniz.
                </p>

                <div className="flex flex-wrap gap-4 mt-6">
                    <button 
                        onClick={handleDownloadBackup}
                        className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white px-5 py-3 rounded-lg text-sm font-bold transition-colors shadow-lg cursor-pointer"
                    >
                        <Download className="w-4 h-4" />
                        <span>Tüm Verileri Bilgisayara İndir</span>
                    </button>
                    
                    <label className="flex items-center justify-center space-x-2 bg-orange-600 hover:bg-orange-500 border border-orange-500/50 text-white px-5 py-3 rounded-lg text-sm font-bold transition-colors shadow-lg shadow-orange-900/20 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Dosyadan Geri Yükle</span>
                        <input 
                            type="file" 
                            accept=".json" 
                            className="hidden" 
                            ref={backupInputRef}
                            onChange={handleRestoreBackup}
                        />
                    </label>
                </div>

                <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 text-red-100 shrink-0 mt-0.5" />
                    <div>
                        <h4 className="text-sm font-bold text-red-400">Önemli Uyarı</h4>
                        <p className="text-xs text-red-300 mt-1 leading-relaxed">
                            Yedeği geri yüklediğinizde <strong>mevcut sistemdeki tüm veriler tamamen silinir</strong> ve yerine yeni dosyadaki veriler yazılır. Bu işlem geri alınamaz.
                        </p>
                    </div>
                </div>
             </div>

             {/* SECTION 2: TELEGRAM BOT NOTIFICATION INTEGRATION */}
             <div className="bg-slate-900/40 p-6 rounded-lg border border-slate-700">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center">
                      <div className="p-2 bg-sky-500/10 rounded mr-3">
                         <Send className="w-5 h-5 text-sky-400" />
                      </div>
                      <div>
                         <h3 className="text-lg font-bold text-white flex items-center">
                            Telegram Bot Bildirim Entegrasyonu
                            <span className="ml-2 text-xs text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full font-normal border border-sky-500/20">Anlık Raporlama</span>
                         </h3>
                      </div>
                   </div>
                   
                   <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                         type="checkbox" 
                         className="sr-only peer" 
                         checked={isTelegramEnabled}
                         onChange={(e) => setIsTelegramEnabled(e.target.checked)}
                      />
                      <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-500 peer-checked:after:bg-white"></div>
                      <span className="ml-2 text-xs font-semibold text-slate-300">
                         {isTelegramEnabled ? 'Aktif' : 'Deaktif'}
                      </span>
                   </label>
                </div>

                <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                   Her sevk (tetkik) işlemi yapıldığında veya güncellendiğinde tüm sevk detaylarını (çalışan, firma, sevk edilen tetkikler vb.) anında özel Telegram botunuza bildirim olarak gönderin.
                </p>

                <form onSubmit={handleSaveTelegramSettings} className="space-y-4">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <label className="text-xs font-bold text-slate-300 block">Telegram Bot Token (API Token)</label>
                         <input
                            type="text"
                            placeholder="Örn: 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all placeholder-slate-600 font-mono"
                            value={telegramBotToken}
                            onChange={(e) => setTelegramBotToken(e.target.value)}
                         />
                      </div>

                      <div className="space-y-2">
                         <label className="text-xs font-bold text-slate-300 block">Alıcı Sohbet Kimliği (Chat ID veya Grup ID)</label>
                         <input
                            type="text"
                            placeholder="Örn: 987654321 veya -100123456789"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all placeholder-slate-600 font-mono"
                            value={telegramChatId}
                            onChange={(e) => setTelegramChatId(e.target.value)}
                         />
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
                      <div className="space-y-2">
                         <label className="text-xs font-bold text-slate-300 block flex items-center">
                            <Clock className="w-3.5 h-3.5 text-sky-400 mr-1.5" />
                            Otomatik Raporlama Periyodu - 1
                         </label>
                         <select
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all cursor-pointer"
                            value={telegramReportPeriod}
                            onChange={(e) => setTelegramReportPeriod(e.target.value as 'none' | 'daily' | 'weekly' | 'monthly_custom')}
                         >
                            <option value="none">Otomatik Rapor Gönderme (Devre Dışı)</option>
                            <option value="daily">Günlük Excel Raporu Gönder</option>
                            <option value="weekly">Haftalık Excel Raporu Gönder (Her Pazar)</option>
                            <option value="monthly_custom">Özel Aylık Periyot Raporu Gönder (Belirli Günler Arası)</option>
                         </select>
                      </div>

                      {telegramReportPeriod !== 'none' && (
                         <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-300 block flex items-center">
                               <Clock className="w-3.5 h-3.5 text-sky-400 mr-1.5" />
                               Rapor Gönderim Saati - 1
                            </label>
                            <select
                               className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all cursor-pointer font-mono"
                               value={telegramReportHour}
                               onChange={(e) => setTelegramReportHour(parseInt(e.target.value, 10))}
                            >
                               {Array.from({ length: 24 }).map((_, i) => (
                                  <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                               ))}
                            </select>
                         </div>
                      )}
                   </div>
                   <p className="text-slate-500 text-[10px] leading-relaxed mt-1 block">
                      * Otomatik raporlama aktif edildiğinde, sistem o döneme ait sevk kayıtlarını ve kasa hareketlerini özetleyen detaylı bir Excel (.xlsx) belgesini Telegram botu üzerinden otomatik olarak gönderir.
                   </p>

                    {telegramReportPeriod === 'monthly_custom' && (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
                          <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-300 block">
                                Dönem Başlangıç Günü (Her Ayın Günü)
                             </label>
                             <div className="flex items-center space-x-2">
                                <input
                                   type="number"
                                   min={1}
                                   max={28}
                                   className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all font-mono"
                                   value={telegramCustomReportStartDay}
                                   onChange={(e) => {
                                      let val = parseInt(e.target.value, 10);
                                      if (isNaN(val)) val = 20;
                                      if (val < 1) val = 1;
                                      if (val > 28) val = 28;
                                      setTelegramCustomReportStartDay(val);
                                   }}
                                />
                                <span className="text-slate-400 text-xs shrink-0">. Günü</span>
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-300 block">
                                Dönem Bitiş Günü (Her Ayın Günü)
                             </label>
                             <div className="flex items-center space-x-2">
                                <input
                                   type="number"
                                   min={1}
                                   max={28}
                                   className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all font-mono"
                                   value={telegramCustomReportEndDay}
                                   onChange={(e) => {
                                      let val = parseInt(e.target.value, 10);
                                      if (isNaN(val)) val = 19;
                                      if (val < 1) val = 1;
                                      if (val > 28) val = 28;
                                      setTelegramCustomReportEndDay(val);
                                   }}
                                />
                                <span className="text-slate-400 text-xs shrink-0">. Günü</span>
                             </div>
                          </div>
                          <p className="col-span-1 md:col-span-2 text-[10px] text-slate-400 leading-relaxed">
                             Bu ayar ile her ayın belirtilen günlerinde otomatik olarak, bir önceki ayın <b>{telegramCustomReportStartDay}.</b> günü ile bu ayın <b>{telegramCustomReportEndDay}.</b> günü arasındaki tüm kayıtları kapsayan Excel raporu gönderilecektir. (Örn: her ayın {telegramCustomReportStartDay}'sinden diğer ayın {telegramCustomReportEndDay}'sine).
                          </p>
                       </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
                       <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-300 block flex items-center">
                             <Clock className="w-3.5 h-3.5 text-sky-400 mr-1.5" />
                             Otomatik Excel Raporlama Periyodu - 2
                          </label>
                          <select
                             className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all cursor-pointer"
                             value={telegramReportPeriod2}
                             onChange={(e) => setTelegramReportPeriod2(e.target.value as 'none' | 'daily' | 'weekly' | 'monthly_custom')}
                          >
                             <option value="none">Otomatik Rapor Gönderme (Devre Dışı)</option>
                             <option value="daily">Günlük Excel Raporu Gönder</option>
                             <option value="weekly">Haftalık Excel Raporu Gönder (Her Pazar)</option>
                             <option value="monthly_custom">Özel Aylık Periyot Raporu Gönder (Belirli Günler Arası)</option>
                          </select>
                       </div>

                       {telegramReportPeriod2 !== 'none' && (
                          <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-300 block flex items-center">
                                <Clock className="w-3.5 h-3.5 text-sky-400 mr-1.5" />
                                Rapor Gönderim Saati - 2
                             </label>
                             <select
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all cursor-pointer font-mono"
                                value={telegramReportHour2}
                                onChange={(e) => setTelegramReportHour2(parseInt(e.target.value, 10))}
                             >
                                {Array.from({ length: 24 }).map((_, i) => (
                                   <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                                ))}
                             </select>
                          </div>
                       )}
                    </div>
                    <p className="text-slate-500 text-[10px] leading-relaxed mt-1 block">
                       * İkinci bir bağımsız raporlama periyodu tanımlayarak (örneğin hem haftalık hem aylık) aynı anda iki farklı periyotta rapor alabilirsiniz.
                    </p>

                    {telegramReportPeriod2 === 'monthly_custom' && (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
                          <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-300 block">
                                Dönem Başlangıç Günü - 2 (Her Ayın Günü)
                             </label>
                             <div className="flex items-center space-x-2">
                                <input
                                   type="number"
                                   min={1}
                                   max={28}
                                   className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all font-mono"
                                   value={telegramCustomReportStartDay2}
                                   onChange={(e) => {
                                      let val = parseInt(e.target.value, 10);
                                      if (isNaN(val)) val = 20;
                                      if (val < 1) val = 1;
                                      if (val > 28) val = 28;
                                      setTelegramCustomReportStartDay2(val);
                                   }}
                                />
                                <span className="text-slate-400 text-xs shrink-0">. Günü</span>
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-300 block">
                                Dönem Bitiş Günü - 2 (Her Ayın Günü)
                             </label>
                             <div className="flex items-center space-x-2">
                                <input
                                   type="number"
                                   min={1}
                                   max={28}
                                   className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-sky-500 outline-none transition-all font-mono"
                                   value={telegramCustomReportEndDay2}
                                   onChange={(e) => {
                                      let val = parseInt(e.target.value, 10);
                                      if (isNaN(val)) val = 19;
                                      if (val < 1) val = 1;
                                      if (val > 28) val = 28;
                                      setTelegramCustomReportEndDay2(val);
                                   }}
                                />
                                <span className="text-slate-400 text-xs shrink-0">. Günü</span>
                             </div>
                          </div>
                          <p className="col-span-1 md:col-span-2 text-[10px] text-slate-400 leading-relaxed">
                             Bu ayar ile her ayın belirtilen günlerinde otomatik olarak, bir önceki ayın <b>{telegramCustomReportStartDay2}.</b> günü ile bu ayın <b>{telegramCustomReportEndDay2}.</b> günü arasındaki tüm kayıtları kapsayan Excel raporu gönderilecektir. (Örn: her ayın {telegramCustomReportStartDay2}'sinden diğer ayın {telegramCustomReportEndDay2}'sine).
                          </p>
                       </div>
                    )}

                   <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
                      <p className="font-semibold text-slate-300">💡 Nasıl Kurulur?</p>
                      <p>1. Telegram'da <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">@BotFather</a> araması yapın ve <code className="bg-slate-900 px-1 py-0.5 rounded text-sky-300 font-mono">/newbot</code> komutuyla bir bot oluşturup <b>Token</b> değerini kopyalayın.</p>
                      <p>2. Botunuza <code className="bg-slate-900 px-1 py-0.5 rounded text-sky-300 font-mono">/start</code> deyin veya kurye bildirim botunu bir gruba ekleyin.</p>
                      <p>3. Kendi Chat ID'nizi veya Grubun Chat ID'sini öğrenmek için <a href="https://t.me/userinfobot" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">@userinfobot</a> gibi bir botu kullanın.</p>
                   </div>

                   <div className="flex justify-between items-center pt-2">
                      <button
                         type="button"
                         onClick={handleTestTelegramBot}
                         className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 hover:text-sky-300 px-4 py-2 rounded-lg font-bold transition-all cursor-pointer flex items-center space-x-2"
                      >
                         <Bell className="w-4 h-4" />
                         <span>Telegram Botu Test Et</span>
                      </button>

                      <button
                         type="submit"
                         className="bg-sky-600 hover:bg-sky-500 text-white font-bold px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer flex items-center space-x-2"
                      >
                         <Save className="w-4 h-4" />
                         <span>Telegram Ayarlarını Kaydet</span>
                      </button>
                   </div>
                </form>

                {telegramTestStatus.type !== 'idle' && (
                   <div className={`mt-3 p-3 rounded text-xs leading-relaxed ${
                      telegramTestStatus.type === 'success' 
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
                      : telegramTestStatus.type === 'loading'
                      ? 'bg-sky-500/10 border border-sky-500/20 text-sky-400'
                      : 'bg-red-500/10 border border-red-500/30 text-red-400'
                   }`}>
                      {telegramTestStatus.type === 'loading' && <RefreshCw className="inline-block w-3.5 h-3.5 animate-spin mr-2" />}
                      {telegramTestStatus.message}
                   </div>
                )}

                {/* SECTION: INSTANT EXCEL REPORT SENDING */}
                <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
                   <div className="flex items-center space-x-2">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                      <h4 className="text-sm font-bold text-white">Anlık Excel Raporu Gönder (Şimdi Raporla)</h4>
                   </div>
                   <p className="text-slate-400 text-xs leading-relaxed">
                      Sistemdeki tüm sevk hareketleri, tetkik ücretleri ve kasa durumunu anlık olarak derleyip bir Excel belgesi (.xlsx) olarak Telegram botunuza gönderin:
                   </p>

                   <div className="flex flex-wrap gap-2">
                      <button
                         type="button"
                         onClick={() => handleSendTelegramReportNow('daily')}
                         disabled={telegramSendStatus.type === 'loading'}
                         className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                      >
                         <FileSpreadsheet className="w-3.5 h-3.5" />
                         <span>Günlük Raporu Gönder</span>
                      </button>

                      <button
                         type="button"
                         onClick={() => handleSendTelegramReportNow('weekly')}
                         disabled={telegramSendStatus.type === 'loading'}
                         className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                      >
                         <FileSpreadsheet className="w-3.5 h-3.5" />
                         <span>Haftalık Raporu Gönder</span>
                      </button>

                      <button
                         type="button"
                         onClick={() => handleSendTelegramReportNow('monthly_custom')}
                          disabled={telegramSendStatus.type === 'loading'}
                          className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                       >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Özel Aylık Raporu Gönder ({telegramCustomReportStartDay}'den {telegramCustomReportEndDay}'ye)</span>
                       </button>

                       <button
                          type="button"
                          onClick={() => handleSendTelegramReportNow('all')}
                         disabled={telegramSendStatus.type === 'loading'}
                         className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                      >
                         <FileSpreadsheet className="w-3.5 h-3.5" />
                         <span>Tüm Zamanlar Raporunu Gönder</span>
                      </button>
                   </div>

                   {telegramSendStatus.type !== 'idle' && (
                      <div className={`p-3 rounded text-xs leading-relaxed ${
                         telegramSendStatus.type === 'success' 
                         ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
                         : telegramSendStatus.type === 'loading'
                         ? 'bg-sky-500/10 border border-sky-500/20 text-sky-400'
                         : 'bg-red-500/10 border border-red-500/30 text-red-400'
                      }`}>
                         {telegramSendStatus.type === 'loading' && <RefreshCw className="inline-block w-3.5 h-3.5 animate-spin mr-2" />}
                         {telegramSendStatus.message}
                      </div>
                   )}
                </div>
             </div>


          </div>
        )}

        {activeTab === 'odeal' && (
          <div className="space-y-6 max-w-2xl">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-sm">
               <div className="flex items-center space-x-3 mb-6">
                 <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <span className="text-emerald-400 font-bold text-lg">Ö</span>
                 </div>
                 <div>
                    <h3 className="text-lg font-bold text-white">Ödeal Fiziki POS Entegrasyonu</h3>
                    <p className="text-sm text-slate-400">POS cihazından otomatik tahsilat ayarları.</p>
                 </div>
               </div>

               <form onSubmit={handleSaveOdealSettings} className="space-y-6">
                 {/* Toggle */}
                 <div className="flex items-center p-4 bg-slate-800 rounded-lg border border-slate-600">
                    <input 
                      type="checkbox" 
                      id="odealEnabled"
                      checked={odealEnabled}
                      onChange={(e) => setOdealEnabled(e.target.checked)}
                      className="w-5 h-5 rounded border-slate-600 text-emerald-600 focus:ring-emerald-500 bg-slate-900 mr-3"
                    />
                    <div>
                      <label htmlFor="odealEnabled" className="text-base font-bold text-white cursor-pointer block">POS Entegrasyonunu Aktif Et</label>
                      <p className="text-xs text-slate-400 mt-1">Kapalıysa sistem POS'a sepet göndermez.</p>
                    </div>
                 </div>

                 {/* Credentials */}
                 <div className="space-y-4 p-4 bg-slate-800 rounded-lg border border-slate-600">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Merchant Key (Üye İşyeri Anahtarı)</label>
                      <input 
                        type="text" 
                        value={odealMerchantKey} 
                        onChange={(e) => setOdealMerchantKey(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-500 rounded text-white focus:ring-blue-500 outline-none" 
                        placeholder="Örn: 5x8d..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Secret Key (Gizli Anahtar)</label>
                      <input 
                        type="password" 
                        value={odealSecretKey} 
                        onChange={(e) => setOdealSecretKey(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-500 rounded text-white focus:ring-blue-500 outline-none" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Cihaz Kodu (Device Key)</label>
                      <input 
                        type="text" 
                        value={odealDeviceKey} 
                        onChange={(e) => setOdealDeviceKey(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-500 rounded text-white focus:ring-blue-500 outline-none" 
                        placeholder="Örn: POS-01"
                      />
                    </div>
                 </div>

                 <button type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition-colors">
                   Ayarları Kaydet
                 </button>
               </form>

               {/* Profile Update Tools */}
               <div className="mt-8 pt-6 border-t border-slate-700">
                  <h4 className="text-white font-bold mb-4">Cihaz Modu (Profil) Yönetimi</h4>
                  <p className="text-sm text-slate-400 mb-4">Fiziki POS cihazını bilgisayardan entegre çalışacak duruma getirebilir veya eski (bağımsız) haline döndürebilirsiniz. (Not: Merchant Key ve Secret Key yukarıda kayıtlı olmalıdır)</p>
                  
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={() => handleToggleOdealProfile('EXTERNAL_DEVICE_TO_DEVICE')}
                      className="flex-1 py-3 px-4 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/50 text-blue-300 hover:text-white rounded-lg font-bold transition-colors text-sm"
                      type="button"
                    >
                      D2D (Entegrasyon) Moduna Al
                    </button>
                    <button 
                      onClick={() => handleToggleOdealProfile('INTERNAL_BASKET')}
                      className="flex-1 py-3 px-4 bg-slate-700 hover:bg-slate-600 border border-slate-500 text-slate-200 hover:text-white rounded-lg font-bold transition-colors text-sm"
                      type="button"
                    >
                      Normal (Bağımsız) Moda Al
                    </button>
                  </div>
               </div>
            </div>
          </div>
        )
        }
        {activeTab === 'update' && (
          <div className="space-y-6">
             <div className="bg-slate-900/30 p-6 rounded-lg border border-slate-700 max-w-2xl">
                <div className="flex items-center mb-4">
                   <div className="p-2 bg-blue-500/10 rounded mr-3">
                      <RefreshCw className={`w-5 h-5 text-blue-500 ${updateStatus === 'updating' ? 'animate-spin' : ''}`} />
                   </div>
                   <h3 className="text-lg font-bold text-white">Yazılım Sürüm Güncelleme</h3>
                </div>
                
                <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                  Sunucuda kurulu olan <strong>OSGB Tetkik Sevk Takip Sistemi</strong> yazılımını doğrudan GitHub veya kurulduğu repo üzerinden en son sürüme güvenli bir şekilde güncelleyebilirsiniz. Bu işlem terminale bağlanıp manual git/build komutları çalıştırma zorunluluğunu ortadan kaldırır.
                </p>

                {updateStatus === 'idle' && (
                  <div className="bg-slate-800 p-4 border border-slate-700 rounded-lg mb-6">
                    <h5 className="font-bold text-white text-xs mb-2 uppercase tracking-wide">Yürütülecek İşlemler Sırasıyla:</h5>
                    <ul className="text-xs text-slate-300 space-y-2 list-decimal list-inside pl-1">
                      <li>Uzak Git deposundan (git pull) en son kaynak kodlar çekilir.</li>
                      <li>Bağımlılıklar (npm install) kontrol edilir ve güncellenir.</li>
                      <li>Proje üretim modunda (npm run build) sıfırdan yeniden derlenir.</li>
                      <li>Mevcut sunucu yeni kararlı dosyalarla otomatik yeniden başlatılır.</li>
                    </ul>
                  </div>
                )}

                {updateStatus === 'updating' && (
                  <div className="bg-slate-900/50 p-6 border border-blue-500/30 rounded-lg mb-6 space-y-4">
                     <div className="flex items-center space-x-3 text-blue-400">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span className="text-sm font-semibold">Güncelleme yürütülüyor, lütfen bekleyiniz...</span>
                     </div>
                     <p className="text-xs text-slate-400">
                       Bu işlem internet hızına ve sunucu kaynaklarına bağlı olarak 15-45 saniye sürebilir. Lütfen sayfayı kapatmayın veya yenilemeyin.
                     </p>
                     <div className="h-1 w-full bg-slate-800 overflow-hidden rounded relative">
                        <div className="h-full bg-blue-500 animate-pulse w-3/4 duration-1000 rounded"></div>
                     </div>
                  </div>
                )}

                {updateStatus === 'success' && (
                  <div className="bg-emerald-500/10 p-6 border border-emerald-500/30 rounded-lg mb-6 space-y-3">
                     <div className="flex items-center space-x-3 text-emerald-400">
                        <Check className="w-5 h-5 text-emerald-400 bg-emerald-500/20 rounded p-0.5" />
                        <span className="text-sm font-bold">Harika! Yazılım Başarıyla Güncellendi.</span>
                     </div>
                     <p className="text-xs text-emerald-300 leading-relaxed">
                       Tüm güncellemeler başarıyla sunucuya kuruldu, yeni build başarıyla oluşturuldu ve sunucu servis arka planında yeniden başlatıldı. Tarayıcınız birkaç saniye içinde otomatik olarak taze sayfayı yükleyecektir...
                     </p>
                  </div>
                )}

                {updateStatus === 'error' && (
                  <div className="bg-red-500/10 p-6 border border-red-500/30 rounded-lg mb-6 space-y-3">
                     <div className="flex items-center space-x-3 text-red-400">
                        <AlertTriangle className="w-5 h-5 text-red-400 bg-red-500/20 rounded p-0.5" />
                        <span className="text-sm font-bold">Güncelleme Sırasında Hata Oluştu!</span>
                     </div>
                     <p className="text-xs text-red-300 font-medium">
                       Hata Mesajı: {updateError}
                     </p>
                     {updateDetails && (
                       <pre className="text-[10px] p-3 bg-black/40 border border-red-500/10 rounded text-red-400 font-mono max-h-40 overflow-auto whitespace-pre-wrap leading-relaxed">
                         {updateDetails}
                       </pre>
                     )}
                     <div className="pt-2">
                        <p className="text-[11px] text-slate-400">
                          Not: Eğer yerel değişiklikler yaptıysanız git pull çakışma yapmış olabilir veya sunucu ağ bağlantısında bir problem oluşmuş olabilir.
                        </p>
                     </div>
                  </div>
                )}

                {updateStatus !== 'updating' && updateStatus !== 'success' && (
                  <div className="flex justify-start">
                     <button 
                         onClick={handleTriggerUpdate}
                         className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-3 rounded-lg text-sm font-bold transition-all shadow-lg shadow-blue-900/20 active:scale-95"
                     >
                         <RefreshCw className="w-4 h-4" />
                         <span>Sürümü Resmi Repodan Şimdi Güncelle</span>
                     </button>
                  </div>
                )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
