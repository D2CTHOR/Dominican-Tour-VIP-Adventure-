// =====================
// MIDDLEWARE AUTENTICACIÓN
// =====================
const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  try {
    // Obtener token del header Authorization
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Token no proporcionado' });
    }

    // Verificar el token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Agregar datos del usuario al request
    req.user = decoded;
    
    console.log('✅ Token verificado para usuario:', decoded.email);
    
    next();
  } catch (err) {
    console.error('❌ Error verificando token:', err.message);
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expirado' });
    }
    
    res.status(401).json({ message: 'Token inválido' });
  }
};

module.exports = { verifyToken };