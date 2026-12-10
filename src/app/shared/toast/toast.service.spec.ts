import { vi } from 'vitest'
import { ToastService } from './toast.service'

describe('ToastService', () => {
    let service: ToastService

    beforeEach(() => {
        vi.useFakeTimers()
        service = new ToastService()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('closes a toast once its timeOut has passed, and keeps one with timeOut 0', () => {
        service.info('short', '', { timeOut: 1000 })
        service.info('sticky', '', { timeOut: 0 })

        vi.advanceTimersByTime(1000)

        expect(service.toasts().map(toast => toast.message)).toEqual(['sticky'])
    })

    it('does not repeat a toast that is already open', () => {
        const first = service.error('same', 'title')
        const second = service.error('same', 'title')

        expect(second).toBe(first)
        expect(service.toasts()).toHaveLength(1)
    })

    it('drops the oldest toast when an eleventh opens', () => {
        for (let i = 0; i <= 10; i++) service.info(`message ${i}`)

        const messages = service.toasts().map(toast => toast.message)
        expect(messages).toHaveLength(10)
        expect(messages[0]).toBe('message 1')
    })

    it('emits onTap and closes on tap, but only closes on dismiss', () => {
        const tapped = vi.fn()
        const dismissed = vi.fn()
        const first = service.success('first')
        const second = service.success('second')
        first.onTap.subscribe(tapped)
        second.onTap.subscribe(dismissed)

        service.tap(first)
        service.dismiss(second.id)

        expect(tapped).toHaveBeenCalledTimes(1)
        expect(dismissed).not.toHaveBeenCalled()
        expect(service.toasts()).toEqual([])
    })

    it('keeps a pinned toast open past its timeOut', () => {
        const toast = service.info('pinned', '', { timeOut: 1000 })

        service.pin(toast.id)
        vi.advanceTimersByTime(1000)

        expect(service.toasts()).toHaveLength(1)
        expect(service.toasts()[0].timeOut).toBe(0)
    })

    it('clear closes every open toast', () => {
        service.info('one')
        service.warning('two', '', { timeOut: 0 })

        service.clear()

        expect(service.toasts()).toEqual([])
    })
})
