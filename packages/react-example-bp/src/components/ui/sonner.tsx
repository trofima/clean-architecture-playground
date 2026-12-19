import {Toaster as Sonner, type ToasterProps} from 'sonner'

export const Toaster = (props: ToasterProps) => (
  <Sonner position="bottom-right" richColors closeButton {...props} />
)
