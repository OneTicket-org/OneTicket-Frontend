import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useDiscoverFilters() {
  const [params, setParams] = useSearchParams()
  const title = params.get('title') || ''
  const genre = params.get('genre') || ''
  const cursor = params.get('cursor') || ''
  const [input, setInput] = useState(title)
  const [selectedGenre, setSelectedGenre] = useState(genre)
  useEffect(() => { setInput(title); setSelectedGenre(genre) }, [title, genre])
  function search(event: React.FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (input.trim()) next.set('title', input.trim())
    if (selectedGenre) next.set('genre', selectedGenre)
    setParams(next)
  }
  function setCursor(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('cursor', value)
    else next.delete('cursor')
    setParams(next)
  }
  return { input, setInput, selectedGenre, setSelectedGenre, title, genre, cursor, search, setCursor }
}
