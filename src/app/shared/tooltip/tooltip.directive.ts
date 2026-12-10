import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay'
import { ComponentPortal } from '@angular/cdk/portal'
import { Directive, ElementRef, OnDestroy, computed, effect, inject, input, inputBinding } from '@angular/core'
import { TooltipComponent, TooltipContent } from './tooltip.component'

export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left'

// Gap between the host and the tooltip, and between the tooltip and the viewport edge, in px
const GAP = 5
// Must match the leaving transition of .app-tooltip-pane in styles.scss
const FADE_OUT_MS = 250
const LEAVING_CLASS = 'app-tooltip-pane--leaving'

const POSITIONS: Record<TooltipPlacement, ConnectedPosition> = {
    top: { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -GAP },
    right: { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: GAP },
    bottom: { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: GAP },
    left: { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -GAP }
}

const OPPOSITE: Record<TooltipPlacement, TooltipPlacement> = {
    top: 'bottom',
    right: 'left',
    bottom: 'top',
    left: 'right'
}

/**
 * Shows a tooltip while the pointer is over the host. The content is a string or a template; a template
 * receives `tooltipData` as `data`. Empty content means no tooltip. The tooltip flips to the opposite
 * side when there is no room, and hides when the host is clicked.
 */
@Directive({
    selector: '[appTooltip]',
    host: {
        '(mouseenter)': 'scheduleShow()',
        '(mouseleave)': 'hide()',
        '(click)': 'hide()'
    }
})
export class TooltipDirective implements OnDestroy {
    private readonly overlay = inject(Overlay)
    private readonly host = inject<ElementRef<Element>>(ElementRef)

    readonly appTooltip = input<TooltipContent>()
    readonly tooltipPlacement = input<TooltipPlacement>('top')
    readonly tooltipEnabled = input(true)
    readonly tooltipData = input<unknown>()
    /** Time the pointer must rest on the host before the tooltip opens, in ms */
    readonly tooltipShowDelay = input(0)

    private readonly canShow = computed(() => {
        const content = this.appTooltip()
        const isEmpty = !content || (typeof content === 'string' && !content.trim())
        return this.tooltipEnabled() && !isEmpty
    })

    private overlayRef: OverlayRef | null = null
    private showTimer?: ReturnType<typeof setTimeout>
    private hideTimer?: ReturnType<typeof setTimeout>

    constructor() {
        // An open tooltip must not outlive its content, e.g. when a loading hint no longer applies
        effect(() => {
            if (!this.canShow()) this.close()
        })
    }

    protected scheduleShow() {
        clearTimeout(this.showTimer)
        this.showTimer = setTimeout(() => this.show(), this.tooltipShowDelay())
    }

    private show() {
        if (!this.canShow()) return

        if (this.overlayRef) {
            // The pointer came back while the tooltip was fading out: keep it
            clearTimeout(this.hideTimer)
            this.overlayRef.removePanelClass(LEAVING_CLASS)
            return
        }

        const placement = this.tooltipPlacement()
        const positionStrategy = this.overlay
            .position()
            .flexibleConnectedTo(this.host)
            .withPositions([POSITIONS[placement], POSITIONS[OPPOSITE[placement]]])
            .withFlexibleDimensions(false)
            .withViewportMargin(GAP)

        this.overlayRef = this.overlay.create({
            positionStrategy,
            panelClass: 'app-tooltip-pane',
            scrollStrategy: this.overlay.scrollStrategies.reposition()
        })
        this.overlayRef.attach(
            new ComponentPortal(TooltipComponent, null, null, null, [
                inputBinding('content', this.appTooltip),
                inputBinding('data', this.tooltipData)
            ])
        )
    }

    /** Fades the tooltip out, then removes it */
    protected hide() {
        clearTimeout(this.showTimer)
        if (!this.overlayRef) return

        this.overlayRef.addPanelClass(LEAVING_CLASS)
        clearTimeout(this.hideTimer)
        this.hideTimer = setTimeout(() => this.close(), FADE_OUT_MS)
    }

    private close() {
        clearTimeout(this.showTimer)
        clearTimeout(this.hideTimer)
        this.overlayRef?.dispose()
        this.overlayRef = null
    }

    ngOnDestroy() {
        this.close()
    }
}
