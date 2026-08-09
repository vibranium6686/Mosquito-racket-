document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // 1. Audio Synthesizer (Web Audio API - No external files needed)
    // -------------------------------------------------------------
    let audioCtx = null;
    let sfxEnabled = true;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playZapSound() {
        if (!sfxEnabled) return;
        try {
            initAudio();
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;
            
            // Oscillator for high frequency arc burst
            const osc = audioCtx.createOscillator();
            const oscGain = audioCtx.createGain();
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(1200, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
            
            oscGain.gain.setValueAtTime(0.3, now);
            oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
            
            osc.connect(oscGain);
            oscGain.connect(audioCtx.destination);
            
            osc.start(now);
            osc.stop(now + 0.12);

            // White noise burst for crackle
            const bufferSize = audioCtx.sampleRate * 0.08;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const noiseGain = audioCtx.createGain();

            noiseGain.gain.setValueAtTime(0.4, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

            noise.connect(noiseGain);
            noiseGain.connect(audioCtx.destination);

            noise.start(now);
        } catch (e) {
            console.log('Audio Context restricted until user interaction');
        }
    }

    // Sound FX Toggle Button
    const soundToggle = document.getElementById('sound-toggle');
    const soundIcon = soundToggle.querySelector('.sound-icon');
    const soundText = soundToggle.querySelector('.sound-text');

    soundToggle.addEventListener('click', () => {
        sfxEnabled = !sfxEnabled;
        if (sfxEnabled) {
            soundIcon.textContent = '🔊';
            soundText.textContent = 'SFX ON';
            soundToggle.style.borderColor = 'var(--neon-cyan)';
        } else {
            soundIcon.textContent = '🔇';
            soundText.textContent = 'MUTED';
            soundToggle.style.borderColor = 'var(--glass-border)';
        }
    });

    // -------------------------------------------------------------
    // 2. Custom Cursor Glow & Tracking
    // -------------------------------------------------------------
    const cursorGlow = document.querySelector('.cursor-glow');

    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
    });

    document.addEventListener('mousedown', () => {
        cursorGlow.style.width = '420px';
        cursorGlow.style.height = '420px';
        cursorGlow.style.background = 'radial-gradient(circle, rgba(230, 251, 4, 0.25) 0%, rgba(0,0,0,0) 70%)';
    });

    document.addEventListener('mouseup', () => {
        cursorGlow.style.width = '350px';
        cursorGlow.style.height = '350px';
        cursorGlow.style.background = 'radial-gradient(circle, rgba(0, 240, 255, 0.15) 0%, rgba(230, 251, 4, 0.05) 40%, rgba(0,0,0,0) 70%)';
    });

    // -------------------------------------------------------------
    // 3. Scroll Reveal Observer
    // -------------------------------------------------------------
    const hiddenSections = document.querySelectorAll('.hidden-section');
    const sectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    hiddenSections.forEach(sec => sectionObserver.observe(sec));

    // -------------------------------------------------------------
    // 4. Interactive Mosquito Arcade Game (Canvas Engine)
    // -------------------------------------------------------------
    const canvas = document.getElementById('spark-canvas');
    const ctx = canvas.getContext('2d');
    const gameArena = document.getElementById('game-arena');
    const scoreVal = document.getElementById('score-counter');
    const comboVal = document.getElementById('combo-counter');
    const spawnBtn = document.getElementById('spawn-bugs-btn');
    const resetBtn = document.getElementById('reset-game-btn');

    let score = 0;
    let combo = 1;
    let lastZapTime = 0;
    let bugs = [];
    let particles = [];

    function resizeCanvas() {
        canvas.width = gameArena.clientWidth;
        canvas.height = gameArena.clientHeight;
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class Mosquito {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * (canvas.width - 60) + 30;
            this.y = Math.random() * (canvas.height - 60) + 30;
            this.vx = (Math.random() - 0.5) * 3;
            this.vy = (Math.random() - 0.5) * 3;
            this.size = 18;
            this.wingAngle = 0;
            this.isDead = false;
        }

        update() {
            if (this.isDead) return;

            // Random erratic movement
            this.vx += (Math.random() - 0.5) * 0.4;
            this.vy += (Math.random() - 0.5) * 0.4;

            // Clamp velocity
            this.vx = Math.max(-2.5, Math.min(2.5, this.vx));
            this.vy = Math.max(-2.5, Math.min(2.5, this.vy));

            this.x += this.vx;
            this.y += this.vy;

            // Bounce off borders
            if (this.x < 20 || this.x > canvas.width - 20) this.vx *= -1;
            if (this.y < 20 || this.y > canvas.height - 20) this.vy *= -1;

            this.wingAngle += 0.4;
        }

        draw() {
            if (this.isDead) return;

            ctx.save();
            ctx.translate(this.x, this.y);

            // Body
            ctx.fillStyle = '#64748B';
            ctx.beginPath();
            ctx.ellipse(0, 0, 7, 3, Math.atan2(this.vy, this.vx), 0, Math.PI * 2);
            ctx.fill();

            // Wings
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, Math.sin(this.wingAngle) * 4, 10, 3, Math.PI / 4, 0, Math.PI * 2);
            ctx.stroke();

            // Red Eyes Glow
            ctx.fillStyle = '#FF0055';
            ctx.beginPath();
            ctx.arc(4, -1, 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    class Particle {
        constructor(x, y, color) {
            this.x = x;
            this.y = y;
            this.vx = (Math.random() - 0.5) * 8;
            this.vy = (Math.random() - 0.5) * 8;
            this.life = 1.0;
            this.decay = Math.random() * 0.05 + 0.02;
            this.color = color;
            this.size = Math.random() * 4 + 2;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.life -= this.decay;
        }

        draw() {
            ctx.save();
            ctx.globalAlpha = Math.max(0, this.life);
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function initBugs(count = 5) {
        bugs = [];
        for (let i = 0; i < count; i++) {
            bugs.push(new Mosquito());
        }
    }

    initBugs(6);

    // Mouse zap detection on canvas
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        bugs.forEach(bug => {
            if (!bug.isDead) {
                const dist = Math.hypot(bug.x - mouseX, bug.y - mouseY);
                if (dist < 32) {
                    // Zap target!
                    bug.isDead = true;
                    playZapSound();

                    // Calculate combo
                    const now = Date.now();
                    if (now - lastZapTime < 1500) {
                        combo = Math.min(5, combo + 1);
                    } else {
                        combo = 1;
                    }
                    lastZapTime = now;

                    score += 100 * combo;
                    scoreVal.textContent = score;
                    comboVal.textContent = combo + 'x';

                    // Particle explosion
                    for (let i = 0; i < 20; i++) {
                        particles.push(new Particle(bug.x, bug.y, i % 2 === 0 ? '#E6FB04' : '#00F0FF'));
                    }

                    // Auto-respawn after short delay
                    setTimeout(() => {
                        bug.reset();
                    }, 2500);
                }
            }
        });
    });

    // Controls
    spawnBtn.addEventListener('click', () => {
        for (let i = 0; i < 4; i++) {
            bugs.push(new Mosquito());
        }
    });

    resetBtn.addEventListener('click', () => {
        score = 0;
        combo = 1;
        scoreVal.textContent = '0';
        comboVal.textContent = '1x';
        initBugs(6);
    });

    // Main Canvas Render Loop
    function animateGame() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update & draw bugs
        bugs.forEach(bug => {
            bug.update();
            bug.draw();
        });

        // Update & draw particles
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.update();
            p.draw();
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }

        requestAnimationFrame(animateGame);
    }

    animateGame();

    // -------------------------------------------------------------
    // 5. Parallax Card Tilt Effect
    // -------------------------------------------------------------
    const tiltElements = document.querySelectorAll('.tilt-element');
    tiltElements.forEach(el => {
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            const rotateX = (-y / rect.height) * 12;
            const rotateY = (x / rect.width) * 12;

            el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
        });

        el.addEventListener('mouseleave', () => {
            el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
        });
    });

    // -------------------------------------------------------------
    // 6. FAQ Accordion Interaction
    // -------------------------------------------------------------
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.parentElement;
            const isActive = item.classList.contains('active');

            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));

            if (!isActive) {
                item.classList.add('active');
            }
        });
    });

    // -------------------------------------------------------------
    // 7. Checkout Modal & Color Picker
    // -------------------------------------------------------------
    const modal = document.getElementById('checkout-modal');
    const openBtns = document.querySelectorAll('.open-checkout-btn');
    const closeBtn = document.getElementById('close-modal-btn');
    const confirmOrderBtn = document.getElementById('confirm-order-btn');
    const modalSuccess = document.getElementById('modal-success-state');
    const modalBody = modal.querySelector('.modal-body');
    const finishOrderBtn = document.getElementById('finish-order-btn');
    const colorOpts = document.querySelectorAll('.color-opt');
    const colorLabel = document.getElementById('selected-color-label');

    openBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            modal.classList.add('active');
            modalBody.style.display = 'block';
            modalSuccess.classList.add('hidden');
        });
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });

    colorOpts.forEach(opt => {
        opt.addEventListener('click', () => {
            colorOpts.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            const color = opt.getAttribute('data-color');
            colorLabel.textContent = `${color} Edition`;
        });
    });

    confirmOrderBtn.addEventListener('click', () => {
        playZapSound();
        modalBody.style.display = 'none';
        modalSuccess.classList.remove('hidden');
    });

    finishOrderBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });
});
