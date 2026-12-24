import { addAmbientBackdrop, burstFX, showInstructionsModal } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, PALETTE, SCENES } from '../config/constants';
import { saveManager } from '../storage/SaveManager';
import { createButton } from '../ui/Theme';
import { formatScore, getTextResolution } from '../utils/helpers';
export class MenuScene extends Phaser.Scene {
  constructor() { super(SCENES.MENU); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 22);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => burstFX(this, p.x, p.y, PALETTE.accent, 10));
    const { width, height } = this.scale; const res = getTextResolution();
    const g = this.add.graphics(); 
    g.fillStyle(PALETTE.accent, 0.08).fillCircle(width / 2, height * 0.32, Math.min(width, height) * 0.36);
    g.lineStyle(2, PALETTE.accent, 0.25).strokeRoundedRect(width / 2 - 140, height * 0.19, 280, height * 0.24, 24);
    this.add.text(width / 2, Math.max(48, height * 0.11), `BEST  ${formatScore(saveManager.getBestScore())}`, { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '13px', fontStyle: 'bold', color: PALETTE.accentCss, backgroundColor: '#00000066', padding: { x: 14, y: 6 } }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.31, 'BORROWED\nSECONDS', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 40 : 54}px`, fontStyle: 'bold', color: PALETTE.textPrimary, align: 'center', lineSpacing: -4 }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.46, "Dodge falling blocks. Shield costs seconds from your timer!", { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 13 : 15}px`, color: PALETTE.textSecondary, align: 'center', wordWrap: { width: Math.min(380, width - 36) } }).setOrigin(0.5).setResolution(res);
    const bw = Math.min(240, width - 64);
    createButton(this, width / 2, height * 0.58, { w: bw, h: 54, label: 'PLAY', primary: true, onClick: () => { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } });
    createButton(this, width / 2, height * 0.68, { w: Math.min(180, bw), h: 40, label: audioManager.isMuted() ? 'SOUND: OFF' : 'SOUND: ON', primary: false, onClick: () => { audioManager.unlock(); audioManager.toggleMute(); this.scene.restart(); } });
    createButton(this, width / 2, Math.min(height - 64, height * 0.77), {
      w: Math.min(180, bw),
      h: 40,
      label: 'HOW TO PLAY',
      primary: false,
      onClick: () => {
        audioManager.unlock();
        audioManager.playClick();
        showInstructionsModal(this, {"title":"BORROWED SECONDS","goal":"Survive falling clockwork blocks until the timer runs out to bank your score. Spend 5s to trigger an emergency shield!","desktop":"A/D or Left/Right to dodge · Space = Shield (-5s) · Esc/P to pause","mobile":"Drag to dodge · Tap bottom area for Shield (-5s)","tip":"Use the shield only when trapped — every second counts toward survival."});
      },
    });

    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } };
    window.addEventListener('keydown', onKey); const onResize = () => this.scene.restart();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    (window as unknown as Record<string, unknown>).__BORROWED_SECONDS__ = { state: 'MENU', bestScore: saveManager.getBestScore() };
  }
}
