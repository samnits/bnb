'use client'
import { useState, useRef, useEffect } from 'react'

interface Props {
  value: string | number
  onSave: (v: string) => Promise<void> | void
  type?: 'text' | 'number' | 'url'
  prefix?: string
  className?: string
  placeholder?: string
}

export function InlineEdit({ value, onSave, type = 'text', prefix, className = '', placeholder }: Props) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(String(value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setVal(String(value)) }, [value])
  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])

  async function save() {
    if (val !== String(value)) await onSave(val)
    setEditing(false)
  }

  if (editing) {
    return (
      <input ref={inputRef} type={type} value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={save}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setVal(String(value)); setEditing(false) } }}
        placeholder={placeholder}
        className={`surface focus-ring rounded-md px-2 py-0.5 ${className}`} />
    )
  }
  return (
    <span onClick={() => setEditing(true)}
      className={`cursor-pointer hover:bg-[color:var(--border)]/50 rounded-md px-1 transition ${className}`}>
      {prefix}{value || <span className="text-muted italic">{placeholder || 'click to edit'}</span>}
    </span>
  )
}
