import { ApiError } from '../api/api';
import type { OrderStatus, PaymentMethod } from '../types/sales';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const money = (value: number) => currency.format(value);

export const orderCode = (id: number) => `PED-${String(id).padStart(3, '0')}`;

export const formatDate = (isoDate: string) =>
  new Date(`${isoDate.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR');

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString('pt-BR');

/** Ordem do fluxo de status (CANCELADO fica fora). */
export const STATUS_FLOW: OrderStatus[] = ['PENDENTE_PAGAMENTO', 'PAGO', 'ENVIADO', 'ENTREGUE'];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDENTE_PAGAMENTO: 'Pendente',
  PAGO: 'Pago',
  ENVIADO: 'Enviado',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  PENDENTE_PAGAMENTO: 'bg-amber-100 text-amber-800',
  PAGO: 'bg-emerald-100 text-emerald-800',
  ENVIADO: 'bg-blue-100 text-blue-800',
  ENTREGUE: 'bg-slate-200 text-slate-800',
  CANCELADO: 'bg-rose-100 text-rose-800',
};

/** Texto do botão "avançar" para cada status, ou null se não avança. */
export const NEXT_ACTION: Record<OrderStatus, string | null> = {
  PENDENTE_PAGAMENTO: 'Confirmar pagamento',
  PAGO: 'Marcar como enviado',
  ENVIADO: 'Marcar como entregue',
  ENTREGUE: null,
  CANCELADO: null,
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
};

/** Status que contam como venda (estoque já baixado). */
export const isSale = (status: OrderStatus) => status === 'PAGO' || status === 'ENVIADO' || status === 'ENTREGUE';

export const errorMessage = (err: unknown, fallback: string) => {
  if (err instanceof ApiError) {
    const details = err.details as { message?: string } | undefined;
    return details?.message || err.message || fallback;
  }
  return fallback;
};
