from engine.simulation import Simulation
from pprint import pprint

def main ():

    simulation = Simulation(width = 800, height = 600, count = 100, wind = 10.0, speed=1.0)
    print("Initial simulation")
    pprint(simulation.get_statistics())

    fps = 60
    duration = 5
    dt = 1 / fps

    for frame in range(fps * duration):
        simulation.update(dt)
        if (frame + 1) % fps ==0:
            print("\n simulation update")
            pprint(simulation.get_statistics())

    simulation.set_particle_count(200)
    print("\n increased intensity")
    pprint(simulation.get_statistics())

    simulation.pause()
    simulation.update(1)
    print("\n paused")
    pprint(simulation.get_statistics())

    simulation.resume()
    simulation.update(1)
    print("\nresumed")
    pprint(simulation.get_statistics())

    simulation.resize(1920,1080)
    print("\nresized")
    pprint(simulation.get_statistics())

    simulation.reset()
    print("\nreset")
    pprint(simulation.get_statistics())


if __name__ =="__main__":
    main()
          
