import { ComponentFixture, TestBed } from '@angular/core/testing'

import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { By } from '@angular/platform-browser'
import { ImageComponent } from './image.component'

describe('ImageComponent', () => {
    let component: ImageComponent
    let fixture: ComponentFixture<ImageComponent>

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [ImageComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()]
        })
        fixture = TestBed.createComponent(ImageComponent)
        component = fixture.componentInstance
        fixture.detectChanges()
    })

    it('should create', () => {
        expect(component).toBeTruthy()
    })

    it('should render image', () => {
        component.url = 'test_image.jpg'
        fixture.detectChanges()
        const image = fixture.debugElement.query(By.css('img'))
        expect(image.nativeElement.src).toContain('test_image.jpg')
    })
})
