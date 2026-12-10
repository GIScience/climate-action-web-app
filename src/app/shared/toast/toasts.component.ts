import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import { LucideCheck, LucideCircleX, LucideInfo, LucideTriangleAlert } from '@lucide/angular'
import { ToastService } from './toast.service'

/** Renders the toasts held by ToastService. Placed once, in the app root */
@Component({
    selector: 'app-toasts',
    templateUrl: './toasts.component.html',
    styleUrls: ['./toasts.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LucideCheck, LucideCircleX, LucideInfo, LucideTriangleAlert]
})
export class ToastsComponent {
    protected readonly toastService = inject(ToastService)

    // Newest first, so a new toast appears at the top of its stack
    protected readonly stacks = computed(() => {
        const newestFirst = [...this.toastService.toasts()].reverse()
        return (['top', 'bottom'] as const).map(position => ({
            position,
            toasts: newestFirst.filter(toast => toast.position === position)
        }))
    })
}
