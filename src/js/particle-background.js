class ParticleBackground {
	constructor(canvas, options = {}) {
		this.canvas = canvas;
		this.ctx = canvas.getContext("2d");
		this.options = {
			maxParticles: options.maxParticles || 200,
			particleSize: options.particleSize || { min: 1, max: 3 },
			particleSpeed: options.particleSpeed || { min: 0.2, max: 0.8 },
			trailParticles: options.trailParticles || 50,
			trailSize: options.trailSize || { min: 2, max: 6 },
			trailFadeSpeed: options.trailFadeSpeed || 0.02,
			colors: options.colors || [
				"rgba(255, 255, 255, 0.9)",
				"rgba(100, 200, 255, 0.8)",
				"rgba(255, 150, 200, 0.8)",
				"rgba(150, 255, 200, 0.8)",
				"rgba(255, 220, 100, 0.8)",
			],
			backgroundGradient: options.backgroundGradient || {
				start: "#0a0a1a",
				mid: "#0d0d2b",
				end: "#060606",
			},
			mouseInfluence: options.mouseInfluence || 150,
			starDensity: options.starDensity || 0.0003,
			...options,
		};

		this.particles = [];
		this.trailParticles = [];
		this.mouse = { x: null, y: null, active: false };
		this.animationFrame = null;
		this.lastTimestamp = 0;
		this.isVisible = true;
	}

	init() {
		this.resizeCanvas();
		this.createStars();
		this.setupEventListeners();
		this.animate();

		document.addEventListener(
			visibilityChangeEvent,
			this.handleVisibilityChange.bind(this)
		);
	}

	resizeCanvas() {
		const dpr = window.devicePixelRatio || 1;
		const displayWidth = this.canvas.offsetWidth;
		const displayHeight = this.canvas.offsetHeight;

		this.canvas.width = Math.floor(displayWidth * dpr);
		this.canvas.height = Math.floor(displayHeight * dpr);

		this.canvas.style.width = `${displayWidth}px`;
		this.canvas.style.height = `${displayHeight}px`;

		this.ctx.scale(dpr, dpr);
	}

	createStars() {
		this.particles = [];
		const area = this.canvas.offsetWidth * this.canvas.offsetHeight;
		const starCount = Math.min(
			Math.floor(area * this.options.starDensity),
			this.options.maxParticles
		);

		for (let i = 0; i < starCount; i++) {
			this.particles.push(this.createStarParticle());
		}
	}

	createStarParticle() {
		const size =
			Math.random() * (this.options.particleSize.max - this.options.particleSize.min) +
			this.options.particleSize.min;
		return {
			x: Math.random() * this.canvas.offsetWidth,
			y: Math.random() * this.canvas.offsetHeight,
			size: size,
			baseSize: size,
			speedX:
				(Math.random() - 0.5) *
					(this.options.particleSpeed.max - this.options.particleSpeed.min) +
				this.options.particleSpeed.min,
			speedY:
				(Math.random() - 0.5) *
					(this.options.particleSpeed.max - this.options.particleSpeed.min) +
				this.options.particleSpeed.min,
			color: this.options.colors[Math.floor(Math.random() * this.options.colors.length)],
			opacity: Math.random() * 0.5 + 0.3,
			twinkleSpeed: Math.random() * 0.02 + 0.005,
			twinklePhase: Math.random() * Math.PI * 2,
		};
	}

	createTrailParticle(x, y) {
		const size =
			Math.random() * (this.options.trailSize.max - this.options.trailSize.min) +
			this.options.trailSize.min;
		return {
			x: x,
			y: y,
			size: size,
			baseSize: size,
			speedX: (Math.random() - 0.5) * 2,
			speedY: (Math.random() - 0.5) * 2,
			color: this.options.colors[Math.floor(Math.random() * this.options.colors.length)],
			opacity: 1,
			decay: this.options.trailFadeSpeed + Math.random() * 0.01,
		};
	}

	setupEventListeners() {
		window.addEventListener("resize", () => {
			this.resizeCanvas();
			this.createStars();
		});

		this.canvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
		this.canvas.addEventListener("mouseleave", () => this.handleMouseLeave());
		this.canvas.addEventListener("mouseenter", () => this.handleMouseEnter());

		if (isPhone) {
			this.setupTouchEvents();
		}
	}

	setupTouchEvents() {
		this.canvas.addEventListener(
			"touchstart",
			(e) => {
				e.preventDefault();
				const touch = e.touches[0];
				const rect = this.canvas.getBoundingClientRect();
				this.mouse.x = touch.clientX - rect.left;
				this.mouse.y = touch.clientY - rect.top;
				this.mouse.active = true;
			},
			{ passive: false }
		);

		this.canvas.addEventListener(
			"touchmove",
			(e) => {
				e.preventDefault();
				const touch = e.touches[0];
				const rect = this.canvas.getBoundingClientRect();
				this.handleMouseMove({
					clientX: touch.clientX,
					clientY: touch.clientY,
				});
			},
			{ passive: false }
		);

		this.canvas.addEventListener(
			"touchend",
			() => {
				this.handleMouseLeave();
			},
			{ passive: false }
		);
	}

	handleMouseMove(e) {
		const rect = this.canvas.getBoundingClientRect();
		const newX = e.clientX - rect.left;
		const newY = e.clientY - rect.top;

		if (this.mouse.x !== null && this.mouse.y !== null) {
			const distance = Math.sqrt(
				Math.pow(newX - this.mouse.x, 2) + Math.pow(newY - this.mouse.y, 2)
			);

			if (distance > 3) {
				const trailCount = Math.min(Math.floor(distance / 10), 5);
				for (let i = 0; i < trailCount; i++) {
					const t = i / trailCount;
					const x = this.mouse.x + (newX - this.mouse.x) * t;
					const y = this.mouse.y + (newY - this.mouse.y) * t;

					if (this.trailParticles.length < this.options.trailParticles) {
						this.trailParticles.push(this.createTrailParticle(x, y));
					}
				}
			}
		}

		this.mouse.x = newX;
		this.mouse.y = newY;
		this.mouse.active = true;
	}

	handleMouseLeave() {
		this.mouse.active = false;
	}

	handleMouseEnter() {
		this.mouse.active = true;
	}

	updateParticles(timestamp) {
		const deltaTime = timestamp - this.lastTimestamp;
		this.lastTimestamp = timestamp;

		for (let i = this.particles.length - 1; i >= 0; i--) {
			const p = this.particles[i];

			p.twinklePhase += p.twinkleSpeed;
			p.opacity = 0.3 + Math.sin(p.twinklePhase) * 0.3;

			if (this.mouse.active && this.mouse.x !== null && this.mouse.y !== null) {
				const dx = this.mouse.x - p.x;
				const dy = this.mouse.y - p.y;
				const distance = Math.sqrt(dx * dx + dy * dy);

				if (distance < this.options.mouseInfluence) {
					const force = (this.options.mouseInfluence - distance) / this.options.mouseInfluence;
					p.speedX += (dx / distance) * force * 0.05;
					p.speedY += (dy / distance) * force * 0.05;
					p.size = p.baseSize * (1 + force * 2);
				} else {
					p.size = p.baseSize;
				}
			} else {
				p.size = p.baseSize;
			}

			p.x += p.speedX;
			p.y += p.speedY;

			p.speedX *= 0.99;
			p.speedY *= 0.99;

			if (p.x < -50) p.x = this.canvas.offsetWidth + 50;
			if (p.x > this.canvas.offsetWidth + 50) p.x = -50;
			if (p.y < -50) p.y = this.canvas.offsetHeight + 50;
			if (p.y > this.canvas.offsetHeight + 50) p.y = -50;
		}

		for (let i = this.trailParticles.length - 1; i >= 0; i--) {
			const p = this.trailParticles[i];

			p.x += p.speedX;
			p.y += p.speedY;
			p.opacity -= p.decay;
			p.size *= 0.98;

			if (p.opacity <= 0 || p.size < 0.5) {
				this.trailParticles.splice(i, 1);
			}
		}
	}

	drawBackground() {
		const gradient = this.ctx.createRadialGradient(
			this.canvas.offsetWidth / 2,
			this.canvas.offsetHeight / 2,
			0,
			this.canvas.offsetWidth / 2,
			this.canvas.offsetHeight / 2,
			Math.max(this.canvas.offsetWidth, this.canvas.offsetHeight)
		);

		gradient.addColorStop(0, this.options.backgroundGradient.start);
		gradient.addColorStop(0.5, this.options.backgroundGradient.mid);
		gradient.addColorStop(1, this.options.backgroundGradient.end);

		this.ctx.fillStyle = gradient;
		this.ctx.fillRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);
	}

	drawParticles() {
		this.particles.forEach((p) => {
			this.ctx.save();
			this.ctx.globalAlpha = p.opacity;
			this.ctx.fillStyle = p.color;
			this.ctx.shadowColor = p.color;
			this.ctx.shadowBlur = p.size * 3;
			this.ctx.beginPath();
			this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
			this.ctx.fill();
			this.ctx.restore();
		});
	}

	drawTrailParticles() {
		this.trailParticles.forEach((p) => {
			this.ctx.save();
			this.ctx.globalAlpha = p.opacity;
			this.ctx.fillStyle = p.color;
			this.ctx.shadowColor = p.color;
			this.ctx.shadowBlur = p.size * 2;
			this.ctx.beginPath();
			this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
			this.ctx.fill();
			this.ctx.restore();
		});
	}

	draw(timestamp) {
		const dpr = window.devicePixelRatio || 1;
		this.ctx.setTransform(1, 0, 0, 1, 0, 0);
		this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		this.drawBackground();
		this.drawParticles();
		this.drawTrailParticles();
	}

	animate(timestamp = 0) {
		if (!this.isVisible) {
			this.animationFrame = requestAnimationFrame((t) => this.animate(t));
			return;
		}

		this.updateParticles(timestamp);
		this.draw(timestamp);

		this.animationFrame = requestAnimationFrame((t) => this.animate(t));
	}

	handleVisibilityChange() {
		this.isVisible = !document[hiddenProperty];
		if (this.isVisible) {
			this.lastTimestamp = 0;
		}
	}

	destroy() {
		if (this.animationFrame) {
			cancelAnimationFrame(this.animationFrame);
		}
		window.removeEventListener("resize", () => this.resizeCanvas());
		this.canvas.removeEventListener("mousemove", (e) => this.handleMouseMove(e));
		this.canvas.removeEventListener("mouseleave", () => this.handleMouseLeave());
		this.canvas.removeEventListener("mouseenter", () => this.handleMouseEnter());

		document.removeEventListener(
			visibilityChangeEvent,
			this.handleVisibilityChange.bind(this)
		);
	}
}
