from engine.particle import Snowflake
def main ():
    width = 800
    height = 600
    flake = Snowflake.create(width, height)
    print("initial particle")
    print(flake)
    print("nsdmbf324543")
    flake.update(
        dt = 1.0,
        wind = 10.0,
        speed=1.0
    )
    flake.handle_boundaries(width,height)
    print("updated particle")
    print(flake)

    flake.y = height + 100

    flake.handle_boundaries(width,height)

    print("recycled particle")
    print(flake)

if __name__ =="__main__":
    main()
          
