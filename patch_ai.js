/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
const fs = require('fs');
let text = fs.readFileSync('server.ts', 'utf8');

text = text.replace('address: "Belirtilmedi"', 'address: "Cumhuriyet Mah. Atatürk Cad. No:15"');
text = text.replace('town: (town || "mudanya").toLowerCase(),', 'town: (town || "mudanya").toLowerCase(),\n          district: (town || "mudanya").toLowerCase(),');

fs.writeFileSync('server.ts', text, 'utf8');
console.log('Patched customer block via JS');
