import React, { useState, useEffect } from "react";
import {
  GitBranch,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import AdminLayout from "../../component/AdminLayout";
import TeamAreaEntryNav from "../../component/TeamAreaEntryNav";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const AdminTeamSplit = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState(null); // 'approved' or 'rejected'
  const [reviewNote, setReviewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/team-split/`);
      setRequests(response.data || []);
    } catch (error) {
      console.error("載入拆組申請記錄失敗:", error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewClick = (request, action) => {
    setSelectedRequest(request);
    setReviewAction(action);
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await axios.put(
        `${API}/team-split/${selectedRequest.request_id}/review/`,
        {
          action: reviewAction,
          reviewer_user_id: user?.id,
          rejection_reason: reviewAction === "rejected" ? reviewNote : "",
        },
      );

      alert(reviewAction === "approved" ? "已批准申請" : "已駁回申請");
      setShowReviewModal(false);
      setReviewNote("");
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      console.error("審核失敗:", error);
      const msg = error.response?.data?.error || "審核失敗，請稍後再試";
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case "applied":
      case "reviewing":
        return {
          label: status === "applied" ? "待審核" : "審核中",
          color: "bg-amber-100 text-amber-700 border-amber-300",
          icon: <Clock size={16} />,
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

  // 直接使用 API 回傳的 request_type_label
  const getRequestTypeLabel = (req) => {
    return req.request_type_label || req.request_type || "未知";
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

  const pendingRequests = requests.filter(
    (r) => r.status === "applied" || r.status === "reviewing",
  );
  const processedRequests = requests.filter(
    (r) => r.status === "approved" || r.status === "rejected",
  );

  return (
    <AdminLayout title="拆組審核">
      <TeamAreaEntryNav />

      {/* 待審核申請 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-8">
        <div className="bg-amber-50 px-6 py-4 border-b border-amber-200">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Clock className="text-amber-600" size={20} />
            待審核申請 ({pendingRequests.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-blue-600" size={40} />
          </div>
        ) : pendingRequests.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <CheckCircle className="mx-auto mb-3 text-gray-300" size={48} />
            <p>目前沒有待審核的申請</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {pendingRequests.map((request) => {
              return (
                <div
                  key={request.request_id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-gray-800">
                          #{request.request_id} 小組{" "}
                          {request.team_code || request.team_id}
                        </h3>
                        <span className="px-2 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {getRequestTypeLabel(request)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        申請時間: {formatDate(request.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                      <h4 className="text-sm font-semibold text-blue-800 mb-2">
                        📋 申請內容
                      </h4>
                      <div className="space-y-2 text-sm">
                        <p className="text-blue-900">
                          <strong>申請人：</strong>
                          {request.applicant_name}
                        </p>
                        <p className="text-blue-800">
                          <strong>拆分方式：</strong>
                          {request.split || "未填寫"}
                        </p>
                        <p className="text-blue-800">
                          <strong>申請理由：</strong>
                          {request.reason}
                        </p>
                      </div>
                    </div>

                    <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                      <h4 className="text-sm font-semibold text-green-800 mb-2">
                        📊 當下小組數據
                      </h4>
                      <div className="space-y-2 text-sm text-green-800">
                        <p>
                          <strong>行政區：</strong>
                          {request.district_name || "—"}
                        </p>
                        <p>
                          <strong>組員人數：</strong>
                          {request.current_member_count ?? "—"} 人
                        </p>
                        <p>
                          <strong>服務乘客數：</strong>
                          {request.current_passenger_count ?? "—"} 人
                        </p>
                        {request.current_passenger_count > 150 && (
                          <div className="text-xs text-red-600 mt-2 font-bold">
                            ⚠️ 乘客數已超出上限
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleReviewClick(request, "approved")}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors shadow-sm"
                    >
                      <CheckCircle size={18} />
                      通過
                    </button>
                    <button
                      onClick={() => handleReviewClick(request, "rejected")}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors shadow-sm"
                    >
                      <XCircle size={18} />
                      駁回
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 已處理申請 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-800">
            已處理申請 ({processedRequests.length})
          </h2>
        </div>
        {processedRequests.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            暫無已處理紀錄
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {processedRequests.map((request) => {
              const statusConfig = getStatusConfig(request.status);

              return (
                <div
                  key={request.request_id}
                  className="p-5 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-bold text-gray-800">
                      小組 {request.team_code || request.team_id}
                      <span className="text-sm font-normal text-gray-500 ml-2">
                        申請人: {request.applicant_name}
                      </span>
                    </h3>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${statusConfig.color}`}
                    >
                      {statusConfig.icon}
                      {statusConfig.label}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 flex flex-wrap gap-x-6 gap-y-1 mt-1">
                    <p>
                      <strong>類型：</strong>
                      {getRequestTypeLabel(request)}
                    </p>
                    <p>
                      <strong>理由：</strong>
                      {request.reason}
                    </p>
                  </div>
                  <div className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-x-6 gap-y-1">
                    <p>申請日期: {formatDate(request.created_at)}</p>
                    <p>審核日期: {formatDate(request.reviewed_at)}</p>
                    {request.reviewer_name && (
                      <p>審核者: {request.reviewer_name}</p>
                    )}
                    {request.status === "rejected" &&
                      request.rejection_reason && (
                        <p className="text-red-500 font-medium">
                          駁回原因: {request.rejection_reason}
                        </p>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 審核 Modal */}
      {showReviewModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setShowReviewModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div
              className={`px-6 py-4 flex items-center justify-between rounded-t-2xl ${
                reviewAction === "approved" ? "bg-green-600" : "bg-red-600"
              }`}
            >
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                {reviewAction === "approved" ? (
                  <CheckCircle size={22} />
                ) : (
                  <XCircle size={22} />
                )}
                {reviewAction === "approved" ? "批准申請" : "駁回申請"}
              </h2>
              <button
                onClick={() => setShowReviewModal(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="p-6 space-y-5">
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <h3 className="text-sm font-bold text-gray-700 mb-2">
                  確認對象
                </h3>
                <p className="text-sm text-gray-600">
                  此動作將審核小組{" "}
                  <strong>
                    {selectedRequest.team_code || selectedRequest.team_id}
                  </strong>{" "}
                  的 {getRequestTypeLabel(selectedRequest)} 申請。
                </p>
              </div>

              {reviewAction === "rejected" && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    駁回原因 / 備註 *
                  </label>
                  <textarea
                    required
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
                    rows="3"
                    placeholder="請說明駁回原因或改進建議..."
                  />
                </div>
              )}

              {reviewAction === "approved" && (
                <div className="text-sm text-green-700 bg-green-50 p-4 rounded-xl border border-green-200 flex items-start gap-2">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>
                    按下確認後，將通知該組組長。
                    {selectedRequest.request_type === "split_team"
                      ? "後續請至「小組設定」進行新小組建立與乘客重新分配。"
                      : "後續請至「小組設定」進行司機分配。"}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 text-white font-bold rounded-xl transition-colors ${
                    reviewAction === "approved"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700"
                  } disabled:opacity-50`}
                >
                  {submitting ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : null}
                  確認{reviewAction === "approved" ? "批准" : "駁回"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminTeamSplit;
