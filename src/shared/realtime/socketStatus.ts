import { createContext, useContext } from 'react'
import type { SocketStatus } from './panelSocket'

export const SocketStatusContext = createContext<SocketStatus>('connecting')

export const useSocketStatus = () => useContext(SocketStatusContext)
