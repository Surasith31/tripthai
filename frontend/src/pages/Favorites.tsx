import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { Place } from '../types';
import PlaceDetailModal from '../components/common/PlaceDetailModal';

const PLACEHOLDER_IMG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23ccfbf1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%230f766e'%3Eรูปภาพ%3C/text%3E%3C/svg%3E`;

export default function Favorites() {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login'); return; }
    api.get('/favorite')
      .then(res => setPlaces(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  // refresh after closing modal (user may have un-favorited)
  const handleClose = async () => {
    setSelectedPlaceId(null);
    try {
      const res = await api.get('/favorite');
      setPlaces(res.data);
    } catch {}
  };

  return (
    <div className="bg-stone-50 min-h-screen">
      <div className="bg-linear-to-r from-teal-800 to-emerald-700 text-white py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-1">❤️ รายการโปรด</h1>
          <p className="text-teal-200 text-sm">สถานที่ที่คุณบันทึกไว้</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-stone-100 animate-pulse">
                <div className="h-52 bg-stone-200" />
                <div className="p-5 space-y-2">
                  <div className="h-4 bg-stone-200 rounded w-3/4" />
                  <div className="h-3 bg-stone-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🤍</div>
            <p className="text-stone-500 text-lg font-medium">ยังไม่มีรายการโปรด</p>
            <p className="text-stone-400 text-sm mt-1 mb-6">กดปุ่ม ❤️ ในหน้าสถานที่เพื่อบันทึก</p>
            <button
              onClick={() => navigate('/explore')}
              className="bg-teal-700 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-800 transition-colors"
            >
              ค้นหาสถานที่
            </button>
          </div>
        ) : (
          <>
            <p className="text-stone-400 text-sm mb-4">{places.length} สถานที่</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {places.map(place => (
                <button
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:shadow-xl transition-all hover:-translate-y-1 text-left w-full"
                >
                  <div className="relative overflow-hidden h-52">
                    <img
                      src={place.coverImage || PLACEHOLDER_IMG}
                      alt={place.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 right-3 text-lg">❤️</span>
                    {place.category && (
                      <span className="absolute top-3 left-3 bg-white/90 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                        {place.category.icon} {place.category.name}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-stone-800">{place.name}</h3>
                    <p className="text-stone-500 text-sm mt-1">📍 {place.province}</p>
                    {place.priceRange && (
                      <p className="text-teal-600 text-sm mt-1 font-medium">🎫 {place.priceRange}</p>
                    )}
                    <div className="flex items-center gap-1 mt-3">
                      <span className="text-amber-400 text-sm">★</span>
                      <span className="text-stone-700 font-semibold text-sm">{place.rating?.toFixed(1) ?? '-'}</span>
                      <span className="text-stone-400 text-xs">({place.reviewCount} รีวิว)</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {selectedPlaceId && (
        <PlaceDetailModal placeId={selectedPlaceId} onClose={handleClose} />
      )}
    </div>
  );
}
