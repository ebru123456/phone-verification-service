require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ----- VERİTABANI AYARLARI -----
const veritabaniAyar = {
  host: process.env.DB_HOST || 'db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'phone_db',
};

// Havuz (connection pool)
let havuz;
async function havuzGetir() {
  if (!havuz) {
    havuz = await mysql.createPool({
      host: veritabaniAyar.host,
      user: veritabaniAyar.user,
      password: veritabaniAyar.password,
      database: veritabaniAyar.database,
      waitForConnections: true,
      connectionLimit: 10
    });
  }
  return havuz;
}

// ----- TELEFON NUMARASI DOĞRULAMA -----
function numaraDogrula(numaraMetni) {
  if (typeof numaraMetni !== 'string') return { hata: 'HATALI_FORMAT' };
  numaraMetni = numaraMetni.trim();
  if (numaraMetni.length !== 6) return { hata: 'HATALI_FORMAT' };
  for (let i = 0; i < 6; i++) {
    const ch = numaraMetni[i];
    if (ch < '0' || ch > '9') return { hata: 'HATALI_FORMAT' };
  }

  const rakamlar = numaraMetni.split('').map(Number);
  const hepsiSifir = rakamlar.every(r => r === 0);
  const ilkUcToplam = rakamlar[0] + rakamlar[1] + rakamlar[2];
  const sonUcToplam = rakamlar[3] + rakamlar[4] + rakamlar[5];
  const tekToplam = rakamlar[0] + rakamlar[2] + rakamlar[4];
  const ciftToplam = rakamlar[1] + rakamlar[3] + rakamlar[5];

  const kurallar = {
    sifirOlmayanVarMi: !hepsiSifir,
    ilk3EsitSon3: ilkUcToplam === sonUcToplam,
    tekEsitCift: tekToplam === ciftToplam
  };

  return {
    number: numaraMetni,
    rules: kurallar,
    isValid: kurallar.sifirOlmayanVarMi && kurallar.ilk3EsitSon3 && kurallar.tekEsitCift
  };
}

// ----- POST /api/phone/validate -----
app.post('/api/phone/validate', (req, res) => {
  const { number } = req.body || {};
  if (typeof number !== 'string') {
    return res.status(400).json({ error: 'Bad Request: number must be string' });
  }
  const sonuc = numaraDogrula(number);
  if (sonuc.hata === 'HATALI_FORMAT') {
    return res.status(400).json({ error: 'Bad format: must be 6 digits' });
  }
  return res.json(sonuc);
});

// ----- POST /api/registration -----
app.post('/api/registration', async (req, res) => {
  const { name, email, phone } = req.body || {};
  const ad = typeof name === 'string' ? name.trim() : name;
  const eposta = typeof email === 'string' ? email.trim() : email;
  const telefon = typeof phone !== 'undefined' ? String(phone).trim() : phone;

  if (!ad || !eposta || !telefon) {
    return res.status(400).json({ status: 'error', message: 'Eksik alan' });
  }

  const sonuc = numaraDogrula(telefon);
  if (sonuc.hata === 'HATALI_FORMAT') {
    return res.status(400).json({ status: 'error', message: 'Telefon 6 basamaklı olmalı' });
  }
  if (!sonuc.isValid) {
    return res.status(422).json({ status: 'denied', message: 'Geçersiz telefon numarası. Lütfen yeni bir numara deneyin.', isValid: false });
  }

  try {
    const p = await havuzGetir();

    // <<< EKLENDİ: Aynı telefon numarası kontrolü >>>
    const [existing] = await p.execute('SELECT * FROM registrations WHERE phone = ?', [telefon]);
    if (existing.length > 0) {
      return res.status(409).json({ status: "error", message: "Bu telefon zaten kayıtlı." });
    }

    // kayıt ekleme
    const [eklemeSonuc] = await p.execute(
      'INSERT INTO registrations (name, email, phone) VALUES (?, ?, ?)',
      [ad, eposta, telefon]
    );
    const yeniId = eklemeSonuc.insertId;
    const [satirlar] = await p.execute('SELECT created_at FROM registrations WHERE id = ?', [yeniId]);
    const olusTarihi = satirlar[0] ? satirlar[0].created_at : null;

    return res.status(201).json({
      status: 'accepted',
      message: 'Telefon numarası geçerli, kayıt başarıyla oluşturuldu.',
      data: { id: yeniId, name: ad, email: eposta, phone: telefon, createdAt: olusTarihi }
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ status: 'error', message: 'Bu telefon zaten kayıtlı.' });
    }
    console.error('DB error:', err);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

// ----- GET /api/phone/count -----
let onbellekSayisi = null;
app.get('/api/phone/count', (req, res) => {
  if (onbellekSayisi !== null) return res.json({ count: onbellekSayisi });

  let sayac = 0;
  for (let a1 = 0; a1 < 10; a1++) {
    for (let a2 = 0; a2 < 10; a2++) {
      for (let a3 = 0; a3 < 10; a3++) {
        for (let a4 = 0; a4 < 10; a4++) {
          for (let a5 = 0; a5 < 10; a5++) {
            for (let a6 = 0; a6 < 10; a6++) {
              if (a1===0 && a2===0 && a3===0 && a4===0 && a5===0 && a6===0) continue;
              if (a1 + a2 + a3 !== a4 + a5 + a6) continue;
              if ((a1 + a3 + a5) !== (a2 + a4 + a6)) continue;
              sayac++;
            }
          }
        }
      }
    }
  }

  onbellekSayisi = sayac;
  return res.json({ count: sayac });
});

// ----- GET /api/registrations/recent -----
app.get('/api/registrations/recent', async (req, res) => {
  try {
    const p = await havuzGetir();
    const [satirlar] = await p.execute('SELECT id, name, email, phone, created_at FROM registrations ORDER BY created_at DESC LIMIT 10');
    return res.json(satirlar);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// ----- Sunucuyu başlat -----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API listening on ${PORT}`));
