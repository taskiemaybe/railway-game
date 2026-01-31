import Phaser from 'phaser'
import { api, Service } from '../api/client'

/**
 * Station Scene - Main game view
 * 
 * Walk around as a character and interact with your services!
 */

interface SceneData {
  projectId?: string
  projectName?: string
}

interface ServiceEntity {
  container: Phaser.GameObjects.Container
  service: Service
  body: Phaser.Physics.Arcade.Body
}

export class StationScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private playerBody!: Phaser.Physics.Arcade.Body
  private serviceEntities: ServiceEntity[] = []
  private projectId: string = 'demo-1'
  private projectName: string = 'Demo Project'
  private serviceData: Service[] = []
  
  // Controls
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key }
  private interactKey!: Phaser.Input.Keyboard.Key
  
  // Mobile joystick
  private joystick?: { base: Phaser.GameObjects.Arc; thumb: Phaser.GameObjects.Arc; active: boolean; startX: number; startY: number }
  
  // Interaction
  private nearbyService: ServiceEntity | null = null
  private interactPrompt!: Phaser.GameObjects.Container
  private isModalOpen = false
  
  // Player state
  private playerSpeed = 200
  private playerFacing: 'left' | 'right' = 'right'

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

    // Reset state
    this.serviceEntities = []
    this.nearbyService = null
    this.isModalOpen = false

    // Background
    this.createBackground()

    // Header
    this.add.text(20, 20, `📍 ${this.projectName}`, {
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

    // Setup controls
    this.setupControls()

    // Create player
    this.createPlayer()

    // Create interaction prompt (hidden initially)
    this.createInteractPrompt()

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
    const isMobile = this.sys.game.device.input.touch
    const hint = this.add.text(width / 2, height - 15, 
      isMobile ? 'Drag to move • Tap services to interact' : 'WASD to move • E to interact', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#666688',
    })
    hint.setOrigin(0.5, 1)

    // Setup mobile joystick
    if (isMobile) {
      this.setupMobileControls()
    }
  }

  private setupControls() {
    // Keyboard
    this.cursors = this.input.keyboard!.createCursorKeys()
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    }
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    
    // Interact on E press
    this.interactKey.on('down', () => {
      if (this.nearbyService && !this.isModalOpen) {
        this.showServiceDetails(this.nearbyService.service)
      }
    })
  }

  private setupMobileControls() {
    const height = this.cameras.main.height
    
    // Virtual joystick area (bottom left)
    this.joystick = {
      base: this.add.circle(100, height - 100, 50, 0x4a4a6a, 0.5),
      thumb: this.add.circle(100, height - 100, 25, 0x6366f1, 0.8),
      active: false,
      startX: 0,
      startY: 0,
    }
    
    // Make joystick elements not block interactions
    this.joystick.base.setDepth(100)
    this.joystick.thumb.setDepth(101)

    // Touch controls
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Only activate joystick in bottom-left quadrant
      if (pointer.x < 200 && pointer.y > this.cameras.main.height - 200) {
        this.joystick!.active = true
        this.joystick!.startX = pointer.x
        this.joystick!.startY = pointer.y
        this.joystick!.base.setPosition(pointer.x, pointer.y)
        this.joystick!.thumb.setPosition(pointer.x, pointer.y)
      }
    })

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.joystick?.active && pointer.isDown) {
        const maxDist = 40
        const dx = pointer.x - this.joystick.startX
        const dy = pointer.y - this.joystick.startY
        const dist = Math.sqrt(dx * dx + dy * dy)
        
        if (dist > maxDist) {
          const angle = Math.atan2(dy, dx)
          this.joystick.thumb.setPosition(
            this.joystick.startX + Math.cos(angle) * maxDist,
            this.joystick.startY + Math.sin(angle) * maxDist
          )
        } else {
          this.joystick.thumb.setPosition(pointer.x, pointer.y)
        }
      }
    })

    this.input.on('pointerup', () => {
      if (this.joystick) {
        this.joystick.active = false
        this.joystick.thumb.setPosition(this.joystick.base.x, this.joystick.base.y)
      }
    })
  }

  private createPlayer() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Player body (simple character)
    const body = this.add.rectangle(0, 0, 30, 40, 0x6366f1)
    
    // Head
    const head = this.add.circle(0, -28, 12, 0xfcd34d)
    
    // Eyes
    const eyeL = this.add.circle(-4, -30, 3, 0x1a1a2e)
    const eyeR = this.add.circle(4, -30, 3, 0x1a1a2e)
    
    // Label
    const label = this.add.text(0, 30, 'You', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#8888aa',
    })
    label.setOrigin(0.5, 0)

    this.player = this.add.container(width / 2, height - 180, [body, head, eyeL, eyeR, label])
    
    // Add physics
    this.physics.world.enable(this.player)
    this.playerBody = this.player.body as Phaser.Physics.Arcade.Body
    this.playerBody.setCollideWorldBounds(true)
    this.playerBody.setSize(30, 50)
    this.playerBody.setOffset(-15, -35)
    
    // Bring player to front
    this.player.setDepth(50)
  }

  private createInteractPrompt() {
    const bg = this.add.rectangle(0, 0, 120, 30, 0x1a1a2e, 0.9)
    bg.setStrokeStyle(1, 0x6366f1)
    
    const isMobile = this.sys.game.device.input.touch
    const text = this.add.text(0, 0, isMobile ? '👆 Tap' : '🅴 Interact', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
    })
    text.setOrigin(0.5, 0.5)

    this.interactPrompt = this.add.container(0, 0, [bg, text])
    this.interactPrompt.setVisible(false)
    this.interactPrompt.setDepth(60)
    
    // Floating animation
    this.tweens.add({
      targets: this.interactPrompt,
      y: '-=5',
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }

  private createBackground() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Sky gradient effect (darker at top)
    for (let i = 0; i < 5; i++) {
      const alpha = 0.1 - (i * 0.02)
      this.add.rectangle(width / 2, i * 50, width, 50, 0x6366f1, alpha)
    }

    // Ground/platform
    const ground = this.add.rectangle(width / 2, height - 60, width, 120, 0x2d2d44)
    
    // Platform edge (yellow safety line)
    const edge = this.add.rectangle(width / 2, height - 120, width, 4, 0xfbbf24)
    
    // Track lines
    for (let i = 0; i < 3; i++) {
      const y = height - 40 - (i * 20)
      this.add.rectangle(width / 2, y, width - 40, 2, 0x4a4a6a)
    }

    // Some background buildings
    this.createBackgroundBuildings()
  }

  private createBackgroundBuildings() {
    const width = this.cameras.main.width
    
    // Distant buildings (silhouettes)
    const buildings = [
      { x: 50, w: 60, h: 100 },
      { x: 130, w: 40, h: 140 },
      { x: 200, w: 80, h: 90 },
      { x: 650, w: 50, h: 120 },
      { x: 720, w: 70, h: 80 },
      { x: 770, w: 45, h: 110 },
    ]
    
    buildings.forEach(b => {
      const building = this.add.rectangle(b.x, 180 - b.h/2 + 50, b.w, b.h, 0x1e1e2e)
      // Windows
      for (let row = 0; row < Math.floor(b.h / 25); row++) {
        for (let col = 0; col < Math.floor(b.w / 15); col++) {
          const lit = Math.random() > 0.5
          if (lit) {
            const wx = b.x - b.w/2 + 10 + col * 15
            const wy = 180 - b.h/2 + 50 - b.h/2 + 15 + row * 25
            this.add.rectangle(wx, wy, 8, 12, 0xfbbf24, 0.3)
          }
        }
      }
    })
  }

  private createServices() {
    const width = this.cameras.main.width
    const startX = 120
    const spacing = 150
    const baseY = 350

    this.serviceData.forEach((service, index) => {
      const x = startX + (index % 5) * spacing
      const row = Math.floor(index / 5)
      const y = baseY - (row * 130)
      this.createServiceEntity(x, y, service)
    })
  }

  private createServiceEntity(x: number, y: number, service: Service) {
    // Base (building/kiosk shape)
    const baseColor = this.getStatusColor(service.status)
    const base = this.add.rectangle(0, 0, 80, 70, baseColor)
    
    // Roof
    const roof = this.add.polygon(0, -45, [
      -50, 20,
      0, -10,
      50, 20,
    ], 0x4a4a6a)
    
    // Type icon
    const icon = this.getTypeIcon(service.type)
    const iconText = this.add.text(0, -5, icon, {
      fontFamily: 'monospace',
      fontSize: '24px',
    })
    iconText.setOrigin(0.5, 0.5)
    
    // Status indicator light
    const lightColor = this.getStatusLightColor(service.status)
    const light = this.add.circle(30, -25, 6, lightColor)
    
    // Animations for different statuses
    if (service.status === 'building') {
      this.tweens.add({
        targets: light,
        alpha: 0.3,
        duration: 500,
        yoyo: true,
        repeat: -1,
      })
    }
    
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
    const name = this.add.text(0, 45, service.name, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
    })
    name.setOrigin(0.5, 0)

    // Status label
    const status = this.add.text(0, 60, service.status.toUpperCase(), {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: this.getStatusTextColor(service.status),
    })
    status.setOrigin(0.5, 0)

    const container = this.add.container(x, y, [base, roof, light, iconText, name, status])
    
    // Add physics body for overlap detection
    this.physics.world.enable(container)
    const body = container.body as Phaser.Physics.Arcade.Body
    body.setSize(100, 90)
    body.setOffset(-50, -50)
    body.setImmovable(true)

    // Make clickable on mobile
    base.setInteractive({ useHandCursor: true })
    base.on('pointerdown', () => {
      if (!this.isModalOpen) {
        this.showServiceDetails(service)
      }
    })

    this.serviceEntities.push({ container, service, body })
  }

  update() {
    if (this.isModalOpen) {
      this.playerBody.setVelocity(0, 0)
      return
    }

    // Handle movement
    this.handleMovement()
    
    // Check for nearby services
    this.checkNearbyServices()
  }

  private handleMovement() {
    let vx = 0
    let vy = 0

    // Keyboard input
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      vx = -this.playerSpeed
      this.playerFacing = 'left'
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      vx = this.playerSpeed
      this.playerFacing = 'right'
    }

    if (this.cursors.up.isDown || this.wasd.W.isDown) {
      vy = -this.playerSpeed
    } else if (this.cursors.down.isDown || this.wasd.S.isDown) {
      vy = this.playerSpeed
    }

    // Mobile joystick input
    if (this.joystick?.active) {
      const dx = this.joystick.thumb.x - this.joystick.base.x
      const dy = this.joystick.thumb.y - this.joystick.base.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      
      if (dist > 5) {
        vx = (dx / 40) * this.playerSpeed
        vy = (dy / 40) * this.playerSpeed
        
        if (dx < -5) this.playerFacing = 'left'
        else if (dx > 5) this.playerFacing = 'right'
      }
    }

    this.playerBody.setVelocity(vx, vy)
    
    // Flip player based on facing direction
    this.player.setScale(this.playerFacing === 'left' ? -1 : 1, 1)
  }

  private checkNearbyServices() {
    const playerX = this.player.x
    const playerY = this.player.y
    const interactDistance = 70

    let closest: ServiceEntity | null = null
    let closestDist = interactDistance

    for (const entity of this.serviceEntities) {
      const dx = entity.container.x - playerX
      const dy = entity.container.y - playerY
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < closestDist) {
        closest = entity
        closestDist = dist
      }
    }

    this.nearbyService = closest

    if (closest) {
      this.interactPrompt.setVisible(true)
      this.interactPrompt.setPosition(closest.container.x, closest.container.y - 70)
    } else {
      this.interactPrompt.setVisible(false)
    }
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
    this.isModalOpen = true
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Create modal overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7)
    overlay.setInteractive()
    overlay.setDepth(200)
    
    // Modal box
    const modal = this.add.rectangle(width / 2, height / 2, 320, 260, 0x1e1e2e)
    modal.setStrokeStyle(2, 0x6366f1)
    modal.setDepth(201)
    
    // Title with icon
    const icon = this.getTypeIcon(service.type)
    const title = this.add.text(width / 2, height / 2 - 95, `${icon} ${service.name}`, {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#ffffff',
    })
    title.setOrigin(0.5, 0.5)
    title.setDepth(202)
    
    // Status
    const statusText = this.add.text(width / 2, height / 2 - 55, `Status: ${service.status}`, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: this.getStatusTextColor(service.status),
    })
    statusText.setOrigin(0.5, 0.5)
    statusText.setDepth(202)

    // Type
    const typeText = this.add.text(width / 2, height / 2 - 30, `Type: ${service.type || 'unknown'}`, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#8888aa',
    })
    typeText.setOrigin(0.5, 0.5)
    typeText.setDepth(202)

    // Buttons
    const deployBtn = this.createModalButton(width / 2, height / 2 + 10, '🚀 Deploy', 0x312e81)
    const logsBtn = this.createModalButton(width / 2, height / 2 + 45, '📜 View Logs', 0x3b0764)
    const restartBtn = this.createModalButton(width / 2, height / 2 + 80, '🔄 Restart', 0x7c2d12)

    // Close button
    const closeBtn = this.add.text(width / 2, height / 2 + 115, '✕ Close', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#888888',
    })
    closeBtn.setOrigin(0.5, 0.5)
    closeBtn.setInteractive({ useHandCursor: true })
    closeBtn.setDepth(202)
    
    const modalElements = [overlay, modal, title, statusText, typeText, deployBtn, logsBtn, restartBtn, closeBtn]
    
    const closeModal = () => {
      modalElements.forEach(el => el.destroy())
      this.isModalOpen = false
    }
    
    closeBtn.on('pointerdown', closeModal)
    overlay.on('pointerdown', closeModal)
  }

  private createModalButton(x: number, y: number, text: string, bgColor: number): Phaser.GameObjects.Text {
    const btn = this.add.text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: `#${bgColor.toString(16).padStart(6, '0')}`,
      padding: { x: 12, y: 6 },
    })
    btn.setOrigin(0.5, 0.5)
    btn.setInteractive({ useHandCursor: true })
    btn.setDepth(202)
    
    btn.on('pointerover', () => btn.setAlpha(0.8))
    btn.on('pointerout', () => btn.setAlpha(1))
    
    return btn
  }
}
