import { ref, watch, type ComputedRef, type Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { Transaction } from 'prosemirror-state'

interface BubbleMenuOptions {
  editor: Ref<Editor | undefined>
  bubbleMenuAllowed: ComputedRef<boolean>
  isReviewing: Ref<boolean>
}

/**
 * 划词气泡菜单（AI 润色/绑定/更多）的显隐与定位：
 * 贴选区上方、放不下翻下方，挂 body 后按视口收口；
 * 查找跳转（scrolledToMatch 事务）与 Review 期间抑制弹出。
 */
export const useBubbleMenu = (options: BubbleMenuOptions) => {
  const { editor, bubbleMenuAllowed, isReviewing } = options

  const isBubbleMenuVisible = ref(false)
  const isBubbleMenuAnimating = ref(false)
  const bubbleMenuStyle = ref<Record<string, string>>({
    top: '0px',
    left: '0px',
  })
  const bubbleMenuRef = ref<HTMLElement | null>(null)

  function placeMenu() {
    const menu = bubbleMenuRef.value
    const ed = editor.value
    if (!menu || !ed || ed.isDestroyed || !isBubbleMenuVisible.value) return
    const view = ed.view
    const { from, to, empty } = view.state.selection
    if (empty) return
    const frame = view.dom.closest('.editor-content')?.getBoundingClientRect()
    if (!frame) return
    const viewport = window.visualViewport
    const margin = 8
    const gap = 10
    const left = (viewport?.offsetLeft ?? 0) + margin
    const right = left + (viewport?.width ?? window.innerWidth) - 2 * margin
    const viewportTop = viewport?.offsetTop ?? 0
    const top = Math.max(frame.top, viewportTop) + margin
    const bottom = Math.min(frame.bottom, viewportTop + (viewport?.height ?? window.innerHeight)) - margin
    const start = view.coordsAtPos(from)
    const end = view.coordsAtPos(to)
    const width = Math.min(menu.offsetWidth, right - left)
    const height = Math.min(menu.offsetHeight, Math.max(0, bottom - top))
    const above = start.top - gap - top
    const below = bottom - end.bottom - gap
    const placeAbove = above >= height || (below < height && above >= below)
    const y = placeAbove ? start.top - gap - height : end.bottom + gap
    const center = (start.left + end.right) / 2

    bubbleMenuStyle.value = {
      left: `${Math.max(left + width / 2, Math.min(center, right - width / 2))}px`,
      top: `${Math.max(top, Math.min(y, bottom - height))}px`,
      transformOrigin: placeAbove ? 'center bottom' : 'center top',
      '--bubble-max-width': `${right - left}px`,
      '--bubble-max-height': `${Math.max(0, bottom - top)}px`,
      '--bubble-direction': placeAbove ? 'column-reverse' : 'column',
      '--bubble-arrow-top': placeAbove ? 'auto' : '-7px',
      '--bubble-arrow-bottom': placeAbove ? '-7px' : 'auto',
      '--bubble-arrow-angle': placeAbove ? '45deg' : '225deg',
    }
  }

  // 子面板、人物列表或流式预览变高后，同样按整个菜单的实际尺寸定位。
  watch(bubbleMenuRef, (menu, _, onCleanup) => {
    isBubbleMenuAnimating.value = false
    if (!menu) return
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        placeMenu()
        isBubbleMenuAnimating.value = true
      })
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(menu)
    const pane = editor.value?.view.dom.closest('.editor-content')
    if (pane) observer.observe(pane)
    window.addEventListener('resize', schedule)
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', schedule)
    viewport?.addEventListener('scroll', schedule)
    placeMenu()
    schedule()
    onCleanup(() => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      viewport?.removeEventListener('resize', schedule)
      viewport?.removeEventListener('scroll', schedule)
    })
  }, { flush: 'post' })

  const updateBubbleMenuPosition = ({ transaction }: { transaction?: Transaction | null } = {}) => {
    isBubbleMenuVisible.value = Boolean(editor.value && bubbleMenuAllowed.value
      && !editor.value.state.selection.empty && !isReviewing.value
      && !transaction?.getMeta('scrolledToMatch'))
    if (isBubbleMenuVisible.value) placeMenu()
  }

  const hideBubbleMenu = () => {
    isBubbleMenuVisible.value = false
    isBubbleMenuAnimating.value = false
  }

  return {
    isBubbleMenuVisible,
    isBubbleMenuAnimating,
    bubbleMenuStyle,
    bubbleMenuRef,
    updateBubbleMenuPosition,
    hideBubbleMenu,
  }
}
