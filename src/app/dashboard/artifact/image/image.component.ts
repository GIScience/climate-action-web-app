import { ChangeDetectionStrategy, Component, Input } from '@angular/core'

@Component({
    selector: 'app-image',
    imports: [],
    templateUrl: './image.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./image.component.scss']
})
export class ImageComponent {
    @Input() url: string | undefined
}
