import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  HandCoins,
  Plus,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { ChartCard } from '../components/ChartCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/ToastProvider';
import { formatDate, formatINR } from '../utils/formatters';

export default function CommunitySavingsPage() {
  const { showToast } = useToast();

  const [groups, setGroups] = useState([]);
  const [notice, setNotice] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [activeTab, setActiveTab] = useState('ledger');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    meetingFrequency: 'monthly',
    monthlyContributionAmount: '1000',
  });

  const [memberForm, setMemberForm] = useState({
    name: '',
    role: 'member',
    businessType: '',
  });

  const [contribForm, setContribForm] = useState({
    memberId: '',
    amount: '1000',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const [loanForm, setLoanForm] = useState({
    memberId: '',
    amount: '5000',
    purpose: '',
    interestRate: '6',
    tenureMonths: '6',
  });

  const [repayAmounts, setRepayAmounts] = useState({});

  const loadGroups = useCallback(
    async (preferId) => {
      setLoading(true);
      try {
        const { data } = await api.get('/community/groups');
        const list = data.groups || [];
        setGroups(list);
        setNotice(data.notice || '');
        if (list.length > 0) {
          const targetId =
            preferId && list.some((g) => g._id === preferId)
              ? preferId
              : list.some((g) => g._id === selectedId)
              ? selectedId
              : list[0]._id;
          setSelectedId(targetId);
        } else {
          setSelectedId('');
        }
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    },
    [selectedId, showToast]
  );

  useEffect(() => {
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeGroup = useMemo(
    () => groups.find((g) => g._id === selectedId) || groups[0] || null,
    [groups, selectedId]
  );

  useEffect(() => {
    if (!activeGroup?.members?.length) return;
    const firstMemberId = activeGroup.members[0]._id;
    setContribForm((prev) => ({
      ...prev,
      memberId: activeGroup.members.some((m) => m._id === prev.memberId) ? prev.memberId : firstMemberId,
      amount: prev.amount || String(activeGroup.monthlyContributionAmount || 1000),
    }));
    setLoanForm((prev) => ({
      ...prev,
      memberId: activeGroup.members.some((m) => m._id === prev.memberId) ? prev.memberId : firstMemberId,
    }));
  }, [activeGroup]);

  const updateGroupInList = (updated) => {
    setGroups((prev) => prev.map((g) => (g._id === updated._id ? updated : g)));
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) {
      showToast('Enter a Samuh / group name.', 'error');
      return;
    }
    setBusyAction('create-group');
    try {
      const { data } = await api.post('/community/groups', {
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        meetingFrequency: groupForm.meetingFrequency,
        monthlyContributionAmount: Number(groupForm.monthlyContributionAmount) || 0,
      });
      setGroups((prev) => [data.group, ...prev]);
      setSelectedId(data.group._id);
      setGroupForm({
        name: '',
        description: '',
        meetingFrequency: 'monthly',
        monthlyContributionAmount: '1000',
      });
      setShowCreateForm(false);
      showToast('Savings group created.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteGroup = async (groupId) => {
    setBusyAction(`delete-${groupId}`);
    try {
      await api.delete(`/community/groups/${groupId}`);
      const remaining = groups.filter((g) => g._id !== groupId);
      setGroups(remaining);
      setSelectedId(remaining[0]?._id || '');
      showToast('Savings group deleted.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!activeGroup || !memberForm.name.trim()) return;
    setBusyAction('add-member');
    try {
      const { data } = await api.post(`/community/groups/${activeGroup._id}/members`, {
        name: memberForm.name.trim(),
        role: memberForm.role,
        businessType: memberForm.businessType.trim(),
      });
      updateGroupInList(data.group);
      setMemberForm({ name: '', role: 'member', businessType: '' });
      showToast('Member added to group.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleAddContribution = async (e) => {
    e.preventDefault();
    if (!activeGroup || !contribForm.memberId) {
      showToast('Add a member before recording contributions.', 'error');
      return;
    }
    setBusyAction('add-contrib');
    try {
      const { data } = await api.post(`/community/groups/${activeGroup._id}/contributions`, {
        memberId: contribForm.memberId,
        amount: Number(contribForm.amount),
        date: contribForm.date,
        notes: contribForm.notes.trim(),
      });
      updateGroupInList(data.group);
      setContribForm((prev) => ({ ...prev, notes: '' }));
      showToast('Contribution recorded in Samuh ledger.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleRequestLoan = async (e) => {
    e.preventDefault();
    if (!activeGroup || !loanForm.memberId) {
      showToast('Select a member for the loan request.', 'error');
      return;
    }
    setBusyAction('add-loan');
    try {
      const { data } = await api.post(`/community/groups/${activeGroup._id}/loans`, {
        memberId: loanForm.memberId,
        amount: Number(loanForm.amount),
        purpose: loanForm.purpose.trim() || 'Working capital',
        interestRate: Number(loanForm.interestRate) || 0,
        tenureMonths: Number(loanForm.tenureMonths) || 6,
      });
      updateGroupInList(data.group);
      setLoanForm((prev) => ({ ...prev, purpose: '' }));
      showToast('Group loan record added.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleRepayLoan = async (loanId) => {
    if (!activeGroup) return;
    const rawAmount = repayAmounts[loanId];
    const amount = Number(rawAmount);
    if (!amount || amount <= 0) {
      showToast('Enter a positive repayment amount.', 'error');
      return;
    }
    setBusyAction(`repay-${loanId}`);
    try {
      const { data } = await api.post(
        `/community/groups/${activeGroup._id}/loans/${loanId}/repay`,
        {
          amount,
          date: new Date().toISOString().slice(0, 10),
          notes: 'Installment logged in Samuh ledger',
        }
      );
      updateGroupInList(data.group);
      setRepayAmounts((prev) => ({ ...prev, [loanId]: '' }));
      showToast('Loan repayment recorded.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyAction('');
    }
  };

  const poolChartData = useMemo(() => {
    if (!activeGroup?.summary) return [];
    return [
      { label: 'Pooled Savings', amount: activeGroup.summary.totalContributions || 0 },
      { label: 'Loans Issued', amount: activeGroup.summary.totalLoansIssued || 0 },
      { label: 'Repaid', amount: activeGroup.summary.totalRepaid || 0 },
      { label: 'Available Pool', amount: Math.max(0, activeGroup.summary.availablePoolEstimate || 0) },
    ];
  }, [activeGroup]);

  return (
    <AppShell
      title="Community Savings & Samuh Ledger"
      subtitle="Track self-help group (Samuh) member contributions, transparent loan records, and repayments in one place."
      actions={
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" />
          New Savings Group
        </button>
      }
    >
      <DisclaimerBanner
        className="mb-6"
        message={
          notice ||
          'Demonstration & bookkeeping record only: HerRise AI does not hold deposits, transfer real money, or facilitate regulated lending.'
        }
      />

      {showCreateForm && (
        <form
          onSubmit={handleCreateGroup}
          className="card-surface mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Samuh / Group Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Shakti Mahila & Micro-Business Samuh"
              value={groupForm.name}
              onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
              className="input-base"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Meeting Frequency
            </label>
            <select
              value={groupForm.meetingFrequency}
              onChange={(e) => setGroupForm((p) => ({ ...p, meetingFrequency: e.target.value }))}
              className="input-base"
            >
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Standard Contribution (INR)
            </label>
            <input
              type="number"
              min="0"
              value={groupForm.monthlyContributionAmount}
              onChange={(e) =>
                setGroupForm((p) => ({ ...p, monthlyContributionAmount: e.target.value }))
              }
              className="input-base"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Purpose / Notes (optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Shared working-capital savings record for local vendors"
              value={groupForm.description}
              onChange={(e) => setGroupForm((p) => ({ ...p, description: e.target.value }))}
              className="input-base"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={busyAction === 'create-group'}
              className="btn-primary w-full justify-center text-xs"
            >
              {busyAction === 'create-group' ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Community Savings groups yet"
          description="Create your first Samuh ledger to record member contributions, transparent loan requests, and repayment progress."
          action={
            <button type="button" onClick={() => setShowCreateForm(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Samuh Group
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Group selector strip */}
          <div className="flex flex-wrap items-center gap-2">
            {groups.map((g) => {
              const selected = g._id === activeGroup?._id;
              return (
                <button
                  key={g._id}
                  type="button"
                  onClick={() => setSelectedId(g._id)}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#171926] dark:text-slate-300'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>{g.name}</span>
                  {g.isSample && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                      Demo
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeGroup && (
            <>
              <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {activeGroup.name}
                    </h2>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {activeGroup.meetingFrequency} contribution:{' '}
                      {formatINR(activeGroup.monthlyContributionAmount || 0)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {activeGroup.description || 'Community savings & transparent micro-lending record.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteGroup(activeGroup._id)}
                  disabled={busyAction === `delete-${activeGroup._id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Group
                </button>
              </div>

              {/* KPI Strip */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Members"
                  value={String(activeGroup.summary?.memberCount || 0)}
                  hint="Active group participants"
                  icon={Users}
                  tone="violet"
                />
                <StatCard
                  label="Total Pooled Savings"
                  value={formatINR(activeGroup.summary?.totalContributions || 0)}
                  hint={`${activeGroup.contributions?.length || 0} recorded entries`}
                  icon={Wallet}
                  tone="emerald"
                />
                <StatCard
                  label="Loans Issued"
                  value={formatINR(activeGroup.summary?.totalLoansIssued || 0)}
                  hint={`Repaid: ${formatINR(activeGroup.summary?.totalRepaid || 0)}`}
                  icon={HandCoins}
                  tone="amber"
                />
                <StatCard
                  label="Estimated Pool Balance"
                  value={formatINR(activeGroup.summary?.availablePoolEstimate || 0)}
                  hint={`Outstanding: ${formatINR(activeGroup.summary?.outstandingLoans || 0)}`}
                  icon={ArrowUpRight}
                  tone="emerald"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-5">
                <ChartCard
                  title="Samuh Pool Snapshot"
                  subtitle="Contributions vs loans issued and repaid (records only)"
                  className="lg:col-span-2"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={poolChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(val) => formatINR(val)} />
                        <Bar dataKey="amount" fill="#2563eb" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                {/* Tabbed management workspace */}
                <div className="card-surface p-5 lg:col-span-3">
                  <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                    {[
                      { id: 'ledger', label: `Contributions (${activeGroup.contributions?.length || 0})` },
                      { id: 'loans', label: `Loans & Repayments (${activeGroup.loanRequests?.length || 0})` },
                      { id: 'members', label: `Members (${activeGroup.members?.length || 0})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          activeTab === tab.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === 'ledger' && (
                    <div className="space-y-4">
                      <form onSubmit={handleAddContribution} className="grid gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50 sm:grid-cols-4">
                        <select
                          value={contribForm.memberId}
                          onChange={(e) => setContribForm((p) => ({ ...p, memberId: e.target.value }))}
                          className="input-base text-xs"
                        >
                          <option value="">Select member</option>
                          {(activeGroup.members || []).map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          required
                          placeholder="Amount"
                          value={contribForm.amount}
                          onChange={(e) => setContribForm((p) => ({ ...p, amount: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <input
                          type="date"
                          value={contribForm.date}
                          onChange={(e) => setContribForm((p) => ({ ...p, date: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busyAction === 'add-contrib'}
                          className="btn-primary justify-center text-xs"
                        >
                          {busyAction === 'add-contrib' ? 'Saving...' : 'Record Deposit'}
                        </button>
                      </form>

                      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {(activeGroup.contributions || []).length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-500">
                            No contributions logged yet.
                          </p>
                        ) : (
                          [...(activeGroup.contributions || [])].reverse().map((c) => (
                            <div
                              key={c._id}
                              className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs dark:border-slate-800"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
                                  <ArrowDownRight className="h-4 w-4" />
                                </span>
                                <div>
                                  <p className="font-semibold text-slate-900 dark:text-white">
                                    {c.memberName}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {formatDate(c.date)} {c.notes ? `• ${c.notes}` : ''}
                                  </p>
                                </div>
                              </div>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                +{formatINR(c.amount)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'loans' && (
                    <div className="space-y-4">
                      <form onSubmit={handleRequestLoan} className="grid gap-2.5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50 sm:grid-cols-5">
                        <select
                          value={loanForm.memberId}
                          onChange={(e) => setLoanForm((p) => ({ ...p, memberId: e.target.value }))}
                          className="input-base text-xs"
                        >
                          <option value="">Member</option>
                          {(activeGroup.members || []).map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          required
                          placeholder="Amount"
                          value={loanForm.amount}
                          onChange={(e) => setLoanForm((p) => ({ ...p, amount: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Purpose"
                          value={loanForm.purpose}
                          onChange={(e) => setLoanForm((p) => ({ ...p, purpose: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          max="60"
                          placeholder="Months"
                          value={loanForm.tenureMonths}
                          onChange={(e) => setLoanForm((p) => ({ ...p, tenureMonths: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busyAction === 'add-loan'}
                          className="btn-primary justify-center text-xs"
                        >
                          {busyAction === 'add-loan' ? 'Adding...' : 'Log Loan'}
                        </button>
                      </form>

                      <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                        {(activeGroup.loanRequests || []).length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-500">
                            No member loan records yet.
                          </p>
                        ) : (
                          activeGroup.loanRequests.map((loan) => {
                            const repaid = (loan.repayments || []).reduce(
                              (sum, r) => sum + (Number(r.amount) || 0),
                              0
                            );
                            const remaining = Math.max(0, (loan.amount || 0) - repaid);
                            const pct = loan.amount > 0 ? Math.min(100, Math.round((repaid / loan.amount) * 100)) : 0;

                            return (
                              <div
                                key={loan._id}
                                className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      {loan.memberName} — {formatINR(loan.amount)}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {loan.purpose} • {loan.interestRate}% p.a. • {loan.tenureMonths} mo
                                    </p>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                      loan.status === 'repaid'
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                        : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                                    }`}
                                  >
                                    {loan.status === 'repaid' && <CheckCircle2 className="h-3 w-3" />}
                                    {loan.status}
                                  </span>
                                </div>

                                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>

                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                  <span className="text-slate-600 dark:text-slate-400">
                                    Repaid {formatINR(repaid)} • Remaining {formatINR(remaining)}
                                  </span>
                                  {remaining > 0 && (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        min="1"
                                        placeholder="Repay INR"
                                        value={repayAmounts[loan._id] || ''}
                                        onChange={(e) =>
                                          setRepayAmounts((p) => ({ ...p, [loan._id]: e.target.value }))
                                        }
                                        className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleRepayLoan(loan._id)}
                                        disabled={busyAction === `repay-${loan._id}`}
                                        className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                                      >
                                        Record Repay
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'members' && (
                    <div className="space-y-4">
                      <form onSubmit={handleAddMember} className="grid gap-2.5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/50 sm:grid-cols-4">
                        <input
                          type="text"
                          required
                          placeholder="Member full name"
                          value={memberForm.name}
                          onChange={(e) => setMemberForm((p) => ({ ...p, name: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Business type (e.g. Tailoring)"
                          value={memberForm.businessType}
                          onChange={(e) => setMemberForm((p) => ({ ...p, businessType: e.target.value }))}
                          className="input-base text-xs"
                        />
                        <select
                          value={memberForm.role}
                          onChange={(e) => setMemberForm((p) => ({ ...p, role: e.target.value }))}
                          className="input-base text-xs"
                        >
                          <option value="member">Member</option>
                          <option value="treasurer">Treasurer</option>
                          <option value="lead">Group Lead</option>
                        </select>
                        <button
                          type="submit"
                          disabled={busyAction === 'add-member'}
                          className="btn-primary justify-center text-xs"
                        >
                          <UserPlus className="h-3.5 w-3.5" /> Add Member
                        </button>
                      </form>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {(activeGroup.members || []).map((m) => (
                          <div
                            key={m._id}
                            className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs dark:border-slate-800"
                          >
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{m.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {m.businessType || 'Small business owner'}
                              </p>
                            </div>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {m.role}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
