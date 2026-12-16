"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");

require("../../extension/defaults.js");
const Config = globalThis.Snowfall.Config;

test("creates the correct default configuration", () =>{
    const config = Config.createDefaultConfig();

    assert.equal(config.version,1);
    assert.equal(config.enabled, true);
    assert.equal(config.intensity, 250);
    assert.equal(config.speed,1);
    assert.equal(config.wind, 10);
    assert.equal(config.minRadius,1);
    assert.equal(config.maxRadius,4);
    assert.equal(config.snowColor,"#ffffff");
    assert.equal(config.maxParticles, 2000);
    assert.equal(config.targetFps,60);
    assert.equal(config.respectReducedMotion, true);

    assert.deepEqual(config.excludedDomains, []);

});

test("creates independent configuration objects", () =>{
    const first = Config.createDefaultConfig();
    const second = Config.createDefaultConfig();

    first.intensity = 500;
    first.excludedDomains.push("example.com");
    assert.equal(second.intensity, 250);
    assert.deepEqual(second.excludedDomains, []);
});

test("clamps values below the minimum", () =>{ assert.equal(Config.clamp(-10,0,100),0);});

test("preserves values within the allowed range", () => { assert.equal(Config.clamp(50,0,100),50);});

test("handles missing configuration", () => {
    assert.deepEqual(Config.normalizeConfig(undefined),Config.createDefaultConfig());
});

test("handles null configuration", () => {
    assert.deepEqual(Config.normalizeConfig(null),Config.createDefaultConfig());
});

test("fills missing configuration properties", () => {
    const config = Config.normalizeConfig({intensity: 500});
    assert.equal(config.intensity, 500);
    assert.equal(config.speed,1);
    assert.equal(config.enabled, true);
});

test("rejects invalid numeric types", () => {
    const config = Config.normalizeConfig({
        intensity: "500",
        speed: "fast" 
    });
    assert.equal(config.intensity, 250);
    assert.equal(config.speed,1);
});

test("rejects non-finite numeric values", ()=>{
    const config = Config.normalizeConfig({intensity: NaN, speed: Infinity, wind: -Infinity});
    assert.equal(config.intensity,250);
    assert.equal(config.speed,1);
    assert.equal(config.wind,10);
});

test("clamps excessive intensity", () =>{
    const config = Config.normalizeConfig({intensity:99999});
    assert.equal(config.intensity,2000);

});

test("clamps negative intensity", () =>{
    const config = Config.normalizeConfig({intensity: -500});
    assert.equal(config.intensity,0);
});

test("clamps speed to the allowed range", () =>{
    assert.equal(Config.normalizeConfig({speed:0}).speed,0.25);
    assert.equal(Config.normalizeConfig({speed:100}).speed,5);
});

test("clamps wind to the allowed range", () =>{
    assert.equal(Config.normalizeConfig({wind: -500}).wind, -100);
    assert.equal(Config.normalizeConfig({wind:500}).wind,100);
});

test("clamps frame rate", () =>{
    assert.equal(Config.normalizeConfig({targetFps:1}).targetFps, 15);
    assert.equal(Config.normalizeConfig({targetFps:500}).targetFps, 120);
});

test("enforces the particle limit", () =>{
    const config = Config.normalizeConfig({intensity:1000, maxParticles:300});
    assert.equal(config.intensity,300);
    assert.equal(config.maxParticles,300);
});

test("corrects reversed particle radii", () => {
    const config = Config.normalizeConfig({minRadius: 8, maxRadius: 2});
    assert.equal(config.minRadius,2);
    assert.equal(config.maxRadius,8);
});

test("clamps particle radii", () =>{
    const config = Config.normalizeConfig({minRadius:0, maxRadius: 100});
    assert.equal(config.minRadius, 0.5);
    assert.equal(config.maxRadius, 20);
});

test("accepts valid hexadecimal colors", ()=>{
    const config = Config.normalizeConfig({snowColor : "#ff0000"});
    assert.equal(config.snowColor, "#ff0000");
});

test("rejects invalid hexadecimal colors", () =>{
    const config = Config.normalizeConfig({snowColor: "#xyz123"});
    assert.equal(config.snowColor, "#ffffff");
});

test("rejects unsupported color formats", () =>{
    const config = Config.normalizeConfig({snowColor: "red"});
    assert.equal(config.snowColor, "#ffffff");
});

test("rejects invalid boolean values", () => {
    const config = Config.normalizeConfig({enabled: "false", respectReducedMotion: 0});
    assert.equal(config.enabled,true);
    assert.equal(config.respectReducedMotion, true);
});

test("normalizes uppercase domains", () =>{
    assert.equal(Config.normalizeDomain("EXAMPLE.COM"), "example.com");
});

test("removes surrounding whitespace", () => {
    assert.equal(Config.normalizeDomain("   example.com   "), "example.com");
});

test("extracts domains from complete URLs", () => {
    assert.equal(Config.normalizeDomain("https://example.com/products?id=1"), "example.com");
});

test("removes trailing domain dots", ()=>{
    assert.equal(Config.normalizeDomain("example.com."), "example.com")
});

test("rejects empty domains", () =>{
    assert.equal(Config.normalizeDomain(""), null);
});


test("rejects unsupported URL protocol", () => {
    assert.equal(Config.normalizeDomain("ftp://example.com"), null);

});

test("removes duplicate excluded domains", () =>{
    const domains = Config.normalizeDomains(["example.com", "EXAMPLE.COM", "https://example.com"]);
    assert.deepEqual(domains, ["example.com"]);
});

test("recognizes exact domain exclusions", () => {
    assert.equal(Config.isDomainExcluded("example.com",["example.com"]), true);
});

test("recognizes excluded subdomains", () =>{
    assert.equal(Config.isDomainExcluded("shop.example.com", ["example.com"]), true);
});

test("does not exclude unrelated domains", () => {
    assert.equal(Config.isDomainExcluded("another.com", ["example.com"]), false);    
})

test("prevents incorrect suffix matching", () =>{
    assert.equal(Config.isDomainExcluded("fakeexample.com", ["example.com"]), false);
});

test("applies the Gentle preset", () =>{
    const config = Config.applyPreset(Config.createDefaultConfig(), "gentle");
    assert.equal(config.intensity, 80);
    assert.equal(config.speed, 0.6);
    assert.equal(config.wind,5);
});

test("applies the Classic preset", () =>{
    const config = Config.applyPreset(Config.createDefaultConfig(), "classic");
    assert.equal(config.intensity, 250);
    assert.equal(config.speed,1);
});

test("applies the Blizzard preset", () => {
    const config = Config.applyPreset(Config.createDefaultConfig(), "blizzard");
    assert.equal(config.intensity, 1000);
    assert.equal(config.speed, 3);
    assert.equal(config.wind, 80);
});

test("applies the Magical Preset", () => {
    const config = Config.applyPreset(Config.createDefaultConfig(), "magical");
    assert.equal(config.intensity,350);
    assert.equal(config.speed, 0.5);
    assert.equal(config.wind, -5);
});

test("presets preserve unrelated preferences", () => {
    const original = Config.normalizeConfig({
        enabled: false,
        snowColor: "#ff0000",
        excludedDomains: ["example.com"]
    });
    const config = Config.applyPreset(original, "blizzard");
    assert.equal(config.enabled, false);
    assert.equal(config.snowColor, "#ff0000");
    assert.deepEqual(config.excludedDomains, ["example.com"]);
});

test("applying a preset does not mutate its input", () =>{
    const original = Config.createDefaultConfig();
    Config.applyPreset(original, "blizzard");
    assert.equal(original.intensity, 250);
    assert.equal(original.speed,1);
});

test("clamps values above the maximum", () => {
    assert.equal(Config.clamp(100, 0, 50), 50);
});


test("preserves valid disabled boolean settings", () => {
    const config = Config.normalizeConfig({
        enabled: false,
        respectReducedMotion: false
    });

    assert.equal(config.enabled, false);
    assert.equal(config.respectReducedMotion, false);
});
