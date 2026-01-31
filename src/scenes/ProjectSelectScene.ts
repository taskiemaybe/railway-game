import Phaser from 'phaser'
import { api, Project } from '../api/client'

/**
 * Project Selection Scene
 * 
 * Shows list of projects the user can visit.
 * Each project is a "station" they can enter.
 */
export class ProjectSelectScene extends Phaser.Scene {
  private projects: Project[] = []
  private isLoading = true
  
  constructor() {
    super({ key: 'ProjectSelectScene' })
  }

  async create() {
    const width = this.cameras.main.width
    const height = this.cameras.main.height

    // Header
    const title = this.add.text(width / 2, 50, '🗺️ Your Stations', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#ffffff',
    })
    title.setOrigin(0.5, 0.5)

    const subtitle = this.add.text(width / 2, 90, 'Choose a project to visit', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#8888aa',
    })
    subtitle.setOrigin(0.5, 0.5)

    // Back button
    const backBtn = this.add.text(20, 20, '← Logout', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#8888aa',
    })
    backBtn.setInteractive({ useHandCursor: true })
    backBtn.on('pointerover', () => backBtn.setColor('#ffffff'))
    backBtn.on('pointerout', () => backBtn.setColor('#8888aa'))
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'))

    // Loading indicator
    const loadingText = this.add.text(width / 2, height / 2, 'Loading projects...', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#6366f1',
    })
    loadingText.setOrigin(0.5, 0.5)

    // Load projects
    try {
      this.projects = await api.getProjects()
      loadingText.destroy()
      this.renderProjects()
    } catch (err) {
      loadingText.setText('Failed to load projects')
      loadingText.setColor('#ef4444')
    }
  }

  private renderProjects() {
    const width = this.cameras.main.width
    const startY = 150
    const cardHeight = 80
    const padding = 20

    this.projects.forEach((project, index) => {
      const y = startY + (index * (cardHeight + padding))
      this.createProjectCard(width / 2, y, project)
    })
  }

  private createProjectCard(x: number, y: number, project: Project) {
    const cardWidth = 400
    const cardHeight = 70

    // Card background
    const bg = this.add.rectangle(x, y, cardWidth, cardHeight, 0x2d2d44)
    bg.setStrokeStyle(2, 0x4a4a6a)
    bg.setInteractive({ useHandCursor: true })

    // Station icon
    const icon = this.add.text(x - cardWidth/2 + 30, y, '🚉', {
      fontFamily: 'monospace',
      fontSize: '28px',
    })
    icon.setOrigin(0.5, 0.5)

    // Project name
    const name = this.add.text(x - cardWidth/2 + 70, y - 12, project.name, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
    })
    name.setOrigin(0, 0.5)

    // Description/service count
    const desc = project.description || `${project.serviceCount || 0} services`
    const descText = this.add.text(x - cardWidth/2 + 70, y + 12, desc, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#8888aa',
    })
    descText.setOrigin(0, 0.5)

    // Arrow
    const arrow = this.add.text(x + cardWidth/2 - 30, y, '→', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#6366f1',
    })
    arrow.setOrigin(0.5, 0.5)

    // Hover effects
    bg.on('pointerover', () => {
      bg.setFillStyle(0x3d3d54)
      bg.setStrokeStyle(2, 0x6366f1)
    })

    bg.on('pointerout', () => {
      bg.setFillStyle(0x2d2d44)
      bg.setStrokeStyle(2, 0x4a4a6a)
    })

    bg.on('pointerdown', () => {
      this.scene.start('StationScene', { projectId: project.id, projectName: project.name })
    })
  }
}
