import json 
import pytest
from engine.config import SnowfallConfig, ConfigManager

@pytest.fixture
def config_manager(tmp_path):
    return ConfigManager(tmp_path / "config.json")

def test_dafault_configuration():
    config = SnowfallConfig()
    assert config.version == 1
    assert config.enabled is True
    assert config.intensity == 250
    assert config.speed == 1.0
    assert config.wind == 10.0
    assert config.min_radius == 1.0
    assert config.max_radius == 4.0
    assert config.snow_color == (255, 255, 255)
    assert config.background_color == (9,9,35)
    assert config.target_fps == 60
    assert config.max_particles == 2000
    assert config.show_hud is True

def test_custom_configuration():
    config = SnowfallConfig(intensity= 500,  speed= 2.0, wind= -20.0, min_radius=2.0, max_radius= 6.0, show_hud= False)
    assert config.intensity == 500
    assert config.speed == 2.0
    assert config.wind == -20.0
    assert config.min_radius == 2.0
    assert config.max_radius == 6.0
    assert config.show_hud is False

@pytest.mark.parametrize(
    "field, value",
    [
    ("intensity", -1),
    ("intensity", 2001),
    ("intensity", 250.5),
    ("intensity", True),
    ("speed", 0.0),
    ("speed", 6.0),
    ("speed", "fast"),
    ("speed", float("nan")),
    ("speed", float("inf")),
    ("wind", -101.0),
    ("wind", 101.0),
    ("min_radius", 0.0),
    ("max_radius", 21.0),
    ("target_fps", 14),
    ("target_fps", 121),
    ("max_particles", 0),
    ("max_particles", 2001),
    ("version", 2)
    ]

)

def test_invalid_numerical_values(field, value):
    with pytest.raises(ValueError):
        SnowfallConfig(**{field: value})

def test_invalid_raius_range():
    with pytest.raises(ValueError):
        SnowfallConfig(min_radius=10.0, max_radius= 5.0)

def test_intensity_exceeds_particle_limit():
    with pytest.raises(ValueError):
        SnowfallConfig(intensity=800, max_particles=500)

@pytest.mark.parametrize("field, value", [("enabled", 1), ("enabled", "true"), ("show_hud", 0), ("show_hud", "false")])

def test_invalid_boolean_values(field, value):
    with pytest.raises(ValueError):
        SnowfallConfig(**{field: value})


@pytest.mark.parametrize("color", [(256,255,255), (-1, 255, 255), (255, 255), (255, 255, 255, 255), (255.5,255,255), (True, 255, 255), "white", None])

def test_invalid_colors(color):
    with pytest.raises(ValueError):
        SnowfallConfig(snow_color=color)

def test_color_normalization():
    config = SnowfallConfig(snow_color= [200, 220, 255], background_color= [10,20,30])

    assert config.snow_color == (200, 220, 255)
    assert config.background_color == (10,20,30)

def test_to_dictionary():
    config = SnowfallConfig()
    data = config.to_dict()

    assert isinstance(data, dict)
    assert data["intensity"] == 250
    assert data["speed"] == 1.0

def test_from_dictionary(): 
    config = SnowfallConfig.from_dict({"intensity": 400, "speed" : 2.0 , "wind": -10.0})

    assert config.intensity == 400
    assert config.speed == 2.0
    assert config.wind == -10.0

def test_dictionaary_rounf_trip():
    original = SnowfallConfig(intensity=450, speed=1.5, wind= -25.0, snow_color=(200, 220, 255))
    restored = SnowfallConfig.from_dict(original.to_dict())
    assert restored== original 

def test_unknown_configuration_field():
    with pytest.raises(ValueError):
        SnowfallConfig.from_dict({"unknown_setting": 100})

@pytest.mark.parametrize("data", [None, [], "configuration", 100])
def test_invalid_dictionary_input(data):
    with pytest.raises(ValueError):
        SnowfallConfig.from_dict(data)

def test_validation_after_mutation():
    config = SnowfallConfig()

    config.intensity = -500

    with pytest.raises(ValueError):
        config.to_dict()

def test_save_configuration(config_manager):
    config = SnowfallConfig(intensity= 600, speed= 2.0, wind= -30.0)
    config_manager.save(config)
    assert config_manager.path.exists()
    with config_manager.path.open("r", encoding="utf-8") as file:
        data = json.load(file)
    assert data["intensity"] == 600
    assert data["speed"] == 2.0
    assert data["wind"] == -30.0

def test_load_saved_configuration(config_manager):
    original = SnowfallConfig(intensity=750, speed= 2.5, wind = -40.0, show_hud= False, enabled= False)
    config_manager.save(original)
    restored = config_manager.load()
    assert restored == original

def test_overwrite_configuration(config_manager):
    config_manager.save(SnowfallConfig(intensity= 300))
    config_manager.save(SnowfallConfig(intensity=900))
    restored = config_manager.load()
    assert restored.intensity == 900

def test_create_nested_directory(tmp_path):
    path = (
        tmp_path
        / "settings"
        / "snowfall"
        / "config.json"            
            )

    manager = ConfigManager(path)
    manager.save(SnowfallConfig())
    assert path.exists()


@pytest.mark.parametrize("content",
    [
        "{broken json",
        '{"intensity": -500}',
        '{"unknown_setting": 100}',
        '["invalid", "configuration"]',
        '{"speed": "fast"}'
    ]
)

def test_corrupted_file_recovery(config_manager, content):
    config_manager.path.write_text(content, encoding="utf-8")
    restored = config_manager.load()
    backup_patth = config_manager.path.with_name("config.json.bak")
    assert restored == SnowfallConfig()

    assert backup_patth.exists()

    assert backup_patth.read_text(encoding="utf-8") == content

    assert config_manager.path.exists()
    assert config_manager.load() == SnowfallConfig()

def test_no_temporary_files_after_save(config_manager):
    config_manager.save(SnowfallConfig())

    temporary_files = list(config_manager.path.parent.glob("snowfall-*.tmp"))
    assert temporary_files == []

def test_invalid_save_preserves_existing_file(config_manager):
    original = SnowfallConfig(intensity=400)
    config_manager.save(original)
    invalid = SnowfallConfig()
    invalid.intensity = -100

    with pytest.raises(ValueError):
        config_manager.save(invalid)
    assert config_manager.load() == original

def test_failed_atomic_replace(config_manager, monkeypatch):
    original = SnowfallConfig(intensity = 400)
    config_manager.save(original)

    def failed_replace(source, destination):
        raise OSError("Simulated replacement failure")

    monkeypatch.setattr("engine.config.os.replace", failed_replace)

    with pytest.raises(OSError):
        config_manager.save(SnowfallConfig(intensity=900))
    assert config_manager.load() == original

    temporary_files = list(config_manager.path.parent.glob(".snowfall-*.tmp"))

    assert temporary_files == []

def test_reset_configuration(config_manager):
    config_manager.save(SnowfallConfig(intensity=1000, speed= 3.0,  wind = 50.0, enabled = False))
    restored = config_manager.reset()
    assert restored == SnowfallConfig()
    assert config_manager.load() == SnowfallConfig()

def test_missing_file_creates_defaults(config_manager):
    assert not config_manager.path.exists()
    config = config_manager.path.exists()
    assert config ==  SnowfallConfig()
    assert config_manager.path.exists()
