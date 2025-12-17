// ========================================
// FUNCIONES NUEVAS - AGREGAR AL FINAL DEL ARCHIVO
// ========================================

// Precios base de los tours
const TOUR_PRICES = {
    'City Tour': 55,
    'ATVs Adventure': 90,
    'Buggies 4x4': 70,
    'Monkey Experience': 75,
    'Horseback Riding': 65,
    'Waterfalls Tour': 65,
    'Custom Tour': 0
};

// Función para calcular el total del tour
function calculateTotal(formData) {
    const tourName = formData.tour;
    const adults = parseInt(formData.adults) || 0;
    const children = parseInt(formData.children) || 0;
    
    const basePrice = TOUR_PRICES[tourName] || 65;
    const adultPrice = basePrice * adults;
    const childPrice = Math.round(basePrice * 0.7) * children; // 30% descuento niños
    
    return adultPrice + childPrice;
}

// Función para generar ID único de reserva
function generateBookingId() {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const day = String(new Date().getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `CR${year}${month}${day}${random}`;
}

// Función para detectar información del crucero basada en pickup
function detectCruiseInfo(pickupLocation) {
    const location = pickupLocation.toLowerCase();
    
    if (location.includes('amber cove') || location.includes('amber')) {
        return {
            port: 'Amber Cove',
            portCode: 'AC',
            commonCruises: ['Carnival', 'Royal Caribbean', 'Norwegian']
        };
    } else if (location.includes('taino bay') || location.includes('taíno') || location.includes('taino')) {
        return {
            port: 'Taíno Bay',
            portCode: 'TB',
            commonCruises: ['MSC', 'Celebrity', 'Princess']
        };
    } else if (location.includes('puerto plata') || location.includes('plata')) {
        return {
            port: 'Puerto Plata',
            portCode: 'PP',
            commonCruises: ['Costa', 'AIDA', 'TUI']
        };
    }
    
    return {
        port: 'Other',
        portCode: 'OT',
        commonCruises: ['Various']
    };
}

// Función para redireccionar a la página de pago
function redirectToPayment(formData) {
    // Calcular total
    const total = calculateTotal(formData);
    
    // Generar booking ID
    const bookingId = generateBookingId();
    
    // Detectar información del crucero
    const cruiseInfo = detectCruiseInfo(formData.pickup);
    
    // Preparar datos para la página de pago
    const paymentData = {
        // Información del cliente
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        
        // Información del tour
        tour: formData.tour,
        date: formData.date,
        adults: formData.adults,
        children: formData.children,
        total: total,
        
        // Información de pickup y crucero
        pickup: formData.pickup,
        cruise_info: formData.cruise_info,
        port: cruiseInfo.port,
        port_code: cruiseInfo.portCode,
        
        // Información adicional
        message: formData.message || '',
        newsletter: formData.newsletter ? 'yes' : 'no',
        
        // IDs y timestamps
        booking_id: bookingId,
        timestamp: new Date().toISOString(),
        
        // Precios desglosados
        base_price: TOUR_PRICES[formData.tour] || 65,
        adult_total: (TOUR_PRICES[formData.tour] || 65) * parseInt(formData.adults),
        child_total: children > 0 ? Math.round((TOUR_PRICES[formData.tour] || 65) * 0.7) * parseInt(formData.children) : 0
    };
    
    // Crear URL con parámetros
    const params = new URLSearchParams(paymentData);
    const paymentUrl = `payment.html?${params.toString()}`;
    
    // Log para debugging (remover en producción)
    console.log('Redirecting to payment with data:', paymentData);
    
    // Redireccionar
    window.location.href = paymentUrl;
}

// Función para validar formulario completo antes del envío
function validateCompleteForm() {
    const form = document.getElementById('reservaForm');
    const requiredFields = form.querySelectorAll('input[required], select[required]');
    let isValid = true;
    let firstErrorField = null;
    
    requiredFields.forEach(field => {
        // Usar la función validateField existente si está disponible
        if (typeof validateField === 'function') {
            if (!validateField(field)) {
                isValid = false;
                if (!firstErrorField) {
                    firstErrorField = field;
                }
            }
        } else {
            // Validación básica si no existe la función validateField
            if (!field.value.trim()) {
                isValid = false;
                field.classList.add('error');
                if (!firstErrorField) {
                    firstErrorField = field;
                }
            }
        }
    });
    
    // Validación especial para términos y condiciones
    const termsCheckbox = document.getElementById('terms');
    if (termsCheckbox && !termsCheckbox.checked) {
        isValid = false;
        termsCheckbox.classList.add('error');
        if (!firstErrorField) {
            firstErrorField = termsCheckbox;
        }
        
        // Mostrar mensaje de error para términos
        const termsError = document.getElementById('terms-error');
        if (termsError) {
            termsError.textContent = 'You must accept the terms and conditions';
            termsError.style.display = 'block';
        }
    }
    
    // Focus en el primer campo con error
    if (!isValid && firstErrorField) {
        firstErrorField.focus();
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    return isValid;
}

// Función para mostrar mensajes en el formulario
function showFormMessage(message, type = 'info') {
    const messagesDiv = document.getElementById('form-messages');
    if (messagesDiv) {
        messagesDiv.innerHTML = `<div class="message ${type}">${message}</div>`;
        messagesDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Auto-hide después de 5 segundos para mensajes informativos
        if (type === 'info' || type === 'success') {
            setTimeout(() => {
                messagesDiv.innerHTML = '';
            }, 5000);
        }
    }
}

// Función para manejar el envío del formulario
function handleFormSubmission(event) {
    event.preventDefault();
    
    // Validar formulario
    if (!validateCompleteForm()) {
        showFormMessage('Please correct the errors above and try again.', 'error');
        return false;
    }
    
    // Obtener datos del formulario
    const formData = {
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        tour: document.getElementById('tour').value,
        date: document.getElementById('date').value,
        adults: document.getElementById('adults').value,
        children: document.getElementById('children').value,
        cruise_info: document.getElementById('cruise-info').value,
        pickup: document.getElementById('pickup').value.trim(),
        message: document.getElementById('message').value.trim(),
        terms: document.getElementById('terms').checked,
        newsletter: document.getElementById('newsletter').checked
    };
    
    // Verificar que se seleccionó un tour
    if (!formData.tour) {
        showFormMessage('Please select a tour before continuing.', 'error');
        document.getElementById('tour').focus();
        return false;
    }
    
    // Mostrar estado de carga en el botón
    const submitBtn = document.querySelector('.btn-reserva');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoading = submitBtn.querySelector('.btn-loading');
    
    if (submitBtn && btnText && btnLoading) {
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline';
    }
    
    // Simular un pequeño delay para mejor UX
    setTimeout(() => {
        redirectToPayment(formData);
    }, 800);
    
    return false;
}

// Función para inicializar las nuevas funcionalidades
function initializePaymentRedirection() {
    const form = document.getElementById('reservaForm');
    
    if (form) {
        // Remover event listeners existentes del submit para evitar duplicados
        form.removeEventListener('submit', handleFormSubmission);
        
        // Agregar nuevo event listener
        form.addEventListener('submit', handleFormSubmission);
        
        console.log('✅ Payment redirection initialized');
    } else {
        console.warn('⚠️ Reservation form not found');
    }
}

// Función para precargar datos desde URL (mejorada)
function preloadFormData() {
    const urlParams = new URLSearchParams(window.location.search);
    
    // Precargar tour si viene desde la página principal
    const tourParam = urlParams.get('tour');
    if (tourParam) {
        const tourSelect = document.getElementById('tour');
        if (tourSelect) {
            const decodedTour = decodeURIComponent(tourParam.replace(/\+/g, ' '));
            
            // Buscar la opción exacta
            const option = Array.from(tourSelect.options).find(opt => 
                opt.value.toLowerCase() === decodedTour.toLowerCase()
            );
            
            if (option) {
                option.selected = true;
                
                // Trigger change event para actualizar precio si existe la función
                if (typeof updatePriceCalculation === 'function') {
                    updatePriceCalculation();
                }
                
                console.log(`✅ Tour pre-selected: ${decodedTour}`);
            }
        }
    }
    
    // Precargar otros datos si vienen en la URL
    const nameParam = urlParams.get('name');
    if (nameParam) {
        const nameInput = document.getElementById('name');
        if (nameInput) nameInput.value = decodeURIComponent(nameParam);
    }
    
    const emailParam = urlParams.get('email');
    if (emailParam) {
        const emailInput = document.getElementById('email');
        if (emailInput) emailInput.value = decodeURIComponent(emailParam);
    }
}

// Auto-inicialización cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        initializePaymentRedirection();
        preloadFormData();
    });
} else {
    // DOM ya está listo
    initializePaymentRedirection();
    preloadFormData();
}

// Función de utilidad para debugging (remover en producción)
function debugFormData() {
    const form = document.getElementById('reservaForm');
    if (form) {
        const formData = new FormData(form);
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        console.log('Current form data:', data);
        return data;
    }
    return null;
}

// Exponer funciones al scope global para debugging (opcional)
if (typeof window !== 'undefined') {
    window.debugFormData = debugFormData;
    window.calculateTotal = calculateTotal;
    window.generateBookingId = generateBookingId;
}

console.log('✅ Reservation script enhancements loaded successfully');