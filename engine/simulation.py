from .particle import Snowflake

class Simulation:
    def __init__(self, width:int, height: int, count: int = 100, wind : float =0.0, speed: float =1.0, min_radius: float = 1.0, max_radius: float = 4.0):
        # here, I'm sorta validating the environmental parameters
        if width <= 0 or height <= 0:
            raise ValueError("Invalid dimensions")
        if count <0:
            raise ValueError("Invalid particle count")
        if speed < 0:
            raise ValueError("Invalid speed")
        if min_radius <= 0 or max_radius < min_radius:
            raise ValueError ("Invalidn radius radius range")

        self.width = width
        self.height = height
        self.wind = wind
        self.speed = speed

        self.min_radius = min_radius
        self.max_radius = max_radius

        self.paused = False
        self.elapsed_time = 0.0

        self.particles : list[Snowflake] = []
        self.set_particle_count(count)

    def set_particle_count(self,count :int):
        if count < 0:
            raise ValueError("Invalid particle count")
        current_count = len(self.particles)
        if count > current_count:
            difference = count - current_count
            for _ in range(difference):
                particle = Snowflake.create(width=self.width, height=self.height, min_radius=self.min_radius, max_radius= self.max_radius)
                self.particles.append(particle)

        elif count < current_count:
            del self.particles[count:]

    def update(self, dt: float):
        if dt <0:
            raise ValueError("Invalid delta time")
        if self.paused:
            return
        self.elapsed_time += dt

        for particle in self.particles:
            particle.update(dt=dt, wind = self.wind, speed = self.speed)
            particle.handle_boundaries(self.width, self.height)

    def pause(self):
        self.paused = True

    def resume(self):
        self.paused = False

    def toggle_pause(self):
        self.paused = not self.paused

    def resize (self, width :int, height: int):
        if width <= 0 or height <=0:
            raise ValueError("Invalid dimensions")
        scale_x = width / self.width
        scale_y = height / self.height

        for particle in self.particles:
            particle.x *= scale_x
            particle.y *= scale_y

        self.width = width
        self.height = height

    def reset(self):
        count = len(self.particles)
        self.particles.clear()
        self.elapsed_time = 0.0
        self.paused = False
        self.set_particle_count(count)

    def get_statistics(self):
        return {
            "particle_count": len(self.particles),
            "elapsed_time": round(self.elapsed_time, 2),
            "width": self.width,
            "height": self.height,
            "wind": self.wind,
            "speed": self.speed,
            "paused": self.paused

        }

