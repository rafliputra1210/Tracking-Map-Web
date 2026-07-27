require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// Inisialisasi komunikasi Real-Time Socket.io
const io = new Server(server, {
    cors: {
        origin: "*", 
        methods: ["GET", "POST"]
    }
});

// Setup Koneksi ke Database MySQL
const dbPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Melakukan Tes Koneksi Database saat server menyala
dbPool.getConnection()
    .then(() => console.log('✅ Terhubung ke database MySQL (fleet_management)'))
    .catch((err) => console.error('❌ Gagal terhubung ke MySQL:', err.message));

// Logika pemantauan WebSockets
io.on('connection', (socket) => {
    console.log(`⚡ Klien baru terhubung: ${socket.id}`);

    // --- FITUR 1: ADMIN MASUK KE CONTROL ROOM ---
    socket.on('join_control_room', () => {
        socket.join('control_room'); // Memasukkan admin ke 'ruangan' khusus
        console.log(`👁️ Admin [${socket.id}] masuk ke Control Room`);
    });

    // --- FITUR 2: SUPIR MENGIRIM LOKASI ---
    // Ketika aplikasi HP supir memancarkan data koordinat
    socket.on('send_location', (data) => {
        /* Contoh isi variabel 'data' yang dikirim dari HP supir:
           { bus_id: "BUS-01", lat: -7.472, lng: 112.433, speed: 60 }
        */
        console.log(`📍 Lokasi masuk dari ${data.bus_id} | Kecepatan: ${data.speed} km/j`);

        // Server langsung meneruskan (broadcast) data ini HANYA ke admin di Control Room
        io.to('control_room').emit('update_location', data);
    });

    // Jika koneksi terputus (misal HP supir hilang sinyal atau admin tutup browser)
    socket.on('disconnect', () => {
        console.log(`🔴 Klien terputus: ${socket.id}`);
    });
});

// Menyalakan Server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Server berjalan stabil di http://localhost:${PORT}`);
});