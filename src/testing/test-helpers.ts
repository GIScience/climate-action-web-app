import { signal } from '@angular/core'
import { Toast } from '@app/shared/toast/toast.service'
import { TranslocoTestingModule, TranslocoTestingOptions } from '@jsverse/transloco'
import { Subject } from 'rxjs'
import { vi } from 'vitest'

export class MockToastService {
    success = vi.fn(() => ({ onTap: new Subject<void>() }))
    error = vi.fn()
    warning = vi.fn()
    info = vi.fn()
    clear = vi.fn()
    toasts = signal<Toast[]>([])
}

// Shared Transloco testing setup — pass options to override langs/config for a specific spec
export function getTranslocoTestingModule(options: TranslocoTestingOptions = {}) {
    return TranslocoTestingModule.forRoot({
        langs: { en: {}, de: {} },
        translocoConfig: { defaultLang: 'en' },
        ...options
    })
}
