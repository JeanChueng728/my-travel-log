import { useState } from 'react'
import { MapPin, Camera, Calendar, Heart, X, Search, Loader2, Film, Image as ImageIcon, LogIn, LogOut, MessageCircle, User, Trash2, Edit2, Send, CheckCircle2, Clock, Plus, FolderOpen, Map as MapIcon, ChevronLeft, ChevronRight, Settings, ImagePlus, Link2, Upload, Video, Maximize2 } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'

// Fix for default marker icons
const CustomIcon = L.divIcon({
  className: 'custom-div-icon',
  html: '<div style="font-size: 32px; text-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">🧑‍🤝‍🧑</div>',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
})

L.Marker.prototype.options.icon = CustomIcon

interface Comment {
  id: number
  author: string
  content: string
  date: string
  isAdmin?: boolean
}

interface MediaItem {
  id: number
  type: 'photo' | 'video'
  url: string
  isCover?: boolean
}

interface Spot {
  id: number
  title: string
  description: string
  date: string
  lat: number
  lng: number
  media: MediaItem[]
  tags: string[]
  likes: number
  comments: Comment[]
}

interface Day {
  id: number
  dayNumber: number
  date: string
  title: string
  spots: Spot[]
}

interface Trip {
  id: number
  title: string
  startDate: string
  endDate: string
  coverUrl: string
  days: Day[]
}

interface UserSession {
  role: 'admin' | 'visitor'
  name: string
}

const initialTrips: Trip[] = [
  {
    id: 1,
    title: "广西秘境之旅",
    startDate: "2024-04-05",
    endDate: "2024-04-07",
    coverUrl: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80",
    days: [
      {
        id: 101,
        dayNumber: 1,
        date: "2024-04-05",
        title: "Day 1: 南宁·绿意",
        spots: [
          {
            id: 1001,
            title: "青秀山",
            description: "邕城之巅，绿意盎然。登龙象塔，俯瞰邕江，城市与自然的完美交融。",
            date: "2024-04-05",
            lat: 22.8090,
            lng: 108.3700,
            media: [
              { id: 100101, type: 'photo', url: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=80", isCover: true },
              { id: 100102, type: 'photo', url: "https://images.unsplash.com/photo-1523712999610-f77fbcfc3843?auto=format&fit=crop&w=800&q=80" },
              { id: 100103, type: 'photo', url: "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=800&q=80" },
              { id: 100104, type: 'video', url: "https://www.w3schools.com/html/mov_bbb.mp4" }
            ],
            tags: ["自然", "山景"],
            likes: 24,
            comments: []
          },
          {
            id: 1002,
            title: "三街两巷",
            description: "青石板路，骑楼林立。傍晚时分，光影婆娑，人间烟火气最抚凡人心。",
            date: "2024-04-05",
            lat: 22.8150,
            lng: 108.3200,
            media: [
              { id: 100201, type: 'photo', url: "https://images.unsplash.com/photo-1480796927426-f609979314bd?auto=format&fit=crop&w=800&q=80", isCover: true },
              { id: 100202, type: 'photo', url: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=800&q=80" }
            ],
            tags: ["人文", "夜景"],
            likes: 18,
            comments: []
          }
        ]
      }
    ]
  }
]

function App() {
  const [activeTab, setActiveTab] = useState<'trips' | 'map' | 'gallery' | 'studio'>('map')
  const [activeTripId, setActiveTripId] = useState<number>(1)
  const [trips, setTrips] = useState<Trip[]>(initialTrips)
  
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [session, setSession] = useState<UserSession>({ role: 'visitor', name: '访客' })
  const [loginPassword, setLoginPassword] = useState('')
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' } | null>(null)

  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editingContext, setEditingContext] = useState<{ tripId: number, dayId: number, spot: Spot } | null>(null)
  const [editForm, setEditForm] = useState<any>({})
  const [editMediaList, setEditMediaList] = useState<MediaItem[]>([])
  const [showPickerMap, setShowPickerMap] = useState(false)
  const [newMediaUrl, setNewMediaUrl] = useState('')
  
  const [isCreateSpotOpen, setIsCreateSpotOpen] = useState(false)
  const [createSpotForm, setCreateSpotForm] = useState<any>({
    tripId: 1,
    dayId: 101,
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    lat: 22.8090,
    lng: 108.3700,
    tags: ''
  })
  const [createSpotMedia, setCreateSpotMedia] = useState<MediaItem[]>([])
  const [createSpotMediaUrl, setCreateSpotMediaUrl] = useState('')
  const [showCreatePickerMap, setShowCreatePickerMap] = useState(false)

  const [isCreateTripOpen, setIsCreateTripOpen] = useState(false)
  const [createTripForm, setCreateTripForm] = useState<any>({
    title: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  })

  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [lightboxItems, setLightboxItems] = useState<Array<{media: MediaItem, spot: Spot, tripTitle: string}>>([])
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const activeTrip = trips.find(t => t.id === activeTripId)
  
  const allSpots: Array<{ spot: Spot, trip: Trip }> = trips.flatMap(trip => 
    trip.days.flatMap(day => 
      day.spots.map(spot => ({ spot, trip }))
    )
  )
  
  const galleryItems = allSpots.flatMap(({ spot, trip }) => 
    spot.media.map(media => ({ 
      media, 
      spot, 
      tripTitle: trip.title,
      tripId: trip.id
    }))
  )
  
  const mapCenter: [number, number] = [25.0, 110.0]

  const showNotification = (msg: string, type: 'success' | 'warning' = 'success') => {
    setNotification({ message: msg, type })
    setTimeout(() => setNotification(null), 4000)
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin888'
    if (loginPassword === ADMIN_PASSWORD) {
      setSession({ role: 'admin', name: 'Y.Z' })
      setIsLoginModalOpen(false)
      setLoginPassword('')
      showNotification('欢迎回来，摄影师')
    } else {
      alert('密码错误')
    }
  }

  const handleLogout = () => {
    setSession({ role: 'visitor', name: '访客' })
    showNotification('已退出管理员模式')
  }

  const openEditor = (spot: Spot, tripId: number) => {
    if (session.role !== 'admin') return
    let dayId = 0
    const trip = trips.find(t => t.id === tripId)!
    trip.days.forEach(d => {
      if (d.spots.find(s => s.id === spot.id)) dayId = d.id
    })
    
    setEditingContext({ tripId, dayId, spot })
    setEditForm({
      title: spot.title,
      description: spot.description,
      date: spot.date,
      lat: spot.lat,
      lng: spot.lng,
      tags: spot.tags.join(', ')
    })
    setEditMediaList([...spot.media])
    setShowPickerMap(false)
    setNewMediaUrl('')
    setIsEditorOpen(true)
  }

  const saveEditor = () => {
    if (!editingContext) return
    const newTrips = trips.map(trip => {
      if (trip.id !== editingContext.tripId) return trip
      return {
        ...trip,
        days: trip.days.map(day => {
          if (day.id !== editingContext.dayId) return day
          return {
            ...day,
            spots: day.spots.map(spot => {
              if (spot.id !== editingContext.spot.id) return spot
              return {
                ...spot,
                ...editForm,
                tags: editForm.tags.split(',').map((t:string) => t.trim()).filter(Boolean),
                media: editMediaList
              }
            })
          }
        })
      }
    })
    setTrips(newTrips)
    setIsEditorOpen(false)
    setEditingContext(null)
    setShowPickerMap(false)
    showNotification('已保存更改')
  }

  const addMediaFromInput = () => {
    if (!newMediaUrl.trim()) {
      showNotification('请输入链接', 'warning')
      return
    }
    const newItem: MediaItem = {
      id: Date.now(),
      type: 'photo',
      url: newMediaUrl
    }
    setEditMediaList([...editMediaList, newItem])
    setNewMediaUrl('')
    showNotification('已添加媒体')
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    
    const newItems: MediaItem[] = []
    let fileCount = 0
    
    files.forEach(file => {
      const isVideo = file.type.startsWith('video/')
      const isImage = file.type.startsWith('image/')
      
      if (isImage || isVideo) {
        const localUrl = URL.createObjectURL(file)
        newItems.push({
          id: Date.now() + fileCount++,
          type: isVideo ? 'video' : 'photo',
          url: localUrl
        })
      }
    })
    
    if (newItems.length > 0) {
      setEditMediaList([...editMediaList, ...newItems])
      showNotification(`已添加 ${newItems.length} 个媒体`)
    }
    
    e.target.value = ''
  }

  const removeMediaFromEditor = (id: number) => {
    setEditMediaList(editMediaList.filter(m => m.id !== id))
  }

  const handleDeleteSpot = (tripId: number, dayId: number, spotId: number) => {
    if (session.role !== 'admin' || !window.confirm('确定要删除这个地点吗？')) return
    const newTrips = trips.map(trip => {
      if (trip.id !== tripId) return trip
      return {
        ...trip,
        days: trip.days.map(day => {
          if (day.id !== dayId) return day
          return { ...day, spots: day.spots.filter(s => s.id !== spotId) }
        })
      }
    })
    setTrips(newTrips)
    showNotification('已删除')
  }

  const openLightbox = (index: number) => {
    setLightboxItems(galleryItems)
    setLightboxIndex(index)
    setIsLightboxOpen(true)
  }

  const lightboxPrev = (e: React.MouseEvent) => {
    e.stopPropagation()
    setLightboxIndex((prev) => (prev - 1 + lightboxItems.length) % lightboxItems.length)
  }
  const lightboxNext = (e: React.MouseEvent) => {
    e.stopPropagation()
    setLightboxIndex((prev) => (prev + 1) % lightboxItems.length)
  }

  // Create Spot 相关
  const handleCreateSpotFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    
    const newItems: MediaItem[] = []
    let fileCount = 0
    
    files.forEach(file => {
      const isVideo = file.type.startsWith('video/')
      const localUrl = URL.createObjectURL(file)
      newItems.push({ id: Date.now() + fileCount++, type: isVideo ? 'video' : 'photo', url: localUrl })
    })
    
    setCreateSpotMedia([...createSpotMedia, ...newItems])
    showNotification(`已添加 ${newItems.length} 个媒体`)
    e.target.value = ''
  }
  const addCreateSpotMediaFromUrl = () => {
    if (!createSpotMediaUrl.trim()) return
    const newItem: MediaItem = { id: Date.now(), type: 'photo', url: createSpotMediaUrl }
    setCreateSpotMedia([...createSpotMedia, newItem])
    setCreateSpotMediaUrl('')
    showNotification('已添加媒体')
  }
  const saveCreateSpot = () => {
    if (!createSpotForm.title) {
      showNotification('请填写标题', 'warning')
      return
    }
    
    const newSpot: Spot = {
      id: Date.now(),
      title: createSpotForm.title,
      description: createSpotForm.description,
      date: createSpotForm.date,
      lat: createSpotForm.lat,
      lng: createSpotForm.lng,
      media: createSpotMedia,
      tags: createSpotForm.tags.split(',').map((t:string) => t.trim()).filter(Boolean),
      likes: 0,
      comments: []
    }

    const newTrips = trips.map(trip => {
      if (trip.id !== createSpotForm.tripId) return trip
      return {
        ...trip,
        days: trip.days.map(day => {
          if (day.id !== createSpotForm.dayId) return day
          return { ...day, spots: [...day.spots, newSpot] }
        })
      }
    })
    
    setTrips(newTrips)
    setIsCreateSpotOpen(false)
    setShowCreatePickerMap(false)
    setCreateSpotForm({ tripId: 1, dayId: 101, title: '', description: '', date: new Date().toISOString().split('T')[0], lat: 22.8090, lng: 108.3700, tags: '' })
    setCreateSpotMedia([])
    showNotification('新地点已添加')
  }

  // Create Trip 相关
  const saveCreateTrip = () => {
    if (!createTripForm.title) {
      showNotification('请填写旅程名称', 'warning')
      return
    }

    const newTrip: Trip = {
      id: Date.now(),
      title: createTripForm.title,
      startDate: createTripForm.startDate,
      endDate: createTripForm.endDate,
      coverUrl: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
      days: [
        {
          id: Date.now() + 1,
          dayNumber: 1,
          date: createTripForm.startDate,
          title: "Day 1",
          spots: []
        }
      ]
    }

    setTrips([...trips, newTrip])
    setIsCreateTripOpen(false)
    setCreateTripForm({ title: '', startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] })
    showNotification('新旅程已创建')
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#2c2c2c] w-full flex flex-col font-sans">
      {notification && (
        <div className={`fixed top-6 right-6 z-[1000] px-6 py-4 rounded-sm shadow-lg border-l-4 ${notification.type === 'success' ? 'bg-white border-[#8b7e66]' : 'bg-amber-50 border-amber-400'}`}>
          <p className="text-xs tracking-wider uppercase font-medium">{notification.message}</p>
        </div>
      )}

      <header className="sticky top-0 z-50 bg-[#faf9f6]/95 backdrop-blur-md border-b border-[#e6e4df]">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-[#1a1a1a] flex items-center justify-center rounded-sm overflow-hidden">
                  <Camera className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-light tracking-[0.3em] uppercase">Our Journeys</h1>
                  <p className="text-[10px] text-[#999] tracking-[0.4em] uppercase mt-1">Archive of Light & Salt</p>
                </div>
              </div>
            </div>

            <nav className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-end">
              <div className="flex gap-4 md:gap-6">
                {[ 
                  { id: 'map', label: 'Trace' },
                  { id: 'trips', label: 'Collections' }, 
                  { id: 'gallery', label: 'Gallery' },
                  ...(session.role === 'admin' ? [{ id: 'studio', label: 'Studio' }] : [])
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`text-[10px] tracking-[0.4em] uppercase relative py-2 transition-all ${
                      activeTab === tab.id 
                        ? 'text-[#1a1a1a] font-bold' 
                        : 'text-[#999] hover:text-[#1a1a1a]'
                    }`}
                  >
                    {tab.label}
                    {activeTab === tab.id && (
                      <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#8b7e66]" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4">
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
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-8">
          
          {/* 1. MAP - 纯展示 */}
          {activeTab === 'map' && (
            <div className="space-y-8">
              <div className="h-[65vh] w-full rounded-sm overflow-hidden shadow-sm border border-[#eee] bg-white">
                <MapContainer center={mapCenter} zoom={5} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                  {allSpots.map(({ spot, trip }) => (
                    <Marker key={spot.id} position={[spot.lat, spot.lng]}>
                      <Popup>
                        <div className="p-1 min-w-[200px]">
                          <h3 className="font-bold text-sm mb-1">{spot.title}</h3>
                          <p className="text-xs text-[#8b7e66] mb-2 font-medium uppercase">{trip.title}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
            </div>
          )}

          {/* 2. COLLECTIONS - 纯展示 */}
          {activeTab === 'trips' && activeTrip && (
            <div className="space-y-12">
              <div className="border-b border-[#eee] pb-12">
                <div className="flex flex-wrap gap-2 mb-8">
                   {trips.map(trip => (
                     <button
                       key={trip.id}
                       onClick={() => setActiveTripId(trip.id)}
                       className={`px-6 py-3 border rounded-sm text-[10px] uppercase tracking-[0.3em] transition-all ${
                         activeTripId === trip.id ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white' : 'border-[#ddd] bg-white'
                       }`}
                     >
                       {trip.title}
                     </button>
                   ))}
                </div>
              </div>

              <div className="space-y-16">
                {activeTrip.days.map((day) => (
                  <div key={day.id} className="flex gap-8">
                    <div className="hidden md:flex flex-col items-center w-20 flex-shrink-0">
                      <div className="w-12 h-12 rounded-full border-2 border-[#8b7e66] flex items-center justify-center bg-white z-10 shadow-sm">
                        <span className="text-xs font-bold text-[#8b7e66]">D{day.dayNumber}</span>
                      </div>
                      <div className="w-0.5 h-full bg-[#eee] mt-2" />
                    </div>

                    <div className="flex-1 space-y-8">
                      <h3 className="text-xl font-light">{day.title}</h3>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {day.spots.map((spot) => (
                          <div key={spot.id} className="group bg-white border border-[#eee] rounded-sm shadow-sm">
                            <SpotMediaCarousel spot={spot} />
                            <div className="p-6">
                              <div className="flex justify-between items-center mb-2">
                                <h4 className="font-medium text-sm tracking-tight">{spot.title}</h4>
                                {spot.date && <span className="text-[10px] text-[#999] font-mono">{spot.date}</span>}
                              </div>
                              <p className="text-[#666] text-xs leading-relaxed">{spot.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. GALLERY - 纯展示 */}
          {activeTab === 'gallery' && (
            <div className="space-y-8">
              <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
                {galleryItems.map((item, index) => (
                   <div key={`${item.spot.id}-${item.media.id}`} className="break-inside-avoid bg-white border border-[#eee] shadow-sm group overflow-hidden relative cursor-pointer" onClick={() => openLightbox(index)}>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center pointer-events-none">
                         <Maximize2 className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 drop-shadow-lg transition-all" />
                      </div>

                      {item.media.type === 'video' ? (
                         <video src={item.media.url} className="w-full" muted loop playsInline autoPlay />
                      ) : (
                         <img src={item.media.url} alt={item.spot.title} className="w-full grayscale group-hover:grayscale-0 transition-all duration-700" />
                      )}
                      <div className="p-4">
                         <h4 className="text-sm font-medium">{item.spot.title}</h4>
                         <p className="text-[10px] text-[#8b7e66] uppercase tracking-widest font-bold mt-1">{item.tripTitle}</p>
                      </div>
                   </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. STUDIO - 完整管理 */}
          {activeTab === 'studio' && session.role === 'admin' && (
            <div className="space-y-12">
              <div className="flex justify-between items-end">
                <div>
                   <h2 className="text-2xl font-light tracking-tight">Studio Dashboard</h2>
                   <p className="text-[#999] text-sm mt-2">在此管理您的所有旅程数据。</p>
                </div>
                <div className="flex gap-3">
                   <button
                     onClick={() => setIsCreateTripOpen(true)}
                     className="flex items-center gap-2 px-4 py-2 border border-[#1a1a1a] text-[10px] uppercase tracking-wider hover:bg-[#1a1a1a] hover:text-white transition"
                   >
                     <FolderOpen className="w-3.5 h-3.5" /> New Trip
                   </button>
                   <button
                     onClick={() => setIsCreateSpotOpen(true)}
                     className="flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] text-white text-[10px] uppercase tracking-wider hover:bg-[#8b7e66] transition"
                   >
                     <Plus className="w-3.5 h-3.5" /> Add Spot
                   </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {trips.map(trip => (
                  <div key={trip.id} className="bg-white p-8 border border-[#eee] rounded-sm shadow-sm">
                    <h3 className="text-lg font-medium mb-4">{trip.title}</h3>
                    <div className="space-y-4">
                      {trip.days.map(day => (
                        <div key={day.id} className="border-l-2 border-[#8b7e66] pl-4">
                          <p className="text-sm font-medium mb-2">{day.title}</p>
                          <div className="space-y-2">
                            {day.spots.map(spot => (
                              <div key={spot.id} className="flex justify-between items-center text-sm gap-4">
                                <span className="text-[#666] truncate">{spot.title}</span>
                                <div className="flex gap-2">
                                  <button 
                                    onClick={() => openEditor(spot, trip.id)}
                                    className="text-[#8b7e66] text-xs hover:text-[#1a1a1a]"
                                  >
                                    Edit
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteSpot(trip.id, day.id, spot.id)}
                                    className="text-red-500 text-xs hover:text-red-700"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>

      {/* 灯箱 */}
      {isLightboxOpen && lightboxItems[lightboxIndex] && (
        <div className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center p-4" onClick={() => setIsLightboxOpen(false)}>
          <button onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(false); }} className="absolute top-6 right-6 text-white/80 hover:text-white transition">
             <X className="w-8 h-8" />
          </button>
          <button onClick={lightboxPrev} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white transition p-2">
            <ChevronLeft className="w-10 h-10" />
          </button>
          <button onClick={lightboxNext} className="absolute right-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white transition p-2">
            <ChevronRight className="w-10 h-10" />
          </button>
          <div className="max-w-6xl max-h-[80vh] relative" onClick={(e) => e.stopPropagation()}>
            {lightboxItems[lightboxIndex].media.type === 'video' ? (
               <video src={lightboxItems[lightboxIndex].media.url} className="max-h-[80vh] max-w-full" controls autoPlay />
            ) : (
               <img src={lightboxItems[lightboxIndex].media.url} alt="" className="max-h-[80vh] max-w-full object-contain" />
            )}
          </div>
          <div className="absolute bottom-8 text-center text-white/90">
             <p className="text-sm font-medium">{lightboxItems[lightboxIndex].spot.title}</p>
             <p className="text-xs uppercase tracking-widest text-white/60 mt-1">{lightboxItems[lightboxIndex].tripTitle} • {lightboxIndex + 1} / {lightboxItems.length}</p>
          </div>
        </div>
      )}

      {/* 登录弹窗 */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1a1a1a]/80 backdrop-blur-sm" onClick={() => setIsLoginModalOpen(false)}></div>
          <div className="relative bg-white w-full max-w-xs rounded-sm shadow-2xl p-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-light tracking-[0.3em] uppercase text-[#1a1a1a] mb-6 text-center">Admin Access</h2>
            <form onSubmit={handleLogin} className="space-y-6">
              <input 
                required
                type="password" 
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full bg-[#fafafa] px-4 py-3 text-xs border-b border-[#eee] focus:border-[#1a1a1a] outline-none text-center"
                placeholder="Password"
              />
              <button type="submit" className="w-full bg-[#1a1a1a] text-white py-3 text-[10px] font-bold tracking-[0.4em] uppercase">
                Authenticate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 编辑器弹窗 */}
      {isEditorOpen && editingContext && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-[#1a1a1a]/90 backdrop-blur-md" onClick={(e) => { e.stopPropagation(); setIsEditorOpen(false); setShowPickerMap(false); }}></div>
          <div className="relative bg-white w-full max-w-5xl rounded-sm shadow-2xl my-8 max-h-[95vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-[#eee] px-8 py-6 flex justify-between items-center z-10">
               <h2 className="text-sm font-light tracking-[0.3em] uppercase">Edit Spot</h2>
               <button onClick={() => { setIsEditorOpen(false); setShowPickerMap(false); }} className="p-2 hover:bg-[#faf9f6] rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-8 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-8">
                   <div>
                      <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Title</label>
                      <input 
                        value={editForm.title}
                        onChange={e => setEditForm({...editForm, title: e.target.value})}
                        className="w-full bg-[#fafafa] px-4 py-3 text-sm border border-[#eee] focus:border-[#1a1a1a] outline-none"
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Date Shot</label>
                        <input 
                          type="date"
                          value={editForm.date}
                          onChange={e => setEditForm({...editForm, date: e.target.value})}
                          className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Tags</label>
                        <input value={editForm.tags} onChange={e => setEditForm({...editForm, tags: e.target.value})} className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none" placeholder="tag1, tag2" />
                      </div>
                   </div>

                   <div>
                      <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Description</label>
                      <textarea 
                        value={editForm.description}
                        onChange={e => setEditForm({...editForm, description: e.target.value})}
                        rows={4}
                        className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] focus:border-[#1a1a1a] outline-none resize-none"
                      />
                   </div>

                   <div className="space-y-4">
                     <div className="flex items-center justify-between">
                       <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999]">Location</label>
                       <button
                         type="button"
                         onClick={() => setShowPickerMap(!showPickerMap)}
                         className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#8b7e66] hover:text-[#1a1a1a] transition"
                       >
                         <MapPin className="w-3.5 h-3.5" />
                         Pick on Map
                       </button>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Lat</label>
                         <input
                           type="number"
                           step="0.000001"
                           value={Number.isFinite(editForm.lat) ? editForm.lat : 0}
                           onChange={e => setEditForm({ ...editForm, lat: Number(e.target.value) })}
                           className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                         />
                       </div>
                       <div>
                         <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Lng</label>
                         <input
                           type="number"
                           step="0.000001"
                           value={Number.isFinite(editForm.lng) ? editForm.lng : 0}
                           onChange={e => setEditForm({ ...editForm, lng: Number(e.target.value) })}
                           className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                         />
                       </div>
                     </div>
                     {showPickerMap && (
                       <div className="h-56 w-full rounded-sm overflow-hidden border border-[#eee] bg-white">
                         <MapContainer
                           center={[Number(editForm.lat) || 25, Number(editForm.lng) || 110]}
                           zoom={12}
                           style={{ height: '100%', width: '100%' }}
                         >
                           <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                           <MapClickPicker
                             value={{ lat: Number(editForm.lat) || 25, lng: Number(editForm.lng) || 110 }}
                             onChange={({ lat, lng }) => setEditForm({ ...editForm, lat, lng })}
                           />
                         </MapContainer>
                       </div>
                     )}
                   </div>
                </div>

                <div className="space-y-6">
                   <div className="space-y-4">
                     <label className="text-[10px] uppercase tracking-[0.3em] text-[#999]">Media</label>
                     <div className="flex gap-2">
                       <label className="flex-1 cursor-pointer">
                         <input 
                           type="file" 
                           accept="image/*" 
                           multiple
                           className="hidden" 
                           onChange={handleFileUpload}
                         />
                         <div className="flex items-center justify-center gap-2 py-2 border bg-white text-[#666] border-[#eee] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition text-[10px] uppercase tracking-wider text-center">
                           <Upload className="w-3 h-3" /> Photo
                         </div>
                       </label>
                       <label className="flex-1 cursor-pointer">
                         <input 
                           type="file" 
                           accept="video/*" 
                           multiple
                           className="hidden" 
                           onChange={handleFileUpload}
                         />
                         <div className="flex items-center justify-center gap-2 py-2 border bg-white text-[#666] border-[#eee] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition text-[10px] uppercase tracking-wider text-center">
                           <Video className="w-3 h-3" /> Video
                         </div>
                       </label>
                     </div>
                   </div>

                   <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
                     {editMediaList.map(m => (
                       <div key={m.id} className="relative aspect-square bg-black rounded-sm overflow-hidden group">
                          {m.type === 'video' ? (
                            <video src={m.url} className="w-full h-full object-cover" muted />
                          ) : (
                            <img src={m.url} className="w-full h-full object-cover" alt="" />
                          )}
                          <button 
                            onClick={() => removeMediaFromEditor(m.id)}
                            className="absolute top-2 right-2 p-1.5 bg-white/80 hover:bg-red-500 hover:text-white rounded-full transition text-[#1a1a1a]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {m.type === 'video' && <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded"><Film className="w-3 h-3 text-white" /></div>}
                       </div>
                     ))}
                   </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-[#eee] px-8 py-6 flex justify-end gap-4">
              <button 
                onClick={(e) => { e.stopPropagation(); setIsEditorOpen(false); }}
                className="px-8 py-3 border border-[#eee] text-[#999] text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#faf9f6]"
              >
                Cancel
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); saveEditor(); }}
                className="px-8 py-3 bg-[#1a1a1a] text-white text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#8b7e66]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 新建 Spot 弹窗 */}
      {isCreateSpotOpen && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-[#1a1a1a]/90 backdrop-blur-md" onClick={(e) => { e.stopPropagation(); setIsCreateSpotOpen(false); setShowCreatePickerMap(false); }}></div>
          <div className="relative bg-white w-full max-w-4xl rounded-sm shadow-2xl my-8 max-h-[95vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-[#eee] px-8 py-6 flex justify-between items-center z-10">
               <h2 className="text-sm font-light tracking-[0.3em] uppercase">Add New Spot</h2>
               <button onClick={() => { setIsCreateSpotOpen(false); setShowCreatePickerMap(false); }} className="p-2 hover:bg-[#faf9f6] rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-8 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-6">
                   <div>
                      <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Trip</label>
                      <select 
                        value={createSpotForm.tripId}
                        onChange={e => {
                          const tripId = parseInt(e.target.value)
                          const trip = trips.find(t => t.id === tripId)!
                          setCreateSpotForm({...createSpotForm, tripId, dayId: trip.days[0]?.id})
                        }}
                        className="w-full bg-[#fafafa] px-4 py-3 text-sm border border-[#eee] focus:border-[#1a1a1a] outline-none"
                      >
                        {trips.map(trip => <option key={trip.id} value={trip.id}>{trip.title}</option>)}
                      </select>
                   </div>
                   
                   {(() => {
                     const selTrip = trips.find(t => t.id === createSpotForm.tripId)
                     return (
                       <div>
                          <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Day</label>
                          <select 
                            value={createSpotForm.dayId}
                            onChange={e => setCreateSpotForm({...createSpotForm, dayId: parseInt(e.target.value)})}
                            className="w-full bg-[#fafafa] px-4 py-3 text-sm border border-[#eee] focus:border-[#1a1a1a] outline-none"
                          >
                            {selTrip?.days.map(day => <option key={day.id} value={day.id}>{day.title}</option>)}
                          </select>
                       </div>
                     )
                   })()}

                   <div>
                      <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Title</label>
                      <input 
                        value={createSpotForm.title}
                        onChange={e => setCreateSpotForm({...createSpotForm, title: e.target.value})}
                        className="w-full bg-[#fafafa] px-4 py-3 text-sm border border-[#eee] focus:border-[#1a1a1a] outline-none"
                        placeholder="例如：青秀山"
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Date</label>
                        <input 
                          type="date"
                          value={createSpotForm.date}
                          onChange={e => setCreateSpotForm({...createSpotForm, date: e.target.value})}
                          className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Tags</label>
                        <input value={createSpotForm.tags} onChange={e => setCreateSpotForm({...createSpotForm, tags: e.target.value})} className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none" placeholder="tag1, tag2" />
                      </div>
                   </div>

                   <div>
                      <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Description</label>
                      <textarea 
                        value={createSpotForm.description}
                        onChange={e => setCreateSpotForm({...createSpotForm, description: e.target.value})}
                        rows={3}
                        className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] focus:border-[#1a1a1a] outline-none resize-none"
                      />
                   </div>

                   <div className="space-y-4">
                     <div className="flex items-center justify-between">
                       <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999]">Location</label>
                       <button
                         type="button"
                         onClick={() => setShowCreatePickerMap(!showCreatePickerMap)}
                         className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#8b7e66] hover:text-[#1a1a1a] transition"
                       >
                         <MapPin className="w-3.5 h-3.5" />
                         Pick on Map
                       </button>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Lat</label>
                         <input
                           type="number"
                           step="0.000001"
                           value={Number.isFinite(createSpotForm.lat) ? createSpotForm.lat : 0}
                           onChange={e => setCreateSpotForm({ ...createSpotForm, lat: Number(e.target.value) })}
                           className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                         />
                       </div>
                       <div>
                         <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Lng</label>
                         <input
                           type="number"
                           step="0.000001"
                           value={Number.isFinite(createSpotForm.lng) ? createSpotForm.lng : 0}
                           onChange={e => setCreateSpotForm({ ...createSpotForm, lng: Number(e.target.value) })}
                           className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                         />
                       </div>
                     </div>
                     {showCreatePickerMap && (
                       <div className="h-56 w-full rounded-sm overflow-hidden border border-[#eee] bg-white">
                         <MapContainer
                           center={[Number(createSpotForm.lat) || 25, Number(createSpotForm.lng) || 110]}
                           zoom={12}
                           style={{ height: '100%', width: '100%' }}
                         >
                           <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                           <MapClickPicker
                             value={{ lat: Number(createSpotForm.lat) || 25, lng: Number(createSpotForm.lng) || 110 }}
                             onChange={({ lat, lng }) => setCreateSpotForm({ ...createSpotForm, lat, lng })}
                           />
                         </MapContainer>
                       </div>
                     )}
                   </div>
                </div>

                <div className="space-y-6">
                   <div className="space-y-4">
                     <label className="text-[10px] uppercase tracking-[0.3em] text-[#999]">Media</label>
                     <div className="flex gap-2">
                       <label className="flex-1 cursor-pointer">
                         <input 
                           type="file" 
                           accept="image/*" 
                           multiple
                           className="hidden" 
                           onChange={handleCreateSpotFileUpload}
                         />
                         <div className="flex items-center justify-center gap-2 py-2 border bg-white text-[#666] border-[#eee] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition text-[10px] uppercase tracking-wider text-center">
                           <Upload className="w-3 h-3" /> Photo
                         </div>
                       </label>
                       <label className="flex-1 cursor-pointer">
                         <input 
                           type="file" 
                           accept="video/*" 
                           multiple
                           className="hidden" 
                           onChange={handleCreateSpotFileUpload}
                         />
                         <div className="flex items-center justify-center gap-2 py-2 border bg-white text-[#666] border-[#eee] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition text-[10px] uppercase tracking-wider text-center">
                           <Video className="w-3 h-3" /> Video
                         </div>
                       </label>
                     </div>
                   </div>

                   <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
                     {createSpotMedia.map(m => (
                       <div key={m.id} className="relative aspect-square bg-black rounded-sm overflow-hidden group">
                          {m.type === 'video' ? (
                            <video src={m.url} className="w-full h-full object-cover" muted />
                          ) : (
                            <img src={m.url} className="w-full h-full object-cover" alt="" />
                          )}
                          <button 
                            onClick={() => setCreateSpotMedia(createSpotMedia.filter(x => x.id !== m.id))}
                            className="absolute top-2 right-2 p-1.5 bg-white/80 hover:bg-red-500 hover:text-white rounded-full transition text-[#1a1a1a]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                       </div>
                     ))}
                     {createSpotMedia.length === 0 && (
                       <div className="col-span-2 border-2 border-dashed border-[#eee] rounded-sm flex flex-col items-center justify-center py-12 text-[#ccc]">
                         <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                         <p className="text-sm">No media yet</p>
                       </div>
                     )}
                   </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-[#eee] px-8 py-6 flex justify-end gap-4">
              <button 
                onClick={(e) => { e.stopPropagation(); setIsCreateSpotOpen(false); setShowCreatePickerMap(false); }}
                className="px-8 py-3 border border-[#eee] text-[#999] text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#faf9f6]"
              >
                Cancel
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); saveCreateSpot(); }}
                className="px-8 py-3 bg-[#1a1a1a] text-white text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#8b7e66]"
              >
                Create Spot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 新建 Trip 弹窗 */}
      {isCreateTripOpen && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1a1a1a]/90 backdrop-blur-md" onClick={(e) => { e.stopPropagation(); setIsCreateTripOpen(false); }}></div>
          <div className="relative bg-white w-full max-w-md rounded-sm shadow-2xl p-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-light tracking-[0.3em] uppercase mb-8 text-center">Create New Trip</h2>
            <div className="space-y-6">
               <div>
                 <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Trip Name</label>
                 <input 
                   value={createTripForm.title}
                   onChange={e => setCreateTripForm({...createTripForm, title: e.target.value})}
                   className="w-full bg-[#fafafa] px-4 py-3 text-sm border border-[#eee] focus:border-[#1a1a1a] outline-none"
                   placeholder="例如：江西人文之旅"
                 />
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">Start Date</label>
                   <input 
                     type="date"
                     value={createTripForm.startDate}
                     onChange={e => setCreateTripForm({...createTripForm, startDate: e.target.value})}
                     className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                   />
                 </div>
                 <div>
                   <label className="block text-[10px] uppercase tracking-[0.3em] text-[#999] mb-2">End Date</label>
                   <input 
                     type="date"
                     value={createTripForm.endDate}
                     onChange={e => setCreateTripForm({...createTripForm, endDate: e.target.value})}
                     className="w-full bg-[#fafafa] px-4 py-3 text-xs border border-[#eee] outline-none font-mono"
                   />
                 </div>
               </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button 
                onClick={(e) => { e.stopPropagation(); setIsCreateTripOpen(false); }}
                className="flex-1 px-8 py-3 border border-[#eee] text-[#999] text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#faf9f6]"
              >
                Cancel
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); saveCreateTrip(); }}
                className="flex-1 px-8 py-3 bg-[#1a1a1a] text-white text-[10px] font-bold tracking-[0.3em] uppercase hover:bg-[#8b7e66]"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

// 轮播组件
function SpotMediaCarousel({ spot }: { spot: Spot }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const hasMultiple = spot.media.length > 1
  const currentMedia = spot.media[currentIndex]

  return (
    <div className="aspect-[4/3] w-full overflow-hidden relative bg-black">
      {currentMedia.type === 'video' ? (
        <video src={currentMedia.url} className="w-full h-full object-cover" muted loop playsInline autoPlay />
      ) : (
        <img src={currentMedia.url} alt={spot.title} className="w-full h-full object-cover" />
      )}

      {hasMultiple && (
        <>
          <button onClick={(e) => { e.stopPropagation(); setCurrentIndex((p) => (p - 1 + spot.media.length) % spot.media.length); }} className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center z-10">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); setCurrentIndex((p) => (p + 1) % spot.media.length); }} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center z-10">
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {spot.media.map((_, i) => (
              <div key={i} onClick={(e) => { e.stopPropagation(); setCurrentIndex(i); }} className={`w-1.5 h-1.5 rounded-full cursor-pointer ${i === currentIndex ? 'bg-white w-6' : 'bg-white/50'}`} />
            ))}
          </div>
        </>
      )}
      
      {currentMedia.type === 'video' && <div className="absolute top-3 left-3 bg-black/50 px-2 py-1 rounded"><Film className="w-3 h-3 text-white" /></div>}
    </div>
  )
}

function MapClickPicker({ value, onChange }: { value: { lat: number; lng: number }, onChange: (next: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })

  return <Marker position={[value.lat, value.lng]} />
}

export default App
