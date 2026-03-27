import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Place } from '../types';
import PlaceDetailModal from '../components/common/PlaceDetailModal';

const PLACEHOLDER_IMG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23ccfbf1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%230f766e'%3Eรูปภาพ%3C/text%3E%3C/svg%3E`;

const categories = [
  { id: 1, name: 'ธรรมชาติ', icon: '🌿', color: 'from-green-400 to-emerald-500', text: 'text-emerald-900' },
  { id: 2, name: 'วัด', icon: '⛩️', color: 'from-orange-300 to-amber-400', text: 'text-amber-900' },
  { id: 3, name: 'ชายหาด', icon: '🏖️', color: 'from-cyan-300 to-teal-400', text: 'text-teal-900' },
  { id: 4, name: 'ผจญภัย', icon: '🧗', color: 'from-red-400 to-rose-500', text: 'text-rose-900' },
  { id: 5, name: 'อาหาร', icon: '🍜', color: 'from-yellow-300 to-orange-400', text: 'text-orange-900' },
  { id: 6, name: 'วัฒนธรรม', icon: '🎭', color: 'from-purple-400 to-violet-500', text: 'text-violet-900' },
];

export default function Home() {
  const navigate = useNavigate();
  const [popularPlaces, setPopularPlaces] = useState<Place[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [totalPlaces, setTotalPlaces] = useState<number | null>(null);
  const [loadingPlaces, setLoadingPlaces] = useState(true);

  useEffect(() => {
    api.get('/place', { params: { page: 1, pageSize: 3 } }).then(res => {
      setPopularPlaces(res.data.items ?? []);
      setTotalPlaces(res.data.total ?? 0);
    }).catch(() => {
      setTotalPlaces(0);
      setPopularPlaces([]);
    }).finally(() => {
      setLoadingPlaces(false);
    });
  }, []);

  return (
    <div className="bg-stone-50 min-h-screen">

      {/* Hero */}
      <section className="relative bg-linear-to-br from-teal-800 via-teal-700 to-emerald-600 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
        />
        <div className="relative max-w-5xl mx-auto text-center py-28 px-4">
          <span className="inline-block bg-amber-400 text-amber-900 text-sm font-semibold px-4 py-1 rounded-full mb-6">
            🌺 ยินดีต้อนรับสู่ TripThai
          </span>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            ค้นพบความงาม<br />
            <span className="text-amber-300">ของประเทศไทย</span>
          </h1>
          <p className="text-xl text-teal-100 mb-10 max-w-2xl mx-auto">
            สถานที่ท่องเที่ยวสวยงามกว่า {totalPlaces ?? '1,000'}+ แห่ง วางแผนทริปได้ง่ายๆ ในที่เดียว
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link to="/explore" className="bg-amber-400 text-amber-900 px-8 py-3 rounded-full font-bold hover:bg-amber-300 transition-colors shadow-lg">
              🔍 ค้นหาสถานที่
            </Link>
            <Link to="/trip-planner" className="bg-white/15 backdrop-blur border border-white/30 text-white px-8 py-3 rounded-full font-semibold hover:bg-white/25 transition-colors">
              วางแผนทริป
            </Link>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,30 C360,60 1080,0 1440,30 L1440,60 L0,60 Z" fill="#fafaf9"/>
          </svg>
        </div>
      </section>

      {/* Stats */}
      <section className="py-10 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-4 text-center">
          {[
            { value: loadingPlaces ? '...' : totalPlaces ? `${totalPlaces}+` : '-', label: 'สถานที่' },
            { value: '77', label: 'จังหวัด' },
            { value: '6', label: 'หมวดหมู่' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-2xl py-6 shadow-sm border border-stone-100">
              <div className="text-3xl font-bold text-teal-700">{stat.value}</div>
              <div className="text-stone-500 text-sm mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-stone-800">หมวดหมู่สถานที่</h2>
            <p className="text-stone-500 mt-2">เลือกประเภทสถานที่ที่คุณสนใจ</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => navigate(`/explore?categoryId=${cat.id}`)}
                className="group relative overflow-hidden rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-1 cursor-pointer"
              >
                <div className={`bg-linear-to-br ${cat.color} p-6 flex flex-col items-center`}>
                  <span className="text-4xl mb-3 group-hover:scale-110 transition-transform">{cat.icon}</span>
                  <span className={`font-semibold text-sm ${cat.text}`}>{cat.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Places */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-bold text-stone-800">สถานที่ยอดนิยม</h2>
              <p className="text-stone-500 mt-2">จุดหมายที่นักท่องเที่ยวชื่นชอบมากที่สุด</p>
            </div>
            <Link to="/explore" className="text-teal-600 hover:text-teal-800 font-medium text-sm">
              ดูทั้งหมด →
            </Link>
          </div>

          {loadingPlaces ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-stone-100 rounded-2xl overflow-hidden animate-pulse">
                  <div className="h-52 bg-stone-200" />
                  <div className="p-5 space-y-2">
                    <div className="h-4 bg-stone-200 rounded w-3/4" />
                    <div className="h-3 bg-stone-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : popularPlaces.length === 0 ? (
            <div className="text-center py-12 text-stone-400">
              <div className="text-4xl mb-3">🗺️</div>
              <p>ไม่สามารถโหลดข้อมูลได้ในขณะนี้</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {popularPlaces.map(place => (
                <button
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className="group bg-stone-50 rounded-2xl overflow-hidden border border-stone-100 hover:shadow-xl transition-all hover:-translate-y-1 text-left w-full cursor-pointer"
                >
                  <div className="relative overflow-hidden h-52">
                    <img
                      src={place.coverImage || PLACEHOLDER_IMG}
                      alt={place.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {place.category && (
                      <span className="absolute top-3 left-3 bg-white/90 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full">
                        {place.category.icon} {place.category.name}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-stone-800">{place.name}</h3>
                    <p className="text-stone-500 text-sm flex items-center gap-1 mt-1">📍 {place.province}</p>
                    <div className="flex items-center gap-1 mt-3">
                      <span className="text-amber-400 text-sm">★</span>
                      <span className="text-stone-700 font-semibold text-sm">{place.rating?.toFixed(1)}</span>
                      <span className="text-stone-400 text-xs">({place.reviewCount} รีวิว)</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-linear-to-r from-teal-700 to-emerald-600 text-white text-center">
        <h2 className="text-3xl font-bold mb-4">พร้อมออกเดินทางแล้วหรือยัง?</h2>
        <p className="text-teal-100 mb-8 text-lg">วางแผนทริปในฝันของคุณได้เลย ฟรี!</p>
        <Link to="/trip-planner" className="bg-amber-400 text-amber-900 px-10 py-3 rounded-full font-bold hover:bg-amber-300 transition-colors shadow-lg inline-block">
          เริ่มวางแผนทริป 🗺️
        </Link>
      </section>

      {selectedPlaceId && (
        <PlaceDetailModal placeId={selectedPlaceId} onClose={() => setSelectedPlaceId(null)} />
      )}
    </div>
  );
}
