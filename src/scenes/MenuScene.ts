import Phaser from 'phaser'
import { api } from '../api/client'

/**
 * Menu Scene - Main menu and login
 * 
 * This scene:
 * 1. Shows the game title
 * 2. Handles "Login with Railway" flow
 * 3. Once logged in, lets user pick a project
 */
export class MenuScene extends Phaser.Scene {
  private isLoggedIn = false
  
  constructor() {
    super({ key: 'MenuScene' })
  }

  create() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Title
    const title = this.add.text(width / 2, 100, '🚂 RAILWAY GAME', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#ffffff',
    })
    title.setOrigin(0.5, 0.5)

    // Subtitle
    const subtitle = this.add.text(width / 2, 160, 'Your deployments, visualized', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#8888aa',
    })
    subtitle.setOrigin(0.5, 0.5)

    // Login button (placeholder - will be actual OAuth)
    const loginBtn = this.createButton(width / 2, height / 2, 'Login with Railway', () => {
      this.handleLogin()
    })

    // Demo button (skip login for testing)
    const demoBtn = this.createButton(width / 2, height / 2 + 60, 'Demo Mode', () => {
      this.startDemo()
    })

    // Version/credits
    const credits = this.add.text(width / 2, height - 30, 'Built by Taskie • v0.1.0', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#666688',
    })
    credits.setOrigin(0.5, 0.5)
  }

  private createButton(x: number, y: number, text: string, onClick: () => void): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, 250, 45, 0x6366f1)
    bg.setInteractive({ useHandCursor: true })
    
    const label = this.add.text(0, 0, text, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
    })
    label.setOrigin(0.5, 0.5)

    const container = this.add.container(x, y, [bg, label])
    
    bg.on('pointerover', () => {
      bg.setFillStyle(0x818cf8)
    })
    
    bg.on('pointerout', () => {
      bg.setFillStyle(0x6366f1)
    })
    
    bg.on('pointerdown', onClick)
    
    return container
  }

  private handleLogin() {
    // TODO: Actual OAuth flow
    // For now, just show a message
    console.log('Login clicked - OAuth not yet implemented')
    
    // Show message
    const msg = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 140,
      '⚠️ OAuth coming soon! Use Demo Mode for now.',
      {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#fbbf24',
      }
    )
    msg.setOrigin(0.5, 0.5)
    
    this.time.delayedCall(3000, () => msg.destroy())
  }

  private startDemo() {
    // Enable demo mode in API client
    api.setDemoMode(true)
    // Go to project selection
    this.scene.start('ProjectSelectScene')
  }
}
