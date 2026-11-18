import { createContext, useContext } from 'react'
export const CategoriesContext = createContext(null)
export function usePublishedCategories() {
  const value = useContext(CategoriesContext)
  if (!value) throw new Error('Falta el registro de categorías publicadas.')
  return value
}