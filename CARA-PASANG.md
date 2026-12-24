# Login Supabase buat Vantanime

## 1. Salin file
Salin isi zip ini ke folder proyek, timpa file yang sama. Nggak ada paket baru yang perlu di-install.

## 2. Bikin database
Supabase > **SQL Editor** > tempel semua isi `supabase/schema.sql` > **Run**.

## 3. Isi kunci
Bikin file `.env.local` di folder utama proyek (atau isi di pengaturan hosting):

    NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
    NEXT_PUBLIC_SUPABASE_ANON_KEY=publishable atau anon key

Jangan pernah pakai kunci `secret` atau `service_role`. Habis ganti nilai ini, web harus di-build ulang.

## 4. Atur Authentication
- **URL Configuration**: isi Site URL dengan alamat web, lalu tambah `https://alamat-web/**` di Redirect URLs.
- **Email**: email bawaan Supabase cuma buat uji coba (2 per jam, cuma ke anggota tim). Pilih salah satu:
  - pasang SMTP sendiri, atau
  - matikan **Confirm email**, jadi akun langsung aktif tanpa cek email.

## 5. Discord (opsional)
1. Bikin app di Discord Developer Portal > **OAuth2**.
2. Di Redirects, isi alamat callback yang ditampilkan Supabase (`https://xxxx.supabase.co/auth/v1/callback`).
3. Salin Client ID dan Client Secret ke Supabase > Authentication > Providers > **Discord**.
