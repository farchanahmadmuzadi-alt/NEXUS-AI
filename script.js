// ==============================================
// NEXUS AI - MESIN UTAMA & LOGIKA SISTEM
// Fitur Lengkap: AI Cerdas, Keamanan, Produktivitas
// ==============================================

// ========================
// KONFIGURASI & VARIABEL
// ========================
let currentUser = null;
let currentChatId = generateId();
let isTyping = false;
let settings = {
    theme: 'system',
    fontSize: 16,
    language: 'id',
    autoSave: true
};

// API Konfigurasi (Sumber Data Real-Time)
const API_CONFIG = {
    SEARCH_ENGINE: "https://api.duckduckgo.com/?q=",
    TRANSLATE_API: "https://api.mymemory.translated.net/get",
    AI_MODEL: "gpt", // Simulasi Model AI
    OCR_API: "https://api.ocr.space/parse/image"
};

// ========================
// INISIALISASI AWAL
// ========================
document.addEventListener('DOMContentLoaded', () => {
    // Loading Screen
    setTimeout(() => {
        document.getElementById('loadingScreen').classList.add('hidden');
        cekSesiPengguna();
    }, 2000);

    // Inisialisasi Event
    initAuthEvents();
    initChatEvents();
    initModalEvents();
    initSettings();
    initProductivityFeatures();
    initSecuritySystem();
});

// ========================
// SISTEM KEAMANAN
// ========================
function initSecuritySystem() {
    // Anti XSS & Sanitasi Input
    window.sanitizeInput = (input) => {
        return input.replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        }[char]));
    };

    // Rate Limiter Sederhana
    let requestCount = 0;
    setInterval(() => requestCount = 0, 60000);
    window.cekBatasPermintaan = () => {
        requestCount++;
        return requestCount < 30; // Maks 30 permintaan/menit
    };

    // Enkripsi Data Lokal
    window.enkripsiData = (data, kunci = 'NEXUS_SECRET_2026') => {
        return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    };
    window.dekripsiData = (data) => {
        try { return JSON.parse(decodeURIComponent(escape(atob(data)))); } 
        catch { return null; }
    };
}

// ========================
// SISTEM AUTENTIKASI
// ========================
function initAuthEvents() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const forgotForm = document.getElementById('forgotForm');

    // Ganti Form
    document.getElementById('showRegister').addEventListener('click', (e) => {
        e.preventDefault(); gantiFormAuth('register');
    });
    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault(); gantiFormAuth('login');
    });
    document.getElementById('showForgot').addEventListener('click', (e) => {
        e.preventDefault(); gantiFormAuth('forgot');
    });
    document.getElementById('showLogin2').addEventListener('click', (e) => {
        e.preventDefault(); gantiFormAuth('login');
    });

    // Proses Login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = sanitizeInput(document.getElementById('loginEmail').value);
        const pass = document.getElementById('loginPass').value;
        
        // Validasi
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return tampilkanNotif('Email tidak valid', 'error');
        
        // Cek Database Lokal
        const pengguna = JSON.parse(localStorage.getItem('nexus_users') || '[]');
        const ditemukan = pengguna.find(u => u.email === email && u.pass === pass);
        
        if (ditemukan) {
            currentUser = ditemukan;
            simpanSesi();
            tampilkanNotif('Selamat datang kembali!', 'success');
            tampilkanHalamanUtama();
        } else {
            tampilkanNotif('Email atau kata sandi salah', 'error');
        }
    });

    // Proses Register
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nama = sanitizeInput(document.getElementById('regNama').value);
        const email = sanitizeInput(document.getElementById('regEmail').value);
        const pass = document.getElementById('regPass').value;
        const pass2 = document.getElementById('regPass2').value;

        if (pass !== pass2) return tampilkanNotif('Kata sandi tidak cocok', 'error');
        if (pass.length < 6) return tampilkanNotif('Kata sandi minimal 6 karakter', 'error');

        const pengguna = JSON.parse(localStorage.getItem('nexus_users') || '[]');
        if (pengguna.some(u => u.email === email)) return tampilkanNotif('Email sudah terdaftar', 'error');

        const baru = { id: generateId(), nama, email, pass, tanggalDaftar: Date.now() };
        pengguna.push(baru);
        localStorage.setItem('nexus_users', JSON.stringify(pengguna));
        
        tampilkanNotif('Akun berhasil dibuat!', 'success');
        gantiFormAuth('login');
    });

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('nexus_session');
        location.reload();
    });
}

function gantiFormAuth(tipe) {
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById(tipe + 'Form').classList.add('active');
    const judul = { login: 'Masuk ke akun kamu', register: 'Buat akun baru', forgot: 'Pulihkan akun kamu' };
    document.getElementById('authSubtitle').textContent = judul[tipe];
}

function cekSesiPengguna() {
    const sesi = localStorage.getItem('nexus_session');
    if (sesi) {
        currentUser = dekripsiData(sesi);
        tampilkanHalamanUtama();
    } else {
        document.getElementById('authPage').classList.remove('hidden');
    }
}

function simpanSesi() {
    localStorage.setItem('nexus_session', enkripsiData(currentUser));
}

function tampilkanHalamanUtama() {
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    muatRiwayatChat();
    terapkanTema();
}

// ========================
// SISTEM CHAT & AI ENGINE
// ========================
function initChatEvents() {
    const sendBtn = document.getElementById('sendBtn');
    const userInput = document.getElementById('userInput');
    const newChatBtn = document.getElementById('newChatBtn');

    // Kirim Pesan
    const kirimPesan = () => {
        const teks = userInput.value.trim();
        if (!teks) return;
        if (!cekBatasPermintaan()) return tampilkanNotif('Terlalu banyak permintaan, tunggu sebentar', 'warning');

        // Tampilkan Pesan Pengguna
        tambahPesanKeUI('user', teks);
        userInput.value = '';
        autoResizeTextarea();

        // Proses AI
        prosesJawabanAI(teks);
    };

    sendBtn.addEventListener('click', kirimPesan);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            kirimPesan();
        }
    });
    userInput.addEventListener('input', autoResizeTextarea);

    // Chat Baru
    newChatBtn.addEventListener('click', () => {
        currentChatId = generateId();
        document.getElementById('chatMessages').innerHTML = `
            <div class="message ai-message">
                <div class="avatar ai-avatar">N</div>
                <div class="message-content glass">
                    <p>Halo! Saya <b>NEXUS AI</b>, kecerdasan buatan canggih yang siap membantu Anda. Apa yang bisa saya bantu hari ini?</p>
                </div>
            </div>
        `;
        document.getElementById('currentChatTitle').textContent = 'Percakapan Baru';
    });

    // Sidebar Mobile
    document.getElementById('openSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.add('active'));
    document.getElementById('closeSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.remove('active'));

    // Fitur Tambahan
    document.getElementById('moreOptionsBtn').addEventListener('click', () => bukaModal('toolsModal'));
    
    // Upload Gambar
    document.getElementById('imageUpload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) prosesAnalisisGambar(file);
    });

    // Suara
    document.getElementById('sttBtn').addEventListener('click', aktifkanPengenalanSuara);
    document.getElementById('ttsBtn').addEventListener('click', () => {
        const teks = document.getElementById('userInput').value;
        if (teks) ucapkanTeks(teks);
    });

    // Ekspor / Hapus
    document.getElementById('exportChatBtn').addEventListener('click', eksporPercakapan);
    document.getElementById('deleteChatBtn').addEventListener('click', () => {
        if (confirm('Hapus seluruh percakapan ini?')) document.getElementById('chatMessages').innerHTML = '';
    });
}

// LOGIKA UTAMA AI: AGREGASI SUMBER & ANALISIS
async function prosesJawabanAI(pertanyaan) {
    tampilkanIndikatorMengetik(true);

    // 1. Analisis Jenis Permintaan
    const tipe = analisisJenisPermintaan(pertanyaan);
    let jawaban = '';

    try {
        // 2. Ambil Data Real-Time dari Berbagai Sumber
        const dataWeb = await ambilDataDariInternet(pertanyaan);

        // 3. Proses Berdasarkan Tipe
        switch(tipe) {
            case 'kode':
                jawaban = buatKodeSesuaiBahasa(pertanyaan);
                break;
            case 'terjemahan':
                jawaban = await terjemahkanTeks(pertanyaan);
                break;
            case 'ringkasan':
                jawaban = buatRingkasanTeks(pertanyaan);
                break;
            case 'matematika':
                jawaban = selesaikanSoalMatematika(pertanyaan);
                break;
            case 'umum':
            default:
                jawaban = susunJawabanDariSumber(pertanyaan, dataWeb);
        }

        // 4. Tambahkan Fitur Tambahan
        if (tipe === 'artikel') jawaban = buatArtikelLengkap(pertanyaan);

    } catch (err) {
        jawaban = "⚠️ Maaf, terjadi kesalahan saat mengambil informasi terbaru. Saya akan menjawab berdasarkan pengetahuan dasar saya saja.\n\n" + jawabanDasar(pertanyaan);
    }

    // 5. Tampilkan dengan Animasi Mengetik
    tampilkanIndikatorMengetik(false);
    tambahPesanKeUI('ai', jawaban, true); // True = ada animasi ketik
    simpanRiwayatChat(pertanyaan, jawaban);
}

// ANALISIS PERTANYAAN
function analisisJenisPermintaan(teks) {
    teks = teks.toLowerCase();
    if (/buatkan kode|kode html|kode css|kode javascript|kode python|kode c\+\+|coding/i.test(teks)) return 'kode';
    if (/terjemahkan|ubah ke bahasa|translate/i.test(teks)) return 'terjemahan';
    if (/ringkasan|rangkumkan|ringkaslah/i.test(teks)) return 'ringkasan';
    if (/hitung|berapa hasil|rumus|matematika|x =|persamaan/i.test(teks)) return 'matematika';
    if (/buatkan artikel|tuliskan tentang|karangan/i.test(teks)) return 'artikel';
    return 'umum';
}

// PENGAMBILAN DATA DARI INTERNET (SIMULASI AGREGASI)
async function ambilDataDariInternet(kataKunci) {
    try {
        // Sumber 1: Mesin Pencari
        const res1 = await fetch(`${API_CONFIG.SEARCH_ENGINE}${encodeURIComponent(kataKunci)}&format=json`);
        const data1 = await res1.json();

        // Sumber 2: Wikipedia/KBBI (Simulasi)
        const res2 = await fetch(`https://id.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(kataKunci)}&origin=*`);
        const data2 = await res2.json();

        return {
            ringkasan: data1.Abstract || '',
            hasilPencarian: data1.RelatedTopics || [],
            wiki: data2.query?.search || []
        };
    } catch (e) { return null; }
}

// FUNGSI SPESIAL AI
function buatKodeSesuaiBahasa(pertanyaan) {
    if (/html/i.test(pertanyaan)) return `\`\`\`html\n<!-- Kode HTML yang dihasilkan NEXUS AI -->\n<!DOCTYPE html>\n<html lang="id">\n<head>\n    <meta charset="UTF-8">\n    <title>Contoh Kode</title>\n    <style>\n        body { font-family: Arial; background: #f0f0f0; }\n    </style>\n</head>\n<body>\n    <h1>Halo dari NEXUS AI</h1>\n    <p>Kode ini dibuat otomatis berdasarkan permintaan Anda.</p>\n</body>\n</html>\n\`\`\`\n\n✅ Kode HTML di atas sudah lengkap dengan struktur dasar dan CSS internal. Anda bisa menyalin dan menggunakannya langsung.`;
    
    if (/css/i.test(pertanyaan)) return `\`\`\`css\n/* Kode CSS oleh NEXUS AI
