// =====================
// config.js
// =====================
// Detecta automáticamente desarrollo o producción

const config = {
  API_URL: (function() {
    const hostname = window.location.hostname;
    
    // Si accedes por localhost (desarrollo local)
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:3000/api';
    }
    
    // Si accedes por IP (móvil o red)
    if (hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) {
      return `http://${hostname}:3000/api`;
    }
    
    // Si accedes por dominio (producción)
    return `${window.location.protocol}//${window.location.host}/api`;
  })()
};

console.log('🔧 Config API:', config.API_URL);