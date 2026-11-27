import type { Product } from '../types/product';
import type { PaymentMethod } from '../types/sales';

/** Item no carrinho do PDV. */
export interface PdvItem {
  productId: Product['id'];
  codigo: string;
  nome: string;
  precoUnitario: number;
  quantidade: number;
  estoque: number;
  imageUrl?: string;
}

export type PdvStatus = 'livre' | 'venda' | 'pagamento' | 'concluida';

/** Estado espelhado na tela do cliente. */
export interface PdvSnapshot {
  status: PdvStatus;
  itens: PdvItem[];
  ultimoItemId: PdvItem['productId'] | null;
  subtotal: number;
  desconto: number;
  total: number;
  formaPagamento?: PaymentMethod | null;
  valorRecebido?: number | null;
  troco?: number | null;
  clienteNome?: string | null;
  mensagem?: string | null;
}

export interface VendaPdvResponse {
  pedido: import('../types/sales').Order;
  valorRecebido: number;
  troco: number;
  finalizado: boolean;
  mensagem: string;
}

export interface FinalizacaoVenda {
  pedidoId: number;
  status: import('../types/sales').OrderStatus;
  finalizado: boolean;
  mensagem: string;
}

const OPERADOR_KEY = 'sysvendas-pdv-operador';
const CAIXA_KEY = 'sysvendas-pdv-numero-caixa';

/** Número do caixa (terminal) desta máquina; fica salvo no navegador do computador do caixa. */
export function readCaixaNumber(): number {
  const n = Number(localStorage.getItem(CAIXA_KEY));
  return Number.isInteger(n) && n >= 1 && n <= 99 ? n : 1;
}

export function saveCaixaNumber(numero: number) {
  localStorage.setItem(CAIXA_KEY, String(numero));
}

export const caixaLabel = (numero?: number | null) => (numero ? `Caixa ${String(numero).padStart(2, '0')}` : '—');

/** Id do usuário que abriu (confirmou a senha) o caixa nesta aba. */
export function readCaixaSession(): number | null {
  const id = Number(sessionStorage.getItem(OPERADOR_KEY));
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function saveCaixaSession(usuarioId: number | null) {
  if (usuarioId) sessionStorage.setItem(OPERADOR_KEY, String(usuarioId));
  else sessionStorage.removeItem(OPERADOR_KEY);
}

const CHANNEL_NAME = 'sysvendas-pdv';
const SNAPSHOT_KEY = 'sysvendas-pdv-snapshot';

/**
 * Canal entre a tela do caixa e a tela do cliente (outra janela/aba do mesmo
 * navegador, normalmente aberta no segundo monitor).
 */
export function openPdvChannel(onMessage?: (snapshot: PdvSnapshot) => void, onHello?: () => void) {
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
  if (channel) {
    channel.onmessage = (event: MessageEvent) => {
      const data = event.data as { type: string; snapshot?: PdvSnapshot };
      if (data.type === 'snapshot' && data.snapshot) onMessage?.(data.snapshot);
      if (data.type === 'hello') onHello?.();
    };
  }
  return {
    publish(snapshot: PdvSnapshot) {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
      channel?.postMessage({ type: 'snapshot', snapshot });
    },
    hello() {
      channel?.postMessage({ type: 'hello' });
    },
    close() {
      channel?.close();
    },
  };
}

export function readSavedSnapshot(): PdvSnapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as PdvSnapshot) : null;
  } catch {
    return null;
  }
}

/** Separa "3*7891234567895" (ou "3x...") em quantidade e código. */
export function parseScan(raw: string): { quantidade: number; codigo: string } {
  const value = raw.trim();
  const match = value.match(/^(\d{1,4})\s*[*xX]\s*(.+)$/);
  if (match) return { quantidade: Math.max(1, parseInt(match[1], 10)), codigo: match[2].trim() };
  return { quantidade: 1, codigo: value };
}

/** Índice local para achar o produto sem ida ao servidor a cada bipe. */
export function buildProductIndex(products: Product[]) {
  const byCode = new Map<string, Product>();
  for (const product of products) {
    if (product.numero != null) byCode.set(String(product.numero), product);
  }
  // Código de barras tem prioridade sobre o número interno.
  for (const product of products) {
    if (product.codigoBarras) byCode.set(product.codigoBarras.trim(), product);
  }
  return byCode;
}

export function productImageSrc(imageUrl?: string | null) {
  if (!imageUrl) return undefined;
  return imageUrl.startsWith('/') ? `${import.meta.env.VITE_API_URL || ''}${imageUrl}` : imageUrl;
}

let audioContext: AudioContext | null = null;

/** Bipe de confirmação (ok) ou de erro, como num caixa de supermercado. */
export function beep(kind: 'ok' | 'erro' | 'fim' = 'ok') {
  try {
    audioContext ??= new AudioContext();
    const ctx = audioContext;
    const tones = kind === 'ok' ? [[1760, 0.07]] : kind === 'erro' ? [[220, 0.18], [180, 0.22]] : [[1318, 0.09], [1760, 0.14]];
    let start = ctx.currentTime;
    for (const [freq, duration] of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'erro' ? 'square' : 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
      start += duration + 0.03;
    }
  } catch {
    // Sem áudio disponível: segue sem som.
  }
}

/** Sugestões de cédulas para pagamento em dinheiro. */
export function cashSuggestions(total: number) {
  const values = new Set<number>([Math.round(total * 100) / 100]);
  for (const step of [5, 10, 20, 50, 100]) {
    const rounded = Math.ceil(total / step) * step;
    if (rounded > total) values.add(rounded);
  }
  return [...values].sort((a, b) => a - b).slice(0, 5);
}
