# here, i translate the simulation state into visible graphical elements

import pygame
from .simulation import Simulation
from .hud import HUD
from .density import DensityManager

class Renderer:
    def __init__(self, width:int, height:int, title: str = "Snowfall", snow_color: tuple = (255,255,255), background_color: tuple = (9,9,35)):
        pygame.init()
        self.screen = pygame.display.set_mode((width,height),pygame.RESIZABLE)
        pygame.display.set_caption(title)

        self.width = width
        self.height = height

        self.background_color = background_color
        self.snow_color = snow_color

        self.particle_surface = pygame.Surface((width,height),pygame.SRCALPHA) 

    def clear(self):
        self.screen.fill(self.background_color)
        self.particle_surface.fill((0,0,0,0))

    def draw_particles(self, simulation: Simulation):
        for particle in simulation.particles:
            alpha = max (0, min(255,int(particle.opacity * 255)))

            color = (*self.snow_color,alpha)

            position = (int(particle.x),int(particle.y))

            radius = max (1, int(particle.radius))

            pygame.draw.circle(self.particle_surface,color,position,radius)

            self.screen.blit(self.particle_surface,(0,0))

    def present(self):
        pygame.display.flip()

    def render(self, simulation: Simulation, density_manager : DensityManager, hud : HUD, clock: pygame.time.Clock):
        self.clear()
        self.draw_particles(simulation)

        hud.draw(screen=self.screen, simulation=simulation,density_manager=density_manager,clock=clock)
        self.present()

    def resize(self, width: int, height: int):
        if width <= 0 or height <= 0:
            return
        self.width = width
        self.height = height
        self.screen = pygame.display.get_surface()
        self.particle_surface = pygame.Surface((width,height),pygame.SRCALPHA)