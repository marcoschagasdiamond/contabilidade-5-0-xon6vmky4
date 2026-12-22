/**
 * ErrorBoundary leve para isolar seções e módulos: uma exceção de render em um
 * item ou seção (ex. dado inesperado numa ficha do painel Serviços na Reforma)
 * NÃO derruba a página inteira nem a navegação da Calculadora — só o pedaço
 * envolvido mostra o fallback, com botão "Tentar novamente".
 *
 * Uso: envolver a seção/módulo; ao trocar de módulo o pai remonta por `key`,
 * o que reseta o boundary automaticamente.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Props {
  children: ReactNode
  /** Rótulo opcional exibido no fallback (nome do módulo/seção). */
  rotulo?: string
}

interface State {
  erro: Error | null
}

export default class ErrorBoundarySecao extends Component<Props, State> {
  state: State = { erro: null }

  static getDerivedStateFromError(erro: Error): State {
    return { erro }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error(
      `[ErrorBoundary${this.props.rotulo ? ` · ${this.props.rotulo}` : ''}]`,
      erro,
      info.componentStack,
    )
  }

  private reiniciar = () => this.setState({ erro: null })

  render() {
    const { erro } = this.state
    if (erro) {
      return (
        <Card className="border-red-200 bg-red-50" role="alert">
          <CardContent className="space-y-3 p-5 text-sm text-red-900">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              {this.props.rotulo
                ? `Não foi possível exibir "${this.props.rotulo}"`
                : 'Não foi possível exibir esta seção'}
            </div>
            <p className="text-xs leading-relaxed">
              Ocorreu um erro inesperado somente nesta parte da página — o restante continua
              funcionando normalmente. Tente novamente; se persistir, recarregue a página.
            </p>
            <p className="break-all font-mono text-[11px] text-red-700">{erro.message}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={this.reiniciar}
              className="border-red-300 text-red-900 hover:bg-red-100"
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )
    }
    return this.props.children
  }
}
