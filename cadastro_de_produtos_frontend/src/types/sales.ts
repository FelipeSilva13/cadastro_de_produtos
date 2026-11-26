import type { Product } from './product';

export interface Customer {
  id: number;
  nome: string;
  email: string;
  telefone?: string;
  endereco?: string;
}

export interface CustomerFormData {
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
}

export interface CartItem {
  productId: number | string;
  nome: string;
  precoUnitario: number;
  quantidade: number;
  estoque: number;
}

export type PaymentMethod = 'CARTAO' | 'DINHEIRO' | 'PIX';

export type OrderStatus = 'PENDENTE_PAGAMENTO' | 'PAGO' | 'ENVIADO' | 'ENTREGUE' | 'CANCELADO';

export interface OrderItem {
  id: number;
  produtoId: number;
  produtoNome: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface Payment {
  id: number;
  formaPagamento: PaymentMethod;
  valor: number;
  pagoEm: string;
}

export interface Order {
  id: number;
  clienteId: number;
  clienteNome: string;
  dataPedido: string;
  total: number;
  desconto: number;
  status: OrderStatus;
  itens: OrderItem[];
  pagamento?: Payment | null;
}

export type StockMovementType = 'ENTRADA' | 'SAIDA' | 'AJUSTE';

export interface DashboardData {
  totalPedidos: number;
  totalVendido: number;
  ticketMedio: number;
  totalClientes: number;
  totalProdutos: number;
  pedidosPorStatus: Record<OrderStatus, number>;
  produtosEmFalta: Product[];
  produtosEstoqueBaixo: Product[];
  ultimosPedidos: Order[];
}
