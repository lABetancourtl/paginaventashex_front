import type { QueryClient } from '@tanstack/react-query'
import { geographyKeys } from '../geography/queryKeys'
import { getDepartamentos } from '../geography/services/departamentoService'
import { getMunicipios } from '../geography/services/municipioService'
import type { AddressFormValues } from '../addresses/addressForm'
import type { AddressRequest } from '../addresses/types'

// Nombres del departamento y del municipio de una dirección diligenciada (el formulario solo
// entrega los códigos). Suelen estar ya en caché: el formulario los cargó para sus selectores
export async function resolveAddressNames(
  queryClient: QueryClient,
  request: AddressRequest,
): Promise<{ departamentoNombre: string; municipioNombre: string }> {
  const [departamentos, municipios] = await Promise.all([
    queryClient.ensureQueryData({ queryKey: geographyKeys.departamentos, queryFn: getDepartamentos }),
    queryClient.ensureQueryData({
      queryKey: geographyKeys.municipios(request.departamentoCodigo),
      queryFn: () => getMunicipios(request.departamentoCodigo),
    }),
  ])

  return {
    departamentoNombre: departamentos.find((d) => d.codigo === request.departamentoCodigo)?.nombre ?? '',
    municipioNombre: municipios.find((m) => m.codigo === request.municipioCodigo)?.nombre ?? '',
  }
}

export function requestToFormValues(request: AddressRequest): AddressFormValues {
  return {
    departamentoCodigo: String(request.departamentoCodigo),
    municipioCodigo: String(request.municipioCodigo),
    direccionTexto: request.direccionTexto,
    informacionAdicional: request.informacionAdicional ?? '',
    barrio: request.barrio ?? '',
    nombreQuienRecibe: request.nombreQuienRecibe,
  }
}
