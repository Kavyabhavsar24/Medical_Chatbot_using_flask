// ===== Global Variables =====
let isHindi = false;
let isRecording = false;
let voiceResponseEnabled = false;
let recognition = null;
let speechSynthesis = window.speechSynthesis;

// ===== Language Data =====
const languageData = {
    'nav-link': {
        'Home': 'मुख्य',
        'About': 'हमारे बारे में', 
        'Services': 'सेवाएं',
        'Doctors': 'डॉक्टर',
        'Govt. Schemes': 'सरकारी योजनाएं',
        'Contact': 'संपर्क'
    },
    'hero-title': {
        'Your Trusted Healthcare Companion': 'आपका विश्वसनीय स्वास्थ्य साथी'
    },
    'hero-subtitle': {
        'Traditional Wisdom Meets Modern Healthcare': 'पारंपरिक ज्ञान मिलता है आधुनिक स्वास्थ्य सेवा से'
    },
    'hero-description': {
        'Get personalized health advice, connect with expert doctors, and access government health schemes - all in one place. Experience the perfect blend of ancient Indian healing wisdom and modern medical science.': 'व्यक्तिगत स्वास्थ्य सलाह प्राप्त करें, विशेषज्ञ डॉक्टरों से जुड़ें, और सरकारी स्वास्थ्य योजनाओं तक पहुंचें - सब एक ही स्थान पर। प्राचीन भारतीय चिकित्सा ज्ञान और आधुनिक चिकित्सा विज्ञान का सही मिश्रण अनुभव करें।'
    },
    'buttons': {
        'Get Started': 'शुरू करें',
        'Learn More': 'और जानें',
        'Chat Now': 'अभी चैट करें',
        'Find Doctors': 'डॉक्टर खोजें'
    }
};

// ===== DOM Content Loaded =====
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// ===== Initialize Application =====
function initializeApp() {
    setupEventListeners();
    initializeVoiceRecognition();
    setupFlashMessages();
    setupAnimations();
    
    // Check if user preference exists for language
    const savedLanguage = localStorage.getItem('vaidyamitra-language');
    if (savedLanguage === 'hindi') {
        toggleLanguage();
    }
}

// ===== Event Listeners Setup =====
function setupEventListeners() {
    // Language toggle
    const langToggle = document.getElementById('lang-toggle');
    if (langToggle) {
        langToggle.addEventListener('click', toggleLanguage);
    }
    
    // Mobile menu
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
        
        // Close menu when clicking on a link
        navMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('nav-link')) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    }
    
    // Chatbot functionality
    setupChatbot();
    
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Flash message close buttons
    document.querySelectorAll('.flash-close').forEach(button => {
        button.addEventListener('click', function() {
            this.parentElement.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                this.parentElement.remove();
            }, 300);
        });
    });
    
    // Form enhancements
    enhanceForms();
}

// ===== Language Toggle =====
function toggleLanguage() {
    isHindi = !isHindi;
    const langText = document.querySelector('.lang-text');
    
    if (isHindi) {
        langText.textContent = 'English';
        switchToHindi();
        localStorage.setItem('vaidyamitra-language', 'hindi');
    } else {
        langText.textContent = 'हिंदी';
        switchToEnglish();
        localStorage.setItem('vaidyamitra-language', 'english');
    }
}

function switchToHindi() {
    // Update all elements with data attributes
    document.querySelectorAll('[data-hi]').forEach(element => {
        const hindiText = element.getAttribute('data-hi');
        element.textContent = hindiText;
    });
    
    // Update placeholders
    document.querySelectorAll('[data-hi-placeholder]').forEach(element => {
        const hindiPlaceholder = element.getAttribute('data-hi-placeholder');
        element.placeholder = hindiPlaceholder;
    });
    
    // Update chatbot input placeholder
    const chatbotInput = document.getElementById('chatbot-input');
    if (chatbotInput) {
        chatbotInput.placeholder = 'अपना स्वास्थ्य प्रश्न टाइप करें...';
    }
}

function switchToEnglish() {
    // Update all elements with data attributes
    document.querySelectorAll('[data-en]').forEach(element => {
        const englishText = element.getAttribute('data-en');
        element.textContent = englishText;
    });
    
    // Update placeholders
    document.querySelectorAll('[data-en-placeholder]').forEach(element => {
        const englishPlaceholder = element.getAttribute('data-en-placeholder');
        element.placeholder = englishPlaceholder;
    });
    
    // Update chatbot input placeholder
    const chatbotInput = document.getElementById('chatbot-input');
    if (chatbotInput) {
        chatbotInput.placeholder = 'Type your health question...';
    }
}

// ===== Chatbot Setup =====
function setupChatbot() {
    const chatbotToggle = document.getElementById('chatbot-toggle');
    const chatbotModal = document.getElementById('chatbot-modal');
    const chatbotClose = document.getElementById('chatbot-close');
    const sendMessage = document.getElementById('send-message');
    const chatbotInput = document.getElementById('chatbot-input');
    const voiceToggle = document.getElementById('voice-toggle');
    const voiceResponseToggle = document.getElementById('voice-response-toggle');
    
    if (chatbotToggle && chatbotModal) {
        chatbotToggle.addEventListener('click', () => {
            chatbotModal.style.display = 'flex';
            chatbotInput?.focus();
        });
    }
    
    if (chatbotClose) {
        chatbotClose.addEventListener('click', () => {
            chatbotModal.style.display = 'none';
        });
    }
    
    // Close modal when clicking outside
    if (chatbotModal) {
        chatbotModal.addEventListener('click', (e) => {
            if (e.target === chatbotModal) {
                chatbotModal.style.display = 'none';
            }
        });
    }
    
    if (sendMessage && chatbotInput) {
        sendMessage.addEventListener('click', () => {
            const message = chatbotInput.value.trim();
            if (message) {
                sendChatMessage(message);
                chatbotInput.value = '';
            }
        });
        
        chatbotInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const message = chatbotInput.value.trim();
                if (message) {
                    sendChatMessage(message);
                    chatbotInput.value = '';
                }
            }
        });
    }
    
    if (voiceToggle) {
        voiceToggle.addEventListener('click', toggleVoiceRecording);
    }
    
    if (voiceResponseToggle) {
        voiceResponseToggle.addEventListener('click', () => {
            voiceResponseEnabled = !voiceResponseEnabled;
            voiceResponseToggle.classList.toggle('active', voiceResponseEnabled);
            
            const statusText = voiceResponseEnabled ? 
                (isHindi ? 'ध्वनि उत्तर चालू' : 'Voice Response On') :
                (isHindi ? 'ध्वनि उत्तर बंद' : 'Voice Response Off');
            
            showNotification(statusText, 'info');
        });
    }
}

// ===== Voice Recognition Setup =====
function initializeVoiceRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = isHindi ? 'hi-IN' : 'en-US';
        
        recognition.onstart = function() {
            isRecording = true;
            const voiceBtn = document.getElementById('voice-toggle');
            if (voiceBtn) {
                voiceBtn.classList.add('recording');
            }
        };
        
        recognition.onend = function() {
            isRecording = false;
            const voiceBtn = document.getElementById('voice-toggle');
            if (voiceBtn) {
                voiceBtn.classList.remove('recording');
            }
        };
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            const chatbotInput = document.getElementById('chatbot-input');
            if (chatbotInput) {
                chatbotInput.value = transcript;
                sendChatMessage(transcript);
                chatbotInput.value = '';
            }
        };
        
        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            const errorMessage = isHindi ? 
                'ध्वनि पहचान में त्रुटि हुई' : 
                'Voice recognition error occurred';
            showNotification(errorMessage, 'error');
        };
    }
}

function toggleVoiceRecording() {
    if (!recognition) {
        const message = isHindi ? 
            'आपका ब्राउज़र ध्वनि पहचान का समर्थन नहीं करता' :
            'Your browser does not support voice recognition';
        showNotification(message, 'error');
        return;
    }
    
    if (isRecording) {
        recognition.stop();
    } else {
        recognition.lang = isHindi ? 'hi-IN' : 'en-US';
        recognition.start();
    }
}

// ===== Chat Message Handling =====
async function sendChatMessage(message) {
    const messagesContainer = document.getElementById('chatbot-messages');
    if (!messagesContainer) return;
    
    // Add user message
    addMessageToChat(message, 'user');
    
    // Show typing indicator
    const typingIndicator = addTypingIndicator();
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        const data = await response.json();
        
        // Remove typing indicator
        if (typingIndicator) {
            typingIndicator.remove();
        }
        
        if (data.error) {
            addMessageToChat(data.error, 'bot');
        } else {
            // Format and add bot response
            const formattedResponse = formatBotResponse(data);
            addMessageToChat(formattedResponse, 'bot');
            
            // Voice response for premium users
            if (voiceResponseEnabled && data.type !== 'error') {
                speakResponse(formattedResponse);
            }
        }
        
    } catch (error) {
        // Remove typing indicator
        if (typingIndicator) {
            typingIndicator.remove();
        }
        
        const errorMessage = isHindi ? 
            'कनेक्शन में समस्या हुई। कृपया पुनः प्रयास करें।' :
            'Connection problem occurred. Please try again.';
        addMessageToChat(errorMessage, 'bot');
    }
}

function addMessageToChat(message, sender) {
    const messagesContainer = document.getElementById('chatbot-messages');
    if (!messagesContainer) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = message;
    
    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // Add animation
    messageDiv.style.opacity = '0';
    messageDiv.style.transform = 'translateY(20px)';
    setTimeout(() => {
        messageDiv.style.transition = 'all 0.3s ease';
        messageDiv.style.opacity = '1';
        messageDiv.style.transform = 'translateY(0)';
    }, 10);
}

function addTypingIndicator() {
    const messagesContainer = document.getElementById('chatbot-messages');
    if (!messagesContainer) return null;
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot-message typing-indicator';
    typingDiv.innerHTML = `
        <div class="message-content">
            <div class="typing-animation">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    return typingDiv;
}

function formatBotResponse(data) {
    if (data.type === 'greeting') {
        return data.response;
    }
    
    if (data.type === 'general') {
        return data.response;
    }
    
    if (data.type === 'medical_advice') {
        let response = `<div class="medical-advice">`;
        
        if (data.conditions && data.conditions.length > 0) {
            response += `<h4>${isHindi ? 'स्थिति' : 'Condition'}: ${data.conditions.join(', ')}</h4>`;
        }
        
        if (data.medications && Object.keys(data.medications).length > 0) {
            response += `<div class="advice-section">
                <h5><i class="fas fa-pills"></i> ${isHindi ? 'दवाएं' : 'Medications'}:</h5>
                <ul>`;
            
            for (const [med, info] of Object.entries(data.medications)) {
                if (typeof info === 'object' && info.dosage) {
                    response += `<li><strong>${med}</strong>: ${info.dosage}`;
                    if (info.link) {
                        response += ` <a href="${info.link}" target="_blank" class="med-link">${isHindi ? 'खरीदें' : 'Buy'}</a>`;
                    }
                    response += `</li>`;
                }
            }
            response += `</ul></div>`;
        }
        
        if (data.home_remedies && data.home_remedies.length > 0) {
            response += `<div class="advice-section">
                <h5><i class="fas fa-leaf"></i> ${isHindi ? 'घरेलू उपचार' : 'Home Remedies'}:</h5>
                <ul>`;
            data.home_remedies.forEach(remedy => {
                response += `<li>${remedy}</li>`;
            });
            response += `</ul></div>`;
        }
        
        if (data.ayurvedic && data.ayurvedic.length > 0) {
            response += `<div class="advice-section">
                <h5><i class="fas fa-spa"></i> ${isHindi ? 'आयुर्वेदिक उपचार' : 'Ayurvedic Treatment'}:</h5>
                <ul>`;
            data.ayurvedic.forEach(treatment => {
                response += `<li>${treatment}</li>`;
            });
            response += `</ul></div>`;
        }
        
        if (data.precautions && data.precautions.length > 0) {
            response += `<div class="advice-section">
                <h5><i class="fas fa-exclamation-triangle"></i> ${isHindi ? 'सावधानियां' : 'Precautions'}:</h5>
                <ul>`;
            data.precautions.forEach(precaution => {
                response += `<li>${precaution}</li>`;
            });
            response += `</ul></div>`;
        }
        
        if (data.diet && data.diet.length > 0) {
            response += `<div class="advice-section">
                <h5><i class="fas fa-utensils"></i> ${isHindi ? 'आहार सुझाव' : 'Diet Suggestions'}:</h5>
                <ul>`;
            data.diet.forEach(dietAdvice => {
                response += `<li>${dietAdvice}</li>`;
            });
            response += `</ul></div>`;
        }
        
        if (data.if_not_working && data.if_not_working.length > 0) {
            response += `<div class="advice-section warning">
                <h5><i class="fas fa-stethoscope"></i> ${isHindi ? 'डॉक्टर से मिलें' : 'See a Doctor'}:</h5>
                <ul>`;
            data.if_not_working.forEach(warning => {
                response += `<li>${warning}</li>`;
            });
            response += `</ul></div>`;
        }
        
        response += `</div>`;
        return response;
    }
    
    return data.response || 'Sorry, I could not process your request.';
}

function speakResponse(text) {
    if (!speechSynthesis) return;
    
    // Remove HTML tags for speech
    const plainText = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    
    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = isHindi ? 'hi-IN' : 'en-US';
    utterance.rate = 0.8;
    utterance.pitch = 1;
    
    speechSynthesis.speak(utterance);
}

// ===== Form Enhancements =====
function enhanceForms() {
    // Add loading state to form submissions
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', function(e) {
            const submitBtn = form.querySelector('[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + 
                    (isHindi ? 'भेजा जा रहा है...' : 'Sending...');
                
                // Re-enable after 3 seconds (fallback)
                setTimeout(() => {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = submitBtn.dataset.originalText || 
                        (isHindi ? 'भेजें' : 'Submit');
                }, 3000);
            }
        });
    });
    
    // Store original button text
    document.querySelectorAll('[type="submit"]').forEach(btn => {
        btn.dataset.originalText = btn.innerHTML;
    });
}

// ===== Flash Messages =====
function setupFlashMessages() {
    // Auto-hide flash messages after 5 seconds
    setTimeout(() => {
        document.querySelectorAll('.flash').forEach(flash => {
            if (flash.parentElement) {
                flash.style.animation = 'slideOut 0.5s ease forwards';
                setTimeout(() => {
                    flash.remove();
                }, 500);
            }
        });
    }, 5000);
}

// ===== Animations =====
function setupAnimations() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    document.querySelectorAll('.feature-card, .doctor-card, .scheme-card, .card').forEach(el => {
        observer.observe(el);
    });
}

// ===== Utility Functions =====
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `flash flash-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="flash-close">&times;</button>
    `;
    
    const container = document.querySelector('.flash-messages') || createFlashContainer();
    container.appendChild(notification);
    
    // Add close functionality
    notification.querySelector('.flash-close').addEventListener('click', () => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }
    }, 4000);
}

function createFlashContainer() {
    const container = document.createElement('div');
    container.className = 'flash-messages';
    document.body.appendChild(container);
    return container;
}

// ===== Scroll to Top =====
function addScrollToTop() {
    const scrollBtn = document.createElement('button');
    scrollBtn.className = 'scroll-to-top';
    scrollBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    scrollBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    
    document.body.appendChild(scrollBtn);
    
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            scrollBtn.classList.add('visible');
        } else {
            scrollBtn.classList.remove('visible');
        }
    });
}

// ===== Additional CSS for dynamic elements =====
const additionalStyles = `
<style>
.typing-animation {
    display: flex;
    gap: 4px;
    align-items: center;
}

.typing-animation span {
    width: 8px;
    height: 8px;
    background: var(--herbal-green);
    border-radius: 50%;
    animation: typing 1.4s infinite ease-in-out;
}

.typing-animation span:nth-child(2) {
    animation-delay: 0.2s;
}

.typing-animation span:nth-child(3) {
    animation-delay: 0.4s;
}

@keyframes typing {
    0%, 60%, 100% {
        transform: translateY(0);
        opacity: 0.5;
    }
    30% {
        transform: translateY(-10px);
        opacity: 1;
    }
}

.medical-advice {
    font-size: 0.95rem;
}

.advice-section {
    margin: 15px 0;
    padding: 12px;
    background: var(--ivory);
    border-radius: 8px;
    border-left: 3px solid var(--herbal-green);
}

.advice-section h5 {
    color: var(--herbal-green);
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
}

.advice-section ul {
    margin: 0;
    padding-left: 20px;
}

.advice-section li {
    margin-bottom: 5px;
    line-height: 1.5;
}

.warning {
    border-left-color: var(--vermillion);
}

.warning h5 {
    color: var(--vermillion);
}

.med-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--saffron);
    text-decoration: none;
    font-size: 0.8rem;
    padding: 2px 6px;
    background: rgba(255, 153, 51, 0.1);
    border-radius: 4px;
    margin-left: 8px;
    transition: var(--transition-fast);
}

.med-link:hover {
    background: var(--saffron);
    color: var(--white);
}

.animate-in {
    animation: fadeInUp 0.6s ease forwards;
}

@keyframes slideOut {
    to {
        transform: translateX(100%);
        opacity: 0;
    }
}

.scroll-to-top {
    position: fixed;
    bottom: 100px;
    right: 30px;
    width: 50px;
    height: 50px;
    background: var(--saffron);
    color: var(--white);
    border: none;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1.2rem;
    z-index: 1000;
    opacity: 0;
    visibility: hidden;
    transition: var(--transition-fast);
    box-shadow: var(--shadow-medium);
}

.scroll-to-top.visible {
    opacity: 1;
    visibility: visible;
}

.scroll-to-top:hover {
    background: var(--turmeric);
    transform: translateY(-3px);
}
</style>
`;

// Add additional styles to head
document.head.insertAdjacentHTML('beforeend', additionalStyles);

// Initialize scroll to top button
document.addEventListener('DOMContentLoaded', addScrollToTop);