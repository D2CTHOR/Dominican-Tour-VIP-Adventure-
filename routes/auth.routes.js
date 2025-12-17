// =====================
// ROUTES AUTENTICACIÓN
// =====================
const express = require('express');
const router = express.Router();

const login = async (req, res) => {
  const authController = require('../controllers/auth.controller');
  const db = req.app.get('db');
  
  await authController.login(req, res, db);
};

router.post('/login', login);

module.exports = router;