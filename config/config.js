// =====================
// config.js
// =====================
// Detecta automáticamente si está en desarrollo o producción

const config = {
  // Si está en localhost → desarrollo
  // Si está en un dominio → producción
  
  API_URL: window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api'
    : `${window.location.protocol}//${window.location.host}/api`,
  
  // Alternativa: puedes usar una variable específica
  // API_URL: 'https://tudominio.com/api'
};

// Exportar para usar en otros archivos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = config;
}