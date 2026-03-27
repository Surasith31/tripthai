import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Place, Review, Trip } from '../../types';

const PLACEHOLDER_IMG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400' viewBox='0 0 800 400'%3E%3Crect width='800' height='400' fill='%23ccfbf1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='20' fill='%230f766e'%3Eรูปภาพ%3C/text%3E%3C/svg%3E`;

interface Props {
  placeId: number;
  onClose: () => void;
}

type Tab = 'info' | 'trip' | 'review';

export default function PlaceDetailModal({ placeId, onClose }: Props) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const modalRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>('info');

  const [place, setPlace] = useState<Place | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);

  // Review
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Add to trip
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<number | ''>('');
  const [dayNumber, setDayNumber] = useState(1);
  const [addingToTrip, setAddingToTrip] = useState(false);
  const [tripMsg, setTripMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    loadPlace();
    loadReviews();
    if (isAuthenticated) {
      checkFavorite();
      loadTrips();
    }
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [placeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const loadPlace = async () => {
    try {
      const res = await api.get(`/place/${placeId}`);
      setPlace(res.data);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const res = await api.get(`/review/place/${placeId}`);
      setReviews(res.data);
    } catch (err) { console.error('loadReviews failed', err); }
  };

  const checkFavorite = async () => {
    try {
      const res = await api.get(`/favorite/check/${placeId}`);
      setIsFavorite(res.data.isFavorite);
    } catch (err) { console.error('checkFavorite failed', err); }
  };

  const loadTrips = async () => {
    try {
      const res = await api.get('/trip');
      setTrips(res.data);
      if (res.data.length > 0) setSelectedTripId(res.data[0].id);
    } catch (err) { console.error('loadTrips failed', err); }
  };

  const toggleFavorite = async () => {
    if (!isAuthenticated) { onClose(); navigate('/login'); return; }
    try {
      const res = await api.post(`/favorite/${placeId}`);
      setIsFavorite(res.data.isFavorite);
    } catch (err) { console.error('toggleFavorite failed', err); }
  };

  const handleAddToTrip = async () => {
    if (!selectedTripId) return;
    setAddingToTrip(true);
    setTripMsg(null);
    try {
      await api.post(`/trip/${selectedTripId}/items`, { placeId, dayNumber, note: '' });
      setTripMsg({ text: `เพิ่มใน วันที่ ${dayNumber} สำเร็จ ✅`, ok: true });
    } catch (err: any) {
      setTripMsg({ text: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', ok: false });
    } finally {
      setAddingToTrip(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) { onClose(); navigate('/login'); return; }
    if (!comment.trim()) { setReviewError('กรุณาเขียนความคิดเห็น'); return; }
    setSubmitting(true);
    setReviewError('');
    try {
      const res = await api.post('/review', { placeId, rating, comment });
      setReviews(prev => [res.data, ...prev]);
      setComment('');
      setRating(5);
      const placeRes = await api.get(`/place/${placeId}`);
      setPlace(placeRes.data);
    } catch (err: any) {
      setReviewError(err.response?.data?.message ?? 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteReview = async (reviewId: number) => {
    try {
      await api.delete(`/review/${reviewId}`);
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      const placeRes = await api.get(`/place/${placeId}`);
      setPlace(placeRes.data);
    } catch (err) { console.error('deleteReview failed', err); }
  };

  const alreadyReviewed = reviews.some(r => r.userId === user?.id);
  const selectedTrip = trips.find(t => t.id === Number(selectedTripId));
  const maxDays = selectedTrip
    ? Math.max(1, Math.round((new Date(selectedTrip.endDate).getTime() - new Date(selectedTrip.startDate).getTime()) / 86400000) + 1)
    : 1;

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'info',   label: '📍 ข้อมูล' },
    { key: 'trip',   label: '✈️ เพิ่มทริป' },
    { key: 'review', label: '💬 รีวิว', badge: reviews.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={modalRef}
        className="relative bg-white w-full sm:max-w-lg max-h-[92vh] sm:rounded-3xl rounded-t-3xl overflow-hidden flex flex-col shadow-2xl animate-slide-up"
      >
        {/* ── Hero ── */}
        <div className="relative h-52 shrink-0">
          {loading ? (
            <div className="h-full bg-gradient-to-br from-teal-100 to-emerald-50 flex items-center justify-center">
              <span className="text-5xl animate-bounce">🌴</span>
            </div>
          ) : (
            <img src={place?.coverImage || PLACEHOLDER_IMG} alt={place?.name} className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />

          {/* Top-right buttons */}
          <div className="absolute top-3 right-3 flex gap-2">
            {!loading && (
              <button onClick={toggleFavorite}
                className="bg-black/30 backdrop-blur-sm hover:bg-black/50 text-lg w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110 cursor-pointer">
                {isFavorite ? '❤️' : '🤍'}
              </button>
            )}
            <button onClick={onClose}
              className="bg-black/30 backdrop-blur-sm hover:bg-black/50 text-white w-9 h-9 rounded-full flex items-center justify-center transition-colors text-sm font-bold cursor-pointer">
              ✕
            </button>
          </div>

          {/* Title */}
          {place && (
            <div className="absolute bottom-0 left-0 right-0 p-4">
              {place.category && (
                <span className="bg-white/20 backdrop-blur-sm border border-white/30 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full mb-2 inline-flex items-center gap-1">
                  {place.category.icon} {place.category.name}
                </span>
              )}
              <h2 className="text-xl font-bold text-white leading-tight">{place.name}</h2>
              <p className="text-white/70 text-xs mt-0.5">📍 {place.province}</p>
            </div>
          )}
        </div>

        {/* ── Stats bar ── */}
        {place && (
          <div className="flex shrink-0 divide-x divide-stone-100 bg-white border-b border-stone-100">
            <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
              <span className="text-amber-400 text-base leading-none">★</span>
              <span className="text-sm font-bold text-stone-800">{(place.rating ?? 0).toFixed(1)}</span>
              <span className="text-xs text-stone-400">{place.reviewCount} รีวิว</span>
            </div>
            {place.openTime && (
              <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                <span className="text-base leading-none">🕐</span>
                <span className="text-xs font-bold text-stone-800">{place.openTime}{place.closeTime ? `–${place.closeTime}` : ''}</span>
                <span className="text-xs text-stone-400">เปิดทำการ</span>
              </div>
            )}
            {place.priceRange && (
              <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5 px-1">
                <span className="text-base leading-none">🎫</span>
                <span className="text-xs font-bold text-stone-800 text-center">{place.priceRange}</span>
                <span className="text-xs text-stone-400">ค่าเข้าชม</span>
              </div>
            )}
          </div>
        )}

        {/* ── Tab bar ── */}
        <div className="flex shrink-0 border-b border-stone-100 bg-white">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-3 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                activeTab === tab.key
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
              }`}>
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                  activeTab === tab.key ? 'bg-teal-100 text-teal-700' : 'bg-stone-100 text-stone-400'
                }`}>{tab.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── Tab content ── */}
        <div className="overflow-y-auto flex-1">

          {/* ── INFO TAB ── */}
          {activeTab === 'info' && place && (
            <div className="p-4 space-y-4">
              {/* Description */}
              <div>
                <p className="text-stone-600 text-sm leading-relaxed">{place.description}</p>
                {place.address && (
                  <p className="text-stone-400 text-xs mt-2 flex items-start gap-1">
                    <span className="mt-0.5">📌</span>{place.address}
                  </p>
                )}
              </div>

              {/* Image gallery */}
              {place.images && place.images.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">รูปภาพ</p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {place.images.map(img => (
                      <img key={img.id} src={img.imageUrl} alt={place.name}
                        className="h-28 w-44 object-cover rounded-2xl shrink-0 border border-stone-100"
                        onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Map */}
              <div>
                <p className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">แผนที่</p>
                <div className="h-52 rounded-2xl overflow-hidden border border-stone-100 shadow-sm">
                  <MapContainer center={[place.lat, place.lng]} zoom={14} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[place.lat, place.lng]}><Popup>{place.name}</Popup></Marker>
                  </MapContainer>
                </div>
              </div>
            </div>
          )}

          {/* ── TRIP TAB ── */}
          {activeTab === 'trip' && (
            <div className="p-4">
              {!isAuthenticated ? (
                <div className="text-center py-10">
                  <div className="text-5xl mb-3">✈️</div>
                  <p className="text-stone-600 font-medium mb-1">เพิ่มสถานที่นี้ในแผนทริป</p>
                  <p className="text-stone-400 text-sm mb-5">กรุณาเข้าสู่ระบบก่อน</p>
                  <button onClick={() => { onClose(); navigate('/login'); }}
                    className="bg-teal-700 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-teal-800 transition-colors cursor-pointer">
                    เข้าสู่ระบบ
                  </button>
                </div>
              ) : trips.length === 0 ? (
                <div className="text-center py-10">
                  <div className="text-5xl mb-3">🗺️</div>
                  <p className="text-stone-600 font-medium mb-1">ยังไม่มีทริป</p>
                  <p className="text-stone-400 text-sm mb-5">สร้างทริปก่อนเพื่อเพิ่มสถานที่</p>
                  <button onClick={() => { onClose(); navigate('/trip-planner'); }}
                    className="bg-teal-700 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-teal-800 transition-colors cursor-pointer">
                    สร้างทริป
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Trip select */}
                  <div>
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-2">เลือกทริป</label>
                    <div className="space-y-2">
                      {trips.map(t => (
                        <button key={t.id} type="button"
                          onClick={() => { setSelectedTripId(t.id); setDayNumber(1); }}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                            selectedTripId === t.id
                              ? 'border-teal-500 bg-teal-50'
                              : 'border-stone-100 bg-white hover:border-stone-200'
                          }`}>
                          <span className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            selectedTripId === t.id ? 'border-teal-500' : 'border-stone-300'
                          }`}>
                            {selectedTripId === t.id && <span className="w-2 h-2 rounded-full bg-teal-500 block" />}
                          </span>
                          <span className={`text-sm font-semibold ${selectedTripId === t.id ? 'text-teal-800' : 'text-stone-700'}`}>
                            {t.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Day picker */}
                  <div>
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-2">วันที่</label>
                    <div className="flex gap-2 flex-wrap">
                      {Array.from({ length: maxDays }, (_, i) => i + 1).map(d => (
                        <button key={d} type="button" onClick={() => setDayNumber(d)}
                          className={`w-11 h-11 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                            dayNumber === d
                              ? 'bg-teal-700 text-white shadow-md scale-105'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}>
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button onClick={handleAddToTrip} disabled={addingToTrip}
                    className="w-full bg-teal-700 text-white py-3.5 rounded-2xl text-sm font-bold hover:bg-teal-800 transition-colors disabled:opacity-60 cursor-pointer shadow-sm">
                    {addingToTrip ? 'กำลังเพิ่ม...' : '➕ เพิ่มสถานที่นี้'}
                  </button>

                  {tripMsg && (
                    <div className={`text-sm font-medium text-center py-2 px-4 rounded-xl ${
                      tripMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-500'
                    }`}>
                      {tripMsg.text}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── REVIEW TAB ── */}
          {activeTab === 'review' && (
            <div className="p-4 space-y-4">
              {/* Write review */}
              {isAuthenticated && !alreadyReviewed && (
                <form onSubmit={submitReview} className="bg-stone-50 rounded-2xl p-4 space-y-3">
                  <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">เขียนรีวิว</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} type="button" onClick={() => setRating(star)}
                        className={`text-2xl transition-transform hover:scale-110 leading-none cursor-pointer ${star <= rating ? 'text-amber-400' : 'text-stone-200'}`}>
                        ★
                      </button>
                    ))}
                    <span className="text-stone-400 text-xs ml-2">{rating} / 5</span>
                  </div>
                  <textarea value={comment} onChange={e => setComment(e.target.value)}
                    placeholder="แชร์ประสบการณ์ของคุณ..." rows={3}
                    className="w-full border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none bg-white" />
                  {reviewError && <p className="text-red-500 text-xs">{reviewError}</p>}
                  <button type="submit" disabled={submitting}
                    className="bg-teal-700 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer">
                    {submitting ? 'กำลังส่ง...' : '📝 ส่งรีวิว'}
                  </button>
                </form>
              )}

              {!isAuthenticated && (
                <div className="bg-stone-50 rounded-2xl p-4 flex items-center justify-between">
                  <p className="text-sm text-stone-500">เข้าสู่ระบบเพื่อเขียนรีวิว</p>
                  <button onClick={() => { onClose(); navigate('/login'); }}
                    className="text-sm text-teal-600 font-semibold cursor-pointer hover:underline">เข้าสู่ระบบ</button>
                </div>
              )}

              {/* Review list */}
              {reviews.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-3xl mb-2">💬</p>
                  <p className="text-stone-400 text-sm">ยังไม่มีรีวิว</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map(review => (
                    <div key={review.id} className="bg-stone-50 rounded-2xl p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 text-xs font-bold flex items-center justify-center shrink-0">
                            {(review.user?.name ?? 'U')[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-stone-800 text-sm leading-tight">{review.user?.name ?? 'ผู้ใช้'}</p>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <span key={s} className={`text-xs ${s <= review.rating ? 'text-amber-400' : 'text-stone-200'}`}>★</span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-stone-400">{new Date(review.createdAt).toLocaleDateString('th-TH')}</span>
                          {user?.id === review.userId && (
                            <button onClick={() => deleteReview(review.id)}
                              className="text-xs text-stone-300 hover:text-red-400 transition-colors cursor-pointer">ลบ</button>
                          )}
                        </div>
                      </div>
                      <p className="text-stone-600 text-sm mt-2.5 leading-relaxed">{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
