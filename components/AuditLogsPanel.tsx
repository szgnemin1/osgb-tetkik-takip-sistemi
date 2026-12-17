/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Download, Search, Clock, Filter, Activity } from 'lucide-react';
import { getApiToken } from '../services/useServerData';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  formattedTime: string;
  category: 'CREATE' | 'UPDATE' | 'DELETE' | 'CLICK' | 'KEY' | 'AUTH' | 'WHATSAPP' | 'SYSTEM';
  action: string;
  collection?: string;
  target?: string;
  details?: string;
  ip?: string;
}

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  CREATE: { label: 'EKLEME', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  UPDATE: { label: 'DÜZENLEME', badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  DELETE: { label: 'SİLME', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  CLICK: { label: 'TIKLAMA', badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  KEY: { label: 'TUŞ', badgeClass: 'bg-slate-600/40 text-slate-200 border-slate-500/40' },
  AUTH: { label: 'GİRİŞ', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  WHATSAPP: { label: 'WHATSAPP', badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40' },
  SYSTEM: { label: 'SİSTEM', badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' }
};

export const AuditLogsPanel: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [category, setCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchLogs = useCallback(async () => {
    const token = getApiToken() || sessionStorage.getItem('api_token') || '';
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '100',
        category
      });
      if (search.trim()) params.set('search', search.trim());
      if (dateFilter) params.set('date', dateFilter);

      const res = await fetch(`/api/audit-logs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        setTotal(Number(data.total) || 0);
        setTotalPages(Math.max(1, Number(data.totalPages) || 1));
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, [page, category, search, dateFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => {
      fetchLogs();
    }, 3000);
    return () => clearInterval(t);
  }, [autoRefresh, fetchLogs]);

  const handleExportCsv = async () => {
    const token = getApiToken() || sessionStorage.getItem('api_token') || '';
    if (!token) return;
    try {
      const res = await fetch('/api/audit-logs/export', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tetkik_sistem_loglari_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (_) {}
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/70 border border-slate-700/80 rounded-xl p-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <span>Saliseli Sistem & İşlem Logları</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {total} kayıt
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Tüm ekleme, düzenleme, silme, buton tıklama ve tuş hareketleri saniye.salise (HH:mm:ss.SSS) hassasiyetinde kaydedilir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800 px-3 py-2 rounded-lg border border-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Canlı (3 sn)</span>
          </label>
          <button
            type="button"
            onClick={fetchLogs}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel (CSV) İndir</span>
          </button>
        </div>
      </div>

      {/* Filtre Çubuğu */}
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-500 mr-1" />
          {[
            { key: 'ALL', label: 'Tümü' },
            { key: 'CREATE', label: 'Ekleme' },
            { key: 'UPDATE', label: 'Düzenleme' },
            { key: 'DELETE', label: 'Silme' },
            { key: 'CLICK', label: 'Tıklama' },
            { key: 'KEY', label: 'Tuş' },
            { key: 'AUTH', label: 'Giriş' }
          ].map(opt => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setCategory(opt.key);
                setPage(1);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                category === opt.key
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={e => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
          />
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="İsim, TC, işlem, tuş ara..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Log Tablosu */}
      <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[58vh] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-950/90 text-[10px] uppercase text-slate-400 sticky top-0 z-10 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap w-44">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-emerald-400" />
                    Tarih & Saat (Salise)
                  </span>
                </th>
                <th className="py-2.5 px-2 w-24 text-center">Tür</th>
                <th className="py-2.5 px-3 w-56">İşlem</th>
                <th className="py-2.5 px-3">Detay</th>
                <th className="py-2.5 px-2 w-28 text-right">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {logs.map(log => {
                const meta = CATEGORY_META[log.category] || {
                  label: log.category,
                  badgeClass: 'bg-slate-700 text-slate-200 border-slate-600'
                };
                return (
                  <tr key={log.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-2 px-3 font-mono text-[11px] text-emerald-300 whitespace-nowrap">
                      {log.formattedTime}
                    </td>
                    <td className="py-2 px-2 text-center whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-semibold text-slate-100">
                      {log.action}
                    </td>
                    <td className="py-2 px-3 text-slate-300 break-words max-w-md">
                      {log.details || '-'}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-[10px] text-slate-500 whitespace-nowrap">
                      {log.ip || '-'}
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Kriterlere uygun log kaydı bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/70 border-t border-slate-800 text-xs">
            <span className="text-slate-400">
              Sayfa <b>{page}</b> / {totalPages} (Toplam <b>{total}</b> kayıt)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40"
              >
                Önceki
              </button>
              <button
                type="button"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40"
              >
                Sonraki
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
