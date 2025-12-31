import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ProfilePage from './pages/ProfilePage'
import ResultsPage from './pages/ResultsPage'
import LLMGenerationPage from './pages/LLMGenerationPage'
import AIDescriptionsPage from './pages/AIDescriptionsPage'
import MetadataPreviewPage from './pages/MetadataPreviewPage'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/llm-generation" element={<LLMGenerationPage />} />
          <Route path="/ai-descriptions" element={<AIDescriptionsPage />} />
          <Route path="/preview" element={<MetadataPreviewPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
