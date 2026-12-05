import pygame
from engine.simulation import Simulation
from engine.renderer import Renderer
from pprint import pprint

WINDOW_WIDTH = 1000
WINDOW_HEIGHT = 700
PARTICLE_COUNT = 250
TARGET_FPS = 60

def main ():

    simulation = Simulation(width = WINDOW_WIDTH, height = WINDOW_HEIGHT, count = PARTICLE_COUNT, wind = 10.0, speed=1.0)
    renderer = Renderer(width=WINDOW_HEIGHT,height=WINDOW_HEIGHT, title= "Snowfall - Physics Engine")
    clock = pygame.time.Clock()
    running = True

    try:
        while running:
            dt = clock.tick(TARGET_FPS) / 1000.0
            dt = min(dt,0.05)

            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    running = False
            if not running:
                break
            
            simulation.update(dt)
            renderer.render(simulation)
    finally:
        pygame.quit()


if __name__ =="__main__":
    main()
          
