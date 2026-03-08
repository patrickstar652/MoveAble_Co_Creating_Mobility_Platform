import React, { useState, useEffect } from "react";
import {
  Scissors,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Users,
  GitBranch,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const DriverRequest = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState([]);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [teamInfo, setTeamInfo] = useState(null);

  // 申請表單
  const [formData, setFormData] = useState({
    reason: "",
    split: "",
  });

  useEffect(() => {
    fetchRequests();
    fetchTeamInfo();
  }, []);

  const fetchTeamInfo = async () => {
    try {
      const teamId = user?.team_id;
      if (!teamId) return;
      const teamRes = await axios.get(`${API}/teams/${teamId}/`);
      setTeamInfo(teamRes.data);
    } catch (error) {
      console.error("載入小組資訊失敗:", error);
    }
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = {};
      if (user?.id) {
        params.applicant_user_id = user.id;
      }
      const res = await axios.get(`${API}/team-split/`, { params });
      setRequests(res.data || []);
    } catch (error) {
      console.error("載入拆組申請記錄失敗:", error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  // 根據組員數與乘客數自動判斷申請類型
  const getAutoRequestType = () => {
    if (!teamInfo) return { type: "add_driver", label: "新增司機" };
    const memberCount = teamInfo.members?.length || 0;
    const passengerCount = teamInfo.total_passenger_count || 0;
    if (memberCount >= 3 && passengerCount > 150) {
      return { type: "split_team", label: "拆分小組" };
    }
    return { type: "add_driver", label: "新增司機" };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.reason.trim()) {
      alert("請填寫申請理由");
      return;
    }
    if (!teamInfo?.team_id) {
      alert("無法取得小組資訊，請重新整理頁面");
      return;
    }

    const autoType = getAutoRequestType();

    try {
      setSubmitting(true);
      await axios.post(`${API}/team-split/`, {
        team_id: teamInfo.team_id,
        applicant_user_id: user.id,
        reason: formData.reason,
        split: autoType.type === "split_team" ? formData.split : "",
      });
      alert(`${autoType.label}申請已送出，等待管理員審核`);
      setShowRequestForm(false);
      setFormData({ reason: "", split: "" });
      fetchRequests();
    } catch (error) {
      const msg = error.response?.data?.error || "送出失敗，請稍後再試";
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case "applied":
        return {
          label: "已申請",
          color: "bg-amber-100 text-amber-700 border-amber-300",
          icon: <Clock size={16} />,
        };
      case "reviewing":
        return {
          label: "審核中",
          color: "bg-blue-100 text-blue-700 border-blue-300",
          icon: <Loader2 size={16} className="animate-spin" />,
        };
      case "approved":
        return {
          label: "已通過",
          color: "bg-green-100 text-green-700 border-green-300",
          icon: <CheckCircle size={16} />,
        };
      case "rejected":
        return {
          label: "已駁回",
          color: "bg-red-100 text-red-700 border-red-300",
          icon: <XCircle size={16} />,
        };
      default:
        return {
          label: status || "未知",
          color: "bg-gray-100 text-gray-700 border-gray-300",
          icon: <AlertCircle size={16} />,
        };
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    return d.toLocaleString("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const autoType = getAutoRequestType();
  const memberCount = teamInfo?.members?.length || 0;
  const passengerCount = teamInfo?.total_passenger_count || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Scissors className="text-blue-600" size={32} />
            拆組申請
          </h1>
          <p className="text-gray-500 mt-1">提交拆組申請，由管理員審核</p>
        </div>

        {/* 小組現況卡片 */}
        {teamInfo && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Users size={20} className="text-blue-600" />
              本組現況數據
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                <p className="text-sm text-blue-600 mb-1">小組編號</p>
                <p className="text-2xl font-bold text-blue-700">
                  {teamInfo.team_code}
                </p>
              </div>
              <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-200">
                <p className="text-sm text-indigo-600 mb-1">所屬行政區</p>
                <p className="text-lg font-semibold text-indigo-700">
                  {teamInfo.district_name || "—"}
                </p>
              </div>
              <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                <p className="text-sm text-green-600 mb-1">組員人數</p>
                <p className="text-2xl font-bold text-green-700">
                  {memberCount} 人
                </p>
              </div>
              <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
                <p className="text-sm text-purple-600 mb-1">服務乘客數</p>
                <p className="text-2xl font-bold text-purple-700">
                  {passengerCount} 人
                </p>
              </div>
            </div>

            {/* 自動判斷類型提示 */}
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="text-blue-600 shrink-0" size={20} />
              <p className="text-sm text-blue-700">
                {memberCount < 3 ? (
                  <>
                    組員不足 3 人，可申請<strong>「新增司機」</strong>
                  </>
                ) : passengerCount > 150 ? (
                  <>
                    組員已滿 3 人且乘客超過 150 人，可申請
                    <strong>「拆分小組」</strong>
                  </>
                ) : (
                  <>
                    目前組員 {memberCount} 人、乘客 {passengerCount} 人，可申請
                    <strong>「新增司機」</strong>
                  </>
                )}
              </p>
            </div>

            {/* 組員列表 */}
            {teamInfo.members && teamInfo.members.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-600 mb-2">
                  組員名單
                </p>
                <div className="flex flex-wrap gap-2">
                  {teamInfo.members.map((m) => (
                    <span
                      key={m.driver_id}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                        m.is_team_leader
                          ? "bg-amber-100 text-amber-800 border border-amber-300"
                          : "bg-gray-100 text-gray-700 border border-gray-200"
                      }`}
                    >
                      {m.driver_name} {m.is_team_leader ? "(組長)" : ""}
                      <span className="text-xs text-gray-500 ml-1">
                        — {m.passenger_count} 位乘客
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 新增申請按鈕 */}
        <div className="mb-6">
          <button
            onClick={() => setShowRequestForm(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!teamInfo}
          >
            <GitBranch size={20} />
            提交拆組申請
          </button>
          {!teamInfo && !loading && (
            <p className="text-sm text-gray-400 mt-2">
              載入小組資訊中，或您尚未被指派至任何小組
            </p>
          )}
        </div>

        {/* 申請記錄列表 */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">
              拆組申請記錄
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-blue-600" size={40} />
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <Scissors className="mx-auto mb-3 text-gray-300" size={48} />
              <p>目前沒有拆組申請記錄</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {requests.map((req) => {
                const statusConfig = getStatusConfig(req.status);
                return (
                  <div
                    key={req.request_id}
                    className="p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-800">
                            申請 #{req.request_id}
                          </h3>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium border ${statusConfig.color} flex items-center gap-1`}
                          >
                            {statusConfig.icon}
                            {statusConfig.label}
                          </span>
                          <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {req.request_type_label || req.request_type}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">
                          小組：
                          <strong>{req.team_code || `#${req.team_id}`}</strong>
                          {req.district_name && ` (${req.district_name})`}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="grid grid-cols-2 gap-4">
                        <p>
                          <strong>當時組員數：</strong>
                          {req.current_member_count ?? "—"} 人
                        </p>
                        <p>
                          <strong>當時乘客數：</strong>
                          {req.current_passenger_count ?? "—"} 人
                        </p>
                      </div>
                      <p>
                        <strong>申請理由：</strong>
                        {req.reason}
                      </p>
                      {req.split && (
                        <p>
                          <strong>建議拆法：</strong>
                          {req.split}
                        </p>
                      )}
                      <p>
                        <strong>申請人：</strong>
                        {req.applicant_name || "—"}
                      </p>
                      <p>
                        <strong>申請時間：</strong>
                        {formatDate(req.created_at)}
                      </p>

                      {req.status === "approved" && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-green-700">
                            <strong>✓ 審核通過</strong>
                          </p>
                          {req.reviewed_at && (
                            <p className="text-green-700 text-xs mt-1">
                              審核時間：{formatDate(req.reviewed_at)}
                            </p>
                          )}
                          {req.reviewer_name && (
                            <p className="text-green-700 text-xs">
                              審核者：{req.reviewer_name}
                            </p>
                          )}
                        </div>
                      )}
                      {req.status === "rejected" && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <p className="text-red-700">
                            <strong>✗ 已駁回</strong>
                          </p>
                          {req.rejection_reason && (
                            <p className="text-red-700 text-sm mt-1">
                              駁回原因：{req.rejection_reason}
                            </p>
                          )}
                          {req.reviewed_at && (
                            <p className="text-red-700 text-xs mt-1">
                              審核時間：{formatDate(req.reviewed_at)}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 新增拆組申請 Modal */}
      {showRequestForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowRequestForm(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-xl font-bold text-white">提交拆組申請</h2>
              <button
                onClick={() => setShowRequestForm(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* 系統自動帶入 — 唯讀欄位 */}
              {teamInfo && (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">
                    📊 系統自動帶入
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">申請小組 ID</p>
                      <p className="font-bold text-blue-600">
                        {teamInfo.team_code}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">所屬行政區</p>
                      <p className="font-semibold text-indigo-600">
                        {teamInfo.district_name || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">目前組員數</p>
                      <p className="font-bold text-green-600">
                        {memberCount} 人
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">目前乘客數</p>
                      <p className="font-bold text-purple-600">
                        {passengerCount} 人
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 申請類型 — 自動判斷（唯讀） */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  申請類型（系統自動判斷）
                </label>
                <div
                  className={`w-full px-4 py-3 border rounded-xl font-semibold ${
                    autoType.type === "split_team"
                      ? "bg-orange-50 border-orange-300 text-orange-700"
                      : "bg-blue-50 border-blue-300 text-blue-700"
                  }`}
                >
                  {autoType.label}
                  <span className="text-xs font-normal ml-2 opacity-70">
                    {autoType.type === "split_team"
                      ? "（組員=3 且乘客超過 150 人）"
                      : memberCount < 3
                        ? `（組員不足 3 人）`
                        : `（組員 ${memberCount} 人、乘客 ${passengerCount} 人）`}
                  </span>
                </div>
              </div>

              {/* 建議拆法 — 僅拆分小組時顯示 */}
              {autoType.type === "split_team" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    建議拆法 *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.split}
                    onChange={(e) =>
                      setFormData({ ...formData, split: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="例如：2-1 配置（2人一組 + 1人一組），或 2-2 配置"
                  />
                </div>
              )}

              {/* 申請理由 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  申請原因 *
                </label>
                <textarea
                  required
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                  rows="4"
                  placeholder="請詳細說明申請原因，例如：乘客數過多需分流、組員不足需補充等"
                />
              </div>

              {/* 提示資訊 */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-2 text-blue-800 text-sm">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold mb-1">申請注意事項：</p>
                    <ul className="list-disc list-inside space-y-1 text-xs">
                      <li>申請送出後，將由管理員審核</li>
                      <li>系統會自動記錄當前組員數與乘客數</li>
                      <li>審核狀態：已申請 → 審核中 → 通過/駁回</li>
                      <li>審核結果將發送通知</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* 提交按鈕 */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Send size={20} />
                )}
                {submitting ? "送出中..." : "送出申請"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverRequest;
