// =====================
// CONTROLLER AUTENTICACIÓN
// =====================
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const login = async (req, res, db) => {
  try {
    const { email, password } = req.body;

    // Validar que los datos existan
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña requeridos' });
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Email inválido' });
    }

    // Buscar usuario en base de datos (PostgreSQL)
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);

    // Si no hay resultados
    if (!result.rows || result.rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const user = result.rows[0];

    // Comparar contraseña
    const validPassword = bcrypt.compareSync(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log('✅ Login exitoso para:', email);

    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('❌ Error en login:', err);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

module.exports = { login };