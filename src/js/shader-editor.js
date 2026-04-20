'use strict';

class ShaderEditor {
	constructor() {
		this.isOpen = false;
		this.currentShader = 'display';
		this.originalShaders = {};
		this.customShaders = {};
		this.debounceTimer = null;
		this.debounceDelay = 300;
		this.isPageSwitched = false;
		this.editorContainer = null;
		
		this.init();
	}
	
	init() {
		this.cacheElements();
		this.bindEvents();
		this.loadOriginalShaders();
		this.loadCurrentConfig();
		this.setupPageSwitchListener();
	}
	
	setupPageSwitchListener() {
		this.editorContainer = document.getElementById('shader-editor');
		
		const checkPageSwitch = () => {
			if (window.switchPage && window.switchPage.switched) {
				this.hideEditor();
				this.isPageSwitched = true;
			} else if (this.isPageSwitched) {
				this.showEditor();
				this.isPageSwitched = false;
			}
		};
		
		checkPageSwitch();
		
		const originalSwitchPage = window.switchPage;
		if (originalSwitchPage) {
			window.switchPage = () => {
				originalSwitchPage();
				setTimeout(() => {
					this.hideEditor();
					this.isPageSwitched = true;
				}, 100);
			};
			window.switchPage.switched = originalSwitchPage.switched;
		}
		
		const observer = new MutationObserver((mutations) => {
			checkPageSwitch();
		});
		
		if (document.body) {
			observer.observe(document.body, {
				childList: true,
				subtree: true,
				attributes: true
			});
		}
		
		window.addEventListener('pageshow', checkPageSwitch);
	}
	
	hideEditor() {
		if (this.isOpen) {
			this.closePanel();
		}
		if (this.editorContainer) {
			this.editorContainer.style.display = 'none';
		}
		if (this.toggleBtn) {
			this.toggleBtn.style.display = 'none';
		}
	}
	
	showEditor() {
		if (this.editorContainer) {
			this.editorContainer.style.display = '';
		}
		if (this.toggleBtn) {
			this.toggleBtn.style.display = '';
		}
	}
	
	cacheElements() {
		// 面板控制
		this.toggleBtn = document.getElementById('toggle-editor');
		this.closeBtn = document.getElementById('close-editor');
		this.editorPanel = document.querySelector('.editor-panel');
		this.addSplatBtn = document.getElementById('add-splat');
		
		// 标签页
		this.tabBtns = document.querySelectorAll('.tab-btn');
		this.tabPanels = document.querySelectorAll('.tab-panel');
		
		// 参数控制元素
		this.paramInputs = {
			simResolution: document.getElementById('sim-resolution'),
			dyeResolution: document.getElementById('dye-resolution'),
			densityDissipation: document.getElementById('density-dissipation'),
			velocityDissipation: document.getElementById('velocity-dissipation'),
			pressure: document.getElementById('pressure'),
			pressureIterations: document.getElementById('pressure-iterations'),
			curl: document.getElementById('curl'),
			splatRadius: document.getElementById('splat-radius'),
			splatForce: document.getElementById('splat-force'),
			shading: document.getElementById('shading'),
			colorful: document.getElementById('colorful'),
			colorUpdateSpeed: document.getElementById('color-update-speed'),
			paused: document.getElementById('paused'),
			backColorR: document.getElementById('back-color-r'),
			backColorG: document.getElementById('back-color-g'),
			backColorB: document.getElementById('back-color-b'),
			bloom: document.getElementById('bloom'),
			bloomIntensity: document.getElementById('bloom-intensity'),
			bloomThreshold: document.getElementById('bloom-threshold'),
			bloomSoftKnee: document.getElementById('bloom-soft-knee'),
			sunrays: document.getElementById('sunrays'),
			sunraysWeight: document.getElementById('sunrays-weight')
		};
		
		// 值显示元素
		this.valueDisplays = {
			simResolution: this.paramInputs.simResolution?.nextElementSibling,
			dyeResolution: this.paramInputs.dyeResolution?.nextElementSibling,
			densityDissipation: this.paramInputs.densityDissipation?.nextElementSibling,
			velocityDissipation: this.paramInputs.velocityDissipation?.nextElementSibling,
			pressure: this.paramInputs.pressure?.nextElementSibling,
			pressureIterations: this.paramInputs.pressureIterations?.nextElementSibling,
			curl: this.paramInputs.curl?.nextElementSibling,
			splatRadius: this.paramInputs.splatRadius?.nextElementSibling,
			splatForce: this.paramInputs.splatForce?.nextElementSibling,
			colorUpdateSpeed: this.paramInputs.colorUpdateSpeed?.nextElementSibling,
			backColorR: this.paramInputs.backColorR?.nextElementSibling,
			backColorG: this.paramInputs.backColorG?.nextElementSibling,
			backColorB: this.paramInputs.backColorB?.nextElementSibling,
			bloomIntensity: this.paramInputs.bloomIntensity?.nextElementSibling,
			bloomThreshold: this.paramInputs.bloomThreshold?.nextElementSibling,
			bloomSoftKnee: this.paramInputs.bloomSoftKnee?.nextElementSibling,
			sunraysWeight: this.paramInputs.sunraysWeight?.nextElementSibling
		};
		
		// 着色器编辑元素
		this.shaderSelect = document.getElementById('shader-select');
		this.shaderCodeEditor = document.getElementById('shader-code-editor');
		this.applyShaderBtn = document.getElementById('apply-shader');
		this.resetShaderBtn = document.getElementById('reset-shader');
		this.compileCheckBtn = document.getElementById('compile-check');
		this.errorPanel = document.getElementById('shader-error-panel');
		this.errorMessage = document.getElementById('shader-error-message');
		
		// 预设管理元素
		this.presetItems = document.querySelectorAll('.preset-item');
		this.saveCurrentPresetBtn = document.getElementById('save-current-preset');
		this.customPresetsList = document.getElementById('custom-presets-list');
		
		// 底部按钮
		this.resetAllBtn = document.getElementById('reset-all');
		this.exportConfigBtn = document.getElementById('export-config');
		this.importConfigBtn = document.getElementById('import-config');
		this.importConfigFile = document.getElementById('import-config-file');
	}
	
	bindEvents() {
		// 面板控制
		this.toggleBtn?.addEventListener('click', () => this.togglePanel());
		this.closeBtn?.addEventListener('click', () => this.closePanel());
		this.addSplatBtn?.addEventListener('click', () => this.addRandomSplat());
		
		// 标签页切换
		this.tabBtns.forEach(btn => {
			btn.addEventListener('click', () => this.switchTab(btn));
		});
		
		// 参数控制事件
		this.bindParamEvents();
		
		// 着色器编辑事件
		this.shaderSelect?.addEventListener('change', () => this.onShaderSelectChange());
		this.applyShaderBtn?.addEventListener('click', () => this.applyShader());
		this.resetShaderBtn?.addEventListener('click', () => this.resetShader());
		this.compileCheckBtn?.addEventListener('click', () => this.checkShaderSyntax());
		this.shaderCodeEditor?.addEventListener('input', () => this.onShaderCodeChange());
		
		// 预设管理事件
		this.presetItems.forEach(item => {
			const applyBtn = item.querySelector('.apply-preset');
			applyBtn?.addEventListener('click', () => {
				const presetName = item.dataset.preset;
				this.applyPreset(presetName);
			});
		});
		
		this.saveCurrentPresetBtn?.addEventListener('click', () => this.saveCustomPreset());
		
		// 底部按钮事件
		this.resetAllBtn?.addEventListener('click', () => this.resetAll());
		this.exportConfigBtn?.addEventListener('click', () => this.exportConfig());
		this.importConfigBtn?.addEventListener('click', () => this.importConfigFile?.click());
		this.importConfigFile?.addEventListener('change', (e) => this.importConfig(e));
		
		// 键盘快捷键
		document.addEventListener('keydown', (e) => {
			if (e.ctrlKey && e.key === 'e') {
				e.preventDefault();
				this.togglePanel();
			}
			if (e.key === 'Escape' && this.isOpen) {
				this.closePanel();
			}
		});
	}
	
	bindParamEvents() {
		const paramInputs = [
			{ input: this.paramInputs.simResolution, key: 'SIM_RESOLUTION', needsRestart: true },
			{ input: this.paramInputs.dyeResolution, key: 'DYE_RESOLUTION', needsRestart: true },
			{ input: this.paramInputs.densityDissipation, key: 'DENSITY_DISSIPATION' },
			{ input: this.paramInputs.velocityDissipation, key: 'VELOCITY_DISSIPATION' },
			{ input: this.paramInputs.pressure, key: 'PRESSURE' },
			{ input: this.paramInputs.pressureIterations, key: 'PRESSURE_ITERATIONS' },
			{ input: this.paramInputs.curl, key: 'CURL' },
			{ input: this.paramInputs.splatRadius, key: 'SPLAT_RADIUS' },
			{ input: this.paramInputs.splatForce, key: 'SPLAT_FORCE' },
			{ input: this.paramInputs.shading, key: 'SHADING', isBoolean: true, needsKeywords: true },
			{ input: this.paramInputs.colorful, key: 'COLORFUL', isBoolean: true },
			{ input: this.paramInputs.colorUpdateSpeed, key: 'COLOR_UPDATE_SPEED' },
			{ input: this.paramInputs.paused, key: 'PAUSED', isBoolean: true },
			{ input: this.paramInputs.bloom, key: 'BLOOM', isBoolean: true, needsKeywords: true },
			{ input: this.paramInputs.bloomIntensity, key: 'BLOOM_INTENSITY' },
			{ input: this.paramInputs.bloomThreshold, key: 'BLOOM_THRESHOLD' },
			{ input: this.paramInputs.bloomSoftKnee, key: 'BLOOM_SOFT_KNEE' },
			{ input: this.paramInputs.sunrays, key: 'SUNRAYS', isBoolean: true, needsKeywords: true },
			{ input: this.paramInputs.sunraysWeight, key: 'SUNRAYS_WEIGHT' }
		];
		
		paramInputs.forEach(({ input, key, isBoolean, needsRestart, needsKeywords }) => {
			if (!input) return;
			
			const eventType = isBoolean ? 'change' : 'input';
			
			input.addEventListener(eventType, () => {
				let value;
				if (isBoolean) {
					value = input.checked;
				} else {
					value = parseFloat(input.value);
					if (value === parseInt(input.value)) {
						value = parseInt(input.value);
					}
				}
				
				// 更新值显示
				const displayKey = Object.keys(this.paramInputs).find(k => this.paramInputs[k] === input);
				if (displayKey && this.valueDisplays[displayKey]) {
					this.valueDisplays[displayKey].textContent = isBoolean ? (value ? '开启' : '关闭') : value;
				}
				
				// 更新配置
				this.updateConfig(key, value, needsRestart, needsKeywords);
			});
		});
		
		// 背景颜色单独处理
		const updateBackColor = () => {
			const r = parseInt(this.paramInputs.backColorR?.value || 0);
			const g = parseInt(this.paramInputs.backColorG?.value || 0);
			const b = parseInt(this.paramInputs.backColorB?.value || 0);
			
			window.config.BACK_COLOR = { r, g, b };
		};
		
		this.paramInputs.backColorR?.addEventListener('input', updateBackColor);
		this.paramInputs.backColorG?.addEventListener('input', updateBackColor);
		this.paramInputs.backColorB?.addEventListener('input', updateBackColor);
	}
	
	loadOriginalShaders() {
		// 保存原始着色器代码
		this.originalShaders = {
			display: `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform sampler2D uBloom;
    uniform sampler2D uSunrays;
    uniform sampler2D uDithering;
    uniform vec2 ditherScale;
    uniform vec2 texelSize;

    vec3 linearToGamma (vec3 color) {
        color = max(color, vec3(0));
        return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
    }

    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;

    #ifdef SHADING
        vec3 lc = texture2D(uTexture, vL).rgb;
        vec3 rc = texture2D(uTexture, vR).rgb;
        vec3 tc = texture2D(uTexture, vT).rgb;
        vec3 bc = texture2D(uTexture, vB).rgb;

        float dx = length(rc) - length(lc);
        float dy = length(tc) - length(bc);

        vec3 n = normalize(vec3(dx, dy, length(texelSize)));
        vec3 l = vec3(0.0, 0.0, 1.0);

        float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
        c *= diffuse;
    #endif

    #ifdef BLOOM
        vec3 bloom = texture2D(uBloom, vUv).rgb;
    #endif

    #ifdef SUNRAYS
        float sunrays = texture2D(uSunrays, vUv).r;
        c *= sunrays;
    #ifdef BLOOM
        bloom *= sunrays;
    #endif
    #endif

    #ifdef BLOOM
        float noise = texture2D(uDithering, vUv * ditherScale).r;
        noise = noise * 2.0 - 1.0;
        bloom += noise / 255.0;
        bloom = linearToGamma(bloom);
        c += bloom;
    #endif

        float a = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c, a);
    }
`,
			splat: `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;

    void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
    }
`,
			advection: `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;

    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
        vec2 st = uv / tsize - 0.5;

        vec2 iuv = floor(st);
        vec2 fuv = fract(st);

        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }

    void main () {
    #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
    #endif
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
    }
`,
			'bloom-prefilter': `
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform vec3 curve;
    uniform float threshold;

    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
        float br = max(c.r, max(c.g, c.b));
        float rq = clamp(br - curve.x, 0.0, curve.y);
        rq = curve.z * rq * rq;
        c *= max(rq, br - threshold) / max(br, 0.0001);
        gl_FragColor = vec4(c, 0.0);
    }
`,
			'bloom-final': `
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float intensity;

    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum * intensity;
    }
`,
			sunrays: `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float weight;

    #define ITERATIONS 16

    void main () {
        float Density = 0.3;
        float Decay = 0.95;
        float Exposure = 0.7;

        vec2 coord = vUv;
        vec2 dir = vUv - 0.5;

        dir *= 1.0 / float(ITERATIONS) * Density;
        float illuminationDecay = 1.0;

        float color = texture2D(uTexture, vUv).a;

        for (int i = 0; i < ITERATIONS; i++)
        {
            coord -= dir;
            float col = texture2D(uTexture, coord).a;
            color += col * illuminationDecay * weight;
            illuminationDecay *= Decay;
        }

        gl_FragColor = vec4(color * Exposure, 0.0, 0.0, 1.0);
    }
`
		};
		
		// 初始化自定义着色器
		this.customShaders = { ...this.originalShaders };
	}
	
	loadCurrentConfig() {
		if (!window.config) return;
		
		const c = window.config;
		
		// 加载参数到UI
		this.paramInputs.simResolution && (this.paramInputs.simResolution.value = c.SIM_RESOLUTION);
		this.paramInputs.dyeResolution && (this.paramInputs.dyeResolution.value = c.DYE_RESOLUTION);
		this.paramInputs.densityDissipation && (this.paramInputs.densityDissipation.value = c.DENSITY_DISSIPATION);
		this.paramInputs.velocityDissipation && (this.paramInputs.velocityDissipation.value = c.VELOCITY_DISSIPATION);
		this.paramInputs.pressure && (this.paramInputs.pressure.value = c.PRESSURE);
		this.paramInputs.pressureIterations && (this.paramInputs.pressureIterations.value = c.PRESSURE_ITERATIONS);
		this.paramInputs.curl && (this.paramInputs.curl.value = c.CURL);
		this.paramInputs.splatRadius && (this.paramInputs.splatRadius.value = c.SPLAT_RADIUS);
		this.paramInputs.splatForce && (this.paramInputs.splatForce.value = c.SPLAT_FORCE);
		this.paramInputs.shading && (this.paramInputs.shading.checked = c.SHADING);
		this.paramInputs.colorful && (this.paramInputs.colorful.checked = c.COLORFUL);
		this.paramInputs.colorUpdateSpeed && (this.paramInputs.colorUpdateSpeed.value = c.COLOR_UPDATE_SPEED);
		this.paramInputs.paused && (this.paramInputs.paused.checked = c.PAUSED);
		this.paramInputs.backColorR && (this.paramInputs.backColorR.value = c.BACK_COLOR.r);
		this.paramInputs.backColorG && (this.paramInputs.backColorG.value = c.BACK_COLOR.g);
		this.paramInputs.backColorB && (this.paramInputs.backColorB.value = c.BACK_COLOR.b);
		this.paramInputs.bloom && (this.paramInputs.bloom.checked = c.BLOOM);
		this.paramInputs.bloomIntensity && (this.paramInputs.bloomIntensity.value = c.BLOOM_INTENSITY);
		this.paramInputs.bloomThreshold && (this.paramInputs.bloomThreshold.value = c.BLOOM_THRESHOLD);
		this.paramInputs.bloomSoftKnee && (this.paramInputs.bloomSoftKnee.value = c.BLOOM_SOFT_KNEE);
		this.paramInputs.sunrays && (this.paramInputs.sunrays.checked = c.SUNRAYS);
		this.paramInputs.sunraysWeight && (this.paramInputs.sunraysWeight.value = c.SUNRAYS_WEIGHT);
		
		// 更新值显示
		this.updateAllValueDisplays();
		
		// 加载当前着色器代码到编辑器
		this.updateShaderEditor();
	}
	
	updateAllValueDisplays() {
		Object.keys(this.valueDisplays).forEach(key => {
			const input = this.paramInputs[key];
			const display = this.valueDisplays[key];
			if (input && display) {
				if (input.type === 'checkbox') {
					display.textContent = input.checked ? '开启' : '关闭';
				} else {
					let value = parseFloat(input.value);
					if (value === parseInt(input.value)) {
						display.textContent = parseInt(input.value);
					} else {
						display.textContent = value;
					}
				}
			}
		});
	}
	
	updateConfig(key, value, needsRestart = false, needsKeywords = false) {
		if (!window.config) return;
		
		// 立即更新配置
		window.config[key] = value;
		
		// 如果需要更新关键词（着色器宏定义）
		if (needsKeywords && typeof window.updateKeywords === 'function') {
			window.updateKeywords();
		}
		
		// 如果需要重启帧缓冲区
		if (needsRestart && typeof window.initFramebuffers === 'function') {
			// 使用防抖避免频繁重启
			clearTimeout(this.debounceTimer);
			this.debounceTimer = setTimeout(() => {
				window.initFramebuffers();
			}, this.debounceDelay);
		}
	}
	
	togglePanel() {
		if (this.isPageSwitched) {
			return;
		}
		
		if (this.isOpen) {
			this.closePanel();
		} else {
			this.openPanel();
		}
	}
	
	openPanel() {
		this.editorPanel?.classList.add('open');
		this.isOpen = true;
		this.toggleBtn && (this.toggleBtn.textContent = '关闭编辑器');
	}
	
	closePanel() {
		this.editorPanel?.classList.remove('open');
		this.isOpen = false;
		this.toggleBtn && (this.toggleBtn.textContent = '着色器编辑器');
	}
	
	switchTab(btn) {
		const tabName = btn.dataset.tab;
		
		// 更新按钮状态
		this.tabBtns.forEach(b => b.classList.remove('active'));
		btn.classList.add('active');
		
		// 更新面板显示
		this.tabPanels.forEach(panel => {
			panel.classList.remove('active');
			if (panel.id === `${tabName}-tab`) {
				panel.classList.add('active');
			}
		});
	}
	
	onShaderSelectChange() {
		this.currentShader = this.shaderSelect?.value || 'display';
		this.updateShaderEditor();
	}
	
	updateShaderEditor() {
		if (!this.shaderCodeEditor) return;
		
		// 优先使用自定义着色器，否则使用原始着色器
		const shaderCode = this.customShaders[this.currentShader] || this.originalShaders[this.currentShader];
		if (shaderCode) {
			this.shaderCodeEditor.value = shaderCode.trim();
		}
		
		// 隐藏错误面板
		this.hideError();
	}
	
	onShaderCodeChange() {
		// 实时更新自定义着色器
		this.customShaders[this.currentShader] = this.shaderCodeEditor?.value || '';
		
		// 隐藏错误面板
		this.hideError();
	}
	
	applyShader() {
		const code = this.shaderCodeEditor?.value;
		if (!code) {
			this.showError('请输入着色器代码');
			return;
		}
		
		// 先检查语法
		if (!this.checkShaderSyntax()) {
			return;
		}
		
		// 应用着色器
		try {
			this.injectCustomShader(this.currentShader, code);
			this.showNotification('着色器已应用');
		} catch (error) {
			this.showError('应用着色器失败: ' + error.message);
		}
	}
	
	checkShaderSyntax() {
		const code = this.shaderCodeEditor?.value;
		if (!code) {
			this.showError('请输入着色器代码');
			return false;
		}
		
		try {
			// 尝试编译着色器来检查语法
			const gl = window.gl;
			if (!gl) {
				this.showError('无法获取WebGL上下文');
				return false;
			}
			
			// 创建临时着色器进行语法检查
			const shader = gl.createShader(gl.FRAGMENT_SHADER);
			gl.shaderSource(shader, code);
			gl.compileShader(shader);
			
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
				const errorMsg = gl.getShaderInfoLog(shader);
				this.showError(errorMsg);
				gl.deleteShader(shader);
				return false;
			}
			
			gl.deleteShader(shader);
			this.hideError();
			this.showNotification('语法检查通过');
			return true;
		} catch (error) {
			this.showError('语法检查失败: ' + error.message);
			return false;
		}
	}
	
	injectCustomShader(shaderType, code) {
		// 这是一个简化的实现，实际需要根据不同的着色器类型进行不同的处理
		// 在实际项目中，需要重新编译着色器并更新相关的程序对象
		
		console.log(`Injecting custom ${shaderType} shader:`, code);
		
		// 对于display着色器，需要特殊处理，因为它使用了Material类
		if (shaderType === 'display' && typeof window.displayMaterial !== 'undefined') {
			// 重置Material的programs缓存
			window.displayMaterial.fragmentShaderSource = code;
			window.displayMaterial.programs = [];
			window.displayMaterial.activeProgram = null;
			
			// 重新设置关键词以触发重新编译
			if (typeof window.updateKeywords === 'function') {
				window.updateKeywords();
			}
		}
		
		// 更新自定义着色器存储
		this.customShaders[shaderType] = code;
	}
	
	resetShader() {
		// 恢复原始着色器
		const originalCode = this.originalShaders[this.currentShader];
		if (originalCode && this.shaderCodeEditor) {
			this.shaderCodeEditor.value = originalCode.trim();
			this.customShaders[this.currentShader] = originalCode;
			
			// 重新应用原始着色器
			this.injectCustomShader(this.currentShader, originalCode);
			this.hideError();
			this.showNotification('已恢复为默认着色器');
		}
	}
	
	showError(message) {
		if (this.errorPanel && this.errorMessage) {
			this.errorMessage.textContent = message;
			this.errorPanel.classList.add('show');
		}
	}
	
	hideError() {
		this.errorPanel?.classList.remove('show');
	}
	
	applyPreset(presetName) {
		const presets = {
			default: {
				SIM_RESOLUTION: 128,
				DYE_RESOLUTION: 1024,
				DENSITY_DISSIPATION: 1,
				VELOCITY_DISSIPATION: 0.2,
				PRESSURE: 0.8,
				PRESSURE_ITERATIONS: 20,
				CURL: 30,
				SPLAT_RADIUS: 0.25,
				SPLAT_FORCE: 6000,
				SHADING: true,
				COLORFUL: true,
				COLOR_UPDATE_SPEED: 10,
				BLOOM: true,
				BLOOM_INTENSITY: 0.4,
				BLOOM_THRESHOLD: 0.8,
				BLOOM_SOFT_KNEE: 0.7,
				SUNRAYS: true,
				SUNRAYS_WEIGHT: 1.0,
				BACK_COLOR: { r: 30, g: 31, b: 33 }
			},
			fire: {
				SIM_RESOLUTION: 128,
				DYE_RESOLUTION: 1024,
				DENSITY_DISSIPATION: 0.98,
				VELOCITY_DISSIPATION: 0.1,
				PRESSURE: 0.8,
				PRESSURE_ITERATIONS: 20,
				CURL: 50,
				SPLAT_RADIUS: 0.15,
				SPLAT_FORCE: 8000,
				SHADING: true,
				COLORFUL: true,
				COLOR_UPDATE_SPEED: 15,
				BLOOM: true,
				BLOOM_INTENSITY: 0.8,
				BLOOM_THRESHOLD: 0.4,
				BLOOM_SOFT_KNEE: 0.5,
				SUNRAYS: true,
				SUNRAYS_WEIGHT: 1.5,
				BACK_COLOR: { r: 20, g: 10, b: 5 }
			},
			water: {
				SIM_RESOLUTION: 128,
				DYE_RESOLUTION: 1024,
				DENSITY_DISSIPATION: 0.99,
				VELOCITY_DISSIPATION: 0.3,
				PRESSURE: 0.9,
				PRESSURE_ITERATIONS: 25,
				CURL: 15,
				SPLAT_RADIUS: 0.3,
				SPLAT_FORCE: 5000,
				SHADING: true,
				COLORFUL: false,
				COLOR_UPDATE_SPEED: 5,
				BLOOM: true,
				BLOOM_INTENSITY: 0.3,
				BLOOM_THRESHOLD: 0.9,
				BLOOM_SOFT_KNEE: 0.8,
				SUNRAYS: false,
				SUNRAYS_WEIGHT: 0.5,
				BACK_COLOR: { r: 10, g: 20, b: 40 }
			},
			smoke: {
				SIM_RESOLUTION: 64,
				DYE_RESOLUTION: 512,
				DENSITY_DISSIPATION: 0.95,
				VELOCITY_DISSIPATION: 0.4,
				PRESSURE: 0.7,
				PRESSURE_ITERATIONS: 15,
				CURL: 60,
				SPLAT_RADIUS: 0.2,
				SPLAT_FORCE: 3000,
				SHADING: false,
				COLORFUL: false,
				COLOR_UPDATE_SPEED: 3,
				BLOOM: false,
				BLOOM_INTENSITY: 0.2,
				BLOOM_THRESHOLD: 0.95,
				BLOOM_SOFT_KNEE: 0.9,
				SUNRAYS: false,
				SUNRAYS_WEIGHT: 0.3,
				BACK_COLOR: { r: 40, g: 40, b: 45 }
			},
			neon: {
				SIM_RESOLUTION: 128,
				DYE_RESOLUTION: 1024,
				DENSITY_DISSIPATION: 0.97,
				VELOCITY_DISSIPATION: 0.15,
				PRESSURE: 0.85,
				PRESSURE_ITERATIONS: 20,
				CURL: 35,
				SPLAT_RADIUS: 0.2,
				SPLAT_FORCE: 7000,
				SHADING: true,
				COLORFUL: true,
				COLOR_UPDATE_SPEED: 20,
				BLOOM: true,
				BLOOM_INTENSITY: 1.2,
				BLOOM_THRESHOLD: 0.3,
				BLOOM_SOFT_KNEE: 0.4,
				SUNRAYS: true,
				SUNRAYS_WEIGHT: 0.8,
				BACK_COLOR: { r: 5, g: 5, b: 15 }
			}
		};
		
		const preset = presets[presetName];
		if (!preset) return;
		
		// 应用预设配置
		Object.keys(preset).forEach(key => {
			if (key === 'BACK_COLOR') {
				window.config.BACK_COLOR = { ...preset[key] };
				// 更新UI
				this.paramInputs.backColorR && (this.paramInputs.backColorR.value = preset[key].r);
				this.paramInputs.backColorG && (this.paramInputs.backColorG.value = preset[key].g);
				this.paramInputs.backColorB && (this.paramInputs.backColorB.value = preset[key].b);
			} else {
				window.config[key] = preset[key];
				// 更新UI
				const inputKey = this.getInputKeyByConfigKey(key);
				if (inputKey && this.paramInputs[inputKey]) {
					if (typeof preset[key] === 'boolean') {
						this.paramInputs[inputKey].checked = preset[key];
					} else {
						this.paramInputs[inputKey].value = preset[key];
					}
				}
			}
		});
		
		// 更新关键词和帧缓冲区
		if (typeof window.updateKeywords === 'function') {
			window.updateKeywords();
		}
		if (typeof window.initFramebuffers === 'function') {
			window.initFramebuffers();
		}
		
		// 更新值显示
		this.updateAllValueDisplays();
		
		// 显示通知
		this.showNotification(`已应用 ${presetName} 预设`);
	}
	
	getInputKeyByConfigKey(configKey) {
		const keyMap = {
			'SIM_RESOLUTION': 'simResolution',
			'DYE_RESOLUTION': 'dyeResolution',
			'DENSITY_DISSIPATION': 'densityDissipation',
			'VELOCITY_DISSIPATION': 'velocityDissipation',
			'PRESSURE': 'pressure',
			'PRESSURE_ITERATIONS': 'pressureIterations',
			'CURL': 'curl',
			'SPLAT_RADIUS': 'splatRadius',
			'SPLAT_FORCE': 'splatForce',
			'SHADING': 'shading',
			'COLORFUL': 'colorful',
			'COLOR_UPDATE_SPEED': 'colorUpdateSpeed',
			'PAUSED': 'paused',
			'BLOOM': 'bloom',
			'BLOOM_INTENSITY': 'bloomIntensity',
			'BLOOM_THRESHOLD': 'bloomThreshold',
			'BLOOM_SOFT_KNEE': 'bloomSoftKnee',
			'SUNRAYS': 'sunrays',
			'SUNRAYS_WEIGHT': 'sunraysWeight'
		};
		return keyMap[configKey];
	}
	
	saveCustomPreset() {
		const name = prompt('请输入预设名称:');
		if (!name) return;
		
		// 保存当前配置
		const preset = {
			name,
			config: JSON.parse(JSON.stringify(window.config)),
			customShaders: JSON.parse(JSON.stringify(this.customShaders))
		};
		
		// 从localStorage加载现有预设
		let customPresets = [];
		try {
			const saved = localStorage.getItem('shaderEditorPresets');
			if (saved) {
				customPresets = JSON.parse(saved);
			}
		} catch (e) {
			console.error('Failed to load presets:', e);
		}
		
		// 检查是否已存在同名预设
		const existingIndex = customPresets.findIndex(p => p.name === name);
		if (existingIndex >= 0) {
			if (confirm('已存在同名预设，是否覆盖?')) {
				customPresets[existingIndex] = preset;
			} else {
				return;
			}
		} else {
			customPresets.push(preset);
		}
		
		// 保存到localStorage
		try {
			localStorage.setItem('shaderEditorPresets', JSON.stringify(customPresets));
			this.showNotification(`预设 "${name}" 已保存`);
			this.refreshCustomPresetsList();
		} catch (e) {
			this.showError('保存预设失败: ' + e.message);
		}
	}
	
	refreshCustomPresetsList() {
		if (!this.customPresetsList) return;
		
		// 清空列表
		this.customPresetsList.innerHTML = '';
		
		// 从localStorage加载预设
		let customPresets = [];
		try {
			const saved = localStorage.getItem('shaderEditorPresets');
			if (saved) {
				customPresets = JSON.parse(saved);
			}
		} catch (e) {
			console.error('Failed to load presets:', e);
			return;
		}
		
		// 创建预设项
		customPresets.forEach((preset, index) => {
			const item = document.createElement('div');
			item.className = 'preset-item';
			item.innerHTML = `
				<div class="preset-preview" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);"></div>
				<div class="preset-info">
					<h5>${preset.name}</h5>
					<p>自定义预设</p>
				</div>
				<button class="apply-preset" data-index="${index}">应用</button>
				<button class="delete-preset" data-index="${index}" style="background: rgba(255, 107, 107, 0.2); border-color: rgba(255, 107, 107, 0.3); color: #ff6b6b;">删除</button>
			`;
			
			// 绑定应用按钮事件
			const applyBtn = item.querySelector('.apply-preset');
			applyBtn?.addEventListener('click', () => {
				this.applyCustomPreset(index);
			});
			
			// 绑定删除按钮事件
			const deleteBtn = item.querySelector('.delete-preset');
			deleteBtn?.addEventListener('click', () => {
				this.deleteCustomPreset(index);
			});
			
			this.customPresetsList.appendChild(item);
		});
	}
	
	applyCustomPreset(index) {
		// 从localStorage加载预设
		let customPresets = [];
		try {
			const saved = localStorage.getItem('shaderEditorPresets');
			if (saved) {
				customPresets = JSON.parse(saved);
			}
		} catch (e) {
			this.showError('加载预设失败: ' + e.message);
			return;
		}
		
		const preset = customPresets[index];
		if (!preset) return;
		
		// 应用配置
		window.config = JSON.parse(JSON.stringify(preset.config));
		
		// 应用自定义着色器
		if (preset.customShaders) {
			this.customShaders = JSON.parse(JSON.stringify(preset.customShaders));
		}
		
		// 更新UI
		this.loadCurrentConfig();
		
		// 更新关键词和帧缓冲区
		if (typeof window.updateKeywords === 'function') {
			window.updateKeywords();
		}
		if (typeof window.initFramebuffers === 'function') {
			window.initFramebuffers();
		}
		
		this.showNotification(`已应用自定义预设 "${preset.name}"`);
	}
	
	deleteCustomPreset(index) {
		// 从localStorage加载预设
		let customPresets = [];
		try {
			const saved = localStorage.getItem('shaderEditorPresets');
			if (saved) {
				customPresets = JSON.parse(saved);
			}
		} catch (e) {
			this.showError('加载预设失败: ' + e.message);
			return;
		}
		
		const preset = customPresets[index];
		if (!preset) return;
		
		if (!confirm(`确定要删除预设 "${preset.name}" 吗?`)) {
			return;
		}
		
		// 删除预设
		customPresets.splice(index, 1);
		
		// 保存到localStorage
		try {
			localStorage.setItem('shaderEditorPresets', JSON.stringify(customPresets));
			this.showNotification(`预设 "${preset.name}" 已删除`);
			this.refreshCustomPresetsList();
		} catch (e) {
			this.showError('删除预设失败: ' + e.message);
		}
	}
	
	resetAll() {
		if (!confirm('确定要重置所有设置为默认值吗?')) {
			return;
		}
		
		// 重置为默认配置
		window.config = {
			SIM_RESOLUTION: 128,
			DYE_RESOLUTION: 1024,
			CAPTURE_RESOLUTION: 512,
			DENSITY_DISSIPATION: 1,
			VELOCITY_DISSIPATION: 0.2,
			PRESSURE: 0.8,
			PRESSURE_ITERATIONS: 20,
			CURL: 30,
			SPLAT_RADIUS: 0.25,
			SPLAT_FORCE: 6000,
			SHADING: true,
			COLORFUL: true,
			COLOR_UPDATE_SPEED: 10,
			PAUSED: false,
			BACK_COLOR: { r: 30, g: 31, b: 33 },
			TRANSPARENT: false,
			BLOOM: true,
			BLOOM_ITERATIONS: 8,
			BLOOM_RESOLUTION: 256,
			BLOOM_INTENSITY: 0.4,
			BLOOM_THRESHOLD: 0.8,
			BLOOM_SOFT_KNEE: 0.7,
			SUNRAYS: true,
			SUNRAYS_RESOLUTION: 196,
			SUNRAYS_WEIGHT: 1.0,
		};
		
		// 重置自定义着色器
		this.customShaders = { ...this.originalShaders };
		
		// 更新UI
		this.loadCurrentConfig();
		
		// 更新关键词和帧缓冲区
		if (typeof window.updateKeywords === 'function') {
			window.updateKeywords();
		}
		if (typeof window.initFramebuffers === 'function') {
			window.initFramebuffers();
		}
		
		this.showNotification('所有设置已重置为默认值');
	}
	
	exportConfig() {
		const exportData = {
			version: 1,
			config: JSON.parse(JSON.stringify(window.config)),
			customShaders: JSON.parse(JSON.stringify(this.customShaders)),
			exportTime: new Date().toISOString()
		};
		
		const jsonString = JSON.stringify(exportData, null, 2);
		const blob = new Blob([jsonString], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		
		const a = document.createElement('a');
		a.href = url;
		a.download = `shader-config-${Date.now()}.json`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
		
		this.showNotification('配置已导出');
	}
	
	importConfig(e) {
		const file = e.target?.files?.[0];
		if (!file) return;
		
		const reader = new FileReader();
		reader.onload = (event) => {
			try {
				const data = JSON.parse(event.target.result);
				
				// 验证数据格式
				if (!data.config || !data.version) {
					throw new Error('无效的配置文件格式');
				}
				
				// 应用配置
				window.config = data.config;
				
				// 应用自定义着色器
				if (data.customShaders) {
					this.customShaders = data.customShaders;
				}
				
				// 更新UI
				this.loadCurrentConfig();
				
				// 更新关键词和帧缓冲区
				if (typeof window.updateKeywords === 'function') {
					window.updateKeywords();
				}
				if (typeof window.initFramebuffers === 'function') {
					window.initFramebuffers();
				}
				
				this.showNotification('配置已导入');
			} catch (error) {
				this.showError('导入配置失败: ' + error.message);
			}
		};
		reader.readAsText(file);
		
		// 清空文件输入
		if (this.importConfigFile) {
			this.importConfigFile.value = '';
		}
	}
	
	addRandomSplat() {
		// 添加随机粒子
		if (typeof window.multipleSplats === 'function') {
			window.multipleSplats(parseInt(Math.random() * 20) + 5);
			this.showNotification('已添加随机粒子');
		}
	}
	
	showNotification(message) {
		// 简单的通知系统
		const notification = document.createElement('div');
		notification.style.cssText = `
			position: fixed;
			top: 20px;
			left: 50%;
			transform: translateX(-50%);
			background: rgba(102, 126, 234, 0.9);
			color: #fff;
			padding: 10px 20px;
			border-radius: 4px;
			font-size: 14px;
			z-index: 100000;
			animation: fadeInOut 2s ease-in-out;
		`;
		notification.textContent = message;
		
		// 添加动画样式
		if (!document.getElementById('shader-editor-notification-style')) {
			const style = document.createElement('style');
			style.id = 'shader-editor-notification-style';
			style.textContent = `
				@keyframes fadeInOut {
					0% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
					20% { opacity: 1; transform: translateX(-50%) translateY(0); }
					80% { opacity: 1; transform: translateX(-50%) translateY(0); }
					100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
				}
			`;
			document.head.appendChild(style);
		}
		
		document.body.appendChild(notification);
		
		// 自动移除
		setTimeout(() => {
			notification.remove();
		}, 2000);
	}
}

// 初始化编辑器
window.addEventListener('DOMContentLoaded', () => {
	// 等待背景初始化完成
	setTimeout(() => {
		window.shaderEditor = new ShaderEditor();
		// 刷新自定义预设列表
		window.shaderEditor.refreshCustomPresetsList();
	}, 500);
});
