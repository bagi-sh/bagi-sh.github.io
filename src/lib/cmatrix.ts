export interface MatrixOptions {
  fontSize?: number;
  speed?: number;
  density?: number;
  color?: string;
  characters?: string;
  trailLength?: number;
}

interface DropTrail {
  y: number;
  chars: string[];
}

export class CMatrixBackground {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animationFrameId: number | null = null;
  private fontSize: number;
  private speed: number;
  private density: number;
  private color: string;
  private characters: string;
  private trailLength: number;
  private columns: number = 0;
  private drops: DropTrail[] = [];
  private frameCounter: number = 0;

  constructor(canvas: HTMLCanvasElement, options: MatrixOptions = {}) {
    this.canvas = canvas;
    const context = this.canvas.getContext("2d");
    if (!context) {
      throw new Error("Erro ao obter contexto 2D");
    }
    this.ctx = context;
    this.fontSize = options.fontSize ?? 12;
    this.speed = options.speed ?? 3;
    this.density = options.density ?? 0.5;
    this.color = options.color ?? "#4d9eff";
    this.trailLength = options.trailLength ?? 14;
    this.characters =
      options.characters ??
      "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz{}[]<>/*=+:;";

    this.init();
    window.addEventListener("resize", this.handleResize);
  }

  private randomChar(): string {
    return this.characters.charAt(
      Math.floor(Math.random() * this.characters.length),
    );
  }

  private init = (): void => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.columns = Math.floor(
      (this.canvas.width / this.fontSize) * this.density,
    );
    this.drops = Array.from({ length: this.columns }, () => ({
      y: Math.floor(Math.random() * -100),
      chars: Array.from({ length: this.trailLength }, () => this.randomChar()),
    }));
  };

  private handleResize = (): void => {
    this.init();
  };

  private draw = (): void => {
    this.frameCounter++;
    if (this.frameCounter % this.speed !== 0) {
      this.animationFrameId = requestAnimationFrame(this.draw);
      return;
    }

    // Limpa totalmente o frame anterior: zero rastro cinza residual
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.font = `${this.fontSize}px monospace`;
    this.ctx.fillStyle = this.color;

    const maxRows = Math.ceil(this.canvas.height / this.fontSize);

    for (let i = 0; i < this.drops.length; i++) {
      const drop = this.drops[i];
      const x = (i * this.fontSize) / this.density;

      // Avança a gota e coloca um novo caractere na ponta
      drop.chars.pop();
      drop.chars.unshift(this.randomChar());

      for (let t = 0; t < this.trailLength; t++) {
        const row = drop.y - t;
        if (row < 0 || row > maxRows) continue;

        const alpha = 1 - t / this.trailLength;
        this.ctx.globalAlpha = alpha;
        this.ctx.fillText(drop.chars[t], x, row * this.fontSize);
      }

      if (
        (drop.y - this.trailLength) * this.fontSize > this.canvas.height &&
        Math.random() > 0.975
      ) {
        drop.y = 0;
      } else {
        drop.y++;
      }
    }

    this.ctx.globalAlpha = 1;
    this.animationFrameId = requestAnimationFrame(this.draw);
  };

  public start(): void {
    if (!this.animationFrameId) {
      this.draw();
    }
  }

  public stop(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public destroy(): void {
    this.stop();
    window.removeEventListener("resize", this.handleResize);
  }
}
