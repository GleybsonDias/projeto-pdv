import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

export interface Caixa {
  id: number;
  saldoInicial: number;
  status: string;
  dataAbertura: string;
  dataFechamento?: string | null;
  usuario?: {
    id: string | number;
    nome: string;
  };
}

interface CaixaContextData {
  caixaAtivo: Caixa | null;
  verificandoCaixa: boolean;
  erroCaixa: string;
  atualizarStatusCaixa: () => Promise<Caixa | null>;
  setCaixaAtivo: React.Dispatch<React.SetStateAction<Caixa | null>>;
}

const CaixaContext = createContext<CaixaContextData>({} as CaixaContextData);

export function CaixaProvider({ children }: { children: React.ReactNode }) {
  const { usuario } = useAuth();
  const [caixaAtivo, setCaixaAtivo] = useState<Caixa | null>(null);
  const [verificandoCaixa, setVerificandoCaixa] = useState(true);
  const [erroCaixa, setErroCaixa] = useState("");

  const atualizarStatusCaixa = useCallback(async (): Promise<Caixa | null> => {
    try {
      setVerificandoCaixa(true);
      setErroCaixa("");
      const response = await api.get<Caixa[]>("/api/caixas");
      const caixaAberto =
        response.data.find((c) => c.status === "ABERTO") ?? null;

      setCaixaAtivo(caixaAberto);
      return caixaAberto;
    } catch (err) {
      console.error("Erro ao verificar status do caixa:", err);
      setErroCaixa("Falha ao comunicar com o servidor para verificar o caixa.");
      return null;
    } finally {
      setVerificandoCaixa(false);
    }
  }, []);

  useEffect(() => {
    if (usuario) {
      atualizarStatusCaixa();
    } else {
      setCaixaAtivo(null);
      setVerificandoCaixa(false);
    }
  }, [usuario, atualizarStatusCaixa]);

  return (
    <CaixaContext.Provider
      value={{
        caixaAtivo,
        verificandoCaixa,
        erroCaixa,
        atualizarStatusCaixa,
        setCaixaAtivo,
      }}
    >
      {children}
    </CaixaContext.Provider>
  );
}

export function useCaixa() {
  return useContext(CaixaContext);
}
