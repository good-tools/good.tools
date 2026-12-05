import { Cloud, HardDrive, Info } from 'lucide-react'
import { Suspense } from 'react'
import { Link } from 'react-router'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { availableTools } from '@/config/tools.config'
import { useToolState } from '@/hooks/useToolState'
import { toolMeta } from '@/lib/seo'
import type { Tool } from '@/types/tool.types'

export default function WrappedTool({ tool }: { tool: Tool }) {
  const [accepted, setAccepted] = useToolState(`notice:${tool.path}`, false)
  const Icon = tool.icon
  const builtWith = tool.dependencies?.map((d) => d.name).join(', ')
  const meta = toolMeta(tool)
  const related = availableTools.filter((t) => t !== tool && t.categories[0] === tool.categories[0]).slice(0, 8)

  return (
    <div className='flex min-h-full flex-col'>
      <title>{meta.title}</title>
      <meta name='description' content={meta.description} />
      <link rel='canonical' href={meta.url} />
      <meta name='keywords' content={tool.searchTags.join(',')} />

      <div className='flex h-10 shrink-0 items-center gap-2 border-b px-3'>
        <Icon className='size-4 shrink-0 text-muted-foreground' />
        <h1 className='shrink-0 text-[13px] font-semibold'>{tool.title}</h1>
        <p className='hidden min-w-0 truncate text-xs text-muted-foreground md:block' title={tool.description}>
          {tool.description}
        </p>
        <div className='ml-auto flex shrink-0 items-center gap-2'>
          {tool.dependencies && (
            <span className='hidden text-[11px] text-muted-foreground xl:inline' title={`Built with ${builtWith}`}>
              {tool.dependencies.map((d, i) => (
                <span key={d.name}>
                  {i > 0 && ', '}
                  {d.url ? (
                    <a href={d.url} target='_blank' rel='noreferrer' className='font-mono hover:text-foreground'>
                      {d.name}
                    </a>
                  ) : (
                    <span className='font-mono'>{d.name}</span>
                  )}
                </span>
              ))}
            </span>
          )}
          {tool.online ? (
            <Badge variant='warning' title='Input you submit is processed on a remote server'>
              <Cloud /> Online
            </Badge>
          ) : (
            <Badge variant='outline' title='Runs entirely in your browser; nothing is uploaded'>
              <HardDrive /> Local
            </Badge>
          )}
        </div>
      </div>

      <div className='flex-1 p-3'>
        {tool.notice && !accepted ? (
          <div className='mx-auto mt-6 flex max-w-md gap-2.5 rounded-md border bg-card p-3'>
            <Info className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
            <div>
              <p>{tool.notice}</p>
              <Button className='mt-3' size='sm' onClick={() => setAccepted(true)}>
                Load {tool.title}
              </Button>
            </div>
          </div>
        ) : (
          <ErrorBoundary name={tool.title} key={tool.path}>
            <Suspense
              fallback={
                <div className='flex justify-center py-20'>
                  <Spinner label='Loading tool…' />
                </div>
              }
            >
              <tool.component />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>

      {related.length > 0 && (
        <nav aria-label='Related tools' className='flex flex-wrap gap-x-3 gap-y-1 border-t px-3 py-2 text-xs'>
          <span className='text-muted-foreground'>{tool.categories[0]}</span>
          {related.map((t) => (
            <Link key={t.path} to={t.path} className='text-muted-foreground hover:text-foreground'>
              {t.title}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}
