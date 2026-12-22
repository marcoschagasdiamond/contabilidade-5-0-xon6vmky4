/**
 * Painel do módulo "Serviços na Reforma" — compartilhado entre a página
 * /servicos-reforma-consulta (standalone) e o módulo embutido na Calculadora
 * IBS/CBS (mesmo padrão do "Simples na Reforma": painel vivo ao lado da
 * calculadora, navegação interna e estado vivo sem sair da rota).
 *
 * Carrega as 4 coleções uma única vez (padrão da fatia 1/2) e renderiza as 3
 * seções existentes. Na página standalone a seção vai para a URL (query param
 * ?secao=..., como já era); no módulo embutido fica em estado interno — a URL
 * lá é da Calculadora, não pode ser sobrescrita. Reaproveita, sem duplicar,
 * os componentes existentes: ConsultaServicosConteudo,
 * ServicosReformaMeusServicos, ServicosReformaCalculadora, TabelasServicos.
 */
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { restaurarAuthStoreDoStorage } from '@/lib/sessaoPocketBase'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import NavegacaoServicosReforma from '@/components/servicos/NavegacaoServicosReforma'
import type { SecaoServicos } from '@/components/servicos/NavegacaoServicosReforma'
import ConsultaServicosConteudo from '@/components/servicos/ConsultaServicosConteudo'
import MeusServicos from '@/components/servicos/ServicosReformaMeusServicos'
import ServicosReformaCalculadora from '@/components/servicos/ServicosReformaCalculadora'
import TabelasServicos from '@/components/servicos/TabelasServicos'
import {
  listarCClassTribNfse,
  listarItensLc116Nbs,
  listarParametrosServicosReforma,
  listarReducoesServicosLc214,
  type CClassTribNfse,
  type ReducaoServicosLc214,
} from '@/services/servicosReforma'
import type { ItemLc116Nbs, ParametroAno } from '@/lib/servicosReforma'

const SECOES: SecaoServicos[] = ['consulta', 'meus-servicos', 'calculadora']

export function secaoValida(bruto: string | null): SecaoServicos {
  return SECOES.includes(bruto as SecaoServicos) ? (bruto as SecaoServicos) : 'consulta'
}

interface Props {
  /** Página standalone: seção inicial vem do query param (?secao=...). */
  secaoInicial?: SecaoServicos | null
  /** Página standalone: persiste a seção na URL. Ausente no módulo embutido. */
  onTrocarSecao?: (secao: SecaoServicos) => void
  /**
   * Página standalone: destino de retorno da página que embute o painel
   * (ex.: '/servicos-reforma-consulta'). O painel decide sozinho: se a sessão
   * é válida, recarrega as tabelas ali mesmo; se não, vai a
   * /login?redirect=<origem> — e o Login devolve à origem após entrar.
   */
  rotaRetorno?: string
}

export default function ServicosReformaPainel({
  secaoInicial = null,
  onTrocarSecao,
  rotaRetorno,
}: Props) {
  const [secao, setSecao] = useState<SecaoServicos>(secaoValida(secaoInicial))
  const [termoBusca, setTermoBusca] = useState('')
  const [itens, setItens] = useState<ItemLc116Nbs[]>([])
  const [cclass, setCclass] = useState<CClassTribNfse[]>([])
  const [reducoes, setReducoes] = useState<ReducaoServicosLc214[]>([])
  const [parametros, setParametros] = useState<ParametroAno[]>([])
  const [carregando, setCarregando] = useState(true)
  /** true quando as tabelas vieram vazias por sessão/falha (≠ base parcial). */
  const [falhaCarregamento, setFalhaCarregamento] = useState(false)
  /** true enquanto um authRefresh de recuperação está em curso. */
  const [renovandoSessao, setRenovandoSessao] = useState(false)

  useEffect(() => {
    if (secaoInicial) setSecao(secaoValida(secaoInicial))
  }, [secaoInicial])

  // GOTCHA DE SESSÃO (listarColecao em services/servicosReforma.ts): PocketBase
  // responde 200 com ZERO itens tanto sem token quanto com token expirado
  // REJEITADO (não é erro do catch). A base parcial POR DESENHO tem 12
  // cClassTrib + 4 itens LC 116 × NBS — lista vazia é falha SEMPRE. Antes de
  // concluir a falha, tenta renovar a sessão UMA vez (authRefresh): cobre o
  // caso de token ainda válido porém rejeitado por expiração.
  const carregarTabelas = useCallback(async (estaVivo?: () => boolean) => {
    const vivo = estaVivo ?? (() => true)
    setCarregando(true)
    setFalhaCarregamento(false)
    // ALINHAMENTO DE SESSÃO (bug v0.0.60x): a sessão que o guard vê (AuthContext)
    // precisa estar no authStore do PocketBase antes da 1ª leitura das coleções —
    // sem isso listarColecao() corta cedo e as requisições nem saem do navegador.
    restaurarAuthStoreDoStorage()
    try {
      const [c, i, r, p] = await Promise.all([
        listarCClassTribNfse(),
        listarItensLc116Nbs(),
        listarReducoesServicosLc214(),
        listarParametrosServicosReforma(),
      ])
      let cclass = c
      let itensLidos = i
      if (c.length === 0 && i.length === 0 && pb.authStore.isValid) {
        // Recuperação ÚNICA: lista vazia com token válido = token provavelmente
        // expirado/rejeitado (PocketBase devolve 200 com zero itens). Renova a
        // sessão e relê antes de concluir falha.
        setRenovandoSessao(true)
        try {
          await pb.collection('users').authRefresh()
        } catch {
          /* refresh falhou — sessão realmente expirada */
        }
        setRenovandoSessao(false)
        if (vivo() && c.length === 0 && i.length === 0) {
          const [c2, i2] = await Promise.all([listarCClassTribNfse(), listarItensLc116Nbs()])
          cclass = c2
          itensLidos = i2
        }
      }
      if (!vivo()) return
      setCclass(cclass)
      setItens(itensLidos)
      setReducoes(r)
      setParametros(p)
      // Base parcial POR DESENHO tem 12 cClassTrib + 4 itens: vazio é falha.
      setFalhaCarregamento(cclass.length === 0 && itensLidos.length === 0)
    } catch (e) {
      console.warn('[ServicosReformaPainel] Falha ao carregar tabelas:', e)
      if (vivo()) setFalhaCarregamento(true)
    } finally {
      if (vivo()) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    let vivo = true
    carregarTabelas(() => vivo)
    return () => {
      vivo = false
    }
  }, [carregarTabelas])

  // Botão do aviso de sessão: renova a sessão (authRefresh) antes de reler as
  // 4 coleções — cobre sessão expirada/rejeitada sem sair do módulo. Se a
  // sessão realmente acabou, quem tem rotaRetorno (standalone) manda para
  // /login?redirect=<rotaRetorno>, e o Login devolve à origem após entrar.
  const entrarRecarregar = useCallback(async () => {
    // Alinha o authStore com a sessão persistida ANTES de decidir que ela acabou
    // (mesma dessincronização do carregamento inicial — sem isso, um usuário
    // logado seria mandado para /login sem motivo).
    restaurarAuthStoreDoStorage()
    if (!pb.authStore.isValid) {
      // Sessão realmente ausente/expirada: vai ao Login com retorno à origem
      // (a página passa rotaRetorno; o Login volta ao módulo após entrar).
      if (rotaRetorno) window.location.assign(`/login?redirect=${encodeURIComponent(rotaRetorno)}`)
      return
    }
    setRenovandoSessao(true)
    try {
      await pb.collection('users').authRefresh()
    } catch (e) {
      console.warn('[ServicosReformaPainel] authRefresh falhou — sessão expirada:', e)
      pb.authStore.clear()
    }
    setRenovandoSessao(false)
    await carregarTabelas()
  }, [carregarTabelas, rotaRetorno])

  const trocarSecao = (s: SecaoServicos) => {
    setSecao(s)
    onTrocarSecao?.(s)
  }

  return (
    <div className="space-y-6">
      {falhaCarregamento && !carregando ? (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="space-y-3 text-sm text-red-900">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Falha ao carregar as tabelas do módulo</p>
                <p className="mt-1 text-red-800">
                  A base de cClassTrib e de itens LC 116 × NBS veio vazia — sessão ausente, expirada
                  ou base indisponível. Recarregue as tabelas (a sessão é renovada automaticamente)
                  ou entre com sua conta para carregá-las.
                </p>
              </div>
            </div>
            <Button size="sm" onClick={entrarRecarregar} disabled={renovandoSessao}>
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              {renovandoSessao ? 'Renovando sessão…' : 'Entrar / recarregar tabelas'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-amber-300 bg-amber-50">
        <CardContent className="flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            <strong>Uso responsável:</strong> antes de parametrizar o sistema ou emitir NFS-e,
            valide os enquadramentos com o contador responsável. Não prometemos economia nem
            resultado.
          </p>
        </CardContent>
      </Card>

      <NavegacaoServicosReforma secao={secao} onTrocar={trocarSecao} />

      {secao === 'consulta' ? (
        <>
          <ConsultaServicosConteudo
            termoBusca={termoBusca}
            onTermoBuscaChange={setTermoBusca}
            itens={itens}
            cclass={cclass}
            parametros={parametros}
            carregando={carregando || renovandoSessao}
            reducoes={reducoes}
            falhaCarregamento={falhaCarregamento}
            onPedirLogin={entrarRecarregar}
          />
          <TabelasServicos
            cclass={cclass}
            reducoes={reducoes}
            carregando={carregando || renovandoSessao}
            onRecarregar={entrarRecarregar}
          />
        </>
      ) : null}

      {secao === 'meus-servicos' ? (
        <MeusServicos
          itens={itens}
          cclass={cclass}
          parametros={parametros}
          carregando={carregando}
        />
      ) : null}

      {secao === 'calculadora' ? (
        <ServicosReformaCalculadora parametros={parametros} carregando={carregando} />
      ) : null}
    </div>
  )
}
