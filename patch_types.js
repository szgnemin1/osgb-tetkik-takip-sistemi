/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import fs from 'fs';

let content = fs.readFileSync('types.ts', 'utf8');

// Update MedicalInstitution
content = content.replace(/whatsappTemplate\?: string; \/\/ Gnderilecek mesaj tasla/g, 
  "whatsappTemplate?: string; // Gnderilecek mesaj tasla\n  portalType?: 'VETA' | 'INFOMED' | 'NONE';\n  portalUrl?: string;\n  portalUsername?: string;\n  portalPassword?: string;"
);

// Update Referral
content = content.replace(/odealStatus\?: string;/g,
  "odealStatus?: string;\n  resultPdfPath?: string;\n  lastCheckedAt?: string;"
);

fs.writeFileSync('types.ts', content);
console.log("types.ts patched");
