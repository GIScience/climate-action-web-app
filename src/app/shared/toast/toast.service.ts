import { Injectable, signal } from '@angular/core'
import { Subject } from 'rxjs'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastOptions {
    /** Milliseconds until the toast closes itself; 0 keeps it open until it is dismissed */
    timeOut?: number
    position?: 'top' | 'bottom'
    /** Light variant with a coloured border */
    inverted?: boolean
    /** Render the message as HTML (sanitized by Angular) */
    enableHtml?: boolean
}

export interface Toast extends Required<ToastOptions> {
    id: number
    type: ToastType
    message: string
    title: string
    /** Emits when the toast body is clicked, completes when the toast closes */
    onTap: Subject<void>
}

const DEFAULT_TIME_OUT = 5000
const MAX_OPEN = 10

@Injectable({ providedIn: 'root' })
export class ToastService {
    private readonly openToasts = signal<Toast[]>([])
    /** Open toasts, oldest first. Rendered by ToastsComponent */
    readonly toasts = this.openToasts.asReadonly()

    private timers = new Map<number, ReturnType<typeof setTimeout>>()
    private nextId = 0

    success(message: string, title = '', options?: ToastOptions): Toast {
        return this.show('success', message, title, options)
    }

    error(message: string, title = '', options?: ToastOptions): Toast {
        return this.show('error', message, title, options)
    }

    info(message: string, title = '', options?: ToastOptions): Toast {
        return this.show('info', message, title, options)
    }

    warning(message: string, title = '', options?: ToastOptions): Toast {
        return this.show('warning', message, title, options)
    }

    /** A click on the toast body: notifies onTap subscribers, then closes the toast */
    tap(toast: Toast): void {
        toast.onTap.next()
        this.dismiss(toast.id)
    }

    /** Stops the countdown, so a toast the user is reading stays until they dismiss it */
    pin(id: number): void {
        this.stopTimer(id)
        this.openToasts.update(toasts => toasts.map(toast => (toast.id === id ? { ...toast, timeOut: 0 } : toast)))
    }

    dismiss(id: number): void {
        const toast = this.openToasts().find(t => t.id === id)
        if (!toast) return
        this.stopTimer(id)
        toast.onTap.complete()
        this.openToasts.update(toasts => toasts.filter(t => t.id !== id))
    }

    clear(): void {
        this.openToasts().forEach(toast => this.dismiss(toast.id))
    }

    private show(type: ToastType, message: string, title: string, options: ToastOptions = {}): Toast {
        const open = this.openToasts()
        // A toast that is already on screen is not shown a second time
        const duplicate = open.find(toast => toast.message === message && toast.title === title)
        if (duplicate) return duplicate
        // Make room by dropping the oldest
        if (open.length >= MAX_OPEN) this.dismiss(open[0].id)

        const toast: Toast = {
            timeOut: DEFAULT_TIME_OUT,
            position: 'bottom',
            inverted: false,
            enableHtml: false,
            ...options,
            id: this.nextId++,
            type,
            message,
            title,
            onTap: new Subject<void>()
        }
        this.openToasts.update(toasts => [...toasts, toast])
        if (toast.timeOut > 0) {
            this.timers.set(
                toast.id,
                setTimeout(() => this.dismiss(toast.id), toast.timeOut)
            )
        }
        return toast
    }

    private stopTimer(id: number): void {
        clearTimeout(this.timers.get(id))
        this.timers.delete(id)
    }
}
