// Markdown → rich-text 节点（内联样式，微信 rich-text 可直接渲染）
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function inline(s) {
  return esc(s)
    .replace(
      /`([^`]+)`/g,
      '<code style="font-family:Menlo,Consolas,monospace;font-size:11px;background:#141110;color:#FFD400;padding:1px 5px;border-radius:4px;">$1</code>'
    )
    .replace(
      /\*\*([^*]+)\*\*/g,
      '<strong style="font-weight:900;color:#141110;background:#11C8FF;padding:0 3px;">$1</strong>'
    )
    .replace(/\*([^*]+)\*/g, '<em style="font-style:italic;color:#FF2D7A;font-weight:700;">$1</em>')
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a style="color:#FF2D7A;font-weight:800;text-decoration:underline;">$1</a>'
    )
}

export function renderMarkdown(src = '', dark = false) {
  // 深色主题下正文/标题换浅色，避免深底深字看不清
  const body = dark ? '#EAE3D6' : '#333333'
  const head = dark ? '#F0EADF' : '#141110'
  const rule = dark ? '#5A544A' : '#141110'
  const lines = String(src).split('\n')
  let html = ''
  let listOpen = ''
  let quoteBuf = []

  const closeList = () => {
    if (listOpen) {
      html += `</${listOpen}>`
      listOpen = ''
    }
  }
  const flushQuote = () => {
    if (quoteBuf.length) {
      html += `<blockquote style="border:2px solid #141110;border-left:8px solid #141110;background:#FFD400;padding:8px 10px;margin:10px 0;border-radius:6px;font-style:italic;font-weight:600;color:#141110;">${quoteBuf
        .map(inline)
        .join('<br/>')}</blockquote>`
      quoteBuf = []
    }
  }

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '')
    let m

    if (!line.trim()) {
      closeList()
      flushQuote()
      html += '<p style="height:8px;margin:0;"></p>'
      continue
    }

    if ((m = line.match(/^\s*>\s?(.*)$/))) {
      closeList()
      quoteBuf.push(m[1])
      continue
    }
    flushQuote()

    if ((m = line.match(/^###\s+(.*)$/))) {
      closeList()
      html += `<h3 style="font-size:13px;font-weight:900;color:#7B4DFF;margin:12px 0 5px;">${inline(
        m[1]
      )}</h3>`
      continue
    }
    if ((m = line.match(/^##\s+(.*)$/))) {
      closeList()
      html += `<h2 style="font-size:15px;font-weight:900;color:${head};margin:16px 0 7px;">${inline(
        m[1]
      )}</h2>`
      continue
    }
    if ((m = line.match(/^#\s+(.*)$/))) {
      closeList()
      html += `<h1 style="font-size:21px;font-weight:900;color:${head};line-height:1.45;margin:0 0 8px;">${inline(
        m[1]
      )}</h1>`
      continue
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      closeList()
      html += `<hr style="border:none;border-top:3px dashed ${rule};margin:14px 0;"/>`
      continue
    }
    if ((m = line.match(/^\s*[-*]\s+(.*)$/))) {
      if (listOpen !== 'ul') {
        closeList()
        html += '<ul style="padding-left:18px;margin:7px 0;">'
        listOpen = 'ul'
      }
      html += `<li style="margin:4px 0;color:${body};">${inline(m[1])}</li>`
      continue
    }
    if ((m = line.match(/^\s*\d+\.\s+(.*)$/))) {
      if (listOpen !== 'ol') {
        closeList()
        html += '<ol style="padding-left:18px;margin:7px 0;">'
        listOpen = 'ol'
      }
      html += `<li style="margin:4px 0;color:${body};">${inline(m[1])}</li>`
      continue
    }

    closeList()
    html += `<p style="margin:7px 0;line-height:1.9;color:${body};">${inline(line)}</p>`
  }

  closeList()
  flushQuote()
  return html || '<p style="color:#999;margin:7px 0;">还没有内容，试试上面的工具栏。</p>'
}
