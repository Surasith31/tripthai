import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { Place, Category } from '../types';
import PlaceDetailModal from '../components/common/PlaceDetailModal';
import Pagination from '../components/common/Pagination';

const PLACEHOLDER_IMG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23ccfbf1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%230f766e'%3Eรูปภาพ%3C/text%3E%3C/svg%3E`;

const PAGE_SIZE = 30;

const REGIONS = [
  { label: 'ภาคเหนือ',       icon: '🏔️', color: 'emerald', keywords: ['เชียงใหม่','เชียงราย','แม่ฮ่องสอน','ลำปาง','ลำพูน','แพร่','น่าน','พะเยา','ตาก','อุตรดิตถ์','สุโขทัย','พิษณุโลก','พิจิตร','กำแพงเพชร','เพชรบูรณ์','นครสวรรค์','อุทัยธานี'] },
  { label: 'ภาคอีสาน',       icon: '🌾', color: 'amber',   keywords: ['ขอนแก่น','อุดรธานี','นครราชสีมา','บึงกาฬ','เลย','หนองคาย','หนองบัวลำภู','กาฬสินธุ์','สกลนคร','นครพนม','มุกดาหาร','อุบลราชธานี','ศรีสะเกษ','ร้อยเอ็ด','ยโสธร','มหาสารคาม','ชัยภูมิ','สุรินทร์','บุรีรัมย์','อำนาจเจริญ'] },
  { label: 'ภาคกลาง',        icon: '🏙️', color: 'blue',    keywords: ['กรุงเทพ','นนทบุรี','ปทุมธานี','อยุธยา','พระนครศรีอยุธยา','อ่างทอง','ลพบุรี','สิงห์บุรี','ชัยนาท','สระบุรี','นครนายก','ฉะเชิงเทรา','นครปฐม','สมุทรปราการ','สมุทรสาคร','สมุทรสงคราม','สุพรรณบุรี','กาญจนบุรี','ราชบุรี','เพชรบุรี','ประจวบคีรีขันธ์'] },
  { label: 'ภาคตะวันออก',    icon: '🌊', color: 'cyan',    keywords: ['ชลบุรี','ระยอง','จันทบุรี','ตราด','ปราจีนบุรี','สระแก้ว'] },
  { label: 'ภาคใต้',         icon: '🏖️', color: 'rose',   keywords: ['ภูเก็ต','กระบี่','พังงา','สุราษฎร์ธานี','ชุมพร','นครศรีธรรมราช','สงขลา','พัทลุง','ตรัง','สตูล','ยะลา','ปัตตานี','นราธิวาส','ระนอง'] },
];

const colorMap: Record<string, { active: string; hover: string; dot: string }> = {
  emerald: { active: 'bg-emerald-600 text-white border-emerald-600', hover: 'hover:border-emerald-400 hover:text-emerald-700', dot: 'bg-emerald-500' },
  amber:   { active: 'bg-amber-500 text-white border-amber-500',     hover: 'hover:border-amber-400 hover:text-amber-700',   dot: 'bg-amber-500' },
  blue:    { active: 'bg-blue-600 text-white border-blue-600',       hover: 'hover:border-blue-400 hover:text-blue-700',     dot: 'bg-blue-500' },
  cyan:    { active: 'bg-cyan-600 text-white border-cyan-600',       hover: 'hover:border-cyan-400 hover:text-cyan-700',     dot: 'bg-cyan-500' },
  rose:    { active: 'bg-rose-600 text-white border-rose-600',       hover: 'hover:border-rose-400 hover:text-rose-700',     dot: 'bg-rose-500' },
};

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(
    searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : null
  );
  const [selectedRegion, setSelectedRegion] = useState<typeof REGIONS[0] | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dbProvinces, setDbProvinces] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const init = async () => {
      const catId = searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : null;
      const [catRes, provRes] = await Promise.all([
        api.get('/place/categories').catch(() => ({ data: [] })),
        api.get('/place/provinces').catch(() => ({ data: [] })),
      ]);
      setCategories(catRes.data);
      setDbProvinces(provRes.data);
      fetchPlaces('', catId, null, null, 1, provRes.data);
    };
    init();
  }, []);

  const fetchPlaces = async (
    searchVal: string,
    categoryId: number | null,
    region: typeof REGIONS[0] | null,
    province: string | null,
    p: number,
    dbProvList?: string[],
  ) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page: p, pageSize: PAGE_SIZE };
      if (searchVal.trim()) params.search = searchVal.trim();
      if (categoryId) params.categoryId = categoryId;
      if (province) {
        params.province = province;
      } else if (region) {
        // filter by all provinces in this region that exist in DB
        const provs = dbProvList ?? dbProvinces;
        const matched = provs.filter(dp =>
          region.keywords.some(k =>
            dp.toLowerCase().includes(k.toLowerCase()) ||
            k.toLowerCase().includes(dp.toLowerCase())
          )
        );
        if (matched.length > 0) params.provinces = matched.join(',');
      }
      const res = await api.get('/place', { params });
      const isPaged = !Array.isArray(res.data);
      setPlaces(isPaged ? res.data.items : res.data);
      setTotal(isPaged ? res.data.total : res.data.length);
      setPage(p);
    } catch {
      setPlaces([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      fetchPlaces(val, selectedCategory, selectedRegion, selectedProvince, 1);
    }, 350);
  };

  const handleCategoryChange = (cat: number | null) => {
    setSelectedCategory(cat);
    fetchPlaces(search, cat, selectedRegion, selectedProvince, 1);
    const next: Record<string, string> = {};
    if (cat) next.categoryId = String(cat);
    setSearchParams(next);
  };

  const handleRegionChange = (region: typeof REGIONS[0] | null) => {
    setSelectedRegion(region);
    setSelectedProvince(null);
    fetchPlaces(search, selectedCategory, region, null, 1);
  };

  const handleProvinceChange = (prov: string | null) => {
    setSelectedProvince(prov);
    fetchPlaces(search, selectedCategory, selectedRegion, prov, 1);
  };

  const handlePageChange = (p: number) => {
    fetchPlaces(search, selectedCategory, selectedRegion, selectedProvince, p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearAll = () => {
    setSelectedCategory(null);
    setSelectedRegion(null);
    setSelectedProvince(null);
    setSearchParams({});
    fetchPlaces(search, null, null, null, 1);
  };

  // provinces in selected region that exist in DB
  const regionProvinces = selectedRegion
    ? dbProvinces.filter(dp =>
        selectedRegion.keywords.some(k =>
          dp.toLowerCase().includes(k.toLowerCase()) ||
          k.toLowerCase().includes(dp.toLowerCase())
        )
      )
    : [];

  const hasFilter = selectedCategory !== null || selectedRegion !== null || selectedProvince !== null;

  return (
    <div className="bg-stone-50 min-h-screen">
      {/* Hero */}
      <div className="bg-linear-to-r from-teal-800 to-emerald-700 text-white py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">ค้นหาสถานที่ท่องเที่ยว</h1>
          <p className="text-teal-200 text-sm mb-6">ค้นหาจากชื่อ กรองด้วยหมวดหมู่ ภูมิภาค หรือจังหวัด</p>
          {/* Search inside hero */}
          <div className="relative max-w-2xl">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 text-lg">🔍</span>
            <input
              type="text"
              value={search}
              onChange={e => handleSearchChange(e.target.value)}
              placeholder="เช่น วัดพระแก้ว, เชียงใหม่, ชายหาด..."
              className="w-full bg-white text-stone-800 rounded-xl pl-11 pr-10 py-3.5 focus:outline-none focus:ring-2 focus:ring-white/50 shadow-lg text-sm"
            />
            {search && (
              <button onClick={() => handleSearchChange('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">✕</button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">

        {/* Filter Panel */}
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
          {/* Category */}
          <div className="px-5 pt-4 pb-3 border-b border-stone-50">
            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2.5">หมวดหมู่</p>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => handleCategoryChange(null)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === null ? 'bg-teal-700 text-white border-teal-700' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-teal-400 hover:text-teal-700'
                }`}>ทั้งหมด</button>
              {categories.map(cat => (
                <button key={cat.id} onClick={() => handleCategoryChange(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                    selectedCategory === cat.id ? 'bg-teal-700 text-white border-teal-700' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-teal-400 hover:text-teal-700'
                  }`}>{cat.icon} {cat.name}</button>
              ))}
            </div>
          </div>

          {/* Region */}
          <div className="px-5 pt-3 pb-3 border-b border-stone-50">
            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2.5">ภูมิภาค</p>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => handleRegionChange(null)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                  selectedRegion === null ? 'bg-teal-700 text-white border-teal-700' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-teal-400 hover:text-teal-700'
                }`}>ทั่วประเทศ</button>
              {REGIONS.map(r => {
                const c = colorMap[r.color];
                const isActive = selectedRegion?.label === r.label;
                return (
                  <button key={r.label} onClick={() => handleRegionChange(isActive ? null : r)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                      isActive ? c.active : `bg-stone-50 text-stone-600 border-stone-200 ${c.hover}`
                    }`}>
                    {r.icon} {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Province (only when region selected) */}
          {selectedRegion && (
            <div className="px-5 pt-3 pb-4">
              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2.5">
                จังหวัดใน{selectedRegion.label}
                {regionProvinces.length > 0 && <span className="text-stone-300 ml-1">({regionProvinces.length})</span>}
              </p>
              {regionProvinces.length === 0 ? (
                <p className="text-stone-400 text-xs">ไม่พบข้อมูลจังหวัดในภูมิภาคนี้</p>
              ) : (
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => handleProvinceChange(null)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedProvince === null ? `${colorMap[selectedRegion.color].active}` : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400'
                    }`}>ทั้งภาค</button>
                  {regionProvinces.map(prov => {
                    const c = colorMap[selectedRegion.color];
                    const isActive = selectedProvince === prov;
                    return (
                      <button key={prov} onClick={() => handleProvinceChange(isActive ? null : prov)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          isActive ? c.active : `bg-stone-50 text-stone-600 border-stone-200 ${c.hover}`
                        }`}>
                        {prov}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Active filter bar */}
        {hasFilter && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-stone-400 font-medium">กรองโดย:</span>
            {selectedCategory && (
              <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full text-xs font-medium">
                {categories.find(c => c.id === selectedCategory)?.icon} {categories.find(c => c.id === selectedCategory)?.name}
                <button onClick={() => handleCategoryChange(null)} className="opacity-60 hover:opacity-100 ml-0.5 cursor-pointer">✕</button>
              </span>
            )}
            {selectedRegion && !selectedProvince && (
              <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-1 rounded-full text-xs font-medium">
                {selectedRegion.icon} {selectedRegion.label}
                <button onClick={() => handleRegionChange(null)} className="opacity-60 hover:opacity-100 ml-0.5 cursor-pointer">✕</button>
              </span>
            )}
            {selectedProvince && (
              <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-1 rounded-full text-xs font-medium">
                📍 {selectedProvince}
                <button onClick={() => handleProvinceChange(null)} className="opacity-60 hover:opacity-100 ml-0.5 cursor-pointer">✕</button>
              </span>
            )}
            <button onClick={clearAll} className="text-xs text-stone-400 hover:text-stone-600 underline ml-1 cursor-pointer">
              ล้างทั้งหมด
            </button>
          </div>
        )}

        {/* Result count */}
        {!loading && (
          <p className="text-stone-400 text-sm">
            {total > 0 ? `พบ ${total.toLocaleString()} สถานที่` : ''}
          </p>
        )}

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-stone-100 animate-pulse">
                <div className="h-52 bg-stone-200" />
                <div className="p-5 space-y-2">
                  <div className="h-4 bg-stone-200 rounded w-3/4" />
                  <div className="h-3 bg-stone-200 rounded w-1/2" />
                </div>
              </div>
            ))
          ) : places.length === 0 ? (
            <div className="col-span-3 text-center py-16">
              <div className="text-5xl mb-4">🗺️</div>
              <p className="text-stone-500 text-lg font-medium">ไม่พบสถานที่ที่ค้นหา</p>
              <p className="text-stone-400 text-sm mt-1">ลองคำค้นหาอื่น หรือเลือกหมวดหมู่ใหม่</p>
            </div>
          ) : (
            places.map(place => (
              <button key={place.id} onClick={() => setSelectedPlaceId(place.id)}
                className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:shadow-xl transition-all hover:-translate-y-1 text-left w-full cursor-pointer">
                <div className="relative overflow-hidden h-48">
                  <img src={place.coverImage || PLACEHOLDER_IMG} alt={place.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  {place.category && (
                    <span className="absolute top-3 left-3 bg-white/90 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                      {place.category.icon} {place.category.name}
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-base text-stone-800 leading-snug">{place.name}</h3>
                  <p className="text-stone-500 text-sm mt-1">📍 {place.province || '—'}</p>
                  {place.priceRange && (
                    <p className="text-teal-600 text-sm mt-1 font-medium">🎫 {place.priceRange}</p>
                  )}
                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-400 text-sm">★</span>
                      <span className="text-stone-700 font-semibold text-sm">{place.rating?.toFixed(1) ?? '-'}</span>
                      <span className="text-stone-400 text-xs">({place.reviewCount} รีวิว)</span>
                    </div>
                    {place.openTime && (
                      <span className="text-xs text-stone-400">{place.openTime}{place.closeTime ? ` - ${place.closeTime}` : ''}</span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Pagination */}
        {!loading && total > PAGE_SIZE && (
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden ">
            <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={handlePageChange} />
          </div>
        )}
      </div>

      {selectedPlaceId && (
        <PlaceDetailModal placeId={selectedPlaceId} onClose={() => setSelectedPlaceId(null)} />
      )}
    </div>
  );
}
