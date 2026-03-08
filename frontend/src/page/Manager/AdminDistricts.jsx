import React, { useState, useEffect } from "react";
import {
  MapPin,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  Users,
  Loader2,
  Building2,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import AdminLayout from "../../component/AdminLayout";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const AdminDistricts = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [districts, setDistricts] = useState([]);
  const [cities, setCities] = useState([]);
  const [teams, setTeams] = useState([]);
  const [filterCityId, setFilterCityId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [expandedDistrict, setExpandedDistrict] = useState(null);

  // 新增行政區 Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCityId, setNewCityId] = useState("");
  const [newDistrictName, setNewDistrictName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDistricts();
    fetchCities();
    fetchTeams();
  }, []);

  const fetchDistricts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/districts/`);
      setDistricts(response.data || []);
    } catch (error) {
      console.error("載入行政區失敗:", error);
      setDistricts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCities = async () => {
    try {
      // 從 districts 資料提取不重複的 city 列表
      const response = await axios.get(`${API}/districts/`);
      const data = response.data || [];
      const cityMap = {};
      data.forEach((d) => {
        if (d.city_id && d.city_name && !cityMap[d.city_id]) {
          cityMap[d.city_id] = { city_id: d.city_id, city_name: d.city_name };
        }
      });
      setCities(Object.values(cityMap));
    } catch (error) {
      console.error("載入城市列表失敗:", error);
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await axios.get(`${API}/teams/`);
      setTeams(response.data || []);
    } catch (error) {
      console.error("載入小組列表失敗:", error);
      setTeams([]);
    }
  };

  const handleAddDistrict = async (e) => {
    e.preventDefault();
    if (!newCityId || !newDistrictName.trim()) return;

    try {
      setSubmitting(true);
      await axios.post(`${API}/districts/`, {
        city_id: newCityId,
        district_name: newDistrictName.trim(),
      });
      alert(`行政區「${newDistrictName.trim()}」已建立`);
      setShowAddModal(false);
      setNewCityId("");
      setNewDistrictName("");
      fetchDistricts();
    } catch (error) {
      console.error("新增行政區失敗:", error);
      const msg = error.response?.data?.error || "新增失敗，請稍後再試";
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = (districtId) => {
    setExpandedDistrict(expandedDistrict === districtId ? null : districtId);
  };

  // 取得某行政區下的小組
  const getTeamsForDistrict = (districtId) => {
    return teams.filter((t) => t.district_id === districtId);
  };

  // 篩選行政區
  const filteredDistricts = districts.filter((d) => {
    if (filterCityId && String(d.city_id) !== String(filterCityId))
      return false;
    if (searchText && !d.district_name.includes(searchText)) return false;
    return true;
  });

  // 依照城市分群
  const groupedByCity = {};
  filteredDistricts.forEach((d) => {
    const key = d.city_name || "未分類";
    if (!groupedByCity[key]) groupedByCity[key] = [];
    groupedByCity[key].push(d);
  });

  return (
    <AdminLayout title="行政區管理">
      {/* 頂部操作列 */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-1 w-full sm:w-auto">
          {/* 城市篩選 */}
          <div className="relative">
            <select
              value={filterCityId}
              onChange={(e) => setFilterCityId(e.target.value)}
              className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm"
            >
              <option value="">全部城市</option>
              {cities.map((c) => (
                <option key={c.city_id} value={c.city_id}>
                  {c.city_name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>

          {/* 搜尋 */}
          <div className="relative flex-1 max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="搜尋行政區..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm"
            />
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors shadow-sm text-sm"
        >
          <Plus size={18} />
          新增行政區
        </button>
      </div>

      {/* 統計卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-medium mb-1">行政區總數</p>
          <p className="text-2xl font-black text-gray-800">
            {districts.length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-medium mb-1">城市數</p>
          <p className="text-2xl font-black text-gray-800">{cities.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-medium mb-1">已配組行政區</p>
          <p className="text-2xl font-black text-green-600">
            {districts.filter((d) => (d.team_count || 0) > 0).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-medium mb-1">未配組行政區</p>
          <p className="text-2xl font-black text-amber-600">
            {districts.filter((d) => (d.team_count || 0) === 0).length}
          </p>
        </div>
      </div>

      {/* 行政區列表 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-blue-50 px-6 py-4 border-b border-blue-200">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <MapPin className="text-blue-600" size={20} />
            行政區列表 ({filteredDistricts.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-blue-600" size={40} />
          </div>
        ) : filteredDistricts.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <MapPin className="mx-auto mb-3 text-gray-300" size={48} />
            <p>
              {searchText || filterCityId
                ? "沒有符合條件的行政區"
                : "尚未建立任何行政區"}
            </p>
          </div>
        ) : (
          <div>
            {Object.entries(groupedByCity).map(([cityName, cityDistricts]) => (
              <div key={cityName}>
                {/* 城市標題列 */}
                <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex items-center gap-2">
                  <Building2 size={16} className="text-gray-500" />
                  <span className="text-sm font-bold text-gray-600">
                    {cityName}
                  </span>
                  <span className="text-xs text-gray-400 ml-1">
                    ({cityDistricts.length} 個行政區)
                  </span>
                </div>

                {/* 該城市下的行政區 */}
                <div className="divide-y divide-gray-100">
                  {cityDistricts.map((district) => {
                    const isExpanded =
                      expandedDistrict === district.district_id;
                    const districtTeams = getTeamsForDistrict(
                      district.district_id,
                    );
                    const teamCount = district.team_count || 0;

                    return (
                      <div key={district.district_id}>
                        {/* 行政區行 */}
                        <div
                          className="px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer flex items-center justify-between"
                          onClick={() => toggleExpand(district.district_id)}
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              {teamCount > 0 ? (
                                isExpanded ? (
                                  <ChevronDown
                                    size={18}
                                    className="text-gray-400"
                                  />
                                ) : (
                                  <ChevronRight
                                    size={18}
                                    className="text-gray-400"
                                  />
                                )
                              ) : (
                                <div className="w-[18px]" />
                              )}
                              <MapPin size={18} className="text-blue-500" />
                            </div>
                            <div>
                              <h3 className="text-base font-bold text-gray-800">
                                {district.district_name}
                              </h3>
                              {district.created_at && (
                                <p className="text-xs text-gray-400 mt-0.5">
                                  建立時間:{" "}
                                  {new Date(
                                    district.created_at,
                                  ).toLocaleDateString("zh-TW")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                                teamCount > 0
                                  ? "bg-green-100 text-green-700 border border-green-300"
                                  : "bg-gray-100 text-gray-500 border border-gray-300"
                              }`}
                            >
                              <Users size={14} />
                              {teamCount} 組
                            </span>
                          </div>
                        </div>

                        {/* 展開：顯示關聯小組 */}
                        {isExpanded && teamCount > 0 && (
                          <div className="bg-blue-50/50 border-t border-blue-100 px-6 py-4">
                            <h4 className="text-sm font-bold text-blue-800 mb-3 flex items-center gap-2">
                              <Users size={16} />
                              此行政區的小組 ({districtTeams.length})
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {districtTeams.map((team) => (
                                <div
                                  key={team.team_id}
                                  className="bg-white rounded-xl p-4 border border-blue-200 shadow-sm"
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-bold text-gray-800">
                                      {team.team_code}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                                        team.status === "active"
                                          ? "bg-green-100 text-green-700"
                                          : "bg-gray-100 text-gray-600"
                                      }`}
                                    >
                                      {team.status === "active"
                                        ? "運作中"
                                        : team.status || "—"}
                                    </span>
                                  </div>
                                  <div className="text-sm text-gray-600 space-y-1">
                                    <p>👤 組長：{team.leader_name || "—"}</p>
                                    <p>
                                      👥 組員：{team.member_count ?? "—"} 人
                                    </p>
                                    <p>
                                      🧑‍🦽 乘客：
                                      {team.passenger_count ?? "—"} 人
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {isExpanded && teamCount === 0 && (
                          <div className="bg-amber-50/50 border-t border-amber-100 px-6 py-4 text-center">
                            <p className="text-sm text-amber-600">
                              此行政區尚未配置小組
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 新增行政區 Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 flex items-center justify-between rounded-t-2xl bg-blue-600">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Plus size={22} />
                新增行政區
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleAddDistrict} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  城市 *
                </label>
                <select
                  required
                  value={newCityId}
                  onChange={(e) => setNewCityId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                >
                  <option value="">請選擇城市</option>
                  {cities.map((c) => (
                    <option key={c.city_id} value={c.city_id}>
                      {c.city_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  行政區名稱 *
                </label>
                <input
                  required
                  type="text"
                  value={newDistrictName}
                  onChange={(e) => setNewDistrictName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                  placeholder="例如：中山區"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : null}
                  確認新增
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDistricts;
