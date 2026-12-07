import json
import math
import os
import tempfile

from dataclasses import dataclass, asdict, fields
from pathlib import Path
from typing import Dict, Any, Tuple

@dataclass
class SnowfallConfig:
    version: int = 1

    enabled: bool = True
    intensity: int = 250
    speed : float = 1.0
    wind : float = 10.0

    min_radius : float = 1.0
    max_radius : float = 4.0

    snow_color: Tuple[int, int, int] = (255, 255, 255)
    background_color : Tuple[int, int, int] = (9,9,35)

    target_fps: int = 60
    max_particles: int = 2000

    show_hud: bool = True

    @staticmethod
    def validate_number(name, value, minimum, maximum):
        if type(value) not in (int, float):
            raise ValueError (f"{name} must be a number")
        if not math.isfinite(value):
            raise ValueError(f"{name} must be finite")
        if not minimum <= value <= maximum:
            raise ValueError (f"{name} must be between {minimum} and {maximum}")

    @staticmethod
    def validate_integer(name,value, minimum, maximum):
        if type(value) is not int:
            raise ValueError (f"{name} must be an integer")
        if not minimum <= value <= maximum:
            raise ValueError (f"{name} must be between {minimum} and {maximum}")

    @staticmethod
    def validate_color(name, color):
        if not isinstance(color,(tuple,list)):
            raise ValueError (f"{name} must be a tuple or list")
        if len(color) != 3:
            raise ValueError (f"{name} must contain three channels")

        for channel in color:
            if type(channel) is not int or not 0 <= channel <= 255:
                raise ValueError(f"{name} channels must contain integers bewteen 0 and 255")

    def validate(self):
        self.validate_integer("version", self.version,1,1)

        self.validate_integer("intensity", self.intensity, 0, 2000)
        self.validate_number("speed", self.speed, 0.25, 5.0)
        self.validate_number("wind", self.wind, -100.0, 100.0)

        self.validate_number("min_radius", self.min_radius,0.5, 20.0)
        self.validate_number("max_radius", self.max_radius, 0.5, 20.0)

        if self.min_radius > self.max_radius:
            raise ValueError("min_radius cannot exceed max_radius")

        self.validate_color("snow_color", self.snow_color)
        self.validate_color("background_color", self.background_color)

        self.validate_integer("target_fps", self.target_fps, 15, 120)
        self.validate_integer("max_particles", self.max_particles, 1, 2000)

        if self.intensity > self.max_particles:
            raise ValueError ("intensity cannot exceed max_particles")

        if type(self.enabled) is not bool:
            raise ValueError ("enables must be a boolean")
        if type(self.show_hud) is not bool:
            raise ValueError ("show_hud must be a boolean")

    def __post_init__(self):
        self.validate()

        self.snow_color = tuple(self.snow_color)
        self.background_color = tuple(self.background_color)

    def to_dict(self):
        self.validate()

        return asdict(self)

    @classmethod
    def from_dict(cls, data):
        if not isinstance(data, dict):
            raise ValueError ("Configuration m ust be a dictionary")
        allowed_fields = {field.name for field in fields(cls)}
        unknown_fields = set(data) - allowed_fields
        if unknown_fields:
            raise ValueError (f"Unknown configuration fields: {unknown_fields}")

        return cls(**data)

class ConfigManager:
    def __init__(self, path = "config.json"):
        self.path = Path(path)

    def load(self):
        try:
            with self.path.open("r", encoding="utf-8") as file:
                data = json.load(file)
                return SnowfallConfig.from_dict(data)
            
        except FileNotFoundError:
            config = SnowfallConfig()
            self.save(config)
            return config

        except (ValueError, TypeError, OverflowError) as error:
            print(f"Invalid configuration :{error}")
            print("Restoring default configuration.")

            backup_path = self.path.with_name(self.path.name + ".bak")

            self.path.replace(backup_path)

            config= SnowfallConfig()
            self.save(config)

            return config

    def save(self, config):
        data = config.to_dict()
        self.path.parent.mkdir(parents=True, exist_ok= True)
        temporary_path = None

        try:
            with tempfile.NamedTemporaryFile(mode="w", encoding= "utf-8", dir= self.path.parent, prefix= ".snowfall-", suffix=".tmp", delete= False) as file:
                temporary_path= Path(file.name)
                json.dump(
                    data,
                    file,
                    indent=4,
                    allow_nan=False
                )

                file.flush()
                os.fsync(file.fileno())

            os.replace(temporary_path, self.path)

        finally:
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)

    def reset(self):

        config = SnowfallConfig()

        self.save(config)

        return config


        

        
 
