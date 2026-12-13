import pytest
from engine.simulation import Simulation

@pytest.fixture
def simulation():
    return Simulation (width= 1000, height= 700, count= 250, wind= 10.0, speed= 1.0)

def test_initialization(simulation):
    assert simulation.width == 1000
    assert simulation.height == 700
    assert len(simulation.particles) == 250
    assert simulation.wind == 10.0
    assert simulation.speed == 1.0
    assert simulation.paused is False
    assert simulation.elapsed_time == 0.0

def test_empty_simulation():
    simulation = Simulation(width=1000, height=700, count = 0)
    assert len(simulation.particles) == 0

def test_increase_particle_count(simulation):
    simulation.set_particle_count(500)
    assert len(simulation.particles) == 500

def test_decrease_particle_count(simulation):
    simulation.set_particle_count(100)
    assert len(simulation.particles) == 100

def test_remove_all_particles(simulation):
    simulation.set_particle_count(0)
    assert len(simulation.particles) == 0

def test_preserve_existing_particles(simulation):
    original_particles = simulation.particles.copy()
    simulation.set_particle_count(500)

    assert all(
        current is original
        for current, original in zip (simulation.particles, original_particles)
    )

def test_negative_particle_count(simulation):
    with pytest.raises(ValueError):
        simulation.set_particle_count(-100)

def test_simulation_update(simulation):
    particle= simulation.particles[0]
    particle.x = 100.0
    particle.y = 100.0
    particle.velocity = 50.0
    particle.drift = 5.0

    simulation.update(dt=0.5)

    assert particle.x == pytest.approx(107.5)
    assert particle.y == pytest.approx(125.0)

def test_elapsed_time(simulation):
    simulation.update(dt=0.5)
    simulation.update(dt=0.25)

    assert simulation.elapsed_time == pytest.approx(0.75)

def test_negative_delta_time(simulation):
    with pytest.raises(ValueError):
        simulation.update(dt=-1.0)

def test_pause(simulation):
    simulation.pause()
    assert simulation.paused is True

def test_resume(simulation):
    simulation.pause()
    simulation.resume()

    assert simulation.paused is False

def test_toggle_pause(simulation):
    simulation.toggle_pause()
    assert simulation.paused is True
    simulation.toggle_pause()
    assert simulation.paused is False

def test_paused_simulation_does_not_update(simulation):
    original_positions = [
        (particle.x, particle.y)
        for particle in simulation.particles
          ]
    simulation.pause()
    simulation.update(dt=1.0)

    current_positions = [
        (particle.x, particle.y)
        for particle in simulation.particles
    ]

    assert current_positions == original_positions
    assert simulation.elapsed_time == 0.0

def test_resize_dimensions(simulation):
    simulation.resize(1920, 1080)
    assert simulation.width == 1920
    assert simulation.height ==1080

def test_resize_particle_positions(simulation):
    particle = simulation.particles[0]

    particle.x = 250.0
    particle.y =175.0

    simulation.resize(2000,1400)

    assert particle.x == pytest.approx(500.0)
    assert particle.y == pytest.approx(350.0)

def test_resize_preserves_particle_count(simulation):
    simulation.resize(1920,1080)
    assert len(simulation.particles) == 250

@pytest.mark.parametrize("width, height", [(0,700), (-100, 700), (1000,0),(1000, -100)])

def test_invalid_resize(simulation, width, height):
    with pytest.raises(ValueError):
        simulation.resize(width,height)

def test_reset(simulation):
    simulation.update(dt=2.0)
    simulation.pause()

    simulation.reset()

    assert simulation.elapsed_time ==0.0
    assert simulation.paused is False
    assert len(simulation.particles) == 250

def test_reset_recreates_particles(simulation):
    original_particles = simulation.particles.copy()
    simulation.reset()

    assert all (
        current is not original
        for current, original in zip (
            simulation.particles, original_particles
        )
    
    )

def test_custom_particle_radius():
    simulation = Simulation(width=1000, height=700, count=250, min_radius=5.0, max_radius=10.0)
    assert all (
        5.0 <= particle.radius <= 10.0
        for particle in simulation.particles
    )

def test_radius_preserved_after_population_increase():
    simulation = Simulation(width = 1000, height = 700, count = 100, min_radius= 5.0, max_radius=10.0)
    simulation.set_particle_count(500)

    assert len(simulation.particles) == 500
    assert all(
        5.0 <= particle.radius <= 10.0
        for particle in simulation.particles
    )

def test_radius_preserved_after_reset():
    simulation = Simulation(width=1000, height= 700, count= 250, min_radius= 5.0, max_radius=10.0)
    simulation.reset()
    assert all(
        5.0 <= particle.radius <= 10.0
        for particle in simulation.particles
    )

def test_simulation_statisitics(simulation):
    simulation.update(dt=0.5)
    statistics = simulation.get_statistics()

    assert statistics["particle_count"] == 250
    assert statistics["width"] == 1000
    assert statistics["height"] == 700
    assert statistics["wind"] == 10.0
    assert statistics["speed"] == 1.0
    assert statistics["paused"] is False
    assert statistics["elapsed_time"] ==0.5

