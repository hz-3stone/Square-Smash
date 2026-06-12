import Phaser from 'phaser';
import type { FighterController, InputState } from '../types';

/** キーボード入力を InputState に変換する */
export class PlayerController implements FighterController {
  private readonly keys: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    jump: Phaser.Input.Keyboard.Key;
    attack: Phaser.Input.Keyboard.Key;
  };

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input plugin is not available');
    }
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: keyboard.addKey(codes.A),
      right: keyboard.addKey(codes.D),
      jump: keyboard.addKey(codes.W),
      attack: keyboard.addKey(codes.F),
    };
  }

  getInput(): InputState {
    return {
      left: this.keys.left.isDown,
      right: this.keys.right.isDown,
      jump: this.keys.jump.isDown,
      attack: this.keys.attack.isDown,
    };
  }
}
