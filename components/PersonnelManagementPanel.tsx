/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useMemo, useRef, useState } from 'react';
import { UserCheck, Stethoscope, Plus, Trash2, Edit2, Check, X, RefreshCw, Sparkles, ArrowRight, Upload } from 'lucide-react';
import { AppSettings, Company } from '../types';

interface PersonnelManagementPanelProps {
  settings: AppSettings;
  companies: Company[];
  onUpdateSettings: (s: AppSettings) => void;
  onRefreshData?: () => void;
}

const INVALID_NAMES = new Set(['-', '.', 'belirlenmedi', 'ek2 firmaya teslim', 'dr', 'al.,', 'yok']);

const normKey = (s: string | undefined) =>
  String(s || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/\u0307/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const PersonnelManagementPanel: React.FC<PersonnelManagementPanelProps> = ({
  settings,
  companies,
  onUpdateSettings,
  onRefreshData,
}) => {
  const initialSpecialists = useMemo(() => {
    if (Array.isArray(settings.specialists) && settings.specialists.length > 0) {
      return [...settings.specialists].sort((a, b) => a.localeCompare(b, 'tr'));
    }
    const map = new Map<string, string>();
    companies.forEach(c => {
      const raw = String(c.assignedSpecialist || '').replace(/\s+/g, ' ').trim();
      const k = normKey(raw);
      if (raw && raw.length >= 3 && !INVALID_NAMES.has(k) && !map.has(k)) {
        map.set(k, raw);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [settings.specialists, companies]);

  const initialDoctors = useMemo(() => {
    if (Array.isArray(settings.doctors) && settings.doctors.length > 0) {
      return [...settings.doctors].sort((a, b) => a.localeCompare(b, 'tr'));
    }
    const map = new Map<string, string>();
    companies.forEach(c => {
      const raw = String(c.assignedDoctor || '').replace(/\s+/g, ' ').trim();
      const k = normKey(raw);
      if (raw && raw.length >= 3 && !INVALID_NAMES.has(k) && !map.has(k)) {
        map.set(k, raw);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [settings.doctors, companies]);

  const [newSpec, setNewSpec] = useState('');
  const [newDoc, setNewDoc] = useState('');
  const [editingSpecIdx, setEditingSpecIdx] = useState<number | null>(null);
  const [editingSpecVal, setEditingSpecVal] = useState('');
  const [editingDocIdx, setEditingDocIdx] = useState<number | null>(null);
  const [editingDocVal, setEditingDocVal] = useState('');

  const [specMappings, setSpecMappings] = useState<Record<string, string>>({});
  const [docMappings, setDocMappings] = useState<Record<string, string>>({});
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const katipInputRef = useRef<HTMLInputElement>(null);

  const handleImportKatip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsImporting(true);
    try {
      const isCsv = /\.(csv|txt)$/i.test(file.name);
      const payload: any = { fileName: file.name };
      if (isCsv) {
        payload.csvText = await file.text();
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Dosya okunamadı.'));
          reader.readAsDataURL(file);
        });
        payload.fileBase64 = dataUrl.replace(/^data:[^;]+;base64,/i, '');
      }
      const { getApiToken } = await import('../services/useServerData');
      const token = getApiToken();
      const res = await fetch('/api/personnel/import-isgkatip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const fUpd = data.faturaSync?.updatedFirms ?? '-';
        setStatusMessage(`İSG-KATİP aktarıldı: Sevk ${data.matchedCompanies} firma (${data.updatedSpecialists} uzman, ${data.updatedDoctors} hekim), Fatura ${fUpd} firma güncellendi.`);
        if (onRefreshData) onRefreshData();
        else window.location.reload();
      } else {
        alert(data.error || 'İSG-KATİP aktarımı başarısız.');
      }
    } catch (err: any) {
      alert(err?.message || 'Sunucu bağlantı hatası.');
    } finally {
      setIsImporting(false);
    }
  };

  const saveLists = (nextSpecs: string[], nextDocs: string[]) => {
    onUpdateSettings({
      ...settings,
      specialists: [...nextSpecs].sort((a, b) => a.localeCompare(b, 'tr')),
      doctors: [...nextDocs].sort((a, b) => a.localeCompare(b, 'tr')),
    });
    setStatusMessage('Uzman ve hekim listesi kaydedildi.');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleAddSpecialist = () => {
    const clean = newSpec.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (initialSpecialists.some(s => normKey(s) === normKey(clean))) {
      alert('Bu İSG Uzmanı listede zaten mevcut.');
      return;
    }
    saveLists([...initialSpecialists, clean], initialDoctors);
    setNewSpec('');
  };

  const handleAddDoctor = () => {
    const clean = newDoc.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (initialDoctors.some(d => normKey(d) === normKey(clean))) {
      alert('Bu İşyeri Hekimi listede zaten mevcut.');
      return;
    }
    saveLists(initialSpecialists, [...initialDoctors, clean]);
    setNewDoc('');
  };

  const handleRemoveSpecialist = (name: string) => {
    if (!window.confirm(`"${name}" İSG Uzmanları listesinden kaldırılsın mı?`)) return;
    saveLists(initialSpecialists.filter(s => s !== name), initialDoctors);
  };

  const handleRemoveDoctor = (name: string) => {
    if (!window.confirm(`"${name}" İşyeri Hekimleri listesinden kaldırılsın mı?`)) return;
    saveLists(initialSpecialists, initialDoctors.filter(d => d !== name));
  };

  const handleSaveEditSpec = (oldName: string) => {
    const clean = editingSpecVal.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    saveLists(initialSpecialists.map(s => (s === oldName ? clean : s)), initialDoctors);
    setEditingSpecIdx(null);
  };

  const handleSaveEditDoc = (oldName: string) => {
    const clean = editingDocVal.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    saveLists(initialSpecialists, initialDoctors.map(d => (d === oldName ? clean : d)));
    setEditingDocIdx(null);
  };

  // Find messy company names that don't match clean list exactly
  const masterSpecExact = useMemo(() => new Set(initialSpecialists.map(s => normKey(s))), [initialSpecialists]);
  const masterDocExact = useMemo(() => new Set(initialDoctors.map(d => normKey(d))), [initialDoctors]);

  const rawCompanySpecs = useMemo(() => {
    const counts = new Map<string, { raw: string; count: number }>();
    companies.forEach(c => {
      const raw = String(c.assignedSpecialist || '').trim();
      const k = normKey(raw);
      if (!raw || k === 'belirlenmedi' || k === '-' || k === '.') return;
      // Show if not in master list OR differs in exact string casing
      if (!initialSpecialists.includes(raw)) {
        const cur = counts.get(raw) || { raw, count: 0 };
        cur.count++;
        counts.set(raw, cur);
      }
    });
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [companies, initialSpecialists]);

  const rawCompanyDocs = useMemo(() => {
    const counts = new Map<string, { raw: string; count: number }>();
    companies.forEach(c => {
      const raw = String(c.assignedDoctor || '').trim();
      const k = normKey(raw);
      if (!raw || k === 'belirlenmedi' || k === '-' || k === '.') return;
      if (!initialDoctors.includes(raw)) {
        const cur = counts.get(raw) || { raw, count: 0 };
        cur.count++;
        counts.set(raw, cur);
      }
    });
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [companies, initialDoctors]);

  const handleApplyNormalize = async () => {
    const hasSpecs = Object.values(specMappings).some(Boolean);
    const hasDocs = Object.values(docMappings).some(Boolean);
    if (!hasSpecs && !hasDocs) {
      alert('Lütfen en az bir eşleştirme seçin.');
      return;
    }
    setIsNormalizing(true);
    try {
      const { getApiToken } = await import('../services/useServerData');
      const token = getApiToken();
      const res = await fetch('/api/personnel/normalize-companies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          specialistMappings: specMappings,
          doctorMappings: docMappings,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSpecMappings({});
        setDocMappings({});
        setStatusMessage(`${data.updatedCount || 0} firma kaydı temiz uzman/hekim isimleriyle güncellendi!`);
        if (onRefreshData) onRefreshData();
        else window.location.reload();
      } else {
        alert(data.error || 'Güncelleme başarısız.');
      }
    } catch (err: any) {
      alert(err?.message || 'Sunucu bağlantı hatası.');
    } finally {
      setIsNormalizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-indigo-950/40 border border-indigo-500/30 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Tek Merkez Uzman & Hekim Yönetimi (Sevk → Fatura & Sertifika)</span>
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            Buraya eklediğiniz temiz <strong>İSG Uzmanları</strong> listesi doğrudan <strong>Sertifika (ProCertify)</strong> kullanıcı giriş listesini oluşturur. Hem İSG Uzmanları hem İşyeri Hekimleri ise <strong>Fatura</strong> ve <strong>Sevk</strong> firma kartlarındaki seçim listelerine otomatik gider.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={katipInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportKatip}
            className="hidden"
          />
          <button
            type="button"
            disabled={isImporting}
            onClick={() => katipInputRef.current?.click()}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isImporting ? 'Aktarılıyor...' : 'İSG-KATİP Excel/CSV Yükle'}</span>
          </button>
          {statusMessage && (
            <div className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-bold">
              ✓ {statusMessage}
            </div>
          )}
        </div>
      </div>

      {!settings.specialists && (
        <div className="bg-amber-950/40 border border-amber-500/30 p-3 rounded-xl flex items-center justify-between gap-3">
          <span className="text-xs text-amber-200">
            Şu anda firmalardan otomatik taranmış geçici liste gösteriliyor. Temizleyip kilitlemek için <strong>"Mevcut Temiz Listeyi Onayla & Kaydet"</strong> butonuna basın.
          </span>
          <button
            type="button"
            onClick={() => saveLists(initialSpecialists, initialDoctors)}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg whitespace-nowrap"
          >
            Listeyi Kaydet
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* İSG Uzmanları */}
        <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-500/15 text-blue-400 rounded-lg">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">İSG Uzmanları ({initialSpecialists.length})</h4>
                <p className="text-[11px] text-slate-400">Sertifika kullanıcıları buradan gelir</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newSpec}
              onChange={e => setNewSpec(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSpecialist(); } }}
              placeholder="Yeni İSG Uzmanı Adı Soyadı..."
              className="flex-1 bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-3 py-2 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={handleAddSpecialist}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Ekle
            </button>
          </div>

          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
            {initialSpecialists.map((spec, idx) => (
              <div key={spec} className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-lg">
                {editingSpecIdx === idx ? (
                  <div className="flex items-center gap-1.5 flex-1">
                    <input
                      type="text"
                      value={editingSpecVal}
                      onChange={e => setEditingSpecVal(e.target.value)}
                      className="flex-1 bg-slate-900 border border-blue-500 rounded px-2 py-1 text-xs text-white outline-none"
                    />
                    <button type="button" onClick={() => handleSaveEditSpec(spec)} className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"><Check className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setEditingSpecIdx(null)} className="p-1 text-slate-400 hover:bg-slate-800 rounded"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-slate-100 truncate">{spec}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        ({companies.filter(c => normKey(c.assignedSpecialist) === normKey(spec)).length} firma)
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setEditingSpecIdx(idx); setEditingSpecVal(spec); }}
                        className="p-1 text-slate-400 hover:text-blue-400 rounded"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialist(spec)}
                        className="p-1 text-slate-500 hover:text-red-400 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* İşyeri Hekimleri */}
        <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-lg">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">İşyeri Hekimleri ({initialDoctors.length})</h4>
                <p className="text-[11px] text-slate-400">Fatura ve Sevk hekim seçim listesi</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newDoc}
              onChange={e => setNewDoc(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddDoctor(); } }}
              placeholder="Yeni İşyeri Hekimi Adı Soyadı..."
              className="flex-1 bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={handleAddDoctor}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Ekle
            </button>
          </div>

          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
            {initialDoctors.map((doc, idx) => (
              <div key={doc} className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-lg">
                {editingDocIdx === idx ? (
                  <div className="flex items-center gap-1.5 flex-1">
                    <input
                      type="text"
                      value={editingDocVal}
                      onChange={e => setEditingDocVal(e.target.value)}
                      className="flex-1 bg-slate-900 border border-emerald-500 rounded px-2 py-1 text-xs text-white outline-none"
                    />
                    <button type="button" onClick={() => handleSaveEditDoc(doc)} className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"><Check className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setEditingDocIdx(null)} className="p-1 text-slate-400 hover:bg-slate-800 rounded"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-slate-100 truncate">{doc}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        ({companies.filter(c => normKey(c.assignedDoctor) === normKey(doc)).length} firma)
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setEditingDocIdx(idx); setEditingDocVal(doc); }}
                        className="p-1 text-slate-400 hover:text-emerald-400 rounded"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDoctor(doc)}
                        className="p-1 text-slate-500 hover:text-red-400 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dağınık Firma Yazımlarını Toplu Eşleştir */}
      {(rawCompanySpecs.length > 0 || rawCompanyDocs.length > 0) && (
        <div className="bg-slate-900/70 border border-amber-500/30 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-amber-300">Mevcut Firma Kayıtlarındaki Yazım Farklarını Temizle</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Eski kayıtlarda kısaltma veya farklı yazımla kalmış uzman/hekim isimlerini temiz listedeki karşılığına toplu dönüştürün (Sertifika geçerlilik takibinin doğru eşleşmesi için önerilir).
              </p>
            </div>
            <button
              type="button"
              disabled={isNormalizing}
              onClick={handleApplyNormalize}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isNormalizing ? 'animate-spin' : ''}`} />
              <span>Toplu Eşleştir ve Güncelle</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {rawCompanySpecs.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-blue-300">İSG Uzmanı Eşleştirme ({rawCompanySpecs.length} farklı yazım)</div>
                {rawCompanySpecs.map(item => (
                  <div key={item.raw} className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg">
                    <span className="text-xs text-slate-300 truncate w-40 shrink-0" title={item.raw}>
                      {item.raw} <span className="text-slate-500">({item.count})</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <select
                      value={specMappings[item.raw] || ''}
                      onChange={e => setSpecMappings(prev => ({ ...prev, [item.raw]: e.target.value }))}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none"
                    >
                      <option value="">-- Değiştirme --</option>
                      {initialSpecialists.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {rawCompanyDocs.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-emerald-300">İşyeri Hekimi Eşleştirme ({rawCompanyDocs.length} farklı yazım)</div>
                {rawCompanyDocs.map(item => (
                  <div key={item.raw} className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg">
                    <span className="text-xs text-slate-300 truncate w-40 shrink-0" title={item.raw}>
                      {item.raw} <span className="text-slate-500">({item.count})</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <select
                      value={docMappings[item.raw] || ''}
                      onChange={e => setDocMappings(prev => ({ ...prev, [item.raw]: e.target.value }))}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none"
                    >
                      <option value="">-- Değiştirme --</option>
                      {initialDoctors.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
