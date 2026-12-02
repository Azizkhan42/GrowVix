import { useState, useEffect, useMemo } from 'react';
import {
  ListChecks,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  X,
  Trash2,
  Clock,
  BarChart2,
  Users,
  Lightbulb,
  Target,
  Send,
  Link2,
  Activity,
} from 'lucide-react';
import api from '../services/api';

const CATEGORIES = [
  { id: 'content', label: 'Content Recommendations', icon: Lightbulb, color: 'bg-violet-50 text-violet-700', border: 'border-violet-200' },
  { id: 'posting_time', label: 'Best Posting Time', icon: Clock, color: 'bg-amber-50 text-amber-700', border: 'border-amber-200' },
  { id: 'hashtags', label: 'Hashtag Recommendations', icon: Link2, color: 'bg-blue-50 text-blue-700', border: 'border-blue-200' },
  { id: 'engagement', label: 'Engagement Improvement', icon: Activity, color: 'bg-emerald-50 text-emerald-700', border: 'border-emerald-200' },
  { id: 'competitor', label: 'Competitor Insights', icon: Users, color: 'bg-blue-50 text-blue-700', border: 'border-blue-200' },
  { id: 'platform', label: 'Platform Recommendations', icon: Send, color: 'bg-indigo-50 text-indigo-700', border: 'border-indigo-200' },
  { id: 'strategy', label: 'Content Strategy', icon: Target, color: 'bg-purple-50 text-purple-700', border: 'border-purple-200' },
  { id: 'audience_growth', label: 'Audience Growth', icon: BarChart2, color: 'bg-green-50 text-green-700', border: 'border-green-200' },
];

const PRIORITY_CONFIG = {
  critical: { label: 'Critical', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', icon: AlertTriangle },
  high: { label: 'High', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', icon: AlertTriangle },
  medium: { label: 'Medium', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', icon: CheckCircle },
  low: { label: 'Low', color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-200', icon: CheckCircle },
};

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default function Recommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const [stats, setStats] = useState({ total: 0, new: 0, highPriority: 0, implemented: 0, dismissed: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    fetchStats();
    fetchRecommendations();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/intelligence/recommendations/stats');
      setStats(data || {});
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const { data } = await api.get('/intelligence/recommendations');
      setRecommendations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { data } = await api.post('/intelligence/recommendations/refresh');
      setRecommendations(Array.isArray(data) ? data : []);
      await fetchStats();
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleImplement = async (id) => {
    try {
      await api.post(`/intelligence/recommendations/${id}/implement`);
      setRecommendations(prev => prev.map(r => (r._id === id ? { ...r, status: 'implemented', isImplemented: true } : r)));
      await fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDismiss = async (id) => {
    try {
      await api.post(`/intelligence/recommendations/${id}/dismiss`);
      setRecommendations(prev => prev.map(r => (r._id === id ? { ...r, status: 'dismissed', isDismissed: true } : r)));
      await fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  const activeRecs = useMemo(() => recommendations.filter(r => r.status !== 'dismissed'), [recommendations]);
  const filteredRecs = activeRecs.filter(r => activeCategory === 'all' || r.category === activeCategory);

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sortedRecs = [...filteredRecs].sort((a, b) => priorityOrder[a.type] - priorityOrder[b.type] || new Date(b.generatedAt) - new Date(a.generatedAt));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <ListChecks className="text-violet-600" /> AI Recommendations
          </h1>
          <p className="text-slate-500">Intelligent marketing recommendations based on your business, competitor, and content data.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="gradient-brand text-white px-5 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 justify-center disabled:opacity-50 sm:w-auto w-full hover:opacity-95"
        >
          {refreshing ? <><Loader2 size={16} className="animate-spin" />Refreshing...</> : <><RefreshCw size={16} />Refresh</>}
        </button>
      </div>

      {/* Stats Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card p-5 text-center">
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          <p className="text-xs text-slate-500 mt-1">Total Recommendations</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-2xl font-bold text-violet-600">{stats.new}</p>
          <p className="text-xs text-slate-500 mt-1">New</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-2xl font-bold text-amber-600">{stats.highPriority}</p>
          <p className="text-xs text-slate-500 mt-1">High Priority</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-2xl font-bold text-emerald-600">{stats.implemented}</p>
          <p className="text-xs text-slate-500 mt-1">Implemented</p>
        </div>
        <div className="glass-card p-5 text-center">
          <p className="text-2xl font-bold text-slate-400">{stats.dismissed}</p>
          <p className="text-xs text-slate-500 mt-1">Dismissed</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
            activeCategory === 'all'
              ? 'bg-violet-50 text-violet-700 shadow-sm'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          All Categories
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === cat.id
                ? `${cat.color.split(' ')[0]} ${cat.color.split(' ')[1]} shadow-sm`
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <cat.icon size={14} /> {capitalize(cat.label)}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filteredRecs.length === 0 && (
        <div className="glass-card p-10 sm:p-16 text-center border-dashed border-2 border-slate-200">
          <div className="w-20 h-20 bg-violet-50 rounded-full flex items-center justify-center mx-auto mb-6 text-violet-500">
            <ListChecks size={32} />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">
            {activeCategory === 'all' ? 'No recommendations yet' : `No ${capitalize(CATEGORIES.find(c => c.id === activeCategory)?.label || activeCategory)}`}
          </h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">
            {activeCategory === 'all'
              ? 'Generate recommendations from your business profile, competitors, and content performance data.'
              : 'No recommendations in this category yet.'}
          </p>
          <button onClick={handleRefresh} className="gradient-brand text-white px-6 py-2.5 rounded-lg font-medium transition-all hover:opacity-95 flex items-center gap-2 mx-auto">
            <RefreshCw size={16} /> Generate Recommendations
          </button>
        </div>
      )}

      {/* Recommendations List */}
      {filteredRecs.length > 0 && (
        <div className="space-y-3">
          {sortedRecs.map(rec => {
            const cat = CATEGORIES.find(c => c.id === rec.category) || CATEGORIES[0];
            const pc = PRIORITY_CONFIG[rec.type] || PRIORITY_CONFIG.medium;
            const PIcon = pc.icon;
            const isExpanded = expandedId === rec._id;
            const platformLabel = rec.platform ? capitalize(rec.platform) : 'All platforms';
            return (
              <div key={rec._id} className={`glass-card p-5 border ${cat.border} transition-all group`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 ${pc.color}`}><PIcon size={17} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${pc.bg} ${pc.color}`}>{pc.label}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-md ${cat.color.split(' ')[0]} ${cat.color.split(' ')[1]}`}>{cat.label}</span>
                      {rec.platform && <span className="text-xs text-slate-500">{platformLabel}</span>}
                      <span className="ml-auto text-xs text-slate-400">{new Date(rec.generatedAt).toLocaleDateString()}</span>
                    </div>
                    <h4 className="text-slate-900 font-medium mb-1">{rec.title || rec.problem}</h4>
                    <p className="text-sm text-slate-600 mb-3">{rec.recommendation}</p>

                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                      <span>Effort: <span className="font-medium capitalize text-slate-700">{rec.estimatedEffort}</span></span>
                      <span className="hidden md:inline">•</span>
                      <span>Benefit: {rec.expectedBenefit || '—'}</span>
                    </div>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : rec._id)}
                      className="text-xs text-violet-600 hover:text-violet-700 mt-2 flex items-center gap-1"
                    >
                      {isExpanded ? <><ChevronUp size={12} /> Hide details</> : <><ChevronDown size={12} /> Show details</>}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2 p-4 bg-slate-50 rounded-xl border border-slate-100">
                        {rec.evidence && (
                          <div>
                            <span className="text-slate-500 font-medium text-xs block mb-1">Evidence</span>
                            <p className="text-sm text-slate-600">{rec.evidence}</p>
                          </div>
                        )}
                        {rec.reason && (
                          <div>
                            <span className="text-slate-500 font-medium text-xs block mb-1">Why this matters</span>
                            <p className="text-sm text-slate-600">{rec.reason}</p>
                          </div>
                        )}
                        {rec.suggestedAction && rec.suggestedAction !== rec.recommendation && (
                          <div>
                            <span className="text-slate-500 font-medium text-xs block mb-1">Suggested action</span>
                            <p className="text-sm text-slate-600">{rec.suggestedAction}</p>
                          </div>
                        )}
                        <div className="pt-2 border-t border-slate-200 flex gap-3">
                          {rec.status !== 'implemented' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleImplement(rec._id); }}
                              className="flex-1 py-2 rounded-lg bg-violet-50 text-violet-700 text-xs font-medium border border-violet-200 hover:bg-violet-100 transition flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 size={13} /> Mark Implemented
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDismiss(rec._id); }}
                            className="flex-1 py-2 rounded-lg bg-rose-50 text-rose-600 text-xs font-medium border border-rose-200 hover:bg-rose-100 transition flex items-center justify-center gap-1"
                          >
                            <Trash2 size={13} /> Dismiss
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    {rec.status !== 'implemented' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleImplement(rec._id); }}
                        className="p-1.5 rounded bg-violet-50 text-violet-600 hover:bg-violet-100 transition-colors"
                        title="Mark implemented"
                      >
                        <CheckCircle size={14} />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDismiss(rec._id); }}
                      className="p-1.5 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                      title="Dismiss"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
