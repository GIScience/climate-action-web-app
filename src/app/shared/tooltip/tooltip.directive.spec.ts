import { Component, TemplateRef, signal, viewChild } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { vi } from 'vitest'
import { TooltipContent } from './tooltip.component'
import { TooltipDirective } from './tooltip.directive'

@Component({
    template: `
        <button [appTooltip]="content()" [tooltipEnabled]="enabled()" tooltipData="World">Host</button>
        <ng-template #greeting let-name="data">Hello {{ name }}</ng-template>
    `,
    imports: [TooltipDirective]
})
class HostComponent {
    readonly greeting = viewChild.required<TemplateRef<unknown>>('greeting')
    readonly content = signal<TooltipContent>('Plain text')
    readonly enabled = signal(true)
}

describe('TooltipDirective', () => {
    let fixture: ComponentFixture<HostComponent>
    let host: HostComponent
    let button: HTMLButtonElement

    const tooltipText = () => document.querySelector('.app-tooltip')?.textContent?.trim()

    function hover() {
        fixture.detectChanges()
        button.dispatchEvent(new MouseEvent('mouseenter'))
        vi.advanceTimersByTime(0)
        TestBed.tick()
    }

    beforeEach(() => {
        vi.useFakeTimers()
        fixture = TestBed.createComponent(HostComponent)
        host = fixture.componentInstance
        button = fixture.nativeElement.querySelector('button')
        fixture.detectChanges()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('shows its text on hover and removes it once the pointer has left', () => {
        hover()
        expect(tooltipText()).toBe('Plain text')

        button.dispatchEvent(new MouseEvent('mouseleave'))
        vi.advanceTimersByTime(250)

        expect(tooltipText()).toBeUndefined()
    })

    it('shows nothing when the content is empty', () => {
        host.content.set('  ')

        hover()

        expect(tooltipText()).toBeUndefined()
    })

    it('shows nothing when disabled', () => {
        host.enabled.set(false)

        hover()

        expect(tooltipText()).toBeUndefined()
    })

    it('renders a template and passes it the tooltip data', () => {
        host.content.set(host.greeting())

        hover()

        expect(tooltipText()).toBe('Hello World')
    })
})
