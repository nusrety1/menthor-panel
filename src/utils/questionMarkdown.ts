/**
 * Markdown rules of question texts. Mirrors
 * `menthor-website/src/lib/richText/remarkPlugins.js`, which the educator's
 * editor and the student screens use: keep the two in step.
 */
interface MarkdownNode {
  type: string
  value?: string
  data?: { hName?: string }
  children?: MarkdownNode[]
}

const OPEN_TAG = /^<(u|sub|sup)>$/i
const BREAK_TAG = /^<br\s*\/?>$/i

function findClosingTag(children: MarkdownNode[], openIndex: number, tag: string): number {
  let depth = 0

  for (let index = openIndex; index < children.length; index += 1) {
    const node = children[index]
    const value = node.type === 'html' ? (node.value ?? '').toLowerCase() : ''

    if (value === `<${tag}>`) {
      depth += 1
    } else if (value === `</${tag}>`) {
      depth -= 1

      if (depth === 0) {
        return index
      }
    }
  }

  return -1
}

/** Turns <u>, <sub>, <sup> and <br> into real nodes; any other HTML stays text. */
function groupInlineTags(children: MarkdownNode[]): MarkdownNode[] {
  const result: MarkdownNode[] = []

  for (let index = 0; index < children.length; index += 1) {
    const node = children[index]
    const value = node.type === 'html' ? (node.value ?? '') : ''

    if (BREAK_TAG.test(value)) {
      result.push({ type: 'break' })
      continue
    }

    const tag = OPEN_TAG.exec(value)?.[1].toLowerCase()
    const closeIndex = tag ? findClosingTag(children, index, tag) : -1

    if (!tag || closeIndex < 0) {
      result.push(node)
      continue
    }

    result.push({
      type: 'inlineTag',
      data: { hName: tag },
      children: children.slice(index + 1, closeIndex),
    })
    index = closeIndex
  }

  return result
}

/** A single newline is a line break, so I./II./III. statements stay apart. */
function splitLines(node: MarkdownNode): MarkdownNode[] {
  if (node.type !== 'text' || !node.value?.includes('\n')) {
    return [node]
  }

  return node.value.split(/\r?\n/).flatMap((line, index) => {
    const text: MarkdownNode[] = line ? [{ type: 'text', value: line }] : []
    return index === 0 ? text : [{ type: 'break' }, ...text]
  })
}

function transform(node: MarkdownNode): void {
  if (!node.children) {
    return
  }

  // Block-level HTML sits directly under the root and is never interpreted.
  const children = node.type === 'root' ? node.children : groupInlineTags(node.children)
  node.children = children.flatMap(splitLines)
  node.children.forEach(transform)
}

export function remarkQuestionText() {
  return (tree: unknown) => transform(tree as MarkdownNode)
}
