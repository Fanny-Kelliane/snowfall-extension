import random
from dataclasses import dataclass

@dataclass

class Snowflake: 
    #my way of sorta representing the snow particles
    x : float
    y: float
    radius : float
    velocity : float
    opacity : float
    drift : float

    @classmethod
    def create(cls, width: int, height: int, min_radius: float = 1.0, max_radius: float = 4.0):
        if width <= 0 or height <= 0:
            raise ValueError("Invalid dimensions")

        if min_radius <= 0:
            raise ValueError("Minimum radius must be positive")

        if max_radius < min_radius:
            raise ValueError("Maxmum radius cannot be smaller than minimum raadius")
        return cls(
            x = random.uniform(0, width),
            y = random.uniform(0, height),
            radius = random.uniform(min_radius, max_radius),
            velocity = random.uniform(20,80),
            opacity = random.uniform(0.3,1.0),
            drift = random.uniform(-10,10)
        )
    
    def update(self, dt : float, wind: float =0.0, speed: float =1.0):
        horizontal_velocity = wind + self.drift
        self.x += horizontal_velocity*dt
        self.y += self.velocity * speed * dt

    def reset(self, width : int):
        self.x = random.uniform(0,width)
        self.y = -self.radius

    def handle_boundaries(self, width:int, height:int):
        if self.y > height + self.radius:
            self.reset(width)
        if self.x > width + self.radius:
            self.x = -self.radius
        elif self.x < -self.radius:
            self.x = width + self.radius
    
