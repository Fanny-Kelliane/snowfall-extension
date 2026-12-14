(function (global){
    "use strict";
    const Snowfall = global.Snowfall || {};
    const CONFIG_VERSION = 1;

    const DEFAULT_CONFIG = Object.freeze({
        version : CONFIG_VERSION, 
        enabled : true, 
        intensity: 250, 
        speed: 1.0, 
        wind: 10.0,
        minRadius: 1.0,
        maxRadius: 4.0,
        snowColor: "#ffffff",
        maxParticles: 2000,
        targetFps: 60,
        respectReducedMotion: true,
        excludedDomains: Object.freeze([])
     });
    
    
    const LIMITS = Object.freeze({
        intensity: Object.freeze({min: 0, max: 2000}),
        speed: Object.freeze({min: 0.25,max: 5.0}),
        wind: Object.freeze({min: -100, max: 100}),
        radius: Object.freeze({min: 0.5, max: 20}),
        maxParticles: Object.freeze({min:1, max: 2000}),
        targetFps: Object.freeze({min: 15, max : 120})

    })

    const PRESETS = Object.freeze({
        gentle: Object.freeze({intensity: 80, speed: 0.6, wind: 5, minRadius: 0.5, maxRadius: 2.5}),
        classic: Object.freeze({intensity:250, speed: 1.0, wind: 10, minRadius: 1, maxRadius: 4}),
        blizzard: Object.freeze({intensity:1000, speed:3.0, wind: 80, minRadius: 1, maxRadius: 5}),
        magical: Object.freeze({intensity:350, speed:0.5, wind: -5, minRadius: 2, maxRadius: 6})
    });

    function clamp(value, minimum, maximum){
        return Math.max(minimum, Math.min(maximum, value));
    }

    function normalizeNumber(value, fallback, minimum, maximum, integer = false){
        if(typeof value !== "number" || !Number.isFinite(value)){
            return fallback;
        }
        
        const normalized = clamp(value, minimum, maximum);
        
        return integer ? Math.round(normalized): normalized;
    }

    function normalizeBoolean(value, fallback){
        return typeof value == "boolean" ? value : fallback;
    }

    function normalizeColor(value, fallback){
        if( typeof value == "string" && /^#[0-9a-fA-F]{6}$/.test(value)){
            return value.toLowerCase();
        }
        return fallback;
    }

    function normalizeDomain(value){
        if (typeof value !== "string"){
            return null;
        }
        let domain = value.trim().toLowerCase();
        if(!domain){
            return null;
        }
        try{
            const url = new URL(domain.includes("://") ? domain : `https://${domain}`);
            if(url.protocol !== "http:" && url.protocol !== "https:"){
                return null;
            }
        return url.hostname.replace(/\.$/, "") || null;

        }
        catch{
        return null;
    }}

    function normalizeDomains(values){
        if(!Array.isArray(values)){
            return [];
        }
        const domains = values
            .map(normalizeDomain)
            .filter(domain => domain !== null);
        return [...new Set(domains)];
    }

    function isDomainExcluded(hostname, domains){
        const host = normalizeDomain(hostname);
        if(!host){
            return false;
        }
        return normalizeDomains(domains).some(domain => host === domain || host.endsWith(`.${domain}`));
    }

    function normalizeConfig(input = {}){
        if (input == null || typeof input !== "object" || Array.isArray(input)){
            input = {};
        }
        const config = {... DEFAULT_CONFIG};
        config.enabled = normalizeBoolean(input.enabled, DEFAULT_CONFIG.enabled);
        config.intensity = normalizeNumber(input.intensity, DEFAULT_CONFIG.intensity, LIMITS.intensity.min, LIMITS.intensity.max, true);
        config.speed = normalizeNumber(input.speed, DEFAULT_CONFIG.speed, LIMITS.speed.min, LIMITS.speed.max);
        config.wind = normalizeNumber(input.wind, DEFAULT_CONFIG.wind, LIMITS.wind.min, LIMITS.wind.max);
        config.minRadius = normalizeNumber(input.minRadius, DEFAULT_CONFIG.minRadius, LIMITS.radius.min, LIMITS.radius.max);
        config.maxRadius = normalizeNumber(input.maxRadius, DEFAULT_CONFIG.maxRadius, LIMITS.radius.min, LIMITS.radius.max);
        config.snowColor = normalizeColor(input.snowColor, DEFAULT_CONFIG.snowColor);
        config.maxParticles = normalizeNumber(input.maxParticles, DEFAULT_CONFIG.maxParticles, LIMITS.maxParticles.min, LIMITS.maxParticles.max,true);
        config.targetFps = normalizeNumber(input.targetFps,DEFAULT_CONFIG.targetFps, LIMITS.targetFps.min, LIMITS.targetFps.max, true);
        config.respectReducedMotion = normalizeBoolean(input.respectReducedMotion, DEFAULT_CONFIG.respectReducedMotion);
        config.excludedDomains = normalizeDomains(input.excludedDomains);
        if (config.minRadius > config.maxRadius){
            [
                config.minRadius, 
                config.maxRadius,
            ] = [
                config.maxRadius,
                config.minRadius,
            ];
        }
        config.intensity = Math.min(config.intensity,config.maxParticles);
        config.version = CONFIG_VERSION;
        return config;
    }

    function applyPreset(config, presetName){
        if(!Object.prototype.hasOwnProperty.call(PRESETS, presetName)){
            return normalizeConfig(config);
        }
        return normalizeConfig({...normalizeConfig(config), ...PRESETS[presetName]});
    }

    function createDefaultConfig(){
        return normalizeConfig(DEFAULT_CONFIG);
    }

    Snowfall.Config = Object.freeze({
        CONFIG_VERSION,
        DEFAULT_CONFIG,
        LIMITS,
        PRESETS,
        clamp,
        normalizeConfig,
        normalizeDomain,
        normalizeDomains,
        isDomainExcluded,
        applyPreset,
        createDefaultConfig
    });
    global.Snowfall = Snowfall;
    if(typeof module !== "undefined" && module.exports){
        module.exports = Snowfall.Config;
    }

})(globalThis)