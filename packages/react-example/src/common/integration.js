import {useEffect, useRef, useState} from 'react'

export const useIntegration = (makeIntegration, ...options) => {
  const [state, setState] = useState()
  const makeRef = useRef(makeIntegration)
  const optionsRef = useRef(options)
  makeRef.current = makeIntegration
  optionsRef.current = options

  useEffect(() => {
    const {
      controller,
      presentation,
      present = (model) => model,
      dispose = () => {},
    } = makeRef.current(...optionsRef.current)

    setState({viewModel: present(presentation.get()), controller})
    const unsubscribe = presentation.subscribe((model) => {
      setState({viewModel: present(model), controller})
    })
    controller.initialize()

    return () => {
      unsubscribe()
      dispose()
    }
  }, [])

  return state ?? {viewModel: undefined, controller: undefined}
}
