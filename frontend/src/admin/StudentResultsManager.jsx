import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  GraduationCap,
  Search,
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
  const [studentSearch, setStudentSearch] = useState("");
  const [classView, setClassView] = useState("All");
  const [resultClassFilter, setResultClassFilter] = useState("All");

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

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const class11Students = useMemo(
    () => filteredStudents.filter((s) => s.studentClass === "Class 11"),
    [filteredStudents]
  );
  const class12Students = useMemo(
    () => filteredStudents.filter((s) => s.studentClass === "Class 12"),
    [filteredStudents]
  );
  const unassignedStudents = useMemo(
    () =>
      filteredStudents.filter(
        (s) => s.studentClass !== "Class 11" && s.studentClass !== "Class 12"
      ),
    [filteredStudents]
  );

  const filteredResults = useMemo(() => {
    if (resultClassFilter === "All") return results;
    return results.filter(
      (r) =>
        r.userId?.studentClass === resultClassFilter ||
        r.testId?.classLevel === resultClassFilter
    );
  }, [results, resultClassFilter]);

  const renderStudentDirectoryCard = ({
    title,
    badgeText,
    badgeClass,
    borderClass,
    list,
    emptyText
  }) => (
    <div
      className={`rounded-xl border ${borderClass} bg-white overflow-hidden flex flex-col`}
    >
      <div className="px-4 py-3 bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-[#1e3a8a]" />
          <h3 className="font-bold text-sm sm:text-base text-[#1e3a8a]">
            {title}
          </h3>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${badgeClass}`}>
          {badgeText} ({list.length})
        </span>
      </div>

      {list.length === 0 ? (
        <p className="p-6 text-sm text-slate-500 text-center">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-slate-200 text-[#1e3a8a]">
                <th className="py-2.5 px-3 font-bold">Student</th>
                <th className="py-2.5 px-2 font-bold">Class</th>
                <th className="py-2.5 px-2 font-bold">Stats</th>
                <th className="py-2.5 px-2 font-bold">Status</th>
                <th className="py-2.5 px-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {list.map((st) => (
                <tr key={st.id} className="hover:bg-[#eff6ff]/40">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{st.name}</div>
                    <div className="text-[11px] text-slate-500 break-all">
                      {st.email}
                    </div>
                  </td>
                  <td className="py-2.5 px-2">
                    <select
                      value={st.studentClass || ""}
                      onChange={(e) =>
                        handleChangeStudentClass(st.id, e.target.value)
                      }
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold text-[#1e3a8a]"
                    >
                      <option value="">Unassigned</option>
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-2 text-xs text-slate-700 whitespace-nowrap">
                    <span className="font-bold text-[#1e3a8a]">{st.attempts}</span>{" "}
                    tries • <span className="font-bold">{st.avgPercentage}%</span>
                  </td>
                  <td className="py-2.5 px-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        st.isActive
                          ? "bg-green-100 text-[#15803d]"
                          : "bg-red-100 text-[#dc2626]"
                      }`}
                    >
                      {st.isActive ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(st)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        st.isActive
                          ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                          : "bg-green-50 border-green-200 text-[#15803d] hover:bg-green-100"
                      }`}
                    >
                      {st.isActive ? (
                        <UserX className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )}
                      <span>{st.isActive ? "Suspend" : "Activate"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({ type: "delete_student", student: st })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-red-200 bg-red-50 text-[#dc2626] hover:bg-red-100 transition"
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
    </div>
  );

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

      {/* Registered Students Grouped by Class 11 & Class 12 */}
      <section className="portal-card p-6 border border-slate-200/80 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1e3a8a]">
              Student Accounts — Class 11 & Class 12 ({students.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              View Class 11 students in one place and Class 12 students in one
              place together, or reassign a student&apos;s class.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student name or email..."
                className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white"
              />
            </div>

            {[
              { value: "All", label: `Both (${filteredStudents.length})` },
              { value: "Class 11", label: `Class 11 (${class11Students.length})` },
              { value: "Class 12", label: `Class 12 (${class12Students.length})` }
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setClassView(tab.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  classView === tab.value
                    ? "bg-[#1e3a8a] text-white border-[#1e3a8a]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 ${
            classView === "All" ? "xl:grid-cols-2" : ""
          } gap-5`}
        >
          {(classView === "All" || classView === "Class 11") &&
            renderStudentDirectoryCard({
              title: "Class 11 Students",
              badgeText: "Class XI",
              badgeClass: "bg-blue-100 text-[#1e3a8a] border border-blue-200",
              borderClass: "border-blue-200",
              list: class11Students,
              emptyText: "No Class 11 students found."
            })}

          {(classView === "All" || classView === "Class 12") &&
            renderStudentDirectoryCard({
              title: "Class 12 Students",
              badgeText: "Class XII",
              badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200",
              borderClass: "border-emerald-200",
              list: class12Students,
              emptyText: "No Class 12 students found."
            })}
        </div>

        {classView === "All" &&
          unassignedStudents.length > 0 &&
          renderStudentDirectoryCard({
            title: "Class Not Selected Yet",
            badgeText: "Pending",
            badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
            borderClass: "border-amber-200",
            list: unassignedStudents,
            emptyText: ""
          })}
      </section>

      {/* All Student Results */}
      <section className="portal-card p-6 border border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold text-[#1e3a8a]">
            All Student Examination Results ({filteredResults.length})
          </h2>

          <div className="flex items-center gap-1.5">
            {[
              { value: "All", label: "All Classes" },
              { value: "Class 11", label: "Class 11" },
              { value: "Class 12", label: "Class 12" }
            ].map((cls) => (
              <button
                key={cls.value}
                type="button"
                onClick={() => setResultClassFilter(cls.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  resultClassFilter === cls.value
                    ? "bg-[#1e3a8a] text-white border-[#1e3a8a]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>
        </div>

        {filteredResults.length === 0 ? (
          <p className="text-sm text-slate-500">
            No student test attempts recorded for this filter yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                  <th className="py-3 px-4 font-bold">Student</th>
                  <th className="py-3 px-3 font-bold">Class</th>
                  <th className="py-3 px-3 font-bold">Mock Test</th>
                  <th className="py-3 px-3 font-bold">Score</th>
                  <th className="py-3 px-3 font-bold">Percentage</th>
                  <th className="py-3 px-3 font-bold">Tab Warnings</th>
                  <th className="py-3 px-3 font-bold">Submitted</th>
                  <th className="py-3 px-4 font-bold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredResults.map((r) => (
                  <tr key={r._id} className="hover:bg-[#eff6ff]/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {r.userId?.name || "Student"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {r.userId?.email}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                        {r.userId?.studentClass || r.testId?.classLevel || "-"}
                      </span>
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
