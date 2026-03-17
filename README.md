# Telefon Numarasi Dogrulama Servisi

Bu proje, 6 basamakli telefon numaralalari dogrulayan ve kullanici bilgilerini kayit altina alan bir web tabanli sistemdir. Sistem mikroservis mimarisi ile gelistirilmistir ve uc servisten olusur: Backend API, MySQL veritabani ve Frontend.

## Gereksinimler

- Docker 24.x
- Docker Compose 3.8
- Web tarayicisi (Chrome vb.)

## Kurulum ve Calistirma

1. Proje klasorunde terminal acin.
2. Tum servisleri calistirmak icin:
```bash


docker-compose up --build
Tarayıcıdan http://localhost:8080 adresine gidin ve formu kullanın.
API Örnekleri
POST /api/phone/validate

Açıklama: Girilen telefon numarasını doğrular.

Örnek İstek:

{ "number": "123456" }


Örnek Yanıt:

{ "number": "123456", "isValid": true }
POST /api/registration

Açıklama: Geçerli numara ile kullanıcı kaydı oluşturur.

Örnek İstek:

{ "name": "Ali", "email": "ali@example.com", "phone": "054153" }


Örnek Yanıt:

{
  "status": "accepted",
  "message": "Kayıt başarıyla oluşturuldu",
  "data": { 
    "id": 1, 
    "name": "Ali", 
    "email": "ali@example.com", 
    "phone": "054153", 
    "createdAt": "2025-12-12T12:33:43.000Z" 
  }
}