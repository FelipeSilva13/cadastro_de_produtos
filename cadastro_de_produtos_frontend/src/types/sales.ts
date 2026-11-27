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
  operadorId?: number | null;
  operadorNome?: string | null;
  numeroCaixa?: number | null;
}

/** Relatório de fechamento: vendas do PDV por operador. */
export interface CashReportSale {
  pedidoId: number;
  numeroCaixa: number | null;
  pagoEm: string;
  clienteNome: string;
  formaPagamento: PaymentMethod;
  desconto: number;
  total: number;
}

export interface CashReportOperator {
  operadorId: number;
  operadorNome: string;
  caixas: number[];
  quantidadeVendas: number;
  total: number;
  totalPorForma: Record<PaymentMethod, number>;
  vendas: CashReportSale[];
}

export interface CashReport {
  inicio: string;
  fim: string;
  numeroCaixa: number | null;
  operadores: CashReportOperator[];
  quantidadeVendas: number;
  totalDescontos: number;
  totalGeral: number;
  totalPorForma: Record<PaymentMethod, number>;
}

/** Usuário do caixa (PDV). */
export type UserRole = 'ADMIN' | 'OPERADOR';

export interface Operator {
  id: number;
  nome: string;
  login: string;
  ativo: boolean;
  perfil: UserRole;
  createdAt: string;
}

export interface OperatorFormData {
  nome: string;
  login: string;
  senha: string;
  ativo: boolean;
  perfil: UserRole;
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
