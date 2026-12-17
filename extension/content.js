(function(global){
    "use strict";

    const Snowfall = global.Snowfall || {};
    const Config = Snowfall.Config;
    const Physics = Snowfall.Physics;
    const Rendering = Snowfall.Rendering;

    if(!Config || !Physics || !Rendering){
        throw new Error ("Required Snowfall modules are missing.");
    }
    const{ Simulation, MAX_DELTA_TIME} = Physics;
    const {Renderer, getPixelRatio} = Rendering;

    const STORAGE_KEY = "snowfallConfig";
    const MAX_FRAME_TIME = 0.1;
    const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

    if(Snowfall.controller){
        return;
    }

    class SnowfallController{
        constructor(){
            this.config= Config.createDefaultConfig();
            this.simulation = null;
            this.renderer = null ;
            this.animationId = null;
            this.lastTimestamp = null;
            this.frameAccumulator=0;
            this.running = false;
            this.destroyed = false;
            this.initialized = false;
            this.configLoaded = false;
            this.pageSuspended = false;
            this.configRevision = 0;
            this.motionQuery = global.matchMedia(REDUCED_MOTION_QUERY);
            this.animate = this.animate.bind(this);
            this.handleResize=this.handleResize.bind(this);
            this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
            this.handleStorageChange = this.handleStorageChange.bind(this);
            this.handleMotionChange = this.handleMotionChange.bind(this);
            this.handlePageHide = this.handlePageHide.bind(this);
            this.handlePageShow = this.handlePageShow.bind(this);
        }
        async initialize() {
            if (this.destroyed || this.initialized) {
                return;
            }

            this.initialized = true;
            this.registerListeners();

            const revision = this.configRevision;
            const storedConfig = await this.loadConfig();

            if (this.destroyed) {
                return;
            }

            if (revision === this.configRevision) {
                this.config = storedConfig;
            }

            this.configLoaded = true;
            this.reconcileState();
        }

        async loadConfig(){
            try{
                const result = await chrome.storage.local.get(STORAGE_KEY);
                return Config.normalizeConfig(result[STORAGE_KEY]);
            }
            catch(error){
                console.warn("[Snowfall] Unable to load settings.", error);
                return Config.createDefaultConfig();
            }
        }

        handleStorageChange(changes, areaName){
            if(this.destroyed || areaName !=="local" || !Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)){
                return;
            }
            this.configRevision++;
            const newConfig = changes[STORAGE_KEY].newValue;
            this.applyConfig(newConfig);
        }

        applyConfig(config){
            if(this.destroyed){
                return;
            }
            this.config = Config.normalizeConfig(config);
            if(this.simulation){
                this.simulation.updateConfig(this.config);
            }
            if(this.renderer){
                this.renderer.updateConfig(this.config);
            }
            this.frameAccumulator = 0;
            this.reconcileState();
        }

        getViewport(){
            return{
                width: Math.max(1,global.innerWidth),
                height:Math.max(1,global.innerHeight)
            };
        }

        handleResize() {
            if (
                this.destroyed ||
                !this.simulation ||
                !this.renderer
            ) {
                return;
            }

            const { width, height } = this.getViewport();
            const pixelRatio = getPixelRatio();

            if (
                this.simulation.width !== width ||
                this.simulation.height !== height
            ) {
                this.simulation.resize(width, height);
            }

            if (
                this.renderer.width !== width ||
                this.renderer.height !== height ||
                this.renderer.pixelRatio !== pixelRatio
            ) {
                this.renderer.resize(width, height);
            }
        }

        shouldRun() {
            if (
                this.destroyed ||
                !this.configLoaded ||
                this.pageSuspended ||
                !this.config.enabled ||
                document.hidden ||
                this.config.intensity === 0
            ) {
                return false;
            }

            if (
                Config.isDomainExcluded(
                    global.location.hostname,
                    this.config.excludedDomains
                )
            ) {
                return false;
            }

            if (
                this.config.respectReducedMotion &&
                this.motionQuery.matches
            ) {
                return false;
            }

            return true;
        }

        createEngines(){
            const {width, height} = this.getViewport();
            if(!this.simulation){
                this.simulation = new Simulation(width, height, this.config);
            }
            if(!this.renderer){
                this.renderer = new Renderer(width, height, this.config);
            }
        }

        animate(timestamp) {
            this.animationId = null;

            if (!this.running || this.destroyed) {
                return;
            }

            if (!this.shouldRun()) {
                this.stop();
                return;
            }

            if (
                this.renderer.pixelRatio !== getPixelRatio()
            ) {
                this.handleResize();
            }

            if (this.lastTimestamp === null) {
                this.lastTimestamp = timestamp;
                this.renderer.render(this.simulation);

                this.animationId =
                    global.requestAnimationFrame(this.animate);

                return;
            }

            const elapsed = Math.min(
                Math.max(
                    0,
                    (timestamp - this.lastTimestamp) / 1000
                ),
                MAX_FRAME_TIME
            );

            this.lastTimestamp = timestamp;

            let remaining = elapsed;

            while (remaining > 0.000001) {
                const step = Math.min(
                    remaining,
                    MAX_DELTA_TIME
                );

                this.simulation.update(step);
                remaining -= step;
            }

            this.frameAccumulator += elapsed;

            const frameInterval =
                1 / this.config.targetFps;

            if (
                this.frameAccumulator + 0.000001 >=
                frameInterval
            ) {
                this.renderer.render(this.simulation);

                this.frameAccumulator =
                    Math.max(
                        0,
                        this.frameAccumulator % frameInterval
                    );

                if (
                    frameInterval - this.frameAccumulator <
                    0.000001
                ) {
                    this.frameAccumulator = 0;
                }
            }

            this.animationId =
                global.requestAnimationFrame(this.animate);
        }

        start(){
            if(this.running || this.destroyed || !this.shouldRun()){
                return;
            }
            this.createEngines();
            this.handleResize();
            this.simulation.resume();
            this.renderer.show();
            this.running = true;
            this.lastTimestamp = null;
            this.frameAccumulator = 0;
            this.animationId = global.requestAnimationFrame(this.animate);
        }

        stop(){
            this.running = false;
            if(this.animationId !== null){
                global.cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            this.lastTimestamp = null;
            this.frameAccumulator = 0;
            if(this.simulation){
                this.simulation.pause();
            }
            if(this.renderer){
                this.renderer.hide();
            }
        }

        reconcileState(){
            if(this.shouldRun()){
                this.start();
            }
            else{
                this.stop();
            }
        }

        handleVisibilityChange(){
            this.reconcileState();
        }

        handleMotionChange(){
            this.reconcileState();
        }

        handlePageHide(event){
            this.pageSuspended = true;
            this.stop();
            if(!event.persisted){
                this.destroy();
            }
        }

        handlePageShow(){
            this.pageSuspended = false;
            this.reconcileState();
        }

        registerListeners(){
            global.addEventListener("resize", this.handleResize);
            document.addEventListener("visibilitychange", this.handleVisibilityChange);
            global.addEventListener("pagehide", this.handlePageHide);
            global.addEventListener("pageshow", this.handlePageShow);
            this.motionQuery.addEventListener("change", this.handleMotionChange);
            chrome.storage.onChanged.addListener(this.handleStorageChange);

        }

        removeListeners(){
            global.removeEventListener("resize", this.handleResize);
            document.removeEventListener("visibilitychange", this.handleVisibilityChange);
            global.removeEventListener("pagehide", this.handlePageHide);
            global.removeEventListener("pageshow", this.handlePageShow);
            this.motionQuery.removeEventListener("change", this.handleMotionChange);
            chrome.storage.onChanged.removeListener(this.handleStorageChange);
        }
        
        getStatistics(){
            return{
                running: this.running,
                destroyed: this.destroyed,
                hostname: global.location.hostname,
                reducedMotion: this.motionQuery.matches,
                pageHidden: document.hidden,
                config: Config.normalizeConfig(this.config),
                simulation: this.simulation ? this.simulation.getStatistics() : null,
                renderer: this.renderer ? this.renderer.getStatistics() : null,
            };
        }

        destroy(){
            if(this.destroyed){
                return;
            }
            this.stop();
            this.removeListeners();
            if(this.renderer){
                this.renderer.destroy();
            }
            this.renderer = null;
            this.simulation = null;
            this.destroyed = true;
            if(Snowfall.controller === this){
                delete Snowfall.controller;
            }
        }
    }

    Snowfall.SnowfallController = SnowfallController;
    global.Snowfall= Snowfall;
    const controller = new SnowfallController();
    Snowfall.controller = controller;
    controller.initialize().catch(error => {
        console.error("[Snowfall] Initialization failed.", error);
        controller.destroy();
    });

})(globalThis);
