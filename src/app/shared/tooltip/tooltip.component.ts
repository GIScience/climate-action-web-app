import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, TemplateRef, computed, input } from '@angular/core'

export type TooltipContent = string | TemplateRef<unknown> | null | undefined

/** The box opened by TooltipDirective. Styled globally (.app-tooltip in styles.scss) to reach template content */
@Component({
    selector: 'app-tooltip',
    template: `
        @if (templateContent(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ data: data() }" />
        } @else {
            {{ content() }}
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet],
    host: { class: 'app-tooltip' }
})
export class TooltipComponent {
    readonly content = input<TooltipContent>()
    readonly data = input<unknown>()

    protected readonly templateContent = computed(() => {
        const content = this.content()
        return content instanceof TemplateRef ? content : null
    })
}
