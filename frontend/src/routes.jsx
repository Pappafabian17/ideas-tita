import { Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import PublicSite from './pages/PublicSite.jsx'
import AdminLogin from './pages/admin/AdminLogin.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminProducts from './pages/admin/AdminProducts.jsx'
import AdminContent from './pages/admin/AdminContent.jsx'
import AdminCategories from './pages/admin/AdminCategories.jsx'
const RecipeBookPage = lazy(() => import('./pages/RecipeBookPage'))
const AdminRecipes = lazy(() => import('./pages/admin/AdminRecipes'))

export const appRoutes = [
  { path: '/', element: <PublicSite /> },
  { path: '/recetas', element: <Suspense fallback={<p role="status">Cargando recetario...</p>}><RecipeBookPage /></Suspense> },
  { path: '/admin/login', element: <AdminLogin /> },
  { path: '/admin', element: <AdminLayout />, children: [
    { index: true, element: <Navigate to="productos" replace /> },
    { path: 'productos', element: <AdminProducts /> },
    { path: 'contenido', element: <AdminContent /> },
    { path: 'categorias', element: <AdminCategories /> },
    { path: 'recetas', element: <Suspense fallback={<p role="status">Cargando recetas...</p>}><AdminRecipes /></Suspense> },
  ] },
]
