import { useStore } from '../store/store'
import { en, type Dict } from './en'
import { ur } from './ur'
export const useT = (): Dict => (useStore().state.lang === 'ur' ? ur : en)
