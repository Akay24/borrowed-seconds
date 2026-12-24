import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';

interface FallingBlock { x: number; y: number; w: number; h: number; speed: number; }

export class GameScene extends Phaser.Scene {
  private state: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private score = 0; private timeLeft = 45; private shield = false; private shieldTimer = 0;
  private playerX = 0.5; private spawnTimer = 0; private blocks: FallingBlock[] = [];
  private leftDown = false; private rightDown = false;
  constructor() { super(SCENES.GAME); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.state = 'PLAYING'; this.score = 0; this.timeLeft = 45; this.shield = false; this.shieldTimer = 0;
    this.playerX = 0.5; this.spawnTimer = 0.5; this.blocks = [];
    this.gfx = this.add.graphics();
    const res = getTextResolution();
    this.scoreText = this.add.text(20, 18, '0', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '30px', fontStyle: 'bold', color: PALETTE.textPrimary }).setResolution(res).setDepth(5);
    this.timeText = this.add.text(this.scale.width / 2, 22, '45.0s', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '20px', fontStyle: 'bold', color: PALETTE.accentCss }).setOrigin(0.5, 0).setResolution(res).setDepth(5);
    this.add.text(this.scale.width / 2, this.scale.height - 26, 'A/D OR DRAG TO DODGE · SPACE = SHIELD (-5s)', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '11px', color: PALETTE.textMuted }).setOrigin(0.5).setResolution(res).setDepth(5);
    const pBtn = this.add.text(this.scale.width - 22, 22, '⏸', { fontSize: '22px', color: '#f8fafc' }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(5);
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pauseGame(); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING' && p.isDown) this.playerX = Phaser.Math.Clamp(p.x / this.scale.width, 0.08, 0.92); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING' && p.y > this.scale.height * 0.72) this.buyShield(); });
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.leftDown = true;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.rightDown = true;
      else if (e.code === 'Space') { e.preventDefault(); this.buyShield(); }
      else if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame();
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.leftDown = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.rightDown = false;
    };
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp);
    this.events.once('shutdown', () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); });
    platformAdapter.reportGameStart(); this.expose();
  }
  private buyShield(): void {
    if (this.state !== 'PLAYING' || this.shield || this.timeLeft <= 5.5) return;
    audioManager.unlock(); audioManager.playClick();
    this.timeLeft = Math.max(0.5, this.timeLeft - 5);
    this.shield = true; this.shieldTimer = 2.6;
  }
  public pauseGame(): void { if (this.state !== 'PLAYING') return; this.state = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE); this.expose(); }
  public resumeFromPause(): void { if (this.state !== 'PAUSED') return; this.state = 'PLAYING'; this.scene.resume(); this.expose(); }
  private endRun(label: string): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER'; audioManager.playCrash();
    const isNewBest = saveManager.recordRun(this.score, this.score, 0);
    platformAdapter.reportScore(this.score); this.expose();
    this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore: saveManager.getBestScore(), isNewBest, label });
  }
  public update(_t: number, d: number): void {
    if (this.state !== 'PLAYING') return;
    const dt = Math.min(d / 1000, 0.05);
    const { width, height } = this.scale;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this.timeLeft = 0; this.endRun('TIME BANKED!'); return; }
    if (this.shieldTimer > 0) { this.shieldTimer -= dt; if (this.shieldTimer <= 0) this.shield = false; }
    const moveDir = (this.rightDown ? 1 : 0) - (this.leftDown ? 1 : 0);
    this.playerX = Phaser.Math.Clamp(this.playerX + moveDir * dt * 0.9, 0.08, 0.92);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.28, 0.72 - this.score * 0.008);
      this.blocks.push({ x: 0.08 + Math.random() * 0.84, y: -40, w: 38 + Math.random() * 44, h: 28, speed: 220 + Math.min(260, this.score * 5) });
    }
    const px = this.playerX * width;
    const py = height * 0.8;
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const b = this.blocks[i];
      b.y += b.speed * dt;
      const bx = b.x * width;
      if (Math.abs(bx - px) < b.w / 2 + 16 && Math.abs(b.y - py) < b.h / 2 + 16) {
        this.blocks.splice(i, 1);
        if (this.shield) { this.shield = false; this.shieldTimer = 0; this.score += 3; audioManager.playClick(); continue; }
        this.cameras.main.shake(150, 0.01); this.endRun('CRUSHED!'); return;
      }
      if (b.y > height + 40) { this.blocks.splice(i, 1); this.score += 1; }
    }
    const g = this.gfx; g.clear();
    
    // Clockwork ring backdrop
    g.lineStyle(2, PALETTE.accent, 0.14).strokeCircle(width / 2, height * 0.48, Math.min(width, height) * 0.34);
    for (const b of this.blocks) {
      g.fillStyle(0x78350f, 1).fillRoundedRect(b.x * width - b.w / 2, b.y - b.h / 2, b.w, b.h, 6);
      g.lineStyle(2, PALETTE.accent, 0.7).strokeRoundedRect(b.x * width - b.w / 2, b.y - b.h / 2, b.w, b.h, 6);
    }
    if (this.shield) g.lineStyle(3, PALETTE.accentLight, 0.9).strokeCircle(px, py, 30);
    g.fillStyle(PALETTE.accent, 1).fillCircle(px, py, 16);
    g.fillStyle(PALETTE.bgDeep, 1).fillCircle(px, py, 7);
    this.scoreText.setText(formatScore(this.score));
    this.timeText.setText(`${this.timeLeft.toFixed(1)}s`);
    this.expose();
  }
  private expose(): void { (window as unknown as Record<string, unknown>).__BORROWED_SECONDS__ = { state: this.state, score: this.score }; }
}

