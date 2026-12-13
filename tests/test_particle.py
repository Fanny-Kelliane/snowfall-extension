import pytest
from engine.particle import Snowflake

@pytest.fixture
def particle():
    return Snowflake(x= 100.0, y= 100.0, radius= 3.0, velocity= 50.0, opacity= 0.8, drift= 5.0)

def test_particle_creation():
    particle = Snowflake.create(1000,700)

    assert 0 <= particle.x <= 1000
    assert 0 <= particle.y <= 700
    assert 1 <= particle.radius <= 4
    assert 20 <= particle.velocity <= 80
    assert 0.3 <= particle.opacity <= 1.0
    assert -10 <= particle.drift <= 10

def test_custom_radius_range():
    for _ in range(1000):
        particle = Snowflake.create(width=1000, height=700, min_radius= 5, max_radius= 10)
        assert 5 <= particle.radius <= 10

@pytest.mark.parametrize("width, height", [(0,700), (-100, 700),(1000,0), (1000, -100)])

def test_invalid_dimensions(width, height):
    with pytest.raises(ValueError):
        Snowflake.create(width, height)

@pytest.mark.parametrize("minimum, maximum",[(0,4), (-1,4), (10,5)])

def test_invalid_radius_range(minimum, maximum):
    with pytest.raises(ValueError):
        Snowflake.create(1000,700,min_radius=minimum,max_radius=maximum)

def test_vertical_movement(particle):
    particle.update(dt=0.5)
    assert particle.y == pytest.approx(125.0)

def test_horizontal_drift(particle):
    particle.update(dt=0.5)
    assert particle.x == pytest.approx(102.5)

def test_wind_effect(particle):
    particle.update(dt=0.5, wind = 20.0)
    assert particle.x == pytest.approx(112.5)

def test_speed_multiplier(particle):
    particle.update(dt=0.5, speed= 2.0)
    assert particle.y == pytest.approx(150.0)

def test_zero_delta_time(particle):
    particle.update(dt= 0.0)

    assert particle.x == 100.0
    assert particle.y == 100.0

def test_bottom_boundary(particle):
    particle.y = 710
    particle.handle_boundaries(1000,700)

    assert particle.y == -particle.radius
    assert 0 <= particle.x <= 1000

def test_right_boundary(particle):
    particle.x = 1010
    particle.handle_boundaries(1000,700)
    assert particle.x == -particle.radius

def test_left_boundary(particle):
    particle.x = -10
    particle.handle_boundaries(1000,700)
    assert particle.x == 1000 + particle.radius

def test_particle_reset(particle):
    particle.reset(width = 1000)

    assert 0 <= particle.x <= 1000
    assert particle.y == -particle.radius

    assert particle.radius == 3.0
    assert particle.velocity == 50.0
    assert particle.opacity == 0.8
    assert particle.drift == 5.0