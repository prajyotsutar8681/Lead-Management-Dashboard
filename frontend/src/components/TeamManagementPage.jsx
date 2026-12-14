import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Plus, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import TeamMemberModal from './TeamMemberModal';

const TEAM_API_URL = `${API_BASE_URL}/api/team`;

const DEPARTMENTS = [
  'ALL',
  'SALES',
  'DEVELOPMENT',
  'DESIGN',
  'MANAGER',
  'HR',
  'MARKETING',
  'IT',
  'MANAGEMENT',
];

function TeamManagementPage({
  masterTemplates = [],
  canDelete = false,
  canChangeRole = false,
}) {
  const { theme } = useTheme();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(TEAM_API_URL);
      setMembers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load team members.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const deptCounts = useMemo(() => {
    const counts = { ALL: members.length };
    DEPARTMENTS.slice(1).forEach((d) => {
      counts[d] = 0;
    });
    members.forEach((m) => {
      const key = String(m.department || 'SALES').toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    if (deptFilter === 'ALL') return members;
    return members.filter(
      (m) => String(m.department || '').toUpperCase() === deptFilter
    );
  }, [members, deptFilter]);

  const handleOpenAdd = () => {
    setEditingMember(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (member) => {
    setEditingMember(member);
    setModalOpen(true);
  };

  const handleSaved = (savedMember, isEditing) => {
    setMembers((prev) =>
      isEditing
        ? prev.map((m) => (m.id === savedMember.id ? savedMember : m))
        : [savedMember, ...prev]
    );
  };

  const handleDelete = async (member) => {
    setError('');
    try {
      await axios.delete(`${TEAM_API_URL}/${member.id}`);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete team member.'
      );
    }
  };

  const countStagePerms = (member) => {
    const sp = member.stagePermissions || {};
    return Object.values(sp).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    );
  };

  return (
    <div className="space-y-5">
      {/* Department Filter Pills + Side Add Team Member CTA */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {DEPARTMENTS.map((dept) => {
            const isActive = deptFilter === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{dept}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/70 text-slate-700'
                  }`}
                >
                  {deptCounts[dept] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className={`inline-flex shrink-0 items-center gap-2 self-start rounded-lg px-4 py-2 text-sm font-semibold transition lg:self-auto ${theme.primaryBtn}`}
        >
          <Plus className="h-4 w-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Team Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Employee ID</th>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Designation</th>
                <th className="px-4 py-3.5">Department</th>
                <th className="px-4 py-3.5">Permissions</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Loading team members...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No team members found in this department.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const pageCount = member.pagePermissions?.length || 0;
                  const stageCount = countStagePerms(member);
                  return (
                    <tr
                      key={member.id}
                      className="transition-colors hover:bg-indigo-50/35"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-600">
                        {member.employeeId || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {member.email}
                          {member.phone ? ` · ${member.phone}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {member.designation || member.role}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {member.department || 'Sales'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {pageCount} pages &middot; {stageCount} stages
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            member.status === 'Inactive'
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {member.status || 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(member)}
                            className="text-slate-700 hover:text-sky-600"
                          >
                            Edit
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(member)}
                              className="text-rose-600 hover:text-rose-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <TeamMemberModal
          member={editingMember}
          masterTemplates={masterTemplates}
          canChangeRole={canChangeRole}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

export default TeamManagementPage;
