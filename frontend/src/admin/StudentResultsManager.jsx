import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  UserX
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";

export default function StudentResultsManager() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [admins, setAdmins] = useState([]);
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [adminsRes, studentsRes, resultsRes] = await Promise.all([
        api.get("/admin/admins"),
        api.get("/admin/students"),
        api.get("/results")
      ]);
      setAdmins(adminsRes.data.admins || []);
      setStudents(studentsRes.data.students || []);
      setResults(resultsRes.data.results || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load accounts & results."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleStatus = async (student) => {
    try {
      await api.patch(`/admin/students/${student.id}/status`, {
        isActive: !student.isActive
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update student status.");
    }
  };

  const handleChangeStudentClass = async (studentId, nextClass) => {
    setError("");
    try {
      await api.patch(`/admin/students/${studentId}/class`, {
        studentClass: nextClass
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update student class.");
    }
  };

  const handleConfirmAccountAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    setError("");
    try {
      let res;
      if (confirmAction.type === "delete_student") {
        await api.delete(`/admin/students/${confirmAction.student.id}`);
        setConfirmAction(null);
        loadData();
        return;
      } else if (confirmAction.type === "demote") {
        res = await api.patch(`/admin/admins/${confirmAction.admin.id}/demote`);
      } else {
        res = await api.delete(`/admin/admins/${confirmAction.admin.id}`);
      }
      setConfirmAction(null);
      if (res.data?.selfChanged) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update account."
      );
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading student accounts and results..." />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Administrator Accounts */}
      <section className="portal-card p-6 border border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#1e3a8a] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2563eb]" />
              <span>Administrator Accounts ({admins.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              You can step down to Student or delete an admin account (at least
              1 active admin must remain).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                <th className="py-3 px-4 font-bold">Admin Name</th>
                <th className="py-3 px-3 font-bold">Email</th>
                <th className="py-3 px-3 font-bold">Created</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {admins.map((adm) => {
                const isSelf = String(adm.id) === String(user?.id);
                const isOnlyAdmin = admins.filter((a) => a.isActive).length <= 1;
                return (
                  <tr key={adm.id} className="hover:bg-[#eff6ff]/40">
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {adm.name}
                      {isSelf && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-[#eff6ff] text-[#2563eb] border border-blue-200 text-[11px] font-bold">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{adm.email}</td>
                    <td className="py-3 px-3 text-xs text-slate-500">
                      {new Date(adm.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        disabled={isOnlyAdmin}
                        title={
                          isOnlyAdmin
                            ? "Create another admin at /admin/signup before removing the last admin"
                            : "Remove admin privileges and convert to student"
                        }
                        onClick={() =>
                          setConfirmAction({ type: "demote", admin: adm })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <ShieldOff className="w-3.5 h-3.5" />
                        <span>
                          {isSelf ? "Remove My Admin Role" : "Make Student"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isOnlyAdmin}
                        title={
                          isOnlyAdmin
                            ? "Create another admin at /admin/signup before deleting the last admin"
                            : "Permanently delete this admin account"
                        }
                        onClick={() =>
                          setConfirmAction({ type: "delete", admin: adm })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-[#dc2626] hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isSelf ? "Delete My Account" : "Delete"}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Registered Students */}
      <section className="portal-card p-6 border border-slate-200/80">
        <h2 className="text-xl font-bold text-[#1e3a8a] mb-4">
          Student Accounts ({students.length})
        </h2>

        {students.length === 0 ? (
          <p className="text-sm text-slate-500">No students registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                  <th className="py-3 px-4 font-bold">Student Name</th>
                  <th className="py-3 px-3 font-bold">Email</th>
                  <th className="py-3 px-3 font-bold">Class</th>
                  <th className="py-3 px-3 font-bold">Language</th>
                  <th className="py-3 px-3 font-bold">Attempts</th>
                  <th className="py-3 px-3 font-bold">Avg %</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-[#eff6ff]/40">
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {st.name}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{st.email}</td>
                    <td className="py-3 px-3">
                      <select
                        value={st.studentClass || ""}
                        onChange={(e) =>
                          handleChangeStudentClass(st.id, e.target.value)
                        }
                        className="px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold text-[#1e3a8a]"
                      >
                        <option value="">Not Selected</option>
                        <option value="Class 11">Class 11</option>
                        <option value="Class 12">Class 12</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {st.preferredLanguage}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#1e3a8a]">
                      {st.attempts}
                    </td>
                    <td className="py-3 px-3 font-bold">{st.avgPercentage}%</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          st.isActive
                            ? "bg-green-100 text-[#15803d]"
                            : "bg-red-100 text-[#dc2626]"
                        }`}
                      >
                        {st.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(st)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                          st.isActive
                            ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                            : "bg-green-50 border-green-200 text-[#15803d] hover:bg-green-100"
                        }`}
                      >
                        {st.isActive ? (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ type: "delete_student", student: st })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-[#dc2626] hover:bg-red-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All Student Results */}
      <section className="portal-card p-6 border border-slate-200/80">
        <h2 className="text-xl font-bold text-[#1e3a8a] mb-4">
          All Student Examination Results ({results.length})
        </h2>

        {results.length === 0 ? (
          <p className="text-sm text-slate-500">
            No student test attempts recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                  <th className="py-3 px-4 font-bold">Student</th>
                  <th className="py-3 px-3 font-bold">Mock Test</th>
                  <th className="py-3 px-3 font-bold">Score</th>
                  <th className="py-3 px-3 font-bold">Percentage</th>
                  <th className="py-3 px-3 font-bold">Tab Warnings</th>
                  <th className="py-3 px-3 font-bold">Submitted</th>
                  <th className="py-3 px-4 font-bold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-[#eff6ff]/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {r.userId?.name || "Student"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {r.userId?.email}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">
                      {r.testId?.title || "Mock Test"}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#1e3a8a]">
                      {r.score} / {r.totalMarks}
                    </td>
                    <td className="py-3 px-3 font-bold">{r.percentage}%</td>
                    <td className="py-3 px-3 text-slate-600">
                      {r.tabSwitchCount || 0}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500">
                      {new Date(r.submittedAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/results/${r._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#eff6ff] text-[#2563eb] border border-blue-200 font-bold text-xs hover:bg-blue-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete_student"
            ? "Delete Student Account?"
            : confirmAction?.type === "demote"
            ? "Remove Administrator Role?"
            : "Delete Administrator Account?"
        }
        description={
          confirmAction?.type === "delete_student"
            ? `${confirmAction.student.name} (${confirmAction.student.email}) and all of their examination results will be permanently deleted.`
            : confirmAction?.type === "demote"
            ? `${confirmAction.admin.name} (${confirmAction.admin.email}) will lose admin privileges and become a regular student account.`
            : `${confirmAction?.admin?.name} (${confirmAction?.admin?.email}) will be permanently deleted from MongoDB.`
        }
        confirmLabel={
          confirmAction?.type === "delete_student"
            ? "Delete Student"
            : confirmAction?.type === "demote"
            ? "Remove Admin Role"
            : "Delete Account"
        }
        confirmVariant="danger"
        loading={actionLoading}
        onConfirm={handleConfirmAccountAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
