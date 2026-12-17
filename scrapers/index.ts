/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { isOlderThanRetentionWindow } from '../utils/retention';

export interface ScrapedRecord {
  tcNo: string;
  fullName: string;
  protocolId: string;
  date?: string;
  company?: string;
  status: 'COMPLETED' | 'PARTIAL' | 'AWAITING_RESULT' | 'ERROR';
  pdfPath?: string;
  dicomPath?: string;
  institutionType: 'VETA' | 'INFOMED';
}

function normTrStatus(s: any): string {
  return String(s || '')
    .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
    .replace(/Ş/g, 's').replace(/ş/g, 's')
    .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/ü/g, 'u')
    .replace(/Ö/g, 'o').replace(/ö/g, 'o')
    .replace(/Ç/g, 'c').replace(/ç/g, 'c')
    .toLowerCase().replace(/\u0307/g, '').replace(/\s+/g, ' ').trim();
}

export function isValidPdfBuffer(buf: Buffer | null | undefined): boolean {
  return Boolean(buf && buf.length > 1000 && buf.slice(0, 5).toString('utf8').startsWith('%PDF'));
}

export function isValidPdfFile(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const st = fs.statSync(filePath);
    if (st.size <= 1000) return false;
    const fd = fs.openSync(filePath, 'r');
    try {
      const head = Buffer.alloc(5);
      fs.readSync(fd, head, 0, 5, 0);
      return head.toString('utf8').startsWith('%PDF');
    } finally {
      fs.closeSync(fd);
    }
  } catch (_) {
    return false;
  }
}

function ensurePdfDir(): string {
  const pdfDir = path.join(process.cwd(), 'uploads/pdfs');
  if (!fs.existsSync(pdfDir)) {
    fs.mkdirSync(pdfDir, { recursive: true });
  }
  return pdfDir;
}

function ensureDcmDir(): string {
  const dcmDir = path.join(process.cwd(), 'uploads/dicoms');
  if (!fs.existsSync(dcmDir)) {
    fs.mkdirSync(dcmDir, { recursive: true });
  }
  return dcmDir;
}

export function isValidDcmBuffer(buf: Buffer | null | undefined): boolean {
  return Boolean(buf && buf.length > 512 && buf.slice(128, 132).toString('ascii') === 'DICM');
}

export function isValidDcmFile(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const st = fs.statSync(filePath);
    if (st.size <= 512) return false;
    const fd = fs.openSync(filePath, 'r');
    try {
      const head = Buffer.alloc(132);
      const readBytes = fs.readSync(fd, head, 0, 132, 0);
      return readBytes === 132 && head.slice(128, 132).toString('ascii') === 'DICM';
    } finally {
      fs.closeSync(fd);
    }
  } catch (_) {
    return false;
  }
}

function formatDate(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

function sanitizeFilenamePart(str: string): string {
  return String(str || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50);
}

export async function launchChromiumBrowser() {
  // 1. Standart Playwright başlatmayı dene
  try {
    return await chromium.launch({ headless: true });
  } catch (e1: any) {
    console.warn('[Playwright] Standart chromium başlatma başarısız:', e1.message);
  }

  // 2. Windows servisleri için: C:\Users\<kullanıcı>\AppData\Local\ms-playwright klasörünü otomatik tara
  if (process.platform === 'win32') {
    try {
      const usersDir = 'C:\\Users';
      if (fs.existsSync(usersDir)) {
        const users = fs.readdirSync(usersDir);
        for (const u of users) {
          const candidate = path.join(usersDir, u, 'AppData', 'Local', 'ms-playwright');
          if (fs.existsSync(candidate)) {
            console.log(`[Playwright] Kullanıcı dizininde tarayıcı bulundu: ${candidate}`);
            process.env.PLAYWRIGHT_BROWSERS_PATH = candidate;
            return await chromium.launch({ headless: true });
          }
        }
      }
    } catch (e2: any) {
      console.warn('[Playwright] Users klasörü taraması başarısız:', e2.message);
    }
  }

  // 3. Sistemde kurulu Microsoft Edge ('msedge') ile başlat (Windows / Windows Server'da varsayılan)
  try {
    console.log('[Playwright] Sistemde kurulu Microsoft Edge deneniyor...');
    return await chromium.launch({ headless: true, channel: 'msedge' });
  } catch (e3: any) {
    console.warn('[Playwright] Microsoft Edge başlatılamadı:', e3.message);
  }

  // 4. Sistemde kurulu Google Chrome ('chrome') ile başlat
  try {
    console.log('[Playwright] Sistemde kurulu Google Chrome deneniyor...');
    return await chromium.launch({ headless: true, channel: 'chrome' });
  } catch (e4: any) {
    console.warn('[Playwright] Google Chrome başlatılamadı:', e4.message);
  }

  throw new Error('Tarayıcı başlatılamadı. Lütfen sunucuda "npx playwright install chromium" komutunu çalıştırın veya Google Chrome / Microsoft Edge kurulu olduğundan emin olun.');
}

export const runVetaScraper = async (
  portalUrl: string,
  username: string,
  password: string,
  targetTcs?: string[],
  limit: number = 500
): Promise<ScrapedRecord[]> => {
  const targetUrl = portalUrl || 'https://yonetimakademi.veta.com.tr/account/login';
  console.log(`[Scraper:VETA] Starting scraper for: ${targetUrl}`);
  const pdfDir = ensurePdfDir();
  const dcmDir = ensureDcmDir();
  const results: ScrapedRecord[] = [];
  const browser = await launchChromiumBrowser();
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  try {
    await page.goto(targetUrl, { timeout: 60000 });
    await page.fill("input[name*='User' i], input[type='text']", username);
    await page.fill("input[type='password']", password);
    await page.click("button[type='submit'], input[type='submit']");
    await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => null);
    await page.waitForSelector('#GrdIlsMaster', { timeout: 20000 }).catch(() => null);

    // Tarih filtresini son 50 takvim gününe (~35+ iş günü) genişlet ve Listele'ye tıkla
    const startDt = new Date();
    startDt.setDate(startDt.getDate() - 50);
    await page.evaluate((isoDate) => {
      try {
        const $ = (window as any).$;
        if (!$) return;
        $('.dx-datebox').each((idx: number, el: any) => {
          if (idx === 0) {
            const inst = $(el).data('dxDateBox');
            if (inst) inst.option('value', new Date(isoDate));
          }
        });
      } catch (_) {}
    }, startDt.toISOString());

    const listBtn = page.locator('.dx-button:has-text("Listele")').first();
    if ((await listBtn.count()) > 0) {
      await listBtn.click().catch(() => null);
      await page.waitForTimeout(2000);
      await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => null);
    }

    // Gerçek DevExtreme grid bileşeninden kayıtları çek (pageSize 500)
    const rawItems: Array<{
      recordId: string;
      dateStr: string;
      company: string;
      tcNo: string;
      fullName: string;
      statusText: string;
    }> = await page.evaluate(async () => {
      try {
        const $ = (window as any).$;
        const gridEl = $ ? $('#GrdIlsMaster') : null;
        const grid = gridEl && gridEl.length > 0 ? gridEl.dxDataGrid('instance') : null;
        if (grid) {
          grid.pageSize(500);
          await new Promise(r => setTimeout(r, 1500));
          const ds = grid.getDataSource();
          const items = ds ? (ds.items() || []) : [];
          if (items.length > 0) {
            return items.map((it: any) => ({
              recordId: String(it.Id ?? it.MURID ?? '').trim(),
              dateStr: String(it.TARIH ?? '').trim(),
              company: String(it.FIRMAADI ?? '').trim(),
              tcNo: String(it.TCNO ?? '').trim(),
              fullName: String(it.ISIM ?? '').trim(),
              statusText: String(it.ONAYDURUM ?? '').trim(),
            }));
          }
        }
      } catch (_) {}

      // Fallback: DOM tablosundan oku
      const out: any[] = [];
      const rows = document.querySelectorAll('#GrdIlsMaster table.dx-datagrid-table tbody tr.dx-data-row');
      rows.forEach((tr: any) => {
        const tds = tr.querySelectorAll('td');
        if (tds.length >= 6) {
          out.push({
            recordId: (tds[0].innerText || '').trim(),
            dateStr: (tds[1].innerText || '').trim(),
            company: (tds[2].innerText || '').trim(),
            tcNo: (tds[3].innerText || '').trim(),
            fullName: (tds[4].innerText || '').trim(),
            statusText: (tds[5].innerText || '').trim(),
          });
        }
      });
      return out;
    });

    console.log(`[Scraper:VETA] Found ${rawItems.length} rows in GrdIlsMaster.`);

    const targetSet = new Set((targetTcs || []).map(t => String(t || '').trim()).filter(Boolean));
    let orderedItems = rawItems;
    if (targetSet.size > 0) {
      const prioritized = rawItems.filter(r => targetSet.has(r.tcNo));
      const others = rawItems.filter(r => !targetSet.has(r.tcNo));
      orderedItems = [...prioritized, ...others];
    }

    const cookies = await context.cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const fetch = require('node-fetch');
    const currentPageUrl = page.url() || targetUrl;

    let processed = 0;
    for (const item of orderedItems) {
      if (processed >= limit) break;
      const tc = String(item.tcNo || '').trim();
      const recordId = String(item.recordId || '').trim();
      if (!tc || tc.length < 10 || !recordId) continue;
      if (isOlderThanRetentionWindow(item.dateStr)) continue;

      const normSt = normTrStatus(item.statusText);
      const isCompleted = normSt.includes('bitmi');
      const isPartialStatus = normSt.includes('eksik');

      const normComp = normTrStatus(item.company);
      const cleanCompany = (normComp === 'cankaya' || normComp === 'cankaya osgb') ? '' : item.company;

      const cleanTc = sanitizeFilenamePart(tc);
      const cleanRecordId = sanitizeFilenamePart(recordId);
      const pdfFileName = `${cleanTc}_${cleanRecordId}.pdf`;
      const filePath = path.join(pdfDir, pdfFileName);
      const webPdfPath = `/uploads/pdfs/${pdfFileName}`;

      if (fs.existsSync(filePath) && !isValidPdfFile(filePath)) {
        try { fs.unlinkSync(filePath); } catch (_) {}
      }

      const existingSize = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
      const hasValidExistingPdf = isValidPdfFile(filePath);
      const isTarget = targetSet.has(tc);

      const dcmFileName = `${cleanTc}_${cleanRecordId}.dcm`;
      const dcmFilePath = path.join(dcmDir, dcmFileName);
      const webDcmPath = `/uploads/dicoms/${dcmFileName}`;
      if (fs.existsSync(dcmFilePath) && !isValidDcmFile(dcmFilePath)) {
        try { fs.unlinkSync(dcmFilePath); } catch (_) {}
      }

      if (!isValidDcmFile(dcmFilePath)) {
        try {
          const dcmEndpoint = new URL(`/vmssonuc/GetDcm?id=${encodeURIComponent(recordId)}&Grup=1`, currentPageUrl).toString();
          const dRes = await fetch(dcmEndpoint, { headers: { Cookie: cookieHeader }, timeout: 35000 });
          if (dRes.ok) {
            const dBuf: Buffer = await dRes.buffer();
            if (isValidDcmBuffer(dBuf)) {
              fs.writeFileSync(dcmFilePath, dBuf);
              console.log(`[Scraper:VETA] Saved DCM for ${item.fullName} (${tc}): ${dcmFileName}`);
            }
          }
        } catch (dcmErr) {
          console.error(`[Scraper:VETA] DCM download error for ${tc} (${recordId}):`, dcmErr);
        }
      }
      const hasValidDcm = isValidDcmFile(dcmFilePath);

      if (hasValidExistingPdf && isCompleted && !isTarget) {
        results.push({
          tcNo: tc,
          fullName: item.fullName,
          protocolId: recordId,
          date: item.dateStr,
          company: cleanCompany,
          status: 'COMPLETED',
          pdfPath: webPdfPath,
          dicomPath: hasValidDcm ? webDcmPath : undefined,
          institutionType: 'VETA',
        });
        processed++;
        continue;
      }

      try {
        const pdfEndpoint = new URL(`/vmssonuc/GetPdfRapor?id=${encodeURIComponent(recordId)}&Grup=0&Recrt=1`, currentPageUrl).toString();
        const res = await fetch(pdfEndpoint, { headers: { Cookie: cookieHeader }, timeout: 25000 });
        if (res.ok) {
          const buf: Buffer = await res.buffer();
          if (isValidPdfBuffer(buf)) {
            if (buf.length >= existingSize || isCompleted || !hasValidExistingPdf) {
              fs.writeFileSync(filePath, buf);
              console.log(`[Scraper:VETA] Saved PDF for ${item.fullName} (${tc}): ${pdfFileName}`);
            }
          }
        }
      } catch (downloadErr) {
        console.error(`[Scraper:VETA] Download error for ${tc} (${recordId}):`, downloadErr);
      }

      const hasValidPdf = isValidPdfFile(filePath);
      const status: ScrapedRecord['status'] = hasValidPdf
        ? (isCompleted ? 'COMPLETED' : 'PARTIAL')
        : (isPartialStatus ? 'AWAITING_RESULT' : 'AWAITING_RESULT');

      results.push({
        tcNo: tc,
        fullName: item.fullName,
        protocolId: recordId,
        date: item.dateStr,
        company: cleanCompany,
        status,
        pdfPath: hasValidPdf ? webPdfPath : undefined,
        dicomPath: hasValidDcm ? webDcmPath : undefined,
        institutionType: 'VETA',
      });
      processed++;
    }
  } catch (err) {
    console.error('[Scraper:VETA] Main error:', err);
  } finally {
    await browser.close();
  }
  console.log(`[Scraper:VETA] Finished. Total results scraped: ${results.length}`);
  return results;
};

export const runInfomedScraper = async (
  portalUrl: string,
  username: string,
  password: string,
  targetTcs?: string[],
  limit: number = 500
): Promise<ScrapedRecord[]> => {
  const targetUrl = portalUrl || 'https://burverta.infomed.com.tr/';
  console.log(`[Scraper:INFOMED] Starting updated scraper for: ${targetUrl}`);
  const pdfDir = ensurePdfDir();
  const dcmDir = ensureDcmDir();
  const results: ScrapedRecord[] = [];

  const browser = await launchChromiumBrowser();
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    // 1. Giriş Sayfasına Git
    const loginUrl = targetUrl.includes('/Account/Login') 
      ? targetUrl 
      : 'https://burverta.infomed.com.tr/Account/Login?returnUrl=%2FWebSonuc';
    
    await page.goto(loginUrl, { timeout: 60000 });
    await page.fill('#username, input[name*="User" i], input[type="text"]', username);
    await page.fill('#userpassword, input[type="password"]', password);
    
    await Promise.all([
      page.waitForNavigation({ timeout: 45000 }).catch(() => {}),
      page.click('button:has-text("Giriş"), button[type="submit"]')
    ]);
    console.log('[Scraper:INFOMED] Login successful.');

    // 2. Doğrudan Sorgu Sayfasına Git
    await page.goto('https://burverta.infomed.com.tr/WebSonuc/Sorgu', { timeout: 60000, waitUntil: 'networkidle' });

    // 3. Tarih Aralığı Belirle (Son 50 takvim günü: ~35+ iş günü)
    const today = new Date();
    const startDate = new Date(today.getTime());
    startDate.setDate(startDate.getDate() - 50);
    const startDateStr = formatDate(startDate);
    const endDateStr = formatDate(today);
    const toIsoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    console.log(`[Scraper:INFOMED] Querying date range: ${startDateStr} - ${endDateStr}`);

    const cookies = await context.cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const fetch = require('node-fetch');
    const AdmZip = require('adm-zip');

    // Güncel Burverta (/WebSonuc/Sorgu) anti-forgery token'ını al ve doğrudan IndexListData JSON API'sini çağır
    const csrfToken = await page.evaluate(() => {
      const inp = document.querySelector('#wsSorguForm input[name="__RequestVerificationToken"], input[name="__RequestVerificationToken"]') as HTMLInputElement | null;
      return inp ? inp.value : '';
    });

    let rawRows: any[] = [];
    try {
      const params = new URLSearchParams();
      params.set('BasTarih', toIsoDate(startDate));
      params.set('BitTarih', toIsoDate(today));
      params.set('TcKimlikNo', '');
      params.set('ProtokolNo', '');
      if (csrfToken) params.set('__RequestVerificationToken', csrfToken);

      const listRes = await fetch('https://burverta.infomed.com.tr/WebSonuc/IndexListData', {
        method: 'POST',
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: params.toString(),
        timeout: 30000,
      });
      if (listRes.ok) {
        const parsed = await listRes.json().catch(() => []);
        if (Array.isArray(parsed)) rawRows = parsed;
      }

      if (rawRows.length === 0) {
        const paramsTr = new URLSearchParams();
        paramsTr.set('BasTarih', startDateStr);
        paramsTr.set('BitTarih', endDateStr);
        if (csrfToken) paramsTr.set('__RequestVerificationToken', csrfToken);
        const listRes2 = await fetch('https://burverta.infomed.com.tr/WebSonuc/IndexListData', {
          method: 'POST',
          headers: {
            Cookie: cookieHeader,
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: paramsTr.toString(),
          timeout: 30000,
        });
        if (listRes2.ok) {
          const parsed2 = await listRes2.json().catch(() => []);
          if (Array.isArray(parsed2)) rawRows = parsed2;
        }
      }
    } catch (listErr) {
      console.error('[Scraper:INFOMED] IndexListData fetch error:', listErr);
    }

    const rawRecords = rawRows.map((item: any) => ({
      protocolId: String(item.ProtokolId || ''),
      kimlikId: String(item.KimlikId || ''),
      date: item.ProtokolTarihi ? new Date(item.ProtokolTarihi).toLocaleDateString('tr-TR') : '',
      fullName: String(item.Hasta || '').trim(),
      company: String(item.CalistigiBirim || item.Firma || '').trim(),
      accountCode: String(item.Firma || '').trim(),
      tcNo: String(item.TcNo || '').trim(),
      examType: String(item.MuayeneTuru || '').trim(),
      protocolNo: String(item.ProtokolNo || '').trim()
    }));

    console.log(`[Scraper:INFOMED] Found ${rawRecords.length} records from IndexListData.`);

    // Önceliklendirme: targetTcs verilmişse bekleyenleri en öne al, ardından tüm yeni/dış kayıtları tara
    let targetList = rawRecords;
    if (targetTcs && targetTcs.length > 0) {
      const targetSet = new Set(targetTcs);
      const prioritized = rawRecords.filter((r: any) => targetSet.has(r.tcNo));
      const others = rawRecords.filter((r: any) => !targetSet.has(r.tcNo));
      targetList = [...prioritized, ...others];
    }

    const downloadInfomedDcm = async (protocolId: string, kimlikId: string, dcmFilePath: string, label: string): Promise<boolean> => {
      if (isValidDcmFile(dcmFilePath)) return true;
      try {
        const kartRes = await fetch(
          `https://burverta.infomed.com.tr/WebSonuc/Kart?id=${encodeURIComponent(protocolId)}&kimlikId=${encodeURIComponent(kimlikId || '')}`,
          { headers: { Cookie: cookieHeader }, timeout: 15000 }
        );
        if (!kartRes.ok) return false;
        const kartHtml = await kartRes.text();
        const match = kartHtml.match(/openViewer\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/);
        if (!match) return false;

        const [, pNo, bNo] = match;
        const pacsRes = await fetch(
          `https://burverta.infomed.com.tr/Pacs/PacsViewerWithPId?protokolId=${encodeURIComponent(pNo)}&barkodNo=${encodeURIComponent(bNo)}`,
          { headers: { Cookie: cookieHeader }, timeout: 15000 }
        );
        if (!pacsRes.ok) return false;
        const viewerUrl = (await pacsRes.text()).trim();
        const uidMatch = viewerUrl.match(/\/viewer\/([^?]+)/);
        if (!uidMatch) return false;
        const studyUid = uidMatch[1];

        const seriesRes = await fetch(
          `https://burverta.infomed.com.tr/wadors/studies/${encodeURIComponent(studyUid)}/series`,
          { headers: { Cookie: cookieHeader, Accept: 'application/dicom+json' }, timeout: 15000 }
        );
        if (!seriesRes.ok) return false;
        const sJson: any = await seriesRes.json();
        const seriesUid = sJson?.[0]?.['0020000E']?.Value?.[0];
        if (!seriesUid) return false;

        const metaRes = await fetch(
          `https://burverta.infomed.com.tr/wadors/studies/${encodeURIComponent(studyUid)}/series/${encodeURIComponent(seriesUid)}/metadata`,
          { headers: { Cookie: cookieHeader, Accept: 'application/dicom+json' }, timeout: 15000 }
        );
        if (!metaRes.ok) return false;
        const mJson: any = await metaRes.json();
        const objectUid = mJson?.[0]?.['00080018']?.Value?.[0];
        if (!objectUid) return false;

        const wadoUrl = `https://burverta.infomed.com.tr/wadouri?requestType=WADO&studyUID=${encodeURIComponent(studyUid)}&seriesUID=${encodeURIComponent(seriesUid)}&objectUID=${encodeURIComponent(objectUid)}&contentType=application%2Fdicom`;
        const dRes = await fetch(wadoUrl, { headers: { Cookie: cookieHeader }, timeout: 35000 });
        if (!dRes.ok) return false;
        const dBuf: Buffer = await dRes.buffer();
        if (isValidDcmBuffer(dBuf)) {
          fs.writeFileSync(dcmFilePath, dBuf);
          console.log(`[Scraper:INFOMED] Saved DCM for ${label}: ${path.basename(dcmFilePath)}`);
          return true;
        }
      } catch (dcmErr) {
        console.error(`[Scraper:INFOMED] DCM download error (${protocolId}):`, dcmErr);
      }
      return false;
    };

    let processed = 0;
    for (const rec of targetList) {
      if (processed >= limit) break;
      if (!rec.tcNo || rec.tcNo.length < 10 || !rec.protocolId) continue;
      if (isOlderThanRetentionWindow(rec.date)) continue;

      // Zaten eklendiyse atla
      if (results.some(r => r.tcNo === rec.tcNo && r.protocolId === rec.protocolId)) {
        continue;
      }

      const cleanTc = sanitizeFilenamePart(rec.tcNo);
      const cleanProtocolId = sanitizeFilenamePart(rec.protocolId);
      const pdfFileName = `${cleanTc}_${cleanProtocolId}.pdf`;
      const filePath = path.join(pdfDir, pdfFileName);
      const webPdfPath = `/uploads/pdfs/${pdfFileName}`;

      if (fs.existsSync(filePath) && !isValidPdfFile(filePath)) {
        try { fs.unlinkSync(filePath); } catch (_) {}
      }

      const dcmFileName = `${cleanTc}_${cleanProtocolId}.dcm`;
      const dcmFilePath = path.join(dcmDir, dcmFileName);
      const webDcmPath = `/uploads/dicoms/${dcmFileName}`;
      if (fs.existsSync(dcmFilePath) && !isValidDcmFile(dcmFilePath)) {
        try { fs.unlinkSync(dcmFilePath); } catch (_) {}
      }

      const existingSize = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
      const hasExistingPdf = isValidPdfFile(filePath);
      const isTarget = Boolean(targetTcs && targetTcs.includes(rec.tcNo));

      await downloadInfomedDcm(rec.protocolId, rec.kimlikId, dcmFilePath, `${rec.fullName} (${rec.tcNo})`);
      const hasValidDcm = isValidDcmFile(dcmFilePath);

      // Eğer hedef hasta DEĞİLSE ve geçerli dosya diskte zaten varsa, tekrar indirmeden atla
      if (hasExistingPdf && !isTarget) {
        results.push({
          tcNo: rec.tcNo,
          fullName: rec.fullName,
          protocolId: rec.protocolId,
          date: rec.date,
          company: rec.company,
          status: 'COMPLETED',
          pdfPath: webPdfPath,
          dicomPath: hasValidDcm ? webDcmPath : undefined,
          institutionType: 'INFOMED'
        });
        processed++;
        continue;
      }

      try {
        // 1. Onay durumunu kontrol et
        const checkUrl = `https://burverta.infomed.com.tr/Lab/ProtokolOnaysizHizmetVarMi?protokol=${rec.protocolId}`;
        let isCompleted = false;
        try {
          const checkRes = await fetch(checkUrl, { headers: { Cookie: cookieHeader }, timeout: 15000 });
          const checkText = (await checkRes.text()).trim();
          isCompleted = checkText === 'false';
        } catch (_) {}

        // 2. Rapor ZIP/PDF indir
        const downloadUrl = `https://burverta.infomed.com.tr/Lab/ProtokolTumDosyalariIndir3?protokol=${rec.protocolId}`;
        const res = await fetch(downloadUrl, { headers: { Cookie: cookieHeader }, timeout: 20000 });
        const buf = await res.buffer();

        if (buf.length > 100) {
          const isZip = buf.slice(0, 2).toString('utf-8') === 'PK';
          const isPdf = buf.slice(0, 5).toString('utf-8').startsWith('%PDF');

          let newPdfBuf: Buffer | null = null;
          if (isZip) {
            const zip = new AdmZip(buf);
            const zipEntries = zip.getEntries();
            const pdfEntry = zipEntries.find((entry: any) => entry.entryName.toLowerCase().endsWith('.pdf'));
            if (pdfEntry) {
              newPdfBuf = pdfEntry.getData();
            }
          } else if (isPdf) {
            newPdfBuf = buf;
          }

          if (isValidPdfBuffer(newPdfBuf)) {
            if ((newPdfBuf!.length >= existingSize) || isCompleted || !hasExistingPdf) {
              fs.writeFileSync(filePath, newPdfBuf!);
              console.log(`[Scraper:INFOMED] Saved PDF for ${rec.fullName} (${rec.tcNo}): ${filePath}`);
            }
          }
        }

        const hasPdf = isValidPdfFile(filePath);

        results.push({
          tcNo: rec.tcNo,
          fullName: rec.fullName,
          protocolId: rec.protocolId,
          date: rec.date,
          company: rec.company,
          status: hasPdf ? (isCompleted ? 'COMPLETED' : 'PARTIAL') : 'AWAITING_RESULT',
          pdfPath: hasPdf ? webPdfPath : undefined,
          dicomPath: hasValidDcm ? webDcmPath : undefined,
          institutionType: 'INFOMED'
        });

        processed++;
      } catch (err) {
        console.error(`[Scraper:INFOMED] Error processing protocol ${rec.protocolId}:`, err);
      }
    }
  } catch (err) {
    console.error('[Scraper:INFOMED] Main error:', err);
  } finally {
    await browser.close();
  }

  console.log(`[Scraper:INFOMED] Finished. Total results scraped: ${results.length}`);
  return results;
};

export function extractTextFromPdf(pdfPath: string): string {
  try {
    if (!fs.existsSync(pdfPath)) return '';
    const buf = fs.readFileSync(pdfPath);
    const str = buf.toString('latin1');
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    const streams: string[] = [];
    while ((match = streamRegex.exec(str)) !== null) {
      try {
        const raw = Buffer.from(match[1], 'latin1');
        streams.push(zlib.inflateSync(raw).toString('latin1'));
      } catch(e) {
        streams.push('');
      }
    }
    const charToUnicode: Record<string, string> = {};
    streams.forEach(s => {
      if (s.includes('beginbfchar')) {
        const bfRegex = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
        let m;
        while ((m = bfRegex.exec(s)) !== null) {
          charToUnicode[m[1].toLowerCase()] = String.fromCharCode(parseInt(m[2], 16));
        }
      }
      if (s.includes('beginbfrange')) {
        const bfr = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
        let r;
        while ((r = bfr.exec(s)) !== null) {
          const start = parseInt(r[1], 16);
          const end = parseInt(r[2], 16);
          let dest = parseInt(r[3], 16);
          for (let code = start; code <= end; code++) {
            const hexKey = code.toString(16).padStart(4, '0').toLowerCase();
            charToUnicode[hexKey] = String.fromCharCode(dest++);
          }
        }
      }
    });

    let fullText = '';
    streams.forEach(s => {
      if (s.includes('BT')) {
        s.replace(/<([0-9a-fA-F]+)>/g, (_, hex) => {
          let res = '';
          for (let i = 0; i < hex.length; i += 4) {
            res += charToUnicode[hex.substr(i, 4).toLowerCase()] || '';
          }
          fullText += ' ' + res;
          return '';
        });
        s.replace(/\(([^()]+)\)/g, (_, lit) => {
          fullText += ' ' + lit;
          return '';
        });
      }
      if (s.includes('Tj') || s.includes('TJ')) {
        fullText += ' ' + s;
      }
    });

    fullText += '\n' + str.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ :.,\/-]/g, ' ');
    return fullText;
  } catch (err) {
    console.error('[PDF Parser] Error reading PDF text:', err);
    return '';
  }
}

export function detectCompletedExams(pdfPath: string, allExams: string[]): string[] {
  if (!allExams || allExams.length === 0) return [];
  const text = extractTextFromPdf(pdfPath);
  if (!text) return [];

  const examPatterns = [
    { name: 'AKCİĞER GRAFİSİ', regex: /AKC[İI]ĞER|AKC[İI]GER|PA\s*GRAF|TELE\s*GRAF|RÖNTGEN|KOSTOFREN[İI]K|PARANK[İI]M/i },
    { name: 'ODYOMETRİ', regex: /ODYO|SAFSES|[İI]Ş[İI]TME\s*TEST|HAVAYOLU/i },
    { name: 'HEMOGRAM', regex: /HEMOGRAM|TAM\s*KAN|\bCBC\b|LÖKOS[İI]T|LOKOS[İI]T|ER[İI]TROS[İI]T|TROMBOS[İI]T|\bWBC\b|\bPLT\b/i },
    { name: 'EKG', regex: /\bEKG\b|ELEKTROKARD[İI]|S[İI]N[ÜU]S\s*R[İI]TM/i },
    { name: 'SFT', regex: /\bSFT\b|SOLUNUM\s*FONKS[İI]YON|SP[İI]ROMETR/i },
    { name: 'TETANOZ AŞISI', regex: /TETANOZ/i },
    { name: 'İDRAR TAHLİLİ', regex: /TAM\s*[İI]DRAR|\bT[İI]T\b|DANS[İI]TE/i },
    { name: 'AÇLIK KAN ŞEKERİ', regex: /GLUKOZ|\bAKŞ\b|AÇLIK\s*KAN/i },
    { name: 'HBS AG', regex: /HBSAG|HEPAT[İI]T\s*B/i },
    { name: 'HBSAG', regex: /HBSAG|HEPAT[İI]T\s*B/i },
    { name: 'ANTI HBS', regex: /ANT[İI]\s*HBS|ANTIHBS/i },
    { name: 'ANTİ HBS', regex: /ANT[İI]\s*HBS|ANTIHBS/i },
    { name: 'HIV', regex: /ANT[İI]\s*H[İI]V|ANTIHIV|\bH[İI]V\b/i },
    { name: 'HCV', regex: /ANT[İI]\s*HCV|ANTIHCV|\bHCV\b/i },
    { name: 'GÖZ MUAYENESİ', regex: /GÖZ\s*MUAYENE|GOZ\s*MUAYENE|GÖRME\s*KESK[İI]NL[İI]Ğ[İI]/i }
  ];

  const completed: string[] = [];
  for (const ex of allExams) {
    const cleanEx = ex.trim().toUpperCase();
    const pattern = examPatterns.find(p => p.name.toUpperCase() === cleanEx) || {
      regex: new RegExp(cleanEx.replace(/[^A-ZÇĞİÖŞÜ0-9]/gi, ''), 'i')
    };

    if (pattern.regex.test(text)) {
      completed.push(ex);
    }
  }
  return completed;
}
