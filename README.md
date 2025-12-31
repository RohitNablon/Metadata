# AutoMeta Frontend

Modern React UI for AutoMeta - Automatic Metadata Extraction Platform

## Features

- **Interactive Database Connection** - Connect to PostgreSQL, MySQL, or SQLite databases
- **Real-time Profiling** - Watch metadata extraction progress in real-time
- **Visual Analytics** - Rich visualizations of database schemas, relationships, and statistics
- **Query Log Analysis** - Discover hidden relationships from query logs
- **Export Options** - Download metadata as JSON or YAML

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **TailwindCSS** for styling
- **React Query** for data fetching and caching
- **Recharts** for data visualization
- **Lucide React** for icons
- **React Router** for navigation

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- Python backend running on `http://localhost:8000`

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

### Build

```bash
npm run build
```

## Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Layout.tsx
│   │   ├── DatabaseConnectionForm.tsx
│   │   ├── ProfilingOptionsForm.tsx
│   │   ├── ProfilingProgress.tsx
│   │   └── ...
│   ├── pages/              # Page components
│   │   ├── HomePage.tsx
│   │   ├── ProfilePage.tsx
│   │   └── ResultsPage.tsx
│   ├── lib/                # Utilities
│   │   └── api.ts          # API client
│   ├── types/              # TypeScript types
│   │   └── index.ts
│   ├── App.tsx             # Main app component
│   ├── main.tsx            # Entry point
│   └── index.css           # Global styles
├── public/                 # Static assets
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## API Integration

The frontend connects to the FastAPI backend at `/api`. See `src/lib/api.ts` for available endpoints:

- `POST /api/connection/test` - Test database connection
- `POST /api/connection/tables` - Get available tables
- `POST /api/profile/start` - Start profiling job
- `GET /api/profile/status/:jobId` - Get job status
- `GET /api/profile/result/:jobId` - Get profiling result
- `GET /api/profile/export/:jobId` - Export metadata

## Screens

### 1. Home Page
- Feature overview
- Getting started guide
- Research citation

### 2. Profile Database
- **Step 1**: Database connection form with test connection
- **Step 2**: Profiling options (sample size, query analysis, PII detection)
- **Step 3**: Real-time profiling progress with live updates

### 3. Results
- Summary statistics
- Table explorer with column details
- Relationship graph visualization
- Query patterns analysis
- PII detection results
- Export functionality

## Development Notes

### Styling

Using TailwindCSS with custom theme. Main colors:
- Primary: Blue (#3b82f6)
- Success: Green
- Error: Red
- Warning: Yellow

Dark mode supported via `dark:` variants.

### State Management

- React Query for server state
- React useState for local UI state
- Props drilling for now (can upgrade to Context/Redux if needed)

### Type Safety

Full TypeScript coverage with strict mode enabled. All API responses typed.

## Next Steps

1. Implement remaining components:
   - `ProfilingOptionsForm.tsx`
   - `ProfilingProgress.tsx`
   - `ResultsPage.tsx`
   - Visualization components

2. Build FastAPI backend to match API

3. Add authentication (optional)

4. Add metadata caching

5. Implement vector store integration UI

## License

Apache 2.0
