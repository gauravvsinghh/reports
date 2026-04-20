'use client';

import { useState, useEffect } from 'react';
import {
  Plus, Search, Edit2, Trash2, ExternalLink,
  BarChart3, TrendingUp, Activity, FileText,
  X, Users, AlertCircle, Copy, Check,
  Building2, ChevronRight, Maximize2, Minimize2,
  Info, RefreshCw, LogOut,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const REPORT_TYPES = {
  meta: {
    label: 'Meta Ads',
    icon: BarChart3,
    text: 'text-blue-700',
    bgLight: 'bg-blue-50',
    border: 'border-blue-300',
  },
  google: {
    label: 'Google Ads',
    icon: TrendingUp,
    text: 'text-emerald-700',
    bgLight: 'bg-emerald-50',
    border: 'border-emerald-300',
  },
  ga4: {
    label: 'GA4 Analytics',
    icon: Activity,
    text: 'text-orange-700',
    bgLight: 'bg-orange-50',
    border: 'border-orange-300',
  },
  custom: {
    label: 'Custom Report',
    icon: FileText,
    text: 'text-slate-700',
    bgLight: 'bg-slate-100',
    border: 'border-slate-300',
  },
};

const toEmbedUrl = (url) => {
  if (!url) return '';
  if (url.includes('/embed/')) return url;
  return url
    .replace(/\/u\/\d+\/reporting\//, '/embed/reporting/')
    .replace('/reporting/', '/embed/reporting/');
};

const sortByName = (arr) => [...arr].sort((a, b) => a.name.localeCompare(b.name));
const sortByDate = (arr) => [...arr].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

export default function ReportsHub({ initialClients, initialError, userEmail }) {
  const supabase = createClient();

  const [clients, setClients] = useState(() =>
    sortByName((initialClients || []).map(c => ({ ...c, reports: sortByDate(c.reports || []) })))
  );
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  const [selectedClientId, setSelectedClientId] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [iframeKey, setIframeKey] = useState(0);

  const [clientModal, setClientModal] = useState(null);
  const [reportModal, setReportModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!selectedClientId) return;
    const client = clients.find(c => c.id === selectedClientId);
    if (!client) return;
    if (client.reports.length === 0) {
      setSelectedReportId(null);
    } else if (!selectedReportId || !client.reports.find(r => r.id === selectedReportId)) {
      setSelectedReportId(client.reports[0].id);
    }
  }, [selectedClientId, clients]);

  async function refresh() {
    const { data, error: err } = await supabase
      .from('clients')
      .select('id, name, notes, created_at, reports(id, name, type, url, created_at)')
      .order('name');
    if (err) {
      setError(err.message);
      return;
    }
    setClients(sortByName((data || []).map(c => ({ ...c, reports: sortByDate(c.reports || []) }))));
  }

  async function handleSaveClient(formData) {
    setBusy(true);
    try {
      if (clientModal === 'new') {
        const { data, error: err } = await supabase
          .from('clients')
          .insert({ name: formData.name.trim(), notes: (formData.notes || '').trim() })
          .select('id, name, notes, created_at, reports(id, name, type, url, created_at)')
          .single();
        if (err) throw err;
        const newClient = { ...data, reports: data.reports || [] };
        setClients(prev => sortByName([...prev, newClient]));
        setSelectedClientId(data.id);
      } else {
        const { data, error: err } = await supabase
          .from('clients')
          .update({ name: formData.name.trim(), notes: (formData.notes || '').trim() })
          .eq('id', clientModal.id)
          .select('id, name, notes')
          .single();
        if (err) throw err;
        setClients(prev => sortByName(
          prev.map(c => c.id === data.id ? { ...c, name: data.name, notes: data.notes } : c)
        ));
      }
      setClientModal(null);
    } catch (e) {
      setError(e.message || 'Failed to save client.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteClient(id) {
    setBusy(true);
    try {
      const { error: err } = await supabase.from('clients').delete().eq('id', id);
      if (err) throw err;
      setClients(prev => prev.filter(c => c.id !== id));
      if (selectedClientId === id) {
        setSelectedClientId(null);
        setSelectedReportId(null);
      }
      setConfirmDelete(null);
    } catch (e) {
      setError(e.message || 'Failed to delete client.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveReport(formData) {
    const clientId = reportModal.clientId;
    setBusy(true);
    try {
      if (reportModal.mode === 'new') {
        const { data, error: err } = await supabase
          .from('reports')
          .insert({
            client_id: clientId,
            name: formData.name.trim(),
            type: formData.type,
            url: formData.url.trim(),
          })
          .select('id, name, type, url, created_at')
          .single();
        if (err) throw err;
        setClients(prev => prev.map(c =>
          c.id === clientId ? { ...c, reports: sortByDate([...c.reports, data]) } : c
        ));
        setSelectedReportId(data.id);
      } else {
        const { data, error: err } = await supabase
          .from('reports')
          .update({
            name: formData.name.trim(),
            type: formData.type,
            url: formData.url.trim(),
          })
          .eq('id', reportModal.report.id)
          .select('id, name, type, url, created_at')
          .single();
        if (err) throw err;
        setClients(prev => prev.map(c =>
          c.id === clientId
            ? { ...c, reports: c.reports.map(r => r.id === data.id ? data : r) }
            : c
        ));
      }
      setReportModal(null);
    } catch (e) {
      setError(e.message || 'Failed to save report.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteReport(clientId, reportId) {
    setBusy(true);
    try {
      const { error: err } = await supabase.from('reports').delete().eq('id', reportId);
      if (err) throw err;
      setClients(prev => prev.map(c =>
        c.id === clientId
          ? { ...c, reports: c.reports.filter(r => r.id !== reportId) }
          : c
      ));
      if (selectedReportId === reportId) setSelectedReportId(null);
      setConfirmDelete(null);
    } catch (e) {
      setError(e.message || 'Failed to delete report.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await fetch('/auth/signout', { method: 'POST' });
    window.location.href = '/login';
  }

  function copyToClipboard(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedClient = clients.find(c => c.id === selectedClientId);
  const selectedReport = selectedClient?.reports.find(r => r.id === selectedReportId);

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden text-slate-900">
      {!fullscreen && (
        <aside className="w-72 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-base font-semibold">Reports Hub</h1>
            </div>
            <p className="text-xs text-slate-500">All your client dashboards, one click away</p>
          </div>

          <div className="p-3">
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search clients…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-sm bg-slate-100 rounded-lg border border-transparent focus:bg-white focus:border-slate-300 focus:outline-none"
              />
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setClientModal('new')}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Client
              </button>
              <button
                onClick={refresh}
                title="Refresh from server"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {filteredClients.length === 0 && clients.length === 0 && (
              <div className="text-center py-8 px-3">
                <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No clients yet</p>
                <p className="text-xs text-slate-400 mt-1">Click "New Client" to get started</p>
              </div>
            )}

            {filteredClients.length === 0 && clients.length > 0 && (
              <div className="text-center py-8 px-3">
                <p className="text-sm text-slate-500">No matches for "{searchQuery}"</p>
              </div>
            )}

            {filteredClients.map(client => (
              <button
                key={client.id}
                onClick={() => setSelectedClientId(client.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg mb-1 transition-colors ${
                  selectedClientId === client.id
                    ? 'bg-indigo-50 text-indigo-900'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{client.name}</div>
                    <div className={`text-xs mt-0.5 ${
                      selectedClientId === client.id ? 'text-indigo-600' : 'text-slate-500'
                    }`}>
                      {client.reports.length} {client.reports.length === 1 ? 'report' : 'reports'}
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 flex-shrink-0 ${
                    selectedClientId === client.id ? 'text-indigo-500' : 'text-slate-300'
                  }`} />
                </div>
              </button>
            ))}
          </div>

          <div className="border-t border-slate-200 px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Signed in</div>
                <div className="text-xs font-medium truncate">{userEmail}</div>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign out"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded flex-shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        {!selectedClient ? (
          <EmptyState onAdd={() => setClientModal('new')} hasClients={clients.length > 0} />
        ) : (
          <>
            {!fullscreen && (
              <div className="bg-white border-b border-slate-200 px-6 pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-xl font-semibold truncate">{selectedClient.name}</h2>
                    {selectedClient.notes && (
                      <p className="text-sm text-slate-500 mt-0.5 truncate">{selectedClient.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => setClientModal(selectedClient)}
                      className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Edit client"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: 'client', id: selectedClient.id, name: selectedClient.name })}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete client"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="w-px h-6 bg-slate-200 mx-1" />
                    <button
                      onClick={() => setReportModal({ mode: 'new', clientId: selectedClient.id })}
                      className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add Report
                    </button>
                  </div>
                </div>

                {selectedClient.reports.length > 0 && (
                  <div className="flex items-center gap-1 mt-4 -mb-px overflow-x-auto">
                    {selectedClient.reports.map(report => {
                      const type = REPORT_TYPES[report.type] || REPORT_TYPES.custom;
                      const Icon = type.icon;
                      const isActive = selectedReportId === report.id;
                      return (
                        <button
                          key={report.id}
                          onClick={() => setSelectedReportId(report.id)}
                          className={`flex items-center gap-2 px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                            isActive
                              ? 'border-indigo-600 text-slate-900'
                              : 'border-transparent text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded flex items-center justify-center ${type.bgLight}`}>
                            <Icon className={`w-3 h-3 ${type.text}`} />
                          </span>
                          {report.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 bg-slate-100 relative overflow-hidden">
              {!selectedReport ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <FileText className="w-12 h-12 text-slate-300 mb-3" />
                  <h3 className="text-lg font-semibold mb-1">No reports yet</h3>
                  <p className="text-sm text-slate-500 mb-4 max-w-md">
                    Add your first Looker Studio report for {selectedClient.name}
                  </p>
                  <button
                    onClick={() => setReportModal({ mode: 'new', clientId: selectedClient.id })}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                  >
                    <Plus className="w-4 h-4" />
                    Add First Report
                  </button>
                </div>
              ) : (
                <>
                  <div className="absolute top-3 right-3 z-10 flex items-center gap-0.5 bg-white/95 backdrop-blur rounded-lg shadow-md border border-slate-200 p-1">
                    <button
                      onClick={() => setIframeKey(k => k + 1)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                      title="Refresh report"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => copyToClipboard(selectedReport.url, selectedReport.id)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                      title="Copy URL"
                    >
                      {copiedId === selectedReport.id
                        ? <Check className="w-4 h-4 text-emerald-600" />
                        : <Copy className="w-4 h-4" />}
                    </button>
                    <a
                      href={selectedReport.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded block"
                      title="Open in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => setReportModal({ mode: 'edit', clientId: selectedClient.id, report: selectedReport })}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                      title="Edit report"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: 'report', clientId: selectedClient.id, id: selectedReport.id, name: selectedReport.name })}
                      className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded"
                      title="Delete report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="w-px h-5 bg-slate-200 mx-0.5" />
                    <button
                      onClick={() => setFullscreen(!fullscreen)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                      title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    >
                      {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                  <iframe
                    key={`${selectedReport.id}-${iframeKey}`}
                    src={toEmbedUrl(selectedReport.url)}
                    title={selectedReport.name}
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </>
              )}
            </div>
          </>
        )}
      </main>

      {clientModal && (
        <ClientModal
          client={clientModal === 'new' ? null : clientModal}
          onSave={handleSaveClient}
          onClose={() => setClientModal(null)}
          busy={busy}
        />
      )}

      {reportModal && (
        <ReportModal
          report={reportModal.mode === 'new' ? null : reportModal.report}
          onSave={handleSaveReport}
          onClose={() => setReportModal(null)}
          busy={busy}
        />
      )}

      {confirmDelete && (
        <ConfirmDeleteModal
          item={confirmDelete}
          onConfirm={() => {
            if (confirmDelete.type === 'client') handleDeleteClient(confirmDelete.id);
            else handleDeleteReport(confirmDelete.clientId, confirmDelete.id);
          }}
          onClose={() => setConfirmDelete(null)}
          busy={busy}
        />
      )}

      {error && (
        <div className="fixed bottom-4 right-4 flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 text-red-800 rounded-lg shadow-lg z-50 max-w-md">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span className="text-sm">{error}</span>
          <button onClick={() => setError(null)} className="ml-2 text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function EmptyState({ onAdd, hasClients }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-slate-50">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4">
        <Building2 className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-2xl font-semibold mb-2">
        {hasClients ? 'Select a client' : 'Welcome to Reports Hub'}
      </h2>
      <p className="text-slate-500 max-w-md mb-6">
        {hasClients
          ? 'Pick a client from the sidebar to view their Meta Ads, Google Ads, and GA4 dashboards.'
          : 'Organize all your Looker Studio dashboards in one place. Start by adding your first client.'}
      </p>
      {!hasClients && (
        <button
          onClick={onAdd}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          <Plus className="w-4 h-4" />
          Add your first client
        </button>
      )}
    </div>
  );
}

function ClientModal({ client, onSave, onClose, busy }) {
  const [name, setName] = useState(client?.name || '');
  const [notes, setNotes] = useState(client?.notes || '');

  function handleSubmit() {
    if (!name.trim() || busy) return;
    onSave({ name, notes });
  }

  return (
    <Modal onClose={onClose} title={client ? 'Edit Client' : 'New Client'}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Client Name</label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) handleSubmit(); }}
            placeholder="Acme Corp"
            disabled={busy}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Industry, POC, internal notes…"
            rows={3}
            disabled={busy}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-none disabled:bg-slate-50"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} disabled={busy} className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-50">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || busy}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? 'Saving…' : (client ? 'Save Changes' : 'Create Client')}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ReportModal({ report, onSave, onClose, busy }) {
  const [name, setName] = useState(report?.name || '');
  const [type, setType] = useState(report?.type || 'meta');
  const [url, setUrl] = useState(report?.url || '');

  function handleSubmit() {
    if (!name.trim() || !url.trim() || busy) return;
    onSave({ name, type, url });
  }

  return (
    <Modal onClose={onClose} title={report ? 'Edit Report' : 'Add Report'} size="lg">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Report Name</label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Q4 Meta Ads Performance"
            disabled={busy}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Report Type</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(REPORT_TYPES).map(([key, config]) => {
              const Icon = config.icon;
              const isSelected = type === key;
              return (
                <button
                  key={key}
                  onClick={() => setType(key)}
                  disabled={busy}
                  className={`flex items-center gap-2 px-3 py-2.5 text-sm border rounded-lg transition-colors disabled:opacity-50 ${
                    isSelected
                      ? `${config.border} ${config.bgLight} ${config.text} font-medium`
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {config.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Looker Studio URL</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://lookerstudio.google.com/reporting/…"
            disabled={busy}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
          />
          <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded-lg flex gap-2">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <div className="font-medium mb-1">Paste either URL format:</div>
              <div className="text-blue-800">
                • Regular view URL — auto-converted to embed<br />
                • Embed URL (already works)<br />
                <span className="block mt-1">For embedding to work, in Looker Studio go to <span className="font-medium">File → Embed report</span> and enable it. Share setting should be "Anyone with the link — Viewer".</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} disabled={busy} className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-50">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || !url.trim() || busy}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? 'Saving…' : (report ? 'Save Changes' : 'Add Report')}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmDeleteModal({ item, onConfirm, onClose, busy }) {
  return (
    <Modal onClose={onClose} title={`Delete ${item.type}?`} size="sm">
      <p className="text-sm text-slate-600 mb-4">
        Are you sure you want to delete <span className="font-semibold">"{item.name}"</span>?
        {item.type === 'client' && ' All associated reports will also be removed.'} This action cannot be undone.
      </p>
      <div className="flex justify-end gap-2">
        <button onClick={onClose} disabled={busy} className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-50">Cancel</button>
        <button
          onClick={onConfirm}
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

function Modal({ children, onClose, title, size = 'md' }) {
  const sizeClass = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg' }[size];
  return (
    <div
      className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-xl shadow-xl w-full ${sizeClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold">{title}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
