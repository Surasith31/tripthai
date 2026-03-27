import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import api from "../services/api";
import { useAuthStore } from "../store/authStore";
import { Trip, Place } from "../types";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const THAILAND_CENTER: [number, number] = [13.0, 101.0];

function getTripDays(trip: Trip) {
  const start = new Date(trip.startDate);
  const end = new Date(trip.endDate);
  const diff = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / 86400000) + 1,
  );
  return Array.from({ length: Math.min(diff, 30) }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return {
      value: i + 1,
      short: `วัน ${i + 1}`,
      date: d.toLocaleDateString("th-TH", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    };
  });
}

function MapFly({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      try { map.flyTo(center, zoom, { duration: 0.8 }); } catch { /* map not ready */ }
    }
  }, [center[0], center[1]]);
  return null;
}

function MapFocusPlace({ pos }: { pos: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (pos && Number.isFinite(pos[0]) && Number.isFinite(pos[1])) {
      try { map.flyTo(pos, 11, { duration: 0.7 }); } catch { /* map not ready */ }
    }
  }, [pos?.[0], pos?.[1]]);
  return null;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDist(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} ม.` : `${km.toFixed(1)} กม.`;
}

export default function TripPlanner() {
  const { isAuthenticated } = useAuthStore();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [mobileTab, setMobileTab] = useState<"plan" | "map">("plan");
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth >= 768);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // create trip modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", startDate: "", endDate: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [addError, setAddError] = useState("");

  // search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [addingDay, setAddingDay] = useState(1);
  const [addedId, setAddedId] = useState<number | null>(null);
  const [focusedPos, setFocusedPos] = useState<[number, number] | null>(null);
  const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAuthenticated) loadTrips();
  }, [isAuthenticated]);

  useEffect(() => {
    if (searchRef.current) clearTimeout(searchRef.current);
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    searchRef.current = setTimeout(async () => {
      try {
        const res = await api.get("/place", {
          params: { search: searchQuery, pageSize: 8 },
        });
        setSearchResults(res.data);
      } catch {}
    }, 300);
  }, [searchQuery]);

  const loadTrips = async () => {
    try {
      const res = await api.get("/trip");
      setTrips(res.data);
      if (res.data.length > 0) setSelectedTrip(res.data[0]);
    } catch {}
  };

  const createTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    try {
      const res = await api.post("/trip", {
        title: form.title,
        startDate: `${form.startDate}T12:00:00`,
        endDate: `${form.endDate}T12:00:00`,
        isPublic: false,
      });
      const newTrip = { ...res.data, items: [] };
      setTrips((prev) => [newTrip, ...prev]);
      setSelectedTrip(newTrip);
      setAddingDay(1);
      setForm({ title: "", startDate: "", endDate: "" });
      setShowCreate(false);
    } catch (err: any) {
      setCreateError(
        err.response?.data?.message ?? "สร้างทริปไม่สำเร็จ กรุณาลองใหม่",
      );
    }
    setCreating(false);
  };

  const deleteTrip = async (id: number) => {
    if (!confirm("ลบทริปนี้?")) return;
    await api.delete(`/trip/${id}`);
    const updated = trips.filter((t) => t.id !== id);
    setTrips(updated);
    setSelectedTrip(updated[0] ?? null);
  };

  const addPlace = async (place: Place) => {
    if (!selectedTrip) return;
    setAddError("");
    try {
      const res = await api.post(`/trip/${selectedTrip.id}/items`, {
        placeId: place.id,
        dayNumber: addingDay,
        note: "",
      });
      const updated = {
        ...selectedTrip,
        items: [...(selectedTrip.items ?? []), { ...res.data, place }],
      };
      setSelectedTrip(updated);
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setAddedId(place.id);
      setTimeout(() => setAddedId(null), 1500);
      setSearchQuery("");
      setSearchResults([]);
    } catch (err: any) {
      setAddError(err.response?.data?.message ?? "เพิ่มสถานที่ไม่สำเร็จ");
      setTimeout(() => setAddError(""), 3000);
    }
  };

  const removeItem = async (itemId: number) => {
    if (!selectedTrip) return;
    await api.delete(`/trip/${selectedTrip.id}/items/${itemId}`);
    const updated = {
      ...selectedTrip,
      items: selectedTrip.items?.filter((i) => i.id !== itemId) ?? [],
    };
    setSelectedTrip(updated);
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const tripDays = selectedTrip ? getTripDays(selectedTrip) : [];
  const usedDays = Array.from(
    new Set(selectedTrip?.items?.map((i) => i.dayNumber) ?? []),
  ).sort((a, b) => a - b);

  const mapMarkers =
    selectedTrip?.items
      ?.filter((i) => Number.isFinite(i.place?.lat) && Number.isFinite(i.place?.lng) && i.place!.lat !== 0 && i.place!.lng !== 0)
      .map((i) => ({
        lat: i.place!.lat,
        lng: i.place!.lng,
        name: i.place!.name,
        province: i.place!.province,
        day: i.dayNumber,
      })) ?? [];

  const firstValidMarker = mapMarkers.find(
    (m) => Number.isFinite(m.lat) && Number.isFinite(m.lng) && m.lat !== 0 && m.lng !== 0,
  );
  const mapCenter: [number, number] = firstValidMarker
    ? [firstValidMarker.lat, firstValidMarker.lng]
    : THAILAND_CENTER;
  const mapZoom = firstValidMarker ? 8 : 6;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center">
          <div className="text-6xl mb-4">🗺️</div>
          <h2 className="text-2xl font-bold text-stone-800 mb-2">
            วางแผนทริปของคุณ
          </h2>
          <p className="text-stone-500 mb-6">
            กรุณาเข้าสู่ระบบเพื่อสร้างและจัดการทริป
          </p>
          <Link
            to="/login"
            className="bg-teal-700 text-white px-8 py-3 rounded-xl font-semibold hover:bg-teal-800 transition-colors cursor-pointer"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  // ── Create trip modal ──────────────────────────────────
  const CreateModal = showCreate && (
    <div className="fixed inset-0 z-2000 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setShowCreate(false)}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <h2 className="text-lg font-bold text-stone-800 mb-4">
          ✈️ สร้างทริปใหม่
        </h2>
        <form onSubmit={createTrip} className="space-y-3">
          <div>
            <label className="text-xs text-stone-500 font-medium mb-1 block">
              ชื่อทริป
            </label>
            <input
              type="text"
              value={form.title}
              autoFocus
              required
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="เช่น เที่ยวเหนือ, ทะเลใต้"
              className="w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-stone-500 font-medium mb-1 block">
                วันเริ่ม
              </label>
              <input
                type="date"
                value={form.startDate}
                required
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="text-xs text-stone-500 font-medium mb-1 block">
                วันสิ้นสุด
              </label>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                required
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
          {createError && (
            <p className="text-red-500 text-xs text-center">{createError}</p>
          )}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowCreate(false);
                setCreateError("");
              }}
              className="flex-1 border border-stone-200 text-stone-500 py-2.5 rounded-xl text-sm font-semibold hover:bg-stone-50 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={creating}
              className="flex-1 bg-teal-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {creating ? "กำลังสร้าง..." : "สร้างทริป"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // ── Polylines per day ──────────────────────────────────
  const dayColors = [
    "#0d9488",
    "#f59e0b",
    "#6366f1",
    "#ec4899",
    "#10b981",
    "#f97316",
  ];

  const dayLines = usedDays
    .map((day, di) => {
      const items = (selectedTrip?.items ?? [])
        .filter(
          (i) =>
            i.dayNumber === day &&
            Number.isFinite(i.place?.lat) &&
            Number.isFinite(i.place?.lng) &&
            i.place!.lat !== 0 && i.place!.lng !== 0,
        )
        .sort((a, b) => a.orderIndex - b.orderIndex);

      return items.slice(0, -1).map((item, idx) => {
        const next = items[idx + 1];
        const from: [number, number] = [item.place!.lat, item.place!.lng!];
        const to: [number, number] = [next.place!.lat, next.place!.lng!];
        const dist = haversineKm(from[0], from[1], to[0], to[1]);
        const mid: [number, number] = [
          (from[0] + to[0]) / 2,
          (from[1] + to[1]) / 2,
        ];
        const color = dayColors[di % dayColors.length];
        return { from, to, mid, dist, color, key: `${day}-${idx}` };
      });
    })
    .flat();

  // ── Map ────────────────────────────────────────────────
  const TheMap = (
    <MapContainer
      center={mapCenter}
      zoom={mapZoom}
      style={{ width: "100%", height: "100%" }}
    >
      <MapFly center={mapCenter} zoom={mapZoom} />
      <MapFocusPlace pos={focusedPos} />
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      {/* Distance lines */}
      {dayLines.map((line) => (
        <Polyline
          key={line.key}
          positions={[line.from, line.to]}
          pathOptions={{
            color: line.color,
            weight: 2.5,
            dashArray: "6 5",
            opacity: 0.8,
          }}
        >
          <Tooltip sticky={false} permanent={false} direction="center">
            <span className="text-xs font-semibold">
              {formatDist(line.dist)}
            </span>
          </Tooltip>
        </Polyline>
      ))}

      {mapMarkers.map((m, i) => (
        <Marker key={i} position={[m.lat, m.lng]}>
          <Popup>
            <p className="font-bold text-sm">{m.name}</p>
            <p className="text-xs text-stone-500">📍 {m.province}</p>
            <p className="text-xs text-teal-600 font-medium mt-1">
              วันที่ {m.day}
            </p>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );

  // ── Sidebar ────────────────────────────────────────────
  // Layout: flex-col, no scroll on sidebar itself
  // Only the places list (flex-1) scrolls internally
  const Sidebar = (
    <div className="flex flex-col h-full bg-white overflow-hidden">
      {/* ① Trip selector — fixed height */}
      <div className="shrink-0 px-4 pt-4 pb-3 border-b border-stone-100">
        <div className="flex items-center gap-2">
          {trips.length > 0 ? (
            <select
              value={selectedTrip?.id ?? ""}
              onChange={(e) => {
                const t = trips.find((t) => t.id === Number(e.target.value));
                if (t) {
                  setSelectedTrip(t);
                  setAddingDay(1);
                  setSearchQuery("");
                  setSearchResults([]);
                }
              }}
              className="flex-1 border border-stone-200 rounded-xl px-3 py-2 text-sm font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white truncate cursor-pointer"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          ) : (
            <span className="flex-1 text-sm text-stone-400">ยังไม่มีทริป</span>
          )}
          <button
            onClick={() => setShowCreate(true)}
            className="shrink-0 bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
            title="สร้างทริปใหม่"
          >
            +
          </button>
          {selectedTrip && (
            <button
              onClick={() => deleteTrip(selectedTrip.id)}
              className="shrink-0 border border-stone-200 text-stone-400 hover:text-red-400 hover:border-red-200 text-sm w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
              title="ลบทริปนี้"
            >
              🗑
            </button>
          )}
        </div>

        {/* trip meta — 1 compact line */}
        {selectedTrip && (
          <p className="text-xs text-stone-400 mt-2 leading-snug">
            📅{" "}
            {new Date(selectedTrip.startDate).toLocaleDateString("th-TH", {
              day: "numeric",
              month: "short",
              year: "2-digit",
            })}{" "}
            –{" "}
            {new Date(selectedTrip.endDate).toLocaleDateString("th-TH", {
              day: "numeric",
              month: "short",
              year: "2-digit",
            })}
            <span className="mx-1.5 text-stone-300">·</span>
            <span className="text-teal-600 font-semibold">
              {tripDays.length} วัน
            </span>
            <span className="mx-1.5 text-stone-300">·</span>
            <span className="text-teal-600 font-semibold">
              {selectedTrip.items?.length ?? 0} สถานที่
            </span>
          </p>
        )}
      </div>

      {selectedTrip ? (
        <>
          {/* ② Day chips — fixed height */}
          <div className="shrink-0 px-4 py-2.5 border-b border-stone-100">
            <div className="flex gap-1.5 flex-wrap">
              {tripDays.map((d) => (
                <button
                  key={d.value}
                  onClick={() => {
                    setAddingDay(d.value);
                    searchInputRef.current?.focus();
                  }}
                  title={`${d.short} — ${d.date}`}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    addingDay === d.value
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-white text-stone-500 border-stone-200 hover:border-teal-400 hover:text-teal-700"
                  }`}
                >
                  {d.short}
                </button>
              ))}
            </div>
          </div>

          {/* ③ Search — fixed height, results float */}
          <div className="shrink-0 px-4 py-3 border-b border-stone-100 relative">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-sm pointer-events-none">
                🔍
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`เพิ่มสถานที่ใน ${tripDays.find((d) => d.value === addingDay)?.short ?? "วัน 1"}...`}
                className="w-full border border-stone-200 rounded-xl pl-9 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-300 hover:text-stone-500 text-lg leading-none cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            {/* Floating results — absolutely positioned, overlays places list */}
            {searchResults.length > 0 && (
              <div className="absolute left-4 right-4 top-full mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden divide-y divide-stone-50 max-h-60 overflow-y-auto">
                {searchResults.map((place) => (
                  <button
                    key={place.id}
                    onClick={() => addPlace(place)}
                    disabled={addedId === place.id}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors group cursor-pointer ${
                      addedId === place.id
                        ? "bg-emerald-50"
                        : "hover:bg-teal-50"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-800 truncate">
                        {place.name}
                      </p>
                      <p className="text-xs text-stone-400">
                        📍 {place.province}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                        addedId === place.id
                          ? "bg-emerald-500 text-white"
                          : "bg-stone-100 text-stone-600 group-hover:bg-teal-600 group-hover:text-white"
                      }`}
                    >
                      {addedId === place.id ? "✓" : "+"}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {searchQuery.length >= 2 && searchResults.length === 0 && (
              <p className="text-xs text-stone-400 text-center mt-2">
                ไม่พบสถานที่
              </p>
            )}
            {addError && (
              <p className="text-xs text-red-500 text-center mt-2">
                {addError}
              </p>
            )}
          </div>

          {/* ④ Places by day — flex-1, only this scrolls */}
          <div className="flex-1 overflow-y-auto">
            {usedDays.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
                <div className="text-4xl mb-2">📍</div>
                <p className="text-stone-400 text-sm font-medium">
                  ยังไม่มีสถานที่
                </p>
                <p className="text-stone-300 text-xs mt-1">
                  ค้นหาและกด + เพื่อเพิ่ม
                </p>
              </div>
            ) : (
              <div className="px-4 py-3 space-y-3">
                {usedDays.map((day) => {
                  const dayInfo = tripDays.find((d) => d.value === day);
                  const items =
                    selectedTrip.items?.filter((i) => i.dayNumber === day) ??
                    [];
                  return (
                    <div
                      key={day}
                      className="rounded-2xl border border-stone-100 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-4 py-2.5 bg-linear-to-r from-teal-50 to-emerald-50 border-b border-teal-100">
                        <div>
                          <span className="text-sm font-bold text-teal-800">
                            {dayInfo?.short}
                          </span>
                          <span className="text-xs text-teal-600 ml-2">
                            {dayInfo?.date}
                          </span>
                        </div>
                        <span className="text-xs bg-white text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full font-medium">
                          {items.length} แห่ง
                        </span>
                      </div>
                      <div className="bg-white">
                        {items.map((item, idx) => {
                          const next = items[idx + 1];
                          const dist =
                            item.place?.lat && next?.place?.lat
                              ? haversineKm(
                                  item.place.lat,
                                  item.place.lng!,
                                  next.place.lat,
                                  next.place.lng!,
                                )
                              : null;
                          const pos: [number, number] | undefined = item.place
                            ?.lat
                            ? [item.place.lat, item.place.lng!]
                            : undefined;
                          return (
                            <div key={item.id}>
                              <div
                                onClick={() => {
                                  if (pos) setFocusedPos(pos);
                                }}
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-teal-50 group transition-colors cursor-pointer"
                              >
                                <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-700 text-xs font-bold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-stone-800 truncate">
                                    {item.place?.name}
                                  </p>
                                  <p className="text-xs text-stone-400">
                                    📍 {item.place?.province}
                                  </p>
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeItem(item.id);
                                  }}
                                  className="shrink-0 opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-full text-stone-300 hover:bg-red-50 hover:text-red-400 transition-all text-base cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                              {dist !== null && (
                                <div className="flex items-center gap-2 px-4 py-1">
                                  <div className="w-px h-3 bg-stone-200 ml-3" />
                                  <span className="text-xs text-stone-400 flex items-center gap-1">
                                    <span className="text-stone-300">↕</span>
                                    {formatDist(dist)}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="text-5xl mb-3">✈️</div>
          <p className="text-stone-500 text-sm font-medium">
            กด + เพื่อสร้างทริปใหม่
          </p>
        </div>
      )}
    </div>
  );

  // ── RENDER ────────────────────────────────────────────
  return (
    <div className="flex flex-col overflow-hidden h-[calc(100vh-120px)] md:h-[calc(100vh-64px)]">
      {CreateModal}

      {/* DESKTOP (md+) */}
      <div className="hidden md:flex flex-1 min-h-0">
        {/* Map LEFT */}
        <div className="flex-1 relative min-w-0">
          {isDesktop && TheMap}
          {mapMarkers.length > 0 && (
            <div className="absolute top-4 left-14 z-999 bg-white/90 backdrop-blur-sm shadow rounded-xl px-3 py-1.5 text-xs font-semibold text-teal-800 pointer-events-none flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-500 inline-block" />
              {mapMarkers.length} สถานที่
            </div>
          )}
        </div>

        {/* Sidebar RIGHT — w-96, exact screen height */}
        <div
          className="w-96 shrink-0 border-l border-stone-200 shadow-xl"
          style={{ height: "calc(100vh - 64px)" }}
        >
          {Sidebar}
        </div>
      </div>

      {/* MOBILE (<md) */}
      <div className="md:hidden flex flex-col flex-1 min-h-0">
        <div className="flex-1 min-h-0 relative">
          {mobileTab === "map" ? (
            <div className="absolute inset-0">{TheMap}</div>
          ) : (
            <div className="absolute inset-0">{Sidebar}</div>
          )}
        </div>

        {/* Mobile bottom tabs */}
        <div className="shrink-0 bg-white border-t border-stone-200 flex">
          {[
            { key: "plan" as const, icon: "📋", label: "วางแผน" },
            { key: "map" as const, icon: "🗺️", label: "แผนที่" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setMobileTab(tab.key)}
              className={`flex-1 flex flex-col items-center py-3 gap-0.5 text-xs font-semibold transition-colors border-t-2 ${
                mobileTab === tab.key
                  ? "border-teal-600 text-teal-700"
                  : "border-transparent text-stone-400"
              }`}
            >
              <span className="text-xl">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
