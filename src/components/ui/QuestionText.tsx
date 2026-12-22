import 'katex/dist/katex.min.css'
import Markdown, { type Components } from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { cn } from '../../utils/cn'
import { remarkQuestionText } from '../../utils/questionMarkdown'

const remarkPlugins = [remarkGfm, remarkMath, remarkQuestionText]
const rehypePlugins = [rehypeKatex]

const components: Components = {
  a: ({ href, children }) => (
    <a className="underline" href={href} rel="noreferrer noopener" target="_blank">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol className="list-decimal space-y-1 pl-5" start={start}>
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-slate-300 pl-3">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="border-collapse">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-slate-200 px-2 py-1 text-left font-semibold">{children}</th>
  ),
  td: ({ children }) => <td className="border border-slate-200 px-2 py-1">{children}</td>,
}

/** Question text as educators and the AI write it: Markdown with LaTeX formulas. */
export function QuestionText({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('min-w-0 space-y-2 break-words', className)}>
      <Markdown components={components} rehypePlugins={rehypePlugins} remarkPlugins={remarkPlugins}>
        {content}
      </Markdown>
    </div>
  )
}
