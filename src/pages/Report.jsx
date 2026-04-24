import { useEffect, useRef, useState } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { supabase } from '../lib/supabase'
import { generateClinicalReport, CATEGORIES, INTENSITIES } from '../lib/anthropic'
import { FileText, Download, Sparkles, RefreshCw } from 'lucide-react'
import jsPDF from 'jspdf'

const PERIODS = [
  { label: 'Últimos 7 dias', days: 7 },
  { label: 'Últimos 30 dias', days: 30 },
  { label: 'Últimos 90 dias', days: 90 },
  { label: 'Todo o histórico', days: 3650 },
]

export default function Report() {
  const { activeProfile } = useProfiles()
  const [periodIdx, setPeriodIdx] = useState(1)
  const [notes, setNotes] = useState([])
  const [report, setReport] = useState('')
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const reportRef = useRef(null)

  const period = PERIODS[periodIdx]

  useEffect(() => {
    if (!activeProfile) return
    fetchNotes()
    setReport('')
  }, [activeProfile, periodIdx])

  async function fetchNotes() {
    setLoading(true)
    const since = new Date(Date.now() - period.days * 24 * 3600 * 1000).toISOString()
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('profile_id', activeProfile.id)
      .gte('created_at', since)
      .order('created_at', { ascending: true })

    setNotes(data || [])
    setLoading(false)
  }

  async function handleGenerate() {
    setGenerating(true)
    setError('')
    try {
      const text = await generateClinicalReport(notes, activeProfile, period.label)
      setReport(text)
    } catch (err) {
      setError('Erro ao gerar relatório: ' + err.message)
    } finally {
      setGenerating(false)
    }
  }

  function exportPDF() {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const margin = 20
    const pageWidth = doc.internal.pageSize.getWidth()
    const maxWidth = pageWidth - margin * 2
    let y = margin

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.setTextColor(79, 70, 229)
    doc.text('Caderninho de Desenvolvimento Infantil', margin, y)
    y += 8

    doc.setFontSize(12)
    doc.setTextColor(100, 100, 100)
    doc.setFont('helvetica', 'normal')
    doc.text(`Relatório Pré-Consulta · ${activeProfile.name} · ${period.label}`, margin, y)
    y += 5
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}`, margin, y)
    y += 8

    doc.setDrawColor(200, 200, 200)
    doc.line(margin, y, pageWidth - margin, y)
    y += 8

    doc.setFontSize(10)
    doc.setTextColor(30, 30, 30)

    const lines = doc.splitTextToSize(report, maxWidth)
    lines.forEach(line => {
      if (y > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage()
        y = margin
      }
      doc.text(line, margin, y)
      y += 5.5
    })

    doc.save(`relatorio-${activeProfile.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.pdf`)
  }

  // Stats summary
  const catCounts = CATEGORIES.map(cat => ({
    ...cat,
    count: notes.filter(n => n.category === cat.id).length,
  }))
  const intCounts = INTENSITIES.map(int => ({
    ...int,
    count: notes.filter(n => n.intensity === int.id).length,
  }))

  if (!activeProfile) {
    return (
      <div className="sm:ml-56 flex items-center justify-center min-h-96">
        <div className="text-center text-slate-400">
          <span className="text-5xl">📋</span>
          <p className="mt-3">Selecione um perfil para gerar o relatório.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="sm:ml-56 max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Relatório pré-consulta</h2>
        <p className="text-sm text-slate-500">{activeProfile.name}</p>
      </div>

      {/* Period selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <label className="block text-sm font-semibold text-slate-700 mb-3">Período</label>
        <div className="grid grid-cols-2 gap-2">
          {PERIODS.map((p, i) => (
            <button
              key={i}
              onClick={() => setPeriodIdx(i)}
              className={`py-2.5 px-3 rounded-xl border-2 text-sm font-medium transition ${
                periodIdx === i
                  ? 'bg-violet-100 border-violet-400 text-violet-800'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      {!loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-700 mb-3">
            {notes.length} registros no período
          </p>
          <div className="space-y-2">
            {catCounts.filter(c => c.count > 0).map(cat => (
              <div key={cat.id} className="flex items-center gap-3">
                <span className="text-sm w-40 text-slate-600">{cat.emoji} {cat.label}</span>
                <div className="flex-1 bg-slate-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{ width: `${(cat.count / notes.length) * 100}%`, backgroundColor: cat.color }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-6 text-right">{cat.count}</span>
              </div>
            ))}
          </div>
          {notes.length > 0 && (
            <div className="flex gap-2 mt-3">
              {intCounts.map(int => (
                <div key={int.id} className="flex-1 rounded-xl p-2 text-center" style={{ backgroundColor: int.color + '60' }}>
                  <p className="text-lg font-bold text-slate-700">{int.count}</p>
                  <p className="text-xs text-slate-600">{int.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {notes.length === 0 && !loading && (
        <div className="text-center py-8 text-slate-400">
          <p className="text-sm">Nenhum registro encontrado neste período.</p>
        </div>
      )}

      {notes.length > 0 && (
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 rounded-xl transition disabled:opacity-50"
        >
          {generating ? (
            <><RefreshCw size={16} className="animate-spin" /> Gerando relatório clínico...</>
          ) : (
            <><Sparkles size={16} /> Gerar relatório com IA</>
          )}
        </button>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {report && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-violet-600" />
              <h3 className="font-semibold text-slate-800">Relatório clínico</h3>
            </div>
            <button
              onClick={exportPDF}
              className="flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-800 px-3 py-1.5 rounded-lg hover:bg-violet-50 transition"
            >
              <Download size={15} /> Exportar PDF
            </button>
          </div>

          <div ref={reportRef} className="prose prose-sm max-w-none">
            <div className="border-t border-slate-100 pt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {report}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
