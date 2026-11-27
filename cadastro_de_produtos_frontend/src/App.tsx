import { Toaster } from 'sonner';
import { BrowserRouter, Navigate, Outlet, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProductProvider } from './contexts/ProductContext';
import { isAdmin } from './lib/auth';
import { Login } from './pages/Login';
import { ProductList } from './pages/ProductList';
import { AddProduct } from './pages/AddProduct';
import { EditProduct } from './pages/EditProduct';
import { Customers } from './pages/Customers';
import { CustomerForm } from './pages/CustomerForm';
import { CustomerDetail } from './pages/CustomerDetail';
import { Orders } from './pages/Orders';
import { NewOrder } from './pages/NewOrder';
import { OrderDetail } from './pages/OrderDetail';
import { Stock } from './pages/Stock';
import { Dashboard } from './pages/Dashboard';
import { Pdv } from './pages/Pdv';
import { PdvCustomerDisplay } from './pages/PdvCustomerDisplay';
import { Operators } from './pages/Operators';
import { CashReport } from './pages/CashReport';

/** No PDV os avisos ficam embaixo para não cobrir os botões do cabeçalho do caixa. */
function AppToaster() {
  const { pathname } = useLocation();
  return <Toaster position={pathname.startsWith('/pdv') ? 'bottom-center' : 'top-right'} richColors />;
}

/** Área administrativa: exige login de ADMIN; operador de caixa vai para o PDV. */
function RequireAdmin() {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <div className="grid min-h-screen place-items-center text-slate-400">Carregando…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!isAdmin(user)) return <Navigate to="/pdv" replace />;
  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
      <ProductProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          {/* O PDV tem a própria tela de entrada (usuário, senha e número do caixa). */}
          <Route path="/pdv" element={<Pdv />} />
          {/* Tela do cliente: só espelha o caixa pelo navegador, não acessa a API. */}
          <Route path="/pdv/cliente" element={<PdvCustomerDisplay />} />

          <Route element={<RequireAdmin />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />

          <Route path="/produtos" element={<ProductList />} />
          <Route path="/add" element={<AddProduct />} />
          <Route path="/edit/:id" element={<EditProduct />} />
          <Route path="/estoque" element={<Stock />} />

          <Route path="/clientes" element={<Customers />} />
          <Route path="/clientes/novo" element={<CustomerForm />} />
          <Route path="/clientes/:id" element={<CustomerDetail />} />
          <Route path="/clientes/:id/editar" element={<CustomerForm />} />

          <Route path="/pedidos" element={<Orders />} />
          <Route path="/pedidos/novo" element={<NewOrder />} />
          <Route path="/pedidos/:id" element={<OrderDetail />} />
          <Route path="/vendas" element={<Navigate to="/pedidos/novo" replace />} />

          <Route path="/operadores" element={<Operators />} />
          <Route path="/fechamento-caixa" element={<CashReport />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <AppToaster />
      </ProductProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
