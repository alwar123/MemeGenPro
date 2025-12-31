# AI Assistant Instructions for Meme Generation Project

## Project Overview
This is a React-based meme generator application using Vite as the build tool. The app allows users to:
1. Create memes with custom text overlays
2. Choose from a library of meme templates via the imgflip API
3. Generate AI-powered images using Hugging Face's FLUX.1-dev model

## Architecture & Data Flow
- Frontend (`src/`): React application with two main components:
  - `App.jsx`: Root component
  - `Meme.jsx`: Main meme generation logic and UI
- Backend (`server.js`): Express server handling AI image generation requests
- Data flow: Frontend → Express Backend → Hugging Face API → Base64 Image Response

## Key Development Workflows

### Local Development
```bash
# Start frontend (Vite dev server)
npm run dev

# Start backend (required for AI generation)
node server.js
```

### Project Structure Conventions
- All React components use JSX extension (`.jsx`)
- Styles are component-scoped in corresponding CSS files
- Image handling supports both URLs and Base64 data

## Critical Integration Points

### Frontend-Backend Integration
- Backend runs on `http://localhost:5000`
- AI generation endpoint: `POST /generate`
- Error handling includes specific alerts for backend connectivity issues

### External APIs
1. Imgflip API
   - Endpoint: `https://api.imgflip.com/get_memes`
   - Used for fetching meme templates
   - No authentication required

2. Hugging Face API
   - Model: `black-forest-labs/FLUX.1-dev`
   - Requires Bearer token authentication
   - Returns binary image data (converted to Base64)

## State Management Patterns
- Uses React's `useState` for local state management
- Key state objects:
  ```javascript
  {
    meme: { topText, bottomText, imageUrl },
    allMemes: [{ url }],
    prompt: string
  }
  ```

## Important Notes
- The Hugging Face token in `server.js` must be configured before AI generation works
- React Compiler is intentionally disabled for better dev/build performance
- Backend CORS is enabled for local development