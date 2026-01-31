# Vision & Concept

## Core Metaphor: The Station

Your Railway projects become **stations** - living spaces where your services work and interact.

### The World

Each **project** is a station/location you can visit. Inside:

- **Services** are workers, buildings, or machines
- **Deployments** are events - trains arriving, packages delivered, machines activating
- **Logs** are chatter - thought bubbles, radio messages, ticker tape
- **Environment variables** are settings, switches, configuration panels
- **Metrics** are gauges, dials, visual health indicators

### Possible Themes (Pick One)

1. **Train Station** 🚂
   - Services are train cars or station buildings
   - Deployments are trains arriving/departing
   - Logs scroll on departure boards
   - Very on-brand for "Railway"

2. **Space Station** 🛸
   - Services are modules attached to a central hub
   - Deployments are shuttle arrivals
   - Logs are radio transmissions
   - Scaling = adding more modules

3. **Factory Floor** 🏭
   - Services are machines/workstations
   - Deployments are production runs
   - Logs are worker chatter
   - Metrics are industrial gauges

4. **Pixel Town** 🏘️
   - Services are buildings in a little town
   - Deployments are deliveries/construction
   - Logs are townspeople talking
   - More whimsical, less literal

**Initial choice: Train Station** - it's literally called Railway. The metaphor writes itself.

---

## User Journey

### 1. Landing
Player arrives at a simple hub world - a grand central station or world map.

### 2. Login
"Login with Railway" button. OAuth flow. They approve access.

### 3. World Population
Their Railway projects appear as stations they can visit. Click to enter.

### 4. Inside a Project
See their services as visual entities. Can:
- Watch activity (deployments, logs)
- Trigger actions (deploy, restart, scale)
- View details (click on things to inspect)

### 5. Actions
Real operations through the game interface:
- 🚂 Deploy → Train departs, returns when build done
- 🔄 Restart → Machine powers down, back up
- 📜 Logs → Open a log viewer (styled as telegram/radio)
- ⚙️ Variables → Open a settings panel
- 🔥 Crash → Fire/smoke effects, alert notification

---

## What Makes It Real

This isn't a skin on top of the dashboard. It's a genuine alternative interface:

1. **OAuth Login** - Uses Railway's official OAuth
2. **GraphQL API** - Same API that powers the dashboard
3. **Real Actions** - Deploy, restart, scale - all functional
4. **Live Data** - Services, deployments, logs are live

---

## Emotional Goals

- **Delight** - Make infrastructure feel alive
- **Clarity** - Surface health and status at a glance
- **Calm** - Make monitoring less stressful
- **Pride** - Make people want to show off their setup

---

## Non-Goals (For Now)

- Mobile app (web-first)
- Complete feature parity with dashboard
- Multiplayer/social features
- Sound/music (maybe later)

---

## Success Looks Like

Someone uses this as their *actual* way to check on their Railway projects. Not as a novelty, but as a genuinely useful tool they prefer.
