/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
const fs = require('fs');
let code = fs.readFileSync('components/AdminAuthModal.tsx', 'utf-8');
code = code.replace("'Authorization': 'Bearer ' + apiToken, {", "'Authorization': 'Bearer ' + apiToken\n        }");
fs.writeFileSync('components/AdminAuthModal.tsx', code);
