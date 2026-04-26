import React, { useEffect, useState, useMemo, useRef } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Search,
  Plus,
  Edit3,
  Users,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  X,
} from "lucide-react";
import AdminLayout from "../../component/AdminLayout";
import TeamAreaEntryNav from "../../component/TeamAreaEntryNav";

const API_BASE = "http://127.0.0.1:8000/api";

const getDistrictLabel = (district) => {
  if (!district) return "未分類";
  return district.district_code
    ? `${district.district_name} (${district.district_code})`
    : district.district_name || "未分類";
};

// ==========================================
// 小組設定 (§6.1)
// ==========================================
export default function TeamSettings() {
  const { user, isLoggedIn } = useAuth();
  const location = useLocation();
  const hasAppliedNavigationState = useRef(false);

  // --- State ---
  const [teams, setTeams] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [allDrivers, setAllDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 篩選
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterTeamCode, setFilterTeamCode] = useState("");
  const [filterLeaderName, setFilterLeaderName] = useState("");

  // 展開乘客分配
  const [expandedTeamId, setExpandedTeamId] = useState(null);
  const [teamDetail, setTeamDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);

  // 表單
  const [formDistrictId, setFormDistrictId] = useState("");
  const [formLeaderId, setFormLeaderId] = useState("");
  const [formMemberIds, setFormMemberIds] = useState([]);

  const unassignedDrivers = useMemo(
    () => allDrivers.filter((driver) => driver.team_id == null),
    [allDrivers],
  );

  // --- Data Fetching ---
  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (filterDistrict) params.append("district_id", filterDistrict);
      if (filterTeamCode) params.append("team_code", filterTeamCode);
      if (filterLeaderName) params.append("leader_name", filterLeaderName);

      const res = await axios.get(`${API_BASE}/teams/?${params.toString()}`);
      setTeams(res.data);
    } catch (err) {
      console.error(err);
      setError("無法載入小組列表");
    } finally {
      setLoading(false);
    }
  };

  const fetchDistricts = async () => {
    try {
      const res = await axios.get(`${API_BASE}/districts/`);
      setDistricts(res.data);
    } catch (err) {
      console.error("無法載入行政區", err);
    }
  };

  const fetchAllDrivers = async () => {
    try {
      const res = await axios.get(`${API_BASE}/drivers/`);
      setAllDrivers(res.data);
    } catch (err) {
      console.error("無法載入司機列表", err);
    }
  };

  useEffect(() => {
    fetchTeams();
    fetchDistricts();
    fetchAllDrivers();
  }, []);

  // 篩選變更時重新查詢
  useEffect(() => {
    const timer = setTimeout(() => fetchTeams(), 300);
    return () => clearTimeout(timer);
  }, [filterDistrict, filterTeamCode, filterLeaderName]);

  // --- 乘客分配展開 (§6.1.4) ---
  const handleToggleDetail = async (teamId) => {
    if (expandedTeamId === teamId) {
      setExpandedTeamId(null);
      setTeamDetail(null);
      return;
    }
    setExpandedTeamId(teamId);
    setDetailLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/teams/${teamId}/`);
      setTeamDetail(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  // --- 新增小組 (§6.1.2) ---
  const openCreateModal = (initialDistrictId = "") => {
    setFormDistrictId(initialDistrictId ? String(initialDistrictId) : "");
    setFormLeaderId("");
    setFormMemberIds([]);
    setShowCreateModal(true);
  };

  useEffect(() => {
    const districtId = location.state?.districtId;
    const shouldOpenCreateModal = location.state?.openCreateModal;

    if (
      hasAppliedNavigationState.current ||
      !shouldOpenCreateModal ||
      districts.length === 0
    ) {
      return;
    }

    hasAppliedNavigationState.current = true;

    if (districtId) {
      setFilterDistrict(String(districtId));
      openCreateModal(String(districtId));
      return;
    }

    openCreateModal();
  }, [districts, location.state]);

  const handleCreate = async () => {
    if (!formDistrictId || !formLeaderId) {
      alert("請選擇行政區和組長");
      return;
    }
    const memberIds = [...formMemberIds];
    if (!memberIds.includes(Number(formLeaderId))) {
      memberIds.unshift(Number(formLeaderId));
    }
    if (memberIds.length < 2) {
      alert("小組人數不足，建議至少 2 人");
      return;
    }
    try {
      await axios.post(`${API_BASE}/teams/`, {
        district_id: Number(formDistrictId),
        leader_id: Number(formLeaderId),
        member_ids: memberIds,
      });
      alert("✅ 小組已建立");
      setShowCreateModal(false);
      fetchTeams();
    } catch (err) {
      alert(err.response?.data?.error || "建立失敗");
    }
  };

  // --- 編輯小組 (§6.1.3) ---
  const openEditModal = async (team) => {
    setEditingTeam(team);
    setDetailLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/teams/${team.team_id}/`);
      const detail = res.data;
      setFormLeaderId(
        detail.members.find((m) => m.is_team_leader)?.driver_id?.toString() ||
          "",
      );
      setFormMemberIds(detail.members.map((m) => m.driver_id));
      setShowEditModal(true);
    } catch (err) {
      alert("無法載入小組資料");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!editingTeam) return;
    try {
      await axios.put(`${API_BASE}/teams/${editingTeam.team_id}/`, {
        leader_id: Number(formLeaderId),
        member_ids: formMemberIds.map(Number),
      });
      alert("✅ 小組已更新");
      setShowEditModal(false);
      setEditingTeam(null);
      fetchTeams();
      // 如果正在展開這個小組，刷新詳情
      if (expandedTeamId === editingTeam.team_id) {
        handleToggleDetail(editingTeam.team_id);
      }
    } catch (err) {
      alert(
        err.response?.data?.error || err.response?.data?.message || "更新失敗",
      );
    }
  };

  // 組員多選 toggle
  const toggleMember = (driverId) => {
    setFormMemberIds((prev) =>
      prev.includes(driverId)
        ? prev.filter((id) => id !== driverId)
        : prev.length < 3
          ? [...prev, driverId]
          : prev,
    );
  };

  // --- 按行政區分組 ---
  const groupedTeams = useMemo(() => {
    const map = {};
    teams.forEach((t) => {
      const key = t.district_name || "未分類";
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [teams]);

  // ==========================================
  // Render
  // ==========================================
  return (
    <AdminLayout title="小組設定">
      <div className="max-w-6xl mx-auto">
        <TeamAreaEntryNav />

        {/* Header Action */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            新增小組
          </button>
        </div>

        {/* 篩選 (§6.1.1) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                行政區
              </label>
              <select
                value={filterDistrict}
                onChange={(e) => setFilterDistrict(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">全部行政區</option>
                {districts.map((d) => (
                  <option key={d.district_id} value={d.district_id}>
                    {getDistrictLabel(d)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                組別 ID
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="搜尋組別代碼…"
                  value={filterTeamCode}
                  onChange={(e) => setFilterTeamCode(e.target.value)}
                  className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                組長姓名
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="搜尋組長…"
                  value={filterLeaderName}
                  onChange={(e) => setFilterLeaderName(e.target.value)}
                  className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* 小組列表 */}
        {loading ? (
          <div className="text-center py-16 text-slate-500">載入中…</div>
        ) : teams.length === 0 ? (
          <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-200 text-center">
            <div className="text-slate-300 text-5xl mb-4">📋</div>
            <h3 className="text-lg font-medium text-slate-900">
              目前沒有小組資料
            </h3>
            <p className="text-slate-500 text-sm mt-1">
              點擊「新增小組」來建立第一個小組
            </p>
          </div>
        ) : (
          Object.entries(groupedTeams).map(([districtName, districtTeams]) => (
            <div key={districtName} className="mb-6">
              <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
                {districtName}（{districtTeams.length} 組）
              </h2>
              <div className="space-y-3">
                {districtTeams.map((team) => (
                  <div
                    key={team.team_id}
                    className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    {/* 小組卡片 */}
                    <div className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="bg-blue-50 p-2.5 rounded-lg">
                            <Users className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">
                                {team.team_code}
                              </span>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  team.status === "active"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {team.status === "active"
                                  ? "活躍"
                                  : team.status || "—"}
                              </span>
                            </div>
                            <div className="text-sm text-slate-500 mt-0.5">
                              組長：{team.leader_name || "未指定"}
                            </div>
                          </div>
                        </div>

                        {/* 統計 */}
                        <div className="flex items-center gap-6 text-sm">
                          <div className="text-center">
                            <div className="font-bold text-slate-900">
                              {team.member_count}
                            </div>
                            <div className="text-xs text-slate-500">組員</div>
                          </div>
                          <div className="text-center">
                            <div
                              className={`font-bold ${
                                team.passenger_count > 150
                                  ? "text-red-600"
                                  : "text-slate-900"
                              }`}
                            >
                              {team.passenger_count}
                              {team.passenger_count > 150 && (
                                <AlertTriangle className="w-3.5 h-3.5 inline ml-1 text-red-500" />
                              )}
                            </div>
                            <div className="text-xs text-slate-500">乘客</div>
                          </div>

                          {/* 操作 */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditModal(team)}
                              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                              title="編輯小組"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleDetail(team.team_id)}
                              className={`p-2 rounded-lg border transition-colors ${
                                expandedTeamId === team.team_id
                                  ? "bg-blue-50 border-blue-200 text-blue-600"
                                  : "border-slate-200 hover:bg-slate-50 text-slate-600"
                              }`}
                              title="乘客分配檢視"
                            >
                              {expandedTeamId === team.team_id ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* §6.1.4 乘客分配展開 */}
                    {expandedTeamId === team.team_id && (
                      <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-5">
                        {detailLoading ? (
                          <div className="text-center py-4 text-slate-500 text-sm">
                            載入中…
                          </div>
                        ) : teamDetail ? (
                          <div>
                            {/* 組員＆乘客統計 */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                              {teamDetail.members.map((m) => (
                                <div
                                  key={m.driver_id}
                                  className={`bg-white rounded-lg border p-3 ${
                                    m.over_limit
                                      ? "border-red-300 bg-red-50"
                                      : "border-slate-200"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <span className="font-medium text-slate-900">
                                        {m.driver_name}
                                      </span>
                                      {m.is_team_leader && (
                                        <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                                          組長
                                        </span>
                                      )}
                                      {m.over_limit && (
                                        <span className="ml-2 text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                                          超過上限
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className={`text-sm font-bold ${
                                        m.over_limit
                                          ? "text-red-600"
                                          : "text-slate-700"
                                      }`}
                                    >
                                      {m.passenger_count} 位乘客
                                      {m.over_limit && (
                                        <span className="text-xs text-red-500 ml-1">
                                          (超限!)
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-xs text-slate-500 mt-1">
                                    車牌：{m.plate_number || "—"} ｜上限 50 人
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* 超限警示 */}
                            {teamDetail.over_team_limit && (
                              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>
                                  小組乘客總數（
                                  {teamDetail.total_passenger_count}
                                  ）已超過上限 150 人，建議重新調整小組合併與區域分配
                                </span>
                              </div>
                            )}

                            {(teamDetail.over_team_limit ||
                              teamDetail.members.some((m) => m.over_limit)) && (
                              <div className="flex flex-wrap items-center gap-2 mb-3">
                                {teamDetail.members.some((m) => m.over_limit) && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    司機乘客數超過 50 人
                                  </span>
                                )}
                                {teamDetail.over_team_limit && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    全組乘客數超過 150 人
                                  </span>
                                )}
                              </div>
                            )}

                            {/* 乘客清單 */}
                            <h4 className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
                              乘客清單（{teamDetail.passengers.length}）
                            </h4>
                            {teamDetail.passengers.length === 0 ? (
                              <div className="text-sm text-slate-500 text-center py-4">
                                尚無乘客
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                                      <th className="pb-2 font-medium">
                                        乘客姓名
                                      </th>
                                      <th className="pb-2 font-medium">電話</th>
                                      <th className="pb-2 font-medium">住址</th>
                                      <th className="pb-2 font-medium">
                                        指定司機
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {teamDetail.passengers.map((p) => (
                                      <tr
                                        key={p.passenger_id}
                                        className="hover:bg-white"
                                      >
                                        <td className="py-2 font-medium text-slate-900">
                                          {p.passenger_name}
                                        </td>
                                        <td className="py-2 text-slate-600">
                                          {p.phone || "—"}
                                        </td>
                                        <td className="py-2 text-slate-600 truncate max-w-[200px]">
                                          {p.home_address || "—"}
                                        </td>
                                        <td className="py-2 text-slate-600">
                                          {p.preferred_driver_name || "—"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ==========================================
          新增小組 Modal (§6.1.2)
          ========================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">新增小組</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* 行政區 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  所屬行政區 *
                </label>
                <select
                  value={formDistrictId}
                  onChange={(e) => setFormDistrictId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">請選擇行政區</option>
                  {districts.map((d) => (
                    <option key={d.district_id} value={d.district_id}>
                      {getDistrictLabel(d)}
                    </option>
                  ))}
                </select>
              </div>

              {/* 組長 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  組長 *
                </label>
                <select
                  value={formLeaderId}
                  onChange={(e) => {
                    const lid = Number(e.target.value);
                    setFormLeaderId(e.target.value);
                    // 自動加入組員
                    if (lid && !formMemberIds.includes(lid)) {
                      setFormMemberIds((prev) =>
                        prev.length < 3
                          ? [lid, ...prev]
                          : [lid, ...prev.slice(0, 2)],
                      );
                    }
                  }}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">請選擇組長</option>
                  {unassignedDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.username} (ID: {d.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* 組員選擇 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  組員（最多 3 人含組長）
                </label>
                <div className="border border-slate-200 rounded-lg max-h-48 overflow-y-auto">
                  {unassignedDrivers.map((d) => (
                    <label
                      key={d.id}
                      className={`flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 ${
                        formMemberIds.includes(d.id) ? "bg-blue-50" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formMemberIds.includes(d.id)}
                        onChange={() => toggleMember(d.id)}
                        disabled={
                          !formMemberIds.includes(d.id) &&
                          formMemberIds.length >= 3
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">
                        {d.username}
                      </span>
                      {Number(formLeaderId) === d.id && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                          組長
                        </span>
                      )}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  已選 {formMemberIds.length}/3 人
                  {formMemberIds.length < 2 && (
                    <span className="text-red-500 ml-2">
                      小組人數不足，建議至少 2 人
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-slate-200">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                disabled={formMemberIds.length < 2}
                className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                建立小組
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          編輯小組 Modal (§6.1.3)
          ========================================== */}
      {showEditModal && editingTeam && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                編輯小組 — {editingTeam.team_code}
              </h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingTeam(null);
                }}
                className="p-1 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* 組長 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  組長（需為該組現有組員）
                </label>
                <select
                  value={formLeaderId}
                  onChange={(e) => setFormLeaderId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">請選擇組長</option>
                  {formMemberIds.map((mid) => {
                    const d = allDrivers.find((dd) => dd.id === mid);
                    return d ? (
                      <option key={d.id} value={d.id}>
                        {d.username} (ID: {d.id})
                      </option>
                    ) : null;
                  })}
                </select>
              </div>

              {/* 組員選擇 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  組員（最多 3 人含組長）
                </label>
                <div className="border border-slate-200 rounded-lg max-h-48 overflow-y-auto">
                  {allDrivers.map((d) => (
                    <label
                      key={d.id}
                      className={`flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 ${
                        formMemberIds.includes(d.id) ? "bg-blue-50" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formMemberIds.includes(d.id)}
                        onChange={() => toggleMember(d.id)}
                        disabled={
                          !formMemberIds.includes(d.id) &&
                          formMemberIds.length >= 3
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">
                        {d.username}
                      </span>
                      {Number(formLeaderId) === d.id && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                          組長
                        </span>
                      )}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  已選 {formMemberIds.length}/3 人
                  {formMemberIds.length < 2 && (
                    <span className="text-red-500 ml-2">⚠ 小組至少需 2 人</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-slate-200">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingTeam(null);
                }}
                className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleEdit}
                disabled={formMemberIds.length < 2}
                className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                儲存變更
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
