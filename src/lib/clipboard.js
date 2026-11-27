// 复制按钮桥接：用 Invoker Commands 声明式绑定，缺失时用 click 走同一条 copy 路径。
// 事件委托挂在 document 上，因此 Vue 动态渲染的按钮同样生效。

const timers = new WeakMap()
let lastMessage = ''

function report(button, ok) {
  const tip = button.parentElement?.querySelector('.copy-tip')
  if (!tip) return

  clearTimeout(timers.get(button))
  button.removeAttribute('data-copied')
  button.removeAttribute('data-failed')

  // VoiceOver 会跳过与前一条完全相同的播报；追加不换行空格使其可区分。
  let message = ok ? '已复制' : '复制失败'
  if (message === lastMessage) message += '\u00A0'
  lastMessage = message

  tip.textContent = ''
  void button.offsetWidth // 重启 CSS 动画
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '')
  requestAnimationFrame(() => {
    tip.textContent = message
  })
  timers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied')
      button.removeAttribute('data-failed')
      tip.textContent = ''
    }, 2000),
  )
}

async function copy(button, target, command) {
  const text = target?.matches('input, textarea') ? target.value : target?.innerText.trim()
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    report(button, true)
  } catch {
    // 权限被拒或不在安全上下文时也要给出可见且可播报的失败反馈，而不是静默。
    report(button, false)
  }
}

export function installCopyBridge() {
  if ('CommandEvent' in window) {
    // command 事件不冒泡，必须在捕获阶段监听。
    document.addEventListener(
      'command',
      (event) => {
        if (!event.command?.startsWith('--copy')) return
        copy(event.source, event.target, event.command)
      },
      true,
    )
    return
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return
    const button = event.target.closest('button[command^="--copy"]')
    if (!button) return
    const target = document.getElementById(button.getAttribute('commandfor') ?? '')
    if (target) copy(button, target, button.getAttribute('command'))
  })
}
