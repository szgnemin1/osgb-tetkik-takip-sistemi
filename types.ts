/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
export enum Status {
  PENDING = 'PENDING',       // Bekliyor (Henüz gitmedi)
  AT_HOSPITAL = 'AT_HOSPITAL', // Hastanede / Tetkikte
  AWAITING_RESULT = 'AWAITING_RESULT', // Sonuç Bekleniyor
  PARTIAL = 'PARTIAL',       // Kısmi Sonuç (Bazı tetkikler çıktı)
  COMPLETED = 'COMPLETED',   // Tamamlandı
  CANCELLED = 'CANCELLED'    // İptal
}

// Deprecated enum usage in favor of dynamic list, keeping for type safety in legacy code
export enum ExamType {
  AUDIOMETRY = 'Odyometri',
  LUNG_XRAY = 'Akciğer Grafisi',
  HEMOGRAM = 'Hemogram',
  VISION = 'Göz Muayenesi',
  EKG = 'EKG',
  TETANUS = 'Tetanoz Aşısı',
  BLOOD_SUGAR = 'Açlık Kan Şekeri',
  LIVER_FUNC = 'Karaciğer Fonksiyon Testleri'
}

export interface ExamDefinition {
  id: string;
  code: string; // Excel mapping code (e.g. "101", "HEM")
  name: string;
  price: number; // Müşteriye satılan fiyat
  cost?: number; // OSGB'ye olan maliyeti (Kurum ödemesi)
}

export interface MedicalInstitution {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  locationUrl?: string; // QR code için konum linki
  sendWhatsapp?: boolean; // WhatsApp mesajı gönderilecek mi
  whatsappTemplate?: string; // Gönderilecek mesaj taslağı
  portalType?: 'VETA' | 'INFOMED' | 'NONE';
  portalUrl?: string;
  portalUsername?: string;
  portalPassword?: string;
}

export enum HazardClass {
  LESS = 'Az Tehlikeli',
  DANGEROUS = 'Tehlikeli',
  VERY_DANGEROUS = 'Çok Tehlikeli'
}

export interface CompanySubUnit {
  id: string;
  name: string;
  hazardClass?: HazardClass;
  assignedDoctor?: string;
  assignedSpecialist?: string;
  defaultExams?: string[];
  defaultPaymentMethod?: 'CASH' | 'POS' | 'INVOICE';
  forcedInstitutionId?: string;
  notes?: string;
}

export interface Company {
  id: string;
  name: string;
  hazardClass: HazardClass;
  assignedDoctor: string;     // İşyeri Hekimi
  assignedSpecialist: string; // İSG Uzmanı
  defaultExams: string[];     // Changed from ExamType[] to string[] to support dynamic exams
  defaultPaymentMethod: 'CASH' | 'POS' | 'INVOICE'; // Firmanın varsayılan ödeme yöntemi (POS eklendi)
  forcedInstitutionId?: string; // Eğer varsa, bu firma sadece bu kuruma sevk edilebilir
  portalPassword?: string;      // Firma portalı giriş şifresi
  isPassive?: boolean;          // Pasife alınan firmalar yeni sevk ekranında görünmez
  subUnits?: CompanySubUnit[];  // Alt meslek / birim / şube tanımları
}

export interface Employee {
  id: string;
  fullName: string;
  tcNo: string;
  city?: string;
  town?: string;
  address?: string;
  birthDate?: string; // New field added
  phone?: string; // Added for WhatsApp integration
  company: string;
  companyId?: string;
  department?: string;
}

export interface Referral {
  id: string;
  companyId?: string;
  subUnitId?: string;
  subUnitName?: string;
  employee: Employee;
  exams: string[]; // Changed to string[]
  status: Status;
  referralDate: string; // ISO Date string
  notes?: string;
  notesShow?: boolean;
  resultSummary?: string;
  doctorName?: string; // Kayıt anındaki doktor
  specialistName?: string; // Kayıt anındaki uzman
  totalPrice?: number; // Müşteriden alınacak tutar
  totalCost?: number; // OSGB'nin ödeyeceği maliyet
  paymentMethod: 'CASH' | 'POS' | 'INVOICE'; // Nakit, Pos veya Cari
  targetInstitutionId?: string; // Hangi kuruma sevk edildiği
  skipNotifications?: boolean; // Sadece kayıt yaparken bildirimleri atlamak için
  isExternalRecord?: boolean; // Disaridan gelen kayit
  odealTransactionId?: string;
  odealStatus?: string;
  resultPdfPath?: string;
  dicomPath?: string;
  protocolId?: string;
  pdfUploadedAt?: string;
  pdfExpired?: boolean;
  pdfDeletedAt?: string;
  lastCheckedAt?: string;
  completedExams?: string[];
  pendingExams?: string[];
  // Sertifika (ProCertify) 4 Aşamalı İş Akışı Alanları
  doctorApproved?: boolean;
  doctorApprovedAt?: string;
  certificateCompleted?: boolean;
  certificateCompletedAt?: string;
  certificateSerialNos?: string[];
}

export interface Stats {
  total: number;
  today: number;
  totalIncome: number;
}

export interface SafeTransaction {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  description: string;
  date: string;
  category?: string;
  paymentMethod?: 'CASH' | 'POS' | 'INVOICE';
  referralId?: string;
}

export interface AppSettings {
  ekgLimitAge: number; // Age threshold for mandatory EKG (default 40)
  companyLogo?: string; // Base64 string for the logo
  autoPrintReferral: boolean; // Otomatik yazdırma ayarı
  printBackgroundLogo?: string; // Base64 string for the print background watermark
  printPageSize?: 'A4' | 'A5' | 'A6'; // Sayfa boyutu
  defaultScannerId?: string; // Varsayılan tarayıcı cihaz ID'si
  isPasswordEnabled?: boolean;
  enableAdminOtp?: boolean; // Şifre koruması aktif mi
  appPassword?: string;
  sonucPortalPassword?: string;
  odealEnabled?: boolean;
  odealMerchantKey?: string;
  odealSecretKey?: string;
  odealDeviceKey?: string;
  webhookUrl?: string; // Webhook sync target URL
  backupApiKey?: string; // API key for external sync RSS feed
  telegramBotToken?: string;
  telegramChatId?: string;
  isTelegramEnabled?: boolean;
  telegramReportPeriod?: 'none' | 'daily' | 'weekly' | 'monthly_custom';
  telegramCustomReportDay?: number;
  telegramCustomReportStartDay?: number;
  telegramCustomReportEndDay?: number;
  telegramReportHour?: number;
  telegramLastReportSent?: string;
  telegramReportPeriod2?: 'none' | 'daily' | 'weekly' | 'monthly_custom';
  telegramCustomReportDay2?: number;
  telegramCustomReportStartDay2?: number;
  telegramCustomReportEndDay2?: number;
  telegramReportHour2?: number;
  telegramLastReportSent2?: string;
  specialists?: string[];
  doctors?: string[];
}

/**
 * Converts a string to lowercase with robust Turkish characters support.
 */
export const turkishToLowerCase = (str: string | null | undefined): string => {
  if (!str) return '';
  return str
    // Standard Turkish uppercase to lowercase
    .replace(/\u0130|Ä°/g, 'i')
    .replace(/I|Ä±/g, '\u0131')
    .replace(/\u015E|Åž|ÅŸ/g, '\u015F')
    .replace(/\u011E|Äž|ÄŸ/g, '\u011F')
    .replace(/\u00DC|Ãœ|Ã¼/g, '\u00FC')
    .replace(/\u00D6|Ã–|Ã¶/g, '\u00F6')
    .replace(/\u00C7|Ã‡|Ã§/g, '\u00E7')
    .toLowerCase();
};

/**
 * Returns true if the test string contains the query string, under Turkish-friendly lowercase rules.
 */
export const turkishIncludes = (str: string | null | undefined, searchStr: string | null | undefined): boolean => {
  if (str === null || str === undefined) return false;
  if (!searchStr) return true;
  return turkishToLowerCase(str).includes(turkishToLowerCase(searchStr));
};
