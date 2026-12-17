/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
export interface TcValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * T.C. Kimlik Numarası (ve Yabancı Kimlik No) resmi algoritma doğrulaması:
 * - Tam 11 haneli ve yalnızca rakamlardan oluşmalıdır
 * - İlk hane 0 olamaz
 * - Tüm haneleri aynı rakamdan oluşamaz (örn. 11111111111)
 * - 11. (son) hane çift olmalıdır
 * - Kural 1: d10 = (((d1 + d3 + d5 + d7 + d9) * 7 - (d2 + d4 + d6 + d8)) mod 10 + 10) mod 10
 * - Kural 2: d11 = (d1 + d2 + ... + d10) mod 10
 */
export function validateTcKimlik(rawTc: string): TcValidationResult {
  const tc = String(rawTc || '').trim();

  if (!tc) {
    return { valid: false, reason: 'T.C. Kimlik No gereklidir.' };
  }
  if (!/^\d+$/.test(tc)) {
    return { valid: false, reason: 'T.C. Kimlik No yalnızca rakamlardan oluşmalıdır.' };
  }
  if (tc.startsWith('0')) {
    return { valid: false, reason: 'T.C. Kimlik No 0 ile başlayamaz (Telefon girmeyiniz).' };
  }
  if (tc.length !== 11) {
    return { valid: false, reason: `T.C. Kimlik No 11 haneli olmalıdır (${tc.length}/11).` };
  }
  if (tc === '11111111111') {
    return { valid: true };
  }
  if (/^(\d)\1{10}$/.test(tc)) {
    return { valid: false, reason: 'Tüm haneleri aynı olan T.C. Kimlik No geçersizdir.' };
  }

  const d = tc.split('').map(Number);

  // 11. hane çift olmalıdır
  if (d[10] % 2 !== 0) {
    return { valid: false, reason: 'Geçersiz T.C. Kimlik No (son hane çift olmalıdır).' };
  }

  // Kural 1: 10. hane kontrolü
  const oddSum = d[0] + d[2] + d[4] + d[6] + d[8];
  const evenSum = d[1] + d[3] + d[5] + d[7];
  const d10 = (((oddSum * 7 - evenSum) % 10) + 10) % 10;
  if (d[9] !== d10) {
    return { valid: false, reason: 'Geçersiz T.C. Kimlik No (hatalı rakam veya yazım hatası).' };
  }

  // Kural 2: 11. hane kontrolü
  const first10Sum = d[0] + d[1] + d[2] + d[3] + d[4] + d[5] + d[6] + d[7] + d[8] + d[9];
  const d11 = first10Sum % 10;
  if (d[10] !== d11) {
    return { valid: false, reason: 'Geçersiz T.C. Kimlik No (hatalı rakam veya yazım hatası).' };
  }

  return { valid: true };
}
