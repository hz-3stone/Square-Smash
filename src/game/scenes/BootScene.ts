import Phaser from 'phaser';

/** 起動シーン。アセットが増えたらここで preload する */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    this.scene.start('GameScene');
  }
}
