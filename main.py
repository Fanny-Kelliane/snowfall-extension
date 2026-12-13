import pygame
from engine.simulation import Simulation
from engine.renderer import Renderer
from engine.controller import Controller
from engine.density import DensityManager
from engine.hud import HUD

WINDOW_WIDTH = 1000
WINDOW_HEIGHT = 700
PARTICLE_COUNT = 250
TARGET_FPS = 60

def main ():

    simulation = Simulation(width = WINDOW_WIDTH, height = WINDOW_HEIGHT, count = PARTICLE_COUNT, wind = 10.0, speed=1.0)
    density_manager = DensityManager(simulation=simulation,intensity= PARTICLE_COUNT)
    renderer = Renderer(width=WINDOW_WIDTH,height=WINDOW_HEIGHT, title= "Snowfall - Physics Engine", snow_color= (255,100,150), background_color= (0,0,0))
    hud = HUD()
    controller = Controller(simulation, density_manager, hud)
    clock = pygame.time.Clock()

    try:
        while controller.running:
            dt = clock.tick(TARGET_FPS) / 1000.0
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
    finally:
        pygame.quit() 


if __name__ =="__main__":
    main()
          
