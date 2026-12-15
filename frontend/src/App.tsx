import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import PrivateRoute from "./components/PrivateRoute";
import MainLayout from "./layouts/MainLayout";
import { AuthProvider } from "./contexts/AuthContext";
import { Toaster } from "react-hot-toast";
import { CaixaProvider } from "./contexts/CaixaContext";

// Importação das páginas
import Dashboard from "./pages/Dashboard";
import FrenteCaixa from "./pages/FrenteCaixa";
import Produtos from "./pages/Produtos";
import Clientes from "./pages/Clientes";
import Usuarios from "./pages/Usuarios";
import Vendas from "./pages/Vendas";

export default function App() {
  return (
    <AuthProvider>
      <CaixaProvider>
        <BrowserRouter>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Rotas Protegidas */}
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/pdv"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <FrenteCaixa />
                  </MainLayout>
                </PrivateRoute>
              }
            />

            <Route
              path="/vendas"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Vendas />
                  </MainLayout>
                </PrivateRoute>
              }
            />

            <Route
              path="/produtos"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Produtos />
                  </MainLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/clientes"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Clientes />
                  </MainLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/usuarios"
              element={
                <PrivateRoute>
                  <MainLayout>
                    <Usuarios />
                  </MainLayout>
                </PrivateRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CaixaProvider>
    </AuthProvider>
  );
}
