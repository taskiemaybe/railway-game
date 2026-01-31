import Phaser from 'phaser'
import { api, Service } from '../api/client'

/**
 * Station Scene - Main game view
 * 
 * This is where the magic happens. Shows a project as a "station"
 * with services visualized as entities.
 */

interface SceneData {
  projectId?: string
  projectName?: string
}

export class StationScene extends Phaser.Scene {
  private services: Phaser.GameObjects.Container[] = []
  private projectId: string = 'demo-1'
  private projectName: string = 'Demo Project'
  private serviceData: Service[] = []

  constructor() {
    super({ key: 'StationScene' })
  }

  init(data: SceneData) {
    this.projectId = data.projectId || 'demo-1'
    this.projectName = data.projectName || 'Demo Project'
  }

  async create() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Background - simple station platform
    this.createBackground()

    // Header
    const header = this.add.text(20, 20, `📍 ${this.projectName}`, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
    })

    // Back button
    const backBtn = this.add.text(width - 20, 20, '← Back', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#8888aa',
    })
    backBtn.setOrigin(1, 0)
    backBtn.setInteractive({ useHandCursor: true })
    backBtn.on('pointerover', () => backBtn.setColor('#ffffff'))
    backBtn.on('pointerout', () => backBtn.setColor('#8888aa'))
    backBtn.on('pointerdown', () => this.scene.start('ProjectSelectScene'))

    // Loading indicator
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading services...', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#6366f1',
    })
    loadingText.setOrigin(0.5, 0.5)

    // Fetch project data
    try {
      const project = await api.getProject(this.projectId)
      if (project) {
        this.serviceData = project.services
        loadingText.destroy()
        this.createServices()
      } else {
        loadingText.setText('Project not found')
        loadingText.setColor('#ef4444')
      }
    } catch (err) {
      loadingText.setText('Failed to load services')
      loadingText.setColor('#ef4444')
    }

    // Instructions
    const hint = this.add.text(width / 2, height - 20, 'Click on services to interact', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#666688',
    })
    hint.setOrigin(0.5, 1)
  }

  private createBackground() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Ground/platform
    const ground = this.add.rectangle(width / 2, height - 60, width, 120, 0x2d2d44)
    
    // Platform edge
    const edge = this.add.rectangle(width / 2, height - 120, width, 4, 0xfbbf24)
    
    // Track lines
    for (let i = 0; i < 3; i++) {
      const y = height - 40 - (i * 20)
      const track = this.add.rectangle(width / 2, y, width - 40, 2, 0x4a4a6a)
    }
  }

  private createServices() {
    const width = this.cameras.main.width
    const startX = 100
    const spacing = 140
    const y = 300

    // Clear existing
    this.services.forEach(s => s.destroy())
    this.services = []

    this.serviceData.forEach((service, index) => {
      const x = startX + (index % 5) * spacing
      const row = Math.floor(index / 5)
      const yPos = y - (row * 120)
      const container = this.createServiceEntity(x, yPos, service)
      this.services.push(container)
    })
  }

  private createServiceEntity(x: number, y: number, service: Service): Phaser.GameObjects.Container {
    // Base (train car / building shape)
    const baseColor = this.getStatusColor(service.status)
    const base = this.add.rectangle(0, 0, 100, 80, baseColor)
    base.setInteractive({ useHandCursor: true })
    
    // Roof
    const roof = this.add.rectangle(0, -50, 80, 20, 0x4a4a6a)
    
    // Type icon
    const icon = this.getTypeIcon(service.type)
    const iconText = this.add.text(0, -5, icon, {
      fontFamily: 'monospace',
      fontSize: '24px',
    })
    iconText.setOrigin(0.5, 0.5)
    
    // Status indicator light
    const lightColor = this.getStatusLightColor(service.status)
    const light = this.add.circle(35, -30, 8, lightColor)
    
    // Add blinking for building status
    if (service.status === 'building') {
      this.tweens.add({
        targets: light,
        alpha: 0.3,
        duration: 500,
        yoyo: true,
        repeat: -1,
      })
    }
    
    // Add pulse for crashed status
    if (service.status === 'crashed') {
      this.tweens.add({
        targets: [base, light],
        alpha: 0.5,
        duration: 300,
        yoyo: true,
        repeat: -1,
      })
    }

    // Name label
    const name = this.add.text(0, 50, service.name, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    })
    name.setOrigin(0.5, 0)

    // Status label
    const status = this.add.text(0, 70, service.status.toUpperCase(), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: this.getStatusTextColor(service.status),
    })
    status.setOrigin(0.5, 0)

    const container = this.add.container(x, y, [base, roof, light, iconText, name, status])
    
    // Hover effect
    base.on('pointerover', () => {
      container.setScale(1.05)
    })
    
    base.on('pointerout', () => {
      container.setScale(1)
    })
    
    // Click handler
    base.on('pointerdown', () => {
      this.showServiceDetails(service)
    })

    return container
  }

  private getTypeIcon(type?: string): string {
    switch (type) {
      case 'web': return '🌐'
      case 'database': return '🗄️'
      case 'worker': return '⚙️'
      case 'cron': return '⏰'
      default: return '📦'
    }
  }

  private getStatusColor(status: Service['status']): number {
    switch (status) {
      case 'running': return 0x22c55e
      case 'building': return 0x3b82f6
      case 'crashed': return 0xef4444
      case 'sleeping': return 0x6b7280
    }
  }

  private getStatusLightColor(status: Service['status']): number {
    switch (status) {
      case 'running': return 0x4ade80
      case 'building': return 0x60a5fa
      case 'crashed': return 0xf87171
      case 'sleeping': return 0x9ca3af
    }
  }

  private getStatusTextColor(status: Service['status']): string {
    switch (status) {
      case 'running': return '#4ade80'
      case 'building': return '#60a5fa'
      case 'crashed': return '#f87171'
      case 'sleeping': return '#9ca3af'
    }
  }

  private showServiceDetails(service: Service) {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Create modal overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7)
    overlay.setInteractive()
    
    // Modal box
    const modal = this.add.rectangle(width / 2, height / 2, 350, 280, 0x1e1e2e)
    modal.setStrokeStyle(2, 0x4a4a6a)
    
    // Title with icon
    const icon = this.getTypeIcon(service.type)
    const title = this.add.text(width / 2, height / 2 - 100, `${icon} ${service.name}`, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
    })
    title.setOrigin(0.5, 0.5)
    
    // Status
    const statusText = this.add.text(width / 2, height / 2 - 60, `Status: ${service.status}`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: this.getStatusTextColor(service.status),
    })
    statusText.setOrigin(0.5, 0.5)

    // Type
    const typeText = this.add.text(width / 2, height / 2 - 35, `Type: ${service.type || 'unknown'}`, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#8888aa',
    })
    typeText.setOrigin(0.5, 0.5)

    // Buttons
    const deployBtn = this.createModalButton(width / 2, height / 2 + 10, '🚀 Deploy', 0x312e81, () => {
      console.log(`Deploying ${service.name}...`)
      // TODO: Actual deploy via API
    })

    const logsBtn = this.createModalButton(width / 2, height / 2 + 50, '📜 View Logs', 0x3b0764, () => {
      console.log(`Viewing logs for ${service.name}...`)
      // TODO: Show logs
    })

    const restartBtn = this.createModalButton(width / 2, height / 2 + 90, '🔄 Restart', 0x7c2d12, () => {
      console.log(`Restarting ${service.name}...`)
      // TODO: Restart via API
    })

    // Close button
    const closeBtn = this.add.text(width / 2, height / 2 + 130, '✕ Close', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#888888',
    })
    closeBtn.setOrigin(0.5, 0.5)
    closeBtn.setInteractive({ useHandCursor: true })
    
    const modalElements = [overlay, modal, title, statusText, typeText, deployBtn, logsBtn, restartBtn, closeBtn]
    
    closeBtn.on('pointerdown', () => {
      modalElements.forEach(el => el.destroy())
    })
    
    overlay.on('pointerdown', () => {
      modalElements.forEach(el => el.destroy())
    })
  }

  private createModalButton(x: number, y: number, text: string, bgColor: number, onClick: () => void): Phaser.GameObjects.Text {
    const btn = this.add.text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: `#${bgColor.toString(16).padStart(6, '0')}`,
      padding: { x: 16, y: 8 },
    })
    btn.setOrigin(0.5, 0.5)
    btn.setInteractive({ useHandCursor: true })
    btn.on('pointerdown', onClick)
    return btn
  }
}
