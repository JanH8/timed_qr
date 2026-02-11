// DOM Elements
const startSection = document.getElementById('startSection');
const timerSection = document.getElementById('timerSection');
const qrSection = document.getElementById('qrSection');
const startBtn = document.getElementById('startBtn');
const countdownDisplay = document.getElementById('countdown');
const progressBar = document.getElementById('progressBar');
const notificationDiv = document.getElementById('notification');
const qrContainer = document.getElementById('qrcode');
const qrTimerSpan = document.getElementById('qrTimer');

// Timer Configuration
const TIMER_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds
const QR_DISPLAY_DURATION = 30 * 1000; // 30 seconds in milliseconds
const NOTIFICATION_INTERVAL = 60 * 1000; // 1 minute in milliseconds
const QR_CODE_TEXT = '123444364575436536';

// Audio Context for notifications
let audioContext;
let timerInterval;
let startTime;
let lastNotificationMinute = 0;

// Initialize Audio Context
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

// Request notification permission
async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        console.log('Dieser Browser unterstützt keine Desktop-Benachrichtigungen');
        return false;
    }

    if (Notification.permission === 'granted') {
        console.log('Benachrichtigungsberechtigung erteilt');
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        console.log('Benachrichtigungsberechtigung:', permission);
        return permission === 'granted';
    }

    return false;
}

// Send browser notification
function sendBrowserNotification(title, body, options = {}) {
    if (!('Notification' in window)) {
        console.log('Browser unterstützt keine Benachrichtigungen');
        return null;
    }

    if (Notification.permission !== 'granted') {
        console.log('Benachrichtigungsberechtigung nicht erteilt. Aktueller Status:', Notification.permission);
        return null;
    }

    try {
        const notification = new Notification(title, {
            body: body,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%23667eea"/><path d="M50 30 L50 55 L65 55" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/></svg>',
            badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%23667eea"/></svg>',
            ...options
        });

        // Auto-close notification after 5 seconds (unless requireInteraction is true)
        if (!options.requireInteraction) {
            setTimeout(() => notification.close(), 5000);
        }

        return notification;
    } catch (error) {
        console.error('Fehler beim Erstellen der Benachrichtigung:', error);
        return null;
    }
}

// Play notification beep
function playBeep(duration = 200, frequency = 800) {
    if (!audioContext) {
        initAudio();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration / 1000);
}

// Play success sound (double beep for QR code display)
function playSuccessSound() {
    playBeep(150, 800);
    setTimeout(() => playBeep(150, 1000), 200);
}

// Format time as MM:SS
function formatTime(milliseconds) {
    const totalSeconds = Math.ceil(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Show notification message
function showNotification(message, duration = 3000) {
    notificationDiv.textContent = message;
    notificationDiv.classList.remove('hidden');

    setTimeout(() => {
        notificationDiv.classList.add('hidden');
    }, duration);
}

// Update timer display
function updateTimer() {
    const currentTime = Date.now();
    const elapsedTime = currentTime - startTime;
    const remainingTime = TIMER_DURATION - elapsedTime;

    if (remainingTime <= 0) {
        // Timer completed
        clearInterval(timerInterval);
        showQRCode();
        return;
    }

    // Update countdown display
    countdownDisplay.textContent = formatTime(remainingTime);

    // Update progress bar
    const progress = (elapsedTime / TIMER_DURATION) * 100;
    progressBar.style.width = `${progress}%`;

    // Check for minute notifications
    const elapsedIntervals = Math.floor(elapsedTime / NOTIFICATION_INTERVAL);
    if (elapsedIntervals > lastNotificationMinute && elapsedIntervals <= 10) {
        lastNotificationMinute = elapsedIntervals;
        playBeep(200, 600);
        const intervalSeconds = NOTIFICATION_INTERVAL / 1000;
        const percentageComplete = Math.floor((elapsedTime / TIMER_DURATION) * 100);
        const message = `(${percentageComplete}%)`;
        showNotification(message);
        const remainingMinutes = Math.ceil((TIMER_DURATION - elapsedTime) / 60000);
        sendBrowserNotification('⏱️ Timer Update', `${message}\nNoch ${remainingMinutes} Minute${remainingMinutes !== 1 ? 'n' : ''} bis zum QR-Code`, {
            tag: 'timer-update',
            silent: false
        });
    }
}

// Start the timer
async function startTimer() {
    initAudio();

    // Request notification permission and wait for response
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
        console.warn('Benachrichtigungen wurden nicht erlaubt oder werden nicht unterstützt');
    }

    // Switch to timer view
    startSection.classList.remove('active');
    timerSection.classList.add('active');

    // Initialize timer
    startTime = Date.now();
    lastNotificationMinute = 0;
    progressBar.style.width = '0%';
    countdownDisplay.textContent = '10:00';
    notificationDiv.classList.add('hidden');

    // Start interval
    timerInterval = setInterval(updateTimer, 100);
}

// Show QR Code
function showQRCode() {
    // Switch to QR view
    timerSection.classList.remove('active');
    qrSection.classList.add('active');

    // Clear previous QR code if any
    qrContainer.innerHTML = '';

    // Generate QR code
    new QRCode(qrContainer, {
        text: QR_CODE_TEXT,
        width: 256,
        height: 256,
        colorDark: '#000000',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });

    // Play success sound
    playSuccessSound();

    // Send browser notification
    sendBrowserNotification('🎉 Timer abgelaufen!', `Der QR-Code wird jetzt angezeigt\nCode: ${QR_CODE_TEXT}`, {
        tag: 'qr-code',
        requireInteraction: true,
        silent: false
    });

    // Start QR countdown
    let qrTimeRemaining = 20;
    qrTimerSpan.textContent = qrTimeRemaining;

    const qrInterval = setInterval(() => {
        qrTimeRemaining--;
        qrTimerSpan.textContent = qrTimeRemaining;

        if (qrTimeRemaining <= 0) {
            clearInterval(qrInterval);
            resetToStart();
        }
    }, 1000);
}

// Reset to start state
function resetToStart() {
    // Switch back to start view
    qrSection.classList.remove('active');
    startSection.classList.add('active');

    // Reset all values
    progressBar.style.width = '0%';
    countdownDisplay.textContent = '10:00';
    lastNotificationMinute = 0;
}

// Event Listeners
startBtn.addEventListener('click', startTimer);
