from .simulation import Simulation

class DensityManager:
    REFERENCE_WIDTH = 1000
    REFERENCE_HEIGHT = 700

    MIN_PARTICLES = 0
    MAX_PARTICLES = 2000

    def __init__(self, simulation: Simulation, intensity: int = 250, max_particles: int = 2000):

        if not 1 <= max_particles <= self.MAX_PARTICLES:
             raise ValueError("Invalid maximum particle count")
         
        self.simulation = simulation
        self.max_particles = max_particles
        self.intensity = self.clamp(intensity)

        self.reference_area = (self.REFERENCE_WIDTH * self.REFERENCE_HEIGHT)
        self.apply()

    def clamp(self, count: int):
        return max(self.MIN_PARTICLES, min(self.max_particles,count))

    def calculate_count(self, width: int, height: int):
        if width <= 0 or height <= 0:
            raise ValueError("Invalid dimensions")
        area = width * height
        count = round(self.density *  area)
        return self.clamp(count)

    def apply(self):
        count = self.calculate_count(self.simulation.width, self.simulation.height)
        self.simulation.set_particle_count(count)

    def set_intensity(self, intensity:int):
        self.intensity = self.clamp(intensity)
        self.apply()

    def adjust_intensity(self, amount : int):
        self.set_intensity(self.intensity + amount)

    @property
    def density(self):
        return self.intensity / self.reference_area
