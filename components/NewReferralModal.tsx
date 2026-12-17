/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { validateTcKimlik } from '../utils/tcValidator';
import { ArrowLeft, ArrowRight, Building2, User, Stethoscope, ShieldCheck, Receipt, Save, Search, Check, ChevronDown, X, MapPin, AlertCircle, CreditCard, Banknote, Trash2 } from 'lucide-react';
import { Referral, Status, Company, CompanySubUnit, HazardClass, ExamDefinition, MedicalInstitution, AppSettings, turkishIncludes } from '../types';

interface NewReferralViewProps {
  onClose: () => void;
  onSubmit: (referral: Referral, shouldPrint: boolean) => void;
  companies: Company[];
  exams: ExamDefinition[];
  institutions: MedicalInstitution[];
  settings: AppSettings;
  initialData?: Referral | null; // Düzenleme için eklendi
  existingReferrals?: Referral[];
  onAddCompany?: (c: Company) => Promise<void> | void;
}

export const NewReferralView: React.FC<NewReferralViewProps> = ({ 
  onClose, 
  onSubmit, 
  companies, 
  exams, 
  institutions, 
  settings, 
  initialData,
  existingReferrals = [],
  onAddCompany
}) => {
  // --- STATE MANAGEMENT ---
  const [currentStep, setCurrentStep] = useState(1);
  const [isMobileView, setIsMobileView] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Personel State
  const [isExternalRecord, setIsExternalRecord] = useState(false);
  const [fullName, setFullName] = useState('');
  const [tcNo, setTcNo] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [city, setCity] = useState('Bursa');
  const [town, setTown] = useState('Mudanya');
  const [address, setAddress] = useState('Belirtilmedi');
  const [phone, setPhone] = useState('');

  
  // Company Search State
  const [companySearchTerm, setCompanySearchTerm] = useState('');
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [selectedCompanyData, setSelectedCompanyData] = useState<Company | null>(null);
  const [selectedSubUnitData, setSelectedSubUnitData] = useState<CompanySubUnit | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Institution & Exam State
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>('');
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [notesShow, setNotesShow] = useState(true);
  
  // Financial State
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  const [estimatedCost, setEstimatedCost] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'POS' | 'INVOICE'>('INVOICE');
  const [showPaymentReminder, setShowPaymentReminder] = useState(false);
  const [pendingPrint, setPendingPrint] = useState(false);
  const [pendingRemoveExam, setPendingRemoveExam] = useState<string | null>(null);

  // Keep track of which referral is currently initialized in state to prevent overwriting user typing when background updates happen
  const hasInitializedIdRef = useRef<string | null>(null);

  const matchingExternal = useMemo(() => {
    if (!tcNo || tcNo.length !== 11) return null;
    return existingReferrals.find(r => r.employee?.tcNo === tcNo && (r.isExternalRecord || Boolean(r.resultPdfPath)));
  }, [tcNo, existingReferrals]);

  useEffect(() => {
    if (!initialData && tcNo.length === 11 && matchingExternal) {
      if (!fullName.trim() && matchingExternal.employee?.fullName) {
        setFullName(matchingExternal.employee.fullName);
      }
    }
  }, [tcNo, matchingExternal, initialData, fullName]);

  // Edit Mode Initialization
  useEffect(() => {
    if (initialData) {
        if (hasInitializedIdRef.current === initialData.id) {
            return; // Already initialized this referral, do not overwrite user modifications
        }
        hasInitializedIdRef.current = initialData.id;

        // Personel Bilgileri
        setFullName(initialData.employee?.fullName || '');
        setTcNo(initialData.employee?.tcNo || '');
        setBirthDate(initialData.employee?.birthDate || '');
        setPhone(initialData.employee?.phone || '');
        setCity(initialData.employee?.city || 'Bursa');
        setTown(initialData.employee?.town || 'Mudanya');
        setAddress(initialData.employee?.address || 'Belirtilmedi');
        
        // Dışarıdan Kayıt Flag
        setIsExternalRecord(Boolean(initialData.isExternalRecord));

        // Firma Bilgileri (İsimden objeyi bul)
        const companyName = initialData.employee?.company || '';
        const foundCompany = companies.find(c => c.name === companyName);
        if (foundCompany) {
            setSelectedCompanyData(foundCompany);
            setCompanySearchTerm(foundCompany.name);
            const matchedSub = (foundCompany.subUnits || []).find(
              su => su.id === initialData.subUnitId ||
                (initialData.subUnitName && su.name === initialData.subUnitName) ||
                (initialData.employee?.department && su.name === initialData.employee.department)
            ) || null;
            setSelectedSubUnitData(matchedSub);
        } else {
            setSelectedCompanyData(null);
            setSelectedSubUnitData(null);
            setCompanySearchTerm(companyName);
        }

        // Diğer Bilgiler
        setSelectedExamIds(Array.isArray(initialData.exams) ? initialData.exams : []);
        setSelectedInstitutionId(initialData.targetInstitutionId || '');
        setNotes(initialData.notes || '');
        setNotesShow(initialData.notesShow !== false);
        setPaymentMethod(initialData.paymentMethod || 'INVOICE');
    } else {
        if (hasInitializedIdRef.current !== null) {
            hasInitializedIdRef.current = null;
            setFullName('');
            setTcNo('');
            setBirthDate('');
            setPhone('');
            setCompanySearchTerm('');
            setSelectedCompanyData(null);
            setSelectedSubUnitData(null);
            setSelectedExamIds([]);
            setSelectedInstitutionId('');
            setNotes('');
            setIsExternalRecord(false);
            setPaymentMethod('INVOICE');
        }
    }
  }, [initialData, companies]);

  // --- LOGIC & EFFECTS ---

  // Validation
  const tcValidation = useMemo(() => validateTcKimlik(tcNo), [tcNo]);

  const isStep1Valid = useMemo(() => {
    const hasName = fullName.trim().length >= 2;
    const hasTc = tcValidation.valid;

    // Dışarıdan gelen kayıtta sadece isim ve TC yeterlidir (ücret, sevk evrağı ve mesaj yok)
    if (isExternalRecord) {
      return hasName && hasTc;
    }

    // Normal sevk kaydı: Firma Fatura Takip sisteminde kayıtlı olmalıdır
    const hasCompany = selectedCompanyData !== null || Boolean(initialData && companySearchTerm.trim());
    const hasBirthDate = birthDate !== '';
    const hasPhone = phone.trim().length >= 10;

    // Düzenleme modunda eski kayıtlarda doğum tarihi veya telefon boş olsa bile engelleme
    if (initialData) {
      return hasName && hasTc && hasCompany;
    }

    return hasName && hasTc && hasBirthDate && hasPhone && hasCompany;
  }, [fullName, tcValidation.valid, birthDate, phone, selectedCompanyData, initialData, companySearchTerm, isExternalRecord]);

  const isStep2Valid = useMemo(() => {
    if (isExternalRecord) return true;
    return (selectedExamIds || []).length > 0;
  }, [selectedExamIds, isExternalRecord]);

  const isStep3Valid = useMemo(() => {
    if (isExternalRecord) return true;
    return selectedInstitutionId !== '';
  }, [selectedInstitutionId, isExternalRecord]);

  const isFormValid = isStep1Valid && isStep2Valid && isStep3Valid;

  // Age Calculation
  const patientAge = useMemo(() => {
     if(!birthDate) return 0;
     
     const today = new Date();
     const birth = new Date(birthDate);
     const year = birth.getFullYear();

     // Yıl kontrolü: 1900'den küçükse veya bugünden büyükse hesaplama yapma (henüz yazıyordur)
     if (isNaN(year) || year < 1900 || year > today.getFullYear()) {
        return 0;
     }

     let age = today.getFullYear() - year;
     const m = today.getMonth() - birth.getMonth();
     if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
     }
     return age;
  }, [birthDate]);

  // EKG Recommendation Logic (Sadece yeni kayıtta ve dışarıdan kayıt DEĞİLSE çalışsın)
  const isEkgRecommended = !isExternalRecord && patientAge >= settings.ekgLimitAge;

  useEffect(() => {
     // Sadece düzenleme modu DEĞİLSE ve dışarıdan kayıt DEĞİLSE otomatik ekle
     if (!initialData && !isExternalRecord && isEkgRecommended) {
        const ekgExamName = 'EKG';
        setSelectedExamIds(prev => {
            if (!prev.includes(ekgExamName)) {
                return [...prev, ekgExamName];
            }
            return prev;
        });
     }
  }, [isEkgRecommended, initialData, isExternalRecord]);

  // Dışarıdan kayıt modu aktif edildiğinde tetkikleri ve telefonu sıfırla
  useEffect(() => {
    if (isExternalRecord) {
      setSelectedExamIds([]);
      setPhone('');
    }
  }, [isExternalRecord]);

  // Search Filters
  const filteredCompanies = companies.filter(c => 
    !c.isPassive && (
      turkishIncludes(c.name, companySearchTerm) ||
      Boolean(c.subUnits?.some(su => turkishIncludes(su.name, companySearchTerm)))
    )
  );

  // Dropdown Click Outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCompanyDropdownOpen(false);
        // Eğer seçim yapılmadıysa ve input boş değilse, eski seçimi geri getir veya temizle
        if (selectedCompanyData) setCompanySearchTerm(selectedCompanyData.name);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedCompanyData]);

  // Price Calculation
  useEffect(() => {
    if (isExternalRecord) {
      setEstimatedPrice(0);
      setEstimatedCost(0);
      return;
    }
    let totalPrice = 0;
    let totalCost = 0;
    (selectedExamIds || []).forEach(id => {
      const exam = exams.find(e => e.name === id);
      if (exam) {
        totalPrice += exam.price;
        totalCost += (exam.cost || 0);
      }
    });
    setEstimatedPrice(totalPrice);
    setEstimatedCost(totalCost);
  }, [selectedExamIds, exams, isExternalRecord]);

  const effectiveDefaultExams = useMemo(() => {
      if (selectedSubUnitData?.defaultExams && selectedSubUnitData.defaultExams.length > 0) {
          return selectedSubUnitData.defaultExams;
      }
      return selectedCompanyData?.defaultExams || [];
  }, [selectedSubUnitData, selectedCompanyData]);

  // Sort Exams (Selected first, then Defaults, then Alphabetical)
  const sortedExams = useMemo(() => {
      const currentSelected = selectedExamIds || [];
      return [...exams].sort((a, b) => {
          const aIsSelected = currentSelected.includes(a.name);
          const bIsSelected = currentSelected.includes(b.name);
          if (aIsSelected && !bIsSelected) return -1;
          if (!aIsSelected && bIsSelected) return 1;

          const aIsDefault = effectiveDefaultExams.includes(a.name);
          const bIsDefault = effectiveDefaultExams.includes(b.name);
          if (aIsDefault && !bIsDefault) return -1;
          if (!aIsDefault && bIsDefault) return 1;
          
          return a.name.localeCompare(b.name);
      });
  }, [exams, effectiveDefaultExams, selectedExamIds]);

  const applyCompanyDefaults = (company: Company, subUnit: CompanySubUnit | null) => {
      const nextExams = (subUnit?.defaultExams && subUnit.defaultExams.length > 0)
          ? [...subUnit.defaultExams]
          : [...(company.defaultExams || [])];
      if (!initialData && isEkgRecommended && !nextExams.includes('EKG')) {
          nextExams.push('EKG');
      }
      setSelectedExamIds(nextExams);
      setPaymentMethod(subUnit?.defaultPaymentMethod || company.defaultPaymentMethod || 'INVOICE');
      setSelectedInstitutionId(subUnit?.forcedInstitutionId || company.forcedInstitutionId || '');
  };

  // Handlers
  const handleSelectCompany = (company: Company) => {
      setSelectedCompanyData(company);
      setSelectedSubUnitData(null);
      setCompanySearchTerm(company.name);
      setIsCompanyDropdownOpen(false);
      applyCompanyDefaults(company, null);
  };

  const handleSelectSubUnit = (subUnit: CompanySubUnit | null) => {
      setSelectedSubUnitData(subUnit);
      if (selectedCompanyData) {
          applyCompanyDefaults(selectedCompanyData, subUnit);
      }
  };

  const handleClearCompany = () => {
      setSelectedCompanyData(null);
      setSelectedSubUnitData(null);
      setCompanySearchTerm('');
      setSelectedExamIds([]);
      setSelectedInstitutionId('');
  };

  const toggleExam = (examName: string) => {
    const isDefault = effectiveDefaultExams.includes(examName);
    const isSelected = selectedExamIds.includes(examName);

    if (isDefault && isSelected) {
        if (pendingRemoveExam === examName) {
            setPendingRemoveExam(null);
            setSelectedExamIds(prev => prev.filter(e => e !== examName));
        } else {
            setPendingRemoveExam(examName);
            setTimeout(() => {
                setPendingRemoveExam(current => current === examName ? null : current);
            }, 2000);
        }
        return;
    }

    setSelectedExamIds(prev => 
      isSelected ? prev.filter(e => e !== examName) : [...prev, examName]
    );
  };

  const executeSubmit = (selectedMethod: 'CASH' | 'POS' | 'INVOICE', shouldPrint: boolean, skipNotifications: boolean = false) => {
    // ID'yi koru (düzenleme) veya yeni oluştur
    const referralId = initialData?.id || Math.random().toString(36).substr(2, 9);
    const employeeId = initialData?.employee?.id || Math.random().toString(36).substr(2, 9);

    const newReferral: Referral = {
      id: referralId,
      companyId: selectedCompanyData ? selectedCompanyData.id : (initialData?.companyId || undefined),
      subUnitId: selectedSubUnitData?.id || undefined,
      subUnitName: selectedSubUnitData?.name || undefined,
      employee: {
        id: employeeId,
        fullName: fullName.trim(),
        tcNo: tcNo.trim(),
        birthDate: birthDate || undefined,
        phone: isExternalRecord ? undefined : (phone.trim() || undefined),
        city: city || 'Bursa',
        town: town || 'Mudanya',
        address: address || 'Belirtilmedi',
        company: selectedCompanyData ? selectedCompanyData.name : (companySearchTerm.trim() || (isExternalRecord ? 'Dışarıdan Tetkik' : 'Belirtilmedi')),
        companyId: selectedCompanyData ? selectedCompanyData.id : (initialData?.companyId || initialData?.employee?.companyId || undefined),
        department: selectedSubUnitData?.name || initialData?.employee?.department || undefined,
      },
      exams: isExternalRecord ? [] : (selectedExamIds || []),
      status: initialData?.status ? initialData.status : (matchingExternal?.resultPdfPath ? (matchingExternal.status || Status.COMPLETED) : (isExternalRecord ? Status.AWAITING_RESULT : Status.PENDING)),
      referralDate: initialData?.referralDate || new Date().toISOString(),
      notes: notes || undefined,
      notesShow,
      doctorName: selectedSubUnitData?.assignedDoctor || selectedCompanyData?.assignedDoctor || initialData?.doctorName,
      specialistName: selectedSubUnitData?.assignedSpecialist || selectedCompanyData?.assignedSpecialist || initialData?.specialistName,
      totalPrice: isExternalRecord ? 0 : estimatedPrice,
      totalCost: isExternalRecord ? 0 : estimatedCost,
      paymentMethod: isExternalRecord ? 'INVOICE' : selectedMethod,
      targetInstitutionId: selectedInstitutionId || matchingExternal?.targetInstitutionId || initialData?.targetInstitutionId || undefined,
      resultPdfPath: matchingExternal?.resultPdfPath || initialData?.resultPdfPath || undefined,
      completedExams: isExternalRecord ? [] : (matchingExternal?.completedExams || initialData?.completedExams || undefined),
      pendingExams: matchingExternal?.pendingExams || initialData?.pendingExams || undefined,
      skipNotifications: isExternalRecord ? true : skipNotifications, 
      isExternalRecord: Boolean(isExternalRecord),
    };
    onSubmit(newReferral, isExternalRecord ? false : shouldPrint);
    setShowPaymentReminder(false);
  };

  const handleSubmit = (e: React.FormEvent, shouldPrint: boolean = false) => {
    e.preventDefault();
    if (!isFormValid) return;
    
    if (isExternalRecord) shouldPrint = false;
    executeSubmit(paymentMethod, shouldPrint, isExternalRecord);
  };

  const getHazardBadge = (hazard: HazardClass) => {
    const styles = {
        [HazardClass.VERY_DANGEROUS]: 'bg-red-500 text-white',
        [HazardClass.DANGEROUS]: 'bg-orange-500 text-white',
        [HazardClass.LESS]: 'bg-emerald-500 text-white'
    };
    return (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${styles[hazard]}`}>
            {hazard}
        </span>
    );
  };

  const renderSubUnitAndPersonnelInfo = () => {
    if (!selectedCompanyData && !initialData) return null;
    const subUnits = selectedCompanyData?.subUnits || [];
    const activeDoctor = selectedSubUnitData?.assignedDoctor || selectedCompanyData?.assignedDoctor || initialData?.doctorName || '-';
    const activeSpecialist = selectedSubUnitData?.assignedSpecialist || selectedCompanyData?.assignedSpecialist || initialData?.specialistName || '-';
    const activeHazard = selectedSubUnitData?.hazardClass || selectedCompanyData?.hazardClass;

    return (
      <>
        {subUnits.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-300">Alt Meslek / Birim Seçimi</span>
              {activeHazard && getHazardBadge(activeHazard)}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectSubUnit(null)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  !selectedSubUnitData
                    ? 'bg-blue-600 border-blue-500 text-white shadow'
                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                Ana Firma (Genel)
              </button>
              {subUnits.map(su => {
                const active = selectedSubUnitData?.id === su.id;
                return (
                  <button
                    key={su.id}
                    type="button"
                    onClick={() => handleSelectSubUnit(su)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1 ${
                      active
                        ? 'bg-amber-600 border-amber-500 text-white shadow'
                        : 'bg-slate-950 border-slate-700 text-amber-200/80 hover:border-amber-500/50'
                    }`}
                  >
                    <span>{su.name}</span>
                    {su.hazardClass && (
                      <span className="text-[9px] opacity-80">({su.hazardClass.split(' ')[0]})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center text-xs">
            <Stethoscope className="w-3.5 h-3.5 text-blue-400 mr-2 shrink-0" />
            <span className="text-slate-400 w-20">İşyeri Hekimi:</span>
            <span className="text-slate-200 font-medium truncate">{activeDoctor}</span>
          </div>
          <div className="flex items-center text-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 mr-2 shrink-0" />
            <span className="text-slate-400 w-20">İSG Uzmanı:</span>
            <span className="text-slate-200 font-medium truncate">{activeSpecialist}</span>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 relative overflow-hidden">
      
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900 shrink-0 min-h-[4rem] h-auto">
        <div className="flex items-center space-x-3">
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors shrink-0">
              <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
              <h1 className="text-base md:text-lg font-bold text-white tracking-tight leading-tight">
                  {initialData ? 'Sevk Kaydını Düzenle' : 'Yeni Sevk Girişi'}
              </h1>
              <p className="text-[10px] md:text-xs text-slate-400 truncate max-w-[180px] sm:max-w-[320px] md:max-w-none">
                  {initialData ? 'Mevcut personel ve tetkik bilgilerini güncelleyin' : 'Tek ekranda hızlı sevk oluşturma modülü'}
              </p>
          </div>
        </div>
        
        {/* Quick Tips */}
        <div className="hidden md:flex items-center space-x-4 text-xs text-slate-500">
           {!initialData && <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>Firma Varsayılanları</div>}
           <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>Yaş Gereği Önerilen</div>
        </div>
      </div>

      {isMobileView ? (
        // Mobile Step-by-Step Flow
        <>
          {/* Step Progress Indicator */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 shrink-0">
            <div className="max-w-md mx-auto flex items-center justify-between">
              <button 
                type="button"
                onClick={() => setCurrentStep(1)}
                className="flex flex-col items-center space-y-1 focus:outline-none group"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  currentStep === 1 
                    ? 'bg-blue-600 text-white ring-4 ring-blue-900/30' 
                    : isStep1Valid 
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/50 font-bold' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  {isStep1Valid && currentStep !== 1 ? <Check className="w-4 h-4" /> : '1'}
                </div>
                <span className={`text-[10px] font-semibold transition-colors ${currentStep === 1 ? 'text-blue-400 font-bold' : 'text-slate-400'}`}>
                  Firma & Personel
                </span>
              </button>

              <div className={`flex-1 h-0.5 mx-2 transition-all ${isStep1Valid ? 'bg-emerald-500/30' : 'bg-slate-800'}`} />

              <button 
                type="button"
                onClick={() => isStep1Valid && setCurrentStep(2)}
                disabled={!isStep1Valid}
                className={`flex flex-col items-center space-y-1 focus:outline-none group ${!isStep1Valid ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  currentStep === 2 
                    ? 'bg-blue-600 text-white ring-4 ring-blue-900/30' 
                    : isStep2Valid 
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/50 font-bold' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  {isStep2Valid && currentStep !== 2 ? <Check className="w-4 h-4" /> : '2'}
                </div>
                <span className={`text-[10px] font-semibold transition-colors ${currentStep === 2 ? 'text-blue-400 font-bold' : 'text-slate-400'}`}>
                  Tetkikler
                </span>
              </button>

              <div className={`flex-1 h-0.5 mx-2 transition-all ${isStep2Valid ? 'bg-emerald-500/30' : 'bg-slate-800'}`} />

              <button 
                type="button"
                onClick={() => isStep1Valid && isStep2Valid && setCurrentStep(3)}
                disabled={!isStep1Valid || !isStep2Valid}
                className={`flex flex-col items-center space-y-1 focus:outline-none group ${(!isStep1Valid || !isStep2Valid) ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  currentStep === 3 
                    ? 'bg-blue-600 text-white ring-4 ring-blue-900/30' 
                    : isFormValid 
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/50 font-bold' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  {isFormValid && currentStep !== 3 ? <Check className="w-4 h-4" /> : '3'}
                </div>
                <span className={`text-[10px] font-semibold transition-colors ${currentStep === 3 ? 'text-blue-400 font-bold' : 'text-slate-400'}`}>
                  Kurum & Onay
                </span>
              </button>
            </div>
          </div>

          {/* Main Container */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 pb-24 min-h-0 bg-slate-950">
            <div className="max-w-2xl mx-auto space-y-6">

              {/* STEP 1: Firma ve Personel Bilgileri */}
              {currentStep === 1 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Firma Seçimi Kartı */}
                  <div className={`bg-slate-900 border rounded-xl p-4 shadow-sm transition-colors ${!selectedCompanyData && companySearchTerm === '' ? 'border-orange-500/50' : 'border-slate-800'}`}>
                    <div className="flex items-center mb-3">
                      <div className="p-1.5 bg-blue-500/10 rounded-lg mr-2">
                        <Building2 className="w-4 h-4 text-blue-500" />
                      </div>
                      <h3 className="font-bold text-slate-200 text-sm">Firma Bilgisi <span className="text-red-500 ml-1">*</span></h3>
                    </div>

                    <div className="relative" ref={dropdownRef}>
                      <div className="relative">
                        <input
                          autoFocus={!initialData}
                          type="text"
                          value={companySearchTerm}
                          onChange={(e) => {
                            setCompanySearchTerm(e.target.value);
                            setIsCompanyDropdownOpen(true);
                            if(selectedCompanyData && e.target.value !== selectedCompanyData.name) setSelectedCompanyData(null);
                          }}
                          onClick={() => setIsCompanyDropdownOpen(true)}
                          placeholder="Firma adı yazın..."
                          className={`w-full pl-3 pr-8 py-2.5 bg-slate-950 border text-white text-base rounded-lg focus:ring-2 focus:ring-blue-600 outline-none transition-all font-medium ${selectedCompanyData || initialData ? 'border-blue-500/50' : 'border-slate-700'}`}
                        />
                        {(selectedCompanyData || companySearchTerm) ? (
                          <button onClick={handleClearCompany} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-400"><X className="w-3.5 h-3.5" /></button>
                        ) : (
                          <Search className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600 pointer-events-none" />
                        )}
                      </div>

                      {/* Dropdown */}
                      {isCompanyDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-slate-800 border border-slate-700 rounded-lg shadow-2xl z-50 custom-scrollbar">
                          {filteredCompanies.length > 0 ? (
                            filteredCompanies.map(c => (
                              <div key={c.id} onClick={() => handleSelectCompany(c)} className="px-3 py-2.5 hover:bg-slate-700 cursor-pointer border-b border-slate-700/50 last:border-0 group">
                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-slate-200 font-bold group-hover:text-white truncate max-w-[180px]">{c.name}</span>
                                  {getHazardBadge(c.hazardClass)}
                                </div>
                              </div>
                            ))
                          ) : (
                        <div className="p-3 text-xs text-slate-400 space-y-2">
                          <div className="text-center">"{companySearchTerm}" adına kayıtlı firma bulunamadı.</div>
                          {companySearchTerm.trim() && (
                            <button
                              type="button"
                              onClick={() => handleCreateQuickCompany(companySearchTerm.trim())}
                              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md"
                            >
                              <Building2 className="w-3.5 h-3.5" />
                              <span>+ Bu İsimle Yeni Sevk Firması Aç</span>
                            </button>
                          )}
                        </div>
                      )}
                        </div>
                      )}
                    </div>

                    {/* Alt Meslek / Birim Seçimi & Atalı Uzman / Hekim */}
                    {renderSubUnitAndPersonnelInfo()}
                  </div>

                  {/* Dışarıdan Kayıt Checkbox */}
                  <label className="flex items-center space-x-3 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl cursor-pointer hover:bg-indigo-500/20 transition-colors mb-4">
                    <div className="relative flex items-center">
                      <input
                        type="checkbox"
                        checked={isExternalRecord}
                        onChange={(e) => setIsExternalRecord(e.target.checked)}
                        className="w-5 h-5 rounded border-slate-600 text-indigo-500 bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900 cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-indigo-300">Dışarıdan Gelen Tetkik (Sadece Kayıt)</span>
                      <span className="text-[10px] text-slate-400">Ücret, sevk evrağı ve mesaj bildirimi olmaz. Kişi sadece sistemde kayıt altına alınır.</span>
                    </div>
                  </label>

                  {/* Personel Bilgisi Kartı */}
                  <div className={`bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm transition-all duration-300 ${!selectedCompanyData && !initialData && !isExternalRecord ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <div className="p-1.5 bg-emerald-500/10 rounded-lg mr-2">
                          <User className="w-4 h-4 text-emerald-500" />
                        </div>
                        <h3 className="font-bold text-slate-200 text-sm">Personel Bilgisi</h3>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Ad Soyad <span className="text-red-500">*</span></label>
                        <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-base focus:border-emerald-500 outline-none placeholder-slate-600" placeholder="Örn: Ahmet Yılmaz" />
                      </div>
                      
                      
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1 ml-1">
                            <label className="text-[10px] uppercase font-bold text-slate-500">
                              TC Kimlik <span className="text-red-500">*</span>
                            </label>
                            {(tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)) && (
                              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black tracking-wide shadow-[0_0_12px_rgba(239,68,68,0.9)] animate-pulse">
                                TC HATALI
                              </span>
                            )}
                            {tcValidation.valid && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600/90 text-white text-[9px] font-bold">
                                ✓ GEÇERLİ
                              </span>
                            )}
                          </div>
                          <input 
                            maxLength={11} 
                            value={tcNo} 
                            onChange={e => setTcNo(e.target.value.replace(/\D/g,''))} 
                            className={`w-full px-3 py-2 bg-slate-950 border-2 rounded-lg text-white text-base font-mono tracking-wider outline-none placeholder-slate-600 transition-all duration-200 ${
                              tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)
                                ? 'border-red-500 ring-4 ring-red-500/40 shadow-[0_0_24px_rgba(239,68,68,0.85)] bg-red-950/30 text-red-100'
                                : tcValidation.valid
                                ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                                : 'border-slate-700 focus:border-emerald-500'
                            }`} 
                            placeholder="11 Haneli" 
                          />
                          {(tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)) && (
                            <p className="text-[10px] text-red-400 mt-1.5 font-semibold">
                              {tcValidation.reason}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Doğum Tarihi <span className="text-red-500">*</span></label>
                          <div className="relative">
                            <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-base focus:border-emerald-500 outline-none" />
                            {isEkgRecommended && (
                              <div className="absolute -bottom-4 right-0 text-[9px] text-indigo-400 font-bold flex items-center">
                                <AlertCircle className="w-2.5 h-2.5 mr-1" />
                                {patientAge} Yaş (EKG Önerildi)
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {matchingExternal?.resultPdfPath && (
                        <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-400 flex items-center">
                          <Check className="w-4 h-4 mr-2 shrink-0 text-emerald-400" />
                          <span>Bu T.C. için kurumdan indirilmiş tetkik raporu mevcut. Sevk oluşturulduğunda rapor otomatik olarak bu sevke bağlanacaktır.</span>
                        </div>
                      )}

                      {!isExternalRecord ? (
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Telefon Numarası <span className="text-[9px] text-slate-400 font-normal">(WhatsApp İçin)</span></label>
                          <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-base focus:border-emerald-500 outline-none placeholder-slate-600" placeholder="05XX XXX XX XX" />
                        </div>
                      ) : (
                        <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-500 italic">
                          Dışarıdan tetkikte telefon numarası kaydedilmez.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: İstenen Tetkikler */}
              {currentStep === 2 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col shadow-sm">
                    <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4">
                      <h3 className="font-bold text-slate-200 flex items-center text-sm">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
                        İstenen Tetkikler <span className="text-red-500 ml-1">*</span>
                      </h3>
                      <div className="text-[10px] text-slate-500 bg-slate-800 px-2.5 py-1 rounded font-bold">
                        {selectedExamIds.length} tetkik seçildi
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {sortedExams.map(exam => {
                        const isSelected = selectedExamIds.includes(exam.name);
                        const isDefault = effectiveDefaultExams.includes(exam.name);
                        const isEkgAndMandatory = !initialData && isEkgRecommended && exam.name === 'EKG';
                        
                        return (
                          <button
                            key={exam.id}
                            type="button"
                            onClick={() => toggleExam(exam.name)}
                            className={`relative group p-4 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between min-h-[80px] ${
                              isSelected 
                                ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-900/40 transform scale-[1.01]' 
                                : 'bg-slate-950 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
                            } overflow-hidden`}
                          >
                            <div className={`flex justify-between items-start w-full ${pendingRemoveExam === exam.name ? 'opacity-20' : ''} transition-opacity`}>
                              <span className={`text-xs font-bold leading-tight pr-3 ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                {exam.name}
                              </span>
                              {isSelected && (
                                <div className="bg-white/20 p-0.5 rounded-full shrink-0">
                                  <Check className="w-3 h-3 text-white" />
                                </div>
                              )}
                            </div>
                            
                            <div className={`mt-2 flex items-end justify-between w-full ${pendingRemoveExam === exam.name ? 'opacity-20' : ''} transition-opacity`}>
                              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-500'}`}>
                                {exam.code}
                              </span>
                              <span className={`text-sm font-bold ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                ₺{exam.price}
                              </span>
                            </div>

                            {pendingRemoveExam === exam.name && (
                              <div className="absolute inset-0 flex items-center justify-center bg-red-600/95 backdrop-blur-sm">
                                <span className="text-xs font-bold text-white text-center leading-tight p-2 flex items-center">
                                  <Trash2 className="w-4 h-4 mr-1" />
                                  Kaldırmak için tekrar tıklayın
                                </span>
                              </div>
                            )}

                            {isEkgAndMandatory && !isDefault && (
                              <div className="absolute -top-1.5 -right-1.5 bg-indigo-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow border-2 border-slate-900 flex items-center z-10">
                                <AlertCircle className="w-2.5 h-2.5 mr-1" />
                                Önerildi
                              </div>
                            )}
                            {isDefault && (
                              <div className="absolute -top-1.5 -right-1.5 bg-blue-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow border-2 border-slate-900 flex items-center z-10">
                                Zorunlu
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Kurum ve Onay */}
              {currentStep === 3 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Kurum Seçimi */}
                  <div className={`bg-slate-900 border rounded-xl p-4 shadow-sm transition-colors ${!selectedInstitutionId ? 'border-purple-500/50 shadow-purple-900/20' : 'border-slate-800'}`}>
                    <div className="flex items-center mb-3">
                      <div className="p-1.5 bg-purple-500/10 rounded-lg mr-2">
                        <MapPin className="w-4 h-4 text-purple-500" />
                      </div>
                      <h3 className="font-bold text-slate-200 text-sm">Sevk Kurumu <span className="text-red-500 ml-1">*</span></h3>
                    </div>
                    
                    <div className="relative">
                      <select 
                        value={selectedInstitutionId} 
                        onChange={e => setSelectedInstitutionId(e.target.value)}
                        className={`w-full px-3 py-3 bg-slate-950 border rounded-lg text-base text-white outline-none appearance-none transition-colors truncate pr-8 ${!selectedInstitutionId ? 'border-purple-500/50 text-slate-400' : 'border-slate-700 focus:border-purple-500'}`}
                      >
                        <option value="">Kurum Seçiniz (Zorunlu)</option>
                        {institutions.map(inst => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Sevk Notu */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-500 mb-2 block ml-1">Sevk Notu (Opsiyonel)</label>
                      <textarea 
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Özel bir not ekleyin..."
                        rows={3}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-base text-white focus:border-slate-500 outline-none resize-none"
                      />
                    </div>
                    {notes && (
                      <label className="flex items-center space-x-2.5 cursor-pointer bg-slate-950/40 p-2 rounded-lg border border-slate-800 hover:bg-slate-950/80 transition-all select-none">
                        <input 
                          type="checkbox" 
                          checked={notesShow} 
                          onChange={e => setNotesShow(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-700 text-blue-600 bg-slate-950 focus:ring-blue-500 focus:ring-offset-slate-900"
                        />
                        <span className="text-xs font-medium text-slate-300">Özel Not Kağıtta/Belgede Görünsün</span>
                      </label>
                    )}
                  </div>

                  {/* Özet ve Finansal Detay Kartı */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 pb-2 border-b border-slate-800">ÖDEME VE ONAY</h4>
                    
                    {/* Ödeme Yöntemi Seçimi */}
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase mb-2 block">Ödeme Tipi</span>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('INVOICE')}
                          className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg border transition-all ${paymentMethod === 'INVOICE' ? 'bg-blue-600/20 border-blue-500 text-blue-200 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                        >
                          <Receipt className="w-4 h-4 mr-2" />
                          <span className="text-xs">FATURA (Cari)</span>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('CASH')}
                          className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg border transition-all ${paymentMethod === 'CASH' ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                        >
                          <Banknote className="w-4 h-4 mr-2" />
                          <span className="text-xs">ELDEN (Nakit)</span>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('POS')}
                          className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg border transition-all ${paymentMethod === 'POS' ? 'bg-purple-600/20 border-purple-500 text-purple-200 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                        >
                          <CreditCard className="w-4 h-4 mr-2" />
                          <span className="text-xs">ELDEN (Pos)</span>
                        </button>
                      </div>
                    </div>

                    {/* Tutar Özeti */}
                    <div className="bg-slate-950 rounded-lg p-4 flex justify-between items-center border border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Toplam Sevk Bedeli</span>
                        <div className="text-2xl font-black text-white tracking-tight mt-0.5">₺{estimatedPrice.toLocaleString('tr-TR')}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Persistent Navigation Footer */}
          <div className="border-t border-slate-800 bg-slate-900/95 backdrop-blur px-4 py-4 shrink-0 sticky bottom-0 z-40">
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
              {currentStep > 1 ? (
                <button 
                  type="button"
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm transition-all active:scale-95 flex items-center space-x-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Geri</span>
                </button>
              ) : (
                <button 
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-bold text-sm transition-all active:scale-95"
                >
                  Vazgeç
                </button>
              )}

              {currentStep < 3 && !isExternalRecord ? (
                <button
                  type="button"
                  onClick={() => {
                    if (currentStep === 1 && isStep1Valid) setCurrentStep(2);
                    else if (currentStep === 2 && isStep2Valid) setCurrentStep(3);
                  }}
                  disabled={currentStep === 1 ? !isStep1Valid : !isStep2Valid}
                  className={`flex-1 sm:flex-initial px-6 py-3 rounded-xl font-bold text-white shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-95 ${
                    (currentStep === 1 ? !isStep1Valid : !isStep2Valid) 
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                      : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30'
                  }`}
                >
                  <span>İLERİ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, false)}
                  disabled={!isFormValid}
                  className={`flex-1 sm:flex-initial px-8 py-3 rounded-xl font-bold text-white shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-95 ${
                    !isFormValid 
                      ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                      : isExternalRecord
                        ? 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/30'
                        : paymentMethod === 'CASH' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30' : 
                        paymentMethod === 'POS' ? 'bg-purple-600 hover:bg-purple-500 shadow-purple-900/30' :
                        'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {initialData ? 'GÜNCELLE' : (isExternalRecord ? 'SADECE KAYIT OLUŞTUR' : 'KAYDI OLUŞTUR')}
                  </span>
                </button>
              )}
            </div>
          </div>
        </>
      ) : (
        // Desktop Multi-column Grid Layout (Eski tasarım)
        <div className="flex-1 p-6 overflow-hidden min-h-0 bg-slate-950">
          <div className="h-full grid grid-cols-12 gap-6 overflow-y-auto lg:overflow-hidden">
            
            {/* COLUMN 1: KİM? (Personel ve Firma) - lg:col-span-4 */}
            <div className="col-span-12 lg:col-span-4 flex flex-col space-y-4 lg:overflow-y-auto custom-scrollbar pr-1 lg:min-h-0 min-h-fit">
              
              {/* Firma Seçimi Kartı */}
              <div className={`bg-slate-900 border rounded-xl p-4 shadow-sm shrink-0 transition-colors ${!selectedCompanyData && companySearchTerm === '' ? 'border-orange-500/50' : 'border-slate-800'}`}>
                <div className="flex items-center mb-3">
                  <div className="p-1.5 bg-blue-500/10 rounded-lg mr-2">
                    <Building2 className="w-4 h-4 text-blue-500" />
                  </div>
                  <h3 className="font-bold text-slate-200 text-sm">Firma Bilgisi <span className="text-red-500 ml-1">*</span></h3>
                </div>

                <div className="relative" ref={dropdownRef}>
                  <div className="relative">
                    <input
                      autoFocus={!initialData}
                      type="text"
                      value={companySearchTerm}
                      onChange={(e) => {
                        setCompanySearchTerm(e.target.value);
                        setIsCompanyDropdownOpen(true);
                        if(selectedCompanyData && e.target.value !== selectedCompanyData.name) setSelectedCompanyData(null);
                      }}
                      onClick={() => setIsCompanyDropdownOpen(true)}
                      placeholder="Firma adı yazın..."
                      className={`w-full pl-3 pr-8 py-2.5 bg-slate-950 border text-white text-sm rounded-lg focus:ring-2 focus:ring-blue-600 outline-none transition-all font-medium ${selectedCompanyData || initialData ? 'border-blue-500/50' : 'border-slate-700'}`}
                    />
                    {(selectedCompanyData || companySearchTerm) ? (
                      <button onClick={handleClearCompany} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-400"><X className="w-3.5 h-3.5" /></button>
                    ) : (
                      <Search className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600 pointer-events-none" />
                    )}
                  </div>

                  {/* Dropdown */}
                  {isCompanyDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-slate-800 border border-slate-700 rounded-lg shadow-2xl z-50 custom-scrollbar">
                      {filteredCompanies.length > 0 ? (
                        filteredCompanies.map(c => (
                          <div key={c.id} onClick={() => handleSelectCompany(c)} className="px-3 py-2.5 hover:bg-slate-700 cursor-pointer border-b border-slate-700/50 last:border-0 group">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-200 font-bold group-hover:text-white truncate max-w-[180px]">{c.name}</span>
                              {getHazardBadge(c.hazardClass)}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-xs text-slate-400 space-y-2">
                          <div className="text-center">"{companySearchTerm}" adına kayıtlı firma bulunamadı.</div>
                          {companySearchTerm.trim() && (
                            <button
                              type="button"
                              onClick={() => handleCreateQuickCompany(companySearchTerm.trim())}
                              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md"
                            >
                              <Building2 className="w-3.5 h-3.5" />
                              <span>+ Bu İsimle Yeni Sevk Firması Aç</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Alt Meslek / Birim Seçimi & Atalı Uzman / Hekim */}
                {renderSubUnitAndPersonnelInfo()}
              </div>

              {/* Dışarıdan Kayıt Checkbox */}
              <label className="flex items-center space-x-3 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl cursor-pointer hover:bg-indigo-500/20 transition-colors mb-4">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    checked={isExternalRecord}
                    onChange={(e) => setIsExternalRecord(e.target.checked)}
                    className="w-5 h-5 rounded border-slate-600 text-indigo-500 bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900 cursor-pointer"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-indigo-300">Dışarıdan Gelen Tetkik (Sadece Kayıt)</span>
                  <span className="text-[10px] text-slate-400">Ücret, sevk evrağı ve mesaj bildirimi olmaz. Kişi sadece sistemde kayıt altına alınır.</span>
                </div>
              </label>

              {/* Personel Bilgisi Kartı */}
              <div className={`bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm transition-all duration-300 shrink-0 ${!selectedCompanyData && !initialData && !isExternalRecord ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center">
                    <div className="p-1.5 bg-emerald-500/10 rounded-lg mr-2">
                      <User className="w-4 h-4 text-emerald-500" />
                    </div>
                    <h3 className="font-bold text-slate-200 text-sm">Personel Bilgisi</h3>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Ad Soyad <span className="text-red-500">*</span></label>
                    <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm focus:border-emerald-500 outline-none placeholder-slate-600" placeholder="Örn: Ahmet Yılmaz" />
                  </div>
                      
                      
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1 ml-1">
                        <label className="text-[10px] uppercase font-bold text-slate-500">
                          TC Kimlik <span className="text-red-500">*</span>
                        </label>
                        {(tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)) && (
                          <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black tracking-wide shadow-[0_0_12px_rgba(239,68,68,0.9)] animate-pulse">
                            TC HATALI
                          </span>
                        )}
                        {tcValidation.valid && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600/90 text-white text-[9px] font-bold">
                            ✓ GEÇERLİ
                          </span>
                        )}
                      </div>
                      <input 
                        maxLength={11} 
                        value={tcNo} 
                        onChange={e => setTcNo(e.target.value.replace(/\D/g,''))} 
                        className={`w-full px-3 py-2 bg-slate-950 border-2 rounded-lg text-white text-sm font-mono tracking-wider outline-none placeholder-slate-600 transition-all duration-200 ${
                          tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)
                            ? 'border-red-500 ring-4 ring-red-500/40 shadow-[0_0_24px_rgba(239,68,68,0.85)] bg-red-950/30 text-red-100'
                            : tcValidation.valid
                            ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                            : 'border-slate-700 focus:border-emerald-500'
                        }`} 
                        placeholder="11 Haneli" 
                      />
                      {(tcNo.startsWith('0') || (tcNo.length === 11 && !tcValidation.valid)) && (
                        <p className="text-[10px] text-red-400 mt-1.5 font-semibold">
                          {tcValidation.reason}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Doğum Tarihi <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm focus:border-emerald-500 outline-none" />
                        {isEkgRecommended && (
                          <div className="absolute -bottom-4 right-0 text-[9px] text-indigo-400 font-bold flex items-center">
                            <AlertCircle className="w-2.5 h-2.5 mr-1" />
                            {patientAge} Yaş (EKG Önerildi)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {matchingExternal?.resultPdfPath && (
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-400 flex items-center">
                      <Check className="w-4 h-4 mr-2 shrink-0 text-emerald-400" />
                      <span>Bu T.C. için kurumdan indirilmiş tetkik raporu mevcut. Sevk oluşturulduğunda rapor otomatik bağlanacaktır.</span>
                    </div>
                  )}
                  {!isExternalRecord ? (
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block ml-1">Telefon Numarası <span className="text-[9px] text-slate-400 font-normal">(WhatsApp İçin)</span></label>
                      <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm focus:border-emerald-500 outline-none placeholder-slate-600" placeholder="05XX XXX XX XX" />
                    </div>
                  ) : (
                    <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-500 italic">
                      Dışarıdan tetkikte telefon numarası kaydedilmez.
                    </div>
                  )}
                  
                  {/* Sadece Kayıt Modu Butonu (Masaüstü) */}
                  {isExternalRecord && (
                    <button 
                      type="button"
                      onClick={(e) => handleSubmit(e, false)}
                      disabled={!isStep1Valid}
                      className={`w-full mt-4 py-3 rounded-lg font-bold text-white shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-95 ${
                        !isStep1Valid ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/30'
                      }`}
                    >
                      <Save className="w-4 h-4" />
                      <span className="text-sm">
                        {initialData ? 'GÜNCELLE' : 'SADECE KAYIT OLUŞTUR'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isExternalRecord ? (
              <div className="col-span-12 lg:col-span-8 flex flex-col items-center justify-center p-8 bg-slate-900/40 border border-slate-800/80 rounded-2xl text-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                  <User className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Dışarıdan Tetkik Modu (Sadece Kayıt)</h3>
                <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
                  Bu modda tetkik seçimi ve kurum ataması gerekmez. Ücret tahsilatı (kasa) yapılmaz, sevk belgesi yazdırılmaz ve hastaya/kuruma mesaj gitmez. Sadece personelin kaydı sisteme işlenir.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2.5 rounded-xl">
                  <span>✓ 0 ₺ Ücret / Kasa Dışı</span>
                  <span>•</span>
                  <span>✓ Sevk Belgesi Yok</span>
                  <span>•</span>
                  <span>✓ Bildirim Mesajı Yok</span>
                </div>
              </div>
            ) : (
              <>
                {/* COLUMN 2: NE? (Tetkikler) - lg:col-span-5 */}
            <div className={`col-span-12 lg:col-span-5 flex flex-col transition-all duration-300 lg:min-h-0 min-h-fit ${!selectedCompanyData && !initialData ? 'opacity-40 pointer-events-none' : ''}`}>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-1 lg:h-full h-auto flex flex-col shadow-sm overflow-hidden">
                <div className="p-3 border-b border-slate-800 flex justify-between items-center shrink-0">
                  <h3 className="font-bold text-slate-200 flex items-center text-sm">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
                    İstenen Tetkikler <span className="text-red-500 ml-1">*</span>
                  </h3>
                  <div className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                    {selectedExamIds.length} seçildi
                  </div>
                </div>
                
                <div className="p-3 flex-1 lg:overflow-y-auto overflow-visible custom-scrollbar">
                  <div className="grid grid-cols-2 gap-2">
                    {sortedExams.map(exam => {
                      const isSelected = selectedExamIds.includes(exam.name);
                      const isDefault = effectiveDefaultExams.includes(exam.name);
                      const isEkgAndMandatory = !initialData && isEkgRecommended && exam.name === 'EKG';
                      
                      return (
                        <button
                          key={exam.id}
                          type="button"
                          onClick={() => toggleExam(exam.name)}
                          className={`relative group p-3 rounded-lg border text-left transition-all duration-150 flex flex-col justify-between min-h-[70px] ${
                            isSelected 
                              ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-900/40 transform scale-[1.01]' 
                              : 'bg-slate-950 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
                          } overflow-hidden`}
                        >
                          <div className={`flex justify-between items-start w-full ${pendingRemoveExam === exam.name ? 'opacity-20' : ''} transition-opacity`}>
                            <span className={`text-xs font-bold leading-tight pr-3 ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                              {exam.name}
                            </span>
                            {isSelected && (
                              <div className="bg-white/20 p-0.5 rounded-full shrink-0">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          
                          <div className={`mt-1 flex items-end justify-between w-full ${pendingRemoveExam === exam.name ? 'opacity-20' : ''} transition-opacity`}>
                            <span className={`text-[9px] font-mono px-1 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-500'}`}>
                              {exam.code}
                            </span>
                            <span className={`text-xs font-bold ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                              ₺{exam.price}
                            </span>
                          </div>

                          {pendingRemoveExam === exam.name && (
                            <div className="absolute inset-0 flex items-center justify-center bg-red-600/90 backdrop-blur-sm">
                              <span className="text-[10px] font-bold text-white text-center leading-tight p-2 flex items-center">
                                <Trash2 className="w-3 h-3 mr-1" />
                                Kaldırmak için tekrar<br/>tıklayın
                              </span>
                            </div>
                          )}

                          {isEkgAndMandatory && !isDefault && (
                            <div className="absolute -top-1.5 -right-1.5 bg-indigo-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow border-2 border-slate-900 flex items-center z-10">
                              <AlertCircle className="w-2 h-2 mr-1" />
                              Önerildi
                            </div>
                          )}
                          {isDefault && (
                            <div className="absolute -top-1.5 -right-1.5 bg-blue-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow border-2 border-slate-900 flex items-center z-10">
                              Zorunlu
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* COLUMN 3: NEREYE & ONAY - lg:col-span-3 */}
            <div className={`col-span-12 lg:col-span-3 flex flex-col lg:h-full h-auto transition-all duration-300 lg:min-h-0 min-h-fit ${!selectedCompanyData && !initialData ? 'opacity-40 pointer-events-none' : ''}`}>
              
              {/* Scrollable Upper Section */}
              <div className="flex-1 lg:overflow-y-auto overflow-visible custom-scrollbar pr-1 space-y-4 mb-4">
                
                {/* Kurum Seçimi */}
                <div className={`bg-slate-900 border rounded-xl p-4 shadow-sm transition-colors ${!selectedInstitutionId ? 'border-purple-500/50 shadow-purple-900/20' : 'border-slate-800'}`}>
                  <div className="flex items-center mb-3">
                    <div className="p-1.5 bg-purple-500/10 rounded-lg mr-2">
                      <MapPin className="w-4 h-4 text-purple-500" />
                    </div>
                    <h3 className="font-bold text-slate-200 text-sm">Sevk Kurumu <span className="text-red-500 ml-1">*</span></h3>
                  </div>
                  
                  <div className="relative">
                    <select 
                      value={selectedInstitutionId} 
                      onChange={e => setSelectedInstitutionId(e.target.value)}
                      className={`w-full px-3 py-2.5 bg-slate-950 border rounded-lg text-xs text-white outline-none appearance-none transition-colors truncate pr-8 ${!selectedInstitutionId ? 'border-purple-500/50 text-slate-400' : 'border-slate-700 focus:border-purple-500'}`}
                    >
                      <option value="">Kurum Seçiniz (Zorunlu)</option>
                      {institutions.map(inst => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
                  </div>
                </div>

                {/* Sevk Notu */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 mb-2 block ml-1">Sevk Notu (Opsiyonel)</label>
                    <textarea 
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Özel bir not ekleyin..."
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:border-slate-500 outline-none resize-none"
                    />
                  </div>
                  {notes && (
                    <label className="flex items-center space-x-2 cursor-pointer bg-slate-950/40 p-2 rounded-lg border border-slate-800 hover:bg-slate-950/80 transition-all select-none">
                      <input 
                        type="checkbox" 
                        checked={notesShow} 
                        onChange={e => setNotesShow(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-slate-700 text-blue-600 bg-slate-950 focus:ring-blue-500 focus:ring-offset-slate-900"
                      />
                      <span className="text-[11px] font-medium text-slate-300">Özel Not Kağıtta/Belgede Görünsün</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Sticky Bottom Section (Price & Save) */}
              <div className="mt-auto shrink-0 bg-slate-800 rounded-xl p-4 border border-slate-700 shadow-lg relative overflow-hidden">
                
                {/* Ödeme Yöntemi */}
                <div className="mb-3">
                  <span className="text-[10px] text-slate-400 font-medium uppercase mb-1 block">Ödeme Tipi</span>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() => setPaymentMethod('INVOICE')}
                      className={`w-full flex items-center px-2 py-1.5 rounded border transition-all ${paymentMethod === 'INVOICE' ? 'bg-blue-600/20 border-blue-500 text-blue-200' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                    >
                      <Receipt className="w-3.5 h-3.5 mr-2" />
                      <span className="text-xs font-bold">FATURA (Cari)</span>
                      {paymentMethod === 'INVOICE' && <Check className="w-3.5 h-3.5 ml-auto text-blue-400" />}
                    </button>
                    
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => setPaymentMethod('CASH')}
                        className={`flex items-center justify-center px-2 py-1.5 rounded border transition-all ${paymentMethod === 'CASH' ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                      >
                        <Banknote className="w-3.5 h-3.5 mr-1.5" />
                        <span className="text-[10px] font-bold">ELDEN (Nakit)</span>
                      </button>
                      <button
                        onClick={() => setPaymentMethod('POS')}
                        className={`flex items-center justify-center px-2 py-1.5 rounded border transition-all ${paymentMethod === 'POS' ? 'bg-purple-600/20 border-purple-500 text-purple-200' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                      >
                        <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                        <span className="text-[10px] font-bold">ELDEN (Pos)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tutar */}
                <div className="mb-4 pt-2 border-t border-slate-700/50 flex justify-between items-center">
                  <div>
                    <div className="text-lg font-black text-white tracking-tight">₺{estimatedPrice.toLocaleString('tr-TR')}</div>
                  </div>
                  <button 
                    onClick={() => onClose()}
                    className="text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded hover:bg-slate-900 transition-colors"
                  >
                    Vazgeç
                  </button>
                </div>

                {/* Buton */}
                <button 
                  onClick={(e) => handleSubmit(e, !initialData ? settings.autoPrintReferral : false)}
                  disabled={!isFormValid}
                  className={`w-full py-3 rounded-lg font-bold text-white shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-95 ${
                    !isFormValid ? 'bg-slate-700 text-slate-500 cursor-not-allowed' :
                    paymentMethod === 'CASH' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30' : 
                    paymentMethod === 'POS' ? 'bg-purple-600 hover:bg-purple-500 shadow-purple-900/30' :
                    'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span className="text-sm">
                    {!isFormValid && selectedInstitutionId === '' ? 'KURUM SEÇİNİZ' : (initialData ? 'GÜNCELLE' : 'KAYDI OLUŞTUR')}
                  </span>
                </button>
              </div>

            </div>
            </>
          )}

          </div>
        </div>
      )}

      {/* Ödeme Tipi Hatırlatma / Onay Pop-up'ı */}
      {false && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Background Accent Deco */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 to-purple-500" />
            
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 bg-sky-500/10 rounded-xl text-sky-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Ödeme Tipi Hatırlatması</h3>
                <p className="text-xs text-slate-400">Seçilen ödeme yöntemi fatura değildir.</p>
              </div>
            </div>

            <p className="text-slate-300 text-sm mb-6 leading-relaxed">
              Ödeme yöntemi olarak fatura harici bir tip belirlediniz. 
              Lütfen ödemenin tahsilat şeklini onaylayın: <strong className="text-white">Nakit mi, POS mu?</strong>
            </p>

            {/* Seçim Seçenekleri */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                type="button"
                onClick={() => executeSubmit('CASH', pendingPrint)}
                className="flex flex-col items-center justify-center p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 transition-all cursor-pointer group active:scale-95"
              >
                <Banknote className="w-8 h-8 mb-2 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold">ELDEN (Nakit)</span>
                <span className="text-[10px] text-slate-400 mt-1">Nakit olarak tahsil edildi</span>
              </button>

              <button
                type="button"
                onClick={() => executeSubmit('POS', pendingPrint)}
                className="flex flex-col items-center justify-center p-4 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 transition-all cursor-pointer group active:scale-95"
              >
                <CreditCard className="w-8 h-8 mb-2 text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold">ELDEN (Pos)</span>
                <span className="text-[10px] text-slate-400 mt-1">Kredi kartı / POS tahsilatı</span>
              </button>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => {
                  executeSubmit(paymentMethod, pendingPrint);
                }}
                className="flex-1 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors active:scale-95"
              >
                Mevcutla Devam Et ({paymentMethod === 'CASH' ? 'Nakit' : 'POS'})
              </button>
              
              <button
                type="button"
                onClick={() => setShowPaymentReminder(false)}
                className="px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 text-xs font-semibold transition-colors active:scale-95"
              >
                Vazgeç
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
