import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { LoaderCircle, Plus } from 'lucide-react'
import { toast } from 'sonner'
import AppHeader from '@/components/AppHeader'
import DrawingCard from '@/components/gallery/DrawingCard'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { download } from '@/engine/image'
import { deleteDrawing, downloadDrawing, listDrawings } from '@/lib/drawings'

export default function Gallery() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [doomed, setDoomed] = useState(null)

  const load = useCallback(() => {
    setError(null)
    listDrawings().then(setRows, (e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  async function onDownload(row) {
    try {
      download(await downloadDrawing(row), `${row.title}-drawing.png`)
    } catch (e) {
      toast.error(`Download failed: ${e.message}`)
    }
  }
  async function onDelete(row) {
    try {
      await deleteDrawing(row)
      setRows((rs) => rs.filter((r) => r.id !== row.id))
      toast('Drawing deleted')
    } catch (e) {
      toast.error(`Couldn’t delete: ${e.message}`)
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader>
        <Button asChild size="sm" className="mr-1"><Link to="/app"><Plus />New drawing</Link></Button>
      </AppHeader>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-10 sm:px-10 xl:px-20">
        <h1 className="mb-8 font-serif text-[clamp(32px,5vw,46px)] leading-tight">My drawings</h1>
        {error ? (
          <div role="alert" className="grid justify-items-start gap-4 text-sm text-muted-foreground">
            <p>Couldn’t load your drawings. {error}</p>
            <Button variant="outline" size="sm" onClick={load}>Try again</Button>
          </div>
        ) : !rows ? (
          <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-label="Loading" />
        ) : rows.length ? (
          <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => <DrawingCard key={r.id} row={r} onDownload={() => onDownload(r)} onDelete={() => setDoomed(r)} />)}
          </div>
        ) : (
          <div className="grid justify-items-start gap-5">
            <p className="text-muted-foreground">Nothing here yet. Drawings you save will appear on this page.</p>
            <Button asChild><Link to="/app">Make your first drawing</Link></Button>
          </div>
        )}
      </main>

      <AlertDialog open={!!doomed} onOpenChange={(o) => !o && setDoomed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl font-normal">Delete this drawing?</AlertDialogTitle>
            <AlertDialogDescription>“{doomed?.title}” and its original photo will be permanently deleted from your account.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => onDelete(doomed)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
