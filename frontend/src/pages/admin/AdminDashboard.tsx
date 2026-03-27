import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Place, Category } from '../../types';
import Pagination from '../../components/common/Pagination';

const PAGE_SIZE = 50;

interface PlaceForm {
  name: string; description: string; categoryId: number;
  province: string; address: string; lat: string; lng: string;
  openTime: string; closeTime: string; priceRange: string; coverImage: string;
}

const emptyForm: PlaceForm = {
  name: '', description: '', categoryId: 1,
  province: '', address: '', lat: '', lng: '',
  openTime: '', closeTime: '', priceRange: '', coverImage: '',
};

export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'places'>('overview');
  const [stats, setStats] = useState({ places: 0, users: 0, reviews: 0, favorites: 0 });

  // Import
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [importLimit, setImportLimit] = useState(200);
  const [importRegion, setImportRegion] = useState('north');
  const [clearingPlaces, setClearingPlaces] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [fillingProvinces, setFillingProvinces] = useState(false);
  const [syncingImages, setSyncingImages] = useState(false);

  // Places management
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeTotal, setPlaceTotal] = useState(0);
  const [placePage, setPlacePage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [placeSearch, setPlaceSearch] = useState('');
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  // Place form modal
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PlaceForm>(emptyForm);
  const [formError, setFormError] = useState('');
  const [savingForm, setSavingForm] = useState(false);

  // Delete confirm
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') { navigate('/'); return; }
    loadStats();
    api.get('/place/categories').then(res => setCategories(res.data)).catch(() => {});
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (tab === 'places') loadPlaces();
  }, [tab]);

  const loadStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch {}
  };

  const loadPlaces = async (p = placePage, search = placeSearch) => {
    setLoadingPlaces(true);
    try {
      const params: Record<string, string | number> = { page: p, pageSize: PAGE_SIZE };
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/place', { params });
      const isPaged = !Array.isArray(res.data);
      setPlaces(isPaged ? res.data.items : res.data);
      setPlaceTotal(isPaged ? res.data.total : res.data.length);
      setPlacePage(p);
    } catch {} finally {
      setLoadingPlaces(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (place: Place) => {
    setEditingId(place.id);
    setForm({
      name: place.name, description: place.description,
      categoryId: place.categoryId, province: place.province,
      address: place.address, lat: String(place.lat), lng: String(place.lng),
      openTime: place.openTime ?? '', closeTime: place.closeTime ?? '',
      priceRange: place.priceRange ?? '', coverImage: place.coverImage ?? '',
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('กรุณากรอกชื่อสถานที่'); return; }
    if (!form.lat || !form.lng) { setFormError('กรุณากรอก Lat/Lng'); return; }
    setSavingForm(true);
    setFormError('');
    const body = {
      name: form.name, description: form.description, categoryId: form.categoryId,
      province: form.province, address: form.address,
      lat: parseFloat(form.lat), lng: parseFloat(form.lng),
      openTime: form.openTime || null, closeTime: form.closeTime || null,
      priceRange: form.priceRange || null, coverImage: form.coverImage || null,
    };
    try {
      if (editingId) {
        await api.put(`/place/${editingId}`, body);
      } else {
        await api.post('/place', body);
      }
      setShowForm(false);
      loadPlaces();
      loadStats();
    } catch (err: any) {
      setFormError(err.response?.data?.message ?? 'เกิดข้อผิดพลาด');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/place/${id}`);
      setPlaces(prev => prev.filter(p => p.id !== id));
      setDeletingId(null);
      loadStats();
    } catch {}
  };

  const handleImport = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      const res = await api.post(`/import/places?limit=${importLimit}&region=${importRegion}`, null, { timeout: 600000 });
      setImportResult({ message: res.data.message, type: 'success' });
      loadStats();
    } catch (err: any) {
      setImportResult({ message: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const handleClearPlaces = async () => {
    setClearingPlaces(true);
    setShowClearConfirm(false);
    setImportResult(null);
    try {
      const res = await api.delete('/import/places');
      setImportResult({ message: res.data.message, type: 'success' });
      loadStats();
    } catch (err: any) {
      setImportResult({ message: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', type: 'error' });
    } finally {
      setClearingPlaces(false);
    }
  };

  const handleFillProvinces = async () => {
    setFillingProvinces(true);
    setImportResult(null);
    try {
      const res = await api.post('/import/fill-provinces?batch=200', null, { timeout: 300000 });
      setImportResult({ message: res.data.message, type: 'success' });
    } catch (err: any) {
      setImportResult({ message: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', type: 'error' });
    } finally {
      setFillingProvinces(false);
    }
  };

  const handleSyncImages = async () => {
    setSyncingImages(true);
    setImportResult(null);
    try {
      const res = await api.post('/admin/sync-images?batchSize=30', null, { timeout: 300000 });
      const { cleared, kept, filled, notFound, remainingEmpty } = res.data;
      const msg = remainingEmpty > 0
        ? `ลบรูปที่ไม่ match ${cleared} | คงไว้ ${kept} | เติมใหม่ ${filled} | ไม่พบ ${notFound} | เหลืออีก ${remainingEmpty} (กดซ้ำเพื่อดำเนินการต่อ)`
        : `เสร็จสิ้น! ลบรูปที่ไม่ match ${cleared} | คงไว้ ${kept} | เติมใหม่ ${filled} | ไม่พบ ${notFound}`;
      setImportResult({ message: msg, type: 'success' });
    } catch (err: any) {
      const msg = err.response?.data?.message ?? err.response?.status ?? err.message ?? 'เกิดข้อผิดพลาด';
      setImportResult({ message: `ซิงค์รูปล้มเหลว: ${msg}`, type: 'error' });
    } finally {
      setSyncingImages(false);
    }
  };

  return (
    <div className="bg-stone-100">
      {/* Header */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center gap-4">
          <div className="w-11 h-11 bg-teal-700 rounded-xl flex items-center justify-center text-white text-xl font-bold">A</div>
          <div>
            <h1 className="text-xl font-bold text-stone-800">Admin Dashboard</h1>
            <p className="text-stone-400 text-sm">TripThai — จัดการระบบ</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-stone-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-6 flex gap-0">
          {[
            { key: 'overview', label: 'ภาพรวม' },
            { key: 'places', label: 'จัดการสถานที่' },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key as any)}
              className={`px-5 py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === t.key
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-stone-400 hover:text-stone-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">

        {tab === 'overview' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'สถานที่ทั้งหมด', value: stats.places,   accent: 'bg-teal-500',    light: 'bg-teal-50',    text: 'text-teal-600',    svg: <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" /> },
                { label: 'ผู้ใช้งาน',       value: stats.users,    accent: 'bg-violet-500',  light: 'bg-violet-50',  text: 'text-violet-600',  svg: <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" /> },
                { label: 'รีวิวทั้งหมด',   value: stats.reviews,  accent: 'bg-amber-500',   light: 'bg-amber-50',   text: 'text-amber-600',   svg: <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" /> },
                { label: 'รายการโปรด',    value: stats.favorites, accent: 'bg-rose-500',    light: 'bg-rose-50',    text: 'text-rose-600',    svg: <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /> },
              ].map(stat => (
                <div key={stat.label} className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex items-center gap-4">
                  <div className={`${stat.light} ${stat.text} w-12 h-12 rounded-xl flex items-center justify-center shrink-0`}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
                      {stat.svg}
                    </svg>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-stone-800">{stat.value.toLocaleString()}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Import OSM */}
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 space-y-3">
              {/* Row 1: title + controls + actions */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 mr-2">
                  <div className="w-8 h-8 bg-teal-50 text-teal-700 rounded-lg flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-stone-800 text-sm">นำเข้าจาก OpenStreetMap</p>
                    <p className="text-stone-400 text-[11px]">Overpass API + Wikipedia · ฟรี</p>
                  </div>
                </div>

                <select value={importRegion} onChange={e => setImportRegion(e.target.value)} disabled={importing}
                  className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-stone-50 cursor-pointer">
                  <option value="all">ทั่วประเทศ</option>
                  <option value="north">ภาคเหนือ</option>
                  <option value="northeast">ภาคอีสาน</option>
                  <option value="central">ภาคกลาง</option>
                  <option value="east">ภาคตะวันออก</option>
                  <option value="south">ภาคใต้</option>
                </select>

                <select value={importLimit} onChange={e => setImportLimit(Number(e.target.value))} disabled={importing}
                  className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-stone-50 cursor-pointer">
                  <option value={50}>50 แห่ง</option>
                  <option value={100}>100 แห่ง</option>
                  <option value={200}>200 แห่ง ★</option>
                  <option value={500}>500 แห่ง</option>
                </select>

                <button onClick={handleImport} disabled={importing || clearingPlaces || fillingProvinces || syncingImages}
                  className="bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 transition-colors cursor-pointer">
                  {importing ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>นำเข้า...</> : <>นำเข้าสถานที่</>}
                </button>

                <button onClick={handleFillProvinces} disabled={importing || clearingPlaces || fillingProvinces || syncingImages}
                  className="bg-stone-50 border border-stone-200 text-stone-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-stone-100 disabled:opacity-60 flex items-center gap-2 transition-colors cursor-pointer">
                  {fillingProvinces ? <><span className="w-3.5 h-3.5 border-2 border-stone-300 border-t-stone-600 rounded-full animate-spin"/>กำลังเติม...</> : <>เติมจังหวัด</>}
                </button>

                <button onClick={handleSyncImages} disabled={importing || clearingPlaces || fillingProvinces || syncingImages}
                  className="bg-violet-50 border border-violet-200 text-violet-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-violet-100 disabled:opacity-60 flex items-center gap-2 transition-colors cursor-pointer">
                  {syncingImages ? <><span className="w-3.5 h-3.5 border-2 border-violet-300 border-t-violet-700 rounded-full animate-spin"/>ซิงค์รูป...</> : <>🖼️ ซิงค์รูป</>}
                </button>

                <div className="flex-1"/>

                {!showClearConfirm ? (
                  <button onClick={() => setShowClearConfirm(true)} disabled={importing || clearingPlaces}
                    className="text-red-400 border border-red-200 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-50 disabled:opacity-60 transition-colors cursor-pointer">
                    ลบทั้งหมด
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                    <span className="text-red-600 text-xs font-medium">ยืนยัน?</span>
                    <button onClick={handleClearPlaces} disabled={clearingPlaces}
                      className="bg-red-600 text-white px-2.5 py-1 rounded text-xs font-semibold hover:bg-red-700 disabled:opacity-60">
                      {clearingPlaces ? '...' : 'ลบ'}
                    </button>
                    <button onClick={() => setShowClearConfirm(false)} className="text-stone-400 hover:text-stone-600 text-xs px-1">ยกเลิก</button>
                  </div>
                )}
              </div>

              {/* Row 2: tip (inline) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-2">
                <span className="font-semibold text-amber-800 shrink-0">คำแนะนำ:</span>
                {['เลือกภาคเหนือ → นำเข้า 200', 'ภาคอีสาน → 200', 'ภาคกลาง → 200', 'ทำซ้ำทุกภาค ≈ 1,000 แห่ง'].map((s, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center text-[9px] font-bold shrink-0">{i+1}</span>
                    {s}
                  </span>
                ))}
              </div>

              {/* Result */}
              {importResult && (
                <div className={`px-4 py-2.5 rounded-xl text-sm font-medium ${
                  importResult.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'
                }`}>{importResult.message}</div>
              )}
            </div>
          </>
        )}

        {tab === 'places' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            {/* Toolbar */}
            <div className="p-5 flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center border-b border-stone-100">
              <div className="relative flex-1 max-w-sm flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">🔍</span>
                  <input value={placeSearch} onChange={e => setPlaceSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && loadPlaces(1, placeSearch)}
                    placeholder="ค้นหาชื่อหรือจังหวัด..."
                    className="w-full border border-stone-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <button onClick={() => loadPlaces(1, placeSearch)}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-600 px-3 py-2 rounded-xl text-sm transition-colors">
                  ค้นหา
                </button>
              </div>
              <button onClick={openAdd}
                className="bg-teal-700 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center gap-2 whitespace-nowrap">
                ➕ เพิ่มสถานที่
              </button>
            </div>

            {/* Table */}
            {loadingPlaces ? (
              <div className="text-center py-12 text-stone-400">กำลังโหลด...</div>
            ) : places.length === 0 ? (
              <div className="text-center py-12 text-stone-400">ไม่พบสถานที่</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
                    <tr>
                      <th className="text-left px-5 py-3">ชื่อสถานที่</th>
                      <th className="text-left px-4 py-3">จังหวัด</th>
                      <th className="text-left px-4 py-3">หมวดหมู่</th>
                      <th className="text-center px-4 py-3">คะแนน</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {places.map(place => (
                      <tr key={place.id} className="hover:bg-stone-50 transition-colors">
                        <td className="px-5 py-3 font-medium text-stone-800">{place.name}</td>
                        <td className="px-4 py-3 text-stone-500">{place.province || '-'}</td>
                        <td className="px-4 py-3 text-stone-500">{place.category?.icon} {place.category?.name}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-amber-500 font-semibold">★ {place.rating?.toFixed(1)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => openEdit(place)}
                              className="text-xs bg-stone-100 hover:bg-teal-50 hover:text-teal-700 text-stone-600 px-3 py-1.5 rounded-lg transition-colors font-medium">
                              แก้ไข
                            </button>
                            <button onClick={() => setDeletingId(place.id)}
                              className="text-xs bg-stone-100 hover:bg-red-50 hover:text-red-600 text-stone-600 px-3 py-1.5 rounded-lg transition-colors font-medium">
                              ลบ
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  page={placePage}
                  total={placeTotal}
                  pageSize={PAGE_SIZE}
                  onChange={p => loadPlaces(p, placeSearch)}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Place Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col animate-slide-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
              <h3 className="font-bold text-lg text-stone-800">{editingId ? '✏️ แก้ไขสถานที่' : '➕ เพิ่มสถานที่ใหม่'}</h3>
              <button onClick={() => setShowForm(false)} className="text-stone-400 hover:text-stone-600 text-xl">✕</button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto flex-1 p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'ชื่อสถานที่ *', key: 'name', span: true },
                  { label: 'จังหวัด', key: 'province' },
                  { label: 'Latitude *', key: 'lat', type: 'number' },
                  { label: 'Longitude *', key: 'lng', type: 'number' },
                  { label: 'ที่อยู่', key: 'address', span: true },
                  { label: 'เวลาเปิด', key: 'openTime', placeholder: 'เช่น 08:00' },
                  { label: 'เวลาปิด', key: 'closeTime', placeholder: 'เช่น 18:00' },
                  { label: 'ราคา/ค่าเข้าชม', key: 'priceRange', placeholder: 'เช่น 300 บาท' },
                ].map(f => (
                  <div key={f.key} className={f.span ? 'sm:col-span-2' : ''}>
                    <label className="text-xs font-medium text-stone-500 block mb-1">{f.label}</label>
                    <input
                      type={f.type ?? 'text'}
                      step={f.type === 'number' ? 'any' : undefined}
                      placeholder={f.placeholder}
                      value={(form as any)[f.key]}
                      onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                      className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                ))}

                {/* URL รูปภาพ + ปุ่มล้างรูป */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-stone-500 block mb-1">URL รูปภาพ</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.coverImage}
                      onChange={e => setForm(prev => ({ ...prev, coverImage: e.target.value }))}
                      className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder="https://..."
                    />
                    {form.coverImage && (
                      <button type="button"
                        onClick={() => setForm(prev => ({ ...prev, coverImage: '' }))}
                        className="px-3 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-500 border border-red-200 hover:bg-red-100 transition-colors whitespace-nowrap">
                        ล้างรูป
                      </button>
                    )}
                  </div>
                  {form.coverImage && (
                    <img src={form.coverImage} alt="preview"
                      className="mt-2 h-24 w-full object-cover rounded-lg border border-stone-200"
                      onError={e => (e.currentTarget.style.display = 'none')}
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-stone-500 block mb-1">หมวดหมู่</label>
                  <select value={form.categoryId} onChange={e => setForm(prev => ({ ...prev, categoryId: Number(e.target.value) }))}
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                    {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-stone-500 block mb-1">คำอธิบาย</label>
                  <textarea value={form.description} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3} className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
                </div>
              </div>

              {formError && <p className="text-red-500 text-sm">{formError}</p>}
            </form>

            <div className="px-6 py-4 border-t border-stone-100 flex gap-3 justify-end">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-5 py-2 rounded-xl text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors">
                ยกเลิก
              </button>
              <button onClick={handleSave} disabled={savingForm}
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 transition-colors">
                {savingForm ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-slide-up text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h3 className="font-bold text-stone-800 mb-2">ยืนยันการลบ?</h3>
            <p className="text-stone-500 text-sm mb-5">สถานที่นี้จะถูกลบออกจากระบบถาวร</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingId(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors">
                ยกเลิก
              </button>
              <button onClick={() => handleDelete(deletingId)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors">
                ลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
