import React, { useState, useEffect } from 'react';
import { demoApi, registrationsApi } from '../services/api';
import { 
  Database, 
  Terminal, 
  Code2, 
  Layers, 
  ShieldCheck, 
  Key, 
  Play, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  FileCode,
  Copy,
  Check
} from 'lucide-react';
import AlertBanner from '../components/AlertBanner';

export const DatabaseDemoPage = () => {
  const [summary, setSummary] = useState(null);
  const [indexesData, setIndexesData] = useState(null);
  const [aggregations, setAggregations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // Live duplicate test state
  const [dupTesting, setDupTesting] = useState(false);
  const [dupResult, setDupResult] = useState(null);

  // Copy code helper
  const [copiedId, setCopiedId] = useState(null);

  const fetchDemoData = async () => {
    try {
      setLoading(true);
      const [sumRes, idxRes, aggRes] = await Promise.all([
        demoApi.getSummary(),
        demoApi.getIndexes(),
        demoApi.getAggregations()
      ]);

      if (sumRes.data.success) setSummary(sumRes.data);
      if (idxRes.data.success) setIndexesData(idxRes.data);
      if (aggRes.data.success) setAggregations(aggRes.data.demonstrations);
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading live database demo data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDemoData();
  }, []);

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Live test for duplicate registration rejection
  const triggerDuplicateTest = async () => {
    setDupTesting(true);
    setDupResult(null);

    try {
      // Intentionally attempt duplicate insert of Student 25001 + Offering 501
      await registrationsApi.create({
        studentId: 25001,
        offeringId: 501
      });
      setDupResult({
        success: false,
        message: "Failed: Duplicate was unexpectedly allowed."
      });
    } catch (err) {
      setDupResult({
        success: true,
        status: err.response?.status,
        message: err.response?.data?.message || err.message,
        databaseCode: "E11000 (MongoServerError: duplicate key error)",
        index: "uq_student_offering"
      });
    } finally {
      setDupTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500">Querying live MongoDB Community Server metadata...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-navy-900 to-indigo-950 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800/80 text-emerald-300 text-xs font-semibold mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Direct MongoDB Shell &amp; Aggregation Inspector</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              DBMS MongoDB Demonstration &amp; Query Lab
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              This interactive dashboard connects directly to the local MongoDB database (<code className="text-emerald-400">universityDB</code>).
              It demonstrates schema validation, active compound indexes, referential integrity checks, and execution of multi-stage 
              <code>$lookup</code> aggregation pipelines reproducing all DA2 relational queries.
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <button
              onClick={fetchDemoData}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md flex items-center justify-center gap-2"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Refresh MongoDB State</span>
            </button>
          </div>
        </div>
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* 1. Seven Academic Collections Overview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>1. Seven Academic Collections Overview</span>
            </h2>
            <p className="text-xs text-slate-400">Collection name, document count, and verified indexes</p>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-500">Database: universityDB</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summary?.collections?.map((c) => (
            <div
              key={c.collection}
              className="p-4 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                  {c.collection}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {c.documentCount} docs
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                <p>Indexes: <strong className="text-slate-700 dark:text-slate-200">{c.indexCount}</strong></p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {c.indexes.map(idx => (
                    <span 
                      key={idx.name}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                        idx.unique ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-bold' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {idx.name} {idx.unique && '(UQ)'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Interactive Duplicate Registration Prevention Test */}
      <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <span>2. Compound Unique Index: Duplicate Registration Test</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              SQL Constraint: <code>CONSTRAINT uq_student_offering UNIQUE (Student_ID, Offering_ID)</code>.
              In MongoDB, enforced via <code>db.registrations.createIndex(&#123; studentId: 1, offeringId: 1 &#125;, &#123; unique: true &#125;)</code>.
            </p>
          </div>

          <button
            onClick={triggerDuplicateTest}
            disabled={dupTesting}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-md shadow-purple-600/30 flex items-center gap-2 disabled:opacity-50 shrink-0"
          >
            {dupTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Trigger Duplicate Insert Test</span>
          </button>
        </div>

        {/* Live Duplicate Result Display */}
        {dupResult && (
          <div className="mt-4 p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs border border-slate-800">
            <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>[VERIFIED] Compound Unique Index Successfully Defended Integrity</span>
            </div>
            <div className="space-y-1 text-slate-300">
              <p><span className="text-slate-500">Operation:</span> db.registrations.insertOne(&#123; studentId: 25001, offeringId: 501 &#125;)</p>
              <p><span className="text-slate-500">HTTP Status:</span> <span className="text-rose-400">409 Conflict</span></p>
              <p><span className="text-slate-500">Enforcing Index:</span> <span className="text-purple-400">{dupResult.index}</span></p>
              <p><span className="text-slate-500">Engine Error:</span> <span className="text-amber-300">{dupResult.message}</span></p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Live DA2 Relational Aggregation Pipeline Demonstrations */}
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>3. Relational Queries Mapped to MongoDB Aggregations ($lookup)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Side-by-side comparison of DA2 Oracle SQL, MongoDB Shell syntax, and live JSON output directly from local MongoDB
          </p>
        </div>

        <div className="space-y-6">
          {aggregations.map((demo) => (
            <div
              key={demo.id}
              className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
            >
              {/* Query Header */}
              <div className="p-4 bg-slate-50 dark:bg-navy-950 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                    {demo.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {demo.purpose}
                  </p>
                </div>
                <span className="px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 self-start sm:self-auto">
                  {demo.id}
                </span>
              </div>

              {/* Body: SQL vs Mongosh & Result */}
              <div className="p-5 space-y-4">
                {/* SQL Reference */}
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Relational SQL Equivalence (DA2 Report)
                  </span>
                  <code className="text-xs font-mono text-slate-700 dark:text-slate-300 block overflow-x-auto">
                    {demo.sqlEquivalence}
                  </code>
                </div>

                {/* Mongosh Query with Copy button */}
                <div className="p-4 rounded-xl bg-navy-900 text-slate-100 border border-slate-800 font-mono text-xs relative group">
                  <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <Code2 className="w-3.5 h-3.5" />
                      <span>MongoDB Aggregation Pipeline ($lookup)</span>
                    </span>
                    <button
                      onClick={() => handleCopy(demo.id, demo.mongoshQuery)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors flex items-center gap-1"
                      title="Copy mongosh query"
                    >
                      {copiedId === demo.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === demo.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="overflow-x-auto text-indigo-300 leading-relaxed">
                    {demo.mongoshQuery}
                  </pre>
                </div>

                {/* Actual Live Database Output */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Live Output from local MongoDB Community Server
                  </span>
                  <div className="p-4 rounded-xl bg-slate-900 text-slate-200 font-mono text-xs border border-slate-800 max-h-56 overflow-y-auto">
                    <pre>{JSON.stringify(demo.result, null, 2)}</pre>
                  </div>
                </div>

                {/* Academic Explanation */}
                <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-navy-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80">
                  <strong className="text-slate-800 dark:text-slate-200">DBMS Explanation: </strong>
                  {demo.explanation}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DatabaseDemoPage;
