// =====================
// IMPORTS
// =====================
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
require('dotenv').config();

// Importar rutas
const authRoutes = require('./routes/auth.routes');
const { verifyToken } = require('./middleware/auth.middleware');

// =====================
// CONFIG
// =====================
const app = express();
const PORT = process.env.PORT || 3000;

// =====================
// MIDDLEWARE
// =====================
app.use(cors());
app.use(express.json());

console.log('📍 Iniciando servidor...');

// =====================
// MULTER CONFIGURATION (Para subidas de archivos)
// =====================
// Crear carpetas de uploads si no existen
const uploadsDir = path.join(__dirname, 'public', 'uploads');
const tourImagesDir = path.join(uploadsDir, 'tours');
const galleryDir = path.join(uploadsDir, 'gallery');
const videosDir = path.join(uploadsDir, 'videos');

console.log('📂 Paths de uploads:');
console.log('  - uploadsDir:', uploadsDir);
console.log('  - tourImagesDir:', tourImagesDir);
console.log('  - galleryDir:', galleryDir);
console.log('  - videosDir:', videosDir);

[uploadsDir, tourImagesDir, galleryDir, videosDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log('✅ Carpeta creada:', dir);
  } else {
    console.log('✅ Carpeta ya existe:', dir);
  }
});

// =====================
// ✅ MULTER PARA TOURS (instancia separada)
// =====================
const storageTours = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('📁 [TOURS] Guardando en:', tourImagesDir);
    cb(null, tourImagesDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = 'photo-' + uniqueSuffix + path.extname(file.originalname);
    console.log('📝 [TOURS] Nombre de archivo:', filename);
    cb(null, filename);
  }
});

// =====================
// ✅ MULTER PARA GALERÍA (instancia separada)
// =====================
const storageGallery = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('📁 [GALERÍA] Guardando en:', galleryDir);
    cb(null, galleryDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = 'photo-' + uniqueSuffix + path.extname(file.originalname);
    console.log('📝 [GALERÍA] Nombre de archivo:', filename);
    cb(null, filename);
  }
});

// =====================
// ✅ MULTER PARA VIDEOS (instancia separada)
// =====================
const storageVideos = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('📁 [VIDEO] Guardando en:', videosDir);
    cb(null, videosDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = 'video-' + uniqueSuffix + path.extname(file.originalname);
    console.log('📝 [VIDEO] Nombre de archivo:', filename);
    cb(null, filename);
  }
});

// =====================
// FILTROS DE ARCHIVO
// =====================
const fileFilterPhotos = (req, file, cb) => {
  console.log('🔍 fileFilterPhotos - MIME:', file.mimetype);
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedMimes.includes(file.mimetype)) {
    console.log('✅ MIME válido');
    cb(null, true);
  } else {
    console.error('❌ MIME NO válido');
    cb(new Error('Solo se permiten imágenes'), false);
  }
};

const fileFilterVideos = (req, file, cb) => {
  console.log('🔍 fileFilterVideos - MIME:', file.mimetype);
  const allowedMimes = ['video/mp4', 'video/mpeg', 'video/webm'];
  if (allowedMimes.includes(file.mimetype)) {
    console.log('✅ MIME válido');
    cb(null, true);
  } else {
    console.error('❌ MIME NO válido');
    cb(new Error('Solo se permiten videos MP4, MPEG o WebM'), false);
  }
};

// =====================
// ✅ CREAR INSTANCIAS DE MULTER (límites aumentados)
// =====================
const uploadTours = multer({ 
  storage: storageTours, 
  fileFilter: fileFilterPhotos, 
  limits: { fileSize: 50 * 1024 * 1024 } 
}); // 50 MB

const uploadGallery = multer({ 
  storage: storageGallery, 
  fileFilter: fileFilterPhotos, 
  limits: { fileSize: 50 * 1024 * 1024 } 
}); // 50 MB

const uploadVideos = multer({ 
  storage: storageVideos, 
  fileFilter: fileFilterVideos, 
  limits: { fileSize: 500 * 1024 * 1024 } 
}); // 500 MB

console.log('✅ Multer configurado (3 instancias separadas)');

// =====================
// REDIRECCIÓN RAÍZ
// =====================
app.get('/', (req, res) => {
  res.redirect('/index.html');
});

// =====================
// STATIC FILES (ORDEN IMPORTANTE)
// =====================
// 👉 ADMIN PRIMERO (mayor prioridad)
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// 👉 CLIENTE/PÚBLICO DESPUÉS
app.use(express.static(path.join(__dirname, 'public')));

console.log('✅ Static files configurados');

// =====================
// DATABASE (SQLite)
// =====================
const db = new Database('database.db');
app.set('db', db);

console.log('✅ Base de datos conectada');

// =====================
// CREATE TABLES
// =====================
db.prepare(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT UNIQUE,
  password TEXT,
  role TEXT DEFAULT 'admin',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS tours (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  price REAL,
  image TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image TEXT NOT NULL,
  caption TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  comment TEXT NOT NULL,
  rating INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (video_id) REFERENCES videos(id)
)
`).run();

// ✅ TABLA RESERVAS
db.prepare(`
CREATE TABLE IF NOT EXISTS reservas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  tour_name TEXT NOT NULL,
  tour_date TEXT NOT NULL,
  adults INTEGER NOT NULL,
  children INTEGER DEFAULT 0,
  pickup_location TEXT,
  cruise_line TEXT,
  special_requests TEXT,
  total_amount REAL NOT NULL,
  payment_method TEXT DEFAULT 'pending',
  payment_status TEXT DEFAULT 'pending',
  booking_status TEXT DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`).run();

console.log('✅ Tablas verificadas');

// =====================
// CREATE DEFAULT ADMIN
// =====================
const adminEmail = 'admin@demo.com';
const adminPassword = '123456';

const userExists = db
  .prepare('SELECT * FROM users WHERE email = ?')
  .get(adminEmail);

if (!userExists) {
  const hashedPassword = bcrypt.hashSync(adminPassword, 10);

  db.prepare(`
    INSERT INTO users (name, email, password)
    VALUES (?, ?, ?)
  `).run('Admin', adminEmail, hashedPassword);

  console.log('👤 Admin creado: admin@demo.com | 123456');
} else {
  console.log('👤 Admin ya existe');
}

// =====================
// ROUTES API
// =====================

// 🔐 AUTENTICACIÓN
app.use('/api/auth', authRoutes);

// =====================
// 🧳 TOURS - CRUD COMPLETO
// =====================

// GET todos los tours
app.get('/api/tours', (req, res) => {
  try {
    const tours = db.prepare('SELECT * FROM tours').all();
    res.json(tours);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener tours' });
  }
});

// GET un tour específico
app.get('/api/tours/:id', (req, res) => {
  try {
    const tour = db.prepare('SELECT * FROM tours WHERE id = ?').get(req.params.id);
    if (!tour) {
      return res.status(404).json({ message: 'Tour no encontrado' });
    }
    res.json(tour);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener tour' });
  }
});

// ✅ POST crear tour (con uploadTours)
app.post('/api/tours', verifyToken, uploadTours.single('image'), (req, res) => {
  console.log('📤 POST /api/tours');
  console.log('  - Archivo:', req.file);
  console.log('  - Body:', req.body);
  
  try {
    const { title, description, price } = req.body;

    if (!title || !description || !price) {
      return res.status(400).json({ message: 'Datos incompletos' });
    }

    const imagePath = req.file ? `/uploads/tours/${req.file.filename}` : null;
    console.log('  - Ruta guardada:', imagePath);

    db.prepare(`
      INSERT INTO tours (title, description, price, image)
      VALUES (?, ?, ?, ?)
    `).run(title, description, price, imagePath);

    console.log('✅ Tour creado');
    res.json({ message: 'Tour creado correctamente' });
  } catch (err) {
    console.error('❌ Error al crear tour:', err);
    res.status(500).json({ message: 'Error al crear tour' });
  }
});

// PUT actualizar tour (con uploadTours)
app.put('/api/tours/:id', verifyToken, uploadTours.single('image'), (req, res) => {
  console.log('📝 PUT /api/tours/:id');
  
  try {
    const { title, description, price } = req.body;
    const tourId = req.params.id;

    if (!title || !description || !price) {
      return res.status(400).json({ message: 'Datos incompletos' });
    }

    const tour = db.prepare('SELECT * FROM tours WHERE id = ?').get(tourId);
    if (!tour) {
      return res.status(404).json({ message: 'Tour no encontrado' });
    }

    let imagePath = tour.image;

    // Si se sube nueva foto, borrar la antigua
    if (req.file) {
      if (tour.image) {
        const oldImagePath = path.join(__dirname, 'public', tour.image);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      imagePath = `/uploads/tours/${req.file.filename}`;
    }

    db.prepare(`
      UPDATE tours SET title = ?, description = ?, price = ?, image = ?
      WHERE id = ?
    `).run(title, description, price, imagePath, tourId);

    console.log('✅ Tour actualizado');
    res.json({ message: 'Tour actualizado correctamente' });
  } catch (err) {
    console.error('❌ Error al actualizar tour:', err);
    res.status(500).json({ message: 'Error al actualizar tour' });
  }
});

// DELETE tour
app.delete('/api/tours/:id', verifyToken, (req, res) => {
  try {
    const tourId = req.params.id;
    const tour = db.prepare('SELECT * FROM tours WHERE id = ?').get(tourId);

    if (!tour) {
      return res.status(404).json({ message: 'Tour no encontrado' });
    }

    // Borrar imagen
    if (tour.image) {
      const imagePath = path.join(__dirname, 'public', tour.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    db.prepare('DELETE FROM tours WHERE id = ?').run(tourId);
    console.log('✅ Tour eliminado');
    res.json({ message: 'Tour eliminado correctamente' });
  } catch (err) {
    console.error('❌ Error al eliminar tour:', err);
    res.status(500).json({ message: 'Error al eliminar tour' });
  }
});

// =====================
// 🖼️ GALERÍA
// =====================

// GET galería
app.get('/api/gallery', (req, res) => {
  try {
    const gallery = db.prepare('SELECT * FROM gallery ORDER BY created_at DESC').all();
    res.json(gallery);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener galería' });
  }
});

// ✅ POST foto a galería (con uploadGallery)
app.post('/api/gallery', verifyToken, uploadGallery.single('image'), (req, res) => {
  console.log('📤 POST /api/gallery - PETICIÓN RECIBIDA');
  console.log('  ✓ Token verificado');
  console.log('  ✓ Archivo:', req.file);
  console.log('  ✓ Body:', req.body);
  
  try {
    const { caption } = req.body;

    if (!req.file) {
      console.error('❌ NO HAY ARCHIVO - req.file es undefined');
      return res.status(400).json({ message: 'No se subió ninguna imagen' });
    }

    console.log('✅ ARCHIVO EXISTE');
    const imagePath = `/uploads/gallery/${req.file.filename}`;
    console.log('✅ Ruta guardada en DB:', imagePath);
    console.log('✅ Archivo físico guardado en:', req.file.path);

    db.prepare(`
      INSERT INTO gallery (image, caption)
      VALUES (?, ?)
    `).run(imagePath, caption || '');

    console.log('✅ FOTO GUARDADA EN BD');
    res.json({ message: 'Foto subida a galería correctamente' });
  } catch (err) {
    console.error('❌ ERROR EN GALERÍA:', err);
    res.status(500).json({ message: 'Error al subir foto' });
  }
});

// DELETE foto de galería
app.delete('/api/gallery/:id', verifyToken, (req, res) => {
  try {
    const photo = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);

    if (!photo) {
      return res.status(404).json({ message: 'Foto no encontrada' });
    }

    const imagePath = path.join(__dirname, 'public', photo.image);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
    console.log('✅ Foto eliminada');
    res.json({ message: 'Foto eliminada correctamente' });
  } catch (err) {
    console.error('❌ Error al eliminar foto:', err);
    res.status(500).json({ message: 'Error al eliminar foto' });
  }
});

// =====================
// 🎥 VIDEOS
// =====================

// GET videos
app.get('/api/videos', (req, res) => {
  try {
    const videos = db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all();
    res.json(videos);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener videos' });
  }
});

// GET un video específico
app.get('/api/videos/:id', (req, res) => {
  try {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video no encontrado' });
    }
    res.json(video);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener video' });
  }
});

// ✅ POST video (con uploadVideos)
app.post('/api/videos', verifyToken, uploadVideos.single('video'), (req, res) => {
  console.log('📤 POST /api/videos');
  console.log('  - Archivo:', req.file);
  console.log('  - Body:', req.body);
  
  try {
    const { title, description } = req.body;

    if (!title || !req.file) {
      return res.status(400).json({ message: 'Título y video son requeridos' });
    }

    const videoUrl = `/uploads/videos/${req.file.filename}`;
    console.log('  - Ruta guardada:', videoUrl);

    db.prepare(`
      INSERT INTO videos (title, description, video_url)
      VALUES (?, ?, ?)
    `).run(title, description || '', videoUrl);

    console.log('✅ Video creado');
    res.json({ message: 'Video subido correctamente' });
  } catch (err) {
    console.error('❌ Error al subir video:', err);
    res.status(500).json({ message: 'Error al subir video' });
  }
});

// DELETE video
app.delete('/api/videos/:id', verifyToken, (req, res) => {
  try {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);

    if (!video) {
      return res.status(404).json({ message: 'Video no encontrado' });
    }

    const videoPath = path.join(__dirname, 'public', video.video_url);
    if (fs.existsSync(videoPath)) {
      fs.unlinkSync(videoPath);
    }

    // Borrar comentarios asociados
    db.prepare('DELETE FROM comments WHERE video_id = ?').run(req.params.id);

    db.prepare('DELETE FROM videos WHERE id = ?').run(req.params.id);
    console.log('✅ Video eliminado');
    res.json({ message: 'Video eliminado correctamente' });
  } catch (err) {
    console.error('❌ Error al eliminar video:', err);
    res.status(500).json({ message: 'Error al eliminar video' });
  }
});

// =====================
// 💬 COMENTARIOS (públicos, sin token)
// =====================

// GET comentarios de un video
app.get('/api/comments/:videoId', (req, res) => {
  try {
    const comments = db.prepare('SELECT * FROM comments WHERE video_id = ? ORDER BY created_at DESC').all(req.params.videoId);
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener comentarios' });
  }
});

// GET todos los comentarios (sin filtro de video)
app.get('/api/comments', (req, res) => {
  try {
    const comments = db.prepare('SELECT * FROM comments ORDER BY created_at DESC').all();
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener comentarios' });
  }
});

// POST comentario (público)
app.post('/api/comments', (req, res) => {
  try {
    const { video_id, name, email, comment, rating } = req.body;

    // Solo requerimos: name, email, comment
    if (!name || !email || !comment) {
      return res.status(400).json({ message: 'Datos incompletos: nombre, email y comentario son requeridos' });
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Email inválido' });
    }

    // video_id es OPCIONAL
    db.prepare(`
      INSERT INTO comments (video_id, name, email, comment, rating)
      VALUES (?, ?, ?, ?, ?)
    `).run(video_id || null, name, email, comment, rating || null);

    console.log('✅ Comentario publicado');
    res.json({ message: 'Comentario publicado correctamente' });
  } catch (err) {
    console.error('❌ Error al publicar comentario:', err);
    res.status(500).json({ message: 'Error al publicar comentario' });
  }
});

// DELETE comentario (admin)
app.delete('/api/comments/:id', verifyToken, (req, res) => {
  try {
    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comentario no encontrado' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    console.log('✅ Comentario eliminado');
    res.json({ message: 'Comentario eliminado correctamente' });
  } catch (err) {
    console.error('❌ Error al eliminar comentario:', err);
    res.status(500).json({ message: 'Error al eliminar comentario' });
  }
});

// =====================
// 📅 RESERVAS (admin)
// =====================

// GET todas las reservas
app.get('/api/reservas', verifyToken, (req, res) => {
  try {
    const reservas = db.prepare('SELECT * FROM reservas ORDER BY created_at DESC').all();
    res.json(reservas);
  } catch (err) {
    console.error('❌ Error al obtener reservas:', err);
    res.status(500).json({ message: 'Error al obtener reservas' });
  }
});

// GET una reserva específica
app.get('/api/reservas/:id', verifyToken, (req, res) => {
  try {
    const reserva = db.prepare('SELECT * FROM reservas WHERE id = ?').get(req.params.id);
    if (!reserva) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }
    res.json(reserva);
  } catch (err) {
    res.status(500).json({ message: 'Error al obtener reserva' });
  }
});

// ✅ POST crear reserva (público, sin token)
app.post('/api/reservas', (req, res) => {
  try {
    const {
      customer_name,
      customer_email,
      customer_phone,
      tour_name,
      tour_date,
      adults,
      children,
      pickup_location,
      cruise_line,
      special_requests,
      total_amount
    } = req.body;

    // Validar datos requeridos
    if (!customer_name || !customer_email || !customer_phone || !tour_name || !tour_date || !adults || total_amount === undefined) {
      return res.status(400).json({ message: 'Datos incompletos' });
    }

    db.prepare(`
      INSERT INTO reservas (customer_name, customer_email, customer_phone, tour_name, tour_date, adults, children, pickup_location, cruise_line, special_requests, total_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      customer_name,
      customer_email,
      customer_phone,
      tour_name,
      tour_date,
      adults,
      children || 0,
      pickup_location || null,
      cruise_line || null,
      special_requests || null,
      total_amount
    );

    console.log('✅ Reserva creada');
    res.json({ message: 'Reserva creada correctamente' });
  } catch (err) {
    console.error('❌ Error al crear reserva:', err);
    res.status(500).json({ message: 'Error al crear reserva' });
  }
});

// PUT actualizar estado de reserva (admin)
app.put('/api/reservas/:id', verifyToken, (req, res) => {
  try {
    const { booking_status, payment_status } = req.body;
    const reservaId = req.params.id;

    const reserva = db.prepare('SELECT * FROM reservas WHERE id = ?').get(reservaId);
    if (!reserva) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    db.prepare(`
      UPDATE reservas SET booking_status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(booking_status || reserva.booking_status, payment_status || reserva.payment_status, reservaId);

    console.log('✅ Reserva actualizada');
    res.json({ message: 'Reserva actualizada correctamente' });
  } catch (err) {
    console.error('❌ Error al actualizar reserva:', err);
    res.status(500).json({ message: 'Error al actualizar reserva' });
  }
});

// DELETE reserva (admin)
app.delete('/api/reservas/:id', verifyToken, (req, res) => {
  try {
    const reserva = db.prepare('SELECT * FROM reservas WHERE id = ?').get(req.params.id);

    if (!reserva) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    db.prepare('DELETE FROM reservas WHERE id = ?').run(req.params.id);
    console.log('✅ Reserva eliminada');
    res.json({ message: 'Reserva eliminada correctamente' });
  } catch (err) {
    console.error('❌ Error al eliminar reserva:', err);
    res.status(500).json({ message: 'Error al eliminar reserva' });
  }
});

// =====================
// ERROR HANDLING
// =====================
app.use((err, req, res, next) => {
  console.error('❌ ERROR GLOBAL:', err);
  res.status(500).json({ message: err.message || 'Error interno del servidor' });
});

// =====================
// START SERVER
// =====================
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📁 Carpetas de uploads creadas`);
  console.log(`🔒 Sistema listo para recibir conexiones`);
  console.log('');
  console.log('📋 RESUMEN:');
  console.log('  ✅ uploadTours → /uploads/tours/');
  console.log('  ✅ uploadGallery → /uploads/gallery/');
  console.log('  ✅ uploadVideos → /uploads/videos/');
  console.log('  ✅ Tabla RESERVAS → /api/reservas');
});