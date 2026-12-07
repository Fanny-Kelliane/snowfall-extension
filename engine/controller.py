import pygame
from .simulation import Simulation
from .density import DensityManager
from .hud import HUD

class Controller:
    PARTICLE_STEP = 50
    WIND_STEP = 10.0
    SPEED_STEP = 0.25

    MIN_WIND = -100.0
    MAX_WIND = 100.0

    MIN_SPEED = 0.25
    MAX_SPEED = 5.0

    def __init__(self,simulation: Simulation, density_manager: DensityManager, hud : HUD):
        self.simulation = simulation
        self.density_manager = density_manager
        self.hud = hud
        self.running = True

    @staticmethod
    def clamp(value, minimum, maximum):
        return max(minimum, min(maximum,value))

    def adjust_intensity(self, amount: int):
        self.density_manager.adjust_intensity(amount)

    def adjust_wind(self,amount: float):
        self.simulation.wind = self.clamp(self.simulation.wind + amount, self.MIN_WIND, self.MAX_WIND)


    def adjust_speed(self, amount : float):
        self.simulation.speed = self.clamp(self.simulation.speed + amount, self.MIN_SPEED, self.MAX_SPEED)

    def handle_keydown(self, key: int):
        if key == pygame.K_SPACE:
            self.simulation.toggle_pause()
        elif key == pygame.K_UP:
            self.adjust_intensity(self.PARTICLE_STEP)
        elif key == pygame.K_DOWN:
            self.adjust_intensity(-self.PARTICLE_STEP)
        elif key == pygame.K_RIGHT:
            self.adjust_wind(self.WIND_STEP)
        elif key == pygame.K_LEFT:
            self.adjust_wind(-self.WIND_STEP)
        elif key in (pygame.K_PLUS,pygame.K_EQUALS,pygame.K_KP_PLUS):
            self.adjust_speed(self.SPEED_STEP)
        elif key in (pygame.K_MINUS,pygame.K_KP_MINUS):
            self.adjust_speed(-self.SPEED_STEP)
        elif key == pygame.K_r:
            self.simulation.reset()
        elif key == pygame.K_0:
            self.simulation.wind = 0.0
        elif key == pygame.K_ESCAPE:
            self.running = False
        elif key == pygame.K_h:
            self.hud.toggle()

    def handle_event(self, event: pygame.event.Event):
        if event.type == pygame.QUIT:
            self.running = False
        elif event.type == pygame.KEYDOWN:
            self.handle_keydown(event.key)

