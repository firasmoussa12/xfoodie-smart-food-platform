import { useEffect } from 'react'

// Titre de l'onglet par page : usePageTitle('Menu') → "Menu · XFoodie"
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · XFoodie` : 'XFoodie — plats frais, livrés chauds'
  }, [title])
}
