(function (global){
    "use strict";
    const Snowfall = global.Snowfall || {};
    const Config = Snowfall.Config || (typeof module !== "undefined" && module.exports ? require("./defaults.js") : null);
    if(!Config){
        throw new Error("Snowfall configuration module is missing.");
    }
    const CANVAS_ID = "snowfall-extension-canvas";
    const MAX_DEVICE_PIXEL_RATIO = 2;
    const MAX_Z_INDEX = 2147483647;

    function getPixelRatio(){
        const ratio = global.devicePixelRatio || 1;
        return Math.max(1, Math.min(ratio, MAX_DEVICE_PIXEL_RATIO));
    }
    function validateDimensions(width, height){
        if(!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <=0){
            throw new RangeError("Invalid renderer dimensions.");
        }
    }
    class Renderer{
        constructor(width, height, config = {}){
            validateDimensions(width, height);
            this.width = width;
            this.height = height;
            this.config = Config.normalizeConfig(config);
            this.pixelRatio = getPixelRatio();
            this.canvas = null;
            this.context = null;
            this.visible = true;
            this.destroyed = false;
            this.createCanvas();
        }
        createCanvas(){
            if(this.destroyed){
                throw new Error("Cannot recreate a destroyed renderer.");
            }
            if (this.canvas){
                return;
            }
            const canvas = document.createElement("canvas");
            canvas.id = CANVAS_ID;
            canvas.setAttribute("aria-hidden", "true");
            canvas.setAttribute("role", "presentation");
            canvas.tabIndex = -1;
            const styles = {
                position: "fixed",
                top: "0",
                left: "0",
                margin: "0",
                padding: "0",
                border: "none",
                background: "transparent",
                pointerEvents: "none",
                zIndex: String(MAX_Z_INDEX),
                display: "block",
                visibility: "visible",
                opacity: "1",
                boxSizing: "border-box",
                transform: "none",
                maxWidth: "none",
                maxHeight: "none",
                minWidth: "0",
                minHeight: "0"
            };
        for (const [property, value] of Object.entries(styles)){
            const cssProperty = property.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
            canvas.style.setProperty(cssProperty,value,"important");
        }
        const context = canvas.getContext("2d",{alpha:true});
        if(!context){
            throw new Error("Unable to initialize Canvas 2D context.");
        }
        this.canvas = canvas;
        this.context = context;
        this.resize(this.width,this.height);
        document.documentElement.appendChild(canvas);
        }
        resize(width, height){
            validateDimensions(width, height);
            if(this.destroyed){
                return;
            }
            this.width = width;
            this.height = height;
            this.pixelRatio = getPixelRatio();
            if(!this.canvas || !this.context){
                return;
            }
            this.canvas.style.setProperty("width", `${width}px`, "important");
            this.canvas.style.setProperty("height", `${height}px`, "important");
            this.canvas.width = Math.round(width * this.pixelRatio);
            this.canvas.height = Math.round(height * this.pixelRatio);
            this.context.setTransform(this.canvas.width/width,0,0,this.canvas.height/height,0,0);
        }
        clear(){
            if(this.destroyed || !this.context){
                return;
            }
            this.context.clearRect(0,0,this.width,this.height);      
        }
        drawParticle(particle){
            if(this.destroyed || !this.context){
                return;
            }

            const context = this.context;
            if (
                particle.x + particle.radius <0 ||
                particle.x - particle.radius > this.width ||
                particle.y + particle.radius <0 || 
                particle.y - particle.radius > this.height
             ){
                return;
             }
            context.globalAlpha = Config.clamp(particle.opacity,0,1);
            context.beginPath();
            context.arc(particle.x, particle.y, particle.radius, 0, Math.PI*2);
            context.fill();
        }
        render(simulation){
            if(this.destroyed || !this.context || !this.visible){
                return;
            }

            // Clear the previous animation frame.
            this.clear();

            // Skip drawing when snowfall is disabled.
            if(!this.config.enabled){
                return;
            }

            const context = this.context;
            context.save();
            context.fillStyle = this.config.snowColor;

            try{
                for(const particle of simulation.particles){
                    this.drawParticle(particle);
                }
            }
            finally{
                context.restore();
            }
        }

        updateConfig(changes  = {}){
            if(changes ===null || typeof changes !== "object" || Array.isArray(changes)){
                throw new TypeError("Configuration changes must be an object.");
            }
            this.config = Config.normalizeConfig({...this.config, ...changes});
            if (!this.config.enabled){
                this.clear();
            }
        }
        show(){
            if(this.destroyed || !this.canvas){
                return;
            }
            this.visible = true;
            this.canvas.style.setProperty("visibility", "visible", "important");

        }
        hide(){
            if(this.destroyed || !this.canvas){
                return;
            }
            this.visible = false;
            this.clear();
            this.canvas.style.setProperty("visibility","hidden", "important");
        }
        toggleVisibility(){
            if(this.visible){
                this.hide();
            }
            else {
                this.show();
            }
        }
        getStatistics(){
            return {
                width: this.width,
                height: this.height,
                pixelRatio: this.pixelRatio,
                canvasWidth: this.canvas ? this.canvas.width: 0,
                canvasHeight: this.canvas ? this.canvas.height : 0,
                visible: this.visible,
                destroyed: this.destroyed,
                color: this.config.snowColor
            };
        }
        destroy(){
            if(this.destroyed){
                return;
            }
            this.clear();
            if(this.canvas){
                this.canvas.width = 0;
                this.canvas.height = 0;
                this.canvas.remove();
            }
            this.canvas = null;
            this.context = null;
            this.visible =false;
            this.destroyed = true;
        }
    }

    Snowfall.Rendering = Object.freeze({Renderer, getPixelRatio, CANVAS_ID, MAX_DEVICE_PIXEL_RATIO, MAX_Z_INDEX});
    global.Snowfall = Snowfall;
    if(typeof module !== "undefined" && module.exports){
        module.exports = Snowfall.Rendering;
    }
    

})(globalThis);