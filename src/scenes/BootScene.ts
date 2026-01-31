import Phaser from 'phaser'

/**
 * Boot Scene - Initial loading and setup
 * 
 * This scene:
 * 1. Shows a loading indicator
 * 2. Loads any essential assets
 * 3. Transitions to the menu
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload() {
    // Create a simple loading bar
    const width = this.cameras.main.width
    const height = this.cameras.main.height
    
    const progressBar = this.add.graphics()
    const progressBox = this.add.graphics()
    progressBox.fillStyle(0x222222, 0.8)
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50)
    
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffffff',
    })
    loadingText.setOrigin(0.5, 0.5)
    
    // Loading progress
    this.load.on('progress', (value: number) => {
      progressBar.clear()
      progressBar.fillStyle(0x6366f1, 1)
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30)
    })
    
    this.load.on('complete', () => {
      progressBar.destroy()
      progressBox.destroy()
      loadingText.destroy()
    })

    // For now, we don't have assets to load
    // This will be where we load sprites, sounds, etc.
  }

  create() {
    // Transition to menu
    this.scene.start('MenuScene')
  }
}
