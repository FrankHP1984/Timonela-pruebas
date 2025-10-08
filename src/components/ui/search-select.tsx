import { useState, useEffect, useRef } from 'react'
import { Check, ChevronsUpDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

interface SearchSelectOption {
  value: string
  label: string
  description?: string
}

interface SearchSelectProps {
  options: SearchSelectOption[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  isLoading?: boolean
  onSearch?: (query: string) => void
  maxHeight?: string
  disabled?: boolean
}

export function SearchSelect({
  options,
  value,
  onValueChange,
  placeholder = "Seleccionar...",
  searchPlaceholder = "Buscar...",
  emptyMessage = "No se encontraron resultados",
  isLoading = false,
  onSearch,
  maxHeight = "300px",
  disabled = false
}: SearchSelectProps) {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  
  const selectedOption = options.find(option => option.value === value)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)
    if (onSearch) {
      onSearch(query)
    }
  }

  const handleSelect = (selectedValue: string) => {
    if (onValueChange) {
      onValueChange(selectedValue === value ? "" : selectedValue)
    }
    setOpen(false)
    setSearchQuery("")
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onValueChange) {
      onValueChange("")
    }
  }

  const handleToggle = () => {
    if (!disabled) {
      setOpen(!open)
    }
  }

  // Filter options locally if no external search is provided
  const filteredOptions = onSearch ? options : options.filter(option =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (option.description && option.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant="outline"
        onClick={handleToggle}
        className="w-full justify-between text-left font-normal"
        disabled={disabled}
      >
        <div className="flex items-center gap-2 flex-1 overflow-hidden">
          {selectedOption ? (
            <>
              <span className="truncate">{selectedOption.label}</span>
              {selectedOption.description && (
                <span className="text-xs text-muted-foreground truncate">
                  ({selectedOption.description})
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {selectedOption && (
            <X 
              className="h-4 w-4 opacity-50 hover:opacity-100" 
              onClick={handleClear}
            />
          )}
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </div>
      </Button>

      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
          <div className="flex items-center border-b px-3 py-2">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={handleSearch}
              className="flex-1 border-0 p-0 focus-visible:ring-0"
              autoFocus
            />
          </div>
          
          <ScrollArea style={{ maxHeight }} className="max-h-[300px]">
            <div className="p-1">
              {isLoading ? (
                <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Buscando...
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </div>
              ) : (
                filteredOptions.map((option) => (
                  <div
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      "flex items-center px-2 py-2 text-sm rounded-sm cursor-pointer hover:bg-gray-100",
                      value === option.value && "bg-gray-100"
                    )}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === option.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col gap-1 flex-1">
                      <span className="font-medium">{option.label}</span>
                      {option.description && (
                        <span className="text-xs text-muted-foreground">
                          {option.description}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
