/**
 * Chip de "Segurança do enquadramento" — compartilhado entre as telas Consulta,
 * Meus Serviços e Calculadora do módulo "Serviços na Reforma" (fatias 1 e 2).
 *
 * Cores: verde Lista oficial · amarelo Lista oficial — conferir condição ·
 * laranja Validar com o contador · cinza Regra geral.
 */
import { Badge } from '@/components/ui/badge'
import type { SegurancaFicha } from '@/lib/servicosReforma'
import { ROTULO_SEGURANCA } from '@/lib/servicosReformaTriagem'

const ESTILOS: Record<SegurancaFicha, string> = {
  lista_oficial: 'bg-green-100 text-green-900 border-green-300',
  conferir_condicao: 'bg-amber-100 text-amber-900 border-amber-300',
  validar_contador: 'bg-orange-100 text-orange-900 border-orange-300',
  regra_geral: 'bg-gray-100 text-gray-700 border-gray-300',
}

export default function ChipSeguranca({ seguranca }: { seguranca: SegurancaFicha }) {
  return (
    <Badge variant="outline" className={ESTILOS[seguranca] ?? ESTILOS.regra_geral}>
      {ROTULO_SEGURANCA[seguranca]?.texto ?? ROTULO_SEGURANCA.regra_geral.texto}
    </Badge>
  )
}
