import pygame
from pathlib import Path

from engine.simulation import Simulation
from engine.renderer import Renderer
from engine.controller import Controller
from engine.density import DensityManager
from engine.hud import HUD
from engine.config import ConfigManager

WINDOW_WIDTH = 1000
WINDOW_HEIGHT = 700

CONFIG_PATH = Path(__file__).resolve().parent / "config.json"

def main ():

    config_manager = ConfigManager(CONFIG_PATH)
    config = config_manager.load()

    simulation = Simulation(width = WINDOW_WIDTH, height = WINDOW_HEIGHT, count = 0, wind = config.wind, speed= config.speed, min_radius =config.min_radius, max_radius= config.max_radius)
    density_manager = DensityManager(simulation=simulation,intensity= config.intensity, max_particles= config.max_particles)
    renderer = Renderer(width=WINDOW_WIDTH,height=WINDOW_HEIGHT, title= "Snowfall - Physics Engine", snow_color= config.snow_color, background_color= config.background_color)
    hud = HUD(visible=config.show_hud)
    controller = Controller(simulation, density_manager, hud)
    clock = pygame.time.Clock()

    if not config.enabled:
        simulation.pause()

    try:
        while controller.running:
            dt = clock.tick(config.target_fps) / 1000.0
            dt = min(dt,0.05)

            for event in pygame.event.get():
                controller.handle_event(event)
                if event.type == pygame.VIDEORESIZE:
                    width, height = renderer.screen.get_size()
                    if width > 0 and height > 0:
                        simulation.resize(width,height)
                        renderer.resize(width,height)
                        density_manager.apply()
            if not controller.running:
                break
            
            simulation.update(dt)
            renderer.render(simulation = simulation, density_manager = density_manager, hud = hud, clock = clock)

        config.intensity = density_manager.intensity
        config.wind = simulation.wind
        config.speed = simulation.speed
        config.show_hud = hud.visible
        config.enabled = not simulation.paused

        config_manager.save(config)
    finally:
        pygame.quit() 


if __name__ =="__main__":
    main()
          
