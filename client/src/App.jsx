import { Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import CreateContract from './pages/CreateContract'
import SignDocument from './pages/SignDocument'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="text-xl font-bold text-gray-800">
            KOL Sign Lite
          </Link>
          <nav className="space-x-4">
            <Link 
              to="/" 
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              Contracts
            </Link>
            <Link 
              to="/create" 
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Contract
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreateContract />} />
          <Route path="/create/:id" element={<CreateContract />} />
          <Route path="/sign/:token" element={<SignDocument />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
