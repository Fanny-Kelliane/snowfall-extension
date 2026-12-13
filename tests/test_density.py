import pytest

from engine.simulation import Simulation
from engine.density import DensityManager

@pytest.fixture
def density_manager():
    simulation = Simulation(width= 1000, height = 700, count= 0)
    return DensityManager(simulation=simulation, intensity=250, max_particles=2000)

def test_initialization(density_manager):
    assert density_manager.intensity == 250
    assert density_manager.max_particles == 2000
    assert density_manager.reference_area == 700000
    assert len(density_manager.simulation.particles) == 250

def test_density_calculation(density_manager):
    expected_density = 250/700000
    assert density_manager.density == pytest.approx(expected_density)

@pytest.mark.parametrize("width, height, expected", [(1000, 700, 250), (500, 350, 62), (2000, 1400, 1000), (2000, 700, 500), (1000, 1400, 500)])

def test_adaptive_density(density_manager, width, height,expected):
    assert density_manager.calculate_count(width, height)== expected

def test_density_after_resize(density_manager):
    simulation = density_manager.simulation
    simulation.resize(2000,1400)
    density_manager.apply()
    assert len(simulation.particles) == 1000

def test_density_after_shrinking(density_manager):
    simulation = density_manager.simulation
    simulation.resize(500, 350)
    density_manager.apply()
    assert len(simulation.particles) == 62

def test_maximum_particle_limit(density_manager):
    count = density_manager.calculate_count(7680,4320)
    assert count == 2000

def test_custom_particle_particle_limit():
    simulation = Simulation(1000, 700)
    manager = DensityManager(simulation=simulation, intensity= 800, max_particles=500)
    assert manager.intensity == 500
    assert len(simulation.particles) == 500

def test_custom_limit_on_large_viewport():
    simulation = Simulation(3840, 2160)
    manager = DensityManager(simulation=simulation, intensity=250, max_particles= 600)
    assert len(simulation.particles) == 600

def test_instance_limits_are_independent():
    first = DensityManager(Simulation(1000,700), intensity=800, max_particles= 500)
    second = DensityManager(Simulation(1000,700), intensity=800, max_particles=1000)
    assert first.intensity == 500
    assert second.intensity == 800

    assert first.clamp(1500) == 500
    assert second.clamp(1500) == 1000

@pytest.mark.parametrize("requested, expected", [(-100,0), (0,0), (250,250), (2000,2000), (5000, 2000)])

def test_clamping(density_manager, requested, expected):
    assert density_manager.clamp(requested) == expected

def test_set_intensity(density_manager):
    density_manager.set_intensity(500)
    assert density_manager.intensity == 500
    assert len(density_manager.simulation.particles) == 500

def test_increase_intensity(density_manager):
    density_manager.adjust_intensity(100)
    assert density_manager.intensity == 350
    assert len(density_manager.simulation.particles) == 350

def test_decrease_intensity(density_manager):
    density_manager.adjust_intensity(-100)
    assert density_manager.intensity == 150
    assert len(density_manager.simulation.particles) == 150

def test_zero_intensity(density_manager):
    density_manager.set_intensity(0)
    assert density_manager.intensity == 0
    assert len(density_manager.simulation.particles) ==0

def test_intensity_upper_bound(density_manager):
    density_manager.adjust_intensity(10000)
    assert density_manager.intensity == 2000
    assert len(density_manager.simulation.particles) == 2000

def test_intensity_lower_bound(density_manager):
    density_manager.adjust_intensity(-10000)
    assert density_manager.intensity == 0
    assert len(density_manager.simulation.particles) == 0

@pytest.mark.parametrize("width, height", [(0,700), (-100,700), (1000,0), (1000, -100)])
def test_invalid_dimensions(density_manager, width, height):
    with pytest.raises(ValueError):
        density_manager.calculate_count(width,height)

@pytest.mark.parametrize("maximum", [-100, 0, 2001])
def test_invalid_particle_limit(maximum):
    simulation = Simulation(1000,700)
    with pytest.raises(ValueError):
        DensityManager(simulation=simulation, max_particles=maximum)
