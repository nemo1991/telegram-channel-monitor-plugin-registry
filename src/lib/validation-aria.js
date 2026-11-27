// 把视觉层的 :user-invalid 状态同步到 aria-invalid / aria-describedby。
// 关键约束：错误信息元素始终在 DOM 中，但不能预置到 aria-describedby，
// 否则屏幕阅读器会在用户尚未交互时就朗读它；只在字段确实无效时动态关联。

export function initFieldAnnouncer(root) {
  if (!root) return { syncAll() {}, destroy() {} }

  const announcer = document.createElement('div')
  announcer.className = 'visually-hidden'
  announcer.setAttribute('aria-live', 'polite')
  document.body.append(announcer)

  const flagged = new WeakSet()
  const announced = new WeakSet()
  let announceTimer
  let announcedField

  const fields = () => Array.from(root.querySelectorAll('input, select, textarea'))

  const linkError = (element, shown) => {
    const errorId = element.dataset.error
    if (!errorId) return
    const ids = (element.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId)
    if (shown) ids.push(errorId)
    if (ids.length) element.setAttribute('aria-describedby', ids.join(' '))
    else element.removeAttribute('aria-describedby')
  }

  const spokenText = (node) => {
    const copy = node.cloneNode(true)
    copy.querySelectorAll('[aria-hidden="true"]').forEach((child) => child.remove())
    copy.querySelectorAll('[role="img"][aria-label]').forEach((child) => {
      child.replaceWith(`${child.getAttribute('aria-label')}: `)
    })
    return copy.textContent.replace(/\s+/g, ' ').trim()
  }

  const announceError = (element) => {
    const error = document.getElementById(element.dataset.error ?? '')
    if (!error) return
    const label = element.labels?.[0] ? `${spokenText(element.labels[0])}: ` : ''
    clearTimeout(announceTimer)
    announcer.textContent = ''
    announcedField = element
    // 稍等一拍，避免盖住屏幕阅读器刚刚朗读的「下一个焦点字段」。
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error)
    }, 500)
  }

  const sync = (element, announce = false) => {
    if (!element.matches?.('input, select, textarea')) return
    const invalid = element.matches(':user-invalid')
    if (invalid) {
      if (announce && !announced.has(element)) {
        announceError(element)
        announced.add(element)
      }
      element.setAttribute('aria-invalid', 'true')
      linkError(element, true)
      flagged.add(element)
    } else if (flagged.has(element) || element.getAttribute('aria-invalid') !== 'true') {
      element.setAttribute('aria-invalid', 'false')
      linkError(element, false)
      flagged.delete(element)
      announced.delete(element)
      if (announcedField === element) {
        clearTimeout(announceTimer)
        announcer.textContent = ''
      }
    }
  }

  // 初始就把 aria-invalid 显式置为 false；Firefox/Safari 会将空的必填项视为无效。
  fields().forEach((element) => sync(element))

  const onBlur = (event) => sync(event.target, true)
  const onInput = (event) => {
    if (event.target.hasAttribute('aria-invalid')) sync(event.target)
  }
  const onChange = (event) => sync(event.target, true)
  const onInvalid = (event) => {
    announced.add(event.target)
    sync(event.target)
  }
  const onReset = () => setTimeout(() => fields().forEach((element) => sync(element)))

  root.addEventListener('blur', onBlur, true)
  root.addEventListener('input', onInput)
  root.addEventListener('change', onChange, true)
  root.addEventListener('invalid', onInvalid, true)
  root.addEventListener('reset', onReset, true)

  return {
    syncAll() {
      fields().forEach((element) => sync(element))
    },
    destroy() {
      root.removeEventListener('blur', onBlur, true)
      root.removeEventListener('input', onInput)
      root.removeEventListener('change', onChange, true)
      root.removeEventListener('invalid', onInvalid, true)
      root.removeEventListener('reset', onReset, true)
      clearTimeout(announceTimer)
      announcer.remove()
    },
  }
}
