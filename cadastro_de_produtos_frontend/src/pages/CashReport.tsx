import { ClipboardList, Printer, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { errorMessage, formatDate, money, orderCode, PAYMENT_LABEL } from '../lib/format';
import { caixaLabel } from '../lib/pdv';
import type { CashReport as CashReportData, PaymentMethod } from '../types/sales';

const FORMAS: PaymentMethod[] = ['DINHEIRO', 'PIX', 'CARTAO'];

/** Data local no formato YYYY-MM-DD (o que o <input type="date"> usa). */
const today = () => new Date().toLocaleDateString('sv-SE');

/** Fechamento de caixa: vendas do PDV separadas por operador, com subtotal de cada um e total geral. */
export function CashReport() {
  const [inicio, setInicio] = useState(today);
  const [fim, setFim] = useState(today);
  const [caixa, setCaixa] = useState('');
  const [report, setReport] = useState<CashReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!inicio || !fim) return;
    const params = new URLSearchParams({ inicio, fim });
    if (caixa) params.set('caixa', caixa);
    let ativo = true;
    apiGet<CashReportData>(`/pdv/relatorio?${params}`)
      .then((data) => { if (ativo) setReport(data); })
      .catch((err) => { if (ativo) toast.error(errorMessage(err, 'Não foi possível gerar o relatório.')); })
      .finally(() => { if (ativo) setLoading(false); });
    return () => { ativo = false; };
  }, [inicio, fim, caixa]);

  const variosDias = inicio !== fim;
  const periodo = variosDias ? `${formatDate(inicio)} a ${formatDate(fim)}` : formatDate(inicio);
  const horario = (iso: string) => {
    const d = new Date(iso);
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return variosDias ? `${d.toLocaleDateString('pt-BR')} ${hora}` : hora;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title="Vendas por operador"
        subtitle={`Fechamento do caixa · ${periodo}${caixa ? ` · ${caixaLabel(Number(caixa))}` : ''}`}
        actionButton={<Button variant="outline" onClick={() => window.print()} className="print:hidden"><Printer className="mr-2 h-4 w-4" />Imprimir</Button>}
      />
      <main className="mx-auto max-w-[1440px] space-y-6 px-5 pb-10 sm:px-8">
        <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print:hidden">
          <label className="text-sm font-medium text-slate-700">
            De
            <input type="date" value={inicio} max={fim} onChange={(e) => setInicio(e.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-200 px-3" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Até
            <input type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-200 px-3" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Caixa
            <input
              inputMode="numeric" placeholder="Todos" value={caixa}
              onChange={(e) => setCaixa(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="mt-1 block h-10 w-28 rounded-lg border border-slate-200 px-3"
            />
          </label>
          <Button variant="outline" onClick={() => { setInicio(today()); setFim(today()); setCaixa(''); }}>Hoje</Button>
        </div>

        {!loading && report && report.operadores.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <ClipboardList className="mx-auto mb-3 h-12 w-12 text-slate-300" />
            <p className="text-slate-600">Nenhuma venda do caixa neste período.</p>
          </div>
        )}

        {report?.operadores.map((op) => (
          <section key={op.operadorId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:break-inside-avoid">
            <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-blue-100 text-blue-700"><UserRound className="h-5 w-5" /></span>
              <div>
                <h2 className="text-lg font-bold text-slate-950">{op.operadorNome}</h2>
                <p className="text-sm text-slate-500">
                  {op.caixas.map((c) => caixaLabel(c)).join(', ') || 'Caixa não informado'} · {op.quantidadeVendas} {op.quantidadeVendas === 1 ? 'venda' : 'vendas'}
                </p>
              </div>
              <p className="ml-auto text-xl font-extrabold tabular-nums text-slate-950">{money(op.total)}</p>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Pedido</th>
                    <th className="px-5 py-2.5">{variosDias ? 'Data/hora' : 'Hora'}</th>
                    <th className="px-5 py-2.5">Caixa</th>
                    <th className="px-5 py-2.5">Cliente</th>
                    <th className="px-5 py-2.5">Pagamento</th>
                    <th className="px-5 py-2.5 text-right">Desconto</th>
                    <th className="px-5 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {op.vendas.map((v) => (
                    <tr key={v.pedidoId} className="border-t border-slate-100">
                      <td className="px-5 py-2.5"><Link to={`/pedidos/${v.pedidoId}`} className="font-semibold text-blue-700 hover:underline">{orderCode(v.pedidoId)}</Link></td>
                      <td className="px-5 py-2.5 tabular-nums text-slate-600">{horario(v.pagoEm)}</td>
                      <td className="px-5 py-2.5 font-mono text-slate-600">{caixaLabel(v.numeroCaixa)}</td>
                      <td className="px-5 py-2.5 text-slate-700">{v.clienteNome}</td>
                      <td className="px-5 py-2.5 text-slate-700">{PAYMENT_LABEL[v.formaPagamento]}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-500">{v.desconto > 0 ? `− ${money(v.desconto)}` : '—'}</td>
                      <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{money(v.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50">
                    <td colSpan={5} className="px-5 py-3 text-slate-600">
                      {FORMAS.filter((f) => op.totalPorForma[f] > 0).map((f) => `${PAYMENT_LABEL[f]} ${money(op.totalPorForma[f])}`).join(' · ')}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-700">Subtotal</td>
                    <td className="px-5 py-3 text-right font-extrabold tabular-nums text-slate-950">{money(op.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        ))}

        {report && report.operadores.length > 0 && (
          <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-lg print:break-inside-avoid">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-5">
                <Stat label="Vendas" value={String(report.quantidadeVendas)} />
                <Stat label="Descontos" value={money(report.totalDescontos)} />
                {FORMAS.map((f) => <Stat key={f} label={PAYMENT_LABEL[f]} value={money(report.totalPorForma[f] ?? 0)} />)}
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold uppercase tracking-widest text-slate-400">Total geral</p>
                <p className="text-5xl font-extrabold tabular-nums text-emerald-400">{money(report.totalGeral)}</p>
              </div>
            </div>
            <div className="mt-5 border-t border-white/10 pt-4 text-sm text-slate-300">
              {report.operadores.map((op) => (
                <div key={op.operadorId} className="flex justify-between py-0.5 tabular-nums">
                  <span>{op.operadorNome} ({op.quantidadeVendas})</span><span>{money(op.total)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}
