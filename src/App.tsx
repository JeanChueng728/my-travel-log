import { useState, useCallback, useEffect, useRef } from 'react'
import { MapPin, Camera, Share2, Calendar, Heart, X, Search, Loader2, Film, Image as ImageIcon, LogIn, LogOut, MessageCircle, User, Trash2, Edit2, Send } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'

// Fix for default marker icons in Leaflet with React
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

interface Comment {
  id: number
  author: string
  content: string
  date: string
  isAdmin?: boolean
}

interface TravelPoint {
  id: number
  lat: number
  lng: number
  title: string
  description: string
  date: string
  isHub?: boolean
  mediaType?: 'image' | 'video'
}

interface TravelGuide {
  id: number
  title: string
  content: string
  location: string
  date: string
  tags: string[]
  imageUrl: string
  videoUrl?: string
  lat: number
  lng: number
  likes: number
  comments: Comment[]
}

interface SearchResult {
  display_name: string
  lat: string
  lon: string
}

interface UserSession {
  role: 'admin' | 'visitor'
  name: string
}

// Helper component to handle map clicks
function MapEvents({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// Component to fly to a location
function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom);
  }, [center, zoom, map]);
  return null;
}

function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'guides' | 'media'>('map')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isPickingOnMap, setIsPickingOnMap] = useState(false)
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false)
  const [activeGuide, setActiveGuide] = useState<TravelGuide | null>(null)
  
  const [session, setSession] = useState<UserSession>({ role: 'visitor', name: '访客' })
  const [loginPassword, setLoginPassword] = useState('')
  const [visitorName, setVisitorName] = useState('')
  const [newComment, setNewComment] = useState('')
  
  const [newGuide, setNewGuide] = useState({ 
    title: '', 
    content: '', 
    location: '', 
    tags: '', 
    lat: 22.5431, 
    lng: 114.0579,
    imageFile: null as File | null,
    videoFile: null as File | null
  })
  
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [mapCenter, setMapCenter] = useState<[number, number]>([22.5431, 114.0579])
  const [mapZoom, setMapZoom] = useState(9)
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  
  const [visitedPoints, setVisitedPoints] = useState<TravelPoint[]>([
    { id: 1, lat: 22.5431, lng: 114.0579, title: '深圳', description: '我的起点，每一场旅程的开端。', date: '2024-01-01', isHub: true },
    { id: 2, lat: 23.1787, lng: 113.2982, title: '广州白云山', description: '羊城第一秀，云雾缭绕。', date: '2024-02-15' },
    { id: 3, lat: 23.6333, lng: 113.8833, title: '广州石门国家森林公园', description: '原始次生林，四季如画。', date: '2024-03-20' },
  ])

  const [guides, setGuides] = useState<TravelGuide[]>([
    { 
      id: 1, 
      title: '白云山：在云端俯瞰羊城', 
      content: '清晨的白云山空气极佳，建议乘坐缆车上山，下山步行感受自然。摩星岭是最高点，可以看到最美的城市轮廓。', 
      location: '广州', 
      date: '2024-02-15', 
      tags: ['自然', '摄影'],
      imageUrl: 'https://images.unsplash.com/photo-1540324155974-7523202daa3f?auto=format&fit=crop&w=800&q=80',
      lat: 23.1787,
      lng: 113.2982,
      likes: 12,
      comments: [
        { id: 1, author: '摄影爱好者', content: '这里的云雾确实很美！', date: '2024-02-16' },
        { id: 2, author: 'Y.Z', content: '谢谢支持，建议清晨去。', date: '2024-02-16', isAdmin: true }
      ]
    },
    { 
      id: 2, 
      title: '石门国家森林公园：光影与自然的对话', 
      content: '这里是摄影师的天堂。原始次生林的光影变幻莫测，特别是在红叶季节。', 
      location: '广州', 
      date: '2024-03-20', 
      tags: ['光影', '森林'],
      imageUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80',
      lat: 23.6333,
      lng: 113.8833,
      likes: 8,
      comments: []
    },
    { 
      id: 3, 
      title: '深圳湾：现代都市的海岸线', 
      content: '从深圳湾公园出发，骑行到海上世界。现代化的建筑与自然的海岸线完美融合。', 
      location: '深圳', 
      date: '2024-01-01', 
      tags: ['城市', '骑行'],
      imageUrl: 'https://images.unsplash.com/photo-1547941126-3d5322b218b0?auto=format&fit=crop&w=800&q=80',
      lat: 22.5431,
      lng: 114.0579,
      likes: 24,
      comments: []
    },
  ])

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (session.role !== 'admin') return;
    
    if (isPickingOnMap) {
      setNewGuide(prev => ({ ...prev, lat, lng }))
      setIsPickingOnMap(false)
      setIsModalOpen(true)
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=zh`)
        .then(res => res.json())
        .then(data => {
          const name = data.display_name.split(',')[0] || data.display_name
          setNewGuide(prev => ({ ...prev, location: name }))
        })
        .catch(() => {})
      return
    }
    
    setNewGuide({ title: '', content: '', location: '', tags: '', lat, lng, imageFile: null, videoFile: null })
    setIsModalOpen(true)
    setSearchResults([])
    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=zh`)
      .then(res => res.json())
      .then(data => {
        const name = data.display_name.split(',')[0] || data.display_name
        setNewGuide(prev => ({ ...prev, location: name }))
      })
      .catch(() => {})
  }, [isPickingOnMap, session.role])

  const handleSearchLocation = async () => {
    if (!newGuide.location) return
    setIsSearching(true)
    setSearchResults([])
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(newGuide.location)}&accept-language=zh&limit=5`)
      const data = await res.json()
      if (data && data.length > 0) {
        setSearchResults(data)
      } else {
        alert('未找到该地址，请尝试更精确的描述')
      }
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setIsSearching(false)
    }
  }

  const selectSearchResult = (result: SearchResult) => {
    const newLat = parseFloat(result.lat)
    const newLng = parseFloat(result.lon)
    const shortName = result.display_name.split(',')[0]
    setNewGuide(prev => ({ ...prev, location: shortName, lat: newLat, lng: newLng }))
    setMapCenter([newLat, newLng])
    setMapZoom(15)
    setSearchResults([])
  }

  const handleAddGuide = (e: React.FormEvent) => {
    e.preventDefault()
    if (session.role !== 'admin') return;
    
    const id = Date.now()
    const date = new Date().toISOString().split('T')[0]
    
    const imageUrl = newGuide.imageFile ? URL.createObjectURL(newGuide.imageFile) : `https://picsum.photos/seed/${id}/800/600`
    const videoUrl = newGuide.videoFile ? URL.createObjectURL(newGuide.videoFile) : undefined
    
    const guide: TravelGuide = {
      id,
      title: newGuide.title,
      content: newGuide.content,
      location: newGuide.location,
      date,
      tags: newGuide.tags.split(',').map(t => t.trim()).filter(t => t),
      imageUrl,
      videoUrl,
      lat: newGuide.lat,
      lng: newGuide.lng,
      likes: 0,
      comments: []
    }
    
    const point: TravelPoint = {
      id,
      lat: newGuide.lat,
      lng: newGuide.lng,
      title: newGuide.location,
      description: newGuide.title,
      date,
      mediaType: videoUrl ? 'video' : 'image'
    }

    setGuides([guide, ...guides])
    setVisitedPoints([...visitedPoints, point])
    setNewGuide({ title: '', content: '', location: '', tags: '', lat: 22.5431, lng: 114.0579, imageFile: null, videoFile: null })
    setIsModalOpen(false)
    setActiveTab('guides')
  }

  const handleDeleteGuide = (id: number) => {
    if (session.role !== 'admin') return;
    if (window.confirm('确定要删除这条记录吗？')) {
      setGuides(guides.filter(g => g.id !== id))
      setVisitedPoints(visitedPoints.filter(p => p.id !== id))
    }
  }

  const handleLike = (id: number) => {
    setGuides(guides.map(g => g.id === id ? { ...g, likes: g.likes + 1 } : g))
  }

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeGuide || !newComment) return
    
    const author = session.role === 'admin' ? session.name : (visitorName || '匿名访客')
    const comment: Comment = {
      id: Date.now(),
      author,
      content: newComment,
      date: new Date().toISOString().split('T')[0],
      isAdmin: session.role === 'admin'
    }
    
    const updatedGuides = guides.map(g => 
      g.id === activeGuide.id ? { ...g, comments: [...g.comments, comment] } : g
    )
    
    setGuides(updatedGuides)
    setActiveGuide({ ...activeGuide, comments: [...activeGuide.comments, comment] })
    setNewComment('')
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin888'
    if (loginPassword === ADMIN_PASSWORD) { // 演示用简单密码
      setSession({ role: 'admin', name: 'Y.Z' })
      setIsLoginModalOpen(false)
      setLoginPassword('')
    } else {
      alert('密码错误')
    }
  }

  const handleLogout = () => {
    setSession({ role: 'visitor', name: '访客' })
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#2c2c2c] w-full flex flex-col font-sans selection:bg-[#e2dcd0]">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#eee] py-6 px-6 sm:px-12 sticky top-0 z-[1000]">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex flex-col">
            <h1 className="text-xl font-light tracking-[0.2em] uppercase text-[#1a1a1a] flex items-center gap-3">
              <Camera className="w-5 h-5 text-[#8b7e66]" />
              Visual Journey
            </h1>
            <span className="text-[10px] text-[#999] tracking-[0.3em] mt-1 ml-8 uppercase">Photographer's Diary</span>
          </div>
          <div className="flex items-center gap-6 sm:gap-12">
            {session.role === 'admin' && (
              <button 
                onClick={() => {
                  setNewGuide({ title: '', content: '', location: '', tags: '', lat: 22.5431, lng: 114.0579, imageFile: null, videoFile: null })
                  setIsModalOpen(true)
                  setSearchResults([])
                }}
                className="hidden sm:block text-xs tracking-widest uppercase border-b border-[#1a1a1a] pb-0.5 hover:text-[#8b7e66] hover:border-[#8b7e66] transition-all"
              >
                Post Story
              </button>
            )}
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end hidden sm:flex">
                <span className="text-[10px] tracking-widest uppercase text-[#1a1a1a] font-medium">{session.name}</span>
                <span className="text-[8px] tracking-[0.2em] uppercase text-[#999] italic">{session.role}</span>
              </div>
              {session.role === 'visitor' ? (
                <button 
                  onClick={() => setIsLoginModalOpen(true)}
                  className="p-2 rounded-full border border-[#eee] hover:bg-[#1a1a1a] hover:text-white transition-all group"
                  title="管理员登录"
                >
                  <LogIn className="w-4 h-4" />
                </button>
              ) : (
                <button 
                  onClick={handleLogout}
                  className="p-2 rounded-full border border-[#eee] hover:bg-red-500 hover:text-white transition-all group"
                  title="登出"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 sm:p-12">
        {/* Navigation Tabs */}
        <div className="flex justify-center gap-12 mb-16 border-b border-[#eee] pb-4">
          <button
            onClick={() => setActiveTab('map')}
            className={`text-xs tracking-[0.3em] uppercase pb-2 transition-all relative ${
              activeTab === 'map' ? 'text-[#1a1a1a] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[1px] after:bg-[#1a1a1a]' : 'text-[#999] hover:text-[#1a1a1a]'
            }`}
          >
            Trace
          </button>
          <button
            onClick={() => setActiveTab('guides')}
            className={`text-xs tracking-[0.3em] uppercase pb-2 transition-all relative ${
              activeTab === 'guides' ? 'text-[#1a1a1a] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[1px] after:bg-[#1a1a1a]' : 'text-[#999] hover:text-[#1a1a1a]'
            }`}
          >
            Narratives
          </button>
          <button
            onClick={() => setActiveTab('media')}
            className={`text-xs tracking-[0.3em] uppercase pb-2 transition-all relative ${
              activeTab === 'media' ? 'text-[#1a1a1a] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[1px] after:bg-[#1a1a1a]' : 'text-[#999] hover:text-[#1a1a1a]'
            }`}
          >
            Gallery
          </button>
        </div>

        {/* Tab Content */}
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
          {activeTab === 'map' && (
            <div className="space-y-8">
              <div className="bg-white p-2 rounded-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-[#eee] overflow-hidden relative">
                <div className="p-8 flex justify-between items-end">
                  <div>
                    <h2 className="text-2xl font-light text-[#1a1a1a] tracking-tight">Footprints of Light</h2>
                    <p className="text-[11px] text-[#999] tracking-[0.1em] mt-2 uppercase italic">Mapping the path since Shenzhen</p>
                  </div>
                  <div className="text-[10px] text-[#8b7e66] font-medium tracking-widest uppercase border border-[#8b7e66]/20 px-4 py-2 rounded-full">
                    {visitedPoints.length} Locations Discovered
                  </div>
                </div>
                <div className="rounded-md overflow-hidden grayscale hover:grayscale-0 transition-all duration-1000">
                  <MapContainer center={mapCenter} zoom={mapZoom} scrollWheelZoom={true} style={{ height: '600px', width: '100%' }}>
                    <ChangeView center={mapCenter} zoom={mapZoom} />
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                    />
                    <MapEvents onMapClick={handleMapClick} />
                    {visitedPoints.map((point) => (
                      <Marker key={point.id} position={[point.lat, point.lng]}>
                        <Popup className="photographer-popup">
                          <div className="p-3 min-w-[180px] bg-white">
                            <h3 className={`font-medium text-[#1a1a1a] text-sm mb-1 ${point.isHub ? 'flex items-center gap-2' : ''}`}>
                              {point.isHub && <div className="w-1.5 h-1.5 rounded-full bg-[#8b7e66]" />}
                              {point.title}
                            </h3>
                            <p className="text-[#666] text-[11px] leading-relaxed italic">{point.description}</p>
                            <div className="flex items-center gap-1.5 text-[9px] text-[#bbb] mt-4 border-t border-[#f5f5f5] pt-3 uppercase tracking-widest">
                              <Calendar className="w-2.5 h-2.5" />
                              Captured on {point.date}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                  </MapContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guides' && (
            <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-2">
              {guides.map((guide) => (
                <article key={guide.id} className="group bg-transparent overflow-hidden border-b border-[#f5f5f5] pb-12 last:border-0">
                  <div className="aspect-[16/10] overflow-hidden bg-[#eee] relative rounded-sm">
                    {guide.videoUrl ? (
                      <video 
                        src={guide.videoUrl} 
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000"
                        autoPlay muted loop
                      />
                    ) : (
                      <img 
                        src={guide.imageUrl} 
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000" 
                        alt={guide.title}
                      />
                    )}
                    <div className="absolute top-6 left-6 flex gap-3">
                      {guide.tags.map(tag => (
                        <span key={tag} className="bg-white/90 backdrop-blur px-3 py-1 text-[9px] font-bold text-[#1a1a1a] uppercase tracking-widest shadow-sm">{tag}</span>
                      ))}
                    </div>
                    {session.role === 'admin' && (
                      <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {/* Edit logic */}}
                          className="p-2 bg-white/90 backdrop-blur rounded-full text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white transition-all shadow-sm"
                          title="编辑"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleDeleteGuide(guide.id)}
                          className="p-2 bg-white/90 backdrop-blur rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                          title="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="py-8">
                    <div className="flex justify-between items-baseline mb-4">
                      <h3 className="text-xl font-light text-[#1a1a1a] group-hover:text-[#8b7e66] transition-colors tracking-tight">{guide.title}</h3>
                      <span className="text-[10px] text-[#bbb] tracking-widest uppercase">{guide.date}</span>
                    </div>
                    <p className="text-[#666] text-xs mb-8 line-clamp-3 leading-loose font-light">{guide.content}</p>
                    <div className="flex items-center justify-between pt-6 border-t border-[#eee]">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-[10px] text-[#999] uppercase tracking-[0.2em]">
                          <MapPin className="w-3 h-3 text-[#8b7e66]" />
                          {guide.location}
                        </div>
                        <button 
                          onClick={() => handleLike(guide.id)}
                          className="flex items-center gap-2 text-[10px] text-[#999] hover:text-red-500 transition-colors uppercase tracking-[0.2em]"
                        >
                          <Heart className={`w-3.5 h-3.5 ${guide.likes > 0 ? 'fill-red-500 text-red-500' : ''}`} />
                          {guide.likes} Likes
                        </button>
                        <button 
                          onClick={() => {
                            setActiveGuide(guide)
                            setIsCommentModalOpen(true)
                          }}
                          className="flex items-center gap-2 text-[10px] text-[#999] hover:text-[#1a1a1a] transition-colors uppercase tracking-[0.2em]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {guide.comments.length} Comments
                        </button>
                      </div>
                      <button className="text-[10px] text-[#1a1a1a] uppercase tracking-[0.3em] font-medium border-b border-transparent hover:border-[#1a1a1a] transition-all">Read More</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-16">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {guides.map((guide) => (
                  <div key={guide.id} className="aspect-[4/5] bg-[#eee] overflow-hidden relative group cursor-pointer border border-[#eee]">
                    {guide.videoUrl ? (
                      <video 
                        src={guide.videoUrl} 
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000"
                        muted loop
                      />
                    ) : (
                      <img 
                        src={guide.imageUrl} 
                        alt={guide.title} 
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-110"
                      />
                    )}
                    <div className="absolute inset-0 bg-[#1a1a1a]/40 opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-end p-6">
                      <p className="text-[9px] text-white tracking-[0.4em] uppercase mb-2">{guide.location}</p>
                      <p className="text-[11px] text-white/80 font-light tracking-wide italic">{guide.title}</p>
                    </div>
                  </div>
                ))}
                {/* Add some placeholders if not enough items */}
                {guides.length < 4 && [1, 2, 3, 4].slice(guides.length).map((i) => (
                  <div key={`p-${i}`} className="aspect-[4/5] bg-[#eee] overflow-hidden relative group cursor-pointer border border-[#eee]">
                    <img 
                      src={`https://images.unsplash.com/photo-${1500000000000 + i * 10000000}?auto=format&fit=crop&w=800&q=80`} 
                      alt="Travel memory" 
                      className="w-full h-full object-cover grayscale transition-all duration-1000 group-hover:scale-110"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Admin Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1a1a1a]/80 backdrop-blur-sm" onClick={() => setIsLoginModalOpen(false)}></div>
          <div className="relative bg-white w-full max-w-xs rounded-sm shadow-2xl p-8 animate-in fade-in zoom-in duration-500">
            <h2 className="text-sm font-light tracking-[0.3em] uppercase text-[#1a1a1a] mb-6 text-center">Admin Access</h2>
            <form onSubmit={handleLogin} className="space-y-6">
              <input 
                required
                type="password" 
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition text-center"
                placeholder="Password"
              />
              <button type="submit" className="w-full bg-[#1a1a1a] text-white py-3 text-[10px] font-bold tracking-[0.4em] uppercase hover:bg-[#8b7e66] transition shadow-lg">
                Authenticate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Comment Modal */}
      {isCommentModalOpen && activeGuide && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1a1a1a]/80 backdrop-blur-sm" onClick={() => setIsCommentModalOpen(false)}></div>
          <div className="relative bg-white w-full max-w-lg rounded-sm shadow-2xl p-8 animate-in fade-in zoom-in duration-500 max-h-[80vh] flex flex-col">
            <button onClick={() => setIsCommentModalOpen(false)} className="absolute top-6 right-6 text-[#999] hover:text-[#1a1a1a]">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-light tracking-[0.2em] uppercase text-[#1a1a1a] mb-6">Interaction / {activeGuide.location}</h2>
            
            <div className="flex-1 overflow-y-auto space-y-6 mb-8 pr-2">
              {activeGuide.comments.length === 0 ? (
                <p className="text-[10px] text-[#bbb] italic uppercase tracking-widest text-center py-8">No narratives yet. Be the first.</p>
              ) : (
                activeGuide.comments.map(comment => (
                  <div key={comment.id} className={`flex flex-col ${comment.isAdmin ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[9px] font-bold tracking-widest uppercase ${comment.isAdmin ? 'text-[#8b7e66]' : 'text-[#1a1a1a]'}`}>
                        {comment.author} {comment.isAdmin && '• AUTHOR'}
                      </span>
                      <span className="text-[8px] text-[#bbb]">{comment.date}</span>
                    </div>
                    <div className={`px-4 py-3 rounded-sm text-[11px] font-light leading-relaxed max-w-[85%] ${comment.isAdmin ? 'bg-[#f5f2ed] text-[#555]' : 'bg-[#fafafa] border border-[#eee] text-[#666]'}`}>
                      {comment.content}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="space-y-4 pt-4 border-t border-[#eee]">
              {session.role === 'visitor' && (
                <div className="flex items-center gap-2 bg-[#fafafa] px-3 py-2 border-b border-[#eee]">
                  <User className="w-3 h-3 text-[#999]" />
                  <input 
                    type="text" 
                    value={visitorName}
                    onChange={e => setVisitorName(e.target.value)}
                    placeholder="Your Nickname"
                    className="flex-1 bg-transparent text-[10px] outline-none tracking-wider"
                  />
                </div>
              )}
              <div className="flex gap-2">
                <input 
                  required
                  type="text" 
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  className="flex-1 bg-[#fafafa] px-4 py-3 text-[11px] border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition"
                  placeholder="Share your thoughts..."
                />
                <button type="submit" className="p-3 bg-[#1a1a1a] text-white hover:bg-[#8b7e66] transition shadow-md">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Story Modal (Admin Only) */}
      {isModalOpen && !isPickingOnMap && session.role === 'admin' && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1a1a1a]/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-white w-full max-w-lg rounded-sm shadow-2xl p-12 animate-in fade-in zoom-in duration-500 overflow-y-auto max-h-[90vh]">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-8 right-8 text-[#999] hover:text-[#1a1a1a] transition-colors">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-light tracking-[0.2em] uppercase text-[#1a1a1a] mb-8">New Entry</h2>
            <form onSubmit={handleAddGuide} className="space-y-6">
              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#999] mb-2">Title</label>
                <input 
                  required
                  type="text" 
                  value={newGuide.title}
                  onChange={e => setNewGuide({...newGuide, title: e.target.value})}
                  className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition"
                  placeholder="The name of your narrative"
                />
              </div>
              
              <div className="relative">
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#999] mb-2">Location</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      required
                      type="text" 
                      value={newGuide.location}
                      onChange={e => setNewGuide({...newGuide, location: e.target.value})}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleSearchLocation())}
                      className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition pr-10"
                      placeholder="Type specific address or click map"
                    />
                    <button 
                      type="button"
                      onClick={handleSearchLocation}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#1a1a1a]"
                    >
                      {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPickingOnMap(true)
                      setIsModalOpen(false)
                    }}
                    title="从地图上点选"
                    className="flex items-center justify-center w-10 border-b border-[#eee] hover:border-[#1a1a1a] transition-all"
                  >
                    <MapPin className="w-4 h-4 text-[#8b7e66]" />
                  </button>
                </div>
                {searchResults.length > 0 && (
                  <div className="absolute z-[2001] w-full bg-white shadow-2xl border border-[#eee] mt-1 max-h-48 overflow-y-auto">
                    {searchResults.map((res, i) => (
                      <div
                        key={i}
                        onClick={() => selectSearchResult(res)}
                        className="w-full text-left px-4 py-3 text-[11px] hover:bg-[#faf9f6] border-b border-[#f5f5f5] last:border-0 cursor-pointer transition-colors"
                      >
                        {res.display_name}
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[9px] text-[#bbb] mt-2 italic uppercase tracking-wider">
                  Coordinates: {newGuide.lat.toFixed(4)}, {newGuide.lng.toFixed(4)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#999] mb-2">Media Upload</label>
                  <div className="flex gap-4">
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex-1 flex flex-col items-center justify-center p-4 border border-dashed rounded-sm transition-all ${newGuide.imageFile ? 'border-[#8b7e66] bg-[#8b7e66]/5' : 'border-[#eee] hover:border-[#1a1a1a]'}`}
                    >
                      <ImageIcon className={`w-4 h-4 mb-2 ${newGuide.imageFile ? 'text-[#8b7e66]' : 'text-[#999]'}`} />
                      <span className="text-[8px] uppercase tracking-widest text-[#999]">Photo</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        ref={fileInputRef} 
                        onChange={e => setNewGuide(prev => ({ ...prev, imageFile: e.target.files?.[0] || null }))}
                      />
                    </button>
                    <button 
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className={`flex-1 flex flex-col items-center justify-center p-4 border border-dashed rounded-sm transition-all ${newGuide.videoFile ? 'border-[#8b7e66] bg-[#8b7e66]/5' : 'border-[#eee] hover:border-[#1a1a1a]'}`}
                    >
                      <Film className={`w-4 h-4 mb-2 ${newGuide.videoFile ? 'text-[#8b7e66]' : 'text-[#999]'}`} />
                      <span className="text-[8px] uppercase tracking-widest text-[#999]">Video</span>
                      <input 
                        type="file" 
                        accept="video/*" 
                        className="hidden" 
                        ref={videoInputRef} 
                        onChange={e => setNewGuide(prev => ({ ...prev, videoFile: e.target.files?.[0] || null }))}
                      />
                    </button>
                  </div>
                  {(newGuide.imageFile || newGuide.videoFile) && (
                    <p className="text-[8px] text-[#8b7e66] mt-2 uppercase tracking-widest italic">
                      Files ready for commit
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#999] mb-2">Keywords</label>
                  <input 
                    type="text" 
                    value={newGuide.tags}
                    onChange={e => setNewGuide({...newGuide, tags: e.target.value})}
                    className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition"
                    placeholder="Nature, Shadow..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#999] mb-2">The Story</label>
                <textarea 
                  required
                  rows={3}
                  value={newGuide.content}
                  onChange={e => setNewGuide({...newGuide, content: e.target.value})}
                  className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none transition resize-none"
                  placeholder="Describe the light and shadows..."
                ></textarea>
              </div>
              <button type="submit" className="w-full bg-[#1a1a1a] text-white py-4 text-[10px] font-bold tracking-[0.4em] uppercase hover:bg-[#8b7e66] transition shadow-xl mt-4">
                Commit to Journey
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Map Picking Hint */}
      {isPickingOnMap && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[3000] bg-[#1a1a1a] text-white px-8 py-4 rounded-full shadow-2xl animate-bounce flex items-center gap-3">
          <MapPin className="w-5 h-5 text-[#8b7e66]" />
          <span className="text-xs uppercase tracking-[0.2em]">请在地图上点击选择具体地址</span>
          <button 
            onClick={() => {
              setIsPickingOnMap(false)
              setIsModalOpen(true)
            }}
            className="ml-4 text-[#999] hover:text-white border-l border-white/20 pl-4 text-[10px] uppercase"
          >
            取消
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white py-16 border-t border-[#eee] mt-24">
        <div className="max-w-7xl mx-auto px-12 flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex flex-col items-center md:items-start gap-4">
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-[#8b7e66]" />
              <span className="font-light tracking-[0.3em] uppercase text-sm">Visual Journey</span>
            </div>
            <p className="text-[10px] text-[#bbb] tracking-widest uppercase italic">Capturing the unseen, remembering the felt.</p>
          </div>
          <p className="text-[#bbb] text-[9px] tracking-[0.3em] uppercase">© 2026 Crafted for the Aesthetic Eye | Collaboration with AI</p>
          <div className="flex gap-8">
            <div className="text-[#999] hover:text-[#1a1a1a] transition-colors cursor-pointer"><Heart className="w-4 h-4" /></div>
            <div className="text-[#999] hover:text-[#1a1a1a] transition-colors cursor-pointer"><Share2 className="w-4 h-4" /></div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
