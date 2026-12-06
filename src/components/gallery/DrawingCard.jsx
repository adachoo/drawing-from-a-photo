import { Link } from 'react-router'
import { Download, Trash2 } from 'lucide-react'
import Tip from '@/components/Tip'
import { Button } from '@/components/ui/button'

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

export default function DrawingCard({ row, onDownload, onDelete }) {
  return (
    <article>
      <Link to={`/app/${row.id}`} className="block overflow-hidden rounded-[10px] border bg-stage transition-shadow outline-none hover:shadow-lg focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <img src={row.thumbUrl} alt={`Open drawing: ${row.title}`} loading="lazy" className="aspect-[4/3] w-full object-contain p-4" />
      </Link>
      <div className="mt-3 flex items-center gap-1">
        <div className="mr-auto min-w-0">
          <h2 className="truncate text-sm font-medium">{row.title}</h2>
          <p className="text-xs text-muted-foreground">{date.format(new Date(row.updated_at))} · {row.width}×{row.height}</p>
        </div>
        <Tip label="Download PNG"><Button variant="ghost" size="icon-sm" aria-label={`Download ${row.title}`} onClick={onDownload}><Download /></Button></Tip>
        <Tip label="Delete"><Button variant="ghost" size="icon-sm" aria-label={`Delete ${row.title}`} onClick={onDelete}><Trash2 /></Button></Tip>
      </div>
    </article>
  )
}
