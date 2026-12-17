(function(global){
    "use strict";
    const Snowfall = global.Snowfall || {};
    const Config = Snowfall.Config || (typeof module !== "undefined" && module.exports ? require("./defaults.js") : null);
    if(!Config){
        throw new Error("Snowfall configuration module is missing.");
    }
    const REFERENCE_WIDTH = 1000;
    const REFERENCE_HEIGHT = 700;
    const REFERENCE_AREA = REFERENCE_WIDTH * REFERENCE_HEIGHT;
    const MAX_DELTA_TIME = 0.05;
    const MIN_VELOCITY = 20;
    const MAX_VELOCITY = 80;
    const MIN_DRIFT = -10;
    const MAX_DRIFT = 10;
    const MIN_OPACITY = 0.3;
    const MAX_OPACITY = 1.0;
    
    function randomBetween(minimum, maximum, random = Math.random){
        return minimum + random() * (maximum-minimum);
    }

    function validateDimensions(width,height){
        if(!Number.isFinite(width) || !Number.isFinite(height) || width<=0 || height<=0){
            throw new RangeError("Invalid simulation dimensions.");
        }
    }

    function calculateParticleCount(width,height, config){
        validateDimensions(width,height);
        const settings = Config.normalizeConfig(config);
        const area = width * height;
        const density = settings.intensity / REFERENCE_AREA;
        const count = Math.round(density * area);
        
        return Config.clamp(count, 0, settings.maxParticles);

    }
    
    class Snowflake {
        constructor(x,y,radius,velocity,opacity, drift){
            this.x = x;
            this.y=y;
            this.radius = radius;
            this.opacity=opacity;
            this.velocity = velocity;
            this.drift = drift;
        }
        
        static create(width,height,minRadius = 1, maxRadius = 4, random = Math.random){
            validateDimensions(width,height);
            if(!Number.isFinite(minRadius) || !Number.isFinite(maxRadius) || minRadius <=0 || maxRadius < minRadius){
                throw new RangeError("Invalid particle radius range.");
            }
            return new Snowflake(
                randomBetween(0,width,random),
                randomBetween(0, height,random),
                randomBetween(minRadius,maxRadius,random),
                randomBetween(MIN_VELOCITY,MAX_VELOCITY,random),
                randomBetween(MIN_OPACITY,MAX_OPACITY,random),
                randomBetween(MIN_DRIFT, MAX_DRIFT,random)      
            );
        }
        update(dt, wind=0, speed=1){
            const horizontalVelocity = wind + this.drift;
            const verticalVelocity = this.velocity * speed;
            this.x +=horizontalVelocity *dt;
            this.y +=verticalVelocity*dt;
        }
        reset(width,random = Math.random){
            this.x = randomBetween(0,width,random);
            this.y = -this.radius;
        }
        handleBoundaries(width,height,random = Math.random){
            if(this.y>height + this.radius){
                this.reset(width,random);
            }
            if (this.x > width + this.radius){
                this.x = -this.radius;
            }
            else if (this.x < -this.radius){
                this.x = width + this.radius;
            }
        }
    }

    class Simulation{
        constructor(width, height, config = {}, random = Math.random){
            validateDimensions(width,height);
            if (typeof random !== "function"){
                throw new TypeError("Random generator must be a function.");
            }
            this.width = width;
            this.height = height;
            this.config = Config.normalizeConfig(config);
            this.random = random;
            this.particles = [];
            this.paused = false;
            this.elapsedTime = 0;
            this.syncDensity();
        }
        createParticle(){
        return Snowflake.create(this.width,this.height,this.config.minRadius,this.config.maxRadius,this.random);
         }
        setParticleCount(count){
            if(!Number.isInteger(count) || count <0){
            throw new RangeError("Particle count must be a non-integer.");
            }
            const target = Math.min(count, this.config.maxParticles);
            const currentCount = this.particles.length;
            if (target > currentCount){
                const difference = target - currentCount;
                for (let i = 0; i <difference; i++){
                    this.particles.push(this.createParticle());
                }
            }
            else if (target < currentCount){
                this.particles.length = target;
            }
         }

    syncDensity(){
        const count = calculateParticleCount(this.width, this.height,this.config);
        this.setParticleCount(count);
    }
    update(dt){
        if(!Number.isFinite(dt) || dt<0){
            throw new RangeError("Invalid delta time.");
        }
        if(this.paused || !this.config.enabled || dt == 0){
            return;
        }
        const safeDept = Math.min(dt, MAX_DELTA_TIME);
        this.elapsedTime += safeDept;
        const wind = this.config.wind;
        const speed = this.config.speed;

        for(const particle of this.particles){
            particle.update(safeDept,wind,speed);
            particle.handleBoundaries(this.width,this.height,this.random);
        }    
    }
    resize(width,height){
        validateDimensions(width,height);
        if (width === this.width && height === this.height){
            return;
        }
        const scaleX = width/this.width;
        const scaleY = height/this.height;
        for (const particle of this.particles){
            particle.x *=scaleX;
            particle.y *=scaleY;
        }
        this.width = width;
        this.height = height;
        this.syncDensity();
    }
    updateConfig(changes = {}){
        if(changes ===null || typeof changes !== "object" || Array.isArray(changes)){
            throw new TypeError("Configuration chnages must be an object.");
        }
        const previousConfig = this.config;
        this.config = Config.normalizeConfig({...previousConfig, ...changes});
        const radiusChanged = previousConfig.minRadius !==this.config.minRadius || previousConfig.maxRadius !== this.config.maxRadius;
        if (radiusChanged){
            for (const particle of this.particles){
                particle.radius = randomBetween(this.config.minRadius,this.config.maxRadius,this.random);
            }    
        }
        if(previousConfig.intensity !== this.config.intensity || previousConfig.maxParticles !== this.config.maxParticles){
            this.syncDensity();
        }
    }
    pause(){
        this.paused = true;
    }
    resume(){
        this.paused = false;
    }
    togglePause(){
        this.paused = !this.paused;
    }
    reset(){
        this.particles.length = 0;
        this.elapsedTime = 0;
        this.paused = false;
        this.syncDensity();
    }
    getStatistics(){
        return {
            particleCount: this.particles.length,
            elapsedTime: Number(this.elapsedTime.toFixed(2)),
            width: this.width,
            height: this.height,
            intensity: this.config.intensity,
            density: this.config.intensity/REFERENCE_AREA,
            wind: this.config.wind,
            speed: this.config.speed,
            enabled: this.config.enabled,
            paused: this.paused,
            maxParticles: this.config.maxParticles
        };
    }
    }
    Snowfall.Physics = Object.freeze({
        Snowflake,
        Simulation,
        randomBetween,
        calculateParticleCount,
        REFERENCE_WIDTH,
        REFERENCE_HEIGHT,
        REFERENCE_AREA,
        MAX_DELTA_TIME
    });
    global.Snowfall = Snowfall;
    if(typeof module !== "undefined" && module.exports){
        module.exports = Snowfall.Physics;
    }
})(globalThis);
