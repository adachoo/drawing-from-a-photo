import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export default function Tip({ label, keys, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>
        {label}
        {keys && <kbd className="ml-1.5 font-sans opacity-60">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  )
}
