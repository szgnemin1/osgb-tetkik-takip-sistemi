/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import React, { useEffect, useRef, useState } from 'react';
import dicomParser from 'dicom-parser';
import { Decoder as JpegLosslessDecoder } from 'jpeg-lossless-decoder-js';
import {
  X,
  Download,
  Image as ImageIcon,
  SunMedium,
  Move,
  Ruler,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FlipHorizontal2,
  Contrast,
  RefreshCw,
  CheckCircle,
  Loader2,
  AlertCircle,
  Trash2
} from 'lucide-react';

interface DicomViewerModalProps {
  dicomUrl: string;
  title: string;
  filename?: string;
  authToken?: string;
  onClose: () => void;
  onDoctorApprove?: () => void;
  doctorApproved?: boolean;
  doctorApproving?: boolean;
}

interface ParsedDicomImage {
  cols: number;
  rows: number;
  values: Float32Array;
  minVal: number;
  maxVal: number;
  autoWc: number;
  autoWw: number;
  isMonochrome1: boolean;
  pixelSpacing: [number, number] | null; // [rowSpacingMm, colSpacingMm]
  metadata: {
    patientName: string;
    studyDate: string;
    modality: string;
    institutionName: string;
    transferSyntax: string;
  };
}

interface RulerMeasurement {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

type ViewerTool = 'wl' | 'pan' | 'ruler';

function formatDicomDate(raw: string): string {
  const s = String(raw || '').trim();
  if (/^\d{8}$/.test(s)) {
    return `${s.slice(6, 8)}.${s.slice(4, 6)}.${s.slice(0, 4)}`;
  }
  return s || '-';
}

function parseNumTag(str: string | undefined): number | null {
  if (!str) return null;
  const first = String(str).split('\\')[0].trim();
  const n = parseFloat(first);
  return Number.isFinite(n) ? n : null;
}

function parsePixelSpacing(str: string | undefined): [number, number] | null {
  if (!str) return null;
  const parts = String(str).split('\\').map(p => parseFloat(p.trim()));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[0] > 0 && parts[1] > 0) {
    return [parts[0], parts[1]];
  }
  return null;
}

async function decodeDicomArrayBuffer(arrayBuffer: ArrayBuffer): Promise<ParsedDicomImage> {
  const byteArray = new Uint8Array(arrayBuffer);
  const dataSet = dicomParser.parseDicom(byteArray);

  const transferSyntax = String(dataSet.string('x00020010') || '1.2.840.10008.1.2').trim();
  const rows = Number(dataSet.uint16('x00280010') || 0);
  const cols = Number(dataSet.uint16('x00280011') || 0);
  const bitsAllocated = Number(dataSet.uint16('x00280100') || 16);
  const pixelRep = Number(dataSet.uint16('x00280103') || 0);
  const photometric = String(dataSet.string('x00280004') || 'MONOCHROME2').trim().toUpperCase();
  const samplesPerPixel = Number(dataSet.uint16('x00280002') || 1);
  const rescaleSlope = parseNumTag(dataSet.string('x00281053')) ?? 1;
  const rescaleIntercept = parseNumTag(dataSet.string('x00281052')) ?? 0;
  const tagWc = parseNumTag(dataSet.string('x00281050'));
  const tagWw = parseNumTag(dataSet.string('x00281051'));
  const pixelSpacing = parsePixelSpacing(dataSet.string('x00280030')) || parsePixelSpacing(dataSet.string('x00181164'));

  if (!rows || !cols) {
    throw new Error('DICOM görüntü boyutları okunamadı.');
  }

  const pixelDataElement = dataSet.elements.x7fe00010;
  if (!pixelDataElement) {
    throw new Error('DICOM dosyasında piksel verisi bulunamadı.');
  }

  const totalPixels = rows * cols;
  const values = new Float32Array(totalPixels);

  if (pixelDataElement.encapsulatedPixelData) {
    let frameBytes: Uint8Array;
    if (pixelDataElement.basicOffsetTable && pixelDataElement.basicOffsetTable.length > 0) {
      frameBytes = dicomParser.readEncapsulatedImageFrame(dataSet, pixelDataElement, 0);
    } else {
      frameBytes = dicomParser.readEncapsulatedPixelDataFromFragments(dataSet, pixelDataElement, 0);
    }

    const isJpegLossless =
      transferSyntax === '1.2.840.10008.1.2.4.70' ||
      transferSyntax === '1.2.840.10008.1.2.4.57';

    if (isJpegLossless) {
      const decoder = new JpegLosslessDecoder();
      const rawBuf = decoder.decompress(frameBytes.buffer, frameBytes.byteOffset, frameBytes.byteLength);
      if (rawBuf.byteLength >= totalPixels * 2) {
        const typed = pixelRep === 1 ? new Int16Array(rawBuf) : new Uint16Array(rawBuf);
        const len = Math.min(totalPixels, typed.length);
        for (let i = 0; i < len; i++) {
          values[i] = typed[i] * rescaleSlope + rescaleIntercept;
        }
      } else {
        const typed = new Uint8Array(rawBuf);
        const len = Math.min(totalPixels, typed.length);
        for (let i = 0; i < len; i++) {
          values[i] = typed[i] * rescaleSlope + rescaleIntercept;
        }
      }
    } else if (transferSyntax.startsWith('1.2.840.10008.1.2.4.5')) {
      const blob = new Blob([frameBytes], { type: 'image/jpeg' });
      const bitmap = await createImageBitmap(blob);
      const tmp = document.createElement('canvas');
      tmp.width = bitmap.width;
      tmp.height = bitmap.height;
      const tCtx = tmp.getContext('2d');
      if (!tCtx) throw new Error('Canvas oluşturulamadı.');
      tCtx.drawImage(bitmap, 0, 0);
      const imgData = tCtx.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const len = Math.min(totalPixels, bitmap.width * bitmap.height);
      for (let i = 0; i < len; i++) {
        values[i] = imgData[i * 4];
      }
    } else {
      throw new Error(`Desteklenmeyen sıkıştırma biçimi (${transferSyntax}). Ham .dcm olarak indirebilirsiniz.`);
    }
  } else {
    const startOffset = pixelDataElement.dataOffset;
    if (bitsAllocated <= 8) {
      const raw = new Uint8Array(byteArray.buffer, byteArray.byteOffset + startOffset, Math.min(totalPixels * samplesPerPixel, pixelDataElement.length));
      for (let i = 0; i < totalPixels; i++) {
        const idx = i * samplesPerPixel;
        values[i] = (raw[idx] || 0) * rescaleSlope + rescaleIntercept;
      }
    } else {
      const byteLen = Math.min(totalPixels * samplesPerPixel * 2, pixelDataElement.length);
      const alignedBuf = byteArray.buffer.slice(byteArray.byteOffset + startOffset, byteArray.byteOffset + startOffset + byteLen);
      const raw = pixelRep === 1 ? new Int16Array(alignedBuf) : new Uint16Array(alignedBuf);
      for (let i = 0; i < totalPixels; i++) {
        const idx = i * samplesPerPixel;
        values[i] = (raw[idx] || 0) * rescaleSlope + rescaleIntercept;
      }
    }
  }

  let minVal = Infinity;
  let maxVal = -Infinity;
  const sampleStep = Math.max(1, Math.floor(totalPixels / 15000));
  const samples: number[] = [];

  for (let i = 0; i < totalPixels; i++) {
    const v = values[i];
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
    if (i % sampleStep === 0) samples.push(v);
  }
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    minVal = 0;
    maxVal = 255;
  }

  samples.sort((a, b) => a - b);
  const p2 = samples[Math.floor(samples.length * 0.02)] ?? minVal;
  const p98 = samples[Math.floor(samples.length * 0.98)] ?? maxVal;
  const computedWw = Math.max(1, p98 - p2);
  const computedWc = (p98 + p2) / 2;

  const useTagWL =
    tagWc !== null &&
    tagWw !== null &&
    tagWw > 0 &&
    tagWc >= minVal - computedWw &&
    tagWc <= maxVal + computedWw;

  return {
    cols,
    rows,
    values,
    minVal,
    maxVal,
    autoWc: useTagWL ? tagWc! : computedWc,
    autoWw: useTagWL ? tagWw! : computedWw,
    isMonochrome1: photometric === 'MONOCHROME1',
    pixelSpacing,
    metadata: {
      patientName: String(dataSet.string('x00100010') || '').replace(/\^+/g, ' ').trim() || '-',
      studyDate: formatDicomDate(dataSet.string('x00080020') || ''),
      modality: String(dataSet.string('x00080060') || 'CR/DX').trim(),
      institutionName: String(dataSet.string('x00080080') || '').trim() || '-',
      transferSyntax,
    },
  };
}

export const DicomViewerModal: React.FC<DicomViewerModalProps> = ({
  dicomUrl,
  title,
  filename,
  authToken,
  onClose,
  onDoctorApprove,
  doctorApproved = false,
  doctorApproving = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawDicomBlobRef = useRef<Blob | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dicom, setDicom] = useState<ParsedDicomImage | null>(null);

  const [tool, setTool] = useState<ViewerTool>('wl');
  const [wc, setWc] = useState<number>(0);
  const [ww, setWw] = useState<number>(1000);
  const [invert, setInvert] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [rulers, setRulers] = useState<RulerMeasurement[]>([]);
  const [activeRuler, setActiveRuler] = useState<RulerMeasurement | null>(null);

  const dragRef = useRef<{
    active: boolean;
    mode: ViewerTool;
    startX: number;
    startY: number;
    startWc: number;
    startWw: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const fitImageToContainer = (img: ParsedDicomImage) => {
    const el = containerRef.current;
    if (!el) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const cw = Math.max(200, el.clientWidth - 24);
    const ch = Math.max(200, el.clientHeight - 24);
    const scale = Math.min(cw / img.cols, ch / img.rows);
    setZoom(Number(Math.max(0.05, Math.min(4, scale)).toFixed(3)));
    setPan({ x: 0, y: 0 });
  };

  // Fetch & decode DICOM
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDicom(null);
    setRulers([]);

    (async () => {
      try {
        const cleanUrl = dicomUrl.split('?')[0];
        const res = await fetch(cleanUrl, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        if (!res.ok) {
          throw new Error(res.status === 401 || res.status === 403
            ? 'Röntgen görüntüsüne erişim yetkiniz yok.'
            : 'Röntgen (.dcm) dosyası sunucudan alınamadı.');
        }
        const buf = await res.arrayBuffer();
        if (cancelled) return;
        rawDicomBlobRef.current = new Blob([buf], { type: 'application/dicom' });

        const parsed = await decodeDicomArrayBuffer(buf);
        if (cancelled) return;

        setDicom(parsed);
        setWc(Math.round(parsed.autoWc));
        setWw(Math.max(1, Math.round(parsed.autoWw)));
        setInvert(parsed.isMonochrome1);
        setRotation(0);
        setFlipH(false);
        setTimeout(() => {
          if (!cancelled) fitImageToContainer(parsed);
        }, 30);
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'DICOM görüntüsü çözümlenemedi.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dicomUrl, authToken]);

  // Step 1: Rebuild grayscale offscreen buffer only when WL/invert changes
  useEffect(() => {
    if (!dicom) return;
    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
    }
    const off = offscreenCanvasRef.current;
    off.width = dicom.cols;
    off.height = dicom.rows;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(dicom.cols, dicom.rows);
    const out = imgData.data;
    const vals = dicom.values;
    const low = wc - ww / 2;
    const invW = 255 / Math.max(1, ww);
    const len = vals.length;

    for (let i = 0; i < len; i++) {
      let gray = (vals[i] - low) * invW;
      if (gray < 0) gray = 0;
      else if (gray > 255) gray = 255;
      if (invert) gray = 255 - gray;
      const p = i * 4;
      out[p] = gray;
      out[p + 1] = gray;
      out[p + 2] = gray;
      out[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }, [dicom, wc, ww, invert]);

  // Step 2: Render viewport transform + rulers at 60fps
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const off = offscreenCanvasRef.current;
    if (!canvas || !container || !dicom || !off) return;

    const width = container.clientWidth;
    const height = container.clientHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + pan.x, height / 2 + pan.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -zoom : zoom, zoom);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, -dicom.cols / 2, -dicom.rows / 2);

    // Draw ruler measurements in DICOM pixel coordinate space
    const allRulers = activeRuler ? [...rulers, activeRuler] : rulers;
    for (const r of allRulers) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(1.5, 2 / zoom);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();

      const dx = r.x2 - r.x1;
      const dy = r.y2 - r.y1;
      let label = '';
      if (dicom.pixelSpacing) {
        const distMm = Math.hypot(dx * dicom.pixelSpacing[1], dy * dicom.pixelSpacing[0]);
        label = distMm >= 10 ? `${(distMm / 10).toFixed(2)} cm` : `${distMm.toFixed(1)} mm`;
      } else {
        label = `${Math.round(Math.hypot(dx, dy))} px`;
      }

      const midX = (r.x1 + r.x2) / 2;
      const midY = (r.y1 + r.y2) / 2;
      ctx.translate(midX, midY);
      if (flipH) ctx.scale(-1, 1);
      ctx.rotate((-rotation * Math.PI) / 180);
      ctx.scale(1 / zoom, 1 / zoom);

      ctx.font = 'bold 12px system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(-tw / 2 - 5, -18, tw + 10, 18);
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, -5);
      ctx.restore();
    }

    ctx.restore();
  }, [dicom, wc, ww, invert, zoom, pan, rotation, flipH, rulers, activeRuler]);

  // Convert screen pointer coordinates into DICOM pixel-centered space
  const screenToImageCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    let dx = clientX - rect.left - canvas.width / 2 - pan.x;
    let dy = clientY - rect.top - canvas.height / 2 - pan.y;

    const rad = (-rotation * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return {
      x: (flipH ? -rx : rx) / zoom,
      y: ry / zoom,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dicom) return;
    const effectiveTool: ViewerTool = e.button === 1 || e.button === 2 || e.shiftKey ? 'pan' : tool;

    if (effectiveTool === 'ruler') {
      const pt = screenToImageCoords(e.clientX, e.clientY);
      setActiveRuler({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    }

    dragRef.current = {
      active: true,
      mode: effectiveTool,
      startX: e.clientX,
      startY: e.clientY,
      startWc: wc,
      startWw: ww,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragRef.current?.active || !dicom) return;
    const d = dragRef.current;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (d.mode === 'wl') {
      const sensitivity = Math.max(1, (dicom.maxVal - dicom.minVal) / 400);
      setWw(Math.max(1, Math.round(d.startWw + dx * sensitivity)));
      setWc(Math.round(d.startWc + dy * sensitivity));
    } else if (d.mode === 'pan') {
      setPan({ x: d.startPanX + dx, y: d.startPanY + dy });
    } else if (d.mode === 'ruler') {
      const pt = screenToImageCoords(e.clientX, e.clientY);
      setActiveRuler(prev => (prev ? { ...prev, x2: pt.x, y2: pt.y } : null));
    }
  };

  const handleMouseUp = () => {
    if (dragRef.current?.mode === 'ruler' && activeRuler) {
      const len = Math.hypot(activeRuler.x2 - activeRuler.x1, activeRuler.y2 - activeRuler.y1);
      if (len > 4) {
        setRulers(prev => [...prev, activeRuler]);
      }
      setActiveRuler(null);
    }
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom(z => Number(Math.max(0.05, Math.min(8, z * factor)).toFixed(3)));
  };

  const handleReset = () => {
    if (!dicom) return;
    setWc(Math.round(dicom.autoWc));
    setWw(Math.max(1, Math.round(dicom.autoWw)));
    setInvert(dicom.isMonochrome1);
    setRotation(0);
    setFlipH(false);
    setRulers([]);
    fitImageToContainer(dicom);
  };

  const applyPreset = (preset: 'auto' | 'lung' | 'bone' | 'soft') => {
    if (!dicom) return;
    const span = Math.max(10, dicom.maxVal - dicom.minVal);
    if (preset === 'auto') {
      setWc(Math.round(dicom.autoWc));
      setWw(Math.max(1, Math.round(dicom.autoWw)));
    } else if (preset === 'lung') {
      setWc(Math.round(dicom.autoWc * 0.85));
      setWw(Math.max(1, Math.round(dicom.autoWw * 1.15)));
    } else if (preset === 'bone') {
      setWc(Math.round(dicom.minVal + span * 0.65));
      setWw(Math.max(1, Math.round(span * 0.5)));
    } else if (preset === 'soft') {
      setWc(Math.round(dicom.autoWc));
      setWw(Math.max(1, Math.round(dicom.autoWw * 0.55)));
    }
  };

  const handleDownloadDcm = () => {
    if (!rawDicomBlobRef.current) return;
    const url = URL.createObjectURL(rawDicomBlobRef.current);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'rontgen.dcm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPng = () => {
    const off = offscreenCanvasRef.current;
    if (!off) return;
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = (filename || 'rontgen.dcm').replace(/\.dcm$/i, '.png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2 md:p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-6xl h-[94vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 bg-cyan-500/15 rounded-xl border border-cyan-500/30 text-cyan-400">
              <Contrast className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">DICOM Röntgen Görüntüleyici — {title}</h3>
              <p className="text-[11px] text-slate-400 truncate">
                Sol tık sürükleyerek {tool === 'wl' ? 'parlaklık/kontrast ayarlayın' : tool === 'pan' ? 'görüntüyü kaydırın' : 'mesafe ölçün'} · Tekerlek ile yakınlaştırın
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onDoctorApprove && (
              <button
                type="button"
                onClick={onDoctorApprove}
                disabled={doctorApproving || doctorApproved}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  doctorApproved
                    ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                }`}
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{doctorApproving ? 'Onaylanıyor...' : doctorApproved ? 'Doktor Onaylı' : 'Doktor Onayladı'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!dicom}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadDcm}
              disabled={!rawDicomBlobRef.current}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.DCM İndir</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PACS Toolbar */}
        <div className="px-4 py-2 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('wl')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 border ${
                tool === 'wl' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <SunMedium className="w-3.5 h-3.5" />
              <span>Pencereleme (W/L)</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('pan')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 border ${
                tool === 'pan' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span>Kaydır</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('ruler')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 border ${
                tool === 'ruler' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Cetvel</span>
            </button>
            {rulers.length > 0 && (
              <button
                type="button"
                onClick={() => setRulers([])}
                className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-rose-300 border border-slate-700 flex items-center gap-1"
                title="Ölçümleri Temizle"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <span className="h-5 w-px bg-slate-700 mx-1 hidden sm:inline-block" />

            <button
              type="button"
              onClick={() => setZoom(z => Number(Math.min(8, z * 1.2).toFixed(3)))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Yakınlaştır"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(z => Number(Math.max(0.05, z / 1.2).toFixed(3)))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Uzaklaştır"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setInvert(v => !v)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 border ${
                invert ? 'bg-amber-600 text-white border-amber-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Contrast className="w-3.5 h-3.5" />
              <span>Ters Renk</span>
            </button>
            <button
              type="button"
              onClick={() => setRotation(r => (r + 90) % 360)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="90° Döndür"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipH(f => !f)}
              className={`p-1.5 rounded-lg border ${
                flipH ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
              title="Yatay Çevir"
            >
              <FlipHorizontal2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sıfırla</span>
            </button>
          </div>

          {/* W/L Presets */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400 mr-1 hidden md:inline">Mod:</span>
            {([
              ['auto', 'Otomatik'],
              ['lung', 'Akciğer'],
              ['bone', 'Kemik'],
              ['soft', 'Yumuşak Doku'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Viewport */}
        <div ref={containerRef} className="flex-1 bg-slate-950 relative overflow-hidden select-none">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-cyan-400 gap-3 bg-slate-950 z-10">
              <Loader2 className="w-10 h-10 animate-spin" />
              <span className="text-sm font-medium text-slate-300">DICOM röntgen dosyası yükleniyor ve çözümleniyor...</span>
            </div>
          )}

          {error && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10">
              <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/30 max-w-md space-y-3">
                <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
                <p className="text-sm text-rose-200 font-medium">{error}</p>
                {rawDicomBlobRef.current && (
                  <button
                    type="button"
                    onClick={handleDownloadDcm}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Ham .DCM Dosyasını İndir</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            onContextMenu={e => e.preventDefault()}
            className={`w-full h-full block ${
              tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : tool === 'ruler' ? 'cursor-crosshair' : 'cursor-ns-resize'
            }`}
          />
        </div>

        {/* Status Bar */}
        {dicom && (
          <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 shrink-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Hasta: <strong className="text-slate-200">{dicom.metadata.patientName}</strong></span>
              <span>Modalite: <strong className="text-cyan-400">{dicom.metadata.modality}</strong></span>
              <span>Çözünürlük: <strong className="text-slate-200">{dicom.cols}×{dicom.rows}</strong></span>
              <span>Tarih: <strong className="text-slate-200">{dicom.metadata.studyDate}</strong></span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>WC: <strong className="text-amber-300">{wc}</strong> / WW: <strong className="text-amber-300">{ww}</strong></span>
              <span>Zoom: <strong className="text-emerald-300">{Math.round(zoom * 100)}%</strong></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
