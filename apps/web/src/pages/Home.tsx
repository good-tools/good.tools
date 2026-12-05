import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { NavList } from '@/components/shell/Sidebar'
import { DropZone, handOffFiles, matchesAccept } from '@/components/ui/drop-zone'
import { isMac, Kbd } from '@/components/ui/kbd'
import { availableTools } from '@/config/tools.config'
import { dailyPicks, today } from '@/lib/daily-picks'
import { homeMeta } from '@/lib/seo'
import { useLayoutStore } from '@/stores/useLayoutStore'

export default function Home() {
  const setPaletteOpen = useLayoutStore((s) => s.setPaletteOpen)
  const picks = dailyPicks(availableTools, today())
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  // "Any file" tools (File Identifier) go last, after the ones made for this kind of file
  const matches = file
    ? availableTools
        .filter((t) => t.accepts && matchesAccept(file, t.accepts))
        .sort((a, b) => Number(a.accepts === '*') - Number(b.accepts === '*'))
    : []
  const openIn = (path: string) => {
    if (!file) return
    handOffFiles(path, [file])
    void navigate(path)
  }

  return (
    <div className='flex min-h-full flex-col'>
      <title>{homeMeta.title}</title>
      <meta name='description' content={homeMeta.description} />
      <link rel='canonical' href={homeMeta.url} />

      <div className='flex flex-col items-center px-6 pt-10 pb-4 text-center md:flex-1 md:justify-center md:pb-24'>
        <h1 className='text-[13px] font-semibold'>Free tools that run in your browser</h1>
        <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
          {availableTools.length} free tools. Most never send your data anywhere; online ones are marked{' '}
          <span
            className='inline-block size-1.5 rounded-full bg-warning align-middle'
            role='img'
            aria-label='orange dot'
          />
          .
        </p>
        <button
          type='button'
          onClick={() => setPaletteOpen(true)}
          className='mt-4 hidden items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground md:inline-flex'
        >
          Pick a tool from the sidebar, or search
          <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>K</Kbd>
        </button>

        <section aria-label='Open a file' className='mt-6 w-full max-w-2xl text-left'>
          <DropZone
            className='py-3'
            onFiles={([f]) => f && setFile(f)}
            hint='It stays on your device; the tool you pick opens it'
          >
            {file ? `Open ${file.name} in…` : 'Drop a file to see which tools open it'}
          </DropZone>
          {file && (
            <ul className='mt-2 flex flex-wrap gap-1.5' aria-label={`Tools for ${file.name}`}>
              {matches.length === 0 && (
                <li className='text-xs text-muted-foreground'>No tool opens this kind of file yet.</li>
              )}
              {matches.map((tool) => (
                <li key={tool.path}>
                  <button
                    type='button'
                    onClick={() => openIn(tool.path)}
                    className='flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs hover:bg-accent/60'
                  >
                    <tool.icon className='size-3.5 shrink-0' aria-hidden />
                    {tool.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby='picks' className='mt-8 w-full max-w-2xl'>
          <h2 id='picks' className='text-left text-xs text-muted-foreground'>
            Try today
          </h2>
          <ul className='mt-2 grid gap-2 sm:grid-cols-3'>
            {picks.map((tool) => (
              <li key={tool.path}>
                <Link
                  to={tool.path}
                  className='flex h-full flex-col gap-1 rounded-md border p-3 text-left hover:bg-accent/60'
                >
                  <span className='flex items-center gap-1.5 text-xs font-medium'>
                    <tool.icon className='size-3.5 shrink-0' aria-hidden />
                    {tool.title}
                    {tool.online && (
                      <span
                        className='ml-auto size-1.5 shrink-0 rounded-full bg-warning'
                        title='Online tool: data is sent to a server'
                      />
                    )}
                  </span>
                  <span className='line-clamp-2 text-xs text-muted-foreground'>{tool.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* The sidebar is a drawer on small screens, so list the tools here instead */}
      <div className='border-t md:hidden'>
        <NavList />
      </div>
    </div>
  )
}
