# Technical Decisions

## Framework: Phaser 3

**Why Phaser:**
- Mature, battle-tested 2D game framework
- Excellent documentation and community
- Web-native (Canvas/WebGL)
- TypeScript support
- No build step required for prototyping
- Can bundle for production easily

**Version:** Phaser 3.x (latest stable: 3.90.0)

**Alternatives Considered:**
- PixiJS - Lower level, more work for game features
- Godot (HTML5 export) - Great but overkill, slower iteration
- Kaboom.js - Simpler but less mature
- Raw Canvas - Too much DIY

---

## Stack

```
┌─────────────────────────────────────────┐
│           Frontend (Game)               │
│  • Phaser 3 + TypeScript                │
│  • Vite (build tool)                    │
│  • Deployed on Railway                  │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│           Backend (API Proxy)           │
│  • Node.js / Express or Hono            │
│  • Handles OAuth flow                   │
│  • Proxies Railway API calls            │
│  • Token storage/refresh                │
│  • Deployed on Railway                  │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│           Railway API                   │
│  • GraphQL endpoint                     │
│  • OAuth for user auth                  │
│  • Project/Service/Deployment data      │
└─────────────────────────────────────────┘
```

### Why a Backend?

Can't hit Railway's OAuth/API directly from browser:
1. Client secret must stay secret
2. Token refresh needs server
3. CORS considerations
4. Can cache/batch API calls

---

## Authentication Flow

```
1. User clicks "Login with Railway"
2. Redirect to Railway OAuth (authorization code flow)
3. User approves, redirected back with code
4. Backend exchanges code for access token
5. Backend stores token, gives session to frontend
6. Frontend makes requests through backend
7. Backend refreshes tokens as needed
```

**Session storage:** Encrypted cookie or JWT

---

## Railway API Usage

From the API cookbook, key operations:

### Read Operations
- `me` - Get user info
- `projects` - List all projects
- `project(id)` - Get project details with services/environments
- `deployments` - List deployments
- `deploymentLogs` - Get logs
- `variables` - Get env vars

### Write Operations
- `serviceInstanceDeploy` - Trigger deployment
- `deploymentRollback` - Rollback
- `variableCollectionUpsert` - Update variables
- `serviceInstanceUpdate` - Update settings

---

## Project Structure

```
railway-game/
├── docs/                    # Documentation
├── packages/
│   ├── game/               # Phaser game (frontend)
│   │   ├── src/
│   │   │   ├── scenes/     # Game scenes
│   │   │   ├── objects/    # Game objects (Service, Project, etc.)
│   │   │   ├── ui/         # UI components
│   │   │   └── api/        # API client
│   │   ├── assets/         # Sprites, tilesets
│   │   └── index.html
│   │
│   └── server/             # Backend
│       ├── src/
│       │   ├── auth/       # OAuth handling
│       │   ├── api/        # Railway API proxy
│       │   └── index.ts
│       └── package.json
│
├── assets-raw/             # Source assets (if any)
└── package.json            # Monorepo root
```

---

## Development Plan

### Phase 1: Foundation
- [ ] Set up monorepo structure
- [ ] Basic Phaser game that loads
- [ ] Backend with OAuth flow working
- [ ] Can fetch user's projects

### Phase 2: Core Visualization  
- [ ] Project selection scene
- [ ] Project view with services
- [ ] Basic sprites for services
- [ ] Service status indicators

### Phase 3: Interactivity
- [ ] Click service to see details
- [ ] View logs
- [ ] Trigger deployment
- [ ] Real-time status updates

### Phase 4: Polish
- [ ] Better assets
- [ ] Animations
- [ ] Sound effects (optional)
- [ ] Deploy to Railway

---

## Asset Strategy

**Sources:**
- [Kenney.nl](https://kenney.nl) - CC0, excellent quality
- [itch.io](https://itch.io/game-assets) - Various licenses, check each
- [OpenGameArt](https://opengameart.org) - CC licenses

**Style:** 16x16 or 32x32 pixel art, consistent palette

**For prototype:** Use placeholder rectangles/shapes, replace later

---

## Deployment

The game will be deployed on Railway itself - meta and practical.

- Game frontend: Static site or Node server
- Backend: Node.js service
- Domain: Something fun (railyard.game? trainctl.dev? choo.town?)
