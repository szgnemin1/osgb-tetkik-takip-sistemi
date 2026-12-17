/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
const fs = require('fs');
let code = fs.readFileSync('components/AdminAuthModal.tsx', 'utf-8');

// Fix fetch URL backticks
code = code.replace(/fetch\(\$\{baseUrl\}api\/admin\/verify-fallback, \{/, "fetch(baseUrl + 'api/admin/verify-fallback', {");

// Fix Authorization backticks
code = code.replace(/'Authorization': Bearer/g, "'Authorization': 'Bearer ' + apiToken");

fs.writeFileSync('components/AdminAuthModal.tsx', code);
