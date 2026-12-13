import pygame
from .simulation import Simulation
from .density import DensityManager

class HUD:
    PANEL_WIDTH = 310
    PADDING = 14
    LINE_HEIGHT = 23

    BACKGROUND_COLOR = (15,23,42,225)
    BORDER_COLOR = (71,85,105)

    TEXT_COLOR = (226, 232, 240)
    LABEL_COLOR = (148,163, 184)

    SUCCESS_COLOR = (74,222,128)
    WARNING_COLOR = (250, 204,21)

    def __init__(self, visible: bool = True):
        self.visible = visible
        self.title_font = pygame.font.SysFont("monospace", 18, bold = True)
        self.body_font = pygame.font.SysFont("monospace", 14)
        self.small_font = pygame.font.SysFont("monospace", 12)

    def toggle(self):
        self.visible = not self.visible

    def get_metrics(self, simulation: Simulation, density_manager: DensityManager, clock: pygame.time.Clock):
        fps = clock.get_fps()
        frame_time = 1000 / fps  if fps > 0 else 0.0

        return [
            ("FPS", f"{fps:.1f}"),
            ("Frame time", f"{frame_time:.2f} ms"),
            ("Particles", str(len(simulation.particles))),
            ("Intensity", str(density_manager.intensity)),
            ("wind", f"{simulation.wind:.1f} px/s"),
            ("Speed", f"{simulation.speed:.2f}x"),
            ("Viewport", f"{simulation.width} x {simulation.height}"),
            ("Runtime", f"{simulation.elapsed_time:.1f}s")

        ]
    def draw(self, screen: pygame.Surface, simulation: Simulation, density_manager: DensityManager, clock: pygame.time.Clock):#
        if not self.visible:
            return

        metrics = self.get_metrics(simulation, density_manager,clock)
        panel_height = (95 + len(metrics) * self.LINE_HEIGHT)

        panel = pygame.Surface((self.PANEL_WIDTH, panel_height), pygame.SRCALPHA)

        pygame.draw.rect(panel, self.BACKGROUND_COLOR,panel.get_rect(), border_radius=10)
        pygame.draw.rect(panel, self.BORDER_COLOR, panel.get_rect(), width=1, border_radius= 10)

        title = self.title_font.render("Snow fall engine", True, self.TEXT_COLOR)

        panel.blit(title,(self.PADDING, 12))

        subtitle = self.small_font.render("REAL-TIME DIAGNOSIS", True, self.LABEL_COLOR)

        panel.blit(subtitle, (self.PADDING,35))

        pygame.draw.line(panel, self.BORDER_COLOR, (self.PADDING, 55), (self.PANEL_WIDTH - self.PADDING, 55))

        y = 65

        for label, value in metrics:
            label_surface = self.body_font.render(label, True, self.LABEL_COLOR)
            value_surface = self.body_font.render(value, True, self.TEXT_COLOR)

            panel.blit(label_surface, (self.PADDING, y))

            value_x = (self.PANEL_WIDTH - self.PADDING - value_surface.get_width())

            panel.blit(value_surface, (value_x,y))

            y += self.LINE_HEIGHT

        if simulation.paused:
            status = "PAUSED"
            status_color = self.WARNING_COLOR

        else:
            status = "RUNNING"
            status_color = self.SUCCESS_COLOR

        pygame.draw.circle(panel,  status_color, (self.PADDING + 4, y+9), 4)

        status_surface = self.body_font.render(status, True, status_color)

        panel.blit(status_surface, (self.PADDING + 16, y))
        screen.blit(panel, (12,12))

     