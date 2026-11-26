import { ArrowLeft, Check, ChevronRight, CreditCard, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet, apiPost } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { useProducts } from '../contexts/ProductContext';
import {
  NEXT_ACTION, PAYMENT_LABEL, STATUS_FLOW, STATUS_LABEL,
  errorMessage, formatDate, formatDateTime, money, orderCode,
} from '../lib/format';
import type { Order, PaymentMethod } from '../types/sales';

const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

export function OrderDetail() {
  const { id } = useParams();
  const { fetchProducts } = useProducts();
  const [order, setOrder] = useState<Order | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [payment, setPayment] = useState<PaymentMethod>('PIX');

  const load = useCallback(async () => {
    try {
      setOrder(await apiGet<Order>(`/pedidos/${id}`));
    } catch {
      setNotFound(true);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const run = async (path: string, body: unknown, success: string) => {
    setBusy(true);
    try {
      const updated = await apiPost<Order>(`/pedidos/${id}/${path}`, body);
      setOrder(updated);
      toast.success(success);
      fetchProducts(); // estoque mudou
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível atualizar o pedido.'));
    } finally {
      setBusy(false);
      setPayOpen(false);
      setCancelOpen(false);
    }
  };

  const advance = () => {
    if (!order) return;
    if (order.status === 'PENDENTE_PAGAMENTO') return setPayOpen(true);
    const next = STATUS_FLOW[STATUS_FLOW.indexOf(order.status) + 1];
    run('avancar', {}, `Pedido marcado como ${STATUS_LABEL[next].toLowerCase()}.`);
  };

  if (notFound) {
    return <div className="min-h-screen bg-[#f8fafc]"><PageHeader title="Pedido não encontrado" /><main className="mx-auto max-w-[1100px] px-5"><Button asChild variant="outline"><Link to="/pedidos">Voltar aos pedidos</Link></Button></main></div>;
  }
  if (!order) {
    return <div className="min-h-screen bg-[#f8fafc]"><PageHeader title="Carregando pedido..." /><main className="mx-auto max-w-[1100px] px-5"><div className="h-64 animate-pulse rounded-2xl bg-white" /></main></div>;
  }

  const cancelled = order.status === 'CANCELADO';
  const currentStep = STATUS_FLOW.indexOf(order.status);
  const nextAction = NEXT_ACTION[order.status];
  const canCancel = order.status !== 'CANCELADO' && order.status !== 'ENTREGUE';
  const subtotal = order.itens.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title={`Pedido ${orderCode(order.id)}`}
        subtitle={`${order.clienteNome} · ${formatDate(order.dataPedido)}`}
        actionButton={<>
          {canCancel && <Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" disabled={busy} onClick={() => setCancelOpen(true)}><XCircle className="mr-2 h-4 w-4" />Cancelar pedido</Button>}
          {nextAction && <Button className="bg-slate-950" disabled={busy} onClick={advance}>{nextAction}<ChevronRight className="ml-1 h-4 w-4" /></Button>}
        </>}
      />
      <main className="mx-auto max-w-[1100px] space-y-6 px-5 pb-10 sm:px-8">
        <Link to="/pedidos" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"><ArrowLeft className="h-4 w-4" />Todos os pedidos</Link>

        <section className={card}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold">Status</h2>
            <StatusBadge status={order.status} />
          </div>
          {cancelled ? (
            <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">Este pedido foi cancelado.{order.pagamento ? ' O estoque dos itens foi devolvido.' : ''}</p>
          ) : (
            <ol className="grid grid-cols-4 gap-2">
              {STATUS_FLOW.map((status, index) => {
                const done = index <= currentStep;
                return (
                  <li key={status} className="flex flex-col items-center gap-2 text-center">
                    <div className="flex w-full items-center">
                      <div className={`h-1 flex-1 ${index === 0 ? 'invisible' : done ? 'bg-blue-600' : 'bg-slate-200'}`} />
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                        {index < currentStep ? <Check className="h-4 w-4" /> : index + 1}
                      </span>
                      <div className={`h-1 flex-1 ${index === STATUS_FLOW.length - 1 ? 'invisible' : index < currentStep ? 'bg-blue-600' : 'bg-slate-200'}`} />
                    </div>
                    <span className={`text-sm ${index === currentStep ? 'font-bold text-slate-950' : 'text-slate-500'}`}>{STATUS_LABEL[status]}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className={`${card} overflow-x-auto p-0`}>
            <h2 className="p-6 pb-3 font-bold">Itens</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-y bg-slate-50 text-slate-500"><tr><th className="px-6 py-3">Produto</th><th className="px-6 py-3 text-right">Qtd.</th><th className="px-6 py-3 text-right">Preço unit.</th><th className="px-6 py-3 text-right">Subtotal</th></tr></thead>
              <tbody>
                {order.itens.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="px-6 py-4 font-medium">{item.produtoNome}</td>
                    <td className="px-6 py-4 text-right tabular-nums">{item.quantidade}</td>
                    <td className="px-6 py-4 text-right tabular-nums">{money(item.precoUnitario)}</td>
                    <td className="px-6 py-4 text-right font-semibold tabular-nums">{money(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="space-y-6">
            <section className={`${card} space-y-2`}>
              <h2 className="mb-3 font-bold">Resumo</h2>
              <p className="flex justify-between text-sm"><span className="text-slate-500">Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></p>
              <p className="flex justify-between text-sm"><span className="text-slate-500">Desconto</span><span className="tabular-nums">- {money(order.desconto)}</span></p>
              <p className="flex justify-between border-t pt-3 text-xl font-extrabold"><span>Total</span><span className="tabular-nums">{money(order.total)}</span></p>
            </section>
            <section className={card}>
              <h2 className="mb-3 flex items-center gap-2 font-bold"><CreditCard className="h-4 w-4" />Pagamento</h2>
              {order.pagamento ? (
                <div className="space-y-1 text-sm">
                  <p><span className="text-slate-500">Forma:</span> <strong>{PAYMENT_LABEL[order.pagamento.formaPagamento]}</strong></p>
                  <p><span className="text-slate-500">Valor:</span> <strong>{money(order.pagamento.valor)}</strong></p>
                  <p><span className="text-slate-500">Pago em:</span> {formatDateTime(order.pagamento.pagoEm)}</p>
                </div>
              ) : <p className="text-sm text-slate-500">{cancelled ? 'Pedido cancelado sem pagamento.' : 'Aguardando pagamento.'}</p>}
            </section>
            <section className={card}>
              <h2 className="mb-2 font-bold">Cliente</h2>
              <Link to={`/clientes/${order.clienteId}`} className="font-semibold text-blue-600 hover:underline">{order.clienteNome}</Link>
            </section>
          </div>
        </div>
      </main>

      <AlertDialog open={payOpen} onOpenChange={setPayOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar pagamento de {money(order.total)}</AlertDialogTitle>
            <AlertDialogDescription>Escolha a forma de pagamento. O estoque dos itens será baixado.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid grid-cols-3 gap-3">
            {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((method) => (
              <button key={method} type="button" onClick={() => setPayment(method)} className={`rounded-xl border p-4 font-semibold ${payment === method ? 'border-slate-950 bg-slate-50 ring-1 ring-slate-950' : 'border-slate-200'}`}>
                {PAYMENT_LABEL[method]}
              </button>
            ))}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Voltar</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); run('avancar', { formaPagamento: payment }, 'Pagamento confirmado e estoque atualizado.'); }}>
              {busy ? 'Confirmando...' : 'Confirmar pagamento'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar {orderCode(order.id)}?</AlertDialogTitle>
            <AlertDialogDescription>
              {order.pagamento ? 'O estoque dos itens será devolvido. ' : ''}Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Voltar</AlertDialogCancel>
            <AlertDialogAction disabled={busy} className="bg-rose-600 hover:bg-rose-700" onClick={(e) => { e.preventDefault(); run('cancelar', {}, 'Pedido cancelado.'); }}>
              Cancelar pedido
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
