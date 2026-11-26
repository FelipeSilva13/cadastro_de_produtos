import { Toaster } from 'sonner';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { ProductProvider } from './contexts/ProductContext';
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

function App() {
  return (
    <BrowserRouter>
      <ProductProvider>
        <Routes>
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

          <Route path="/pdv" element={<Pdv />} />
          <Route path="/pdv/cliente" element={<PdvCustomerDisplay />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-right" richColors />
      </ProductProvider>
    </BrowserRouter>
  );
}

export default App;
