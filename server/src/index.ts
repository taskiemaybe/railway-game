import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'

// Configuration
const config = {
  port: parseInt(process.env.PORT || '4000'),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  railway: {
    clientId: process.env.RAILWAY_OAUTH_CLIENT_ID || '',
    clientSecret: process.env.RAILWAY_OAUTH_CLIENT_SECRET || '',
    authUrl: 'https://backboard.railway.com/oauth/auth',
    tokenUrl: 'https://backboard.railway.com/oauth/token',
    apiUrl: 'https://backboard.railway.com/graphql/v2',
    userInfoUrl: 'https://backboard.railway.com/oauth/me',
    redirectUri: process.env.RAILWAY_REDIRECT_URI || 'http://localhost:4000/auth/callback',
  }
}

const app = new Hono()

// CORS for game client
app.use('/*', cors({
  origin: [config.clientUrl, 'http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
}))

// Simple in-memory session store (use Redis in production)
const sessions: Map<string, { accessToken: string; user: any }> = new Map()

// Generate random state for CSRF protection
function generateState(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// Health check
app.get('/', (c) => {
  return c.json({ 
    status: 'ok',
    service: 'railway-game-api',
    version: '0.1.0',
    oauthConfigured: !!config.railway.clientId,
  })
})

// Start OAuth flow
app.get('/auth/railway', (c) => {
  if (!config.railway.clientId) {
    return c.json({ error: 'OAuth not configured. Set RAILWAY_OAUTH_CLIENT_ID and RAILWAY_OAUTH_CLIENT_SECRET.' }, 500)
  }

  const state = generateState()
  // In production, store state in session/cookie to verify on callback
  
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.railway.clientId,
    redirect_uri: config.railway.redirectUri,
    scope: 'openid profile email',
    state,
  })

  const authUrl = `${config.railway.authUrl}?${params.toString()}`
  return c.redirect(authUrl)
})

// OAuth callback
app.get('/auth/callback', async (c) => {
  const code = c.req.query('code')
  const state = c.req.query('state')
  const error = c.req.query('error')

  if (error) {
    return c.redirect(`${config.clientUrl}?error=${error}`)
  }

  if (!code) {
    return c.redirect(`${config.clientUrl}?error=no_code`)
  }

  try {
    // Exchange code for token
    const tokenResponse = await fetch(config.railway.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${config.railway.clientId}:${config.railway.clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: config.railway.redirectUri,
      }),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error('Token exchange failed:', errorText)
      return c.redirect(`${config.clientUrl}?error=token_exchange_failed`)
    }

    const tokens = await tokenResponse.json() as { access_token: string; id_token: string }
    
    // Fetch user info
    const userResponse = await fetch(config.railway.userInfoUrl, {
      headers: { 'Authorization': `Bearer ${tokens.access_token}` },
    })

    if (!userResponse.ok) {
      return c.redirect(`${config.clientUrl}?error=user_fetch_failed`)
    }

    const user = await userResponse.json()
    
    // Create session
    const sessionId = generateState()
    sessions.set(sessionId, { accessToken: tokens.access_token, user })
    
    // Redirect to game with session
    return c.redirect(`${config.clientUrl}?session=${sessionId}`)
  } catch (err) {
    console.error('OAuth error:', err)
    return c.redirect(`${config.clientUrl}?error=oauth_failed`)
  }
})

// Get current user (requires session)
app.get('/api/me', (c) => {
  const sessionId = c.req.header('X-Session-ID')
  
  if (!sessionId || !sessions.has(sessionId)) {
    return c.json({ error: 'Not authenticated' }, 401)
  }
  
  const session = sessions.get(sessionId)!
  return c.json({ user: session.user })
})

// Proxy GraphQL requests to Railway API
app.post('/api/graphql', async (c) => {
  const sessionId = c.req.header('X-Session-ID')
  
  if (!sessionId || !sessions.has(sessionId)) {
    return c.json({ error: 'Not authenticated' }, 401)
  }
  
  const session = sessions.get(sessionId)!
  const body = await c.req.json()
  
  try {
    const response = await fetch(config.railway.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    return c.json(data)
  } catch (err) {
    console.error('API proxy error:', err)
    return c.json({ error: 'API request failed' }, 500)
  }
})

// Mock endpoints for demo mode
app.get('/api/demo/projects', (c) => {
  return c.json({
    projects: [
      { id: 'demo-1', name: 'my-startup', description: 'Main product', serviceCount: 5 },
      { id: 'demo-2', name: 'side-project', description: 'Experiments', serviceCount: 2 },
      { id: 'demo-3', name: 'blog', description: 'Personal site', serviceCount: 1 },
    ]
  })
})

app.get('/api/demo/projects/:id', (c) => {
  const id = c.req.param('id')
  
  const projects: Record<string, any> = {
    'demo-1': {
      id: 'demo-1',
      name: 'my-startup',
      services: [
        { id: 's1', name: 'api', status: 'running', type: 'web' },
        { id: 's2', name: 'web', status: 'running', type: 'web' },
        { id: 's3', name: 'postgres', status: 'running', type: 'database' },
        { id: 's4', name: 'redis', status: 'sleeping', type: 'database' },
        { id: 's5', name: 'worker', status: 'building', type: 'worker' },
      ]
    },
    'demo-2': {
      id: 'demo-2',
      name: 'side-project',
      services: [
        { id: 's6', name: 'app', status: 'running', type: 'web' },
        { id: 's7', name: 'db', status: 'running', type: 'database' },
      ]
    },
    'demo-3': {
      id: 'demo-3',
      name: 'blog',
      services: [
        { id: 's8', name: 'ghost', status: 'crashed', type: 'web' },
      ]
    }
  }
  
  const project = projects[id]
  if (!project) {
    return c.json({ error: 'Project not found' }, 404)
  }
  
  return c.json({ project })
})

console.log(`🚂 Railway Game API starting...`)
console.log(`   Port: ${config.port}`)
console.log(`   Client: ${config.clientUrl}`)
console.log(`   OAuth: ${config.railway.clientId ? 'Configured ✓' : 'Not configured'}`)

serve({
  fetch: app.fetch,
  port: config.port,
})

console.log(`✅ Server running at http://localhost:${config.port}`)
