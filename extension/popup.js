(function(global){
    "use strict";
    const Snowfall = global.Snowfall || {};
    const Config = Snowfall.Config;
    if(!Config){
        throw new Error("Snowfall configuration module missing.");
    }
    const STORAGE_KEY = "snowfallConfig";
    const PRESET_PROPERTIES =["intensity","speed","wind","minRadius","maxRadius"];

    const SLIDER_FORMATTERS = {
        intensity: value => String(value),
        speed: value => `${value.toFixed(2)}x`,
        wind: value =>String(value),
        minRadius: value => `${value} px`,
        maxRadius: value => `${value} px`,
        targetFps: value => `${value} FPS`,
        maxParticles: value => String(value)
    };

    class PopupController{
        constructor(){
            this.config = Config.createDefaultConfig();
            this.currentDomain = null;
            this.elements ={};
            this.initialized = false;
            this.feedbackTimer = null;
            this.writeQueue = Promise.resolve();
            this.pendingWrites = 0;
            this.handleStorageChange = this.handleStorageChange.bind(this);
        }
        getElement(id){
            const element = document.getElementById(id);
            if(!element){
                throw new Error(`Missing popup element: ${id}`);
            }
            return element;
        }
        cacheElements(){
            const ids = [
                "statusBadge",
                "enabledToggle",
                "intensity",
                "intensityValue",
                "speed",
                "speedValue",
                "wind",
                "windValue",
                "minRadius",
                "minRadiusValue",
                "maxRadius",
                "maxRadiusValue",
                "snowColor",
                "snowColorValue",
                "targetFps",
                "targetFpsValue",
                "maxParticles",
                "maxParticlesValue",
                "reducedMotionToggle",
                "currentDomain",
                "excludeDomainButton",
                "domainForm",
                "domainInput",
                "excludedDomainsList",
                "emptyDomainsMessage",
                "feedbackMessage",
                "resetButton",
                "versionLabel"
            ];
            for (const id of ids){
                this.elements[id] = this.getElement(id);
            }
            this.elements.presetButtons = document.querySelectorAll("[data-preset]");
        }
        
        async initialize(){
            if (this.initialized){
                return;
            }
            this.cacheElements();
            this.setControlDisabled(true);
            await this.loadConfig();
            await this.detectCurrentDomain();
            this.registerListeners();
            this.elements.versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;
            this.initialized = true;
            this.setControlDisabled(false);
            this.render();

        }

        setControlDisabled(disabled){
            const controls = document.querySelectorAll("button, input");
            for (const control of controls){
                control.disabled = disabled;
            }
        }

        async loadConfig(){
            const result = await chrome.storage.local.get(STORAGE_KEY);
            this.config = Config.normalizeConfig(result[STORAGE_KEY]);
        }

        saveConfig(){
            const snapshot = Config.normalizeConfig(this.config);
            this.pendingWrites++;
            const operation = this.writeQueue.then(() => chrome.storage.local.set({[STORAGE_KEY]: snapshot}));
            this.writeQueue = operation.catch(() => {});
            return operation.catch(error => {
                console.error("[Snowfall] Save failed.", error);
                this.showFeedback("Unable to save settings.", "error");
                throw error;
            }).finally(() =>{
                this.pendingWrites--;
            });
        }

        async updateConfig(changes){
            this.config = Config.normalizeConfig({...this.config, ...changes});
            this.render();
            try{
                await this.saveConfig();
                return true;
            }
            catch(error){
                if(this.pendingWrites ===0){
                    try{
                        await this.loadConfig();
                        this.render();
                    }
                    catch(loadError){
                        console.error(loadError);
                    }
                }
                return false;
            }
        }
        handleStorageChange(changes, areaName){
            if(
                areaName !== "local" ||
                !Object.prototype.hasOwnProperty.call(
                    changes, STORAGE_KEY
                )
            ){
                return;
            }

            if(this.pendingWrites > 0){
                return;
            }

            this.config = Config.normalizeConfig(
                changes[STORAGE_KEY].newValue
            );

            this.render();
        }

        async detectCurrentDomain(){
            try{
                const tabs = await chrome.tabs.query({active: true, currentWindow: true});
                const tab = tabs[0];
                if(!tab || !tab.url){
                    this.currentDomain = null;
                    return;
                }
                const url = new URL(tab.url);
                if(url.protocol !== "http:" && url.protocol !=="https:"){
                    this.currentDomain = null;
                    return;
                }
                this.currentDomain = Config.normalizeDomain(url.hostname);
            }
            catch(error){
                this.currentDomain = null;
                console.warn("[Snowfall] website unavailable.", error);
            }
        }

        updateSlider(name){
            const slider = this.elements[name];
            const output = this.elements[`${name}Value`];
            const value = this.config[name];
            slider.value = String(value);
            output.textContent = SLIDER_FORMATTERS[name](value);
            const minimum = Number(slider.min);
            const maximum = Number(slider.max);
            const progress = Config.clamp(((Number(slider.value)-minimum)/(maximum-minimum))*100,0,100);
            slider.style.setProperty("--progress",`${progress}%`);
        
        }
        handleSliderInput(name,event){
            const value = Number(event.target.value);
            if(!Number.isFinite(value)){
                return;
            }
            const changes = {[name]: value};
            if(name ==="minRadius" && value > this.config.maxRadius){
                changes.maxRadius = value;
            }
            if(name ==="maxRadius" && value < this.config.minRadius){
                changes.minRadius = value;
            }
            this.updateConfig(changes);
        }
        async applyPreset(name){
            if(!Object.prototype.hasOwnProperty.call(Config.PRESETS,name)){
                return;
            }
            const preset = Config.applyPreset(this.config, name);
            const saved = await this.updateConfig(preset);
            if(saved){
                this.showFeedback(`${name.charAt(0).toUpperCase()}` + `${name.slice(1)} preset applied.`, "success");
            }
        }

        getActivePreset(){
            for (const [name, preset] of Object.entries(Config.PRESETS)){
                const matches = PRESET_PROPERTIES.every(property => this.config[property] === preset[property]);
                if(matches){
                    return name;
                }
            }
            return null;
        }

        renderPresets(){
            const activePreset = this.getActivePreset();
            for (const button of this.elements.presetButtons){
                const selected = button.dataset.preset ===activePreset;
                button.setAttribute("aria-pressed",String(selected));
            }
        }

        async addDomain(value){
            const domain = Config.normalizeDomain(value);
            if(!domain){
                this.showFeedback("Enter a valid website domain.", "error");
                return false;
            }
            if (Config.isDomainExcluded(domain,this.config.excludedDomains)){
                this.showFeedback("This website is already excluded.");
                return false;
            }
            const saved = await this.updateConfig({excludedDomains: [...this.config.excludedDomains, domain]});
            if (saved){
                this.showFeedback(`${domain} excluded.`, "success");
            }
            return saved;
        }

        async removeDomain(domain){
            const domains = this.config.excludedDomains.filter(item =>item !== domain);
            const saved = await this.updateConfig({excludedDomains: domains});
            if(saved){
                this.showFeedback(`${domain} removed from exclusions.`, "success");
            }
        }

        async toggleCurrentDomain(){
            if(!this.currentDomain){
                return;
            }

            const excluded = Config.isDomainExcluded(
                this.currentDomain,
                this.config.excludedDomains
            );

            if(excluded){
                const domains =
                    this.config.excludedDomains.filter(
                        domain => !Config.isDomainExcluded(
                            this.currentDomain,
                            [domain]
                        )
                    );

                const saved = await this.updateConfig({
                    excludedDomains: domains
                });

                if(saved){
                    this.showFeedback(
                        "Website exclusions removed.",
                        "success"
                    );
                }
            }
            else{
                await this.addDomain(this.currentDomain);
            }
        }

        renderCurrentDomain(){
                const label = this.elements.currentDomain;
                const button = this.elements.excludeDomainButton;
                if(!this.currentDomain){
                    label.textContent = "Website unavailable";
                    button.disabled = true;
                    return;
                }

                label.textContent = this.currentDomain;
                button.disabled = false;
                const excluded = Config.isDomainExcluded(this.currentDomain,this.config.excludedDomains);
                button.textContent = excluded ? "Remove matching exclusions": "Exclude this website";
            }

            renderExcludedDomains(){
                const list = this.elements.excludedDomainsList;
                list.replaceChildren();
                const domains = this.config.excludedDomains;
                this.elements.emptyDomainsMessage.hidden = domains.length > 0;
                for (const domain of domains){
                    const item = document.createElement("li");
                    const label = document.createElement("span");
                    label.textContent = domain;
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className ="domain-remove-button";
                    button.textContent = "Remove";
                    button.setAttribute("aria-label",`Remove ${domain} from exclusions`);
                    button.addEventListener("click", () => this.removeDomain(domain));
                    item.append(label, button);
                    list.appendChild(item);
                }
            }

        
            renderStatus(){
            const badge = this.elements.statusBadge;
            const excluded = this.currentDomain && Config.isDomainExcluded(this.currentDomain, this.config.excludedDomains);
            const reducedMotion = this.config.respectReducedMotion && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
            badge.className = "status-badge";
            if (!this.config.enabled){
                badge.textContent = "Off";
                badge.classList.add("inactive");
            }
            else if (excluded){
                badge.textContent = "Excluded";
                badge.classList.add ("inactive");
            }
            else if(reducedMotion || this.config.intensity ===0){
                badge.textContent = "Paused";
                badge.classList.add("inactive");
            }
            else{
                badge.textContent = "Enabled";
                badge.classList.add("active");
            }
            }

            showFeedback(message, type =""){
            const element = this.elements.feedbackMessage;
            if(this.feedbackTimer !== null){
                global.clearTimeout(this.feedbackTimer);
            }
            element.textContent = message;
            element.className = "feedback-message";
            if(type){
                element.classList.add(type);
            }
            this.feedbackTimer = global.setTimeout(() =>{
                element.textContent ="";
                element.className ="feedback-message";
                this.feedbackTimer = null;
            },
            3500
            );
            }
        
        
        async resetConfig(){
            const defaults = Config.createDefaultConfig();
            const saved = await this.updateConfig(defaults);
            if(saved){
                this.showFeedback("Default settings restored.", "success");
            }
        }

        render(){
            this.elements.enabledToggle.checked = this.config.enabled;
            this.elements.reducedMotionToggle.checked = this.config.respectReducedMotion;
            for (const name of Object.keys(SLIDER_FORMATTERS)){
                this.updateSlider(name);
            }
            this.elements.snowColor.value = this.config.snowColor;
            this.elements.snowColorValue.textContent = this.config.snowColor.toUpperCase();
            this.renderPresets();
            this.renderStatus();
            this.renderCurrentDomain();
            this.renderExcludedDomains();
        }
        
        registerListeners(){
            this.elements.enabledToggle.addEventListener("change", event => this.updateConfig({enabled: event.target.checked}));
            this.elements.reducedMotionToggle.addEventListener("change", event => this.updateConfig({respectReducedMotion: event.target.checked}));
            for (const name of Object.keys(SLIDER_FORMATTERS)){
                this.elements[name].addEventListener("input", event => this.handleSliderInput(name,event));
            }
            this.elements.snowColor.addEventListener("input", event => this.updateConfig({snowColor: event.target.value}));

            for (const button of this.elements.presetButtons){
                button.addEventListener("click", () => this.applyPreset(button.dataset.preset));
            }
            this.elements.excludeDomainButton.addEventListener("click", () => this.toggleCurrentDomain());
            this.elements.domainForm.addEventListener("submit", async event => {
                event.preventDefault();
                const input = this.elements.domainInput;
                const saved = await this.addDomain(input.value);
                if(saved){
                    input.value = "";
                }
            });
            this.elements.resetButton.addEventListener("click", () => this.resetConfig());

            chrome.storage.onChanged.addListener(this.handleStorageChange);
        }
    
    }

    Snowfall.PopupController = PopupController;
    global.Snowfall = Snowfall;

    document.addEventListener("DOMContentLoaded", () => {

        const controller = new PopupController();

        Snowfall.popupController = controller;

        controller.initialize().catch(error => {

            console.error(
                "[Snowfall] Popup initialization failed.",
                error
            );

            const badge =
                document.getElementById("statusBadge");

            if(badge){
                badge.textContent = "Error";
                badge.classList.add("error");
            }

            const feedback =
                document.getElementById("feedbackMessage");

            if(feedback){
                feedback.textContent =
                    "Unable to initialize Snowfall.";

                feedback.classList.add("error");
            }
        });
    });

})(globalThis);
